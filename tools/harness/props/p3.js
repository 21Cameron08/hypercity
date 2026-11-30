
  /* ---------------------------------------------------------------- alleys & grit */
  D('dumpster', 32, 25, 16, 23, [-15, -9, 30, 9], { variants: ['green', 'blue', 'open', 'graffiti'], label: 'dumpster', shadow: { x: 3, y: 0, rx: 16, ry: 3 } }, (g, o) => {
    const c = o.vn === 'blue' ? '#2f5a8a' : o.vn === 'graffiti' ? '#5a5f52' : '#2f6b47', r = rp(c);
    R(g, 3, 21, 3, 2, INK); R(g, 26, 21, 3, 2, INK);
    R(g, 1, 9, 30, 12, r[2]); for (let x = 5; x < 30; x += 6) { R(g, x, 10, 1, 10, r[1]); R(g, x + 1, 10, 1, 10, r[3]); }
    R(g, 1, 9, 30, 1, r[0]); R(g, 1, 20, 30, 1, r[0]); R(g, 30, 9, 1, 12, r[1]); R(g, 0, 12, 2, 4, r[1]); R(g, 30, 12, 2, 4, r[0]); R(g, 1, 9, 1, 12, r[3]);
    if (o.vn === 'open') { R(g, 1, 1, 30, 4, r[1]); R(g, 1, 1, 30, 1, r[3]); R(g, 2, 5, 28, 4, '#16121f'); px.circle(g, 8, 6, 3.4, '#2e2c36'); px.circle(g, 16, 5, 3.6, '#3b3a45'); px.circle(g, 24, 6, 3, '#2e2c36'); X(g, 7, 4, '#6c6585'); X(g, 15, 3, '#8a8a90'); R(g, 20, 3, 4, 3, '#cfc4ad'); X(g, 12, 7, P.amber); }
    else { R(g, 1, 3, 30, 6, r[3]); R(g, 1, 3, 30, 1, r[4]); R(g, 15, 3, 2, 6, r[1]); R(g, 1, 8, 30, 1, r[1]); R(g, 6, 5, 4, 1, r[1]); R(g, 22, 5, 4, 1, r[1]); R(g, 28, 4, 3, 2, r[2]); }
    R(g, 11, 13, 10, 5, '#e3d9c6'); R(g, 12, 14, 8, 1, '#3b3a45'); R(g, 12, 16, 5, 1, P.red);
    if (o.vn === 'graffiti') { L(g, 2, 18, 6, 11, P.neonLime); L(g, 6, 11, 9, 18, P.neonLime); L(g, 9, 18, 12, 12, P.neonLime); L(g, 22, 12, 28, 12, P.neonPink); L(g, 22, 12, 22, 18, P.neonPink); L(g, 22, 18, 28, 18, P.neonPink); L(g, 25, 15, 28, 15, P.neonPink); X(g, 14, 19, '#fff'); X(g, 20, 11, '#fff'); }
    if (o.v === 0) { X(g, 4, 19, '#8a5a30'); X(g, 5, 19, '#8a5a30'); X(g, 27, 18, '#8a5a30'); }
  });
  D('trash_bags', 18, 14, 9, 12, [-7, -4, 14, 4], { variants: 3, label: 'trash bags' }, (g, o) => {
    const bag = (cx, cy, rr, c) => { const r = rp(c); px.ellipse(g, cx, cy, rr, rr * 0.82, r[2]); px.ellipse(g, cx - 0.6, cy - 0.6, rr * 0.6, rr * 0.5, r[3]); X(g, cx - rr * 0.4, cy - rr * 0.4, r[4]); R(g, cx - 1, cy - rr - 0.6, 2, 2, r[1]); X(g, cx, cy - rr - 1.6, r[3]); X(g, cx + rr * 0.5, cy + rr * 0.3, r[0]); };
    const blk = '#2e2c36';
    if (o.v === 0) { bag(5, 8, 4, blk); bag(12, 8, 4.5, '#3b3a45'); bag(9, 5, 3.6, blk); }
    else if (o.v === 1) { bag(5, 9, 3.6, blk); bag(11, 8, 4.4, '#e3d9c6'); R(g, 14, 10, 3, 2, '#c99a5e'); X(g, 2, 12, P.red); }
    else { bag(6, 8, 4.6, '#3b3a45'); bag(13, 9, 3.4, '#2f6b47'); R(g, 1, 11, 4, 2, '#cfc4ad'); X(g, 16, 12, '#8a8a90'); }
  });
  D('pallet_stack', 20, 24, 10, 22, [-9, -6, 18, 6], { variants: ['low', 'high', 'wrapped'], label: 'pallets', shadow: { x: 2, y: 0, rx: 10, ry: 2 } }, (g, o) => {
    const c = '#b08a58', r = rp(c), n = o.vn === 'low' ? 2 : 5, top = 21 - n * 3 - 4;
    R(g, 1, top, 18, 4, r[3]); for (let x = 1; x < 19; x += 4) R(g, x, top, 3, 4, r[4]); R(g, 1, top, 18, 1, '#f0d8a0');
    for (let i = 0; i < n; i++) { const y = top + 4 + i * 3; R(g, 1, y, 18, 1, r[2]); R(g, 1, y + 1, 18, 2, '#3a2a20'); for (const x of [1, 8, 16]) R(g, x, y + 1, 3, 2, r[1]); }
    if (o.vn === 'wrapped') { R(g, 2, 1, 16, top - 1, '#c9b48a'); R(g, 2, 1, 16, 2, '#e3d0a8'); R(g, 10, 1, 1, top - 1, '#a8905e'); R(g, 2, Math.floor(top / 2), 16, 1, '#a8905e'); R(g, 2, 1, 16, top - 1, 'rgba(220,240,255,0.28)'); L(g, 3, 3, 6, top - 2, 'rgba(255,255,255,0.6)'); R(g, 12, 4, 4, 3, '#f4efe6'); X(g, 13, 5, P.red); }
  });
  D('cardboard_pile', 22, 17, 11, 15, [-9, -4, 18, 4], { variants: 2, label: 'cardboard' }, (g, o) => {
    const c = '#b8925e', r = rp(c);
    R(g, 1, 11, 18, 2, r[2]); R(g, 1, 11, 18, 1, r[3]); R(g, 3, 13, 17, 2, r[1]); R(g, 3, 13, 17, 1, r[2]); R(g, 2, 9, 14, 2, r[3]); R(g, 2, 9, 14, 1, r[4]);
    box3(g, 10 - o.v * 6, 1, 10, 3, 6, c); R(g, 11 - o.v * 6, 2, 8, 2, '#4a3226'); R(g, 14 - o.v * 6, 5, 2, 5, '#e3d9c6'); L(g, 9 - o.v * 6, 3, 7 - o.v * 6 + (o.v ? 6 : 0), 0, r[3]);
    X(g, 5, 12, '#4a3226'); R(g, 15, 10, 3, 1, P.red);
  });
  D('shopping_cart', 17, 17, 8, 15, [-6, -3, 12, 3], { variants: ['upright', 'tipped'], label: 'shopping cart' }, (g, o) => {
    const s = '#b8c4d0', d = '#6d7a8c';
    if (o.vn === 'upright') {
      for (let y = 4; y < 10; y++) for (let x = 3; x < 14; x++) if ((x + y) % 2 === 0) X(g, x, y, y < 6 ? s : d);
      R(g, 3, 3, 11, 1, s); R(g, 3, 10, 10, 1, d); R(g, 2, 3, 1, 8, s); R(g, 14, 3, 1, 5, d); L(g, 14, 3, 16, 1, d); R(g, 15, 1, 2, 1, P.red); L(g, 4, 11, 6, 13, d); L(g, 12, 11, 12, 13, d); R(g, 5, 13, 8, 1, d); px.circle(g, 5, 15, 1, INK); px.circle(g, 12, 15, 1, INK);
    } else {
      for (let y = 7; y < 14; y++) for (let x = 2; x < 11; x++) if ((x + y) % 2 === 0) X(g, x, y, d);
      R(g, 2, 6, 10, 1, s); R(g, 2, 14, 10, 1, d); R(g, 11, 6, 1, 9, s); L(g, 11, 7, 15, 9, d); L(g, 11, 13, 15, 12, d); px.circle(g, 15, 9, 1, INK); px.circle(g, 15, 13, 1, INK); R(g, 0, 6, 2, 2, P.red);
    }
  });
  D('tire_pile', 20, 18, 10, 16, [-8, -5, 16, 5], { variants: 2, label: 'tires', shadow: { x: 2, y: 0, rx: 9, ry: 2 } }, (g, o) => {
    const tire = (cx, cy) => { px.ellipse(g, cx, cy + 2, 5, 2.4, '#16121f'); px.ellipse(g, cx, cy, 5, 2.4, '#3b3a45'); px.ellipse(g, cx, cy, 2.4, 1, '#16121f'); X(g, cx - 3, cy - 1, '#6c6585'); X(g, cx - 2, cy - 2, '#6c6585'); R(g, cx - 5, cy + 1, 1, 2, '#2e2c36'); };
    tire(6, 12); tire(14, 12); tire(6, 8); if (o.v) { tire(14, 8); tire(10, 4); } else { tire(6, 4); px.ellipse(g, 15, 9, 3, 3.6, '#2e2c36'); px.ellipse(g, 15, 9, 1.2, 1.8, '#16121f'); X(g, 13, 7, '#6c6585'); }
  });
  D('oil_stain', 16, 10, 8, 5, null, { variants: 3, flat: true, ol: false, label: 'oil stain' }, (g, o) => {
    const rng = HC.RNG(o.seed + 3);
    for (let i = 0; i < 4; i++) px.ellipse(g, 8 + rng.r(-3, 3), 5 + rng.r(-1, 1), rng.fr(2, 4.4), rng.fr(1, 2.4), 'rgba(18,14,26,0.34)');
    px.ellipse(g, 8, 5, 2.6, 1.3, 'rgba(18,14,26,0.4)'); X(g, 7, 4, 'rgba(176,92,255,0.5)'); X(g, 8, 4, 'rgba(63,240,255,0.45)'); X(g, 9, 5, 'rgba(255,181,46,0.4)');
  });
  D('puddle', 22, 10, 11, 5, null, { variants: 3, flat: true, ol: false, label: 'puddle', reflective: true }, (g, o) => {
    const rng = HC.RNG(o.seed + 9);
    for (let i = 0; i < 4; i++) px.ellipse(g, 11 + rng.r(-4, 4), 5 + rng.r(-1, 1), rng.fr(3, 6), rng.fr(1.4, 3), 'rgba(58,82,120,0.5)');
    px.ellipse(g, 11, 5, 5, 2, 'rgba(84,118,160,0.5)'); R(g, 7 + o.v, 3, 4, 1, 'rgba(220,236,255,0.6)'); X(g, 13, 6, 'rgba(220,236,255,0.5)');
  });
  const TAGS = [
    (g) => { const c = P.neonPink; L(g, 1, 9, 4, 2, c); L(g, 4, 2, 7, 9, c); L(g, 7, 9, 10, 3, c); L(g, 10, 3, 14, 9, c); L(g, 14, 9, 22, 6, c); L(g, 14, 10, 23, 7, '#fff'); X(g, 19, 2, c); X(g, 21, 3, c); },
    (g) => { const c = P.neonCyan, d = '#2b4a86'; for (const [x, t] of [[1, 'V'], [8, 'R'], [15, 'T']]) { T(g, t, x + 1, 2, d, { scale: 2 }); T(g, t, x, 1, c, { scale: 2 }); } R(g, 1, 11, 21, 1, '#fff'); },
    (g) => { const c = P.amber; R(g, 6, 6, 12, 5, c); for (const x of [6, 10, 14]) { L(g, x, 6, x + 2, 1, c); L(g, x + 2, 1, x + 4, 6, c); } R(g, 6, 10, 12, 1, P.orange); X(g, 8, 8, P.red); X(g, 12, 8, P.cyan); X(g, 16, 8, P.red); },
    (g) => { const c = P.neonRed; px.circle(g, 8, 5, 3, c); px.circle(g, 13, 5, 3, c); for (let y = 0; y < 5; y++) R(g, 6 + y, 7 + y, 10 - y * 2, 1, c); L(g, 1, 10, 22, 1, '#fff'); X(g, 22, 3, '#fff'); X(g, 20, 1, '#fff'); X(g, 7, 4, '#ffb0b0'); },
    (g) => { T(g, 'GLO', 3, 2, '#3a1a4a', { scale: 2, sp: 1 }); T(g, 'GLO', 2, 1, P.neonViolet, { scale: 2, sp: 1 }); X(g, 21, 1, P.neonPink); X(g, 22, 3, P.neonPink); X(g, 20, 4, P.neonPink); },
    (g) => { const c = '#f4efe6'; px.circle(g, 12, 5, 4.4, c); R(g, 9, 8, 6, 3, c); R(g, 10, 4, 2, 2, INK); R(g, 13, 4, 2, 2, INK); X(g, 12, 7, INK); for (const x of [10, 12, 14]) X(g, x, 10, INK); L(g, 2, 2, 6, 6, P.neonLime); L(g, 21, 2, 17, 6, P.neonLime); },
    (g) => { const c = P.neonLime; L(g, 2, 6, 16, 6, c); L(g, 2, 7, 16, 7, c); L(g, 16, 2, 22, 6, c); L(g, 22, 7, 16, 11, c); L(g, 16, 2, 16, 11, c); px.circle(g, 6, 3, 1, '#fff'); px.circle(g, 10, 3, 1, '#fff'); },
    (g) => { const c = P.neonAmber; for (const [x, y] of [[12, 1], [10, 4], [14, 4], [5, 5], [18, 5], [8, 7], [15, 7], [12, 6], [7, 10], [16, 10], [12, 8]]) R(g, x, y, 2, 2, c); R(g, 9, 4, 6, 4, c); T(g, 'RISE', 5, 3, 'rgba(0,0,0,0)'); R(g, 2, 11, 20, 1, P.neonPink); }
  ];
  D('graffiti', 24, 12, 12, 12, null, { variants: 8, flat: true, ol: false, decal: true, label: 'graffiti' }, (g, o) => { g.globalAlpha = 0.88; TAGS[o.v](g); g.globalAlpha = 1; });
  D('crate_pile', 22, 25, 11, 23, [-10, -6, 20, 6], { variants: ['wood', 'plastic'], label: 'crates', shadow: { x: 2, y: 0, rx: 11, ry: 2 } }, (g, o) => {
    const crate = (x, y, c) => { box3(g, x, y, 10, 3, 8, c); if (o.vn === 'wood') { R(g, x, y + 5, 10, 1, sh(c, -0.25)); R(g, x, y + 8, 10, 1, sh(c, -0.25)); L(g, x + 1, y + 4, x + 8, y + 10, sh(c, -0.2)); R(g, x, y + 3, 1, 8, sh(c, 0.2)); } else { for (let i = 1; i < 9; i += 2) R(g, x + i, y + 5, 1, 4, sh(c, -0.4)); R(g, x + 3, y + 4, 4, 1, sh(c, -0.4)); R(g, x + 1, y + 1, 8, 1, sh(c, -0.5)); } };
    const cs = o.vn === 'wood' ? ['#b08a58', '#a67444', '#c99a5e'] : [P.red, P.blue, P.amber];
    crate(1, 12, cs[0]); crate(11, 12, cs[1]); crate(5, 2, cs[2]);
    if (o.vn === 'wood') { T(g, 'VB', 2, 17, '#4a3226', { sp: 0 }); X(g, 16, 18, P.red); } else { R(g, 6, 1, 3, 2, '#f4efe6'); R(g, 10, 1, 3, 2, '#c9d0d8'); }
  });
  function barrel(g, o, lit) {
    const f = o.frame;
    if (!lit) { const r = rp('#6a4a3a'); R(g, 3, 12, 8, 12, r[2]); R(g, 3, 12, 2, 12, r[3]); R(g, 9, 12, 2, 12, r[0]); R(g, 3, 15, 8, 1, r[0]); R(g, 3, 20, 8, 1, r[0]); px.ellipse(g, 7, 12, 4, 1.6, '#16121f'); X(g, 5, 17, '#a8502e'); X(g, 8, 22, '#a8502e'); X(g, 6, 14, '#16121f'); X(g, 9, 18, '#16121f'); }
    const fl = [[7, 4, 5, 9], [6, 5, 8, 8], [8, 3, 6, 9]][f];
    for (let i = 0; i < 3; i++) { const x = fl[i === 0 ? 0 : i === 1 ? 2 : 0] + (i - 1) * 2, top = fl[1] + i * 2 + (i === 1 ? -2 : 1); for (let y = top; y < 12; y++) { const w = Math.min(2, Math.floor((y - top) / 2) + 1); R(g, x - w + 1, y, w * 2 - 1, 1, y - top < 2 ? '#ff7a2e' : y - top < 5 ? '#ffb52e' : '#fff0a0'); } }
    X(g, 4 + f * 2, 1 + f, '#ffb52e'); X(g, 10 - f, 3, '#ff7a2e');
  }
  D('barrel_fire', 14, 26, 7, 24, [-4, -4, 8, 4], { frames: 3, fps: 7, label: 'barrel fire', light: { x: 0, y: -2, r: 34, c: '#ff9a4a' }, halo: { x: 0, y: -16, r: 10, c: '#ffb52e' } }, (g, o) => barrel(g, o, false), (g, o) => barrel(g, o, true));
  D('ac_ground_unit', 18, 17, 9, 15, [-8, -5, 16, 5], { label: 'AC condenser' }, (g) => {
    const c = '#a8a49c'; box3(g, 1, 1, 16, 4, 10, c); px.circle(g, 8, 10, 4, '#3b3a45'); px.circle(g, 8, 10, 3, '#5a5866'); L(g, 5, 10, 11, 10, '#2e2c36'); L(g, 8, 7, 8, 13, '#2e2c36'); X(g, 8, 10, '#c9d0d8'); for (let y = 7; y < 14; y += 2) R(g, 13, y, 3, 1, '#7f7c76'); px.ellipse(g, 9, 3, 5, 1.4, '#7f7c76'); R(g, 2, 15, 2, 1, INK); R(g, 14, 15, 2, 1, INK); X(g, 15, 6, P.red);
  });
  D('gas_meter', 11, 15, 5, 14, null, { label: 'gas meter' }, (g) => {
    const p = '#8a8a90'; R(g, 1, 3, 1, 11, p); R(g, 9, 5, 1, 9, p); R(g, 1, 3, 4, 1, p); R(g, 7, 5, 3, 1, p); px.rrect(g, 2, 5, 7, 7, '#6d7a8c', 1); R(g, 3, 6, 5, 3, '#e3d9c6'); X(g, 4, 7, INK); X(g, 6, 7, INK); X(g, 5, 10, P.red); R(g, 4, 1, 3, 2, P.amber); X(g, 5, 0, P.amber);
  });
  function doorLight(g, o, lit) { if (!lit) { R(g, 3, 0, 3, 2, '#3b3a45'); R(g, 2, 2, 5, 1, '#5a5866'); R(g, 2, 3, 1, 4, '#3b3a45'); R(g, 6, 3, 1, 4, '#3b3a45'); R(g, 2, 7, 5, 1, '#3b3a45'); } R(g, 3, 3, 3, 4, lit ? '#fff0b0' : '#d8c890'); if (lit) X(g, 4, 4, '#fff'); }
  D('back_door_light', 9, 8, 4, 7, null, { label: 'door light', light: { x: 0, y: 12, r: 26, c: '#ffd9a0' }, halo: { x: 0, y: -3, r: 7, c: '#ffe2a8' } }, (g, o) => doorLight(g, o, false), (g, o) => doorLight(g, o, true));
  D('chainlink_fence', 16, 24, 8, 23, [-8, -2, 16, 2], { variants: ['plain', 'torn', 'barbed'], tile: 16, ol: false, label: 'chain-link fence' }, (g, o) => {
    for (let y = 3; y < 22; y++) for (let x = 0; x < 16; x++) if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) { if (o.vn === 'torn' && x > 7 && y > 12 && x - 7 > (22 - y) * 0.5) continue; X(g, x, y, y % 2 ? 'rgba(150,160,172,0.85)' : 'rgba(104,114,128,0.85)'); }
    R(g, 0, 2, 16, 1, '#b8c4d0'); R(g, 0, 22, 16, 1, '#465063'); R(g, 0, 1, 2, 22, '#8a96a8'); R(g, 0, 1, 1, 22, '#dfe6ee'); R(g, 0, 23, 2, 1, INK);
    if (o.vn === 'barbed') for (let x = 0; x < 16; x += 4) { X(g, x, 0, '#8a96a8'); X(g, x + 1, 1, '#8a96a8'); X(g, x + 2, 0, '#6d7a8c'); X(g, x + 3, 1, '#6d7a8c'); }
  });
  D('wood_fence', 16, 23, 8, 22, [-8, -2, 16, 2], { variants: ['plain', 'worn', 'painted'], tile: 16, label: 'wood fence' }, (g, o) => {
    const c = o.vn === 'painted' ? '#e3d9c6' : o.vn === 'worn' ? '#8a7a66' : '#a67444', r = rp(c);
    for (let i = 0; i < 4; i++) { const x = i * 4, top = 2 + ((i * 7 + o.v * 3) % 3) - (o.vn === 'worn' && i === 2 ? -4 : 0); R(g, x, top + 1, 4, 21 - top, i % 2 ? r[2] : sh(c, 0.07)); R(g, x + 1, top, 2, 1, r[2]); R(g, x, top + 1, 1, 21 - top, r[3]); R(g, x + 3, top + 1, 1, 21 - top, r[1]); if ((i + o.v) % 3 === 0) X(g, x + 2, 10 + i, r[0]); }
    R(g, 0, 7, 16, 1, r[1]); R(g, 0, 17, 16, 1, r[1]); for (let x = 1; x < 16; x += 4) { X(g, x, 7, '#c9d0d8'); X(g, x, 17, '#c9d0d8'); }
    if (o.vn === 'worn') { L(g, 2, 13, 6, 9, P.neonCyan); L(g, 6, 9, 9, 14, P.neonCyan); }
  });
  D('brick_wall_low', 16, 16, 8, 15, [-8, -4, 16, 4], { variants: ['red', 'stone'], tile: 16, label: 'low wall' }, (g, o) => {
    const c = o.v ? '#9a968f' : P.brick, r = rp(c);
    R(g, 0, 1, 16, 4, o.v ? r[4] : '#c9c2b4'); R(g, 0, 1, 16, 1, '#f0ebe0'); R(g, 0, 4, 16, 1, '#8a867e'); R(g, 0, 5, 16, 10, r[2]);
    for (let y = 5; y < 15; y += 3) { R(g, 0, y + 2, 16, 1, r[0]); for (let x = (y % 2) * 4; x < 16; x += 8) R(g, x, y, 1, 2, r[0]); for (let x = 0; x < 16; x += 4) if (HC.rand01(x, y, 3) < 0.3) R(g, x + 1, y, 3, 2, r[1]); else if (HC.rand01(x, y, 4) < 0.2) R(g, x + 1, y, 3, 2, r[3]); }
    if (!o.v) { X(g, 3, 13, '#4f9a52'); X(g, 4, 14, '#4f9a52'); }
  });
  D('iron_fence', 16, 26, 8, 25, [-8, -2, 16, 2], { variants: ['bars', 'post'], tile: 16, ol: false, label: 'iron fence' }, (g, o) => {
    const c = '#1f1d27';
    R(g, 0, 7, 16, 1, c); R(g, 0, 21, 16, 1, c); R(g, 0, 8, 16, 1, 'rgba(90,88,102,0.9)');
    for (let x = 2; x < 16; x += 4) { R(g, x, 4, 1, 21, c); X(g, x, 3, P.gold); X(g, x, 2, P.gold); X(g, x - 1, 4, P.goldD); X(g, x + 1, 4, P.goldD); }
    for (let x = 0; x < 16; x += 4) { X(g, x, 14, c); X(g, x + 1, 13, c); X(g, x + 3, 13, c); }
    if (o.vn === 'post') { box3(g, 0, 2, 6, 2, 21, '#c9c2b4'); R(g, 0, 0, 6, 2, '#e3d9c6'); R(g, 1, 6, 4, 1, '#a8a49c'); R(g, 0, 23, 6, 2, '#8a867e'); }
  });
  function gate(g, o, lit) {
    const st = '#c9c2b4', ir = '#1f1d27', open = o.frame === 1;
    if (!lit) {
      for (const x of [0, 44]) { box3(g, x, 8, 8, 3, 26, st); R(g, x, 34, 8, 3, '#8a867e'); R(g, x - (x ? 0 : 0), 6, 8, 2, '#e3d9c6'); R(g, x + 1, 14, 6, 1, '#a8a49c'); R(g, x + 1, 28, 6, 1, '#a8a49c'); px.speckle(g, x, 11, 8, 23, '#b0a998', 0.12, 4); R(g, x + 2, 1, 4, 5, ir); R(g, x + 3, 0, 2, 1, P.gold); }
      if (!open) {
        for (let x = 9; x < 43; x += 3) { const mid = Math.abs(x - 26), top = 8 + Math.round(mid * 0.35); R(g, x, top, 1, 36 - top, ir); X(g, x, top - 1, P.gold); }
        for (let x = 8; x < 44; x++) { const top = 9 + Math.round(Math.abs(x - 26) * 0.35); X(g, x, top + 2, ir); } R(g, 8, 30, 36, 1, ir); R(g, 8, 20, 36, 1, ir); R(g, 25, 6, 2, 30, ir);
        px.circle(g, 26, 16, 4, ir); px.circle(g, 26, 16, 3, P.goldD); T(g, 'A', 25, 14, '#fff6c8'); for (const x of [14, 38]) { px.circle(g, x, 25, 2.4, ir); g.clearRect(x - 1, 24, 2, 2); }
      } else { for (const x of [8, 41]) { R(g, x, 8, 3, 28, ir); R(g, x + 1, 9, 1, 26, '#4a4856'); X(g, x + 1, 7, P.gold); R(g, x, 20, 3, 1, P.goldD); } }
    }
    for (const x of [0, 44]) R(g, x + 3, 2, 2, 3, lit ? '#fff0b0' : '#d8c890');
  }
  D('gate_estate', 52, 38, 26, 36, [-26, -4, 52, 4], { frames: 2, states: ['closed', 'open'], anims: { closed: [0], open: [1] }, label: 'estate gate', tall: true, solidOpen: [{ x: -26, y: -4, w: 9, h: 4 }, { x: 17, y: -4, w: 9, h: 4 }], light: { x: 0, y: 4, r: 30, c: '#fff0c8' } }, (g, o) => gate(g, o, false), (g, o) => gate(g, o, true));
  D('barrier_arm', 46, 44, 5, 42, [-4, -3, 44, 3], { frames: 2, states: ['closed', 'open'], anims: { closed: [0], open: [1] }, label: 'barrier arm', solidOpen: [{ x: -4, y: -3, w: 9, h: 3 }] }, (g, o) => {
    const arm = (x0, y0, x1, y1) => { const n = 36; for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, c = Math.floor(i / 5) % 2 ? '#f4efe6' : P.red; R(g, x, y, 2, 2, c); } };
    if (o.frame === 0) arm(7, 29, 44, 29); else arm(6, 28, 11, 0);
    box3(g, 1, 26, 8, 2, 14, P.amber); R(g, 1, 40, 8, 2, '#465063'); R(g, 2, 32, 6, 4, INK); R(g, 3, 33, 4, 1, o.frame ? P.neonLime : P.neonRed); for (let x = 1; x < 9; x += 2) X(g, x, 38, INK);
  });
  D('jersey_barrier', 24, 13, 12, 11, [-11, -4, 22, 4], { variants: ['concrete', 'orange', 'white'], tile: 22, label: 'jersey barrier' }, (g, o) => {
    const c = ['#a8a49c', P.orange, '#f4efe6'][o.v], r = rp(c);
    R(g, 3, 1, 18, 2, r[4]); R(g, 3, 3, 18, 4, r[2]); R(g, 2, 7, 20, 2, r[1]); R(g, 1, 9, 22, 2, r[2]); R(g, 1, 10, 22, 1, r[0]); R(g, 3, 3, 1, 4, r[3]); R(g, 20, 3, 1, 6, r[1]);
    if (o.v === 0) { px.speckle(g, 2, 3, 20, 7, '#8f8b83', 0.12, 3); for (let x = 5; x < 20; x += 7) for (let i = 0; i < 3; i++) R(g, x + i, 4 + i, 2, 1, P.amber); } else { R(g, 8, 2, 2, 1, INK); X(g, 15, 5, r[4]); R(g, 5, 5, 5, 1, o.v === 1 ? '#f4efe6' : P.orange); R(g, 14, 5, 5, 1, o.v === 1 ? '#f4efe6' : P.orange); }
  });
  function booth2(g, o, lit) {
    if (!lit) { const c = '#e3d9c6'; R(g, 2, 9, 20, 25, c); R(g, 2, 9, 1, 25, '#f8f4ea'); R(g, 21, 9, 1, 25, '#a8a090'); R(g, 0, 2, 24, 7, '#22305a'); R(g, 0, 2, 24, 2, '#3a4a7a'); R(g, 0, 8, 24, 1, '#16121f'); R(g, 2, 28, 20, 6, '#22305a'); for (let x = 2; x < 22; x += 4) R(g, x, 26, 2, 2, P.amber); R(g, 2, 26, 20, 1, '#16121f'); R(g, 15, 13, 5, 13, '#8a7a66'); X(g, 16, 20, P.gold); R(g, 9, 0, 3, 2, '#465063'); R(g, 10, 5, 4, 2, P.amber); }
    R(g, 4, 12, 9, 9, lit ? '#ffe9a8' : '#6a94b8'); if (!lit) { R(g, 4, 12, 9, 1, '#9cc4dc'); R(g, 8, 12, 1, 9, '#e3d9c6'); px.circle(g, 6, 17, 1.6, '#3d2a1e'); R(g, 5, 19, 3, 2, '#22305a'); } else { px.circle(g, 6, 17, 1.6, '#6b4a2e'); R(g, 5, 19, 3, 2, '#3a4a7a'); R(g, 8, 12, 1, 9, '#c9a860'); }
    if (lit) R(g, 9, 0, 3, 1, P.neonRed);
  }
  D('guard_booth', 24, 36, 12, 34, [-10, -8, 20, 8], { label: 'guard booth', tall: true, light: { x: -3, y: 2, r: 22, c: '#ffe2a8' }, shadow: { x: 3, y: 0, rx: 12, ry: 3 } }, (g, o) => booth2(g, o, false), (g, o) => booth2(g, o, true));

  /* ---------------------------------------------------------------- construction */
  D('cone', 9, 12, 4, 10, [-2, -2, 5, 2], { variants: ['upright', 'tipped'], label: 'traffic cone' }, (g, o) => {
    if (o.v) { R(g, 0, 6, 2, 5, '#c9561e'); for (let i = 0; i < 7; i++) R(g, 2 + i, 7 + Math.floor(i / 3), 1, 4 - Math.floor(i / 2.5), i === 3 ? '#f4efe6' : P.orange); return; }
    R(g, 0, 9, 9, 2, '#c9561e'); R(g, 0, 9, 9, 1, P.orange); for (let y = 1; y < 9; y++) { const w = 1 + Math.floor(y / 2.4); R(g, 4 - w + 1, y, w * 2 - 1, 1, y === 4 || y === 5 ? '#f4efe6' : P.orange); X(g, 4 - w + 1, y, y === 4 || y === 5 ? '#fff' : '#ffb070'); }
  });
  function barricade(g, o, lit) {
    if (!lit) { const leg = '#8a96a8'; L(g, 2, 17, 5, 4, leg); L(g, 8, 17, 5, 4, '#6d7a8c'); L(g, 15, 17, 18, 4, leg); L(g, 21, 17, 18, 4, '#6d7a8c'); for (const y of [5, 11]) { R(g, 1, y, 22, 4, '#f4efe6'); for (let x = -4; x < 24; x += 6) for (let i = 0; i < 4; i++) { const xx = x + i + (3 - 0); R(g, Math.max(1, x + i), y + i, Math.min(3, 23 - Math.max(1, x + i)), 1, P.orange); } R(g, 1, y + 3, 22, 1, '#c9c2b4'); } R(g, 10, 1, 4, 3, '#3b3a45'); }
    R(g, 11, 1, 2, 2, o.frame ? (lit ? '#ffcf5a' : P.amber) : lit ? 'rgba(0,0,0,0)' : '#8a6a2e'); if (lit && o.frame) X(g, 11, 1, '#fff');
  }
  D('barricade', 24, 19, 12, 17, [-11, -3, 22, 3], { frames: 2, fps: 2, label: 'barricade', halo: { x: 0, y: -15, r: 8, c: '#ffb52e' } }, (g, o) => barricade(g, o, false), (g, o) => barricade(g, o, true));
  D('scaffolding', 32, 50, 16, 49, [-16, -3, 32, 3], { variants: ['bare', 'netted'], tile: 32, ol: false, tall: true, label: 'scaffolding' }, (g, o) => {
    const s = '#8a96a8', d = '#465063';
    if (o.vn === 'netted') { for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) if ((x + y) % 2 === 0) X(g, x, y, 'rgba(47,107,71,0.75)'); for (let x = 4; x < 30; x += 7) R(g, x, 2, 1, 28, 'rgba(30,70,48,0.6)'); }
    for (const y of [14, 30]) { R(g, 0, y, 32, 3, '#b08a58'); R(g, 0, y, 32, 1, '#d8b47a'); R(g, 0, y + 2, 32, 1, '#6b4a34'); for (let x = 7; x < 32; x += 8) X(g, x, y + 1, '#6b4a34'); }
    for (const x of [0, 15, 30]) { R(g, x, 0, 2, 49, s); R(g, x, 0, 1, 49, '#dfe6ee'); R(g, x, 48, 2, 1, INK); }
    R(g, 0, 6, 32, 1, s); R(g, 0, 22, 32, 1, s); R(g, 0, 40, 32, 1, d); L(g, 2, 33, 14, 47, d); L(g, 17, 47, 29, 33, d); L(g, 2, 17, 14, 29, d); R(g, 0, 10, 32, 1, P.amber);
    for (const [x, y] of [[0, 6], [15, 22], [30, 14], [15, 40]]) R(g, x, y - 1, 2, 3, P.red);
  });
  D('crane_base', 96, 96, 48, 94, [-9, -8, 18, 8], { variants: ['mast', 'jib'], tall: true, label: 'tower crane', halo: { x: 0, y: -90, r: 8, c: '#ff4444' } }, (g, o) => {
    const y = P.amber, d = sh(P.amber, -0.3), l = sh(P.amber, 0.3);
    const lattice = (x, y0, y1) => { R(g, x, y0, 2, y1 - y0, y); R(g, x + 12, y0, 2, y1 - y0, d); R(g, x, y0, 1, y1 - y0, l); for (let yy = y0; yy < y1; yy += 8) { R(g, x, yy, 14, 1, d); L(g, x + 1, yy, x + 12, Math.min(y1, yy + 8), y); L(g, x + 12, yy, x + 1, Math.min(y1, yy + 8), d); } };
    if (o.vn === 'mast') { lattice(41, 0, 86); box3(g, 34, 84, 28, 3, 8, '#a8a49c'); for (const x of [36, 58]) R(g, x, 86, 2, 2, '#465063'); R(g, 43, 60, 10, 6, '#f4efe6'); T(g, 'SPT', 44, 61, P.red, { sp: 0 }); return; }
    lattice(41, 34, 96);
    /* jib + counter-jib */
    R(g, 4, 20, 90, 2, y); R(g, 4, 20, 90, 1, l); R(g, 48, 14, 46, 1, d); for (let x = 48; x < 94; x += 6) { L(g, x, 14, x + 3, 20, d); L(g, x + 3, 20, x + 6, 14, y); }
    R(g, 4, 22, 14, 8, '#7f7e86'); R(g, 4, 22, 14, 1, '#b8b4aa'); R(g, 10, 22, 1, 8, '#5a5a5e'); R(g, 4, 29, 14, 1, '#465063');
    /* apex + ties */
    L(g, 47, 20, 48, 2, y); L(g, 49, 20, 48, 2, d); L(g, 48, 3, 90, 19, '#465063'); L(g, 48, 3, 8, 19, '#465063'); R(g, 47, 1, 3, 2, '#3b3a45');
    /* cab */
    R(g, 38, 22, 20, 12, '#f4efe6'); R(g, 38, 22, 20, 2, l); R(g, 50, 25, 7, 6, '#5d86a8'); R(g, 50, 25, 7, 1, '#9cc4dc'); R(g, 40, 26, 8, 1, P.red); T(g, 'SPIRE', 39, 28, '#3b3a45', { sp: 0 }); R(g, 38, 33, 20, 1, '#8a867e');
    /* trolley + hook */
    R(g, 74, 22, 6, 2, '#3b3a45'); R(g, 77, 24, 1, 30, '#2c2a33'); R(g, 75, 54, 5, 3, P.amber); R(g, 77, 57, 1, 3, '#3b3a45'); X(g, 76, 60, '#3b3a45'); X(g, 75, 59, '#3b3a45');
  }, (g, o) => { if (o.vn === 'jib') { R(g, 47, 0, 3, 2, P.neonRed); X(g, 48, 0, '#fff'); R(g, 93, 19, 2, 2, P.neonRed); } });
  D('cement_mixer', 24, 23, 12, 21, [-9, -4, 18, 4], { label: 'cement mixer', shadow: { x: 2, y: 0, rx: 10, ry: 2 } }, (g) => {
    const c = P.orange, r = rp(c); L(g, 4, 20, 9, 9, '#465063'); L(g, 19, 20, 14, 9, '#465063'); R(g, 3, 13, 18, 2, '#5a6474'); px.circle(g, 5, 19, 2.4, INK); px.circle(g, 5, 19, 1, '#8a96a8'); px.circle(g, 19, 19, 2.4, INK); px.circle(g, 19, 19, 1, '#8a96a8');
    px.ellipse(g, 12, 9, 7, 6.5, r[2]); px.ellipse(g, 11, 8, 5.6, 5, r[3]); px.ellipse(g, 14, 11, 4, 3.6, r[2]); px.ellipse(g, 9, 5, 3.6, 2.6, '#3b3a45'); px.ellipse(g, 9, 5, 2.4, 1.6, '#8f8b83'); R(g, 6, 12, 12, 1, r[0]); X(g, 8, 4, '#c9c2b4'); R(g, 19, 6, 3, 5, '#465063'); X(g, 20, 7, P.red); px.speckle(g, 7, 10, 10, 5, '#b8b4aa', 0.2, 5);
  });
  D('portable_toilet', 15, 29, 7, 27, [-6, -5, 12, 5], { variants: ['blue', 'green'], label: 'portable toilet', tall: true, shadow: { x: 2, y: 0, rx: 7, ry: 2 } }, (g, o) => {
    const c = o.v ? '#3f9a6a' : '#3f74c9', r = rp(c); R(g, 1, 5, 13, 22, r[2]); R(g, 1, 5, 1, 22, r[3]); R(g, 13, 5, 1, 22, r[1]); R(g, 0, 2, 15, 4, '#e8e4da'); R(g, 0, 2, 15, 1, '#fff'); R(g, 0, 5, 15, 1, '#a8a49c'); R(g, 3, 8, 9, 18, r[3]); R(g, 3, 8, 9, 1, r[4]); R(g, 11, 8, 1, 18, r[1]); for (let y = 10; y < 14; y += 2) R(g, 5, y, 5, 1, r[1]); R(g, 10, 17, 1, 2, '#c9d0d8'); R(g, 5, 16, 3, 3, '#f4efe6'); X(g, 6, 17, P.green); R(g, 0, 26, 15, 2, '#465063'); R(g, 6, 0, 3, 2, '#a8a49c');
  });
  D('lumber_stack', 28, 15, 14, 13, [-13, -5, 26, 5], { label: 'lumber', shadow: { x: 2, y: 0, rx: 13, ry: 2 } }, (g) => {
    const c = '#d8b47a', r = rp(c); R(g, 1, 2, 26, 4, r[3]); for (let y = 2; y < 6; y++) R(g, 1, y, 26, 1, y % 2 ? r[3] : r[4]); for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const x = 1 + i * 3 - (row === 2 ? 0 : 0), y = 6 + row * 2; R(g, x, y, 2, 2, (i + row) % 2 ? r[2] : r[1]); X(g, x, y, r[3]); }
    R(g, 5, 1, 2, 12, '#3b6a8a'); R(g, 21, 1, 2, 12, '#3b6a8a'); R(g, 2, 12, 4, 1, '#6b4a34'); R(g, 22, 12, 4, 1, '#6b4a34'); X(g, 26, 3, P.red); X(g, 26, 4, P.red);
  });
  D('rebar_pile', 26, 9, 13, 8, [-12, -3, 24, 3], { ol: false, label: 'rebar' }, (g) => {
    for (let i = 0; i < 6; i++) { const y = 2 + i, c = i % 2 ? '#8a5a44' : '#a86a4a'; L(g, 1 + (i % 3), y, 24 - (i % 2) * 2, y + (i % 3 === 0 ? 1 : 0), c); for (let x = 3 + i; x < 24; x += 4) X(g, x, y, '#5e3a2c'); }
    R(g, 7, 1, 1, 7, '#c9d0d8'); R(g, 18, 1, 1, 7, '#c9d0d8'); R(g, 0, 8, 26, 1, 'rgba(20,12,38,0.3)');
  });
  D('dirt_mound', 32, 19, 16, 17, [-13, -6, 26, 6], { variants: ['dirt', 'gravel', 'sand'], label: 'dirt mound' }, (g, o) => {
    const c = ['#8a6a48', '#8f8b83', P.sand][o.v], r = rp(c);
    for (let x = 0; x < 30; x++) { const t = x / 29, hh = Math.round(Math.sin(t * Math.PI) * 13 + Math.sin(t * 9) * 1.2), y0 = 16 - Math.max(1, hh); R(g, 1 + x, y0, 1, 17 - y0, t < 0.45 ? r[3] : t < 0.7 ? r[2] : r[1]); X(g, 1 + x, y0, r[4]); }
    px.speckle(g, 2, 4, 28, 13, r[1], 0.14, 6); px.speckle(g, 2, 4, 28, 13, r[4], 0.07, 9); if (o.v === 0) { R(g, 20, 6, 1, 8, '#a67444'); R(g, 19, 4, 3, 3, '#8a96a8'); X(g, 6, 15, '#6c6585'); X(g, 26, 15, '#5a9a4a'); }
  });
  D('excavator', 56, 42, 22, 40, [-20, -8, 34, 8], { label: 'excavator', tall: true, shadow: { x: 6, y: 0, rx: 26, ry: 3 } }, (g) => {
    const y = '#e8b830', r = rp(y);
    px.rrect(g, 2, 32, 32, 8, '#2e2c36', 2); R(g, 4, 34, 28, 4, '#16121f'); for (let x = 5; x < 32; x += 4) R(g, x, 34, 2, 4, '#4a4856'); for (const x of [6, 17, 29]) px.circle(g, x, 36, 1.6, '#8a8a90'); R(g, 3, 32, 30, 1, '#5a5866');
    R(g, 4, 20, 28, 12, r[2]); R(g, 4, 20, 28, 2, r[3]); R(g, 4, 30, 28, 2, r[1]); R(g, 4, 22, 12, 8, r[1]); for (let yy = 23; yy < 29; yy += 2) R(g, 6, yy, 8, 1, '#16121f'); T(g, 'BRSK', 5, 30 - 9 + 4, 'rgba(0,0,0,0)');
    R(g, 18, 8, 13, 13, r[2]); R(g, 18, 8, 13, 2, r[3]); R(g, 20, 11, 10, 8, '#5d86a8'); R(g, 20, 11, 10, 2, '#9cc4dc'); R(g, 24, 11, 1, 8, r[2]); px.circle(g, 26, 16, 1.6, '#3d2a1e'); R(g, 25, 18, 3, 1, P.orange); R(g, 23, 6, 2, 2, P.orange);
    const seg = (x0, y0, x1, y1, w) => { for (let i = 0; i < w; i++) { L(g, x0, y0 + i, x1, y1 + i, i === 0 ? r[3] : i === w - 1 ? r[1] : r[2]); } };
    seg(30, 18, 44, 3, 4); seg(43, 3, 51, 18, 3); L(g, 34, 17, 42, 8, '#c9d0d8'); L(g, 45, 6, 49, 13, '#c9d0d8');
    R(g, 47, 19, 8, 3, '#3b3a45'); R(g, 46, 22, 9, 5, '#5a5866'); for (let x = 46; x < 55; x += 2) R(g, x, 27, 1, 2, '#c9d0d8'); R(g, 46, 22, 9, 1, '#8a8a90'); px.circle(g, 44, 4, 1.6, '#3b3a45'); px.circle(g, 31, 19, 2, '#3b3a45');
    R(g, 7, 24, 8, 4, '#f4efe6'); T(g, 'BR', 8, 24, INK, { sp: 0 }); g.clearRect(7, 24, 8, 4); R(g, 6, 22, 9, 7, r[1]); for (let yy = 23; yy < 29; yy += 2) R(g, 7, yy, 7, 1, '#16121f');
  });
  D('site_fence', 32, 27, 16, 26, [-16, -3, 32, 3], { variants: ['blue', 'plywood', 'green'], tile: 32, label: 'site hoarding', sampleText: 'SPIRE' }, (g, o) => {
    const c = ['#2b4a86', '#b08a58', '#2f6b47'][o.v], r = rp(c), txt = fit(o.text || 'SPIRE', 28);
    for (let y = 1; y < 8; y++) for (let x = 0; x < 32; x++) if ((x + y) % 2 === 0) X(g, x, y, 'rgba(160,170,182,0.8)'); R(g, 0, 0, 32, 1, '#b8c4d0');
    R(g, 0, 8, 32, 17, r[2]); R(g, 0, 8, 32, 1, r[4]); R(g, 0, 24, 32, 1, r[0]); for (let x = 0; x < 32; x += 8) R(g, x, 9, 1, 15, r[1]); R(g, 0, 25, 3, 1, '#8f8b83'); R(g, 29, 25, 3, 1, '#8f8b83');
    R(g, 2, 11, 28, 9, '#f4efe6'); R(g, 2, 11, 28, 1, '#fff'); px.textC(g, txt, 16, 13, o.v === 1 ? P.red : c); R(g, 4, 21, 6, 2, P.amber); T(g, '!', 6, 20, 'rgba(0,0,0,0)');
    if (o.v === 1) { L(g, 20, 22, 24, 19, P.neonPink); L(g, 24, 19, 27, 23, P.neonPink); }
  });
  D('steel_frame', 32, 66, 16, 65, [-16, -4, 32, 4], { variants: ['frame', 'decked'], tile: 32, tall: true, label: 'steel frame' }, (g, o) => {
    const c = '#a8503a', r = rp(c);
    for (const x of [0, 29]) { R(g, x, 2, 3, 63, r[2]); R(g, x, 2, 1, 63, r[3]); R(g, x + 2, 2, 1, 63, r[0]); }
    for (const y of [4, 24, 44]) { R(g, 0, y, 32, 3, r[2]); R(g, 0, y, 32, 1, r[4]); R(g, 0, y + 2, 32, 1, r[0]); for (let x = 5; x < 30; x += 6) X(g, x, y + 1, r[0]); if (o.vn === 'decked' && y > 4) { R(g, 3, y - 5, 26, 5, '#8f8b83'); R(g, 3, y - 5, 26, 1, '#b8b4aa'); for (let x = 5; x < 28; x += 3) X(g, x, y - 3, '#6c6c72'); } }
    R(g, 14, 7, 2, 17, r[1]); R(g, 14, 27, 2, 17, r[1]); L(g, 3, 43, 13, 28, r[1]); L(g, 28, 43, 17, 28, r[1]);
    R(g, 20, 0, 1, 4, '#3b3a45'); R(g, 21, 0, 4, 3, P.orange); R(g, 6, 47, 6, 4, '#f4efe6'); R(g, 7, 48, 4, 1, P.red); R(g, 0, 63, 3, 2, '#8f8b83'); R(g, 29, 63, 3, 2, '#8f8b83');
  });
