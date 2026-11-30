
  /* ---------------------------------------------------------------- waterfront & park */
  D('pier_post', 9, 21, 4, 19, [-3, -3, 6, 3], { variants: ['plain', 'roped'], label: 'pier post' }, (g, o) => {
    const r = rp('#6b4a34'); R(g, 2, 3, 5, 16, r[2]); R(g, 2, 3, 1, 16, r[3]); R(g, 6, 3, 1, 16, r[0]); for (let y = 6; y < 18; y += 4) X(g, 4, y, r[1]); px.ellipse(g, 4.5, 3, 2.6, 1.3, '#d8d0bc'); X(g, 4, 2, '#fff'); R(g, 2, 16, 5, 3, '#3a4a3a'); X(g, 3, 17, '#5a7a5a');
    if (o.v) { R(g, 1, 8, 7, 2, '#d8c8a0'); R(g, 1, 9, 7, 1, '#a89868'); X(g, 3, 8, '#a89868'); X(g, 6, 8, '#a89868'); }
  });
  D('mooring_bollard', 12, 11, 6, 10, [-5, -3, 10, 3], { variants: ['bare', 'roped'], label: 'mooring bollard' }, (g, o) => {
    const r = rp('#2c2a33'); R(g, 1, 8, 10, 2, r[2]); R(g, 1, 8, 10, 1, r[3]); for (const x of [2, 7]) { R(g, x, 3, 3, 6, r[2]); X(g, x, 4, r[4]); R(g, x - 1, 1, 5, 2, r[3]); R(g, x - 1, 1, 5, 1, r[4]); }
    R(g, 5, 5, 2, 1, r[2]); X(g, 3, 6, P.amber); if (o.v) { R(g, 1, 5, 5, 2, '#d8c8a0'); R(g, 1, 6, 5, 1, '#a89868'); L(g, 1, 6, 0, 9, '#d8c8a0'); }
  });
  D('life_ring_post', 12, 27, 6, 25, [-1, -2, 3, 2], { label: 'life ring' }, (g) => {
    pole(g, 5, 2, 25, '#e8e4da', 2); R(g, 4, 24, 4, 1, '#8a867e'); R(g, 4, 1, 4, 2, P.red);
    px.circle(g, 6, 11, 5, P.red); px.circle(g, 6, 11, 2.4, '#e8e4da'); g.clearRect(5, 10, 2, 2); R(g, 5, 10, 2, 2, '#b8b4aa'); R(g, 5, 6, 2, 2, '#fff'); R(g, 5, 15, 2, 2, '#fff'); R(g, 1, 10, 2, 2, '#fff'); R(g, 9, 10, 2, 2, '#fff'); X(g, 3, 8, '#ff8a8a');
    R(g, 3, 18, 6, 4, '#f4efe6'); R(g, 4, 19, 4, 1, P.red);
  });
  function waterline(g, x, y, w, f) { for (let i = 0; i < w; i += 3) R(g, x + i + ((f + i / 3) % 2), y, 2, 1, 'rgba(207,234,255,0.7)'); }
  D('boat_small', 30, 19, 15, 15, [-14, -7, 28, 8], { variants: ['wood', 'white', 'red'], frames: 2, fps: 1.5, label: 'dinghy' }, (g, o) => {
    const b = o.frame, c = ['#a67444', '#e8e4da', P.red][o.v], r = rp(c), y = 3 + b;
    for (let i = 0; i < 10; i++) { const ins = i < 2 ? 3 - i : i > 7 ? i - 7 : 0, nose = i < 5 ? 4 - Math.abs(i - 3) : 1; R(g, 2 + ins, y + i, 22 - ins + nose + (i > 2 && i < 7 ? 2 : 0), 1, i > 6 ? r[1] : r[2]); }
    R(g, 4, y + 1, 19, 6, '#4a3226'); R(g, 4, y + 1, 19, 1, r[3]); R(g, 3, y + 7, 22, 1, r[3]); R(g, 8, y + 1, 3, 6, r[3]); R(g, 16, y + 1, 3, 6, r[3]); R(g, 8, y + 6, 3, 1, r[1]); R(g, 16, y + 6, 3, 1, r[1]);
    L(g, 5, y + 3, 22, y + 5, '#d8b47a'); R(g, 22, y + 4, 3, 2, '#d8b47a'); R(g, 0, y + 2, 3, 5, '#3b3a45'); R(g, 0, y + 2, 3, 1, '#8a8a90'); X(g, 1, y + 4, P.red);
    waterline(g, 2, y + 11, 26, b);
  });
  D('boat_sail', 46, 62, 23, 55, [-21, -8, 42, 9], { variants: 2, frames: 2, fps: 1.5, tall: true, label: 'sailboat' }, (g, o) => {
    const b = o.frame, y = 42 + b, acc = o.v ? '#b0283a' : '#2b4a86';
    pole(g, 21, 2 + b, y + 2, '#e8e4da', 2); L(g, 22, 3 + b, 41, y + 1, '#8a96a8'); L(g, 21, 3 + b, 4, y + 2, '#8a96a8');
    R(g, 10, y - 5, 22, 3, acc); R(g, 10, y - 5, 22, 1, sh(acc, 0.3)); for (let x = 13; x < 32; x += 5) R(g, x, y - 5, 1, 3, '#f4efe6'); R(g, 9, y - 3, 1, 3, '#b8c4d0');
    R(g, 22, 1 + b, 5, 3, acc); X(g, 26, 2 + b, sh(acc, 0.3));
    for (let i = 0; i < 12; i++) { const ins = i < 3 ? 3 - i : 0, cut = i > 8 ? (i - 8) * 2 : 0, nose = Math.max(0, 5 - Math.abs(i - 2)); R(g, 3 + ins + cut, y + i, 36 - ins - cut * 2 + nose, 1, i < 2 ? '#fff' : i > 8 ? acc : '#e8e4da'); }
    R(g, 5, y, 34, 1, '#c9a86a'); R(g, 6, y + 1, 31, 2, '#d8b47a'); R(g, 14, y - 2, 14, 3, '#f4efe6'); R(g, 14, y - 2, 14, 1, '#fff'); for (const x of [16, 20, 24]) R(g, x, y - 1, 2, 1, '#22305a');
    R(g, 3, y + 7, 38, 1, sh(acc, 0.2)); for (const x of [10, 22, 33]) X(g, x, y + 5, '#8a96a8'); R(g, 3, y + 2, 2, 5, '#c9c2b4');
    waterline(g, 4, y + 13, 38, b);
  });
  function yacht(g, o, lit) {
    const b = o.frame, y = 26 + b, navy = '#22305a';
    if (!lit) {
      for (let i = 0; i < 16; i++) { const cut = i > 11 ? (i - 11) * 2 : 0, nose = Math.max(0, 9 - i); R(g, 3 + cut, y + i, 70 - cut + nose * 1.2, 1, i < 2 ? '#fff' : i > 11 ? navy : '#f2efe8'); }
      R(g, 3, y + 10, 78, 1, P.gold); R(g, 4, y, 70, 1, '#c9a86a'); R(g, 5, y + 1, 66, 2, '#d8b47a'); for (let x = 8; x < 70; x += 6) X(g, x, y + 2, '#a8844a');
      R(g, 12, y - 9, 44, 10, '#f8f6f0'); R(g, 12, y - 9, 44, 2, '#fff'); R(g, 56, y - 6, 6, 7, '#e8e4da'); L(g, 56, y - 9, 63, y, '#e8e4da');
      R(g, 20, y - 17, 26, 8, '#f8f6f0'); R(g, 20, y - 17, 26, 2, '#fff'); L(g, 46, y - 17, 51, y - 9, '#e8e4da'); R(g, 18, y - 9, 34, 1, '#b8b4aa');
      R(g, 26, y - 22, 12, 2, '#e8e4da'); R(g, 27, y - 20, 1, 3, '#b8c4d0'); R(g, 36, y - 20, 1, 3, '#b8c4d0'); R(g, 31, y - 25, 2, 3, '#3b3a45'); px.circle(g, 32, y - 26, 1.6, '#e8e4da');
      R(g, 5, y - 3, 6, 3, P.teal); R(g, 5, y - 3, 6, 1, '#8ed6b8'); R(g, 3, y - 5, 1, 6, '#b8c4d0'); R(g, 3, y - 8, 4, 3, P.red); R(g, 64, y - 2, 8, 1, '#b8c4d0'); for (let x = 64; x < 74; x += 3) R(g, x, y - 2, 1, 3, '#b8c4d0');
      T(g, 'AURELIA', 30, y + 4, navy, { sp: 0 }); waterline(g, 4, y + 17, 76, b);
    }
    const win = lit ? '#ffe9a8' : '#2b4a70';
    for (let x = 15; x < 54; x += 7) { R(g, x, y - 6, 5, 4, win); if (!lit) R(g, x, y - 6, 5, 1, '#6a94b8'); }
    R(g, 22, y - 15, 22, 4, lit ? '#fff0c0' : '#33506e'); if (!lit) { R(g, 22, y - 15, 22, 1, '#6a94b8'); for (let x = 29; x < 44; x += 7) R(g, x, y - 15, 1, 4, '#f8f6f0'); }
    for (let x = 10; x < 64; x += 9) R(g, x, y + 6, 2, 2, lit ? '#ffe9a8' : '#33506e');
    if (lit) { R(g, 31, y - 27, 2, 1, P.neonRed); R(g, 4, y + 12, 70, 1, 'rgba(63,240,255,0.5)'); }
  }
  D('yacht', 88, 50, 44, 43, [-42, -12, 84, 14], { frames: 2, fps: 1.2, tall: true, label: 'yacht', light: { x: -6, y: 4, r: 40, c: '#ffe2a8' } }, (g, o) => yacht(g, o, false), (g, o) => yacht(g, o, true));
  function buoy(g, o, lit) {
    const b = o.frame;
    if (!lit) { const r = rp(o.v ? P.green : P.red); for (let y = 0; y < 8; y++) { const w = 1 + Math.floor(y / 2); R(g, 5 - w, 6 + y + b, w * 2, 1, y === 3 || y === 4 ? '#f4efe6' : r[2]); X(g, 5 - w, 6 + y + b, r[3]); } R(g, 1, 14 + b, 8, 2, r[1]); R(g, 4, 3 + b, 2, 3, '#3b3a45'); waterline(g, 0, 16, 10, b); }
    R(g, 4, 2 + b, 2, 2, b ? (lit ? '#fff6c8' : P.amber) : lit ? 'rgba(0,0,0,0)' : '#8a6a2e');
  }
  D('buoy', 10, 18, 5, 16, [-4, -3, 8, 4], { variants: ['red', 'green'], frames: 2, fps: 1.5, label: 'buoy', halo: { x: 0, y: -13, r: 7, c: '#ffb52e' } }, (g, o) => buoy(g, o, false), (g, o) => buoy(g, o, true));
  D('dock_crane', 76, 100, 30, 98, [-26, -6, 52, 6], { tall: true, label: 'dock crane', solids: [[-26, -6, 8, 6], [18, -6, 8, 6]], halo: { x: 0, y: -94, r: 8, c: '#ff4444' } }, (g) => {
    const c = '#2f6a9a', r = rp(c);
    for (const x of [5, 49]) { R(g, x, 26, 6, 70, r[2]); R(g, x, 26, 2, 70, r[3]); R(g, x + 5, 26, 1, 70, r[0]); R(g, x - 2, 92, 10, 6, '#3b3a45'); for (let i = 0; i < 10; i += 4) R(g, x - 2 + i, 92, 2, 6, P.amber); R(g, x - 1, 96, 3, 2, INK); R(g, x + 5, 96, 3, 2, INK); }
    R(g, 5, 56, 50, 4, r[1]); R(g, 5, 56, 50, 1, r[2]); L(g, 10, 60, 30, 90, r[1]); L(g, 50, 60, 30, 90, r[1]); L(g, 10, 28, 49, 55, r[0]); L(g, 49, 28, 10, 55, r[0]);
    R(g, 0, 18, 76, 8, r[2]); R(g, 0, 18, 76, 2, r[4]); R(g, 0, 24, 76, 2, r[0]); for (let x = 3; x < 76; x += 6) R(g, x, 20, 1, 4, r[1]);
    L(g, 28, 18, 30, 2, r[2]); L(g, 32, 18, 31, 2, r[1]); L(g, 31, 3, 74, 17, '#3b3a45'); L(g, 30, 3, 2, 17, '#3b3a45'); R(g, 29, 0, 4, 3, P.red);
    R(g, 34, 26, 14, 9, '#e8e4da'); R(g, 34, 26, 14, 1, '#fff'); R(g, 36, 28, 10, 4, '#5d86a8'); R(g, 36, 28, 10, 1, '#9cc4dc'); T(g, 'LHAL', 4, 19, 'rgba(0,0,0,0)');
    R(g, 60, 26, 8, 3, '#3b3a45'); R(g, 62, 29, 1, 30, '#2c2a33'); R(g, 65, 29, 1, 30, '#2c2a33'); R(g, 56, 59, 16, 3, P.amber); R(g, 56, 59, 16, 1, '#fff0a0'); for (const x of [56, 70]) R(g, x, 62, 2, 3, '#3b3a45');
    R(g, 52, 62, 22, 9, '#b0483a'); R(g, 52, 62, 22, 2, '#d1685a'); for (let x = 54; x < 74; x += 3) R(g, x, 64, 1, 7, '#8a3028'); R(g, 14, 8, 12, 9, '#f4efe6'); T(g, 'LH', 16, 10, c);
  });
  function container(g, x, y, c, logo) {
    const r = rp(c); R(g, x, y, 32, 14, r[3]); R(g, x, y, 32, 1, r[4]); for (let i = 2; i < 32; i += 3) R(g, x + i, y + 1, 1, 13, r[2]); R(g, x, y + 13, 32, 1, r[1]);
    R(g, x, y + 14, 32, 14, r[2]); for (let i = 1; i < 32; i += 2) R(g, x + i, y + 15, 1, 12, r[1]); R(g, x, y + 14, 32, 1, r[0]); R(g, x, y + 27, 32, 1, r[0]); R(g, x, y + 14, 1, 14, r[3]); R(g, x + 31, y + 14, 1, 14, r[0]);
    for (const cx of [x, x + 30]) { R(g, cx, y + 14, 2, 2, '#3b3a45'); R(g, cx, y + 26, 2, 2, '#3b3a45'); }
    if (logo) { R(g, x + 7, y + 17, 18, 8, '#f4efe6'); T(g, 'LHAL', x + 9, y + 19, c); } else { R(g, x + 15, y + 15, 1, 12, r[0]); R(g, x + 12, y + 18, 1, 6, '#c9d0d8'); R(g, x + 19, y + 18, 1, 6, '#c9d0d8'); R(g, x + 3, y + 16, 5, 3, '#f4efe6'); X(g, x + 4, y + 17, INK); X(g, x + 6, y + 17, INK); X(g, x + 26, y + 24, sh(c, -0.5)); X(g, x + 25, y + 25, '#a8502e'); }
  }
  D('shipping_container', 34, 44, 17, 43, [-16, -14, 32, 14], { variants: ['plain', 'logo', 'stack2'], tall: true, label: 'shipping container', sampleC: '#b0483a', sampleC2: '#2f6a9a', shadow: { x: 4, y: 0, rx: 18, ry: 3 } }, (g, o) => {
    const c = o.c || '#b0483a';
    container(g, 1, 15, c, o.vn === 'logo'); if (o.vn === 'stack2') container(g, 1, 1, o.c2 || '#2f6a9a', true);
  });
  D('beach_umbrella', 30, 32, 15, 30, [-1, -2, 3, 2], { variants: 3, label: 'beach umbrella', sampleC: '#3fb6c2', shadow: { x: 3, y: 0, rx: 12, ry: 3 } }, (g, o) => {
    const c = o.c || [P.cyan, P.amber, P.pink][o.v]; L(g, 15, 12, 16, 30, '#e8e4da'); L(g, 16, 12, 17, 30, '#b8b4aa'); parasol(g, 15, 2, c, null); px.ellipse(g, 16, 30, 3, 1, P.sand);
  });
  D('beach_chair', 12, 24, 6, 22, [-5, -8, 10, 8], { variants: 3, label: 'sun lounger', sampleC: '#3f74c9' }, (g, o) => {
    const c = o.c || [P.blue, P.amber, P.red][o.v], fr = '#e8e4da';
    R(g, 1, 6, 10, 15, fr); R(g, 2, 7, 8, 13, c); for (let y = 9; y < 20; y += 4) R(g, 2, y, 8, 2, '#f4efe6'); R(g, 1, 1, 10, 6, fr); R(g, 2, 2, 8, 4, sh(c, 0.15)); R(g, 2, 2, 8, 1, sh(c, 0.4)); R(g, 3, 3, 6, 2, '#fff'); R(g, 1, 21, 1, 2, '#8a867e'); R(g, 10, 21, 1, 2, '#8a867e'); R(g, 1, 6, 10, 1, '#b8b4aa');
  });
  D('lifeguard_tower', 30, 46, 15, 44, [-11, -8, 22, 8], { tall: true, label: 'lifeguard tower', shadow: { x: 3, y: 0, rx: 14, ry: 3 } }, (g) => {
    const w = '#e8e4da', wd = '#b8b4aa';
    for (const x of [5, 23]) { R(g, x, 26, 2, 18, w); R(g, x + 1, 26, 1, 18, wd); } L(g, 6, 30, 23, 42, wd); L(g, 23, 30, 6, 42, wd);
    R(g, 2, 24, 26, 3, '#c9a86a'); R(g, 2, 24, 26, 1, '#e8c88a'); R(g, 2, 17, 1, 8, w); R(g, 27, 17, 1, 8, w); R(g, 2, 17, 26, 1, w); R(g, 2, 20, 26, 1, wd);
    R(g, 6, 10, 18, 14, w); R(g, 6, 10, 1, 14, '#fff'); R(g, 23, 10, 1, 14, wd); R(g, 9, 13, 6, 6, '#5d86a8'); R(g, 9, 13, 6, 1, '#9cc4dc'); R(g, 17, 13, 5, 11, '#c9c2b4'); X(g, 18, 18, '#3b3a45');
    for (let i = 0; i < 6; i++) R(g, 3 + i, 9 - i, 24 - i * 2, 1, i % 2 ? '#b0283a' : P.red); R(g, 3, 9, 24, 1, '#8f2b3a');
    R(g, 14, 0, 1, 4, '#3b3a45'); R(g, 15, 0, 4, 3, P.amber); px.circle(g, 12, 21, 2, P.red); X(g, 12, 21, w);
    for (let i = 0; i < 8; i++) R(g, 24 + (i >> 1), 27 + i * 2, 5, 1, '#c9a86a');
  });
  D('picnic_table', 30, 21, 15, 19, [-12, -8, 24, 8], { variants: 2, label: 'picnic table', shadow: { x: 2, y: 0, rx: 15, ry: 3 } }, (g, o) => {
    const c = o.v ? '#8a7a66' : '#b08a58', r = rp(c);
    R(g, 3, 2, 24, 3, r[2]); R(g, 3, 2, 24, 1, r[3]); R(g, 3, 5, 24, 1, r[0]);
    R(g, 1, 6, 28, 7, r[3]); for (let y = 6; y < 13; y += 2) R(g, 1, y, 28, 1, r[4]); R(g, 1, 13, 28, 2, r[1]);
    L(g, 5, 15, 3, 19, r[1]); L(g, 24, 15, 26, 19, r[1]); R(g, 3, 15, 24, 3, r[2]); R(g, 3, 15, 24, 1, r[3]); R(g, 3, 18, 24, 1, r[0]);
    if (!o.v) { R(g, 8, 8, 4, 3, P.red); X(g, 9, 9, '#fff'); R(g, 18, 9, 3, 2, '#f4efe6'); }
  });
  D('playground_swing', 36, 38, 18, 36, [-16, -3, 32, 3], { tall: true, label: 'swing set', solids: [[-16, -3, 3, 3], [13, -3, 3, 3]] }, (g) => {
    const c = P.red, d = sh(P.red, -0.3); L(g, 4, 3, 1, 36, c); L(g, 5, 3, 8, 36, d); L(g, 31, 3, 28, 36, c); L(g, 32, 3, 35, 36, d); R(g, 3, 2, 30, 2, c); R(g, 3, 2, 30, 1, sh(c, 0.3));
    for (const [x, sw] of [[11, 0], [23, 2]]) { L(g, x, 4, x + sw, 25, '#8a96a8'); L(g, x + 6, 4, x + 6 + sw, 25, '#8a96a8'); R(g, x - 1 + sw, 25, 9, 2, P.amber); R(g, x - 1 + sw, 26, 9, 1, P.goldD); }
  });
  D('playground_slide', 34, 34, 17, 32, [-14, -6, 28, 6], { tall: true, label: 'slide', shadow: { x: 2, y: 0, rx: 15, ry: 2 } }, (g) => {
    const s = '#8a96a8'; for (const x of [3, 9]) R(g, x, 6, 1, 26, s); for (let y = 10; y < 32; y += 4) R(g, 3, y, 7, 1, '#b8c4d0');
    R(g, 2, 5, 12, 3, P.blue); R(g, 2, 5, 12, 1, P.sky); R(g, 2, 1, 1, 5, P.amber); R(g, 13, 1, 1, 5, P.amber); R(g, 2, 1, 12, 1, P.amber); R(g, 13, 8, 1, 24, s);
    for (let i = 0; i < 20; i++) { const x = 13 + i, y = 6 + Math.round(i * 1.15 + Math.sin(i / 20 * 3.14) * 2); R(g, x, y, 1, 4, i > 16 ? P.amber : P.yellow); X(g, x, y, '#fff6c0'); X(g, x, y + 3, P.goldD); }
    R(g, 31, 30, 3, 2, P.amber); R(g, 30, 31, 1, 2, s);
  });
  D('basketball_hoop', 20, 46, 10, 44, [-2, -2, 4, 2], { tall: true, label: 'basketball hoop' }, (g) => {
    pole(g, 9, 14, 44, '#465063', 3); R(g, 7, 42, 7, 2, '#3b3a45'); R(g, 1, 1, 18, 13, '#f4efe6'); R(g, 1, 1, 18, 1, '#fff'); R(g, 1, 13, 18, 1, '#b8b4aa'); R(g, 0, 1, 1, 13, '#b8b4aa'); px.frame(g, 6, 5, 8, 6, P.red);
    R(g, 6, 13, 8, 1, P.orange); R(g, 5, 14, 10, 1, '#c9561e'); for (let y = 15; y < 20; y++) for (let x = 6 + (y > 17 ? 1 : 0); x < 14 - (y > 17 ? 1 : 0); x++) if ((x + y) % 2) X(g, x, y, '#f4efe6');
  });
  D('park_sign', 38, 24, 19, 22, [-16, -2, 32, 2], { label: 'park sign', sampleText: 'ANCHOR PARK' }, (g, o) => {
    const c = '#6b4a34', r = rp(c), parts = String(o.text || 'PARK').split(/[| ]/), two = parts.length > 1 && px.textW(o.text) > 30;
    R(g, 4, 6, 3, 16, r[2]); R(g, 31, 6, 3, 16, r[2]); R(g, 4, 6, 1, 16, r[3]); R(g, 33, 6, 1, 16, r[0]);
    px.rrect(g, 1, 1, 36, 15, r[1], 2); px.rrect(g, 2, 2, 34, 13, '#3f6b4a', 1); R(g, 3, 2, 32, 1, '#5a8a62');
    if (two) { px.textC(g, fit(parts[0], 32), 19, 3, '#f6e8b0'); px.textC(g, fit(parts.slice(1).join(' '), 32), 19, 9, '#f6e8b0'); } else px.textC(g, fit(String(o.text || 'PARK'), 32), 19, 6, '#f6e8b0');
    X(g, 3, 13, P.gold); X(g, 34, 13, P.gold); X(g, 3, 3, P.gold); X(g, 34, 3, P.gold);
  });
  function bandstand(g, o, lit) {
    const w = '#e8e4da', roof = '#3f6b5a', rr = rp(roof);
    if (!lit) {
      px.ellipse(g, 26, 52, 24, 9, '#8a867e'); px.ellipse(g, 26, 48, 24, 9, '#c9a86a'); px.ellipse(g, 26, 47.5, 22, 7.6, '#d8b47a'); for (let x = 8; x < 46; x += 5) L(g, x, 42, x - 2, 55, '#b8925e');
      for (let x = 4; x < 49; x += 4) X(g, x, 52 + Math.round(8.5 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 26) / 24, 2)))), '#6c6862');
      for (const [x, y] of [[4, 47], [14, 41], [38, 41], [47, 47]]) { R(g, x, y - 26, 2, 26, w); R(g, x + 1, y - 26, 1, 26, '#b8b4aa'); }
      for (const [x, y] of [[10, 54], [41, 54]]) { R(g, x, y - 28, 2, 28, w); R(g, x + 1, y - 28, 1, 28, '#b8b4aa'); }
      for (let x = 12; x < 41; x += 3) R(g, x, 46 + Math.round(8 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 26) / 24, 2)))) - 6, 1, 5, w);
      for (let i = 0; i < 22; i++) { const t = i / 21, hw = Math.round(2 + t * 24), y = 3 + i; R(g, 26 - hw, y, hw * 2, 1, rr[2]); R(g, 26 - hw, y, Math.round(hw * 0.7), 1, rr[3]); R(g, 26 + Math.round(hw * 0.5), y, hw - Math.round(hw * 0.5), 1, rr[1]); if (i % 4 === 3) R(g, 26 - hw, y, hw * 2, 1, rr[1]); }
      px.ellipse(g, 26, 25, 26, 3, rr[1]); R(g, 0, 24, 52, 1, rr[3]); for (let x = 2; x < 52; x += 4) { R(g, x, 27, 2, 1, w); X(g, x, 28, w); } R(g, 25, 0, 2, 3, P.gold);
      for (let x = 6; x < 48; x += 4) X(g, x, 30 + Math.round(Math.sin(x * 0.7) * 1), [P.red, P.amber, P.cyan][(x >> 2) % 3]);
    } else for (let x = 8; x < 46; x += 6) { R(g, x, 30, 2, 2, '#fff0b0'); }
  }
  D('bandstand', 52, 64, 26, 61, [-24, -18, 48, 16], { tall: true, label: 'bandstand', light: { x: 0, y: -10, r: 34, c: '#ffe2a8' } }, (g, o) => bandstand(g, o, false), (g, o) => bandstand(g, o, true));
  D('bbq_grill', 12, 19, 6, 17, [-4, -3, 8, 3], { variants: ['closed', 'cooking'], label: 'barbecue' }, (g, o) => {
    L(g, 3, 10, 1, 17, '#465063'); L(g, 8, 10, 10, 17, '#465063'); R(g, 5, 10, 1, 6, '#465063'); px.circle(g, 1, 17, 1, INK);
    px.ellipse(g, 6, 8, 5, 3.4, '#2c2a33'); if (o.v) { px.ellipse(g, 6, 6, 5, 1.8, '#16121f'); R(g, 3, 5, 3, 2, '#a8502e'); R(g, 7, 6, 2, 1, '#c9662e'); X(g, 5, 6, P.neonAmber); X(g, 6, 2, 'rgba(230,230,240,0.6)'); X(g, 7, 0, 'rgba(230,230,240,0.4)'); X(g, 5, 3, 'rgba(230,230,240,0.5)'); } else { px.ellipse(g, 6, 5, 5, 3.2, '#3b3a45'); X(g, 4, 3, '#8a8a90'); R(g, 5, 1, 2, 2, '#16121f'); }
  });
  D('telescope_viewer', 10, 21, 5, 19, [-2, -3, 5, 3], { label: 'coin telescope' }, (g) => {
    const c = '#8a96a8'; pole(g, 4, 9, 19, c, 2); R(g, 2, 17, 6, 2, '#465063'); R(g, 1, 3, 8, 6, '#b8c4d0'); R(g, 1, 3, 8, 1, '#fff'); R(g, 1, 8, 8, 1, c); R(g, 2, 1, 2, 2, '#3b3a45'); R(g, 6, 1, 2, 2, '#3b3a45'); R(g, 3, 5, 4, 2, '#22305a'); X(g, 8, 6, P.amber); R(g, 3, 12, 4, 3, '#22305a'); X(g, 4, 13, '#fff');
  });
  D('ice_cream_sign', 12, 28, 6, 26, [-3, -2, 6, 2], { label: 'ice cream sign' }, (g) => {
    R(g, 3, 23, 6, 3, '#465063'); pole(g, 5, 18, 24, '#8a96a8', 2);
    for (let y = 0; y < 9; y++) { const w = 4 - Math.floor(y / 2.2); R(g, 6 - w, 10 + y, w * 2, 1, (y % 3) === 0 ? '#b8823e' : '#d8a45a'); } for (let y = 10; y < 18; y += 2) X(g, 5 + (y % 4 ? 0 : 1), y, '#8a5a30');
    px.circle(g, 6, 7, 4.4, '#f0a0b4'); px.circle(g, 5, 6, 2.6, '#ffc8d8'); px.circle(g, 6, 3, 3.2, '#f4efe6'); px.circle(g, 5, 2, 1.6, '#fff'); X(g, 6, 0, P.red); X(g, 3, 8, '#d1708a'); X(g, 8, 5, P.cyan); X(g, 4, 4, P.amber);
  });

  /* ---------------------------------------------------------------- Aurelia Heights */
  D('fountain_grand', 68, 78, 34, 74, [-32, -38, 64, 36], { frames: 4, fps: 6, tall: true, label: 'grand fountain', solids: [[-22, -46, 44, 46]] }, (g, o) => {
    const f = o.frame, st = '#d8d2c4', s = rp(st);
    fountainBase(g, 34, 50, 32, 19, 6, st, f);
    R(g, 31, 30, 6, 22, s[2]); R(g, 31, 30, 2, 22, s[4]); R(g, 36, 30, 1, 22, s[1]); px.ellipse(g, 34, 51, 6, 2.4, s[1]);
    px.ellipse(g, 34, 34, 14, 4.4, s[1]); px.ellipse(g, 34, 32.5, 14, 4, s[4]); px.ellipse(g, 34, 33, 11.5, 2.8, P.waterL); px.ellipse(g, 33, 33, 6, 1.4, '#9ccde8');
    R(g, 32, 18, 4, 14, s[2]); R(g, 32, 18, 1, 14, s[4]); px.ellipse(g, 34, 20, 8, 2.6, s[1]); px.ellipse(g, 34, 19, 8, 2.4, s[4]); px.ellipse(g, 34, 19.3, 6, 1.4, P.waterL);
    R(g, 33, 9, 3, 9, s[3]); px.circle(g, 34, 8, 3, s[3]); px.circle(g, 33, 7, 1.4, '#fff'); R(g, 31, 11, 2, 3, s[2]); R(g, 36, 11, 2, 3, s[1]); R(g, 30, 9, 2, 2, P.gold); R(g, 36, 9, 2, 2, P.gold);
    for (let i = 0; i < 4; i++) X(g, 34 + (i + f) % 2 - 1, 1 + i * 1 + (f % 2), i % 2 ? '#cfeaff' : '#fff');
    for (const sx of [-1, 1]) { for (let i = 0; i < 6; i++) if ((i + f) % 2 === 0) X(g, 34 + sx * (8 + Math.round(i * 0.4)), 20 + i * 2, '#cfeaff'); for (let i = 0; i < 8; i++) { const x = 34 + sx * (14 + Math.round(i * 0.5)), y = 34 + i * 2; X(g, x, y, (i + f) % 2 ? '#eaf6ff' : 'rgba(207,234,255,0.5)'); X(g, x - sx * 5, y + 1, (i + f) % 2 ? 'rgba(207,234,255,0.5)' : '#eaf6ff'); } }
    for (let a = 0; a < 6; a++) { const x = 34 + Math.cos(a * 1.047 + 0.5) * 30, y = 53 + Math.sin(a * 1.047 + 0.5) * 17; if (Math.sin(a * 1.047 + 0.5) > -0.2) { R(g, x - 1, y - 3, 3, 4, s[4]); X(g, x, y - 4, P.gold); } }
  });
  function gardenLamp(g, o, lit) { if (!lit) { pole(g, 3, 6, 16, '#2c2a33', 2); R(g, 2, 15, 4, 1, '#16121f'); R(g, 1, 1, 6, 1, '#2c2a33'); R(g, 2, 0, 4, 1, P.goldD); R(g, 1, 6, 6, 1, '#2c2a33'); } R(g, 2, 2, 4, 4, lit ? '#fff6da' : '#d8cfae'); if (lit) R(g, 3, 3, 2, 2, '#fff'); }
  D('lamp_garden', 8, 18, 4, 16, [-1, -2, 3, 2], { label: 'garden lamp', light: { x: 0, y: 2, r: 22, c: '#fff0c8' }, halo: { x: 0, y: -12, r: 6, c: '#fff6da' } }, (g, o) => gardenLamp(g, o, false), (g, o) => gardenLamp(g, o, true));
  D('pool_lounger', 12, 25, 6, 23, [-5, -8, 10, 8], { variants: 3, label: 'pool lounger', sampleC: '#f4efe6' }, (g, o) => {
    const c = o.c || ['#f4efe6', P.teal, '#22305a'][o.v], w = '#c99a5e';
    R(g, 1, 7, 10, 15, w); R(g, 1, 7, 1, 15, '#e8c88a'); R(g, 2, 8, 8, 13, c); R(g, 2, 14, 8, 1, sh(c, -0.18)); R(g, 2, 8, 8, 1, sh(c, 0.3)); R(g, 1, 1, 10, 7, w); R(g, 2, 2, 8, 5, sh(c, 0.1)); R(g, 3, 3, 6, 2, '#fff'); R(g, 1, 22, 1, 2, '#8a5a34'); R(g, 10, 22, 1, 2, '#8a5a34'); if (o.v === 1) { R(g, 3, 16, 5, 3, '#f6d960'); }
  });
  D('pool_umbrella', 30, 34, 15, 32, [-2, -2, 4, 2], { variants: 2, label: 'pool umbrella', shadow: { x: 3, y: 0, rx: 12, ry: 3 } }, (g, o) => {
    px.ellipse(g, 15, 31, 4, 1.6, '#b8b4aa'); R(g, 12, 29, 6, 2, '#d8d2c4'); pole(g, 14, 12, 30, '#c99a5e', 2); parasol(g, 15, 2, o.v ? '#22305a' : '#f4efe6', o.v ? '#2b3a6a' : '#e3d9c6'); R(g, 13, 13, 4, 1, P.gold);
  });
  D('pool_ladder', 11, 12, 5, 10, null, { label: 'pool ladder', ol: false }, (g) => {
    const s = '#dfe6ee', d = '#8a96a8'; for (const x of [2, 8]) { R(g, x, 3, 1, 8, s); X(g, x, 2, s); X(g, x + (x < 5 ? 1 : -1), 1, s); R(g, x + (x < 5 ? 1 : -1), 0, 1, 1, d); X(g, x, 11, d); }
    for (let y = 5; y < 11; y += 2) R(g, 3, y, 5, 1, y > 7 ? 'rgba(223,230,238,0.5)' : d);
  });
  D('marble_urn', 12, 19, 6, 17, [-4, -3, 8, 3], { variants: ['empty', 'flowers'], seasonal: true, label: 'marble urn' }, (g, o) => {
    const s = rp('#d8d2c4'); R(g, 3, 14, 6, 3, s[2]); R(g, 3, 14, 6, 1, s[4]); R(g, 5, 11, 2, 3, s[2]); px.ellipse(g, 6, 8, 4.6, 3.4, s[2]); px.ellipse(g, 5, 7, 3, 2.2, s[4]); R(g, 1, 4, 10, 2, s[3]); R(g, 1, 4, 10, 1, s[4]); R(g, 9, 6, 2, 4, s[1]); X(g, 0, 6, s[2]); X(g, 11, 6, s[1]);
    if (o.v && o.season < 3) { blob(g, 6, 2, 4.4, 2.6, leaf('bush', o.season), o.seed, 3); if (o.season < 2) { X(g, 4, 1, P.pink); X(g, 7, 2, '#fff'); X(g, 9, 1, P.pink); X(g, 5, 3, P.violet); } } else if (o.v) snow(g, 2, 3, 8); else R(g, 2, 4, 8, 1, '#3a2a20');
  });
  D('pergola', 52, 46, 26, 44, [-24, -3, 48, 3], { seasonal: true, tall: true, label: 'pergola', solids: [[-24, -3, 3, 3], [21, -3, 3, 3]] }, (g, o) => {
    const w = '#f4efe6', d = '#b8b4aa', rng = HC.RNG(o.seed);
    for (const [x, y] of [[8, 32], [42, 32]]) { R(g, x, y - 18, 2, 18, d); }
    for (const [x, y] of [[2, 44], [47, 44]]) { R(g, x, y - 26, 3, 26, w); R(g, x + 2, y - 26, 1, 26, d); R(g, x - 1, y - 2, 5, 2, d); }
    R(g, 0, 16, 52, 2, w); R(g, 0, 18, 52, 1, d); R(g, 6, 4, 40, 2, w); for (let i = 0; i < 9; i++) { const x0 = 2 + i * 6, x1 = 8 + i * 4.6; L(g, x0, 16, x1, 4, w); L(g, x0 + 1, 16, x1 + 1, 4, d); }
    if (o.season === 3) { for (let i = 0; i < 9; i++) X(g, 5 + i * 5, 10, SNOW); R(g, 0, 15, 52, 1, SNOW); return; }
    const lf = ['#86c060', '#3f8a48', '#b5722e'][o.season], fl = o.season === 0 ? '#c58cff' : o.season === 1 ? '#a073e0' : null;
    for (let i = 0; i < 110; i++) { const x = rng.i(52), y = 3 + rng.i(16); if (y > 3 + (Math.abs(x - 26) / 26) * 4) X(g, x, y, rng.chance(0.5) ? lf : sh(lf, rng.chance(0.5) ? -0.25 : 0.2)); }
    for (let i = 0; i < 14; i++) { const x = 2 + rng.i(48), hh = 2 + rng.i(6); for (let y = 0; y < hh; y++) X(g, x + (y % 2), 18 + y, fl && y > 0 ? (y % 2 ? fl : sh(fl, 0.3)) : lf); }
  });
  D('tennis_net', 48, 14, 24, 13, [-24, -2, 48, 2], { tile: 48, ol: false, label: 'tennis net' }, (g) => {
    for (let y = 3; y < 12; y++) for (let x = 2; x < 46; x++) if ((x + y) % 2 === 0) X(g, x, y, 'rgba(40,40,52,0.7)'); R(g, 1, 2, 46, 2, '#f4efe6'); R(g, 1, 3, 46, 1, '#c9c2b4'); R(g, 23, 2, 2, 10, '#f4efe6');
    for (const x of [0, 46]) { R(g, x, 0, 2, 13, '#2f6b47'); X(g, x, 0, '#6fb84f'); R(g, x, 13, 2, 1, INK); }
  });
  D('golf_flag', 12, 28, 3, 26, null, { frames: 2, fps: 3, label: 'golf flag', ol: false }, (g, o) => {
    px.ellipse(g, 3, 26, 3, 1.4, '#16121f'); R(g, 3, 2, 1, 24, '#f4efe6'); X(g, 3, 1, P.gold);
    for (let x = 0; x < 7; x++) { const dy = o.frame ? Math.round(Math.sin(x * 0.9) * 1) : Math.round(Math.cos(x * 0.9) * 1) - 1; R(g, 4 + x, 3 + dy + Math.floor(x / 3), 1, 5 - Math.floor(x / 2), x % 3 === 2 ? '#b0283a' : P.red); }
  });
  D('golf_cart', 24, 23, 12, 21, [-10, -5, 20, 5], { variants: 2, label: 'golf cart', shadow: { x: 2, y: 0, rx: 12, ry: 2 } }, (g, o) => {
    const c = o.v ? '#2f6b47' : '#f4efe6', r = rp(c);
    R(g, 2, 1, 18, 3, r[3]); R(g, 2, 1, 18, 1, '#fff'); R(g, 2, 3, 18, 1, r[1]); R(g, 3, 4, 1, 9, '#465063'); R(g, 18, 4, 1, 9, '#465063'); L(g, 15, 4, 18, 11, 'rgba(156,196,220,0.6)');
    R(g, 6, 8, 8, 5, '#c9a86a'); R(g, 6, 8, 8, 2, '#e8c88a'); R(g, 5, 6, 2, 6, '#b8925e');
    px.rrect(g, 1, 12, 22, 6, r[2], 1); R(g, 2, 12, 20, 1, r[4]); R(g, 1, 17, 22, 1, r[0]); R(g, 21, 13, 2, 2, '#fff0b0'); R(g, 1, 13, 1, 2, P.red);
    px.circle(g, 6, 19, 2.2, INK); px.circle(g, 6, 19, 0.8, '#b8c4d0'); px.circle(g, 18, 19, 2.2, INK); px.circle(g, 18, 19, 0.8, '#b8c4d0');
    R(g, 0, 5, 3, 8, '#22305a'); X(g, 1, 3, '#b8c4d0'); X(g, 0, 4, '#b8c4d0'); X(g, 2, 4, '#8a96a8'); R(g, 0, 7, 3, 1, P.gold);
  });
  D('mailbox_estate', 12, 22, 6, 20, [-4, -3, 8, 3], { variants: ['stone', 'brick'], label: 'estate mailbox' }, (g, o) => {
    const c = o.v ? P.brick : '#c9c2b4'; box3(g, 2, 4, 8, 2, 14, c); R(g, 1, 2, 10, 2, '#e3d9c6'); R(g, 1, 2, 10, 1, '#fff'); R(g, 1, 18, 10, 2, sh(c, -0.25));
    if (o.v) for (let y = 7; y < 18; y += 3) { R(g, 2, y, 8, 1, sh(c, -0.4)); X(g, 5 + (y % 2) * 2, y + 1, sh(c, -0.4)); }
    R(g, 3, 8, 6, 4, '#1f1d27'); R(g, 3, 8, 6, 1, '#4a4856'); R(g, 4, 10, 4, 1, P.gold); R(g, 4, 14, 4, 3, P.goldD); X(g, 5, 15, '#fff6c8'); X(g, 6, 15, '#fff6c8'); R(g, 10, 9, 1, 3, P.red);
  });
  function camPole(g, o, lit) {
    if (!lit) { pole(g, 6, 6, 34, '#465063', 2); R(g, 5, 32, 4, 2, '#3b3a45'); R(g, 3, 5, 5, 1, '#465063'); R(g, 0, 2, 8, 4, '#e8e4da'); R(g, 0, 2, 8, 1, '#fff'); R(g, 0, 5, 8, 1, '#b8b4aa'); R(g, 0, 3, 2, 2, '#16121f'); X(g, 0, 3, '#5d86a8'); R(g, 5, 18, 4, 5, '#f4efe6'); R(g, 6, 19, 2, 1, P.red); }
    X(g, 6, 3, o.frame ? (lit ? '#ff4444' : P.neonRed) : lit ? 'rgba(0,0,0,0)' : '#5c1d1d');
  }
  D('security_camera_pole', 12, 36, 7, 34, [-1, -2, 3, 2], { frames: 2, fps: 1, tall: true, label: 'security camera', halo: { x: -1, y: -31, r: 5, c: '#ff4444' } }, (g, o) => camPole(g, o, false), (g, o) => camPole(g, o, true));

  /* ---------------------------------------------------------------- animals & ambience (all face right; flip for left) */
  D('pigeon', 9, 8, 4, 7, null, { variants: ['grey', 'white', 'dark'], frames: 4, fps: 4, anims: { idle: [0], peck: [0, 1], fly: [2, 3] }, label: 'pigeon' }, (g, o) => {
    const c = ['#8a8f9c', '#e8e4da', '#5a5866'][o.v], d = sh(c, -0.3), f = o.frame;
    if (f < 2) { R(g, 1, 3, 5, 3, c); R(g, 0, 4, 2, 1, d); R(g, 2, 4, 3, 1, d); R(g, 5, 2 + f * 2, 2, 2, d); X(g, 5, 3 + f, P.neonViolet); X(g, 7, 3 + f * 2, P.amber); X(g, 6, 2 + f * 2, f ? d : '#fff'); X(g, 3, 6, P.orange); X(g, 4, 6, P.orange); }
    else { R(g, 2, 3, 4, 2, c); R(g, 6, 3, 2, 1, d); X(g, 8, 3, P.amber); X(g, 1, 4, d); if (f === 2) { R(g, 2, 1, 3, 2, d); R(g, 3, 0, 3, 1, c); } else { R(g, 2, 5, 3, 2, d); R(g, 3, 7, 2, 1, c); } }
  });
  D('seagull', 12, 10, 6, 9, null, { frames: 4, fps: 4, anims: { idle: [0, 1], fly: [2, 3] }, label: 'seagull' }, (g, o) => {
    const f = o.frame, w = '#f4efe6', gr = '#9aa2b0';
    if (f < 2) { R(g, 2, 4, 6, 3, w); R(g, 1, 5, 5, 2, gr); X(g, 0, 5, '#3b3a45'); R(g, 7, 2 - 0, 2, 3, w); X(g, 8 + f * 0, 3, INK); R(g, 9, 3 + f, 2, 1, P.amber); X(g, 5, 7, P.orange); X(g, 5, 8, P.orange); X(g, 6, 8, P.orange); }
    else { R(g, 4, 4, 4, 2, w); R(g, 8, 4, 2, 1, w); X(g, 10, 4, P.amber); X(g, 3, 5, gr); if (f === 2) { L(g, 5, 4, 2, 0, gr); L(g, 6, 4, 9, 0, gr); L(g, 6, 3, 8, 1, w); X(g, 2, 0, INK); X(g, 9, 0, INK); } else { L(g, 5, 5, 1, 7, gr); L(g, 6, 5, 10, 8, gr); X(g, 1, 7, INK); X(g, 10, 8, INK); } }
  });
  D('cat', 13, 11, 6, 10, null, { variants: ['black', 'ginger', 'tabby'], frames: 3, fps: 5, anims: { sit: [0], walk: [1, 2] }, label: 'cat' }, (g, o) => {
    const c = ['#2c2a33', '#d98a3a', '#8a8a90'][o.v], d = sh(c, -0.3), l = sh(c, 0.3), f = o.frame, eye = o.v === 0 ? P.neonLime : '#2f6b47';
    if (f === 0) { R(g, 4, 5, 5, 5, c); R(g, 4, 9, 6, 1, d); R(g, 6, 2, 4, 4, c); X(g, 6, 1, c); X(g, 9, 1, c); X(g, 7, 3, eye); X(g, 9, 3, eye); X(g, 8, 4, P.rose); L(g, 4, 9, 1, 8, c); X(g, 1, 7, c); R(g, 7, 6, 2, 3, o.v === 2 ? '#f4efe6' : l); if (o.v === 2) { X(g, 5, 6, d); X(g, 5, 8, d); } }
    else { R(g, 2, 5, 7, 3, c); R(g, 8, 3, 4, 4, c); X(g, 8, 2, c); X(g, 11, 2, c); X(g, 10, 4, eye); X(g, 12, 5, P.rose); L(g, 2, 5, 0, 2 + (f - 1), c); const a = f === 1 ? 0 : 1; R(g, 3 - a, 8, 1, 2, d); R(g, 5 + a, 8, 1, 2, c); R(g, 7 - a, 8, 1, 2, d); R(g, 9 + a, 7, 1, 3, c); if (o.v === 2) { X(g, 4, 5, d); X(g, 6, 5, d); } if (o.v === 1) R(g, 4, 7, 4, 1, l); }
  });
  D('dog', 16, 13, 8, 12, null, { variants: ['brown', 'white', 'black'], frames: 3, fps: 6, anims: { idle: [0], walk: [1, 2] }, label: 'dog' }, (g, o) => {
    const c = ['#a86a32', '#e8e4da', '#2c2a33'][o.v], d = sh(c, -0.3), l = sh(c, 0.25), f = o.frame, a = f === 1 ? 1 : f === 2 ? -1 : 0;
    R(g, 2, 5, 9, 4, c); R(g, 2, 5, 9, 1, l); R(g, 2, 8, 9, 1, d); R(g, 10, 2, 4, 4, c); R(g, 13, 4, 3, 2, o.v === 1 ? c : l); X(g, 15, 4, INK); X(g, 12, 3, INK); R(g, 10, 1, 2, 3, d); L(g, 2, 5, 0, 2 + (f ? f - 1 : 0), c);
    R(g, 3 + a, 9, 2, 3, d); R(g, 9 - a, 9, 2, 3, c); if (f) { R(g, 5 - a, 9, 1, 2, c); R(g, 8 + a, 9, 1, 2, d); } R(g, 9, 5, 2, 1, o.v === 2 ? P.red : P.blue); if (o.v === 1) R(g, 4, 5, 3, 2, '#3b3a45'); X(g, 14, 6, P.rose);
  });
  D('rat', 10, 6, 5, 5, null, { frames: 2, fps: 8, anims: { run: [0, 1] }, label: 'rat' }, (g, o) => {
    const c = '#6c6862'; R(g, 3, 2, 5, 3, c); R(g, 3, 2, 5, 1, '#8a867e'); R(g, 7, 3, 2, 2, c); X(g, 9, 4, P.rose); X(g, 8, 3, INK); X(g, 7, 1, P.rose); L(g, 3, 4, 0, o.frame ? 3 : 5, P.rose); X(g, 4 + o.frame, 5, '#4a4640'); X(g, 6 - o.frame, 5, '#4a4640');
  });
  D('butterfly', 5, 5, 2, 4, null, { variants: ['yellow', 'blue', 'white'], frames: 2, fps: 8, ol: false, label: 'butterfly' }, (g, o) => {
    const c = [P.yellow, P.sky, '#f4efe6'][o.v]; X(g, 2, 2, INK); X(g, 2, 3, INK);
    if (o.frame) { R(g, 0, 1, 2, 2, c); R(g, 3, 1, 2, 2, c); X(g, 0, 3, sh(c, -0.25)); X(g, 4, 3, sh(c, -0.25)); } else { R(g, 1, 0, 1, 3, c); R(g, 3, 0, 1, 3, c); }
  });
  D('falling_leaf', 5, 5, 2, 4, null, { variants: ['orange', 'red', 'yellow', 'petal', 'green'], frames: 4, fps: 6, ol: false, label: 'falling leaf' }, (g, o) => {
    const c = o.c || ['#d98a3a', '#d1523a', '#f0c23a', '#f3a6c8', '#6fb84f'][o.v], d = sh(c, -0.3);
    [[[1, 1], [2, 1], [2, 2], [3, 2]], [[2, 0], [2, 1], [2, 2], [2, 3]], [[3, 1], [2, 1], [2, 2], [1, 2]], [[1, 2], [2, 2], [3, 2], [2, 1]]][o.frame].forEach(([x, y], i) => X(g, x, y, i === 3 ? d : c));
  });
  D('paper_litter', 9, 7, 4, 6, null, { variants: ['news', 'wrapper', 'cup'], frames: 2, fps: 4, ol: false, label: 'litter' }, (g, o) => {
    const f = o.frame;
    if (o.v === 0) { if (f) { R(g, 1, 2, 6, 3, '#e3d9c6'); R(g, 2, 3, 4, 1, '#8a8a90'); X(g, 7, 1, '#e3d9c6'); X(g, 0, 5, '#cfc4ad'); } else { R(g, 2, 3, 5, 3, '#e3d9c6'); R(g, 3, 4, 3, 1, '#8a8a90'); L(g, 2, 3, 4, 1, '#cfc4ad'); } }
    else if (o.v === 1) { R(g, 2 + f, 3 - f, 4, 2, P.red); X(g, 3 + f, 3 - f, P.amber); X(g, 1 + f, 4 - f, '#f4efe6'); X(g, 6 + f, 3 - f, '#f4efe6'); }
    else { if (f) { R(g, 2, 3, 4, 2, '#f4efe6'); R(g, 2, 3, 1, 2, P.red); X(g, 6, 3, '#cfc4ad'); } else { R(g, 3, 2, 2, 4, '#f4efe6'); R(g, 3, 3, 2, 1, P.red); R(g, 2, 2, 4, 1, '#cfc4ad'); } }
  });
