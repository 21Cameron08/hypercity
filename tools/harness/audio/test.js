const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.goto('file://' + __dirname + '/harness.html');
  let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); };

  // ---- 1. pre-gesture: everything is a safe no-op
  const pre = await page.evaluate(() => {
    const A = HC.audio; const r = { ready: A.ready };
    A.sfx('blip'); A.sfx('nope'); A.ambience({ district: 'downtown', rain: 1 }); A.music('lofi'); A.engine(0.5, 'sedan'); A.siren(true, 0.5); A.thunder(1); A.setVolume({ master: 0.5 }); A.mute(true); A.mute(false); A.setVolume({ master: 0.8 });
    A.engine(0, null); A.siren(false); A.music(null); A.ambience(null);
    r.ready2 = A.ready; r.names = A.sfxNames.length; r.styles = A.musicStyles; return r;
  });
  if (pre.ready || pre.ready2) bad('ready before gesture');
  console.log('pre-gesture ok; sfx names', pre.names, 'styles', pre.styles.join(','));

  // ---- 2. every sfx renders non-silent, non-clipping
  const required = 'blip click error good cash coin buy door door_shop step_concrete step_wood step_grass step_wet eat drink sip sleep levelup notif phone_open phone_close type stamp scan tick pour sizzle drill unlock lock_fail alarm punch swing hit hurt pistol smg shotgun rifle reload empty glass_break horn horn_truck crash skid engine_start car_door bike_bell siren_chirp thunder splash slot_spin slot_win chips cards crowd_cheer register elevator_ding metro_chime camera paper trash wrench'.split(' ');
  const sfx = await page.evaluate(async (required) => {
    const out = {}, missing = required.filter((n) => !HC.audio.sfxNames.includes(n));
    for (const n of HC.audio.sfxNames) {
      const a = await T.render(4.6, (e) => e.sfx(n));
      const b = await T.render(4.6, (e) => e.sfx(n), { preclip: true });
      const m = T.measure(a.buf), p = T.measure(b.buf);
      out[n] = { peak: +m.peak.toFixed(3), rms: +m.rms.toFixed(4), pre: +p.peak.toFixed(3), tail: +T.measure(a.buf, 4.3, 4.6).peak.toFixed(4), leftover: a.eng.live };
    }
    // options: vol / rate / pan
    const v1 = T.measure((await T.render(1, (e) => e.sfx('coin', { vol: 1 }))).buf).rms, v2 = T.measure((await T.render(1, (e) => e.sfx('coin', { vol: 0.3 }))).buf).rms;
    const r1 = T.measure((await T.render(1, (e) => e.sfx('scan', { rate: 1 }))).buf).zc, r2 = T.measure((await T.render(1, (e) => e.sfx('scan', { rate: 2 }))).buf).zc;
    const pb = (await T.render(1, (e) => e.sfx('scan', { pan: -1 }))).buf; let L = 0, Rr = 0; const l = pb.getChannelData(0), r = pb.getChannelData(1); for (let i = 0; i < l.length; i++) { L += l[i] * l[i]; Rr += r[i] * r[i]; }
    // unknown -> blip ; rate limiting
    const unk = T.measure((await T.render(1, (e) => e.sfx('definitely_not_a_sound'))).buf).peak;
    const rl = await T.render(0.5, (e) => { window.__rl = [e.sfx('step_concrete'), e.sfx('step_concrete'), e.sfx('step_concrete')]; });
    return { out, missing, vol: [v1, v2], rate: [r1, r2], pan: [L, Rr], unk, rl: window.__rl };
  }, required);
  if (sfx.missing.length) bad('missing sfx: ' + sfx.missing);
  let rows = [];
  for (const n in sfx.out) { const s = sfx.out[n]; rows.push(n + ' ' + s.peak + '/' + s.pre); if (!(s.peak >= 0.02 && s.peak <= 1.0)) bad('sfx ' + n + ' peak ' + s.peak); if (s.pre > 1.6) bad('sfx ' + n + ' too hot pre-clip ' + s.pre); if (s.tail > 0.01) bad('sfx ' + n + ' does not end, tail ' + s.tail); }
  console.log('sfx peak/preclip:', rows.join(', '));
  if (!(sfx.vol[0] > sfx.vol[1] * 1.8)) bad('vol option ' + sfx.vol);
  if (!(sfx.rate[1] > sfx.rate[0] * 1.6)) bad('rate option ' + sfx.rate);
  if (!(sfx.pan[0] > sfx.pan[1] * 5)) bad('pan option ' + sfx.pan);
  if (!(sfx.unk > 0.02)) bad('unknown fallback silent');
  if (!(sfx.rl[0] === true && sfx.rl[1] === false)) bad('rate limit ' + sfx.rl);
  console.log('sfx options ok: vol', sfx.vol.map((x) => x.toFixed(4)), 'rate zc', sfx.rate, 'pan L/R', sfx.pan.map((x) => x.toFixed(3)), 'ratelimit', sfx.rl);

  // ---- 3. ambience responds to parameters
  const amb = await page.evaluate(async () => {
    const R = async (p, secs) => { const r = await T.render(secs || 4, (e) => e.setAmbience(p, true), { tick: 0.1 }); if (window.__err) throw new Error(window.__err); const m = T.measure(r.buf, 0.5); return { rms: m.rms, peak: m.peak, bands: T.bands(r.buf).map((x) => +x.toFixed(4)), ms: r.ms }; };
    const o = {};
    o.silent = await R({});
    o.traffic = await R({ district: 'downtown', traffic: 1 });
    o.traffic0 = await R({ district: 'downtown', traffic: 0 });
    o.rainL = await R({ rain: 0.3 }); o.rainH = await R({ rain: 1 });
    o.wind = await R({ wind: 1 }); o.crowd = await R({ crowd: 1, district: 'intl' }); o.water = await R({ water: 1 });
    o.indoorRain = await R({ rain: 1, indoor: 'home' });
    for (const d of ['downtown', 'oldtown', 'ent', 'industrial', 'intl', 'waterfront', 'hills']) { o['day_' + d] = await R({ district: d, traffic: 0.5, crowd: 0.4, night: 0, wind: 0.2 }, 8); o['night_' + d] = await R({ district: d, traffic: 0.3, crowd: 0.3, night: 1, wind: 0.2 }, 8); }
    for (const i of ['shop', 'restaurant', 'bar', 'club', 'casino', 'arcade', 'office', 'home', 'industrial', 'lobby', 'bank', 'gym', 'cinema', 'metro']) o['in_' + i] = await R({ district: 'downtown', indoor: i, crowd: 0.5, traffic: 0.5 }, 6);
    return o;
  });
  const f = (x) => x.rms.toFixed(4);
  console.log('amb rms: silent', f(amb.silent), 'traffic0/1', f(amb.traffic0), f(amb.traffic), 'rain .3/1', f(amb.rainL), f(amb.rainH), 'wind', f(amb.wind), 'crowd', f(amb.crowd), 'water', f(amb.water), 'rain indoors', f(amb.indoorRain));
  if (!(amb.traffic.rms > amb.traffic0.rms * 2)) bad('traffic unresponsive');
  if (!(amb.rainH.rms > amb.rainL.rms * 2 && amb.rainL.rms > amb.silent.rms * 1.2)) bad('rain unresponsive');
  if (!(amb.wind.rms > amb.silent.rms * 2)) bad('wind unresponsive');
  if (!(amb.crowd.rms > amb.silent.rms * 2)) bad('crowd unresponsive');
  if (!(amb.water.rms > amb.silent.rms * 2)) bad('water unresponsive');
  if (!(amb.indoorRain.rms < amb.rainH.rms * 0.6)) bad('indoor muffling missing');
  for (const k in amb) { if (amb[k].peak > 1.0) bad('amb clip ' + k); if (k !== 'silent' && k !== 'traffic0' && amb[k].rms < 0.0015) bad('amb near-silent ' + k + ' ' + amb[k].rms); if (amb[k].peak > 0.9) bad('amb too hot ' + k + ' ' + amb[k].peak); }
  const dkeys = Object.keys(amb).filter((k) => /^(day|night)_/.test(k));
  for (const k of dkeys) console.log(' ', k.padEnd(18), 'rms', f(amb[k]), 'peak', amb[k].peak.toFixed(3), 'bands', amb[k].bands.join(' '));
  for (const k of Object.keys(amb).filter((k) => /^in_/.test(k))) console.log(' ', k.padEnd(18), 'rms', f(amb[k]), 'peak', amb[k].peak.toFixed(3), 'bands', amb[k].bands.join(' '));
  // districts distinct: pairwise log-band distance
  const sig = (x) => x.bands.map((b) => Math.log10(b + 1e-5));
  const ds = ['downtown', 'oldtown', 'ent', 'industrial', 'intl', 'waterfront', 'hills']; let minD = 9, minPair = '';
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) { const a = sig(amb['day_' + ds[i]]).concat(sig(amb['night_' + ds[i]])), b = sig(amb['day_' + ds[j]]).concat(sig(amb['night_' + ds[j]])); let d = 0; for (let k = 0; k < a.length; k++) d += (a[k] - b[k]) ** 2; d = Math.sqrt(d); if (d < minD) { minD = d; minPair = ds[i] + '/' + ds[j]; } }
  console.log('closest district pair (log-band distance):', minPair, minD.toFixed(3));
  if (minD < 0.12) bad('districts too similar: ' + minPair);

  // every district x indoor x extremes builds without error (live-style calls on one offline engine)
  const combos = await page.evaluate(async () => {
    const oc = new OfflineAudioContext(2, 44100, 44100), e = new HC.audio._Engine(oc, true); let n = 0;
    for (const d of [null, 'downtown', 'oldtown', 'ent', 'industrial', 'intl', 'waterfront', 'hills', 'bogus']) for (const i of [null, 'shop', 'restaurant', 'bar', 'club', 'casino', 'arcade', 'office', 'home', 'industrial', 'lobby', 'bank', 'gym', 'cinema', 'metro', 'bogus'])
      for (const x of [0, 1]) for (const ni of [0, 1]) { e.setAmbience({ district: d, indoor: i, rain: x, wind: x, night: ni, traffic: 1 - x, crowd: x, water: x }); for (let k = 0; k < 6; k++) e.tick(0.5); n++; }
    for (const ev of HC.audio._events) n++;
    await oc.startRendering(); return n;
  });
  console.log('ambience combos exercised:', combos);

  // ---- 4. music
  const mus = await page.evaluate(async () => {
    const o = {};
    for (const s of HC.audio.musicStyles) {
      const r = await T.render(12, (e) => e.setMusic(s), { tick: 0.1 }); if (window.__err) throw new Error(window.__err);
      const a = T.measure(r.buf, 1, 6), b = T.measure(r.buf, 6, 11), all = T.measure(r.buf);
      const p = await T.render(12, (e) => e.setMusic(s), { tick: 0.1, preclip: true });
      o[s] = { peak: +all.peak.toFixed(3), pre: +T.measure(p.buf).peak.toFixed(3), rmsA: +a.rms.toFixed(4), rmsB: +b.rms.toFixed(4), live: r.eng.live, ms: Math.round(r.ms) };
    }
    // crossfade + stop + unknown style + vol
    const x = await T.render(6, (e) => { e.setMusic('house'); }, { tick: 0.1, each: (e, t) => { if (t > 2 && t < 2.15) e.setMusic('jazz'); if (t > 4 && t < 4.15) e.setMusic(null); } });
    o._xfade = { a: T.measure(x.buf, 0.5, 2).rms, b: T.measure(x.buf, 2.5, 4).rms, end: T.measure(x.buf, 5.6, 6).rms };
    return o;
  });
  for (const s in mus) { if (s[0] === '_') continue; const m = mus[s]; console.log('music', s.padEnd(11), 'peak', m.peak, 'pre', m.pre, 'rms', m.rmsA, m.rmsB, 'render ms/12s', m.ms); if (!(m.peak >= 0.02 && m.peak <= 1)) bad('music ' + s + ' peak ' + m.peak); if (m.rmsA < 0.004 || m.rmsB < 0.004) bad('music ' + s + ' too quiet'); if (m.pre > 1.2) bad('music ' + s + ' too hot ' + m.pre); }
  console.log('music crossfade rms house/jazz/after stop:', mus._xfade.a.toFixed(4), mus._xfade.b.toFixed(4), mus._xfade.end.toFixed(5));
  if (!(mus._xfade.a > 0.004 && mus._xfade.b > 0.004 && mus._xfade.end < 0.002)) bad('music crossfade/stop');
  const need = ['title', 'lofi', 'chiptune', 'jazz', 'synthwave', 'house', 'rock', 'classical', 'bossa', 'radio_talk'].filter((s) => !mus[s]); if (need.length) bad('missing styles ' + need);

  // ---- 5. engine + siren
  const eng = await page.evaluate(async () => {
    const o = {};
    for (const c of HC.audio.engineClasses) {
      const row = [];
      for (const sp of [0, 0.5, 1]) { const r = await T.render(1.2, (e) => e.setEngine(sp, c), { tick: 0.1 }); const m = T.measure(r.buf, 0.4); row.push({ rms: +m.rms.toFixed(4), zc: m.zc, peak: +m.peak.toFixed(3) }); }
      o[c] = row;
    }
    const stop = await T.render(1.5, (e) => e.setEngine(0.6, 'sedan'), { tick: 0.1, each: (e, t) => { if (t > 0.5 && t < 0.65) e.setEngine(0, null); } });
    o._stop = T.measure(stop.buf, 1.2, 1.5).rms;
    const s1 = await T.render(3, (e) => e.setSiren(true, 1)), s2 = await T.render(3, (e) => e.setSiren(true, 0.2));
    const s3 = await T.render(2, (e) => e.setSiren(true, 1), { tick: 0.1, each: (e, t) => { if (t > 0.5 && t < 0.65) e.setSiren(false); } });
    o._siren = [T.measure(s1.buf, 0.5).rms, T.measure(s2.buf, 0.5).rms, T.measure(s3.buf, 1.6, 2).rms, T.measure(s1.buf).peak];
    return o;
  });
  for (const c in eng) { if (c[0] === '_') continue; const r = eng[c]; console.log('engine', c.padEnd(11), r.map((x) => x.rms + '/zc' + x.zc).join('  '));
    if (c === 'bicycle') { if (r[0].rms > 0.001) bad('bicycle should be silent at rest'); if (r[2].rms <= 0) bad('bicycle chain silent'); continue; }
    if (r[0].rms < 0.003) bad('engine silent ' + c); if (!(r[2].zc > r[0].zc * 1.5)) bad('engine pitch does not rise ' + c); if (r[2].peak > 0.9) bad('engine too hot ' + c); }
  console.log('engine stop residual', eng._stop.toFixed(5), 'siren rms near/far/after-off, peak', eng._siren.map((x) => x.toFixed(4)));
  if (eng._stop > 0.002) bad('engine does not stop'); if (!(eng._siren[0] > eng._siren[1] * 3 && eng._siren[1] > 0.0005)) bad('siren proximity'); if (eng._siren[2] > 0.002) bad('siren does not stop');

  // ---- 6. live context: unlock by gesture, leak + CPU checks
  await page.evaluate(() => { HC.audio.ambience({ district: 'ent', night: 1, traffic: 0.6, crowd: 0.6, rain: 0.5 }); HC.audio.music('synthwave'); HC.audio.engine(0.4, 'sports'); });
  await page.click('#b');
  await page.waitForTimeout(400);
  const live0 = await page.evaluate(() => ({ ready: HC.audio.ready, state: HC.audio._state(), live: HC.audio._live() }));
  console.log('after gesture:', JSON.stringify(live0));
  if (!live0.ready || live0.state !== 'running') bad('context not running after gesture');
  // pending requests applied?
  const applied = await page.evaluate(() => { const e = HC.audio._engine; return { amb: e.amb && e.amb.district, mus: e.mus && e.mus.style, eng: e.eng && e.eng.cls }; });
  console.log('pending applied:', JSON.stringify(applied)); if (applied.amb !== 'ent' || applied.mus !== 'synthwave' || applied.eng !== 'sports') bad('pending state not applied');
  // live analyser sees signal
  const lvl = await page.evaluate(async () => { const e = HC.audio._engine, an = e.ctx.createAnalyser(); an.fftSize = 2048; e.post.connect(an); const d = new Float32Array(2048); let pk = 0; for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 100)); an.getFloatTimeDomainData(d); for (const v of d) pk = Math.max(pk, Math.abs(v)); } e.post.disconnect(an); return pk; });
  console.log('live analyser peak (amb+music+engine):', lvl.toFixed(3)); if (!(lvl > 0.02 && lvl <= 1.5)) bad('live level ' + lvl);
  // volume + mute
  const mv = await page.evaluate(async () => { const A = HC.audio, e = A._engine; A.mute(true); await new Promise((r) => setTimeout(r, 500)); const m = e.master.gain.value; A.mute(false); A.setVolume({ master: 0.4, music: 0.2, bogus: 3 }); await new Promise((r) => setTimeout(r, 500)); const v = [e.master.gain.value, e.musBus.gain.value]; A.setVolume({ master: 0.8, music: 0.5 }); return { m, v, vol: A.vol }; });
  console.log('mute gain', mv.m.toFixed(3), 'setVolume gains', mv.v.map((x) => x.toFixed(2)), JSON.stringify(mv.vol)); if (mv.m > 0.01 || Math.abs(mv.v[0] - 0.4) > 0.02 || Math.abs(mv.v[1] - 0.2) > 0.02) bad('volume/mute');
  // bounded nodes while everything runs
  await page.waitForTimeout(4000);
  const mid = await page.evaluate(() => HC.audio._live()); console.log('live transient nodes with ambience+music running:', mid); if (mid > 600) bad('too many live nodes ' + mid);
  // stop continuous things, then 500 sfx
  await page.evaluate(() => { HC.audio.music(null); HC.audio.ambience(null); HC.audio.engine(0, null); HC.audio.siren(true, 0.5); HC.audio.siren(false); });
  await page.waitForTimeout(2500);
  const base = await page.evaluate(() => HC.audio._live());
  const burst = await page.evaluate(async () => { const A = HC.audio, names = A.sfxNames; let played = 0, maxLive = 0; const t0 = performance.now(); let cost = 0; for (let i = 0; i < 500; i++) { const c0 = performance.now(); if (A.sfx(names[i % names.length], { pan: (i % 5) / 2 - 1 })) played++; cost += performance.now() - c0; maxLive = Math.max(maxLive, A._live()); if (i % 5 === 4) await new Promise((r) => setTimeout(r, 30)); } return { played, maxLive, wall: performance.now() - t0, costPer: cost / 500 }; });
  await page.waitForTimeout(6000);
  const after = await page.evaluate(() => ({ live: HC.audio._live(), spawned: HC.audio._engine.spawned }));
  console.log('500 sfx burst:', JSON.stringify(burst), 'baseline', base, 'after 6s', JSON.stringify(after));
  if (after.live > base + 8) bad('node leak: ' + after.live + ' vs baseline ' + base);
  if (burst.costPer > 2) bad('sfx call too slow ' + burst.costPer);
  // CPU proxy: offline render of a busy scene, and tick() cost
  const cpu = await page.evaluate(async () => {
    const r = await T.render(20, (e) => { e.setAmbience({ district: 'ent', night: 1, traffic: 1, crowd: 1, rain: 1, wind: 1, water: 1 }, true); e.setMusic('house'); e.setEngine(0.7, 'super'); e.setSiren(true, 0.7); }, { tick: 0.1, each: (e, t) => { if (Math.random() < 0.3) e.sfx('step_concrete'); } });
    const e = HC.audio._engine; HC.audio.ambience({ district: 'downtown', traffic: 1, crowd: 1, night: 1 }); HC.audio.music('jazz'); let c = 0; const n = 300; for (let i = 0; i < n; i++) { const t0 = performance.now(); e.tick(0.1); c += performance.now() - t0; }
    HC.audio.music(null); HC.audio.ambience(null);
    return { busyRenderMs: Math.round(r.ms), realtimeX: +(20000 / r.ms).toFixed(1), tickMs: +(c / n).toFixed(3), peak: T.measure(r.buf).peak };
  });
  console.log('CPU:', JSON.stringify(cpu)); if (cpu.realtimeX < 8) bad('render too slow'); if (cpu.tickMs > 1.5) bad('tick too slow'); if (cpu.peak > 1) bad('busy scene clips');

  if (errors.length) { fail++; console.log('CONSOLE ERRORS:\n' + errors.slice(0, 20).join('\n')); }
  console.log(fail ? 'RESULT: ' + fail + ' FAILURE(S)' : 'RESULT: ALL PASS');
  await browser.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
