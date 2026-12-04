/* HYPERCITY — weather + lighting environment.
   state.weather.plan = rolling list of segments {t0, t1, k}; HC.env is what the renderer and audio read each frame.
   kinds: clear, cloudy, rain, heavy, storm, fog, snow */
(function () {
  'use strict';
  const HC = window.HC;
  const env = (HC.env = { amb: '#ffffff', nf: 0, wet: 0, rain: 0, fog: 0, cloud: 0, snow: 0, wind: 0.2, kind: 'clear', temp: 18 });
  const KEY = [[0, 56, 64, 126], [4.6, 56, 64, 126], [5.6, 112, 100, 150], [6.5, 232, 172, 150], [7.6, 255, 234, 210], [9, 255, 255, 255], [16, 255, 255, 255], [17.4, 255, 226, 184], [18.7, 240, 152, 122], [19.7, 142, 112, 172], [21, 70, 76, 140], [24, 56, 64, 126]];
  const TARGET = { clear: [0.05, 0, 0, 0], cloudy: [0.7, 0, 0.05, 0], rain: [0.8, 0.35, 0.12, 0], heavy: [0.95, 0.8, 0.2, 0], storm: [1, 1, 0.22, 0], fog: [0.5, 0, 0.9, 0], snow: [0.85, 0, 0.15, 0.8] };
  /* season weights: [clear, cloudy, rain, heavy, storm, fog, snow] */
  const WEIGHTS = [[5, 3, 3, 1, 0.6, 1, 0], [7, 2, 1.2, 0.8, 1.2, 0.3, 0], [3, 4, 3, 2, 0.8, 2.2, 0], [3, 4, 0.8, 0.3, 0.1, 1.6, 4]];
  const KINDS = ['clear', 'cloudy', 'rain', 'heavy', 'storm', 'fog', 'snow'];
  const NAMES = { clear: 'Clear', cloudy: 'Overcast', rain: 'Light rain', heavy: 'Heavy rain', storm: 'Thunderstorm', fog: 'Fog', snow: 'Snow' };
  const W = (HC.weather = { NAMES, KINDS });
  let thunderT = 8;

  function extend(st) {
    const p = st.weather.plan, rng = HC.RNG((st.seed ^ (p.length ? p[p.length - 1].t1 : 1) * 2654435761) >>> 0);
    let t = p.length ? p[p.length - 1].t1 : st.time.min - 60, prev = p.length ? p[p.length - 1].k : 'clear';
    while (t < st.time.min + 4 * 1440) {
      const season = Math.floor(t / 1440 / 28) % 4, w = WEIGHTS[season].slice();
      const pi = KINDS.indexOf(prev); w[pi] *= 1.6;                                   // persistence
      if (prev === 'rain') { w[3] *= 2; w[1] *= 1.5; } if (prev === 'heavy') { w[4] *= 2.5; w[2] *= 2; } if (prev === 'storm') { w[2] *= 3; w[0] *= 0.4; }
      const h = (t % 1440) / 60; if (h > 3 && h < 8) w[5] *= 2.5; else w[5] *= 0.4;   // fog likes dawn
      let k = KINDS[rng.w(w)];
      const len = k === 'storm' ? rng.r(60, 170) : k === 'fog' ? rng.r(120, 300) : rng.r(180, 540);
      p.push({ t0: t, t1: t + len, k }); t += len; prev = k;
    }
    while (p.length > 2 && p[1].t1 < st.time.min - 60) p.shift();
  }
  W.at = function (min) { const p = HC.state.weather.plan; for (let i = 0; i < p.length; i++) if (min >= p[i].t0 && min < p[i].t1) return p[i].k; return 'clear'; };
  /* forecast: [{day, am, pm, hi, lo}] */
  W.forecast = function (days) {
    const out = [], d0 = HC.time.day;
    for (let d = 0; d < (days || 3); d++) { const day = d0 + d; out.push({ day, am: W.at(day * 1440 + 9 * 60), pm: W.at(day * 1440 + 17 * 60), night: W.at(day * 1440 + 23 * 60), hi: W.tempAt(day * 1440 + 15 * 60), lo: W.tempAt(day * 1440 + 4 * 60) }); }
    return out;
  };
  W.tempAt = function (min) {
    const season = Math.floor(min / 1440 / 28) % 4, base = [15, 26, 13, 1][season], h = (min % 1440) / 60, k = W.at(min);
    return Math.round(base + Math.sin(((h - 9) / 24) * 6.283) * 5 + (k === 'clear' ? 2 : k === 'snow' ? -3 : -1) + ((HC.hash(Math.floor(min / 1440), 3, 1) % 7) - 3));
  };
  W.name = (k) => NAMES[k || env.kind];

  HC.reg({
    id: 'weather',
    newGame(st) { st.weather = { plan: [], wet: 0 }; },
    onLoad(st) { if (!st.weather) st.weather = { plan: [], wet: 0 }; extend(st); env.wet = st.weather.wet || 0; snap(); },
    tick(min) {
      const st = HC.state; if (min % 60 === 0) extend(st);
      const k = W.at(min), wetting = k === 'rain' ? 0.02 : k === 'heavy' || k === 'storm' ? 0.06 : k === 'snow' ? 0.004 : -0.006;
      st.weather.wet = HC.clamp((st.weather.wet || 0) + wetting, 0, 1);
      if (k !== env.kind) { const prev = env.kind; env.kind = k; HC.bus.emit('weather', k, prev); }
      env.temp = W.tempAt(min);
    },
    update(dt) { step(dt, 0.6); }
  });
  function snap() { env.kind = W.at(HC.time.min); step(0, 1e9); }
  function step(dt, rate) {
    const st = HC.state; if (!st) return;
    const tg = TARGET[env.kind] || TARGET.clear, a = Math.min(1, rate * (dt || 1));
    env.cloud += (tg[0] - env.cloud) * a; env.rain += (tg[1] - env.rain) * a; env.fog += (tg[2] - env.fog) * a; env.snow += (tg[3] - env.snow) * a;
    env.wet += ((st.weather.wet || 0) - env.wet) * Math.min(1, a * 2);
    env.wind = 0.2 + env.cloud * 0.3 + (env.kind === 'storm' ? 0.5 : 0);
    /* ambient colour by clock */
    const h = HC.time.hour; let i = 0; while (i < KEY.length - 2 && h >= KEY[i + 1][0]) i++;
    const A = KEY[i], B = KEY[i + 1], t = HC.clamp((h - A[0]) / (B[0] - A[0]), 0, 1);
    let r = A[1] + (B[1] - A[1]) * t, g = A[2] + (B[2] - A[2]) * t, b = A[3] + (B[3] - A[3]) * t;
    let nf = h < 4.8 ? 1 : h < 7 ? 1 - (h - 4.8) / 2.2 : h < 17.2 ? 0 : h < 20 ? (h - 17.2) / 2.8 : 1;
    const dark = env.cloud * (env.kind === 'storm' ? 0.42 : 0.26) * (1 - nf * 0.6);
    r += (120 - r) * dark; g += (128 - g) * dark; b += (150 - b) * dark;
    nf = Math.max(nf, env.cloud > 0.75 ? (env.kind === 'storm' ? 0.45 : 0.18) * env.cloud : 0, env.fog * 0.3);
    env.nf = nf; env.amb = HC.px.hex(r, g, b);
    /* lightning */
    if (env.kind === 'storm' && dt) { thunderT -= dt; if (thunderT <= 0) { thunderT = 5 + Math.random() * 14; if (HC.world.cur && HC.world.cur.outdoor) HC.render.flash(0.55); if (HC.audio) setTimeout(() => { const inside = HC.world.cur && !HC.world.cur.outdoor; if (inside) HC.audio.sfx('thunder', { vol: 0.22 + Math.random() * 0.12, rate: 0.8 }); else if (HC.audio.thunder) HC.audio.thunder(0.5 + Math.random() * 0.5); }, 300 + Math.random() * 900); } }
  }
})();
