/* HYPERCITY — procedural audio. No audio files: every sound is synthesised with WebAudio.

   HC.audio.sfx(name, {vol, pan, rate})      one-shot effects (see HC.audio.sfxNames; unknown -> 'blip')
   HC.audio.ambience({district, indoor, rain, wind, night, traffic, crowd, water})
                                             describe the listener's situation; layers crossfade (call ~2x/sec)
   HC.audio.music(style|null, {vol})         generative loops (see HC.audio.musicStyles); crossfades on change
   HC.audio.engine(speed01, cls|null)        continuous vehicle engine voice; null stops it
   HC.audio.siren(on, proximity01)           police siren loop
   HC.audio.thunder(intensity01)             convenience
   HC.audio.setVolume({master, sfx, amb, music})  HC.audio.vol holds the live values (caller persists them)
   HC.audio.mute(bool)   HC.audio.ready      true once a user gesture has unlocked the AudioContext
   HC.audio.init()                           try to start now (otherwise starts on first pointerdown/keydown)

   Everything is a safe no-op before the context exists; the last ambience/music/engine/siren request is
   remembered and applied when it starts. */
(function () {
  'use strict';
  const HC = (window.HC = window.HC || {});
  const A = (HC.audio = HC.audio || {});
  A.ready = false; A.muted = false;
  A.vol = Object.assign({ master: 0.8, sfx: 0.8, amb: 0.6, music: 0.5 }, A.vol || {});

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = (a) => a[(R() * a.length) | 0];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* =====================================================================================
     Engine — a complete audio graph bound to one (real or offline) AudioContext
     ===================================================================================== */
  function Engine(ctx, offline) {
    const c = (this.ctx = ctx); this.offline = !!offline;
    this.live = 0; this.spawned = 0; this.lastSfx = Object.create(null);
    /* master chain: buses -> master -> compressor -> soft clip -> out */
    this.master = c.createGain();
    const comp = (this.comp = c.createDynamicsCompressor());
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.22;
    const post = (this.post = c.createGain()); post.gain.value = 0.72;
    const clip = c.createWaveShaper(); const N = 1024, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1; curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6) * 0.97; }
    clip.curve = curve;
    this.master.connect(comp); comp.connect(post); post.connect(clip); clip.connect(c.destination);
    this.sfxBus = c.createGain(); this.ambBus = c.createGain(); this.musBus = c.createGain();
    this.sfxBus.connect(this.master); this.ambBus.connect(this.master); this.musBus.connect(this.master);
    /* pin the whole mix path to stereo: a mono->stereo switch mid-stream makes the compressor click */
    for (const n of [this.sfxBus, this.ambBus, this.musBus, this.master, comp, post, clip]) { try { n.channelCount = 2; n.channelCountMode = 'explicit'; n.channelInterpretation = 'speakers'; } catch (e) { /* older engines */ } }
    this._m0 = { vol: 1, pan: 0, rate: 1, dst: this.sfxBus }; this._m = this._m0;
    this._bufs = {};
    this.applyVolume(true);
    this._buildAmb();
    this.amb = null; this.mus = null; this.eng = null; this.sir = null;
    this._lastTick = c.currentTime; this._bikeAcc = 0;
  }
  const EP = Engine.prototype;

  EP.applyVolume = function (snap) {
    const v = A.vol, t = this.ctx.currentTime, set = (p, x) => { if (snap) p.setValueAtTime(x, t); else p.setTargetAtTime(x, t, 0.05); };
    set(this.master.gain, A.muted ? 0 : clamp(v.master, 0, 1));
    set(this.sfxBus.gain, clamp(v.sfx, 0, 1) * 1.7); set(this.ambBus.gain, clamp(v.amb, 0, 1) * 0.62); set(this.musBus.gain, clamp(v.music, 0, 1));
  };

  /* ---------- noise buffers (shared, looped) ---------- */
  EP.buf = function (color) {
    let b = this._bufs[color]; if (b) return b;
    const sr = this.ctx.sampleRate, n = Math.floor(sr * (color === 'white' ? 1.5 : 3));
    b = this.ctx.createBuffer(1, n, sr); const d = b.getChannelData(0);
    if (color === 'white') { for (let i = 0; i < n; i++) d[i] = R() * 2 - 1; }
    else if (color === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < n; i++) {
        const w = R() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
    } else { /* brown: leaky integrator, de-trended so the loop point is seamless */
      let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (R() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
      const drift = d[n - 1] - d[0]; for (let i = 0; i < n; i++) d[i] -= (drift * i) / n;
    }
    this._bufs[color] = b; return b;
  };

  /* ---------- transient voice primitives ---------- */
  EP._track = function (src, nodes) {
    const self = this; this.live += nodes.length; this.spawned += nodes.length;
    src.onended = function () { for (let i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) { /* gone */ } } self.live -= nodes.length; src.onended = null; };
  };
  EP._env = function (g, t, dur, a, vol, flat, r) {
    const p = g.gain; vol = Math.max(0.0002, vol); a = Math.min(a, dur * 0.5);
    p.value = 0;            /* silent until the envelope starts (a source can begin a sample before its first event) */
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(vol, t + a);
    if (flat) { r = Math.min(r || 0.03, dur - a); p.setValueAtTime(vol, t + dur - r); p.linearRampToValueAtTime(0.0001, t + dur); }
    else p.exponentialRampToValueAtTime(0.0001, t + dur);
  };
  EP._filt = function (s, t, dur, k) {
    const f = this.ctx.createBiquadFilter(); f.type = s.type || 'lowpass';
    f.frequency.setValueAtTime(clamp(s.f * k, 10, 20000), t);
    if (s.f2) f.frequency.exponentialRampToValueAtTime(clamp(s.f2 * k, 10, 20000), t + dur);
    f.Q.value = s.q != null ? s.q : 0.7; return f;
  };
  EP._out = function (node, nodes, o) {
    const m = this._m, pan = o.pan != null ? o.pan : m.pan;
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); node.connect(p); node = p; nodes.push(p); }
    node.connect(o.dst || m.dst);
  };
  /* tone({type, f, f2, lin, gd, det, t, dur, a, vol, flat, r, filt:{type,f,f2,q}, vib:{rate,depth}, pan, dst}) */
  EP.tone = function (o) {
    const c = this.ctx, m = this._m, k = m.rate, t = o.t != null ? o.t : c.currentTime, dur = o.dur || 0.15;
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(clamp(o.f * k, 1, 20000), t);
    if (o.f2) osc.frequency[o.lin ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](clamp(o.f2 * k, 1, 20000), t + (o.gd || dur));
    if (o.det) osc.detune.value = o.det;
    const g = c.createGain(), nodes = [osc, g]; let node = osc, lfo = null;
    this._env(g, t, dur, o.a != null ? o.a : 0.004, (o.vol != null ? o.vol : 0.2) * m.vol, o.flat, o.r);
    if (o.vib) { lfo = c.createOscillator(); lfo.type = o.vib.type || 'sine'; lfo.frequency.value = o.vib.rate; const lg = c.createGain(); lg.gain.value = o.vib.depth * k; lfo.connect(lg); lg.connect(osc.frequency); nodes.push(lfo, lg); lfo.start(t); lfo.stop(t + dur + 0.03); }
    if (o.filt) { const fl = this._filt(o.filt, t, dur, k); node.connect(fl); node = fl; nodes.push(fl); }
    node.connect(g); this._out(g, nodes, o);
    osc.start(t); osc.stop(t + dur + 0.03); this._track(osc, nodes);
  };
  /* noise({color, t, dur, a, vol, flat, r, rate, filt, pan, dst}) */
  EP.noise = function (o) {
    const c = this.ctx, m = this._m, t = o.t != null ? o.t : c.currentTime, dur = o.dur || 0.1;
    const src = c.createBufferSource(), b = this.buf(o.color || 'white'); src.buffer = b; src.loop = true;
    src.playbackRate.value = clamp((o.rate || 1) * m.rate, 0.05, 8);
    const g = c.createGain(), nodes = [src, g]; let node = src;
    this._env(g, t, dur, o.a != null ? o.a : 0.002, (o.vol != null ? o.vol : 0.2) * m.vol, o.flat, o.r);
    if (o.filt) { const fl = this._filt(o.filt, t, dur, m.rate); node.connect(fl); node = fl; nodes.push(fl); }
    node.connect(g); this._out(g, nodes, o);
    src.start(t, R() * (b.duration - 0.1)); src.stop(t + dur + 0.03); this._track(src, nodes);
  };
  /* bell-ish partial stack */
  EP.bell = function (t, f, dur, vol, o) {
    o = o || {}; const parts = o.parts || [1, 2.76, 5.4], amps = o.amps || [1, 0.45, 0.2];
    for (let i = 0; i < parts.length; i++) this.tone({ t, f: f * parts[i], dur: dur / (1 + i * 0.6), vol: vol * amps[i], a: 0.002, dst: o.dst, pan: o.pan, type: o.type });
  };
  EP.arp = function (t, notes, step, o) { for (let i = 0; i < notes.length; i++) this.tone(Object.assign({}, o, { t: t + i * step, f: notes[i] })); };

  /* =====================================================================================
     SFX
     ===================================================================================== */
  const GAP = { step_concrete: 0.1, step_wood: 0.1, step_grass: 0.1, step_wet: 0.1, type: 0.035, tick: 0.03, smg: 0.045, pistol: 0.06, shotgun: 0.12, rifle: 0.08, thunder: 0.6, horn: 0.15, horn_truck: 0.2, crash: 0.15, crowd_cheer: 0.5, alarm: 0.9, sizzle: 0.4, pour: 0.3, skid: 0.25, hit: 0.05, punch: 0.06, chips: 0.05, cards: 0.05, coin: 0.04 };
  const SFX = {
    blip(e, t) { e.tone({ t, type: 'square', f: 880, dur: 0.05, vol: 0.09 }); e.tone({ t: t + 0.045, type: 'square', f: 1320, dur: 0.07, vol: 0.09 }); },
    click(e, t) { e.noise({ t, dur: 0.018, vol: 0.3, filt: { type: 'highpass', f: 2800 } }); e.tone({ t, f: 1900, dur: 0.012, vol: 0.12 }); },
    error(e, t) { for (let i = 0; i < 2; i++) e.tone({ t: t + i * 0.13, type: 'sawtooth', f: 196, f2: 150, dur: 0.14, vol: 0.2, filt: { f: 900 } }); },
    good(e, t) { e.arp(t, [659, 988], 0.075, { type: 'triangle', dur: 0.14, vol: 0.2 }); },
    cash(e, t) { e.noise({ t, dur: 0.05, vol: 0.2, filt: { type: 'bandpass', f: 2600, q: 1.5 } }); e.bell(t + 0.05, 1568, 0.5, 0.16); e.bell(t + 0.13, 2093, 0.6, 0.16); },
    coin(e, t) { e.tone({ t, type: 'square', f: 988, dur: 0.05, vol: 0.1 }); e.tone({ t: t + 0.05, type: 'square', f: 1319, dur: 0.25, vol: 0.1 }); },
    buy(e, t) { e.arp(t, [784, 1047, 1319], 0.06, { type: 'triangle', dur: 0.16, vol: 0.17 }); e.noise({ t, dur: 0.03, vol: 0.12, filt: { type: 'highpass', f: 3000 } }); },
    door(e, t) { e.noise({ t, color: 'brown', dur: 0.14, vol: 0.7, filt: { f: 380 } }); e.tone({ t, f: 120, f2: 64, dur: 0.12, vol: 0.3 }); e.tone({ t, type: 'sawtooth', f: 310, f2: 420, dur: 0.09, vol: 0.02, filt: { type: 'bandpass', f: 900, q: 6 } }); },
    door_shop(e, t) { e.bell(t, 2093, 0.7, 0.13); e.bell(t + 0.17, 2637, 0.9, 0.12); e.noise({ t, color: 'brown', dur: 0.1, vol: 0.3, filt: { f: 400 } }); },
    step_concrete(e, t) { e.noise({ t, color: 'pink', dur: 0.05, vol: 0.75, filt: { type: 'bandpass', f: rnd(750, 1050), q: 1.2 } }); },
    step_wood(e, t) { e.tone({ t, f: rnd(165, 200), f2: 110, dur: 0.06, vol: 0.2 }); e.noise({ t, color: 'pink', dur: 0.04, vol: 0.2, filt: { f: 700 } }); },
    step_grass(e, t) { e.noise({ t, dur: 0.09, a: 0.02, vol: 0.09, filt: { type: 'highpass', f: rnd(2200, 3000) } }); },
    step_wet(e, t) { e.noise({ t, color: 'pink', dur: 0.06, vol: 0.42, filt: { type: 'bandpass', f: 1500, q: 1 } }); e.noise({ t: t + 0.03, dur: 0.1, a: 0.01, vol: 0.07, filt: { type: 'highpass', f: 3800 } }); },
    eat(e, t) { for (let i = 0; i < 3; i++) e.noise({ t: t + i * 0.14, color: 'pink', dur: 0.07, vol: 0.4, filt: { type: 'bandpass', f: rnd(900, 1500), q: 1.5 } }); },
    drink(e, t) { for (let i = 0; i < 3; i++) e.tone({ t: t + i * 0.16, f: rnd(280, 330), f2: 170, dur: 0.09, vol: 0.22 }); },
    sip(e, t) { e.noise({ t, dur: 0.22, a: 0.1, vol: 0.09, filt: { type: 'bandpass', f: 2600, f2: 4200, q: 2 } }); e.tone({ t: t + 0.26, f: 300, f2: 180, dur: 0.09, vol: 0.2 }); },
    sleep(e, t) { e.arp(t, [523, 392, 330, 262], 0.28, { type: 'sine', dur: 0.7, vol: 0.14, a: 0.05 }); },
    levelup(e, t) { e.arp(t, [523, 659, 784, 1047], 0.085, { type: 'square', dur: 0.16, vol: 0.09 }); e.arp(t, [262, 330, 392, 523], 0.085, { type: 'triangle', dur: 0.2, vol: 0.14 }); e.bell(t + 0.34, 2093, 0.8, 0.09); },
    notif(e, t) { e.tone({ t, f: 1175, dur: 0.12, vol: 0.15 }); e.tone({ t: t + 0.11, f: 1568, dur: 0.28, vol: 0.15 }); },
    phone_open(e, t) { e.tone({ t, f: 620, f2: 1240, dur: 0.09, vol: 0.14 }); e.noise({ t, dur: 0.02, vol: 0.08, filt: { type: 'highpass', f: 4000 } }); },
    phone_close(e, t) { e.tone({ t, f: 1240, f2: 620, dur: 0.09, vol: 0.14 }); },
    type(e, t) { e.noise({ t, dur: 0.014, vol: 0.22, filt: { type: 'bandpass', f: rnd(1800, 3200), q: 1.2 } }); e.tone({ t, f: rnd(700, 900), dur: 0.02, vol: 0.05 }); },
    stamp(e, t) { e.noise({ t, color: 'brown', dur: 0.1, vol: 0.8, filt: { f: 320 } }); e.tone({ t, f: 95, f2: 50, dur: 0.1, vol: 0.3 }); e.noise({ t, dur: 0.02, vol: 0.12, filt: { type: 'highpass', f: 2500 } }); },
    scan(e, t) { e.tone({ t, type: 'square', f: 2350, dur: 0.075, vol: 0.09, flat: true, r: 0.01 }); },
    tick(e, t) { e.tone({ t, f: 3000, dur: 0.012, vol: 0.12 }); e.noise({ t, dur: 0.008, vol: 0.1, filt: { type: 'highpass', f: 5000 } }); },
    pour(e, t) { e.noise({ t, color: 'pink', dur: 0.8, a: 0.06, flat: true, r: 0.15, vol: 0.22, filt: { type: 'bandpass', f: 900, f2: 2600, q: 2.5 } }); for (let i = 0; i < 6; i++) e.tone({ t: t + 0.1 + i * 0.11, f: rnd(500, 900), f2: rnd(900, 1500), dur: 0.05, vol: 0.05 }); },
    sizzle(e, t) { e.noise({ t, dur: 0.9, a: 0.05, flat: true, r: 0.3, vol: 0.12, filt: { type: 'highpass', f: 4200 } }); for (let i = 0; i < 8; i++) e.noise({ t: t + rnd(0, 0.8), dur: 0.02, vol: 0.12, filt: { type: 'bandpass', f: rnd(3000, 7000), q: 4 } }); },
    drill(e, t) { e.tone({ t, type: 'sawtooth', f: 170, f2: 210, dur: 0.55, flat: true, r: 0.08, a: 0.04, vol: 0.14, vib: { rate: 38, depth: 30, type: 'square' }, filt: { f: 2400 } }); e.noise({ t, dur: 0.55, flat: true, r: 0.08, a: 0.04, vol: 0.07, filt: { type: 'bandpass', f: 3200, q: 2 } }); },
    unlock(e, t) { SFX.click(e, t); SFX.click(e, t + 0.09); e.tone({ t: t + 0.1, f: 880, f2: 1320, dur: 0.12, vol: 0.1 }); },
    lock_fail(e, t) { SFX.click(e, t); e.tone({ t: t + 0.04, type: 'square', f: 140, dur: 0.14, vol: 0.12, filt: { f: 700 } }); },
    alarm(e, t) { for (let i = 0; i < 4; i++) { e.tone({ t: t + i * 0.3, type: 'square', f: 932, dur: 0.15, flat: true, vol: 0.1, filt: { f: 3000 } }); e.tone({ t: t + i * 0.3 + 0.15, type: 'square', f: 698, dur: 0.15, flat: true, vol: 0.1, filt: { f: 3000 } }); } return 1.3; },
    bball_bounce(e, t) { e.tone({ t, f: 150, f2: 70, dur: 0.07, vol: 0.5 }); e.noise({ t, color: 'pink', dur: 0.035, vol: 0.35, filt: { f: 900 } }); },
    bball_rim(e, t) { e.tone({ t, type: 'square', f: 410, f2: 380, dur: 0.09, vol: 0.12 }); e.bell(t, 733, 0.25, 0.1); e.noise({ t, dur: 0.02, vol: 0.2, filt: { type: 'highpass', f: 2500 } }); },
    bball_board(e, t) { e.tone({ t, f: 210, f2: 120, dur: 0.08, vol: 0.4 }); e.noise({ t, color: 'brown', dur: 0.06, vol: 0.5, filt: { f: 600 } }); },
    spray(e, t) { e.noise({ t, dur: 0.42, a: 0.02, vol: 0.22, filt: { type: 'highpass', f: 4200, q: 0.6 } }); },
    bball_net(e, t) { e.noise({ t, dur: 0.16, a: 0.01, vol: 0.32, filt: { type: 'bandpass', f: 3200, f2: 1400, q: 0.9 } }); },
    punch(e, t) { e.noise({ t, color: 'pink', dur: 0.09, vol: 0.9, filt: { f: 520 } }); e.tone({ t, f: 160, f2: 55, dur: 0.11, vol: 0.5 }); },
    swing(e, t) { e.noise({ t, color: 'pink', dur: 0.16, a: 0.05, vol: 0.65, filt: { type: 'bandpass', f: 700, f2: 2600, q: 1.6 } }); },
    hit(e, t) { e.noise({ t, dur: 0.05, vol: 0.4, filt: { type: 'bandpass', f: 1500, q: 0.9 } }); e.tone({ t, f: 210, f2: 85, dur: 0.09, vol: 0.4 }); },
    hurt(e, t) { e.tone({ t, type: 'sawtooth', f: 310, f2: 150, dur: 0.22, vol: 0.5, filt: { type: 'bandpass', f: 800, q: 2 } }); e.noise({ t, dur: 0.05, vol: 0.2, filt: { f: 900 } }); },
    pistol(e, t) { e.noise({ t, dur: 0.13, vol: 0.9, filt: { f: 4200, f2: 500 } }); e.tone({ t, f: 190, f2: 48, dur: 0.11, vol: 0.6 }); e.noise({ t: t + 0.03, color: 'pink', dur: 0.4, vol: 0.2, filt: { f: 900, f2: 250 } }); },
    smg(e, t) { e.noise({ t, dur: 0.08, vol: 0.7, filt: { f: 5200, f2: 800 } }); e.tone({ t, f: 240, f2: 70, dur: 0.06, vol: 0.4 }); e.noise({ t: t + 0.02, color: 'pink', dur: 0.2, vol: 0.12, filt: { f: 1100, f2: 300 } }); },
    shotgun(e, t) { e.noise({ t, dur: 0.3, vol: 1.1, filt: { f: 3000, f2: 260 } }); e.tone({ t, f: 130, f2: 34, dur: 0.22, vol: 0.8 }); e.noise({ t: t + 0.05, color: 'brown', dur: 0.75, vol: 0.6, filt: { f: 600, f2: 120 } }); return 1; },
    rifle(e, t) { e.noise({ t, dur: 0.06, vol: 0.8, filt: { type: 'highpass', f: 900 } }); e.noise({ t, dur: 0.24, vol: 0.8, filt: { f: 2600, f2: 380 } }); e.tone({ t, f: 170, f2: 40, dur: 0.14, vol: 0.6 }); e.noise({ t: t + 0.06, color: 'pink', dur: 0.9, vol: 0.2, filt: { f: 1200, f2: 180 } }); return 1.1; },
    reload(e, t) { const mc = (tt) => { e.noise({ t: tt, dur: 0.025, vol: 0.3, filt: { type: 'bandpass', f: 2400, q: 2 } }); e.tone({ t: tt, type: 'square', f: 1750, dur: 0.02, vol: 0.05 }); }; mc(t); e.noise({ t: t + 0.08, dur: 0.12, a: 0.03, vol: 0.1, filt: { type: 'bandpass', f: 1800, f2: 3200, q: 3 } }); mc(t + 0.25); mc(t + 0.31); },
    empty(e, t) { e.noise({ t, dur: 0.02, vol: 0.55, filt: { type: 'bandpass', f: 2000, q: 3 } }); e.tone({ t, type: 'square', f: 1200, dur: 0.015, vol: 0.09 }); },
    glass_break(e, t) { e.noise({ t, dur: 0.28, vol: 0.5, filt: { type: 'highpass', f: 3200 } }); for (let i = 0; i < 9; i++) e.tone({ t: t + rnd(0, 0.3), f: rnd(2800, 7500), dur: rnd(0.08, 0.3), vol: 0.07 }); },
    horn(e, t) { e.tone({ t, type: 'sawtooth', f: 440, dur: 0.36, flat: true, r: 0.05, a: 0.015, vol: 0.13, filt: { f: 2200 } }); e.tone({ t, type: 'sawtooth', f: 554, dur: 0.36, flat: true, r: 0.05, a: 0.015, vol: 0.11, filt: { f: 2200 } }); },
    horn_truck(e, t) { e.tone({ t, type: 'sawtooth', f: 185, dur: 0.75, flat: true, r: 0.1, a: 0.03, vol: 0.2, filt: { f: 1300 } }); e.tone({ t, type: 'sawtooth', f: 233, dur: 0.75, flat: true, r: 0.1, a: 0.03, vol: 0.17, filt: { f: 1300 } }); return 0.9; },
    crash(e, t) { e.noise({ t, dur: 0.55, vol: 1.1, filt: { f: 3400, f2: 200 } }); e.tone({ t, f: 110, f2: 38, dur: 0.3, vol: 0.7 }); for (let i = 0; i < 6; i++) e.tone({ t: t + rnd(0, 0.25), type: 'square', f: rnd(500, 2600), dur: rnd(0.05, 0.25), vol: 0.05, filt: { f: 4000 } }); e.noise({ t: t + 0.15, dur: 0.4, vol: 0.14, filt: { type: 'highpass', f: 4000 } }); return 0.9; },
    skid(e, t) { e.noise({ t, color: 'pink', dur: 0.65, a: 0.03, flat: true, r: 0.2, vol: 0.9, filt: { type: 'bandpass', f: 2300, f2: 1500, q: 7 } }); e.tone({ t, type: 'sawtooth', f: 1900, f2: 1350, dur: 0.6, a: 0.03, flat: true, r: 0.2, vol: 0.02, filt: { type: 'bandpass', f: 1800, q: 5 } }); return 0.8; },
    engine_start(e, t) { for (let i = 0; i < 5; i++) e.tone({ t: t + i * 0.085, type: 'sawtooth', f: 62, f2: 78, dur: 0.07, vol: 0.4, filt: { f: 800 } }); e.tone({ t: t + 0.44, type: 'sawtooth', f: 60, f2: 150, lin: true, gd: 0.22, dur: 0.7, flat: true, r: 0.4, a: 0.03, vol: 0.3, filt: { f: 900, f2: 500 } }); e.noise({ t: t + 0.44, color: 'pink', dur: 0.6, vol: 0.2, filt: { f: 700 } }); return 1.2; },
    car_door(e, t) { e.noise({ t, color: 'brown', dur: 0.1, vol: 0.9, filt: { f: 520 } }); e.tone({ t, f: 150, f2: 78, dur: 0.09, vol: 0.4 }); e.noise({ t: t + 0.005, dur: 0.02, vol: 0.14, filt: { type: 'highpass', f: 2200 } }); },
    bike_bell(e, t) { e.bell(t, 2637, 0.6, 0.12, { parts: [1, 1.335, 2.7], amps: [1, 0.6, 0.2] }); e.bell(t + 0.14, 2637, 0.9, 0.12, { parts: [1, 1.335, 2.7], amps: [1, 0.6, 0.2] }); },
    siren_chirp(e, t) { e.tone({ t, type: 'square', f: 700, f2: 1450, gd: 0.13, dur: 0.14, flat: true, r: 0.01, vol: 0.09, filt: { f: 3000 } }); e.tone({ t: t + 0.14, type: 'square', f: 1450, f2: 700, dur: 0.16, flat: true, vol: 0.09, filt: { f: 3000 } }); },
    thunder(e, t) { e.noise({ t, dur: 0.45, vol: 0.7, filt: { f: 3200, f2: 260 } }); e.noise({ t: t + 0.05, color: 'brown', dur: 3.6, a: 0.25, vol: 1.6, filt: { f: 260, f2: 55 } }); e.noise({ t: t + 0.7, color: 'brown', dur: 1.6, a: 0.3, vol: 0.9, filt: { f: 180, f2: 60 } }); e.tone({ t, f: 60, f2: 28, dur: 1.4, vol: 0.5 }); return 4; },
    splash(e, t) { e.noise({ t, color: 'pink', dur: 0.38, vol: 0.6, filt: { type: 'bandpass', f: 1100, f2: 380, q: 0.8 } }); e.noise({ t: t + 0.05, dur: 0.35, a: 0.04, vol: 0.12, filt: { type: 'highpass', f: 3600 } }); },
    slot_spin(e, t) { for (let i = 0; i < 10; i++) e.tone({ t: t + i * 0.045, type: 'square', f: 420 + i * 70, dur: 0.035, vol: 0.07 }); },
    slot_win(e, t) { for (let r = 0; r < 2; r++) e.arp(t + r * 0.36, [784, 988, 1175, 1568, 1976], 0.06, { type: 'square', dur: 0.1, vol: 0.08 }); for (let i = 0; i < 7; i++) e.bell(t + 0.25 + i * 0.07, rnd(2400, 3600), 0.15, 0.05); return 1.1; },
    chips(e, t) { for (let i = 0; i < 4; i++) { const tt = t + i * rnd(0.035, 0.06); e.tone({ t: tt, f: rnd(2700, 3700), dur: 0.025, vol: 0.12 }); e.noise({ t: tt, dur: 0.012, vol: 0.12, filt: { type: 'highpass', f: 3500 } }); } },
    cards(e, t) { for (let i = 0; i < 2; i++) e.noise({ t: t + i * 0.07, dur: 0.045, a: 0.012, vol: 0.2, filt: { type: 'bandpass', f: 3200, q: 1 } }); },
    crowd_cheer(e, t) { e.noise({ t, color: 'pink', dur: 1.6, a: 0.45, flat: true, r: 0.8, vol: 0.6, filt: { type: 'bandpass', f: 1100, f2: 1500, q: 0.6 } }); e.noise({ t: t + 0.1, dur: 1.3, a: 0.5, flat: true, r: 0.7, vol: 0.1, filt: { type: 'bandpass', f: 2800, q: 1 } }); for (let i = 0; i < 5; i++) e.tone({ t: t + rnd(0.1, 0.9), f: rnd(600, 900), f2: rnd(1000, 1500), dur: 0.3, a: 0.08, vol: 0.03 }); return 1.8; },
    register(e, t) { e.noise({ t, color: 'pink', dur: 0.06, vol: 0.6, filt: { f: 900 } }); e.tone({ t, f: 140, f2: 80, dur: 0.07, vol: 0.3 }); e.bell(t + 0.07, 2093, 0.6, 0.15); e.noise({ t: t + 0.18, color: 'pink', dur: 0.12, a: 0.03, vol: 0.2, filt: { type: 'bandpass', f: 700, q: 1 } }); },
    elevator_ding(e, t) { e.bell(t, 1568, 1.1, 0.16, { parts: [1, 2, 3.01], amps: [1, 0.35, 0.12] }); },
    metro_chime(e, t) { e.arp(t, [659, 523, 784], 0.3, { dur: 0.55, vol: 0.14, a: 0.01 }); e.arp(t, [1318, 1046, 1568], 0.3, { dur: 0.4, vol: 0.04, a: 0.01 }); return 1.3; },
    camera(e, t) { e.noise({ t, dur: 0.022, vol: 0.3, filt: { type: 'highpass', f: 1500 } }); e.noise({ t: t + 0.065, dur: 0.03, vol: 0.3, filt: { type: 'bandpass', f: 2600, q: 1 } }); e.tone({ t, f: 4000, dur: 0.02, vol: 0.04 }); },
    paper(e, t) { for (let i = 0; i < 2; i++) e.noise({ t: t + i * 0.1, dur: 0.11, a: 0.03, vol: 0.14, filt: { type: 'bandpass', f: rnd(2600, 3600), q: 0.9 } }); },
    trash(e, t) { for (const f of [420, 617, 878]) e.tone({ t, type: 'square', f, dur: 0.3, vol: 0.06, filt: { f: 2600 } }); e.noise({ t, color: 'pink', dur: 0.14, vol: 0.6, filt: { f: 800 } }); e.noise({ t: t + 0.12, color: 'pink', dur: 0.1, vol: 0.3, filt: { f: 600 } }); },
    wrench(e, t) { for (let i = 0; i < 6; i++) e.noise({ t: t + i * 0.04, dur: 0.016, vol: 0.3, filt: { type: 'bandpass', f: 2500, q: 3 } }); e.tone({ t: t + 0.26, type: 'triangle', f: 1480, dur: 0.25, vol: 0.07 }); e.tone({ t: t + 0.26, f: 2210, dur: 0.18, vol: 0.04 }); }
  };
  A.sfxNames = Object.keys(SFX);

  EP.sfx = function (name, o) {
    o = o || {}; let fn = SFX[name]; if (!fn) { name = 'blip'; fn = SFX.blip; }
    const now = this.ctx.currentTime, last = this.lastSfx[name];
    if (last != null && now - last < (GAP[name] || 0.03)) return false;
    this.lastSfx[name] = now;
    this._m = { vol: o.vol == null ? 1 : o.vol, pan: o.pan || 0, rate: o.rate || 1, dst: o.dst || this.sfxBus };
    try { fn(this, now + 0.004, o); } finally { this._m = this._m0; }
    return true;
  };

  /* =====================================================================================
     AMBIENCE
     ===================================================================================== */
  EP._loop = function (color, rate) {
    const s = this.ctx.createBufferSource(), b = this.buf(color); s.buffer = b; s.loop = true; if (rate) s.playbackRate.value = rate;
    s.start(0, R() * (b.duration - 0.2)); return s;
  };
  EP._bq = function (type, f, q) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q == null ? 0.7 : q; return n; };
  EP._gain = function (v) { const g = this.ctx.createGain(); g.gain.value = v; return g; };
  EP._lfo = function (rate, depth, target, type) { const o = this.ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = rate; const g = this._gain(depth); o.connect(g); g.connect(target); o.start(0); return o; };
  const chain = function () { for (let i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[arguments.length - 1]; };

  EP._buildAmb = function () {
    const c = this.ctx, L = (this.L = {});
    /* outdoor bus: muffled + attenuated when the listener is inside */
    this.outIn = this._gain(1); this.outLP = this._bq('lowpass', 18000, 0.5); this.outGain = this._gain(1);
    chain(this.outIn, this.outLP, this.outGain, this.ambBus);
    /* "far" send: distant events, low-passed with a little slap echo */
    this.far = this._gain(1); const fl = this._bq('lowpass', 1500, 0.5), dl = c.createDelay(0.5), fb = this._gain(0.32);
    dl.delayTime.value = 0.21; chain(this.far, fl, this.outIn); fl.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(this.outIn);
    this.evOut = this._gain(1); this.evOut.connect(this.outIn);
    this.evIn = this._gain(1); this.evIn.connect(this.ambBus);
    const layer = (name, dst) => { const g = this._gain(0); L[name] = { g, v: 0, dst: dst || this.outIn, on: false, offAt: 0 }; return g; };
    /* traffic */
    chain(this._loop('brown'), this._bq('lowpass', 170, 0.6), layer('hum'));
    { const m = this._gain(0.6); chain(this._loop('pink'), this._bq('bandpass', 650, 0.5), m, layer('whoosh')); this._lfo(0.11, 0.32, m.gain); this._lfo(0.043, 0.2, m.gain); }
    /* rain */
    chain(this._loop('white'), this._bq('highpass', 5200, 0.5), layer('rainHi'));
    { const m = this._gain(0.8); chain(this._loop('pink', 1.2), this._bq('bandpass', 1300, 0.45), m, layer('rainLo')); this._lfo(0.19, 0.15, m.gain); }
    /* wind */
    { const f = this._bq('bandpass', 420, 1.3), m = this._gain(0.6); chain(this._loop('pink'), f, m, layer('wind')); this._lfo(0.07, 230, f.frequency); this._lfo(0.031, 110, f.frequency); this._lfo(0.09, 0.35, m.gain); }
    /* babble: three formant bands of pink noise, each breathing on its own */
    { const src = this._loop('pink', 0.9), sum = this._gain(1);
      [[480, 0.37], [1050, 0.61], [2200, 0.83]].forEach((b, i) => { const f = this._bq('bandpass', b[0], 2.2), m = this._gain(0.55); chain(src, f, m, sum); this._lfo(b[1], 0.3, m.gain); this._lfo(b[1] * 3.1 + i, 0.14, m.gain); this._lfo(0.13 + i * 0.05, b[0] * 0.18, f.frequency); });
      sum.connect(layer('crowd')); const lp = this._bq('lowpass', 2400, 0.5); sum.connect(lp); lp.connect(layer('crowdIn', this.ambBus)); }
    /* waves */
    { const m = this._gain(0.5), m2 = this._gain(0.25), w = layer('waves'); chain(this._loop('brown'), this._bq('lowpass', 520, 0.5), m, w); chain(this._loop('pink'), this._bq('highpass', 1800, 0.5), m2, w);
      this._lfo(0.125, 0.42, m.gain); this._lfo(0.125, 0.22, m2.gain); this._lfo(0.052, 0.12, m.gain); }
    /* machinery */
    { const sum = this._gain(1), lp = this._bq('lowpass', 230, 1), o1 = c.createOscillator(), o2 = c.createOscillator(), m = this._gain(0.7);
      o1.type = 'sawtooth'; o1.frequency.value = 55; o2.type = 'sawtooth'; o2.frequency.value = 82.8; o1.connect(lp); o2.connect(lp); lp.connect(m); m.connect(sum); o1.start(0); o2.start(0);
      this._lfo(7.3, 0.25, m.gain); chain(this._loop('pink'), this._bq('bandpass', 2500, 3), this._gain(0.12), sum);
      sum.connect(layer('machine')); sum.connect(layer('machineIn', this.ambBus)); }
    /* crickets */
    { const out = layer('crickets'); [[4300, 27, 0.57], [3880, 31, 0.83]].forEach((k) => { const o = c.createOscillator(); o.frequency.value = k[0]; const a1 = this._gain(0), a2 = this._gain(0); chain(o, a1, a2, out); o.start(0); this._lfo(k[1], 0.5, a1.gain, 'square'); a1.gain.value = 0.5; a2.gain.value = 0.5; this._lfo(k[2], 0.5, a2.gain); }); }
    /* interior beds */
    chain(this._loop('brown'), this._bq('lowpass', 330, 0.5), layer('hvac', this.ambBus));
    { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const s = c.createOscillator(); s.frequency.value = 60; const fl2 = layer('fluoro', this.ambBus); chain(o, this._bq('bandpass', 2400, 9), fl2); chain(s, this._gain(0.5), fl2); o.start(0); s.start(0); }
    chain(this._loop('brown', 0.7), this._bq('lowpass', 130, 0.5), layer('room', this.ambBus));
    { const m = this._gain(0.6); chain(this._loop('brown', 0.6), this._bq('lowpass', 95, 0.7), m, layer('rumble', this.ambBus)); this._lfo(0.23, 0.3, m.gain); this._lfo(0.61, 0.15, m.gain); }
    /* beat-driven layers */
    { const lp = this._bq('lowpass', 150, 0.8); lp.connect(this.outIn); layer('thump', lp); }
    layer('club', this.ambBus);
    this.beatT = 0; this.beatN = 0;
    this.P = { district: null, indoor: null, rain: 0, wind: 0, night: 0, traffic: 0, crowd: 0, water: 0 };
  };

  const DT = { /* per-district character: traffic mult, siren rate, horn rate, birds */
    downtown: { tr: 1.15, siren: 0.012, horn: 0.06, birds: 0.04 }, oldtown: { tr: 0.7, siren: 0.007, horn: 0.03, birds: 0.12 },
    ent: { tr: 0.9, siren: 0.01, horn: 0.035, birds: 0.03 }, industrial: { tr: 1.0, siren: 0.008, horn: 0.03, birds: 0.02 },
    intl: { tr: 0.6, siren: 0.005, horn: 0.03, birds: 0.08 }, waterfront: { tr: 0.45, siren: 0.003, horn: 0.015, birds: 0.1 },
    hills: { tr: 0.28, siren: 0.0015, horn: 0.006, birds: 0.26 }, suburb: { tr: 0.32, siren: 0.002, horn: 0.008, birds: 0.22 }, yards: { tr: 0.5, siren: 0.004, horn: 0.02, birds: 0.06 }, none: { tr: 0.6, siren: 0.004, horn: 0.02, birds: 0.05 }
  };
  const QUIET_IN = { club: 0.04, casino: 0.05, arcade: 0.05, cinema: 0.03, metro: 0.05 };

  EP.setAmbience = function (params, snap) {
    const p = (this.P = Object.assign({ district: null, indoor: null, rain: 0, wind: 0, night: 0, traffic: 0, crowd: 0, water: 0 }, params || {}));
    for (const k of ['rain', 'wind', 'night', 'traffic', 'crowd', 'water']) p[k] = clamp(+p[k] || 0, 0, 1);
    const d = DT[p.district] || DT.none, D = p.district, I = p.indoor, T = {};
    T.hum = 0.05 + p.traffic * 0.5 * d.tr; if (D === 'hills') T.hum *= 0.6;
    T.whoosh = p.traffic * 0.3 * d.tr;
    T.rainHi = Math.pow(p.rain, 1.2) * 0.2; T.rainLo = p.rain * p.rain * 0.55;
    T.wind = p.wind * 0.4 + (D === 'waterfront' ? 0.05 : D === 'hills' ? 0.03 : 0);
    T.crowd = p.crowd * 0.32 * (D === 'ent' || D === 'intl' ? 1.25 : D === 'hills' ? 0.5 : 1);
    T.waves = Math.max(p.water, D === 'waterfront' ? 0.45 : 0) * 0.42;
    T.machine = D === 'industrial' ? 0.13 * (1 - 0.5 * p.night) : 0;
    T.crickets = p.night * (D === 'hills' ? 0.085 : D === 'suburb' ? 0.075 : D === 'waterfront' ? 0.03 : D === 'oldtown' ? 0.02 : 0) * (1 - p.rain);
    T.thump = D === 'ent' ? p.night * 0.55 : 0;
    T.crowdIn = 0; T.machineIn = 0; T.hvac = 0; T.fluoro = 0; T.room = 0; T.rumble = 0; T.club = 0;
    switch (I) {
      case 'shop': T.fluoro = 0.022; T.hvac = 0.05; T.crowdIn = p.crowd * 0.09; break;
      case 'restaurant': T.crowdIn = 0.12 + p.crowd * 0.16; T.hvac = 0.03; break;
      case 'bar': T.crowdIn = 0.16 + p.crowd * 0.16; T.hvac = 0.02; break;
      case 'club': T.club = 0.85; T.crowdIn = 0.12 + p.crowd * 0.08; break;
      case 'casino': T.crowdIn = 0.16 + p.crowd * 0.12; T.hvac = 0.03; break;
      case 'arcade': T.crowdIn = 0.09 + p.crowd * 0.08; T.fluoro = 0.012; break;
      case 'office': T.hvac = 0.1; T.fluoro = 0.008; T.crowdIn = p.crowd * 0.03; break;
      case 'home': T.room = 0.07; break;
      case 'industrial': T.machineIn = 0.26; T.hvac = 0.05; break;
      case 'lobby': T.hvac = 0.055; T.crowdIn = 0.03 + p.crowd * 0.05; break;
      case 'bank': T.hvac = 0.05; T.crowdIn = 0.035 + p.crowd * 0.04; break;
      case 'gym': T.hvac = 0.06; T.crowdIn = 0.05 + p.crowd * 0.05; break;
      case 'cinema': T.rumble = 0.3; T.crowdIn = 0.02; break;
      case 'metro': T.rumble = 0.2; T.hvac = 0.06; T.crowdIn = 0.07 + p.crowd * 0.08; break;
      default: break;
    }
    const t = this.ctx.currentTime, set = (prm, v, tc) => { if (snap) { prm.cancelScheduledValues(t); prm.setValueAtTime(v, t); } else prm.setTargetAtTime(v, t, tc || 0.4); };
    for (const k in this.L) { const l = this.L[k], v = T[k] || 0; l.v = v;
      if (v > 0) { if (!l.on) { l.g.connect(l.dst); l.on = true; } l.offAt = 0; } else if (l.on) { if (snap) { l.g.disconnect(); l.on = false; } else if (!l.offAt) l.offAt = t + 3; }
      set(l.g.gain, v); }
    set(this.outLP.frequency, I ? (I === 'home' ? 480 : 650) : 18000, 0.25);
    set(this.outGain.gain, I ? (QUIET_IN[I] != null ? QUIET_IN[I] : 0.24) : 1, 0.25);
    this.amb = p;
  };

  /* ---------- ambience one-shot events ---------- */
  const EV = {
    farSiren(e, t) { const f = rnd(760, 880), d = rnd(4.5, 7.5); e.tone({ t, type: 'square', f, dur: d, a: 1.6, flat: true, r: 2.2, vol: 0.05, vib: { rate: rnd(0.4, 0.6), depth: 170 }, filt: { f: 1100 }, dst: e.far, pan: rnd(-0.7, 0.7) }); },
    farHorn(e, t) { const k = rnd(0.8, 1.15), d = rnd(0.15, 0.5), pan = rnd(-0.8, 0.8); for (const f of [415, 523]) e.tone({ t, type: 'sawtooth', f: f * k, dur: d, flat: true, r: 0.04, a: 0.02, vol: 0.05, filt: { f: 1500 }, dst: e.far, pan }); if (R() < 0.3) for (const f of [415, 523]) e.tone({ t: t + d + 0.12, type: 'sawtooth', f: f * k, dur: d, flat: true, r: 0.04, a: 0.02, vol: 0.05, filt: { f: 1500 }, dst: e.far, pan }); },
    birds(e, t) { const base = rnd(2600, 4400), n = 2 + ((R() * 4) | 0), pan = rnd(-0.8, 0.8); for (let i = 0; i < n; i++) e.tone({ t: t + i * rnd(0.09, 0.14), f: base * rnd(0.9, 1.1), f2: base * rnd(1.15, 1.5), gd: 0.04, dur: rnd(0.05, 0.09), vol: 0.035, a: 0.008, dst: e.evOut, pan }); },
    gull(e, t) { const n = 1 + ((R() * 3) | 0), pan = rnd(-0.8, 0.8), k = rnd(0.9, 1.15); for (let i = 0; i < n; i++) { const tt = t + i * 0.42; e.tone({ t: tt, type: 'triangle', f: 1050 * k, f2: 1500 * k, dur: 0.12, a: 0.02, flat: true, r: 0.02, vol: 0.04, dst: e.far, pan }); e.tone({ t: tt + 0.12, type: 'triangle', f: 1500 * k, f2: 820 * k, dur: 0.26, a: 0.01, vol: 0.04, dst: e.far, pan }); } },
    buoy(e, t) { e.bell(t, rnd(600, 650), 2.4, 0.045, { parts: [1, 1.5, 2.4], amps: [1, 0.5, 0.25], dst: e.far, pan: rnd(-0.5, 0.5) }); },
    hammer(e, t) { const n = 3 + ((R() * 4) | 0), pan = rnd(-0.7, 0.7), sp = rnd(0.28, 0.36); for (let i = 0; i < n; i++) { e.noise({ t: t + i * sp, dur: 0.045, vol: 0.2, filt: { type: 'bandpass', f: 1300, q: 1.5 }, dst: e.far, pan }); e.tone({ t: t + i * sp, f: 230, f2: 170, dur: 0.06, vol: 0.12, dst: e.far, pan }); } },
    clank(e, t, dst) { const f = rnd(280, 620), pan = rnd(-0.7, 0.7); for (const m of [1, 1.47, 2.09]) e.tone({ t, type: 'square', f: f * m, dur: rnd(0.18, 0.35), vol: 0.03, filt: { f: 3000 }, dst: dst || e.far, pan }); e.noise({ t, color: 'pink', dur: 0.05, vol: 0.1, filt: { f: 900 }, dst: dst || e.far, pan }); },
    shiftHorn(e, t) { for (const f of [155, 233]) e.tone({ t, type: 'sawtooth', f, dur: 2.4, flat: true, r: 0.5, a: 0.15, vol: 0.06, filt: { f: 700 }, dst: e.far }); },
    churchBell(e, t) { const n = 2 + ((R() * 3) | 0); for (let i = 0; i < n; i++) e.bell(t + i * 2.1, 196, 3.5, 0.06, { parts: [1, 2, 2.4, 3, 4.2], amps: [1, 0.6, 0.45, 0.3, 0.15], dst: e.far, pan: -0.3 }); },
    chime(e, t) { const sc = [1760, 1976, 2349, 2637, 3136, 3520], n = 3 + ((R() * 3) | 0), pan = rnd(-0.8, 0.8); for (let i = 0; i < n; i++) e.tone({ t: t + i * rnd(0.08, 0.3), f: pick(sc), dur: rnd(0.6, 1.1), vol: 0.022, a: 0.003, dst: e.evOut, pan }); },
    bikeBell(e, t) { const pan = rnd(-0.8, 0.8); e.bell(t, 2637, 0.5, 0.03, { parts: [1, 1.335], amps: [1, 0.6], dst: e.evOut, pan }); e.bell(t + 0.14, 2637, 0.7, 0.03, { parts: [1, 1.335], amps: [1, 0.6], dst: e.evOut, pan }); },
    dog(e, t) { const pan = rnd(-0.8, 0.8), n = 1 + ((R() * 3) | 0), k = rnd(0.8, 1.2); for (let i = 0; i < n; i++) e.tone({ t: t + i * 0.22, type: 'sawtooth', f: 430 * k, f2: 290 * k, dur: 0.1, a: 0.01, vol: 0.09, filt: { type: 'bandpass', f: 900, q: 2 }, dst: e.far, pan }); },
    whoop(e, t) { const pan = rnd(-0.8, 0.8); e.tone({ t, f: rnd(480, 600), f2: rnd(950, 1250), dur: 0.3, a: 0.05, vol: 0.03, dst: e.far, pan }); if (R() < 0.5) e.noise({ t, color: 'pink', dur: 0.5, a: 0.15, vol: 0.05, filt: { type: 'bandpass', f: 1300, q: 1 }, dst: e.far, pan }); },
    sprinkler(e, t) { const pan = rnd(-0.8, 0.8); for (let i = 0; i < 10; i++) e.noise({ t: t + i * 0.11, dur: 0.035, vol: 0.03, filt: { type: 'highpass', f: 5000 }, dst: e.evOut, pan }); e.noise({ t: t + 1.15, dur: 0.4, a: 0.05, vol: 0.02, filt: { type: 'highpass', f: 4500 }, dst: e.evOut, pan }); },
    /* interiors */
    clatter(e, t) { const pan = rnd(-0.8, 0.8); e.tone({ t, f: rnd(2500, 6000), dur: rnd(0.04, 0.09), vol: rnd(0.02, 0.05), dst: e.evIn, pan }); if (R() < 0.25) e.noise({ t: t + 0.03, color: 'pink', dur: 0.04, vol: 0.05, filt: { f: 1200 }, dst: e.evIn, pan }); },
    clink(e, t) { const pan = rnd(-0.8, 0.8); e.tone({ t, f: rnd(2900, 3300), dur: 0.22, vol: 0.022, dst: e.evIn, pan }); e.tone({ t: t + 0.01, f: rnd(4100, 4600), dur: 0.16, vol: 0.016, dst: e.evIn, pan }); },
    slotArp(e, t) { const root = pick([523, 587, 659, 784]), sc = [1, 1.125, 1.25, 1.5, 1.667, 2], n = 4 + ((R() * 4) | 0), pan = rnd(-0.9, 0.9), ty = pick(['square', 'triangle']); for (let i = 0; i < n; i++) e.tone({ t: t + i * 0.075, type: ty, f: root * pick(sc), dur: 0.07, vol: 0.05, dst: e.evIn, pan }); },
    payout(e, t) { const pan = rnd(-0.9, 0.9); for (let i = 0; i < 7; i++) e.tone({ t: t + i * 0.06, f: rnd(2400, 3400), dur: 0.05, vol: 0.05, dst: e.evIn, pan }); },
    chipsAmb(e, t) { const pan = rnd(-0.9, 0.9); for (let i = 0; i < 3; i++) e.tone({ t: t + i * 0.05, f: rnd(2700, 3600), dur: 0.025, vol: 0.05, dst: e.evIn, pan }); },
    arcade(e, t) { const pan = rnd(-0.9, 0.9), k = (R() * 4) | 0;
      if (k === 0) e.tone({ t, type: 'square', f: 1700, f2: 280, dur: 0.16, vol: 0.055, dst: e.evIn, pan });
      else if (k === 1) e.tone({ t, type: 'square', f: 300, f2: 950, dur: 0.12, vol: 0.055, dst: e.evIn, pan });
      else if (k === 2) { const r0 = pick([392, 523, 659]); for (let i = 0; i < 4; i++) e.tone({ t: t + i * 0.09, type: 'square', f: r0 * pick([1, 1.25, 1.5, 2]), dur: 0.08, vol: 0.045, dst: e.evIn, pan }); }
      else e.noise({ t, dur: 0.22, vol: 0.12, filt: { f: 1800, f2: 200 }, dst: e.evIn, pan }); },
    keys(e, t) { const pan = rnd(-0.8, 0.8), n = 3 + ((R() * 6) | 0); let tt = t; for (let i = 0; i < n; i++) { e.noise({ t: tt, dur: 0.013, vol: 0.07, filt: { type: 'bandpass', f: rnd(1800, 3000), q: 1.2 }, dst: e.evIn, pan }); tt += rnd(0.06, 0.14); } },
    phoneRing(e, t) { const pan = rnd(-0.8, 0.8); for (let r = 0; r < 2; r++) e.tone({ t: t + r * 0.7, f: 1400, dur: 0.4, flat: true, a: 0.01, vol: 0.014, vib: { rate: 22, depth: 220, type: 'square' }, dst: e.evIn, pan }); },
    clock(e, t) { e.tone({ t, f: 2600, dur: 0.012, vol: 0.02, dst: e.evIn, pan: 0.4 }); e.noise({ t, dur: 0.008, vol: 0.016, filt: { type: 'highpass', f: 4000 }, dst: e.evIn, pan: 0.4 }); },
    thud(e, t) { const pan = rnd(-0.8, 0.8); e.noise({ t, color: 'brown', dur: 0.12, vol: 0.2, filt: { f: 300 }, dst: e.evIn, pan }); e.tone({ t, f: 90, f2: 55, dur: 0.1, vol: 0.06, dst: e.evIn, pan }); },
    ding(e, t) { e.bell(t, 1568, 1, 0.022, { parts: [1, 2], amps: [1, 0.3], dst: e.evIn, pan: rnd(-0.5, 0.5) }); },
    stampAmb(e, t) { e.noise({ t, color: 'brown', dur: 0.08, vol: 0.12, filt: { f: 320 }, dst: e.evIn, pan: rnd(-0.6, 0.6) }); },
    paperAmb(e, t) { e.noise({ t, dur: 0.12, a: 0.03, vol: 0.016, filt: { type: 'bandpass', f: 3000, q: 0.9 }, dst: e.evIn, pan: rnd(-0.6, 0.6) }); },
    metroChime(e, t) { e.arp(t, [659, 523, 784], 0.3, { dur: 0.5, vol: 0.03, a: 0.01, dst: e.evIn }); },
    beepIn(e, t) { e.tone({ t, type: 'square', f: 2350, dur: 0.07, flat: true, r: 0.01, vol: 0.012, dst: e.evIn, pan: rnd(-0.6, 0.6) }); }
  };
  A._events = Object.keys(EV);

  EP._ambEvents = function (dt) {
    const p = this.P, I = p.indoor, D = p.district, d = DT[D] || DT.none, t = this.ctx.currentTime + 0.03, day = 1 - p.night, dry = 1 - p.rain;
    const roll = (rate, name, arg) => { if (rate > 0 && R() < rate * dt) EV[name](this, t + R() * 0.2, arg); };
    const out = I ? (QUIET_IN[I] != null ? 0 : 0.5) : 1;
    if (out > 0) {
      roll(d.siren * (D === 'ent' ? 1 + p.night : 1) * (0.6 + 0.6 * p.night) * out, 'farSiren');
      roll(p.traffic * d.horn * out, 'farHorn');
      roll(day * day * d.birds * dry * out, 'birds');
      const w = Math.max(p.water, D === 'waterfront' ? 0.5 : 0);
      roll(w * (1 - p.night * 0.75) * 0.13 * out, 'gull'); roll(w * 0.045 * out, 'buoy');
      roll(day * (D === 'industrial' ? 0.11 : D === 'downtown' ? 0.07 : 0) * dry * out, 'hammer');
      if (D === 'industrial') { roll(0.12 * out, 'clank'); roll(0.004 * out, 'shiftHorn'); }
      if (D === 'oldtown') { roll(day * 0.004 * out, 'churchBell'); roll(p.night * 0.012 * out, 'dog'); }
      if (D === 'intl') { roll(0.05 * (0.3 + p.wind) * out, 'chime'); roll(day * 0.03 * out, 'bikeBell'); }
      if (D === 'hills') { roll(p.night * 0.008 * out, 'dog'); roll(day * dry * 0.012 * out, 'sprinkler'); }
      if (D === 'ent') roll(p.night * (0.03 + p.crowd * 0.05) * out, 'whoop');
    }
    switch (I) {
      case 'restaurant': roll(0.7 + p.crowd, 'clatter'); roll(0.12, 'clink'); break;
      case 'bar': roll(0.3 + p.crowd * 0.4, 'clink'); roll(0.1, 'clatter'); break;
      case 'casino': roll(0.8, 'slotArp'); roll(0.1, 'payout'); roll(0.35, 'chipsAmb'); break;
      case 'arcade': roll(1.6, 'arcade'); roll(0.25, 'slotArp'); break;
      case 'office': roll(0.5, 'keys'); roll(0.012, 'phoneRing'); roll(0.03, 'paperAmb'); break;
      case 'industrial': roll(0.28, 'clank', this.evIn); roll(0.1, 'thud'); break;
      case 'gym': roll(0.2, 'clank', this.evIn); roll(0.22, 'thud'); break;
      case 'lobby': roll(0.012, 'ding'); break;
      case 'bank': roll(0.04, 'stampAmb'); roll(0.07, 'paperAmb'); roll(0.08, 'keys'); break;
      case 'shop': roll(0.07, 'beepIn'); break;
      case 'metro': roll(0.02, 'metroChime'); break;
      case 'home': this._clockAcc = (this._clockAcc || 0) + dt; if (this._clockAcc >= 1) { this._clockAcc -= 1; EV.clock(this, t); } break;
      default: break;
    }
  };

  /* beat-synced layers (nightlife leak outside, club interior) */
  EP._beats = function () {
    const th = this.L.thump.v > 0.001, cl = this.L.club.v > 0.001; if (!th && !cl) { this.beatT = 0; return; }
    const now = this.ctx.currentTime, sd = 60 / 124 / 4;
    if (this.beatT < now + 0.02) { this.beatT = now + 0.06; }
    const bassPat = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 10, 0, 0, 7, 12, 0];
    while (this.beatT < now + 0.35) {
      const s = this.beatN % 16, t = this.beatT, bar = Math.floor(this.beatN / 16);
      if (s % 4 === 0) {
        if (th) { this.tone({ t, f: 120, f2: 42, dur: 0.24, vol: 0.9, dst: this.L.thump.g }); }
        if (cl) { this.tone({ t, f: 150, f2: 44, dur: 0.24, vol: 0.5, dst: this.L.club.g }); this.noise({ t, dur: 0.01, vol: 0.1, filt: { type: 'highpass', f: 3000 }, dst: this.L.club.g }); }
      }
      if (th && s % 4 === 2 && bar % 2 === 1) this.tone({ t, type: 'sawtooth', f: 55, dur: sd * 1.6, vol: 0.5, filt: { f: 140 }, dst: this.L.thump.g });
      if (cl) {
        if (s % 4 === 2) this.noise({ t, dur: 0.07, vol: 0.09, filt: { type: 'highpass', f: 7000 }, dst: this.L.club.g });
        else if (s % 2 === 1) this.noise({ t, dur: 0.02, vol: 0.03, filt: { type: 'highpass', f: 8000 }, dst: this.L.club.g });
        if (s === 4 || s === 12) { this.noise({ t, dur: 0.11, vol: 0.14, filt: { type: 'bandpass', f: 1600, q: 0.8 }, dst: this.L.club.g }); }
        if (s % 4 !== 0) { const root = [36, 36, 39, 34][bar % 4]; this.tone({ t, type: 'sawtooth', f: mtof(root + bassPat[s]), dur: sd * 0.9, vol: 0.16, filt: { f: 500, f2: 180, q: 4 }, dst: this.L.club.g }); }
        if (bar % 4 >= 2 && (s === 3 || s === 6 || s === 11)) for (const n of [60, 63, 67, 70]) this.tone({ t, type: 'sawtooth', f: mtof(n + [0, 0, 3, -2][bar % 4]), dur: sd * 1.4, vol: 0.022, filt: { f: 2200, f2: 700 }, dst: this.L.club.g });
      }
      this.beatT += sd; this.beatN++;
    }
  };

  /* =====================================================================================
     MUSIC — generative step sequencer
     ===================================================================================== */
  const QUAL = { M: [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], '7sus': [0, 5, 7, 10], 6: [0, 4, 7, 9], 9: [0, 4, 7, 10, 14], dim: [0, 3, 6, 9] };
  const SC = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], penta: [0, 3, 5, 7, 10] };
  const STYLES = {
    title: { bpm: 76, key: 50, sc: 'minor', hold: 2, prog: [[0, 'm9'], [8, 'maj7'], [5, 'm7'], [7, '7sus']], lp: 5200,
      pad: { w: 'sawtooth', lp: 750, vol: 0.05 }, arp: { w: 'triangle', every: 2, oct: 1, vol: 0.05, mode: 'updown', dur: 2.2 },
      bass: { w: 'sine', pat: 'r.......r.....f.', vol: 0.2 }, lead: { w: 'triangle', dens: 0.2, oct: 1, vol: 0.07, vib: 1, len: 5 },
      dr: { k: 'x.........x.....', s: '........x.......', h: '..x...x...x...x.', vol: 0.5 } },
    lofi: { bpm: 74, key: 53, sc: 'major', swing: 0.58, prog: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, '9']], lp: 3000, crackle: 1,
      stab: { w: 'triangle', pat: 'x.....x...x.....', vol: 0.06, dur: 5, lp: 1400 }, bass: { w: 'sine', pat: 'r.....r...f.....', vol: 0.2 },
      lead: { w: 'sine', dens: 0.15, oct: 1, vol: 0.06, len: 3 }, dr: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', vol: 0.55 } },
    chiptune: { bpm: 150, key: 60, sc: 'major', prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], chip: 1,
      arp: { w: 'square', every: 1, oct: 1, vol: 0.035, mode: 'up', dur: 0.9 }, bass: { w: 'triangle', pat: 'r.r.o.r.r.r.o.f.', vol: 0.2 },
      lead: { w: 'square', dens: 0.42, oct: 2, vol: 0.04, len: 2 }, dr: { k: 'x...x...x...x...', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.', vol: 0.4 } },
    jazz: { bpm: 132, key: 58, sc: 'major', steps: 8, swing: 0.65, prog: [[2, 'm7'], [7, '7'], [0, 'maj7'], [9, '7']], lp: 6000, walk: 1,
      stab: { w: 'triangle', pat: '...x..x.', vol: 0.045, dur: 1.2, lp: 1800, rnd: 0.35 }, lead: { w: 'sawtooth', lp: 1500, dens: 0.34, oct: 1, vol: 0.045, vib: 1, len: 2 },
      dr: { k: 'x.......', s: '.....x..', h: '..x...x.', r: 'x.xxx.xx', vol: 0.4 } },
    synthwave: { bpm: 104, key: 45, sc: 'minor', prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], lp: 7000,
      pad: { w: 'sawtooth', lp: 1100, vol: 0.035 }, arp: { w: 'sawtooth', every: 1, oct: 1, vol: 0.03, mode: 'up', dur: 0.9, lp: 2000 },
      bass: { w: 'sawtooth', lp: 420, pat: 'r.r.r.r.r.r.r.r.', vol: 0.15 }, lead: { w: 'square', lp: 2600, dens: 0.2, oct: 2, vol: 0.035, vib: 1, len: 4 },
      dr: { k: 'x...x...x...x...', s: '....X.......X...', h: '..x...x...x...x.', vol: 0.55 } },
    house: { bpm: 124, key: 48, sc: 'minor', prog: [[0, 'm7'], [0, 'm7'], [8, 'maj7'], [10, '7']], lp: 9000,
      stab: { w: 'sawtooth', pat: '..x..x....x..x..', vol: 0.035, dur: 1.2, lp: 2000 }, bass: { w: 'sawtooth', lp: 380, pat: '..r...r...r...ro', vol: 0.17 },
      lead: { w: 'triangle', dens: 0.1, oct: 2, vol: 0.04, len: 2 }, dr: { k: 'x...x...x...x...', s: '....x.......x...', h: '..o...o...o...o.', vol: 0.6 } },
    rock: { bpm: 138, key: 40, sc: 'penta', prog: [[0, '5'], [0, '5'], [5, '5'], [7, '5']], lp: 6500, dist: 1, gain: 0.7,
      stab: { w: 'sawtooth', pat: 'x.x.x.x.x.x.x.x.', vol: 0.05, dur: 1.4, lp: 1700, dist: 1, oct: 0 }, bass: { w: 'sawtooth', lp: 500, pat: 'r.r.r.r.r.r.r.r.', vol: 0.16 },
      lead: { w: 'sawtooth', lp: 2400, dens: 0.26, oct: 2, vol: 0.035, vib: 1, len: 3, dist: 1 }, dr: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', vol: 0.6 } },
    classical: { bpm: 66, key: 60, sc: 'major', prog: [[0, 'M'], [7, 'M'], [9, 'm'], [4, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [7, 'M']], lp: 6000,
      pad: { w: 'sine', lp: 2000, vol: 0.05 }, arp: { w: 'triangle', every: 2, oct: 0, vol: 0.08, mode: 'updown', dur: 3 },
      bass: { w: 'sine', pat: 'r.......f.......', vol: 0.16 }, lead: { w: 'sine', dens: 0.24, oct: 1, vol: 0.08, vib: 1, len: 5 } },
    bossa: { bpm: 70, key: 53, sc: 'major', prog: [[0, 'maj9'], [0, '6'], [2, 'm7'], [7, '9']], lp: 6500,
      stab: { w: 'triangle', pat: 'x..x..x...x.x...', vol: 0.055, dur: 1.5, lp: 2200 }, bass: { w: 'sine', pat: 'r.....f.r.....f.', vol: 0.2 },
      lead: { w: 'triangle', dens: 0.18, oct: 1, vol: 0.055, vib: 1, len: 3 }, dr: { k: 'x.....x.x.....x.', c: 'x..x..x...x..x..', sh: 'xxxxxxxxxxxxxxxx', vol: 0.4 } },
    radio_talk: { bpm: 104, key: 48, sc: 'major', prog: [[0, 'M']], talk: 1, gain: 2.3 }
  };
  A.musicStyles = Object.keys(STYLES);

  function Music(eng, style, vol) {
    const c = eng.ctx, S = STYLES[style]; this.eng = eng; this.S = S; this.style = style;
    this.out = eng._gain(0); this.out.connect(eng.musBus); this.vol = vol == null ? 1 : vol;
    this.bus = eng._gain(S.gain || 1); this.keep = [];
    if (S.talk) { const hp = eng._bq('highpass', 380, 0.7), lp = eng._bq('lowpass', 2800, 0.7); chain(this.bus, hp, lp, this.out); this.keep.push(hp, lp); }
    else if (S.lp) { const lp = eng._bq('lowpass', S.lp, 0.5); chain(this.bus, lp, this.out); this.keep.push(lp); }
    else this.bus.connect(this.out);
    if (S.dist) { const ws = c.createWaveShaper(), n = 512, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; cv[i] = Math.tanh(x * 9) * 0.5; } ws.curve = cv; this.dist = eng._gain(3); const post = eng._gain(0.55), lp = eng._bq('lowpass', 3200, 0.6); chain(this.dist, ws, lp, post, this.bus); this.keep.push(ws, post, lp, this.dist); }
    if (S.crackle) { const src = eng._loop('pink'), hp = eng._bq('highpass', 2500, 0.5), g = eng._gain(0.012); chain(src, hp, g, this.bus); this.keep.push(src, hp, g); this.loopSrc = src; }
    this.steps = S.steps || 16; this.sd = (60 / S.bpm) * 4 / this.steps;
    this.step = 0; this.nextT = c.currentTime + 0.08; this.phrase = []; this.sect = { drums: true, lead: true, arpOct: 0 }; this.walkPrev = null; this.voice = 120; this.dead = false;
    this.out.gain.setValueAtTime(0.0001, c.currentTime); this.out.gain.linearRampToValueAtTime(this.vol, c.currentTime + (eng.offline ? 0.02 : 1.0));
  }
  Music.prototype.stop = function () {
    if (this.dead) return; this.dead = true; const c = this.eng.ctx, t = c.currentTime, self = this;
    this.out.gain.cancelScheduledValues(t); this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), t); this.out.gain.linearRampToValueAtTime(0.0001, t + 1.2);
    const kill = function () { try { if (self.loopSrc) self.loopSrc.stop(); } catch (e) { /* */ } for (const n of self.keep.concat([self.bus, self.out])) { try { n.disconnect(); } catch (e) { /* */ } } };
    if (this.eng.offline) kill(); else setTimeout(kill, 1500);
  };
  Music.prototype.chordAt = function (bar) { const S = this.S, ch = S.prog[Math.floor(bar / (S.hold || 1)) % S.prog.length]; return { root: S.key + ch[0], iv: QUAL[ch[1]] || QUAL.M }; };
  Music.prototype.genPhrase = function () {
    const S = this.S, L = S.lead, n = this.steps * 4, ph = (this.phrase = []); if (!L) return;
    let deg = 7 + ((R() * 5) | 0), s = 0;
    while (s < n) {
      const strong = s % (this.steps / 4) === 0, p = L.dens * (strong ? 1.8 : 0.8);
      if (R() < p) { deg = clamp(deg + pick([-2, -1, -1, 1, 1, 2, 0, 3, -3]), 2, 16); const len = 1 + ((R() * (L.len || 2)) | 0); ph.push({ s, deg, len }); s += len; } else s++;
    }
  };
  Music.prototype.degToMidi = function (deg, chord, snap) {
    const sc = SC[this.S.sc]; let m = this.S.key + 12 * Math.floor(deg / sc.length) + sc[deg % sc.length] - 12;
    if (snap) { let best = m, bd = 99; for (const iv of chord.iv) for (let o = -24; o <= 24; o += 12) { const cand = chord.root + iv + o, d = Math.abs(cand - m); if (d < bd) { bd = d; best = cand; } } m = best; }
    return m;
  };
  Music.prototype.drum = function (ch, t, v, big) {
    const e = this.eng, d = this.bus, chip = this.S.chip;
    if (ch === 'k') { e.tone({ t, type: chip ? 'square' : 'sine', f: 150, f2: 42, dur: chip ? 0.1 : 0.22, vol: (chip ? 0.14 : 0.5) * v, dst: d }); }
    else if (ch === 's') { e.noise({ t, dur: big ? 0.3 : chip ? 0.07 : 0.14, vol: (big ? 0.3 : 0.2) * v, filt: { type: 'bandpass', f: 1900, q: 0.7 }, dst: d }); if (!chip) e.tone({ t, type: 'triangle', f: 195, f2: 140, dur: 0.08, vol: 0.14 * v, dst: d }); }
    else if (ch === 'h') e.noise({ t, dur: 0.035, vol: 0.07 * v, filt: { type: 'highpass', f: 7200 }, dst: d });
    else if (ch === 'o') e.noise({ t, dur: 0.16, vol: 0.07 * v, filt: { type: 'highpass', f: 6800 }, dst: d });
    else if (ch === 'r') { e.noise({ t, dur: 0.22, vol: 0.035 * v, filt: { type: 'highpass', f: 6000 }, dst: d }); e.tone({ t, f: 5200, dur: 0.1, vol: 0.012 * v, dst: d }); }
    else if (ch === 'c') { e.tone({ t, type: 'square', f: 1750, dur: 0.02, vol: 0.06 * v, dst: d }); e.noise({ t, dur: 0.015, vol: 0.05 * v, filt: { type: 'bandpass', f: 2200, q: 2 }, dst: d }); }
    else if (ch === 'sh') e.noise({ t, dur: 0.05, a: 0.015, vol: 0.022 * v, filt: { type: 'highpass', f: 5500 }, dst: d });
  };
  Music.prototype.talk = function (s, t) {
    const e = this.eng, bar = Math.floor(this.step / this.steps);
    if (s === 0 && bar % 4 === 0) { this.voice = R() < 0.5 ? rnd(95, 125) : rnd(160, 210); this.pauseTil = R() < 0.3 ? 4 + ((R() * 6) | 0) : 0; }
    if (bar % 4 === 0 && s < (this.pauseTil || 0)) return;
    if (R() < 0.72) {
      const f0 = this.voice * rnd(0.9, 1.18), dur = rnd(0.07, 0.19), f1 = rnd(320, 820), f2 = rnd(950, 2400);
      e.tone({ t, type: 'sawtooth', f: f0, f2: f0 * rnd(0.9, 1.08), dur, a: 0.02, flat: true, r: 0.04, vol: 0.2, filt: { type: 'bandpass', f: f1, q: 5 }, dst: this.bus });
      e.tone({ t, type: 'sawtooth', f: f0, f2: f0 * rnd(0.9, 1.08), dur, a: 0.02, flat: true, r: 0.04, vol: 0.14, filt: { type: 'bandpass', f: f2, q: 7 }, dst: this.bus });
      if (R() < 0.18) e.noise({ t: t + dur * 0.8, dur: 0.05, vol: 0.05, filt: { type: 'highpass', f: 3500 }, dst: this.bus });
    }
  };
  Music.prototype.playStep = function (t) {
    const S = this.S, e = this.eng, N = this.steps, s = this.step % N, bar = Math.floor(this.step / N), sd = this.sd, bus = this.bus;
    if (S.talk) { this.talk(s, t); return; }
    const chord = this.chordAt(bar), sect = this.sect;
    if (this.step % (N * 4) === 0) {
      this.genPhrase();
      if (bar % 8 === 0 && bar > 0) { sect.drums = R() > 0.14; sect.lead = R() > 0.25; sect.arpOct = R() < 0.25 ? 1 : 0; } else if (bar % 8 === 4) sect.drums = true;
    }
    /* drums */
    if (S.dr && sect.drums) { const v = S.dr.vol; for (const ch in S.dr) { if (ch === 'vol') continue; const c0 = S.dr[ch][s]; if (!c0 || c0 === '.') continue; this.drum(c0 === 'o' ? 'o' : ch, t, v, c0 === 'X'); }
      if (s === N - 1 && bar % 4 === 3 && R() < 0.6) this.drum('s', t + sd * 0.5, v * 0.7); }
    /* pad: once per chord */
    if (S.pad && s === 0 && bar % (S.hold || 1) === 0) { const dur = sd * N * (S.hold || 1) + 0.25, iv = chord.iv.slice(0, 4);
      for (let i = 0; i < iv.length; i++) for (const det of [-7, 7]) e.tone({ t, type: S.pad.w, f: mtof(chord.root + iv[i]), det, dur, a: Math.min(0.5, dur * 0.3), flat: true, r: Math.min(0.5, dur * 0.3), vol: S.pad.vol / iv.length * 2, filt: { f: S.pad.lp }, dst: bus }); }
    /* arpeggio */
    if (S.arp && s % S.arp.every === 0) { const a = S.arp, tones = []; for (let o = 0; o < 2; o++) for (const iv of chord.iv.slice(0, 4)) tones.push(chord.root + iv + 12 * o);
      const i = (s / a.every) | 0, n = tones.length; let idx = i % n; if (a.mode === 'updown') { const k = i % (2 * n - 2); idx = k < n ? k : 2 * n - 2 - k; }
      e.tone({ t, type: a.w, f: mtof(tones[idx] + 12 * (a.oct + sect.arpOct)), dur: sd * a.dur, vol: a.vol, a: 0.004, filt: a.lp ? { f: a.lp, f2: a.lp * 0.4 } : null, dst: bus, pan: (idx % 2 ? 0.25 : -0.25) }); }
    /* stabs / comping */
    if (S.stab && S.stab.pat[s] === 'x' && (!S.stab.rnd || R() > S.stab.rnd)) { const st = S.stab, iv = chord.iv.slice(0, 4), dst = st.dist && this.dist ? this.dist : bus;
      for (let i = 0; i < iv.length; i++) e.tone({ t: t + i * 0.006, type: st.w, f: mtof(chord.root + iv[i] + (st.oct == null ? 12 : st.oct * 12)), dur: sd * st.dur, vol: st.vol, a: 0.005, filt: { f: st.lp, f2: st.lp * 0.5 }, dst }); }
    /* bass */
    if (S.walk) { if (s % 2 === 0) { const beat = s / 2; let m; const lo = chord.root - 24;
        if (beat === 0) m = lo; else if (beat === 3) { const nx = this.chordAt(bar + 1).root - 24; m = nx + (R() < 0.5 ? -1 : 1); } else m = lo + pick(chord.iv.concat([2, 5]));
        while (m < 34) m += 12; while (m > 55) m -= 12;
        e.tone({ t, type: 'triangle', f: mtof(m), dur: sd * 2.1, vol: 0.2, a: 0.008, filt: { f: 700 }, dst: bus }); } }
    else if (S.bass) { const c0 = S.bass.pat[s]; if (c0 && c0 !== '.') { const off = c0 === 'f' ? 7 : c0 === 'o' ? 12 : 0; let m = chord.root + off - 12; while (m > 50) m -= 12; while (m < 28) m += 12;
        let len = 1; while (len < 8 && S.bass.pat[(s + len) % N] === '.' && s + len < N) len++;
        e.tone({ t, type: S.bass.w, f: mtof(m), dur: sd * Math.min(len, 4) * 0.95 + 0.03, vol: S.bass.vol, a: 0.006, filt: S.bass.lp ? { f: S.bass.lp * 2, f2: S.bass.lp, q: 3 } : null, dst: bus }); } }
    /* lead */
    if (S.lead && sect.lead) { const ps = this.step % (N * 4); for (const nt of this.phrase) if (nt.s === ps) { const L = S.lead, strong = s % (N / 4) === 0;
        const m = this.degToMidi(nt.deg, chord, strong) + 12 * L.oct, dur = sd * nt.len * 0.95 + 0.04;
        e.tone({ t, type: L.w, f: mtof(m), dur, a: 0.012, flat: nt.len > 1, r: 0.06, vol: L.vol, vib: L.vib && nt.len > 1 ? { rate: 5.5, depth: mtof(m) * 0.008 } : null, filt: L.lp ? { f: L.lp } : null, dst: L.dist && this.dist ? this.dist : bus, pan: 0.15 }); } }
    if (S.crackle && R() < 0.25) e.noise({ t: t + R() * sd, dur: 0.006, vol: rnd(0.02, 0.07), filt: { type: 'highpass', f: 3000 }, dst: bus });
  };
  Music.prototype.schedule = function (ahead) {
    if (this.dead) return; const now = this.eng.ctx.currentTime;
    if (this.nextT < now - 0.3) this.nextT = now + 0.05;        /* tab was throttled: resync rather than burst */
    while (this.nextT < now + ahead) {
      const sw = this.S.swing && this.step % 2 === 1 ? (this.S.swing - 0.5) * 2 * this.sd : 0;
      const sv = this.eng._m; this.eng._m = this.eng._m0;
      try { this.playStep(this.nextT + sw); } finally { this.eng._m = sv; }
      this.nextT += this.sd; this.step++;
    }
  };
  EP.setMusic = function (style, o) {
    o = o || {}; if (style && !STYLES[style]) style = 'lofi';
    if (this.mus && this.mus.style === style && !this.mus.dead) { if (o.vol != null) { this.mus.vol = o.vol; this.mus.out.gain.setTargetAtTime(o.vol, this.ctx.currentTime, 0.3); } return; }
    if (this.mus) this.mus.stop(); this.mus = style ? new Music(this, style, o.vol) : null;
  };

  /* =====================================================================================
     ENGINE VOICE + SIREN
     ===================================================================================== */
  const ENG = {
    scooter: { w1: 'square', w2: 'sawtooth', f0: 72, f1: 215, lp: [900, 2600], noise: 0.05, lump: 0.15, vol: 0.085 },
    motorcycle: { w1: 'sawtooth', w2: 'square', f0: 46, f1: 225, lp: [500, 2600], noise: 0.08, lump: 0.3, vol: 0.12 },
    economy: { w1: 'sawtooth', w2: 'triangle', f0: 42, f1: 150, lp: [300, 1400], noise: 0.06, lump: 0.08, vol: 0.1 },
    used: { w1: 'sawtooth', w2: 'square', f0: 38, f1: 130, lp: [280, 1200], noise: 0.15, lump: 0.38, vol: 0.115 },
    sedan: { w1: 'sawtooth', w2: 'triangle', f0: 38, f1: 140, lp: [260, 1200], noise: 0.05, lump: 0.06, vol: 0.095 },
    pickup: { w1: 'sawtooth', w2: 'sawtooth', f0: 34, f1: 116, lp: [260, 1100], noise: 0.1, lump: 0.2, vol: 0.12 },
    suv: { w1: 'sawtooth', w2: 'triangle', f0: 33, f1: 112, lp: [240, 1000], noise: 0.07, lump: 0.1, vol: 0.11 },
    van: { w1: 'sawtooth', w2: 'square', f0: 33, f1: 105, lp: [240, 1000], noise: 0.12, lump: 0.22, vol: 0.115 },
    sports: { w1: 'sawtooth', w2: 'sawtooth', f0: 48, f1: 235, lp: [450, 2900], noise: 0.06, lump: 0.1, vol: 0.125 },
    luxury: { w1: 'triangle', w2: 'sawtooth', f0: 36, f1: 120, lp: [200, 800], noise: 0.02, lump: 0.02, vol: 0.07 },
    super: { w1: 'sawtooth', w2: 'sawtooth', f0: 56, f1: 335, lp: [550, 4300], noise: 0.08, lump: 0.12, vol: 0.14 },
    classic: { w1: 'sawtooth', w2: 'square', f0: 30, f1: 116, lp: [260, 1300], noise: 0.12, lump: 0.5, vol: 0.13 },
    electric: { w1: 'sine', w2: 'triangle', f0: 190, f1: 1450, lp: [2000, 6000], noise: 0.015, lump: 0, vol: 0.04, mult: 2.01 },
    truck: { w1: 'sawtooth', w2: 'square', f0: 26, f1: 86, lp: [200, 900], noise: 0.17, lump: 0.32, vol: 0.14 },
    bus: { w1: 'sawtooth', w2: 'square', f0: 27, f1: 82, lp: [200, 850], noise: 0.16, lump: 0.3, vol: 0.135 }
  };
  ENG.taxi = ENG.sedan; ENG.police = ENG.sports; ENG.ambulance = ENG.van;
  A.engineClasses = Object.keys(ENG).concat(['bicycle']);
  EP.setEngine = function (speed, cls) {
    const c = this.ctx, t = c.currentTime; speed = clamp(+speed || 0, 0, 1);
    if (this.eng && this.eng.cls !== cls) { const old = this.eng; this.eng = null; if (old.out) { old.out.gain.setTargetAtTime(0, t, 0.06); const kill = () => { for (const n of old.src) { try { n.stop(); } catch (e) { /* */ } } for (const n of old.nodes) { try { n.disconnect(); } catch (e) { /* */ } } }; if (this.offline) kill(); else setTimeout(kill, 450); } }
    if (!cls) return;
    if (cls === 'bicycle') { this.eng = this.eng || { cls, bike: true }; this.eng.speed = speed; return; }
    const d = ENG[cls] || ENG.sedan;
    if (!this.eng) {
      const o1 = c.createOscillator(), o2 = c.createOscillator(), am = this._gain(1), lp = this._bq('lowpass', d.lp[0], 1.2), out = this._gain(0), mix = this._gain(0.5);
      o1.type = d.w1; o2.type = d.w2; o1.connect(mix); o2.connect(mix); chain(mix, am, lp, out, this.sfxBus);
      const lfo = c.createOscillator(), lg = this._gain(d.lump); lfo.type = 'sawtooth'; lfo.connect(lg); lg.connect(am.gain);
      const ns = this._loop('pink'), nf = this._bq('bandpass', 600, 1.2), ng = this._gain(0); chain(ns, nf, ng, out);
      o1.start(0); o2.start(0); lfo.start(0);
      this.eng = { cls, d, o1, o2, lfo, lp, out, nf, ng, src: [o1, o2, lfo, ns], nodes: [o1, o2, lfo, lg, am, lp, out, mix, ns, nf, ng], first: true };
    }
    const E = this.eng, f = d.f0 + (d.f1 - d.f0) * Math.pow(speed, 0.85), tc = E.first ? 0.001 : 0.09; E.first = false; E.speed = speed;
    E.o1.frequency.setTargetAtTime(f, t, tc); E.o2.frequency.setTargetAtTime(f * (d.mult || 0.503), t, tc); E.lfo.frequency.setTargetAtTime(Math.max(3, f / 4), t, tc);
    E.lp.frequency.setTargetAtTime(d.lp[0] + (d.lp[1] - d.lp[0]) * speed, t, tc); E.nf.frequency.setTargetAtTime(400 + speed * 1800, t, tc);
    E.ng.gain.setTargetAtTime(d.noise * (0.4 + speed) * 2, t, tc); E.out.gain.setTargetAtTime(d.vol * (0.45 + 0.55 * speed) * 0.55, t, 0.08);
  };
  EP.setSiren = function (on, prox) {
    const c = this.ctx, t = c.currentTime; prox = clamp(prox == null ? 0.6 : +prox, 0, 1);
    if (!on) { if (this.sir) { const s = this.sir; this.sir = null; s.out.gain.setTargetAtTime(0, t, 0.15); const kill = () => { try { s.o.stop(); s.l.stop(); } catch (e) { /* */ } for (const n of s.nodes) { try { n.disconnect(); } catch (e) { /* */ } } }; if (this.offline) kill(); else setTimeout(kill, 900); } return; }
    if (!this.sir) { const o = c.createOscillator(), l = c.createOscillator(), lg = this._gain(290), lp = this._bq('lowpass', 1200, 0.8), out = this._gain(0);
      o.type = 'square'; o.frequency.value = 930; l.type = 'triangle'; l.frequency.value = 0.38; l.connect(lg); lg.connect(o.frequency); chain(o, lp, out, this.sfxBus); o.start(0); l.start(0);
      this.sir = { o, l, lp, out, nodes: [o, l, lg, lp, out] }; }
    const S = this.sir; S.l.frequency.setTargetAtTime(prox > 0.85 ? 3.4 : 0.38, t, 0.2);
    S.out.gain.setTargetAtTime(Math.pow(prox, 1.5) * 0.04 + 0.0015, t, this.offline ? 0.001 : 0.25); S.lp.frequency.setTargetAtTime(550 + prox * prox * 3200, t, 0.25);
  };

  /* ---------- periodic work: schedule music, beats, ambience events ---------- */
  EP.tick = function (dtForce) {
    const now = this.ctx.currentTime; let dt = dtForce != null ? dtForce : now - this._lastTick; this._lastTick = now; dt = clamp(dt, 0, 0.5);
    if (this.mus) this.mus.schedule(0.3);
    for (const k in this.L) { const l = this.L[k]; if (l.on && l.offAt && now > l.offAt && l.v === 0) { try { l.g.disconnect(); } catch (e) { /* */ } l.on = false; l.offAt = 0; } }
    this._beats();
    if (this.amb) this._ambEvents(dt);
    if (this.eng && this.eng.bike && this.eng.speed > 0.03) { this._bikeAcc += dt * (2 + this.eng.speed * 11); while (this._bikeAcc >= 1) { this._bikeAcc -= 1; this.tone({ t: now + R() * 0.05, f: rnd(2300, 2700), dur: 0.012, vol: 0.035 }); this.noise({ t: now + R() * 0.05, dur: 0.01, vol: 0.03, filt: { type: 'highpass', f: 4500 } }); } }
  };

  /* =====================================================================================
     Public API (safe before unlock)
     ===================================================================================== */
  let E = null, timer = 0;
  const pend = { amb: null, music: null, musicOpt: null, engine: null, siren: null };
  function boot() {
    if (E) { if (E.ctx.state === 'suspended') E.ctx.resume().catch(() => {}); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    let ctx; try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return false; } }
    try { E = new Engine(ctx, false); } catch (e) { console.error('[audio] init failed', e); E = null; try { ctx.close(); } catch (e3) { /* */ } return false; }
    A._engine = E; A.ready = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (pend.amb) E.setAmbience(pend.amb);
    if (pend.music) E.setMusic(pend.music, pend.musicOpt);
    if (pend.engine) E.setEngine(pend.engine[0], pend.engine[1]);
    if (pend.siren) E.setSiren(true, pend.siren[1]);
    timer = setInterval(() => { if (E && E.ctx.state === 'running') { try { E.tick(); } catch (e) { console.error('[audio tick]', e); } } }, 100);
    if (HC.bus && HC.bus.emit) HC.bus.emit('audioReady');
    return true;
  }
  const gesture = function () { boot(); if (E) { window.removeEventListener('pointerdown', gesture, true); window.removeEventListener('keydown', gesture, true); window.removeEventListener('touchstart', gesture, true); } };
  window.addEventListener('pointerdown', gesture, true); window.addEventListener('keydown', gesture, true); window.addEventListener('touchstart', gesture, true);
  document.addEventListener('visibilitychange', function () { if (!E) return; if (document.hidden) E.ctx.suspend().catch(() => {}); else E.ctx.resume().catch(() => {}); });

  const safe = (fn) => function () { if (!E) return undefined; try { return fn.apply(null, arguments); } catch (e) { console.error('[audio]', e); return undefined; } };
  A.init = function () { return boot(); };
  A.sfx = safe((name, o) => (E.ctx.state === 'running' ? E.sfx(name, o) : false));
  A.ambience = function (p) { pend.amb = p ? Object.assign({}, p) : null; if (E) { try { E.setAmbience(p); } catch (e) { console.error('[audio]', e); } } };
  A.music = function (style, o) { pend.music = style || null; pend.musicOpt = o || null; if (E) { try { E.setMusic(style || null, o); } catch (e) { console.error('[audio]', e); } } };
  A.engine = function (speed, cls) { pend.engine = cls ? [speed, cls] : null; if (E) { try { E.setEngine(speed, cls || null); } catch (e) { console.error('[audio]', e); } } };
  A.siren = function (on, prox) { pend.siren = on ? [true, prox] : null; if (E) { try { E.setSiren(!!on, prox); } catch (e) { console.error('[audio]', e); } } };
  A.thunder = function (i) { i = i == null ? 0.7 : clamp(+i, 0, 1); return A.sfx('thunder', { vol: 0.35 + i * 0.85, rate: 1.15 - i * 0.3, pan: (R() - 0.5) * 0.8 }); };
  A.setVolume = function (v) { if (v) for (const k of ['master', 'sfx', 'amb', 'music']) if (v[k] != null && isFinite(v[k])) A.vol[k] = clamp(+v[k], 0, 1); if (E) E.applyVolume(); return A.vol; };
  A.mute = function (b) { A.muted = b == null ? !A.muted : !!b; if (E) E.applyVolume(); return A.muted; };
  /* diagnostics / tests */
  A._Engine = Engine; A._live = () => (E ? E.live : 0); A._state = () => (E ? E.ctx.state : 'none');
})();
