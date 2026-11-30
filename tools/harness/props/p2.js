
  /* ---------------------------------------------------------------- street furniture */
  const LAMPC = { downtown: '#dfeaff', oldtown: '#ffc880', ent: '#ff9ad0', industrial: '#ffb060', intl: '#ffd27a', waterfront: '#fff0c8', hills: '#fff6da' };
  const LAMPH = { downtown: [22, 7], oldtown: [14, 9], ent: [14, 8], industrial: [22, 9], intl: [20, 15], waterfront: [14, 7], hills: [14, 10] };
  function lampDraw(g, o, lit) {
    const d = o.district, glass = lit ? LAMPC[d] : null, G = (x, y, w, h, c) => R(g, x, y, w, h, lit ? c : sh(c, -0.25));
    const base = (c, w) => { R(g, 14 - w, 45, w * 2, 3, c); R(g, 14 - w + 1, 43, w * 2 - 2, 2, sh(c, 0.15)); R(g, 14 - w, 45, 1, 3, sh(c, 0.3)); };
    if (d === 'downtown') {
      const c = '#7a8698';
      if (!lit) { pole(g, 13, 7, 46, c, 2); base(c, 3); L(g, 14, 7, 17, 4, c); R(g, 17, 3, 3, 1, c); R(g, 18, 3, 8, 2, '#4a5466'); R(g, 18, 3, 8, 1, '#8a96a8'); R(g, 12, 30, 4, 5, '#3a4252'); X(g, 13, 31, P.neonLime); }
      G(19, 5, 6, 1, lit ? '#ffffff' : '#c9d6ea');
    } else if (d === 'oldtown') {
      const c = '#2c2a33';
      if (!lit) { pole(g, 13, 14, 46, c, 2); base(c, 4); R(g, 12, 40, 4, 3, c); R(g, 12, 22, 4, 1, c); R(g, 9, 15, 10, 1, c); X(g, 9, 14, c); X(g, 18, 14, c); R(g, 11, 12, 6, 2, c); R(g, 10, 5, 8, 1, c); R(g, 11, 4, 6, 1, c); R(g, 12, 3, 4, 1, c); R(g, 13, 1, 2, 2, c); R(g, 10, 6, 1, 6, c); R(g, 17, 6, 1, 6, c); R(g, 13, 6, 2, 6, c); X(g, 13, 1, '#5a5866'); }
      G(11, 6, 2, 6, lit ? '#fff2c0' : '#d8c890'); G(15, 6, 2, 6, lit ? '#ffd27a' : '#b8a878');
    } else if (d === 'ent') {
      const c = '#3d2a5c';
      if (!lit) { pole(g, 13, 10, 46, c, 2); base(c, 3); R(g, 8, 9, 12, 1, c); R(g, 13, 6, 2, 4, c); R(g, 12, 26, 4, 1, P.neonPink); R(g, 12, 28, 4, 1, P.neonCyan); }
      const ring = (cx, col) => { px.circle(g, cx, 8, 4, lit ? col : sh(col, -0.35)); px.circle(g, cx, 8, 2.6, lit ? '#fff6fb' : '#d8d0e6'); if (!lit) X(g, cx - 1, 7, '#fff'); };
      ring(6, P.neonPink); ring(21, P.neonCyan);
    } else if (d === 'industrial') {
      const c = '#6b4a34';
      if (!lit) { pole(g, 12, 3, 47, c, 3); R(g, 11, 45, 5, 2, sh(c, -0.2)); for (let y = 8; y < 44; y += 9) X(g, 13, y, sh(c, -0.4)); L(g, 14, 9, 21, 6, '#6d7a8c'); L(g, 14, 12, 19, 8, '#465063'); R(g, 19, 5, 7, 3, '#6d7a8c'); R(g, 19, 5, 7, 1, '#9aa6b6'); R(g, 10, 20, 7, 5, '#e3d9c6'); T(g, 'NO', 11, 20, P.red, { sp: 0 }); R(g, 11, 30, 5, 1, '#8a8a90'); }
      G(20, 8, 5, 1, lit ? '#ffcf8a' : '#d8a060');
    } else if (d === 'intl') {
      const c = '#b03a34';
      if (!lit) { pole(g, 13, 6, 46, c, 2); base(c, 3); R(g, 12, 5, 4, 2, P.gold); R(g, 13, 3, 2, 2, P.gold); L(g, 15, 8, 20, 6, c); R(g, 20, 6, 1, 3, P.goldD); R(g, 12, 38, 4, 1, P.gold); R(g, 12, 20, 4, 1, P.gold); R(g, 18, 9, 5, 1, P.goldD); R(g, 18, 20, 5, 1, P.goldD); R(g, 20, 21, 1, 3, P.gold); }
      G(18, 10, 5, 10, lit ? '#ff7a5a' : '#c9443a'); G(19, 11, 3, 8, lit ? '#ffd27a' : '#e06a4a'); if (!lit) { R(g, 17, 12, 1, 6, '#c9443a'); R(g, 23, 12, 1, 6, '#c9443a'); R(g, 18, 14, 5, 1, P.goldD); }
    } else if (d === 'waterfront') {
      const c = '#e8e4da';
      if (!lit) { pole(g, 13, 12, 46, c, 2); base('#22305a', 3); R(g, 12, 11, 4, 2, '#22305a'); R(g, 12, 34, 4, 1, '#22305a'); }
      px.circle(g, 14, 7, 4.6, lit ? '#fff6dc' : '#f2ecd8'); if (!lit) { px.circle(g, 15, 8, 3, '#e0d8c0'); px.circle(g, 13, 6, 2.2, '#fffdf2'); }
    } else {
      const c = '#1f1d27';
      if (!lit) { pole(g, 13, 8, 46, c, 2); base(c, 4); R(g, 12, 41, 4, 2, P.gold); R(g, 13, 5, 2, 3, c); X(g, 13, 4, P.gold); X(g, 14, 4, P.gold); for (const s of [-1, 1]) { const x = 14 + s * 7; L(g, 14, 16, x, 14, c); L(g, 14, 19, x - s, 15, c); R(g, x - 2, 7, 4, 1, c); R(g, x - 1, 6, 2, 1, P.gold); R(g, x - 2, 13, 4, 1, c); R(g, x - 2, 8, 1, 5, c); R(g, x + 1, 8, 1, 5, c); } R(g, 12, 24, 4, 1, P.gold); }
      for (const s of [-1, 1]) G(14 + s * 7 - 1, 8, 2, 5, lit ? '#fff6da' : '#d8cfae');
    }
  }
  D('lamp_street', 28, 50, 14, 47, [-1, -2, 3, 3], {
    byDistrict: true, label: 'street lamp', shadow: { x: 2, y: 1, rx: 4, ry: 1.5 },
    light: (o) => ({ x: LAMPH[o.district][0] - 14, y: 6, r: 46, c: LAMPC[o.district] }),
    halo: (o) => ({ x: LAMPH[o.district][0] - 14, y: LAMPH[o.district][1] - 47, r: 10, c: LAMPC[o.district] })
  }, (g, o) => { lampDraw(g, o, false); }, (g, o) => lampDraw(g, o, true));

  const TLC = [['#ff4a3d', '#5c1d1d'], ['#ffc83a', '#5c4a16'], ['#3dff7a', '#16482a']];
  function tlDraw(g, o, lit) {
    const st = o.frame, c = '#2a2c36';
    if (!lit) { pole(g, 6, 18, 44, '#4a5060', 2); R(g, 5, 42, 4, 2, '#3a3e4c'); R(g, 5, 30, 4, 4, '#c9b030'); X(g, 6, 31, INK); }
    if (o.vn === 'south') {
      if (!lit) { R(g, 2, 1, 10, 18, '#c9b030'); R(g, 3, 2, 8, 16, c); R(g, 3, 2, 8, 1, '#4a4c58'); }
      for (let i = 0; i < 3; i++) { const on = st === i, y = 3 + i * 5; if (lit) { if (on) { R(g, 5, y, 4, 4, TLC[i][0]); X(g, 6, y + 1, '#fff'); } } else { R(g, 4, y - 1, 6, 1, '#16121f'); R(g, 5, y, 4, 4, on ? TLC[i][0] : TLC[i][1]); X(g, 5, y, on ? '#fff' : sh(TLC[i][1], 0.2)); } }
    } else {
      if (!lit) { R(g, 6, 1, 4, 18, c); R(g, 9, 1, 1, 18, '#16121f'); R(g, 6, 1, 4, 1, '#4a4c58'); }
      for (let i = 0; i < 3; i++) { const on = st === i, y = 3 + i * 5; if (lit) { if (on) { R(g, 4, y + 1, 2, 3, TLC[i][0]); X(g, 3, y + 3, TLC[i][0]); } } else { R(g, 2, y, 4, 1, '#16121f'); X(g, 2, y + 1, '#16121f'); R(g, 4, y + 1, 2, 3, on ? TLC[i][0] : TLC[i][1]); } }
    }
  }
  D('traffic_light', 14, 46, 7, 44, [-1, -2, 3, 3], { variants: ['south', 'side'], frames: 3, states: ['red', 'yellow', 'green'], anims: { red: [0], yellow: [1], green: [2] }, label: 'traffic light', halo: null }, (g, o) => tlDraw(g, o, false), (g, o) => tlDraw(g, o, true));
  function pedDraw(g, o, lit) {
    if (!lit) { pole(g, 3, 9, 26, '#4a5060', 2); R(g, 0, 1, 8, 9, '#2a2c36'); R(g, 1, 2, 6, 7, '#16121f'); }
    if (o.frame === 0) { const c = lit ? '#ff7a2e' : '#ff7a2e'; R(g, 2, 3, 4, 3, c); R(g, 3, 6, 2, 2, c); X(g, 2, 2, c); X(g, 4, 2, c); }
    else { const c = '#eaffff'; X(g, 4, 2, c); R(g, 3, 3, 2, 3, c); X(g, 2, 4, c); X(g, 5, 4, c); X(g, 3, 6, c); X(g, 5, 7, c); X(g, 2, 7, c); X(g, 4, 6, c); }
  }
  D('ped_signal', 8, 28, 4, 26, [-1, -2, 3, 2], { frames: 2, states: ['stop', 'walk'], anims: { stop: [0], walk: [1] }, label: 'pedestrian signal' }, (g, o) => pedDraw(g, o, false), (g, o) => pedDraw(g, o, true));
  D('street_sign', 46, 42, 23, 40, [-1, -2, 3, 2], { sampleText: 'LUMEN ST|4TH AVE', label: 'street sign' }, (g, o) => {
    const c = o.c || '#2f7a52', parts = String(o.text || 'MAIN ST').split('|');
    pole(g, 22, 3, 40, '#8a96a8', 2); R(g, 21, 38, 4, 2, '#5a6474'); X(g, 22, 2, '#b8c4d0');
    const blade = (txt, y, dx) => { const t = fit(txt, 40), w = px.textW(t) + 6, x = Math.round(23 - w / 2 + dx); R(g, x, y, w, 9, '#e8f2ea'); R(g, x + 1, y + 1, w - 2, 7, c); R(g, x + 1, y + 7, w - 2, 1, sh(c, -0.25)); T(g, t, x + 3, y + 2, '#f4fff6'); };
    if (parts[1]) blade(parts[1], 4, 2); else { R(g, 19, 5, 8, 7, '#e8f2ea'); R(g, 20, 6, 6, 5, sh(c, -0.2)); }
    blade(parts[0], 14, -1);
  });
  D('stop_sign', 18, 36, 9, 34, [-1, -2, 3, 2], { label: 'stop sign' }, (g) => {
    pole(g, 8, 16, 34, '#8a96a8', 2);
    for (let y = 0; y < 15; y++) { const ins = y < 4 ? 4 - y : y > 10 ? y - 10 : 0; R(g, 1 + ins, 1 + y, 16 - ins * 2, 1, '#f4efe6'); }
    for (let y = 1; y < 14; y++) { const ins = y < 4 ? 4 - y : y > 10 ? y - 10 : 0; R(g, 2 + ins, 1 + y, 14 - ins * 2, 1, y > 9 ? '#b0302e' : '#d1423f'); }
    T(g, 'STOP', 3, 6, '#fff', { sp: 0 });
  });
  D('parking_meter', 7, 20, 3, 18, [-1, -2, 3, 2], { variants: ['coin', 'expired'], label: 'parking meter' }, (g, o) => {
    pole(g, 3, 8, 18, '#6d7a8c', 2); R(g, 2, 17, 4, 1, '#465063'); px.rrect(g, 1, 1, 6, 8, '#465063', 1); R(g, 2, 2, 4, 3, o.v ? P.red : '#b8f0c8'); X(g, 2, 2, '#fff'); R(g, 2, 6, 4, 1, '#b8c4d0'); X(g, 4, 7, P.amber);
  });
  D('hydrant', 11, 14, 5, 12, [-3, -3, 7, 3], { variants: ['red', 'yellow', 'blue', 'green'], label: 'fire hydrant', shadow: { x: 1, y: 0, rx: 4, ry: 1.5 } }, (g, o) => {
    const c = [P.red, P.amber, P.blue, P.green][o.v], r = rp(c);
    R(g, 3, 4, 5, 8, r[2]); R(g, 3, 4, 1, 8, r[3]); R(g, 7, 4, 1, 8, r[1]); R(g, 2, 11, 7, 2, r[1]); R(g, 2, 11, 7, 1, r[2]); R(g, 3, 2, 5, 2, r[3]); R(g, 4, 1, 3, 1, r[2]); X(g, 5, 0, r[1]);
    R(g, 1, 6, 2, 3, r[2]); R(g, 8, 6, 2, 3, r[1]); X(g, 1, 6, r[4]); R(g, 4, 6, 3, 3, r[1]); X(g, 5, 7, '#c9d0d8'); R(g, 3, 4, 5, 1, r[1]);
  });
  D('mailbox', 13, 20, 6, 18, [-5, -4, 11, 4], { label: 'mailbox', shadow: { x: 1, y: 0, rx: 6, ry: 2 } }, (g) => {
    const c = '#2b4a86', r = rp(c);
    R(g, 2, 16, 2, 2, r[0]); R(g, 9, 16, 2, 2, r[0]); R(g, 1, 5, 11, 12, r[2]); R(g, 1, 5, 1, 12, r[3]); R(g, 11, 5, 1, 12, r[1]); R(g, 2, 2, 9, 3, r[3]); R(g, 3, 1, 7, 1, r[4]); X(g, 1, 4, r[3]); X(g, 11, 4, r[2]);
    R(g, 2, 6, 9, 3, r[0]); R(g, 3, 6, 7, 1, '#16121f'); R(g, 5, 8, 3, 1, r[4]); R(g, 3, 11, 7, 4, '#e3d9c6'); T(g, 'VP', 4, 11, c, { sp: 0 }); R(g, 1, 16, 11, 1, r[0]);
  });
  D('trash_can', 13, 18, 6, 16, [-4, -3, 9, 3], { variants: ['mesh', 'green', 'ornate', 'overflow'], label: 'trash can', shadow: { x: 1, y: 0, rx: 5, ry: 1.5 } }, (g, o) => {
    if (o.vn === 'mesh' || o.vn === 'overflow') {
      const c = '#5a6068'; R(g, 2, 5, 9, 11, '#2e3038'); for (let y = 5; y < 16; y++) for (let x = 2; x < 11; x++) if ((x + y) % 2 === 0) X(g, x, y, x < 5 ? '#9aa2ac' : c);
      R(g, 1, 4, 11, 2, '#8a929c'); R(g, 1, 4, 11, 1, '#b8c0c8'); R(g, 2, 15, 9, 1, '#3a3e46'); R(g, 3, 5, 7, 1, '#16121f');
      if (o.vn === 'overflow') { R(g, 3, 2, 4, 3, '#e3d9c6'); R(g, 6, 1, 4, 4, '#3b3a45'); X(g, 7, 2, '#5a5866'); R(g, 8, 3, 3, 2, P.red); X(g, 4, 3, '#fff'); R(g, 0, 15, 3, 2, '#e3d9c6'); X(g, 11, 16, P.amber); R(g, 10, 14, 2, 2, '#cfc4ad'); }
      else { R(g, 4, 4, 3, 1, '#16121f'); X(g, 5, 3, '#e3d9c6'); }
    } else if (o.vn === 'green') {
      const r = rp('#2f6b47'); R(g, 2, 5, 9, 11, r[2]); R(g, 2, 5, 1, 11, r[3]); R(g, 10, 5, 1, 11, r[1]); R(g, 1, 2, 11, 3, r[1]); R(g, 1, 2, 11, 1, r[3]); R(g, 3, 3, 7, 1, '#16121f'); R(g, 4, 8, 5, 5, '#e3d9c6'); X(g, 6, 9, r[2]); R(g, 5, 10, 3, 2, r[2]); R(g, 2, 15, 9, 1, r[0]);
    } else {
      const c = '#2c2a33'; R(g, 2, 4, 9, 12, c); for (let x = 3; x < 11; x += 2) R(g, x, 5, 1, 10, '#4a4856'); R(g, 1, 3, 11, 2, '#3a3844'); R(g, 1, 3, 11, 1, '#5a5866'); R(g, 3, 1, 7, 2, c); R(g, 5, 0, 3, 1, P.gold); R(g, 2, 9, 9, 1, P.goldD); R(g, 1, 15, 11, 1, '#16121f');
    }
  });
  D('recycling_bin', 13, 18, 6, 16, [-4, -3, 9, 3], { variants: ['blue', 'green'], label: 'recycling bin', shadow: { x: 1, y: 0, rx: 5, ry: 1.5 } }, (g, o) => {
    const r = rp(o.v ? '#3f9a5a' : '#3f74c9'); R(g, 2, 5, 9, 11, r[2]); R(g, 2, 5, 1, 11, r[3]); R(g, 10, 5, 1, 11, r[1]); R(g, 1, 2, 11, 3, r[3]); R(g, 1, 2, 11, 1, r[4]); R(g, 4, 3, 5, 1, '#16121f');
    X(g, 6, 8, '#fff'); R(g, 5, 9, 3, 1, '#fff'); X(g, 4, 11, '#fff'); X(g, 8, 11, '#fff'); R(g, 5, 12, 3, 1, '#fff'); R(g, 2, 15, 9, 1, r[0]); X(g, 3, 16, INK); X(g, 9, 16, INK);
  });
  D('bench', 30, 18, 15, 16, [-13, -6, 26, 6], { variants: ['wood', 'metal', 'metal_back', 'wood_back'], label: 'bench', shadow: { x: 1, y: 0, rx: 14, ry: 2 } }, (g, o) => {
    const metal = o.v === 1 || o.v === 2, back = o.v >= 2, c = metal ? '#3f6b5a' : '#a67444', r = rp(c), iron = '#2c2a33';
    if (!back) {
      for (let i = 0; i < 3; i++) { R(g, 2, 2 + i * 3, 26, 2, r[2]); R(g, 2, 2 + i * 3, 26, 1, r[3]); if (metal) for (let x = 3; x < 27; x += 2) X(g, x, 3 + i * 3, r[1]); }
      R(g, 2, 10, 26, 3, r[3]); R(g, 2, 11, 26, 1, r[2]); R(g, 2, 13, 26, 1, r[1]); R(g, 2, 10, 26, 1, r[4]);
      R(g, 1, 6, 2, 10, iron); R(g, 27, 6, 2, 10, iron); R(g, 1, 6, 3, 1, '#5a5866'); R(g, 26, 6, 3, 1, '#5a5866'); R(g, 14, 13, 2, 3, iron); X(g, 1, 16, iron); X(g, 28, 16, iron);
    } else {
      R(g, 2, 9, 26, 2, r[3]); for (let i = 0; i < 3; i++) { R(g, 2, 3 + i * 3, 26, 2, r[1]); R(g, 2, 3 + i * 3, 26, 1, r[2]); }
      R(g, 1, 2, 2, 14, iron); R(g, 27, 2, 2, 14, iron); R(g, 14, 2, 2, 12, iron); X(g, 1, 2, '#5a5866'); X(g, 27, 2, '#5a5866'); R(g, 2, 12, 26, 1, r[0]);
    }
  });
  function shelter(g, o, lit) {
    const st = '#5a6474', ad = o.c || '#7a4fd0';
    if (!lit) {
      R(g, 2, 9, 42, 20, 'rgba(140,196,220,0.36)'); for (let x = 2; x < 44; x += 10) L(g, x + 2, 12, x + 7, 22, 'rgba(255,255,255,0.3)');
      R(g, 2, 9, 42, 1, st); R(g, 2, 28, 42, 1, st); R(g, 16, 9, 1, 20, st); R(g, 30, 9, 1, 20, st);
      R(g, 4, 23, 24, 2, '#a67444'); R(g, 4, 23, 24, 1, '#c99a5e'); R(g, 5, 25, 1, 3, '#2c2a33'); R(g, 26, 25, 1, 3, '#2c2a33'); R(g, 4, 20, 24, 1, '#8a5a34');
      R(g, 1, 2, 44, 7, 'rgba(60,84,110,0.82)'); R(g, 1, 2, 44, 1, '#9aa6b6'); R(g, 1, 8, 44, 1, '#3a4252'); R(g, 0, 3, 1, 5, st); R(g, 45, 3, 1, 5, st); for (let x = 8; x < 44; x += 9) R(g, x, 3, 1, 5, 'rgba(154,166,182,0.5)');
      pole(g, 2, 9, 34, st, 2); pole(g, 42, 9, 34, st, 2); R(g, 5, 11, 7, 7, '#2b4a86'); R(g, 6, 12, 5, 3, '#e8f2ff'); X(g, 7, 16, '#e8f2ff'); X(g, 9, 16, '#e8f2ff');
      R(g, 31, 10, 12, 18, '#2c2a33');
    }
    R(g, 32, 11, 10, 16, lit ? ad : sh(ad, -0.15)); R(g, 32, 11, 10, 5, lit ? sh(ad, 0.35) : sh(ad, 0.1));
    const t = fit(o.text || 'ZAP!', 10, { sp: 0 }).slice(0, 3); T(g, t, 37 - Math.round(px.textW(t, { sp: 0 }) / 2), 12, '#fff', { sp: 0 }); px.circle(g, 37, 21, 2.6, lit ? '#fff4c8' : '#f6d960'); R(g, 33, 25, 8, 1, '#fff');
    if (lit) R(g, 4, 9, 24, 1, '#eaf4ff');
  }
  D('bus_shelter', 46, 36, 23, 34, [-21, -9, 42, 3], { label: 'bus shelter', tall: true, light: { x: 0, y: -2, r: 26, c: '#dfeaff' }, shadow: { x: 2, y: 0, rx: 22, ry: 3 }, sampleText: 'ZAP!' }, (g, o) => shelter(g, o, false), (g, o) => shelter(g, o, true));
  D('bus_stop_sign', 12, 32, 6, 30, [-1, -2, 3, 2], { label: 'bus stop sign' }, (g, o) => {
    pole(g, 5, 10, 30, '#8a96a8', 2); R(g, 4, 29, 4, 1, '#5a6474'); px.rrect(g, 1, 1, 10, 10, '#f4efe6', 1); px.rrect(g, 2, 2, 8, 8, '#2b4a86', 1); R(g, 3, 4, 6, 3, '#f4efe6'); R(g, 3, 5, 6, 1, '#8ab6e6'); X(g, 4, 8, '#f4efe6'); X(g, 7, 8, '#f4efe6');
    R(g, 3, 13, 6, 6, '#e3d9c6'); R(g, 4, 14, 4, 1, '#3b3a45'); R(g, 4, 16, 3, 1, '#3b3a45'); X(g, 4, 17, P.red);
  });
  function bike(g, x, y, c) {
    const ring = (cx) => { px.circle(g, cx, y + 6, 3.4, '#16121f'); px.circle(g, cx, y + 6, 2.2, 'rgba(0,0,0,0)'); g.clearRect(cx - 2, y + 4, 4, 4); X(g, cx, y + 6, '#8a96a8'); };
    ring(x + 3); ring(x + 11); L(g, x + 3, y + 6, x + 6, y + 2, c); L(g, x + 6, y + 2, x + 10, y + 2, c); L(g, x + 10, y + 2, x + 11, y + 6, c); L(g, x + 6, y + 2, x + 7, y + 6, c); L(g, x + 7, y + 6, x + 10, y + 2, sh(c, -0.2));
    R(g, x + 5, y + 1, 3, 1, '#16121f'); R(g, x + 10, y, 2, 1, '#16121f'); X(g, x + 10, y + 1, '#8a96a8');
  }
  D('bike_rack', 34, 20, 17, 18, [-15, -3, 30, 3], { variants: ['empty', 'bikes'], label: 'bike rack' }, (g, o) => {
    const s = '#9aa6b6';
    if (o.vn === 'bikes') { bike(g, 3, 5, P.red); bike(g, 18, 6, P.teal); }
    for (let i = 0; i < 4; i++) { const x = 3 + i * 8; R(g, x, 10, 1, 8, s); R(g, x + 4, 10, 1, 8, sh(s, -0.25)); R(g, x + 1, 9, 3, 1, s); X(g, x, 10, '#dfe6ee'); }
    R(g, 2, 17, 30, 1, '#5a6474');
  });
  D('newspaper_box', 34, 19, 17, 17, [-15, -4, 30, 4], { label: 'newspaper boxes', shadow: { x: 1, y: 0, rx: 15, ry: 2 } }, (g) => {
    [[P.red, 'VL'], ['#2b4a86', 'V6'], [P.amber, 'FR']].forEach(([c, t], i) => {
      const x = 2 + i * 10, r = rp(c);
      R(g, x + 1, 14, 1, 3, INK); R(g, x + 7, 14, 1, 3, INK); R(g, x, 2, 9, 12, r[2]); R(g, x, 2, 9, 2, r[3]); R(g, x, 2, 1, 12, r[3]); R(g, x + 8, 3, 1, 11, r[1]);
      R(g, x + 1, 5, 7, 5, '#16121f'); R(g, x + 2, 6, 5, 4, '#f4efe6'); R(g, x + 2, 6, 5, 1, '#3b3a45'); R(g, x + 3, 8, 3, 1, '#8a8a90'); X(g, x + 7, 11, '#c9d0d8'); T(g, t, x + 1, 11, '#fff', { sp: 0 }); if (i === 2) T(g, t, x + 1, 11, '#3b3a45', { sp: 0 });
    });
  });
  function booth(g, o, lit) {
    if (!lit) { R(g, 1, 4, 12, 26, '#2b4a86'); R(g, 1, 4, 1, 26, '#4a70b0'); R(g, 12, 4, 1, 26, '#1c3260'); R(g, 0, 29, 14, 2, '#22305a'); R(g, 1, 1, 12, 3, '#22305a'); R(g, 2, 0, 10, 1, '#3f74c9'); }
    R(g, 2, 8, 10, 20, lit ? 'rgba(255,240,190,0.55)' : '#6a94b8');
    if (!lit) { R(g, 2, 8, 10, 1, '#9cc4dc'); R(g, 6, 8, 1, 20, '#2b4a86'); R(g, 2, 17, 10, 1, '#2b4a86'); R(g, 8, 11, 3, 5, '#16121f'); X(g, 9, 12, '#c9d0d8'); L(g, 8, 16, 7, 21, '#16121f'); R(g, 3, 20, 2, 6, 'rgba(255,255,255,0.3)'); }
    R(g, 2, 2, 10, 2, lit ? '#fff6c8' : '#e8dca8'); R(g, 5, 2, 4, 1, '#22305a'); X(g, 4, 3, '#22305a'); X(g, 9, 3, '#22305a');
  }
  D('phone_booth', 14, 32, 7, 30, [-6, -5, 12, 5], { label: 'phone booth', light: { x: 0, y: 2, r: 18, c: '#ffe9b0' }, shadow: { x: 2, y: 0, rx: 7, ry: 2 } }, (g, o) => booth(g, o, false), (g, o) => booth(g, o, true));
  D('bollard', 6, 11, 3, 10, [-2, -2, 4, 2], { variants: ['steel', 'iron', 'yellow'], label: 'bollard' }, (g, o) => {
    const c = ['#8a96a8', '#2c2a33', P.amber][o.v], r = rp(c); R(g, 1, 2, 4, 8, r[2]); R(g, 1, 2, 1, 8, r[3]); R(g, 4, 2, 1, 8, r[1]); R(g, 2, 1, 2, 1, r[3]); R(g, 1, 4, 4, 1, o.v === 2 ? INK : r[4]); R(g, 0, 9, 6, 1, r[1]);
  });
  D('planter_bollard', 14, 14, 7, 12, [-5, -4, 10, 4], { seasonal: true, label: 'planter bollard' }, (g, o) => {
    box3(g, 2, 5, 10, 2, 6, '#8f8b83'); R(g, 3, 6, 8, 1, '#3a2a20');
    if (o.season === 3) { snow(g, 3, 5, 8); return; }
    blob(g, 7, 4, 4.5, 3.4, leaf('bush', o.season), o.seed, 4); if (o.season < 2) { X(g, 5, 3, P.pink); X(g, 9, 4, '#fff'); X(g, 7, 2, P.yellow); }
  });
  D('manhole_steam', 18, 34, 9, 30, null, { frames: 4, fps: 5, ol: false, label: 'steaming manhole' }, (g, o) => {
    px.ellipse(g, 9, 30, 6.5, 3, '#2e2c36'); px.ellipse(g, 9, 30, 5.2, 2.2, '#56545f'); for (let x = 5; x < 14; x += 2) X(g, x, 30, '#2e2c36'); X(g, 9, 29, '#2e2c36'); X(g, 9, 31, '#2e2c36');
    const rng = HC.RNG(77);
    for (let i = 0; i < 7; i++) {
      const ph = (i / 7 + o.frame / 4) % 1, y = 28 - ph * 26, x = 9 + Math.sin(ph * 5 + i) * (1 + ph * 4) + rng.fr(-1, 1), rr = 1.5 + ph * 3.2;
      px.circle(g, x, y, rr, 'rgba(236,240,248,' + (0.42 * (1 - ph)).toFixed(2) + ')');
    }
  });
  D('utility_box', 18, 23, 9, 21, [-8, -4, 16, 4], { variants: ['plain', 'stickers', 'tagged'], label: 'utility box', shadow: { x: 2, y: 0, rx: 9, ry: 2 } }, (g, o) => {
    const c = '#7a8a78'; box3(g, 1, 2, 16, 3, 16, c); R(g, 9, 6, 1, 14, sh(c, -0.25)); for (let y = 7; y < 11; y++) { R(g, 3, y, 4, 1, y % 2 ? sh(c, -0.3) : c); R(g, 11, y, 4, 1, y % 2 ? sh(c, -0.3) : c); } X(g, 8, 13, '#c9d0d8'); X(g, 10, 13, '#c9d0d8'); R(g, 0, 21, 18, 1, '#5a5a5e');
    R(g, 12, 15, 3, 3, P.amber); X(g, 13, 16, INK);
    if (o.vn === 'stickers') { R(g, 3, 13, 4, 3, '#f4efe6'); R(g, 3, 13, 4, 1, P.red); R(g, 4, 17, 3, 3, P.neonCyan); R(g, 11, 12, 3, 2, P.pink); X(g, 5, 18, INK); }
    if (o.vn === 'tagged') { L(g, 2, 17, 5, 12, P.neonPink); L(g, 5, 12, 7, 18, P.neonPink); L(g, 7, 18, 10, 13, P.neonPink); L(g, 10, 13, 15, 19, P.neonPink); R(g, 3, 19, 11, 1, '#fff'); }
  });
  D('power_pole', 40, 70, 20, 68, [-2, -2, 4, 3], { variants: ['plain', 'transformer'], label: 'power pole', wires: [[-16, -63], [-8, -63], [8, -63], [16, -63]], shadow: { x: 2, y: 0, rx: 4, ry: 1.5 } }, (g, o) => {
    const c = '#6b4a34', r = rp(c);
    pole(g, 19, 2, 68, c, 3); for (let y = 10; y < 66; y += 5) X(g, 20, y + (y % 3), r[1]); R(g, 18, 66, 5, 2, r[1]);
    R(g, 3, 7, 34, 2, r[2]); R(g, 3, 7, 34, 1, r[3]); L(g, 12, 9, 19, 14, r[1]); L(g, 28, 9, 21, 14, r[1]);
    for (const x of [4, 12, 28, 36]) { R(g, x - 1, 5, 2, 2, '#8ab0a0'); X(g, x - 1, 4, '#c8e0d4'); }
    R(g, 10, 18, 20, 2, r[2]); R(g, 10, 18, 20, 1, r[3]); for (const x of [11, 28]) { R(g, x, 16, 2, 2, '#c9d0d8'); }
    for (let y = 36; y < 62; y += 6) { X(g, 18, y, '#8a96a8'); X(g, 22, y + 3, '#8a96a8'); }
    R(g, 17, 44, 7, 5, '#e3d9c6'); R(g, 18, 45, 5, 1, P.red); R(g, 18, 47, 4, 1, '#3b3a45');
    if (o.vn === 'transformer') { const t = rp('#7f7e86'); R(g, 24, 22, 8, 13, t[2]); R(g, 24, 22, 2, 13, t[3]); R(g, 30, 22, 2, 13, t[1]); R(g, 24, 21, 8, 1, t[4]); R(g, 24, 34, 8, 1, t[0]); R(g, 22, 26, 2, 2, t[1]); R(g, 26, 19, 1, 2, '#c9d0d8'); R(g, 29, 19, 1, 2, '#c9d0d8'); L(g, 26, 19, 24, 10, INK); R(g, 26, 27, 4, 3, P.amber); X(g, 27, 28, INK); }
  });
  function clock(g, o, lit) {
    if (!lit) { const c = '#1f3a34'; pole(g, 8, 16, 44, c, 2); R(g, 6, 41, 6, 3, c); R(g, 5, 43, 8, 2, sh(c, -0.2)); R(g, 7, 22, 4, 1, P.gold); R(g, 7, 38, 4, 1, P.gold); px.circle(g, 9, 9, 7, c); px.circle(g, 9, 9, 6, P.gold); R(g, 8, 0, 2, 2, P.gold); R(g, 7, 15, 4, 2, c); }
    px.circle(g, 9, 9, 5, lit ? '#fff6dc' : '#f4efe6');
    for (const [x, y] of [[9, 5], [13, 9], [9, 13], [5, 9]]) X(g, x, y, '#3b3a45'); L(g, 9, 9, 9, 6, INK); L(g, 9, 9, 12, 10, INK); X(g, 9, 9, P.red);
  }
  D('street_clock', 18, 46, 9, 44, [-2, -2, 4, 2], { label: 'street clock', halo: { x: 0, y: -35, r: 9, c: '#fff0c8' } }, (g, o) => clock(g, o, false), (g, o) => clock(g, o, true));
  D('flagpole', 28, 62, 4, 60, [-1, -2, 3, 2], { frames: 3, fps: 4, label: 'flagpole', sampleC: '#22305a', sampleC2: '#ffb52e' }, (g, o) => {
    const c = o.c || '#22305a', c2 = o.c2 || '#ffb52e';
    pole(g, 3, 2, 60, '#b8c4d0', 2); R(g, 2, 58, 4, 2, '#6d7a8c'); R(g, 3, 0, 2, 2, P.gold);
    for (let x = 0; x < 20; x++) { const dy = Math.round(Math.sin(x * 0.45 + o.frame * 2.1) * (x / 9)); const dark = Math.sin(x * 0.45 + o.frame * 2.1 + 1) > 0.3; R(g, 5 + x, 3 + dy, 1, 12, dark ? sh(c, -0.18) : c); R(g, 5 + x, 8 + dy, 1, 2, dark ? sh(c2, -0.15) : c2); if (x > 6 && x < 12) { R(g, 5 + x, 6 + dy, 1, 6, c2); } if (x === 9) R(g, 5 + x, 5 + dy, 1, 8, c2); }
  });
  D('drinking_fountain', 10, 17, 5, 15, [-3, -3, 6, 3], { label: 'drinking fountain' }, (g) => {
    const r = rp('#7a8a80'); R(g, 3, 6, 4, 9, r[2]); R(g, 3, 6, 1, 9, r[3]); R(g, 6, 6, 1, 9, r[1]); R(g, 1, 3, 8, 3, r[3]); R(g, 2, 4, 6, 1, '#4a94bf'); X(g, 4, 4, '#cfeaff'); R(g, 2, 14, 6, 2, r[1]); X(g, 7, 2, '#c9d0d8'); X(g, 6, 1, '#cfeaff'); X(g, 5, 2, '#cfeaff');
  });
  D('parking_sign', 12, 30, 6, 28, [-1, -2, 3, 2], { variants: ['p', 'no', 'tow'], label: 'parking sign' }, (g, o) => {
    pole(g, 5, 11, 28, '#8a96a8', 2);
    if (o.v === 0) { px.rrect(g, 1, 1, 10, 10, '#2b4a86', 1); T(g, 'P', 4, 3, '#fff', { bold: true }); }
    else if (o.v === 1) { px.rrect(g, 1, 1, 10, 10, '#f4efe6', 1); px.circle(g, 6, 6, 4, P.red); px.circle(g, 6, 6, 2.8, '#f4efe6'); L(g, 3, 3, 8, 8, P.red); }
    else { px.rrect(g, 1, 1, 10, 10, P.red, 1); T(g, 'TOW', 1, 3, '#fff', { sp: 0 }); R(g, 3, 13, 6, 4, '#f4efe6'); R(g, 4, 14, 4, 1, '#3b3a45'); }
  });
  D('district_banner', 14, 48, 13, 46, null, { label: 'district banner', sampleC: '#e0509c', sampleText: 'GLO', ol: false }, (g, o) => {
    const c = o.c || '#5d86c9', r = rp(c);
    R(g, 1, 8, 12, 1, '#2c2a33'); R(g, 1, 31, 12, 1, '#2c2a33'); R(g, 1, 9, 10, 22, r[2]); R(g, 1, 9, 2, 22, r[3]); R(g, 9, 9, 2, 22, r[1]); R(g, 1, 9, 10, 2, r[4]); R(g, 1, 29, 10, 2, r[1]); R(g, 0, 9, 1, 22, INK); R(g, 11, 9, 1, 22, INK);
    const t = String(o.text || '').slice(0, 3); for (let i = 0; i < t.length; i++) T(g, t[i], 4, 12 + i * 6, '#fff');
    if (!t.length) { px.circle(g, 6, 20, 3, '#fff'); px.circle(g, 6, 20, 1.6, r[2]); }
  });
  /* metro: flat stair pit (drawn under entities) + upright walls/sign */
  D('metro_stairs', 46, 42, 23, 40, null, { flat: true, ol: false, label: 'metro stairs' }, (g) => {
    for (let i = 0; i < 6; i++) { const y = 14 + i * 4 + (i === 5 ? 0 : 0), t = i / 5, c = mix('#221f2e', '#a09c94', t * t); R(g, 8, y, 30, i === 5 ? 6 : 4, c); R(g, 8, y + (i === 5 ? 5 : 3), 30, 1, mix('#3a3648', '#d8d4c8', t)); }
    R(g, 8, 9, 30, 5, '#16121f'); px.dither(g, 8, 13, 30, 3, '#ffb52e', 0.2); R(g, 22, 16, 2, 20, '#8a96a8'); R(g, 23, 16, 1, 20, '#465063'); R(g, 8, 38, 30, 2, '#f6d960'); for (let x = 8; x < 38; x += 4) R(g, x, 38, 2, 2, '#3b3a45');
  });
  function metro(g, o, lit) {
    const c = '#6d7a8c';
    if (!lit) {
      R(g, 5, 6, 36, 3, sh(c, 0.3)); R(g, 5, 9, 36, 5, c); R(g, 5, 13, 36, 1, sh(c, -0.3)); R(g, 8, 10, 30, 2, '#16121f');
      for (const x of [5, 38]) { R(g, x, 6, 3, 27, sh(c, 0.3)); R(g, x, 6, 1, 27, '#dfe6ee'); R(g, x, 33, 3, 7, c); R(g, x + 2, 33, 1, 7, sh(c, -0.3)); R(g, x, 39, 3, 1, sh(c, -0.4)); R(g, x, 35, 3, 1, P.amber); }
      pole(g, 42, 12, 40, '#3a4252', 2); R(g, 41, 38, 4, 2, '#22305a');
    }
    R(g, 9, 10, 14, 2, lit ? P.neonAmber : '#d8962a'); R(g, 23, 10, 14, 2, lit ? P.neonCyan : '#2fb0b8');
    px.circle(g, 43, 6, 4.6, lit ? '#fff' : '#f4efe6'); px.circle(g, 43, 6, 3.6, lit ? '#ffc247' : P.amber); T(g, 'M', 42, 4, INK);
    if (lit) px.dither(g, 9, 14, 28, 4, '#ffb52e', 0.3);
  }
  D('metro_entrance', 48, 42, 23, 40, [-18, -34, 36, 26], { label: 'metro entrance', under: 'metro_stairs', enter: { x: -15, y: -8, w: 30, h: 8 }, solids: [[-18, -8, 3, 8], [15, -8, 3, 8], [18, -3, 5, 3]], light: { x: 0, y: -14, r: 26, c: '#ffcf8a' }, halo: { x: 20, y: -34, r: 9, c: '#ffc247' } }, (g, o) => metro(g, o, false), (g, o) => metro(g, o, true));
  D('taxi_stand_sign', 20, 32, 10, 30, [-1, -2, 3, 2], { label: 'taxi stand' }, (g) => {
    pole(g, 9, 10, 30, '#8a96a8', 2); px.rrect(g, 1, 1, 18, 9, INK, 1); px.rrect(g, 2, 2, 16, 7, P.amber, 1); T(g, 'TAXI', 3, 3, INK); for (let x = 2; x < 18; x += 2) X(g, x, 10, x % 4 ? INK : P.amber);
  });
  function atm(g, o, lit) {
    const c = o.c || '#2c5aa0', r = rp(c);
    if (!lit) { R(g, 1, 4, 14, 22, r[2]); R(g, 1, 4, 1, 22, r[3]); R(g, 14, 4, 1, 22, r[1]); R(g, 0, 25, 16, 2, r[0]); R(g, 1, 1, 14, 3, r[1]); R(g, 3, 15, 10, 5, '#c9d0d8'); for (let y = 16; y < 19; y++) for (let x = 4; x < 10; x += 2) X(g, x, y, '#465063'); R(g, 11, 16, 1, 3, P.green); R(g, 3, 21, 10, 1, INK); R(g, 4, 22, 6, 1, '#f4efe6'); }
    R(g, 3, 7, 10, 7, lit ? '#8af0ff' : '#3fb6c2'); R(g, 4, 8, 5, 1, '#fff'); R(g, 4, 10, 7, 1, lit ? '#fff' : '#bfeff4'); R(g, 4, 12, 3, 1, lit ? '#fff' : '#bfeff4');
    R(g, 2, 2, 12, 2, lit ? '#fff6c8' : '#e3d9c6'); T(g, 'ATM', 3, 0, lit ? '#fff' : '#fff', { sp: 0 });
  }
  D('atm_kiosk', 16, 28, 8, 26, [-7, -4, 14, 4], { label: 'ATM', light: { x: 0, y: 2, r: 16, c: '#8af0ff' }, shadow: { x: 2, y: 0, rx: 8, ry: 2 } }, (g, o) => atm(g, o, false), (g, o) => atm(g, o, true));
  function vend(g, o, lit) {
    const c = [P.red, '#3f74c9', '#6b4a34'][o.v], r = rp(c), cans = [[P.neonLime, P.amber, P.red, P.cyan], [P.amber, P.orange, P.pink, P.lime], ['#f4efe6', '#c99a5e', '#f4efe6', '#8a5a34']][o.v];
    if (!lit) { R(g, 1, 2, 14, 24, r[2]); R(g, 1, 2, 1, 24, r[3]); R(g, 14, 2, 1, 24, r[1]); R(g, 1, 2, 14, 1, r[4]); R(g, 0, 25, 16, 2, r[0]); R(g, 3, 21, 8, 3, INK); R(g, 12, 9, 2, 6, '#c9d0d8'); X(g, 12, 10, P.green); X(g, 12, 13, INK); T(g, ['ZAP', 'YUM', 'JOE'][o.v], 3, 3, '#fff', { sp: 0 }); }
    R(g, 2, 9, 9, 11, lit ? '#eaf8ff' : '#b8d4e0');
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) { R(g, 3 + i * 2, 10 + row * 3 + (lit ? 0 : 0), 1, 2, cans[(i + row) % 4]); }
    for (let row = 0; row < 3; row++) R(g, 2, 12 + row * 3, 9, 1, lit ? '#9ab4c0' : '#6d7a8c');
  }
  D('vending_street', 16, 28, 8, 26, [-7, -4, 14, 4], { variants: ['drinks', 'snacks', 'coffee'], label: 'vending machine', light: { x: 0, y: 2, r: 16, c: '#eaf8ff' }, shadow: { x: 2, y: 0, rx: 8, ry: 2 } }, (g, o) => vend(g, o, false), (g, o) => vend(g, o, true));
  function bboard(g, o, lit) {
    const c = o.c || '#d1423f', c2 = o.c2 || '#f6d960', parts = String(o.text || 'BUN BARON').split('|');
    if (!lit) { pole(g, 8, 28, 44, '#5a6474', 3); pole(g, 41, 28, 44, '#5a6474', 3); L(g, 10, 30, 20, 40, '#465063'); L(g, 42, 30, 32, 40, '#465063'); R(g, 0, 1, 52, 28, '#2c2a33'); R(g, 0, 1, 52, 1, '#5a5866'); R(g, 2, 29, 48, 2, '#465063'); for (let x = 3; x < 50; x += 6) X(g, x, 30, '#8a96a8'); for (const x of [10, 26, 42]) { R(g, x - 1, 0, 3, 1, '#8a96a8'); } }
    const x0 = 2, y0 = 3, w = 48, hh = 24;
    R(g, x0, y0, w, hh, c);
    const big = (t, y, col, sc) => { const o2 = { scale: sc, bold: sc === 1 }; while (sc > 1 && px.textW(t, o2) > w - 4) { o2.scale = --sc; o2.bold = sc === 1; } t = fit(t, w - 4, o2); px.textC(g, t, x0 + w / 2, y, col, Object.assign({ shadow: sh(c, -0.45) }, o2)); return o2.scale; };
    if (o.v === 0) { R(g, x0, y0 + hh - 6, w, 6, c2); R(g, x0, y0 + hh - 7, w, 1, sh(c, -0.3)); big(parts[0], y0 + 4, '#fff', 2); if (parts[1]) px.textC(g, fit(parts[1], w - 4), x0 + w / 2, y0 + hh - 5, sh(c, -0.5)); else for (let x = x0 + 3; x < x0 + w - 2; x += 5) R(g, x, y0 + hh - 4, 3, 2, sh(c2, -0.25)); }
    else if (o.v === 1) { for (let y = 0; y < hh; y++) R(g, x0 + w - 20 + Math.round(y * 0.5) - 6, y0 + y, 26 - Math.round(y * 0.5), 1, c2); px.circle(g, x0 + w - 10, y0 + 12, 7, '#fff'); px.circle(g, x0 + w - 10, y0 + 12, 5, c); px.circle(g, x0 + w - 11, y0 + 11, 2, c2); const t = fit(parts[0], 30); T(g, t, x0 + 3, y0 + 5, '#fff', { shadow: sh(c, -0.45), bold: px.textW(t, { bold: true }) < 30 }); if (parts[1]) T(g, fit(parts[1], 28), x0 + 3, y0 + 14, c2); else { R(g, x0 + 3, y0 + 14, 18, 1, c2); R(g, x0 + 3, y0 + 17, 12, 1, c2); } }
    else { R(g, x0, y0, w, hh, c2); R(g, x0 + 2, y0 + 2, w - 4, hh - 4, c); for (let a = 0; a < 12; a++) L(g, x0 + w / 2, y0 + hh / 2, x0 + w / 2 + Math.cos(a * 0.524) * 30, y0 + hh / 2 + Math.sin(a * 0.524) * 16, sh(c, a % 2 ? 0.14 : -0.1)); R(g, x0, y0, w, 2, c2); R(g, x0, y0 + hh - 2, w, 2, c2); R(g, x0, y0, 2, hh, c2); R(g, x0 + w - 2, y0, 2, hh, c2); const s = big(parts[0], y0 + (parts[1] ? 4 : 7), '#fff', 2); if (parts[1]) px.textC(g, fit(parts[1], w - 6), x0 + w / 2, y0 + 16, c2); }
    if (lit) { g.globalCompositeOperation = 'destination-in'; g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(0, 0, 52, 46); g.globalCompositeOperation = 'source-over'; for (const x of [10, 26, 42]) R(g, x - 1, 1, 3, 1, '#fff6c8'); }
  }
  D('billboard_small', 52, 46, 26, 44, [-19, -3, 38, 3], { variants: 3, label: 'billboard', tall: true, sampleText: 'BUN BARON|EAT LIKE ROYALTY', light: { x: 0, y: -4, r: 30, c: '#fff0d0' }, shadow: { x: 3, y: 0, rx: 22, ry: 2.5 } }, (g, o) => bboard(g, o, false), (g, o) => bboard(g, o, true));
  D('poster_wall', 36, 24, 18, 22, [-17, -3, 34, 3], { variants: 2, label: 'poster hoarding' }, (g, o) => {
    const rng = HC.RNG(o.seed + 31); R(g, 1, 2, 34, 20, '#a67444'); for (let x = 1; x < 35; x += 9) R(g, x, 2, 1, 20, '#8a5a34'); R(g, 1, 2, 34, 1, '#c99a5e'); R(g, 3, 21, 2, 2, '#4a3226'); R(g, 31, 21, 2, 2, '#4a3226');
    const cols = [P.neonPink, P.amber, P.cyan, '#f4efe6', P.violet, P.red, P.lime];
    for (let i = 0; i < 5; i++) { const x = 2 + i * 7 + rng.r(-1, 0), y = 3 + rng.r(0, 3), c = cols[(i * 3 + o.v * 2) % cols.length], hh = rng.r(11, 15); R(g, x, y, 6, hh, c); R(g, x, y, 6, 1, sh(c, 0.3)); px.circle(g, x + 3, y + 4, 1.8, sh(c, -0.5)); R(g, x + 1, y + 8, 4, 1, INK); R(g, x + 1, y + 10, 3, 1, INK); if (rng.chance(0.4)) { g.clearRect(x + 4, y + hh - 3, 2, 3); R(g, x + 4, y + hh - 3, 2, 3, '#a67444'); } }
    if (o.v) { L(g, 4, 18, 12, 9, '#fff'); L(g, 12, 9, 16, 17, '#fff'); L(g, 16, 17, 24, 8, '#fff'); }
  });
  D('sandwich_board', 20, 19, 10, 17, [-7, -3, 14, 3], { variants: ['chalk', 'white'], label: 'sandwich board', sampleText: 'OPEN|CAFE' }, (g, o) => {
    const parts = String(o.text || 'OPEN').split(/[| ]/), bg = o.v ? '#f4efe6' : '#23312c', fg = o.v ? P.red : '#f4efe6';
    R(g, 2, 1, 16, 15, '#a67444'); R(g, 2, 1, 16, 1, '#c99a5e'); R(g, 3, 2, 14, 13, bg); R(g, 2, 16, 2, 2, '#6b4a34'); R(g, 16, 16, 2, 2, '#6b4a34');
    px.textC(g, fit(parts[0], 14, { sp: 0 }), 10, 3, fg, { sp: parts[0].length > 3 ? 0 : 1 }); if (parts[1]) px.textC(g, fit(parts[1], 14, { sp: 0 }), 10, 9, o.v ? '#3b3a45' : P.amber, { sp: parts[1].length > 3 ? 0 : 1 }); else { R(g, 5, 10, 10, 1, P.amber); R(g, 6, 12, 7, 1, fg); }
  });
  function parasol(g, cx, top, c, c2) {
    c = c || P.red; c2 = c2 || '#f4efe6';
    for (let y = 0; y < 11; y++) { const hw = Math.round(14 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 10) / 10.5, 2)))); for (let x = -hw; x < hw; x++) { const seg = Math.floor((x + 14) / (28 / 6)), col = seg % 2 ? c2 : c, sd = x > hw * 0.35 ? -0.2 : x < -hw * 0.4 ? 0.18 : 0; X(g, cx + x, top + y, sh(col, sd)); } }
    for (let s = 0; s < 6; s++) { const x = cx - 14 + s * (28 / 6); px.ellipse(g, x + 2.3, top + 11, 2.3, 1.4, s % 2 ? sh(c2, -0.12) : sh(c, -0.12)); }
    X(g, cx, top - 1, INK); R(g, cx - 1, top, 2, 1, sh(c, -0.3));
  }
  D('cafe_table', 30, 42, 15, 38, [-5, -5, 10, 5], { variants: ['plain', 'parasol'], label: 'café table', sampleC: '#2f9c95', shadow: { x: 1, y: 0, rx: 12, ry: 3 } }, (g, o) => {
    const ch = '#2c2a33', seat = o.c2 || '#c99a5e';
    for (const s of [-1, 1]) { const x = 15 + s * 10; R(g, x - 2, 30, 4, 3, seat); R(g, x - 2, 30, 4, 1, sh(seat, 0.3)); R(g, x - 2, 33, 1, 4, ch); R(g, x + 1, 33, 1, 4, ch); R(g, x + (s < 0 ? -2 : 1), 23, 1, 8, ch); R(g, x - 2, 23, 4, 1, ch); R(g, x - 2, 26, 4, 1, ch); }
    R(g, 14, 31, 2, 6, '#5a6474'); R(g, 12, 37, 6, 1, '#465063'); px.ellipse(g, 15, 29.5, 6.5, 3, '#c9d0d8'); px.ellipse(g, 14.5, 29, 5.5, 2.2, '#f4efe6'); R(g, 10, 31, 11, 1, '#8a96a8');
    R(g, 12, 27, 2, 2, '#fff'); X(g, 12, 27, '#6b4526'); X(g, 17, 28, P.red); X(g, 17, 27, '#3f9a5a');
    if (o.vn === 'parasol') { pole(g, 15, 12, 29, '#e3d9c6', 1); parasol(g, 15, 2, o.c, null); }
  });
  D('cafe_parasol', 30, 40, 15, 38, [-2, -2, 4, 2], { variants: ['striped', 'solid'], label: 'parasol', sampleC: '#d1423f', shadow: { x: 2, y: 0, rx: 12, ry: 3 } }, (g, o) => {
    px.ellipse(g, 15, 37, 4, 1.6, '#5a6474'); R(g, 12, 35, 6, 2, '#6d7a8c'); pole(g, 14, 12, 36, '#e3d9c6', 2); parasol(g, 15, 2, o.c, o.vn === 'solid' ? sh(o.c || P.red, 0.12) : null);
  });
  function heater(g, o, lit) {
    if (!lit) { const s = '#8a96a8'; R(g, 3, 26, 6, 6, s); R(g, 3, 26, 1, 6, '#dfe6ee'); R(g, 8, 26, 1, 6, '#465063'); R(g, 2, 31, 8, 1, '#465063'); pole(g, 5, 10, 26, s, 2); px.ellipse(g, 6, 3, 5.5, 2, '#b8c4d0'); R(g, 1, 3, 10, 1, '#6d7a8c'); R(g, 4, 5, 4, 1, '#465063'); }
    R(g, 4, 6, 4, 4, lit ? '#ffb052' : '#c9662e'); R(g, 5, 7, 2, 2, lit ? '#fff0b0' : '#e2903a'); for (let y = 6; y < 10; y += 2) X(g, 4, y, lit ? '#ff7a2e' : '#8a3a1e');
  }
  D('heater_lamp', 12, 34, 6, 32, [-3, -3, 6, 3], { label: 'patio heater', light: { x: 0, y: 0, r: 24, c: '#ffb070' }, halo: { x: 0, y: -24, r: 8, c: '#ff9a4a' } }, (g, o) => heater(g, o, false), (g, o) => heater(g, o, true));
  function strLights(g, o, lit, lantern) {
    const cols = lantern ? ['#ff5a4a', P.gold] : ['#fff0b0', P.neonPink, P.neonCyan, '#fff0b0', P.neonAmber];
    if (!lit) { pole(g, 3, 4, 28, '#3a3844', 1); pole(g, 35, 4, 28, '#3a3844', 1); X(g, 3, 28, INK); X(g, 35, 28, INK); }
    for (let x = 3; x <= 35; x++) { const t = (x - 3) / 32, y = Math.round(4 + Math.sin(t * Math.PI) * 6); if (!lit) X(g, x, y, '#3a3844'); if ((x - 3) % (lantern ? 6 : 4) === 2) { const i = Math.floor((x - 3) / (lantern ? 6 : 4)), c = cols[i % cols.length], on = lantern || (i + o.frame) % 2 === 0;
      if (lantern) { if (!lit) { R(g, x - 1, y + 1, 3, 1, P.goldD); R(g, x - 1, y + 5, 3, 1, P.goldD); X(g, x, y + 6, P.gold); } R(g, x - 1, y + 2, 3, 3, lit ? (i % 2 ? '#ffd27a' : '#ff8a6a') : (i % 2 ? '#d8a23a' : '#c9443a')); if (lit) X(g, x, y + 3, '#fff6c8'); }
      else if (lit) { if (on) { R(g, x, y + 1, 1, 2, c); } } else R(g, x, y + 1, 1, 2, on ? c : sh(c, -0.4)); } }
  }
  D('string_lights', 40, 30, 20, 28, null, { frames: 2, fps: 2, tile: 32, ol: false, label: 'string lights', light: { x: 0, y: -4, r: 26, c: '#ffe2a8' } }, (g, o) => strLights(g, o, false, false), (g, o) => strLights(g, o, true, false));
  D('lantern_string', 40, 30, 20, 28, null, { tile: 32, ol: false, label: 'lantern string', light: { x: 0, y: -4, r: 28, c: '#ffb070' } }, (g, o) => strLights(g, o, false, true), (g, o) => strLights(g, o, true, true));
  function neonArrow(g, o, lit) {
    const c = o.c || P.neonPink, f = o.frame;
    if (!lit) { pole(g, 8, 24, 34, '#3a3844', 2); R(g, 6, 33, 6, 1, '#2c2a33'); R(g, 1, 1, 16, 23, '#1f1d27'); R(g, 1, 1, 16, 1, '#4a4856'); }
    const pts = [[9, 3], [9, 6], [9, 9], [9, 12], [9, 15], [5, 13], [13, 13], [6, 16], [12, 16], [7, 18], [11, 18], [9, 20]];
    pts.forEach(([x, y], i) => { const stage = i < 5 ? i : i < 7 ? 4 : 5; const on = (stage + 6 - f * 2) % 6 < 4; R(g, x - 1, y, 2, 2, lit ? (on ? c : 'rgba(0,0,0,0)') : on ? c : sh(c, -0.55)); if (lit && on) X(g, x - 1, y, '#fff'); });
    for (const [x, y] of [[2, 2], [15, 2], [2, 22], [15, 22]]) X(g, x, y, lit ? P.neonAmber : '#8a6a2e');
  }
  D('neon_arrow', 18, 36, 9, 34, [-1, -2, 3, 2], { frames: 3, fps: 5, label: 'neon arrow', halo: { x: 0, y: -22, r: 12, c: '#ff4fa3' }, light: { x: 0, y: 2, r: 20, c: '#ff8ac4' } }, (g, o) => neonArrow(g, o, false), (g, o) => neonArrow(g, o, true));
  D('velvet_stanchion', 17, 16, 2, 14, [-2, -2, 16, 2], { variants: ['rope', 'end'], tile: 16, label: 'velvet rope' }, (g, o) => {
    if (o.vn === 'rope') for (let x = 3; x < 17; x++) { const y = Math.round(4 + Math.sin(((x - 2) / 16) * Math.PI) * 4); X(g, x, y, '#b0283a'); X(g, x, y + 1, '#7a1a2a'); }
    pole(g, 1, 3, 14, P.gold, 2); R(g, 0, 13, 4, 2, P.goldD); R(g, 0, 13, 4, 1, P.gold); px.circle(g, 2, 2, 1.6, P.gold); X(g, 1, 1, '#fff6c8');
  });
  D('red_carpet', 16, 16, 8, 16, null, { flat: true, ol: false, tile: 16, label: 'red carpet' }, (g) => {
    R(g, 0, 0, 16, 16, '#a3202e'); px.speckle(g, 0, 0, 16, 16, '#b82e3c', 0.3, 5); px.speckle(g, 0, 0, 16, 16, '#8a1826', 0.15, 8); R(g, 1, 0, 1, 16, P.gold); R(g, 14, 0, 1, 16, P.goldD); R(g, 0, 0, 1, 16, '#7a1522'); R(g, 15, 0, 1, 16, '#7a1522');
  });
  D('statue_founder', 30, 54, 15, 52, [-9, -8, 18, 8], { label: 'founder statue', tall: true, shadow: { x: 3, y: 0, rx: 13, ry: 3 } }, (g) => {
    box3(g, 5, 34, 20, 4, 14, '#9a968f'); R(g, 4, 49, 22, 3, '#7f7c76'); R(g, 4, 49, 22, 1, '#b8b4aa'); R(g, 9, 41, 12, 5, P.goldD); R(g, 10, 42, 10, 1, P.gold); R(g, 11, 44, 8, 1, '#6b4a1e'); px.speckle(g, 5, 38, 20, 11, '#8a867e', 0.12, 2);
    const b = '#6f8f7a', r = rp(b);
    R(g, 11, 30, 3, 5, r[1]); R(g, 16, 30, 3, 5, r[1]); R(g, 10, 34, 5, 1, r[0]); R(g, 16, 34, 4, 1, r[0]);
    R(g, 10, 15, 10, 16, r[2]); R(g, 10, 15, 3, 16, r[3]); R(g, 17, 15, 3, 16, r[1]); R(g, 9, 26, 12, 5, r[2]); R(g, 9, 26, 2, 5, r[3]); R(g, 19, 27, 2, 4, r[1]); R(g, 14, 16, 1, 14, r[1]);
    R(g, 12, 8, 6, 7, r[3]); R(g, 16, 9, 2, 6, r[2]); X(g, 13, 11, r[0]); X(g, 16, 11, r[0]); R(g, 13, 13, 3, 2, r[1]);
    R(g, 10, 6, 10, 2, r[1]); R(g, 12, 3, 6, 3, r[2]); R(g, 12, 3, 6, 1, r[3]);
    L(g, 20, 17, 25, 11, r[2]); L(g, 21, 17, 26, 11, r[1]); R(g, 24, 8, 3, 3, r[3]);
    R(g, 6, 20, 5, 6, r[2]); R(g, 6, 20, 5, 1, r[4]); R(g, 6, 20, 1, 6, r[3]); R(g, 8, 17, 2, 4, r[2]);
    X(g, 12, 4, '#cfe8d8'); X(g, 11, 16, '#cfe8d8'); X(g, 13, 20, '#a8d0b8'); X(g, 18, 24, '#4a6a5a');
  });
  function fountainBase(g, cx, cy, rx, ry, rimH, stone, f) {
    const s = rp(stone);
    px.ellipse(g, cx, cy + rimH, rx, ry, s[1]); px.ellipse(g, cx, cy, rx, ry, s[3]); px.ellipse(g, cx, cy + 1, rx - 2.5, ry - 2, s[0]); px.ellipse(g, cx, cy + 2, rx - 3, ry - 2.6, P.water);
    px.ellipse(g, cx - 1, cy + 1.5, rx - 5, ry - 4, P.waterL); px.ellipse(g, cx + 1, cy + 3, rx - 6, ry - 4.6, P.water);
    for (let x = -rx + 2; x < rx - 1; x += 5) X(g, cx + x, cy + rimH + Math.round(ry * Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx)))) - 1, s[0]);
    const rng = HC.RNG(5 + f * 13); for (let i = 0; i < rx * 0.9; i++) { const a = rng.f() * 6.283, d = Math.sqrt(rng.f()); X(g, cx + Math.cos(a) * d * (rx - 5), cy + 2 + Math.sin(a) * d * (ry - 4), rng.chance(0.5) ? '#cfeaff' : P.waterD); }
    for (let k = 0; k < 2; k++) { const rr = ((f + k * 2) % 4) / 4, ex = (rx - 6) * (0.3 + rr * 0.7), ey = (ry - 5) * (0.3 + rr * 0.7); for (let a = 0; a < 6.283; a += 0.5) X(g, cx + Math.cos(a) * ex, cy + 2 + Math.sin(a) * ey, 'rgba(207,234,255,' + (0.7 * (1 - rr)).toFixed(2) + ')'); }
  }
  D('fountain', 50, 58, 25, 55, [-23, -30, 46, 28], { frames: 4, fps: 6, label: 'plaza fountain', tall: true, solids: [[-16, -36, 32, 36]] }, (g, o) => {
    const f = o.frame, st = '#a8a49c', s = rp(st);
    fountainBase(g, 25, 36, 23, 15, 5, st, f);
    R(g, 23, 20, 4, 18, s[2]); R(g, 23, 20, 1, 18, s[3]); R(g, 26, 20, 1, 18, s[1]); px.ellipse(g, 25, 37, 4, 2, s[1]);
    px.ellipse(g, 25, 21, 8, 3, s[1]); px.ellipse(g, 25, 20, 8, 2.6, s[3]); px.ellipse(g, 25, 20.5, 6, 1.6, P.waterL);
    R(g, 24, 12, 2, 8, s[2]); px.ellipse(g, 25, 12, 4, 1.6, s[3]); px.ellipse(g, 25, 12, 2.5, 0.8, P.waterL);
    for (let i = 0; i < 5; i++) X(g, 25 + ((i + f) % 2) - 1 + (i % 2), 3 + i * 2 + (f % 2), i % 2 ? '#cfeaff' : '#fff');
    X(g, 24, 2 + (f % 2), '#fff'); X(g, 25, 1 + ((f + 1) % 2), '#eaf6ff');
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const y = 21 + i * 2, x = 25 + sx * (8 + Math.round(i * 0.5)); if ((i + f) % 2 === 0) X(g, x, y, '#cfeaff'); else X(g, x, y, 'rgba(207,234,255,0.45)'); }
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) if ((i + f) % 2) X(g, 25 + sx * (4 + i), 14 + i * 2, '#eaf6ff');
  });
  D('monument_anchor', 30, 38, 15, 36, [-10, -6, 20, 6], { label: 'anchor monument', tall: true, shadow: { x: 3, y: 0, rx: 13, ry: 3 } }, (g) => {
    box3(g, 4, 26, 22, 3, 7, '#8f8b83'); R(g, 9, 31, 12, 3, P.goldD); R(g, 10, 32, 10, 1, P.gold);
    const c = '#3a4252', r = rp(c);
    R(g, 14, 6, 3, 20, r[2]); R(g, 14, 6, 1, 20, r[3]); R(g, 9, 9, 13, 2, r[2]); R(g, 9, 9, 13, 1, r[3]); px.circle(g, 15.5, 4, 2.6, r[2]); g.clearRect(15, 3, 1, 2); X(g, 14, 2, r[4]);
    for (let a = 0.25; a < 2.9; a += 0.14) { const x = 15.5 + Math.cos(a) * 9, y = 17 + Math.sin(a) * 9; R(g, x, y, 2, 2, r[2]); X(g, x, y, r[3]); }
    L(g, 5, 16, 7, 20, r[2]); L(g, 4, 20, 9, 17, r[2]); L(g, 26, 16, 24, 20, r[1]); L(g, 27, 20, 22, 17, r[1]);
    for (let i = 0; i < 8; i++) { const x = 17 + i, y = 6 + Math.round(Math.sin(i * 0.7) * 2 + i * 2.6); R(g, x, y, 2, 2, i % 2 ? '#6d7a8c' : '#8a96a8'); }
  });
  D('sculpture_modern', 30, 50, 15, 48, [-8, -6, 16, 6], { variants: 2, label: 'modern sculpture', tall: true, shadow: { x: 3, y: 0, rx: 12, ry: 3 } }, (g, o) => {
    box3(g, 6, 40, 18, 3, 6, '#3b3a45'); const c = o.v ? '#c9662e' : '#b8c4d0', r = rp(c);
    if (o.v === 0) {
      for (let i = 0; i < 34; i++) { const t = i / 34, x = 15 + Math.sin(t * 5.2) * (9 - t * 4), w = 4 + Math.round(Math.cos(t * 5.2) * 2.4), y = 40 - i; R(g, x - w / 2, y, Math.max(2, w), 1, Math.cos(t * 5.2) > 0 ? r[3] : r[1]); X(g, x - w / 2, y, r[4]); X(g, x + w / 2 - 1, y, r[0]); }
      px.circle(g, 16, 5, 3.4, r[3]); px.circle(g, 15, 4, 1.6, '#fff'); X(g, 18, 7, r[1]);
    } else {
      const cube = (x, y, s, k) => { R(g, x, y, s, s, r[2]); R(g, x, y, s, 2, r[3]); R(g, x + s - 2, y + 2, 2, s - 2, r[1]); R(g, x, y, 1, s, r[4]); if (k) R(g, x + 2, y + 4, s - 5, s - 6, r[1]); };
      cube(8, 28, 12, 1); cube(13, 17, 10, 0); cube(7, 8, 9, 1); cube(15, 2, 7, 0);
    }
  });
