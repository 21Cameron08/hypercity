/* HYPERCITY — workplace & service fixture sprites (offices, banks, industry, garages, medical, gym,
   school, police, apartment-building common areas). Registers kinds through HC.art.defFurn.
   Three-quarter oblique: every object shows its TOP and its FRONT (south) face; light from top-left.

   Notes for callers
   - o.v picks a variant (int, or one of the names listed next to each kind).
   - o.c / o.c2 recolour the main / accent material where it makes sense.
   - door_inner (v 'apt') and locker print o.item as the number plate if given.
   - forklift: rot 0 = side view forks east, 3 = side view forks west, 1 = 1x2 facing south, 2 = 1x2 facing north.
   - hospital_bed: rot 0 head north, 3 head south, 1 = 2x1 head west, 2 = 2x1 head east.
   - waiting_chairs: rot 0 faces south, 3 faces north, 1/2 = 1x3 row facing west/east.
   - barber_chair: rot 0 faces south, 3 faces north (toward a wall mirror), 1/2 side views. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, art = HC.art, P = px.PAL;
  const S = px.shade, R = px.rect, PX = px.pix, HL = px.hline, VL = px.vline, MIX = px.mix;
  const INK = P.ink, SH = 'rgba(12,8,24,0.30)';
  const D = (k, def) => art.defFurn(k, def);
  function vi(o, names) { const v = o.v; if (typeof v === 'string') { const i = names.indexOf(v); return i < 0 ? 0 : i; } const n = names.length; return (((v | 0) % n) + n) % n; }
  const rnd = (a, b, c) => HC.rand01(a, b, c);

  /* ---- shared shapes ---- */
  /* solid 3/4 box. yb = y just below the front face. dp = depth of top surface, ht = height of front face */
  function box(g, x, yb, w, dp, ht, col, top, ol) {
    ol = ol || S(col, -0.62); top = top || S(col, 0.22);
    const yt = yb - ht - dp;
    R(g, x, yt, w, dp + ht, ol);
    if (dp > 1) { R(g, x + 1, yt + 1, w - 2, dp - 1, top); HL(g, x + 1, yt + 1, w - 2, S(top, 0.3)); }
    R(g, x + 1, yb - ht, w - 2, ht - 1, col);
    HL(g, x + 1, yb - ht, w - 2, S(col, 0.3));
    if (ht > 4) HL(g, x + 1, yb - 2, w - 2, S(col, -0.22));
    if (ht > 3) VL(g, x + w - 2, yb - ht + 1, ht - 2, S(col, -0.18));
  }
  /* table: slab `th` thick at height ht, legs, shadow underneath */
  function table(g, x, yb, w, dp, ht, col, legc, th) {
    th = th || 3; legc = legc || S(col, -0.45);
    R(g, x + 2, yb - ht + th, w - 4, ht - th, 'rgba(12,8,24,0.34)');
    R(g, x + 1, yb - ht + th, 2, ht - th, legc); R(g, x + w - 3, yb - ht + th, 2, ht - th, legc);
    VL(g, x + 1, yb - ht + th, ht - th, S(legc, 0.25)); VL(g, x + w - 3, yb - ht + th, ht - th, S(legc, 0.25));
    box(g, x, yb - ht + th, w, dp, th, col);
  }
  /* monitor bezel + dark panel; content drawn by scr() */
  function mon(g, x, y, w, h) { R(g, x, y, w, h, '#15161d'); R(g, x + 1, y + 1, w - 2, h - 2, '#22344a'); }
  /* emissive screen content (used in both draw + glow) */
  function scr(g, x, y, w, h, kind, seed, f) {
    seed = seed | 0; f = f | 0;
    if (kind === 'chart') {
      R(g, x, y, w, h, '#0c2a2e'); let yy = y + h - 2;
      for (let i = 0; i < w; i++) { const r = rnd(i + f * 3, seed, 7); yy += r < 0.4 ? -1 : r > 0.75 ? 1 : 0; yy = HC.clamp(yy, y, y + h - 1); PX(g, x + i, yy, rnd(seed, f, 3) < 0.3 ? '#ff6b6b' : '#5cf29a'); }
    } else if (kind === 'tick') {
      R(g, x, y, w, h, '#0a1420');
      for (let j = 0; j < h; j += 2) for (let i = 0; i < w - 1; i += 3) { const r = rnd(i + f, j, seed); PX(g, x + i, y + j, r < 0.45 ? '#5cf29a' : r < 0.8 ? '#ff6b6b' : '#ffd060'); if (r > 0.3) PX(g, x + i + 1, y + j, '#9fc4e8'); }
    } else if (kind === 'bars') {
      R(g, x, y, w, h, '#101a30');
      for (let i = 0; i < w; i += 2) { const bh = 1 + Math.floor(rnd(i, seed, f) * (h - 1)); R(g, x + i, y + h - bh, 1, bh, i % 4 ? '#58c8ff' : '#ffb52e'); }
    } else if (kind === 'code') {
      R(g, x, y, w, h, '#101826');
      for (let j = 0; j < h; j++) { const l = 1 + Math.floor(rnd(j, seed, 1) * (w - 2)); HL(g, x + (j % 3 === 2 ? 1 : 0), y + j, Math.min(l, w - 1), ['#7fd6ff', '#b6ff8a', '#ffcf5a', '#e08cff'][(j + seed) & 3]); }
    } else if (kind === 'doc') {
      R(g, x, y, w, h, '#dfe8f2'); for (let j = 1; j < h; j += 2) HL(g, x + 1, y + j, w - 2 - (j % 4 === 3 ? 2 : 0), '#7d8fa8');
    } else if (kind === 'blue') { R(g, x, y, w, h, '#2f6fd0'); HL(g, x, y, w, '#6fa6f5'); }
    else { R(g, x, y, w, h, '#3a86c8'); R(g, x + 1, y + 1, Math.max(1, w - 3), 1, '#bfe4ff'); }
  }
  /* riveted metal panel */
  function metal(g, x, y, w, h, col, riv) {
    R(g, x, y, w, h, S(col, -0.55)); R(g, x + 1, y + 1, w - 2, h - 2, col); HL(g, x + 1, y + 1, w - 2, S(col, 0.3)); VL(g, x + 1, y + 1, h - 2, S(col, 0.15));
    HL(g, x + 1, y + h - 2, w - 2, S(col, -0.2));
    if (riv !== false && w > 6 && h > 6) { const r = S(col, -0.4); PX(g, x + 2, y + 2, r); PX(g, x + w - 3, y + 2, r); PX(g, x + 2, y + h - 3, r); PX(g, x + w - 3, y + h - 3, r); }
  }
  function shadow(g, x, y, w) { R(g, x, y, w, 1, SH); }
  /* cardboard box with tape */
  function carton(g, x, yb, w, dp, ht, tint) {
    const c = tint || '#b88a55'; box(g, x, yb, w, dp, ht, c, S(c, 0.2));
    if (dp > 2) VL(g, x + (w >> 1), yb - ht - dp + 1, dp - 1, S(c, 0.5)); if (ht > 3) VL(g, x + (w >> 1), yb - ht, 2, S(c, 0.5));
    if (w > 7 && ht > 5) R(g, x + 2, yb - 4, 3, 2, '#efe8d8');
  }
  /* cylinder standing upright: x, yb, w, ht, ellipse depth ed */
  function drum(g, x, yb, w, ht, col, top) {
    const ol = S(col, -0.62), ed = Math.max(3, Math.round(w * 0.42)), cx = x + w / 2 - 0.5;
    px.ellipse(g, cx, yb - ed / 2 - 0.5, w / 2, ed / 2, ol);
    R(g, x, yb - ht - ed / 2, w, ht, ol);
    R(g, x + 1, yb - ht - ed / 2, w - 2, ht, col);
    px.ellipse(g, cx, yb - ed / 2 - 1.5, w / 2 - 1, ed / 2 - 0.5, col);
    VL(g, x + 1, yb - ht - ed / 2, ht + 1, S(col, 0.28)); VL(g, x + 2, yb - ht - ed / 2, ht + 1, S(col, 0.14));
    R(g, x + w - 3, yb - ht - ed / 2, 2, ht + 1, S(col, -0.25));
    px.ellipse(g, cx, yb - ht - ed / 2 - 0.5, w / 2, ed / 2, ol);
    px.ellipse(g, cx, yb - ht - ed / 2 - 0.5, w / 2 - 1, ed / 2 - 1, top || S(col, 0.2));
  }
  /* office chair seen from behind (it sits south of a desk) */
  function chairBack(g, x, yb, col) {
    const d = S(col, -0.62);
    px.rrect(g, x, yb - 14, 8, 9, d, 1); R(g, x + 1, yb - 13, 6, 7, col); HL(g, x + 1, yb - 13, 6, S(col, 0.3)); VL(g, x + 6, yb - 12, 6, S(col, -0.22));
    R(g, x + 3, yb - 5, 2, 3, '#2a2a34'); HL(g, x + 1, yb - 2, 6, '#2a2a34'); PX(g, x, yb - 1, '#15151c'); PX(g, x + 7, yb - 1, '#15151c'); PX(g, x + 3, yb - 1, '#15151c'); PX(g, x + 4, yb - 1, '#15151c');
  }
  /* chair on the far side of a table: only the backrest shows */
  function chairFar(g, x, yt, col) { px.rrect(g, x, yt, 8, 7, S(col, -0.62), 1); R(g, x + 1, yt + 1, 6, 6, S(col, 0.08)); HL(g, x + 1, yt + 1, 6, S(col, 0.36)); VL(g, x + 6, yt + 2, 5, S(col, -0.15)); }
  function mug(g, x, y, c) { R(g, x, y, 2, 2, c || '#efe8d8'); PX(g, x + 2, y + 1, S(c || '#efe8d8', -0.3)); PX(g, x, y, '#5a3a22'); }
  function papers(g, x, y, w, h) { R(g, x, y, w, h, '#efe8d8'); HL(g, x, y + h - 1, w, '#b9b0a0'); for (let j = 1; j < h - 1; j += 2) HL(g, x + 1, y + j, w - 2, '#a9a4b8'); }
  function plantTop(g, cx, yb, kind, seed) {
    const gA = '#2f6b47', gB = '#4f9a52', gC = '#7cc662';
    if (kind === 1) { for (let i = -2; i <= 2; i++) { const hh = 9 - Math.abs(i) * 2 + (i & 1); VL(g, cx + i * 2, yb - hh, hh, i & 1 ? gB : gA); PX(g, cx + i * 2, yb - hh, '#d9d06a'); PX(g, cx + i * 2 + 1, yb - hh + 2, gC); } }
    else if (kind === 2) { VL(g, cx, yb - 8, 8, '#6b4a34'); for (let k = 0; k < 6; k++) { const a = k * 1.05 - 0.3, lx = Math.round(Math.cos(a) * 6), ly = Math.round(Math.sin(a) * 3) - 9; px.line(g, cx, yb - 9, cx + lx, yb + ly, k & 1 ? gB : gA); PX(g, cx + lx, yb + ly, gC); } }
    else { px.ellipse(g, cx, yb - 6, 6, 5.5, gA); px.ellipse(g, cx - 1, yb - 7, 4.5, 4, gB); for (let k = 0; k < 9; k++) PX(g, cx - 4 + Math.floor(rnd(k, seed, 1) * 8), yb - 10 + Math.floor(rnd(k, seed, 2) * 7), gC); VL(g, cx, yb - 2, 2, '#6b4a34'); }
  }

  /* =========================== OFFICE =========================== */
  D('reception_desk', { w: 3, d: 1, rise: 14, label: 'Reception desk',
    draw(g, o, W, H) {
      const c = o.c2 || '#d8d0c0', lg = o.c || P.blue, wt = '#8a623c';
      R(g, 1, 5, W - 2, 8, S(wt, -0.6)); R(g, 2, 6, W - 4, 7, wt); HL(g, 2, 6, W - 4, S(wt, 0.3));   // lower work surface
      R(g, 30, 0, 10, 7, '#15161d'); R(g, 31, 1, 8, 5, '#2b2e3a'); PX(g, 35, 3, '#7d8494'); R(g, 34, 7, 2, 2, '#15161d'); // monitor back
      R(g, 8, 8, 6, 3, '#efe8d8'); HL(g, 9, 9, 4, '#a9a4b8'); R(g, 18, 7, 4, 3, '#2a2a34'); PX(g, 19, 8, '#ff6464'); // papers, phone
      box(g, 0, H, W, 4, 14, c);
      // curved ends
      g.clearRect(0, 12, 1, 1); g.clearRect(W - 1, 12, 1, 1); g.clearRect(0, H - 2, 1, 2); g.clearRect(1, H - 1, 1, 1); g.clearRect(W - 1, H - 2, 1, 2); g.clearRect(W - 2, H - 1, 1, 1);
      for (let i = 1; i < 5; i++) { VL(g, i, 17, 11 - (i < 2 ? 1 : 0), S(c, -0.28 + i * 0.06)); VL(g, W - 1 - i, 17, 11 - (i < 2 ? 1 : 0), S(c, -0.4 + i * 0.07)); }
      R(g, 5, 18, 1, 10, S(c, -0.3)); R(g, W - 6, 18, 1, 10, S(c, -0.3));
      // logo panel
      R(g, 13, 18, 22, 9, S(lg, -0.55)); R(g, 14, 19, 20, 7, lg); HL(g, 14, 19, 20, S(lg, 0.35));
      px.circle(g, 18.5, 22.5, 2, '#f4efe6'); PX(g, 18, 22, lg); HL(g, 23, 21, 9, '#f4efe6'); HL(g, 23, 23, 6, S(lg, 0.5));
      HL(g, 1, H - 1, W - 2, S(c, -0.62));
    },
    glow(g, o, W, H) { const lg = o.c || P.blue; R(g, 14, 19, 20, 7, px.rgba(S(lg, 0.3), 0.55)); px.circle(g, 18.5, 22.5, 2, '#ffffff'); HL(g, 23, 21, 9, '#ffffff'); HL(g, 31, 0, 8, px.rgba('#9fd8ff', 0.7)); PX(g, 19, 8, '#ff6464'); },
    light: { x: 24, y: 22, r: 18, c: '#cfe0ff' } });

  const CUBV = ['tidy', 'messy', 'plant', 'photos'];
  D('cubicle', { w: 2, d: 2, rise: 14, label: 'Cubicle',
    draw(g, o, W, H) {
      const v = vi(o, CUBV), pc = o.c || '#7b86a0', dk = '#cdbf9f';
      // back partition (front face) + cap
      R(g, 0, 0, W, 17, S(pc, -0.6)); R(g, 1, 1, W - 2, 2, S(pc, 0.35)); R(g, 1, 3, W - 2, 13, pc);
      px.dither(g, 1, 3, W - 2, 13, S(pc, -0.12), 0.25); HL(g, 1, 3, W - 2, S(pc, -0.25));
      // side partitions (tops) + their south ends
      R(g, 0, 0, 3, H - 13, S(pc, -0.6)); R(g, 1, 1, 1, H - 15, S(pc, 0.35)); R(g, W - 3, 0, 3, H - 13, S(pc, -0.6)); R(g, W - 2, 1, 1, H - 15, S(pc, 0.35));
      R(g, 0, H - 14, 3, 14, S(pc, -0.6)); R(g, 1, H - 13, 1, 12, pc); R(g, W - 3, H - 14, 3, 14, S(pc, -0.6)); R(g, W - 2, H - 13, 1, 12, S(pc, -0.15));
      // pinned stuff
      if (v === 3 || v === 1) { R(g, 5, 5, 4, 3, '#f6d960'); R(g, 23, 5, 4, 4, '#efe8d8'); PX(g, 24, 6, '#d1423f'); PX(g, 25, 7, '#3f74c9'); R(g, 22, 10, 3, 3, '#ff9ad0'); }
      if (v === 0) { R(g, 22, 5, 5, 4, '#efe8d8'); HL(g, 23, 6, 3, '#a9a4b8'); }
      // desk
      box(g, 3, 27, W - 6, 9, 9, dk, S(dk, 0.18));
      R(g, 4, 19, W - 8, 7, 'rgba(12,8,24,0.42)'); VL(g, 4, 19, 8, S(dk, -0.3)); VL(g, W - 5, 19, 8, S(dk, -0.3));
      // monitor
      mon(g, 10, 4, 12, 8); scr(g, 11, 5, 10, 6, v === 1 ? 'code' : v === 2 ? 'doc' : 'bars', 3 + v); R(g, 15, 12, 2, 2, '#15161d'); HL(g, 13, 14, 6, '#2a2a34');
      R(g, 11, 15, 8, 2, '#3a3d4a'); HL(g, 11, 15, 8, '#6a7084'); R(g, 21, 15, 2, 2, '#2a2a34');
      if (v === 1) { papers(g, 5, 12, 5, 4); mug(g, 24, 13, '#d1423f'); R(g, 5, 16, 3, 1, '#f6d960'); }
      else if (v === 2) { R(g, 24, 13, 4, 3, '#a2513d'); plantTop(g, 26, 13, 0, 5); }
      else if (v === 3) { mug(g, 5, 14, '#efe8d8'); R(g, 24, 11, 4, 5, '#6b4a34'); R(g, 25, 12, 2, 3, '#f0a0b4'); }
      else { mug(g, 24, 14, '#3f74c9'); papers(g, 5, 13, 4, 3); }
      chairBack(g, 12, H - 1, o.c2 || '#2f3340');
    },
    glow(g, o) { const v = vi(o, CUBV); scr(g, 11, 5, 10, 6, v === 1 ? 'code' : v === 2 ? 'doc' : 'bars', 3 + v); },
    light: { x: 16, y: 10, r: 14, c: '#a8d4ff' } });

  D('exec_desk', { w: 3, d: 1, rise: 12, label: 'Executive desk',
    draw(g, o, W, H) {
      const c = o.c || '#5a3524';
      box(g, 0, H, W, 14, 13, c, S(c, 0.16));
      // leather blotter + papers + laptop back
      R(g, 16, 5, 16, 8, '#1f3a2c'); HL(g, 16, 5, 16, '#34604a'); R(g, 19, 7, 6, 4, '#efe8d8'); HL(g, 20, 8, 4, '#a9a4b8'); px.line(g, 27, 11, 30, 8, '#e8b830');
      R(g, 35, 3, 9, 6, '#15161d'); R(g, 36, 4, 7, 4, '#3a3d4a'); PX(g, 39, 6, '#c9d0d8');
      // banker's lamp
      VL(g, 7, 6, 5, '#e8b830'); HL(g, 5, 11, 5, '#a8781e'); R(g, 3, 3, 9, 3, '#1f6b47'); HL(g, 3, 3, 9, '#49b87a'); HL(g, 4, 6, 7, '#ffe9a0');
      // front panelling
      for (const x of [3, 18, 33]) { R(g, x, 18, 12, 8, S(c, -0.25)); R(g, x + 1, 19, 10, 6, S(c, 0.08)); HL(g, x + 1, 19, 10, S(c, 0.28)); }
      R(g, 21, 21, 6, 2, '#e8b830'); HL(g, 21, 21, 6, '#fff0a0');
      HL(g, 1, 14, W - 2, '#e8b830');
    },
    glow(g) { HL(g, 4, 6, 7, '#ffe9a0'); R(g, 3, 7, 9, 4, 'rgba(255,220,130,0.35)'); R(g, 3, 3, 9, 3, 'rgba(90,255,160,0.35)'); },
    light: { x: 7, y: 9, r: 22, c: '#ffd890' } });

  const FILV = ['grey', 'beige', 'black', 'open'];
  D('filing_cabinet', { w: 1, d: 1, rise: 14, label: 'Filing cabinet',
    draw(g, o, W, H) {
      const v = vi(o, FILV), c = o.c || ['#8b93a3', '#c4b89a', '#3a3d4a', '#8b93a3'][v];
      box(g, 2, H, 12, 9, 20, c);
      for (let i = 0; i < 3; i++) { const y = H - 19 + i * 6; R(g, 3, y, 10, 5, S(c, -0.3)); R(g, 4, y, 8, 4, S(c, 0.06)); HL(g, 6, y + 2, 4, S(c, 0.5)); R(g, 7, y + 1, 2, 1, '#efe8d8'); }
      if (v === 3) { R(g, 3, H - 15, 10, 6, S(c, -0.6)); R(g, 4, H - 15, 8, 3, '#efe8d8'); VL(g, 6, H - 15, 3, '#f6d960'); VL(g, 9, H - 15, 3, '#73b7e6'); R(g, 3, H - 12, 10, 3, S(c, 0.1)); HL(g, 6, H - 11, 4, S(c, 0.5)); }
      if (v === 0 || v === 1) { R(g, 5, 3, 5, 3, '#efe8d8'); HL(g, 5, 5, 5, '#b9b0a0'); }
    } });

  D('server_rack', { w: 1, d: 1, rise: 20, frames: 3, fps: 3, label: 'Server rack',
    draw(g, o, W, H) {
      const c = '#2b2e3a'; box(g, 2, H, 12, 8, 27, c, '#3d4150');
      R(g, 4, 3, 8, 3, '#22242e'); px.dither(g, 4, 3, 8, 3, '#565b6e', 0.5);
      for (let i = 0; i < 6; i++) { const y = H - 26 + i * 4; R(g, 3, y, 10, 3, '#16171e'); HL(g, 3, y, 10, '#474b5c'); PX(g, 11, y + 1, '#6a7084'); PX(g, 12, y + 1, '#6a7084'); }
      this.leds(g, o, H, 0.6);
    },
    leds(g, o, H, a) { for (let i = 0; i < 6; i++) { const y = H - 25 + i * 4; for (let k = 0; k < 3; k++) { const r = rnd(i, k, (o.frame | 0) + (o.v | 0) * 7); if (r < 0.7) PX(g, 4 + k * 2, y, r < 0.12 ? '#ffb52e' : r < 0.2 ? '#ff5555' : (k === 2 ? '#3ff0ff' : '#5cf29a')); } } },
    glow(g, o, W, H) { this.leds(g, o, H, 1); },
    light: { x: 8, y: 22, r: 10, c: '#5cf29a' } });

  const WBV = ['charts', 'kanban', 'scribbles', 'blank'];
  D('whiteboard', { w: 2, d: 1, wall: true, rise: 18, label: 'Whiteboard',
    draw(g, o, W, H) {
      const v = vi(o, WBV);
      R(g, 1, 0, W - 2, H - 2, '#7d8494'); R(g, 2, 1, W - 4, H - 4, '#f4f2ee'); HL(g, 2, 1, W - 4, '#ffffff'); VL(g, W - 3, 2, H - 5, '#dcd8d0');
      if (v === 0) { VL(g, 4, 3, 10, '#3a3d4a'); HL(g, 4, 12, 11, '#3a3d4a'); R(g, 6, 9, 2, 3, '#3f74c9'); R(g, 9, 6, 2, 6, '#d1423f'); R(g, 12, 4, 2, 8, '#4f9a52'); px.line(g, 18, 11, 22, 7, '#d1423f'); px.line(g, 22, 7, 24, 9, '#d1423f'); px.line(g, 24, 9, 28, 3, '#d1423f'); HL(g, 18, 13, 10, '#3a3d4a'); }
      else if (v === 1) { for (let i = 0; i < 3; i++) { VL(g, 11 + i * 9 - 9 + 9, 2, 12, '#b9b4c4'); HL(g, 4 + i * 9, 3, 6, '#3a3d4a'); } const cs = ['#f6d960', '#ff9ad0', '#8ed6b8', '#73b7e6', '#f0b443']; for (let i = 0; i < 8; i++) { const col = Math.floor(rnd(i, 3, 9) * 3), row = Math.floor(rnd(i, 5, 2) * 3); R(g, 4 + col * 9 + (i & 1) * 3, 5 + row * 3, 3, 2, cs[i % 5]); } }
      else if (v === 2) { px.line(g, 4, 4, 12, 4, '#3f74c9'); px.line(g, 4, 6, 9, 6, '#3f74c9'); px.circle(g, 20, 6, 3, '#d1423f'); px.circle(g, 20, 6, 2, '#f4f2ee'); px.line(g, 23, 8, 27, 12, '#d1423f'); px.line(g, 5, 9, 8, 12, '#16121f'); px.line(g, 8, 12, 13, 8, '#16121f'); HL(g, 15, 12, 6, '#4f9a52'); px.text(g, '?!', 24, 3, '#16121f'); }
      R(g, 3, H - 3, W - 6, 2, '#a4abb8'); HL(g, 3, H - 3, W - 6, '#d4dae4'); R(g, 6, H - 4, 3, 1, '#d1423f'); R(g, 11, H - 4, 3, 1, '#3f74c9'); R(g, 20, H - 4, 4, 1, '#2a2a34');
    } });

  D('water_cooler', { w: 1, d: 1, rise: 14, label: 'Water cooler',
    draw(g, o, W, H) {
      box(g, 4, H, 9, 5, 13, '#e6e2da'); R(g, 6, H - 10, 5, 3, '#3a3d4a'); PX(g, 7, H - 9, '#5aa7ff'); PX(g, 9, H - 9, '#ff6464'); R(g, 6, H - 6, 5, 1, '#b9b4c4');
      // bottle
      R(g, 5, 2, 7, 11, '#2b5f8e'); R(g, 6, 2, 5, 11, '#5aa9e0'); VL(g, 6, 3, 9, '#bfe4ff'); VL(g, 10, 3, 9, '#3f86c4'); R(g, 6, 1, 5, 1, '#2b5f8e'); HL(g, 6, 6, 5, '#8fd0ff'); R(g, 7, 12, 3, 1, '#2b5f8e');
      R(g, 13, H - 9, 2, 5, '#efe8d8'); HL(g, 13, H - 9, 2, '#b9b0a0');
    } });

  D('copier', { w: 1, d: 1, rise: 12, label: 'Copier',
    draw(g, o, W, H) {
      box(g, 1, H, 14, 10, 16, '#d9d6cf'); R(g, 2, 3, 12, 7, '#b9b6b0'); R(g, 3, 4, 8, 5, '#e9e6df'); HL(g, 3, 4, 8, '#ffffff'); R(g, 12, 4, 2, 5, '#2a2a34'); PX(g, 12, 5, '#5cf29a'); PX(g, 13, 7, '#ffb52e');
      R(g, 2, H - 13, 12, 2, '#2a2a34'); R(g, 4, H - 13, 8, 1, '#efe8d8'); for (let i = 0; i < 2; i++) { R(g, 2, H - 9 + i * 4, 12, 3, '#c4c0b8'); HL(g, 6, H - 8 + i * 4, 4, '#8b8794'); }
    },
    glow(g, o, W, H) { PX(g, 12, 5, '#5cf29a'); PX(g, 13, 7, '#ffb52e'); } });

  D('conference_table', { w: 4, d: 2, rise: 12, label: 'Conference table',
    draw(g, o, W, H) {
      const c = o.c || '#7a4a2e', cc = o.c2 || '#2f3340';
      for (let i = 0; i < 4; i++) chairFar(g, 9 + i * 12, 3, cc);
      // end chairs (side on)
      R(g, 0, 16, 5, 10, S(cc, -0.62)); R(g, 1, 17, 3, 8, cc); R(g, W - 5, 16, 5, 10, S(cc, -0.62)); R(g, W - 4, 17, 3, 8, S(cc, -0.1));
      // table
      R(g, 8, 30, W - 16, 8, 'rgba(12,8,24,0.36)'); R(g, 12, 31, 3, 7, S(c, -0.5)); R(g, W - 15, 31, 3, 7, S(c, -0.5));
      px.rrect(g, 4, 9, W - 8, 23, S(c, -0.62), 2); px.rrect(g, 5, 10, W - 10, 18, S(c, 0.12), 2); R(g, 5, 28, W - 10, 3, c); HL(g, 6, 28, W - 12, S(c, 0.3)); HL(g, 6, 10, W - 12, S(c, 0.4));
      px.dither(g, 8, 12, W - 16, 14, S(c, 0.22), 0.12); R(g, 8, 18, W - 16, 1, S(c, 0.02));
      // things on the table
      R(g, 29, 16, 6, 4, '#2a2a34'); PX(g, 31, 17, '#5cf29a'); PX(g, 33, 18, '#6a7084');
      papers(g, 12, 13, 5, 4); papers(g, 44, 21, 5, 4); R(g, 20, 21, 7, 5, '#3a3d4a'); R(g, 21, 22, 5, 3, '#8fb8e0'); mug(g, 40, 13, '#efe8d8'); mug(g, 16, 22, '#d1423f');
      for (let i = 0; i < 4; i++) chairBack(g, 9 + i * 12, H, cc);
    },
    glow(g) { PX(g, 31, 17, '#5cf29a'); R(g, 21, 22, 5, 3, 'rgba(160,210,255,0.8)'); } });

  D('trading_desk', { w: 2, d: 1, rise: 20, frames: 3, fps: 2, label: 'Trading desk',
    screens(g, o, glow) {
      const f = o.frame | 0, kinds = ['chart', 'tick', 'bars', 'tick', 'chart', 'code'];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = 1 + i * 10, y = 1 + r * 8; if (!glow) mon(g, x, y, 10, 8); scr(g, x + 1, y + 1, 8, 6, kinds[r * 3 + i], r * 3 + i + (o.v | 0) * 11, f); }
    },
    draw(g, o, W, H) {
      const c = o.c || '#3a3d4a';
      box(g, 0, H, W, 9, 10, c, '#565b6e'); R(g, 2, H - 8, W - 4, 6, 'rgba(12,8,24,0.4)'); VL(g, 1, H - 9, 8, S(c, 0.2)); VL(g, W - 2, H - 9, 8, S(c, -0.2));
      R(g, 7, 15, 2, 4, '#15161d'); R(g, 23, 15, 2, 4, '#15161d');
      this.screens(g, o, false);
      R(g, 9, 20, 11, 3, '#22242e'); HL(g, 9, 20, 11, '#6a7084'); px.dither(g, 9, 21, 11, 2, '#8b93a3', 0.5); R(g, 23, 20, 4, 4, '#22242e'); PX(g, 24, 21, '#ff6464'); mug(g, 3, 21, '#efe8d8');
    },
    glow(g, o) { this.screens(g, o, true); PX(g, 24, 21, '#ff6464'); },
    light: { x: 16, y: 10, r: 22, c: '#7fe0c0' } });

  D('ticker_board', { w: 4, d: 1, wall: true, rise: 11, frames: 3, fps: 3, label: 'Stock ticker',
    text(g, o, W, H) {
      const corps = (HC.data && HC.data.corps) || [{ tk: 'PNGO' }, { tk: 'KSTL' }, { tk: 'FVNB' }, { tk: 'NEON' }, { tk: 'VNTR' }, { tk: 'BUNB' }];
      g.save(); g.beginPath(); g.rect(2, 2, W - 4, H - 4); g.clip();
      let x = 3 - (o.frame | 0) * 8 - (o.v | 0) * 20;
      for (let n = 0; n < 12; n++) {
        const cp = corps[(n + (o.v | 0) * 3) % corps.length], up = rnd(n * 7 + 3, (o.v | 0) + 11, 4) > 0.45, pct = (rnd(n * 5 + 1, 9, (o.v | 0) + 2) * 4 + 0.1).toFixed(1);
        x += px.text(g, cp.tk, x, 3, '#ffb52e') + 3;
        PX(g, x + 1, up ? 4 : 6, up ? '#5cf29a' : '#ff5c5c'); HL(g, x, 5, 3, up ? '#5cf29a' : '#ff5c5c'); x += 5;
        x += px.text(g, pct, x, 3, up ? '#5cf29a' : '#ff5c5c') + 6;
        if (x > W + 30) break;
      }
      g.restore();
    },
    draw(g, o, W, H) { R(g, 0, 0, W, H, '#2a2a34'); R(g, 1, 1, W - 2, H - 2, '#07080c'); HL(g, 1, 0, W - 2, '#565b6e'); px.dither(g, 2, 2, W - 4, H - 4, '#14161f', 0.5); this.text(g, o, W, H); },
    glow(g, o, W, H) { this.text(g, o, W, H); } });

  D('office_plant', { w: 1, d: 1, rise: 14, label: 'Office plant',
    draw(g, o, W, H) {
      const v = vi(o, ['ficus', 'snake', 'palm']), pc = o.c || ['#e6e2da', '#a2513d', '#3a3d4a'][v];
      shadow(g, 3, H - 1, 10); drum(g, 4, H - 1, 8, 5, pc, '#3a2a1e'); plantTop(g, 8, H - 8, v, 3 + v);
    } });

  D('coat_rack', { w: 1, d: 1, rise: 18, label: 'Coat rack',
    draw(g, o, W, H) {
      const v = vi(o, ['coat', 'empty', 'full']), c = '#5a3524';
      shadow(g, 4, H - 1, 8); HL(g, 4, H - 2, 8, S(c, -0.4)); HL(g, 6, H - 3, 4, c); VL(g, 8, 3, H - 5, c); VL(g, 7, 3, H - 5, S(c, 0.3));
      HL(g, 4, 5, 9, c); PX(g, 4, 4, c); PX(g, 12, 4, c); PX(g, 8, 2, '#e8b830'); PX(g, 7, 2, '#e8b830');
      if (v !== 1) { const cc = o.c || '#4a5a78'; R(g, 9, 6, 5, 14, S(cc, -0.6)); R(g, 10, 6, 3, 13, cc); VL(g, 10, 7, 11, S(cc, 0.25)); PX(g, 12, 10, '#e8b830'); }
      if (v === 2) { R(g, 2, 6, 5, 10, S('#a2513d', -0.6)); R(g, 3, 6, 3, 9, '#a2513d'); R(g, 5, 0, 6, 2, '#2a2a34'); HL(g, 4, 2, 8, '#2a2a34'); }
    } });

  D('vending_coffee', { w: 1, d: 1, rise: 18, label: 'Coffee machine',
    draw(g, o, W, H) {
      const c = o.c || '#5a3524'; box(g, 1, H, 14, 8, 25, c, S(c, 0.2));
      R(g, 3, H - 23, 10, 8, '#f3e3b3'); R(g, 5, H - 21, 4, 5, '#efe8d8'); R(g, 5, H - 21, 4, 1, '#6b4a34'); PX(g, 9, H - 19, '#efe8d8'); PX(g, 6, H - 23, '#b9b0a0'); PX(g, 7, H - 23, '#b9b0a0'); px.text(g, 'C', 10, H - 22, '#a2513d');
      R(g, 3, H - 14, 6, 4, '#2a2a34'); for (let i = 0; i < 3; i++) PX(g, 4 + i * 2, H - 13, ['#5cf29a', '#ffb52e', '#ff6464'][i]); R(g, 10, H - 14, 3, 2, '#15161d'); HL(g, 10, H - 11, 3, '#c9d0d8');
      R(g, 4, H - 8, 8, 5, '#15161d'); R(g, 7, H - 6, 2, 3, '#efe8d8');
    },
    glow(g, o, W, H) { R(g, 3, H - 23, 10, 8, 'rgba(255,230,170,0.75)'); for (let i = 0; i < 3; i++) PX(g, 4 + i * 2, H - 13, ['#5cf29a', '#ffb52e', '#ff6464'][i]); },
    light: { x: 8, y: 14, r: 14, c: '#ffe2a0' } });

  /* =========================== BANK =========================== */
  D('teller_counter', { w: 2, d: 1, rise: 20, scalable: true, label: 'Teller counter',
    draw(g, o, W, H) {
      const c = o.c || '#d9d4cc', br = '#c9982e';
      box(g, 0, H, W, 9, 13, c, S(c, 0.25));
      px.speckle(g, 1, H - 12, W - 2, 10, S(c, -0.2), 0.12, 5); for (let i = 0; i < W; i += 7) px.line(g, i, H - 3, i + 5, H - 11, S(c, -0.13));
      px.speckle(g, 1, 15, W - 2, 7, S(c, -0.12), 0.1, 9);
      R(g, 1, H - 3, W - 2, 2, S(c, -0.4)); HL(g, 1, H - 13, W - 2, br);
      // glass partition standing on the counter's front edge
      for (let t = 0; t < W; t += 16) {
        const ww = Math.min(16, W - t);
        R(g, t, 1, ww, 20, 'rgba(150,205,230,0.30)'); VL(g, t + 2, 2, 18, 'rgba(235,250,255,0.5)'); VL(g, t + 4, 6, 9, 'rgba(235,250,255,0.28)');
        R(g, t, 0, ww, 2, br); HL(g, t, 0, ww, '#f4d47a'); VL(g, t, 0, 22, S(br, -0.3)); VL(g, t + ww - 1, 0, 22, S(br, -0.3));
        // arched service window with grille
        R(g, t + 4, 10, 8, 11, 'rgba(20,24,40,0.5)'); HL(g, t + 5, 9, 6, 'rgba(20,24,40,0.5)'); R(g, t + 4, 10, 8, 1, br); PX(g, t + 4, 10, br);
        for (let k = 0; k < 4; k++) VL(g, t + 4 + k * 2 + 1, 10, 7, br); HL(g, t + 4, 13, 8, S(br, -0.2)); HL(g, t + 4, 17, 8, '#f4d47a');
        R(g, t + 5, 20, 6, 1, '#2a2a34');
      }
      HL(g, 0, 21, W, S(br, -0.2));
    } });

  D('deposit_boxes', { w: 2, d: 1, wall: true, rise: 22, label: 'Safe deposit boxes',
    draw(g, o, W, H) {
      const c = '#8b93a3'; R(g, 0, 0, W, H, S(c, -0.6)); R(g, 1, 1, W - 2, H - 2, S(c, -0.25));
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = 1 + i * 5, y = 1 + r * 5; R(g, x, y, 4, 4, c); HL(g, x, y, 4, S(c, 0.4)); PX(g, x + 3, y + 3, S(c, -0.3)); PX(g, x + 1, y + 2, '#e8b830'); PX(g, x + 2, y + 2, '#2a2a34'); }
      HL(g, 1, H - 1, W - 2, S(c, -0.6));
    } });

  D('vault_door', { w: 2, d: 1, wall: true, rise: 30, frames: 2, fps: 1, label: 'Vault door',
    draw(g, o, W, H) {
      const c = '#8b93a3', open = (o.frame | 0) === 1 || o.v === 'open';
      metal(g, 0, 0, W, H, '#5d6678'); px.circle(g, 15.5, 15, 13.5, S(c, -0.7));
      if (!open) {
        px.circle(g, 15.5, 15, 12.5, c); px.circle(g, 15.5, 15, 10.5, S(c, 0.15)); px.circle(g, 15.5, 15, 9.5, S(c, -0.08));
        for (let k = 0; k < 12; k++) { const a = k * 0.5236; PX(g, Math.round(15.5 + Math.cos(a) * 11.4), Math.round(15 + Math.sin(a) * 11.4), S(c, -0.45)); }
        px.dither(g, 6, 16, 19, 9, S(c, -0.2), 0.3);
        // spoked wheel
        px.circle(g, 15.5, 15, 5.5, '#c9982e'); px.circle(g, 15.5, 15, 4.5, S(c, -0.08)); px.line(g, 10, 15, 21, 15, '#c9982e'); px.line(g, 15, 10, 15, 20, '#c9982e'); px.line(g, 12, 11, 19, 19, '#c9982e'); px.line(g, 19, 11, 12, 19, '#c9982e');
        px.circle(g, 15.5, 15, 1.5, '#f4d47a'); R(g, 1, 9, 3, 4, S(c, -0.3)); R(g, 1, 19, 3, 4, S(c, -0.3)); HL(g, 1, 9, 3, S(c, 0.3)); HL(g, 1, 19, 3, S(c, 0.3));
        HL(g, 8, 5, 6, S(c, 0.55)); PX(g, 6, 8, S(c, 0.55)); PX(g, 7, 7, S(c, 0.55));
      } else {
        px.circle(g, 15.5, 15, 12.5, '#0e0d14'); R(g, 6, 12, 20, 15, '#16141e');
        for (let i = 0; i < 3; i++) { HL(g, 7, 13 + i * 5, 18, '#474b5c'); for (let k = 0; k < 4; k++) R(g, 8 + k * 4 + (i & 1), 10 + i * 5, 3, 3, i === 2 ? '#3f7a52' : '#c9982e'); for (let k = 0; k < 4; k++) HL(g, 8 + k * 4 + (i & 1), 10 + i * 5, 3, i === 2 ? '#7cc48e' : '#f4d47a'); }
        g.clearRect(0, 0, 1, 1);
        // door swung to the left, edge-on
        R(g, 0, 2, 6, 27, S(c, -0.7)); R(g, 1, 3, 4, 25, c); VL(g, 1, 3, 25, S(c, 0.4)); VL(g, 4, 3, 25, S(c, -0.3)); R(g, 2, 13, 2, 5, '#c9982e');
      }
    },
    glow(g, o) { if ((o.frame | 0) === 1 || o.v === 'open') { for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) HL(g, 8 + k * 4 + (i & 1), 10 + i * 5, 3, 'rgba(255,225,140,0.7)'); } } });

  D('bank_stand', { w: 1, d: 1, rise: 12, label: 'Deposit slip stand',
    draw(g, o, W, H) {
      const c = o.c || '#6b4a34'; shadow(g, 2, H - 1, 12);
      R(g, 6, H - 10, 4, 9, S(c, -0.5)); VL(g, 7, H - 10, 9, c); R(g, 3, H - 2, 10, 2, S(c, -0.5)); HL(g, 4, H - 2, 8, c);
      box(g, 1, H - 9, 14, 9, 3, c, S(c, 0.25)); R(g, 3, 8, 4, 5, '#efe8d8'); HL(g, 4, 10, 2, '#a9a4b8'); R(g, 8, 8, 4, 5, '#f3e3b3'); HL(g, 9, 10, 2, '#a9a4b8');
      R(g, 2, 5, 12, 2, S(c, -0.3)); for (let i = 0; i < 3; i++) R(g, 3 + i * 4, 4, 3, 2, ['#efe8d8', '#f3e3b3', '#cfe3f2'][i]);
      PX(g, 13, 9, '#2a2a34'); PX(g, 13, 10, '#2a2a34'); px.line(g, 13, 11, 14, 14, '#c9d0d8');
    } });

  D('rope_post', { w: 1, d: 1, rise: 12, label: 'Rope post',
    draw(g, o, W, H) {
      const br = '#c9982e', rp = o.c || '#a8263a'; shadow(g, 4, H - 1, 8);
      // velvet rope sagging toward both tile edges
      for (let x = 0; x < 16; x++) { if (x > 5 && x < 10) continue; const t = x < 8 ? x / 6 : (15 - x) / 6, y = Math.round(9 + (1 - Math.min(1, t)) * 0 + Math.sin(Math.min(1, t) * 1.57) * -3 + 3); PX(g, x, y, rp); PX(g, x, y + 1, S(rp, -0.35)); }
      px.ellipse(g, 7.5, H - 2.5, 4, 1.8, S(br, -0.5)); px.ellipse(g, 7.5, H - 3, 3, 1.2, br);
      R(g, 7, 7, 2, H - 10, br); VL(g, 7, 7, H - 10, '#f4d47a'); px.circle(g, 7.5, 5.5, 2, S(br, -0.4)); px.circle(g, 7.5, 5.5, 1.3, br); PX(g, 7, 5, '#fff0a0');
    } });

  D('money_cart', { w: 1, d: 1, rise: 9, label: 'Cash trolley',
    draw(g, o, W, H) {
      const v = vi(o, ['cash', 'bags', 'gold']), c = '#8b93a3'; shadow(g, 2, H - 1, 12);
      PX(g, 3, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 4, H - 1, '#15161d'); PX(g, 11, H - 1, '#15161d');
      box(g, 1, H - 1, 14, 9, 5, c); VL(g, 14, 3, 8, '#565b6e'); HL(g, 12, 3, 3, '#c9d0d8');
      if (v === 0) { for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = 2 + i * 4, y = 10 + r * 3 - 3; R(g, x, y, 3, 3, '#3f7a52'); HL(g, x, y, 3, '#7cc48e'); VL(g, x + 1, y, 3, '#efe8d8'); } R(g, 4, 5, 3, 2, '#3f7a52'); VL(g, 5, 5, 2, '#efe8d8'); }
      else if (v === 1) { for (let i = 0; i < 2; i++) { px.ellipse(g, 5 + i * 6, 10, 3, 3, '#b8a070'); px.ellipse(g, 5 + i * 6, 9.5, 2, 2, '#d9c494'); R(g, 4 + i * 6, 6, 2, 2, '#8a7448'); px.text(g, '$', 4 + i * 6, 8, '#3f7a52'); } }
      else { for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) { const x = 2 + i * 4 + r * 2, y = 10 - r * 3; R(g, x, y, 4, 3, '#c9982e'); HL(g, x, y, 4, '#fff0a0'); HL(g, x, y + 2, 4, '#8a6418'); } }
    } });

  D('safe_wall', { w: 1, d: 1, wall: true, rise: 16, label: 'Wall safe',
    draw(g, o, W, H) {
      const c = '#6d7a8c', open = o.v === 'open' || o.v === 1;
      metal(g, 1, 1, 14, 14, S(c, -0.2));
      if (!open) { metal(g, 3, 3, 10, 10, c, false); px.circle(g, 7.5, 8, 2.5, '#2a2a34'); px.circle(g, 7.5, 8, 1.5, '#c9d0d8'); PX(g, 7, 6, '#ff6464'); R(g, 11, 6, 1, 4, '#c9982e'); }
      else { R(g, 3, 3, 10, 10, '#0e0d14'); HL(g, 3, 8, 10, '#474b5c'); R(g, 4, 5, 4, 3, '#3f7a52'); HL(g, 4, 5, 4, '#7cc48e'); R(g, 5, 10, 5, 2, '#c9982e'); HL(g, 5, 10, 5, '#fff0a0'); R(g, 0, 2, 3, 12, c); VL(g, 0, 2, 12, S(c, 0.4)); }
    } });

  /* ===================== APARTMENT / HOTEL COMMON ===================== */
  D('elevator', { w: 2, d: 1, wall: true, rise: 30, frames: 3, fps: 2, label: 'Elevator',
    draw(g, o, W, H) {
      const c = o.c || '#8b93a3', f = o.frame | 0, gap = f === 0 ? 0 : f === 1 ? 5 : 10;
      R(g, 0, 3, W, H - 3, S(c, -0.65)); R(g, 1, 4, W - 2, H - 4, S(c, -0.2)); HL(g, 1, 4, W - 2, S(c, 0.3));
      // car interior
      R(g, 4, 7, 22, H - 7, '#3a3226'); R(g, 5, 7, 20, H - 12, '#c9b48a'); R(g, 5, 7, 20, 2, '#fff0c8'); HL(g, 5, 17, 20, '#c9982e'); R(g, 5, H - 5, 20, 5, '#5a3a2a'); px.dither(g, 5, H - 5, 20, 5, '#7a4f38', 0.5); VL(g, 15, 9, H - 14, '#b09a70');
      // doors
      const dw = 11 - gap; if (dw > 0) { R(g, 4, 7, dw, H - 7, c); VL(g, 4 + dw - 1, 7, H - 7, S(c, -0.4)); VL(g, 5, 8, H - 9, S(c, 0.35)); R(g, 26 - dw, 7, dw, H - 7, c); VL(g, 26 - dw, 7, H - 7, S(c, -0.4)); VL(g, 26 - dw + 1, 8, H - 9, S(c, 0.35)); px.dither(g, 4, 20, dw, H - 20, S(c, -0.12), 0.25); px.dither(g, 26 - dw, 20, dw, H - 20, S(c, -0.12), 0.25); }
      R(g, 3, 6, 1, H - 6, S(c, -0.65)); R(g, 26, 6, 1, H - 6, S(c, -0.65)); HL(g, 3, 6, 24, S(c, -0.65));
      // floor indicator
      R(g, 10, 0, 12, 5, '#15161d'); this.ind(g, o); R(g, 28, 14, 3, 6, '#2a2a34'); PX(g, 29, 15, '#ffb52e'); PX(g, 29, 18, '#6a7084');
    },
    ind(g, o) { const f = o.frame | 0; px.text(g, f === 2 ? 'L' : f === 1 ? '1' : '2', 14, 0, '#ffb52e'); PX(g, 19, f ? 3 : 1, '#ffb52e'); PX(g, 18, 2, '#ffb52e'); PX(g, 20, 2, '#ffb52e'); },
    glow(g, o, W, H) { this.ind(g, o); PX(g, 29, 15, '#ffb52e'); const f = o.frame | 0, gap = f === 0 ? 0 : f === 1 ? 5 : 10; if (gap) { R(g, 15 - gap, 7, gap * 2, H - 12, 'rgba(255,236,190,0.55)'); R(g, 15 - gap, 7, gap * 2, 2, '#fff0c8'); } },
    light(o) { return { x: 16, y: 20, r: 16, c: '#ffe8b8' }; } });

  D('stairs', { w: 2, d: 2, rise: 14, label: 'Stairs',
    draw(g, o, W, H) {
      const c = o.c || '#8a8478', rail = o.c2 || '#5a3524';
      R(g, 0, 0, W, H, S(c, -0.65));
      R(g, 3, 1, W - 6, 10, '#0e0d14'); px.dither(g, 3, 6, W - 6, 5, '#221f2e', 0.5);
      const n = 9; for (let i = 0; i < n; i++) { const y = H - 4 - i * 4, t = i / (n - 1); R(g, 3, y, W - 6, 2, S(c, 0.3 - t * 0.35)); R(g, 3, y + 2, W - 6, 2, S(c, -0.2 - t * 0.3)); HL(g, 3, y, W - 6, S(c, 0.5 - t * 0.4)); }
      // carpet runner
      for (let i = 0; i < n; i++) { const y = H - 4 - i * 4, t = i / (n - 1), rc = o.c3 || '#8f2b3a'; R(g, 9, y, W - 18, 2, S(rc, 0.12 - t * 0.3)); R(g, 9, y + 2, W - 18, 2, S(rc, -0.3 - t * 0.25)); }
      // stringers + handrails
      R(g, 0, 0, 3, H, S(rail, -0.6)); R(g, W - 3, 0, 3, H, S(rail, -0.6)); VL(g, 1, 1, H - 2, rail); VL(g, W - 2, 1, H - 2, S(rail, -0.15)); 
      for (let y = 6; y < H - 2; y += 6) { PX(g, 1, y, '#e8b830'); PX(g, W - 2, y, '#e8b830'); }
      R(g, 0, H - 6, 3, 6, S(rail, -0.6)); R(g, 1, H - 5, 1, 4, S(rail, 0.3)); R(g, W - 3, H - 6, 3, 6, S(rail, -0.6)); R(g, W - 2, H - 5, 1, 4, S(rail, 0.3));
    } });

  D('mailboxes', { w: 2, d: 1, wall: true, rise: 18, label: 'Mailboxes',
    draw(g, o, W, H) {
      const c = o.c || '#b8922e'; R(g, 0, 1, W, H - 2, S(c, -0.65)); R(g, 1, 2, W - 2, H - 4, S(c, -0.3));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = 1 + i * 5, y = 2 + r * 5; R(g, x, y, 4, 4, c); HL(g, x, y, 4, S(c, 0.45)); HL(g, x + 1, y + 1, 2, '#2a2218'); PX(g, x + 3, y + 3, '#2a2218'); if (rnd(r, i, 4) < 0.22) { R(g, x + 1, y, 2, 2, '#efe8d8'); } }
      R(g, 8, 0, 16, 2, S(c, -0.5)); HL(g, 9, 0, 14, c);
    } });

  const DOORV = ['wood', 'steel', 'apt', 'restroom', 'staff', 'glass'];
  D('door_inner', { w: 1, d: 1, wall: true, rise: 28, frames: 2, fps: 1, label: 'Door',
    draw(g, o, W, H) {
      const v = vi(o, DOORV), open = (o.frame | 0) === 1;
      const c = o.c || ['#8a5a36', '#7d8494', '#2f5f4a', '#e6e2da', '#6d7a8c', '#5a3524'][v], fr = v === 1 || v === 4 ? '#4a5060' : S(c, -0.45);
      R(g, 1, 0, 14, H, S(fr, -0.4)); R(g, 2, 1, 12, H - 1, fr);
      if (open) { R(g, 3, 2, 10, H - 2, '#0e0d14'); px.dither(g, 3, H - 8, 10, 8, '#2a2636', 0.5); R(g, 3, 2, 3, H - 2, S(c, -0.3)); VL(g, 3, 2, H - 2, S(c, 0.2)); PX(g, 5, 15, '#e8b830'); return; }
      R(g, 3, 2, 10, H - 2, c); VL(g, 3, 2, H - 2, S(c, 0.25)); VL(g, 12, 2, H - 2, S(c, -0.25)); HL(g, 3, 2, 10, S(c, 0.3));
      if (v === 0) { R(g, 5, 4, 6, 8, S(c, -0.2)); R(g, 6, 5, 4, 6, S(c, 0.1)); R(g, 5, 15, 6, 10, S(c, -0.2)); R(g, 6, 16, 4, 8, S(c, 0.1)); }
      else if (v === 1) { R(g, 3, H - 6, 10, 5, S(c, 0.25)); px.dither(g, 3, H - 6, 10, 5, S(c, -0.1), 0.5); R(g, 5, 5, 6, 4, '#22344a'); HL(g, 5, 5, 6, '#5d86a8'); px.line(g, 6, 8, 9, 5, '#4a6e90'); }
      else if (v === 2) { R(g, 5, 4, 6, 9, S(c, -0.2)); R(g, 5, 16, 6, 9, S(c, -0.2)); const t = String(o.item || '1A').slice(0, 2); R(g, 3, 4, 10, 9, '#c9982e'); R(g, 4, 5, 8, 7, '#1e1812'); px.text(g, t, t.length > 1 ? 5 : 7, 6, '#f4d47a'); PX(g, 8, 14, '#c9d0d8'); }
      else if (v === 3) { R(g, 5, 5, 6, 8, '#3f74c9'); px.circle(g, 7.5, 7, 1, '#f4efe6'); R(g, 7, 8, 2, 4, '#f4efe6'); R(g, 6, 9, 4, 1, '#f4efe6'); R(g, 3, H - 5, 10, 4, '#b9b6b0'); }
      else if (v === 4) { R(g, 3, 7, 10, 7, '#f6d960'); px.text(g, 'NO', 5, 8, '#16121f'); R(g, 3, H - 6, 10, 5, S(c, 0.2)); px.dither(g, 3, H - 6, 10, 5, S(c, -0.12), 0.5); R(g, 4, 3, 8, 3, '#d1423f'); HL(g, 5, 4, 6, '#f4efe6'); }
      else { R(g, 4, 3, 8, H - 6, '#8fb8d0'); R(g, 4, 3, 8, H - 6, 'rgba(255,255,255,0.18)'); px.line(g, 5, 12, 10, 5, '#d4ecf8'); px.line(g, 6, 20, 11, 13, '#bfe0f0'); HL(g, 4, 14, 8, c); px.dither(g, 4, 15, 8, 9, '#e8f4fa', 0.35); }
      // handle
      R(g, 11, 14, 1, 3, v === 1 || v === 4 || v === 3 ? '#c9d0d8' : '#e8b830'); PX(g, 10, 15, v === 1 || v === 4 || v === 3 ? '#c9d0d8' : '#e8b830');
    },
    glow(g, o, W, H) { const v = vi(o, DOORV); if (v === 5 && (o.frame | 0) === 0) R(g, 4, 3, 8, H - 6, 'rgba(255,235,190,0.35)'); } });

  D('hotel_desk', { w: 3, d: 1, rise: 20, label: 'Front desk',
    draw(g, o, W, H) {
      const c = o.c || '#6b3a2a', br = '#c9982e';
      box(g, 0, H, W, 11, 14, c, S(c, 0.18));
      HL(g, 1, H - 14, W - 2, br); for (const x of [2, 17, 32]) { R(g, x, H - 11, 14, 8, S(c, -0.28)); R(g, x + 1, H - 10, 12, 6, S(c, 0.06)); HL(g, x + 1, H - 10, 12, S(c, 0.26)); }
      R(g, 20, H - 9, 8, 4, br); HL(g, 20, H - 9, 8, '#fff0a0'); px.text(g, 'H', 23, H - 9, '#3a2412', { sp: 0 });
      // key rack unit on the left end of the counter
      R(g, 1, 0, 13, 15, S(c, -0.65)); R(g, 2, 1, 11, 13, S(c, -0.3));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = 2 + i * 3, y = 1 + r * 4; R(g, x, y, 2, 3, '#2a1a14'); if (rnd(r, i, 2) < 0.7) { PX(g, x, y + 1, br); PX(g, x, y + 2, rnd(r, i, 5) < 0.4 ? '#d1423f' : '#f4d47a'); } }
      // bell, register book, lamp
      px.ellipse(g, 20, 13, 2.5, 1.6, '#8a6418'); px.ellipse(g, 20, 12, 2, 1.5, br); PX(g, 20, 10, '#fff0a0'); PX(g, 19, 11, '#fff0a0');
      R(g, 26, 9, 9, 6, '#efe8d8'); VL(g, 30, 9, 6, '#b9b0a0'); HL(g, 27, 11, 2, '#a9a4b8'); HL(g, 32, 11, 2, '#a9a4b8'); HL(g, 27, 13, 2, '#a9a4b8'); px.line(g, 33, 13, 36, 10, '#2a2a34');
      VL(g, 43, 7, 6, br); R(g, 40, 4, 7, 4, '#f3e3b3'); HL(g, 40, 4, 7, '#fff8dc'); HL(g, 41, 13, 5, '#8a6418');
    },
    glow(g) { R(g, 40, 4, 7, 4, '#fff0c0'); R(g, 39, 8, 9, 5, 'rgba(255,225,150,0.3)'); },
    light: { x: 43, y: 8, r: 22, c: '#ffdc98' } });

  D('intercom', { w: 1, d: 1, wall: true, rise: 14, label: 'Intercom',
    draw(g, o, W, H) { metal(g, 4, 1, 8, 12, '#8b93a3', false); R(g, 5, 2, 6, 4, '#15161d'); R(g, 6, 3, 4, 2, '#2f6f50'); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) PX(g, 5 + i * 2 + 1, 7 + r * 2, '#2a2a34'); PX(g, 10, 11, '#5cf29a'); },
    glow(g) { R(g, 6, 3, 4, 2, '#8cffc0'); PX(g, 10, 11, '#5cf29a'); } });

  D('fire_extinguisher', { w: 1, d: 1, wall: true, rise: 18, label: 'Fire extinguisher',
    draw(g, o, W, H) {
      R(g, 4, 0, 8, 5, '#d1423f'); R(g, 5, 1, 6, 3, '#f4efe6'); R(g, 7, 1, 2, 3, '#d1423f'); PX(g, 6, 2, '#d1423f'); PX(g, 9, 2, '#d1423f');
      R(g, 5, 9, 6, 9, '#6e1c22'); R(g, 6, 9, 4, 8, '#d1423f'); VL(g, 6, 10, 6, '#ff8a80'); VL(g, 9, 10, 7, '#8f2b3a'); R(g, 6, 12, 4, 2, '#f4efe6'); R(g, 7, 7, 2, 2, '#2a2a34'); HL(g, 6, 6, 5, '#2a2a34'); PX(g, 11, 7, '#2a2a34'); px.line(g, 5, 8, 4, 12, '#15161d');
    } });

  D('notice_board', { w: 2, d: 1, wall: true, rise: 18, label: 'Notice board',
    draw(g, o, W, H) {
      const c = '#b88a55'; R(g, 1, 1, W - 2, H - 2, '#5a3524'); R(g, 2, 2, W - 4, H - 4, c); px.speckle(g, 2, 2, W - 4, H - 4, S(c, -0.2), 0.25, 3 + (o.v | 0));
      const cs = ['#efe8d8', '#f6d960', '#ff9ad0', '#8ed6b8', '#cfe3f2', '#efe8d8'];
      for (let i = 0; i < 7; i++) { const x = 3 + Math.floor(rnd(i, o.v | 0, 1) * 21), y = 3 + Math.floor(rnd(i, o.v | 0, 2) * 8), w = 4 + (i % 3), hh = 4 + ((i + 1) % 3); R(g, x, y, w, hh, cs[i % 6]); HL(g, x + 1, y + 2, w - 2, '#8b8794'); if (hh > 4) HL(g, x + 1, y + 4, w - 3, '#8b8794'); PX(g, x + (w >> 1), y, ['#d1423f', '#3f74c9', '#4f9a52'][i % 3]); }
    } });

  D('radiator', { w: 1, d: 1, wall: true, rise: 12, label: 'Radiator',
    draw(g, o, W, H) {
      const c = o.c || '#e0dcd2'; R(g, 1, 2, 14, 9, S(c, -0.6)); for (let i = 0; i < 6; i++) { R(g, 2 + i * 2, 3, 2, 7, c); VL(g, 2 + i * 2, 3, 7, S(c, 0.3)); VL(g, 3 + i * 2, 4, 6, S(c, -0.22)); }
      HL(g, 2, 2, 12, S(c, 0.2)); R(g, 0, 8, 2, 2, '#c9982e'); PX(g, 14, 11, S(c, -0.5)); PX(g, 2, 11, S(c, -0.5)); VL(g, 15, 5, 7, '#a8781e');
    } });

  /* =========================== INDUSTRIAL =========================== */
  const RACKV = ['boxes', 'mixed', 'sparse', 'wrapped'];
  D('rack_industrial', { w: 2, d: 1, rise: 28, label: 'Pallet racking',
    draw(g, o, W, H) {
      const v = vi(o, RACKV), up = o.c || '#2f5f9c', bm = o.c2 || '#e2803a', sd = (o.v | 0) + v * 13;
      R(g, 2, 1, W - 4, H - 2, 'rgba(12,8,24,0.45)');
      for (let l = 0; l < 3; l++) {
        const yb = H - 2 - l * 14; // shelf level bottom
        if (l > 0 || true) {
          let x = 3;
          for (let k = 0; k < 4 && x < W - 6; k++) {
            const r = rnd(l, k, sd); const bw = 5 + Math.floor(r * 4), bh = 5 + Math.floor(rnd(k, l, sd + 3) * 6);
            if (v === 2 && r < 0.55) { x += bw + 1; continue; }
            if (x + bw > W - 3) break;
            if (v === 3) { carton(g, x, yb - 1, bw, 2, bh, '#b88a55'); R(g, x, yb - bh - 3, bw, bh + 2, 'rgba(225,240,250,0.45)'); VL(g, x + 1, yb - bh - 2, bh, 'rgba(255,255,255,0.5)'); }
            else if (v === 1 && r > 0.6) { drum(g, x, yb - 1, 6, 6, ['#3f74c9', '#d1423f', '#4f9a52'][k % 3]); }
            else carton(g, x, yb - 1, bw, 2, bh, MIX('#b88a55', '#d6b07a', r));
            x += bw + 1;
          }
        }
        R(g, 1, yb - 1, W - 2, 3, S(bm, -0.55)); HL(g, 1, yb - 1, W - 2, bm); HL(g, 1, yb, W - 2, S(bm, -0.2));
      }
      for (const x of [0, W - 3]) { R(g, x, 0, 3, H, S(up, -0.6)); VL(g, x + 1, 1, H - 2, up); for (let y = 3; y < H - 2; y += 3) PX(g, x + 1, y, S(up, -0.45)); }
      R(g, 1, 1, W - 2, 1, S(up, -0.2));
    } });

  const PALV = ['boxes', 'sacks', 'wrapped', 'empty'];
  function palletBase(g, W, H) { const c = '#a67444'; R(g, 0, H - 4, W, 4, S(c, -0.6)); HL(g, 0, H - 4, W, S(c, 0.25)); R(g, 1, H - 3, 3, 2, '#2a1c12'); R(g, 6, H - 3, 4, 2, '#2a1c12'); R(g, 12, H - 3, 3, 2, '#2a1c12'); HL(g, 1, H - 1, W - 2, c); }
  D('pallet', { w: 1, d: 1, rise: 12, label: 'Pallet',
    draw(g, o, W, H) {
      const v = vi(o, PALV), c = '#a67444';
      if (v === 3) { R(g, 0, 12, W, 12, S(c, -0.6)); for (let i = 0; i < 5; i++) { R(g, 1, 13 + i * 2 + (i > 2 ? 1 : 0), W - 2, 2, i & 1 ? S(c, 0.08) : c); HL(g, 1, 13 + i * 2 + (i > 2 ? 1 : 0), W - 2, S(c, 0.25)); } R(g, 0, H - 4, W, 4, S(c, -0.6)); palletBase(g, W, H); return; }
      palletBase(g, W, H);
      if (v === 0) { carton(g, 1, H - 4, 7, 12, 6, '#b88a55'); carton(g, 8, H - 4, 7, 12, 6, '#c69a62'); carton(g, 2, H - 10, 8, 9, 6, '#c69a62'); carton(g, 10, H - 10, 5, 8, 5, '#a87c4a'); }
      else if (v === 1) { for (let r = 0; r < 3; r++) { const y = H - 5 - r * 5, s = '#d6c59a'; px.rrect(g, 1 + (r & 1), y - 11, 13, 16, S(s, -0.55), 2); px.rrect(g, 2 + (r & 1), y - 10, 11, 9, S(s, 0.12), 1); R(g, 2 + (r & 1), y - 1, 11, 4, s); HL(g, 2 + (r & 1), y + 2, 11, S(s, -0.25)); if (r === 2) { R(g, 6, y - 7, 5, 3, '#a2513d'); } } }
      else { carton(g, 1, H - 4, 14, 11, 14, '#b88a55'); R(g, 1, 1, 14, H - 5, 'rgba(225,240,250,0.48)'); VL(g, 3, 2, H - 8, 'rgba(255,255,255,0.6)'); VL(g, 6, 5, 8, 'rgba(255,255,255,0.3)'); px.line(g, 2, 15, 13, 12, 'rgba(255,255,255,0.4)'); R(g, 9, 17, 4, 3, '#efe8d8'); HL(g, 10, 18, 2, '#16121f'); }
    } });

  const CRV = ['plain', 'lhal', 'fragile', 'open'];
  D('crate', { w: 1, d: 1, rise: 10, label: 'Crate',
    draw(g, o, W, H) {
      const v = vi(o, CRV), c = o.c || '#a67444';
      box(g, 1, H, 14, 13, 12, c, S(c, 0.2));
      for (let i = 1; i < 4; i++) VL(g, 1 + i * 3 + (i > 1 ? 1 : 0), 2, 11, S(c, -0.05)); R(g, 2, 2, 12, 2, S(c, 0.38)); R(g, 2, 11, 12, 2, S(c, 0.1)); PX(g, 3, 3, S(c, -0.3)); PX(g, 12, 3, S(c, -0.3)); PX(g, 3, 12, S(c, -0.3)); PX(g, 12, 12, S(c, -0.3));
      R(g, 2, H - 11, 2, 10, S(c, 0.12)); R(g, 12, H - 11, 2, 10, S(c, -0.2)); HL(g, 2, H - 3, 12, S(c, -0.25)); HL(g, 2, H - 7, 12, S(c, -0.2));
      if (v === 0) { px.line(g, 4, H - 3, 11, H - 10, S(c, -0.32)); px.line(g, 4, H - 10, 11, H - 3, S(c, -0.32)); }
      else if (v === 1) { R(g, 4, H - 9, 8, 6, S(c, 0.05)); px.text(g, 'LH', 4, H - 9, '#3a2412', { sp: 1 }); HL(g, 4, H - 3, 8, '#3a2412'); }
      else if (v === 2) { R(g, 4, H - 10, 8, 7, '#d1423f'); px.text(g, '!', 7, H - 9, '#f4efe6'); PX(g, 5, H - 5, '#f4efe6'); PX(g, 10, H - 5, '#f4efe6'); }
      else { R(g, 3, 3, 10, 9, '#2a1c12'); px.speckle(g, 3, 3, 10, 9, '#e6cf82', 0.7, 4); px.speckle(g, 3, 3, 10, 9, '#b89a4a', 0.25, 9); R(g, 6, 5, 4, 4, '#6d7a8c'); HL(g, 6, 5, 4, '#b8c4d0'); }
    } });

  const BARV = ['plain', 'hazard', 'rusty', 'open'];
  D('barrel', { w: 1, d: 1, rise: 12, label: 'Steel drum',
    draw(g, o, W, H) {
      const v = vi(o, BARV), c = o.c || ['#3f74c9', '#3a3d4a', '#8a5a3a', '#4f9a52'][v]; shadow(g, 2, H - 1, 12);
      drum(g, 2, H - 1, 12, 15, c, v === 3 ? '#16121f' : S(c, 0.22));
      const y0 = H - 1 - 15 - 2.5; for (const yy of [5, 10]) { HL(g, 3, Math.round(y0 + yy + 2), 10, S(c, -0.3)); HL(g, 3, Math.round(y0 + yy + 1), 10, S(c, 0.22)); }
      if (v === 1) { for (let i = 0; i < 12; i++) { const yy = H - 12; R(g, 2 + i, yy, 1, 4, ((i + 0) >> 1) & 1 ? '#f6d960' : '#16121f'); } PX(g, 2, H - 12, S(c, -0.6)); PX(g, 13, H - 12, S(c, -0.6)); }
      if (v === 2) { px.speckle(g, 3, 8, 10, 16, '#5a2e1c', 0.3, 7); px.speckle(g, 3, 8, 10, 16, '#c4703a', 0.12, 2); }
      if (v === 3) { px.ellipse(g, 7.5, 6, 4, 1.5, '#2b5f8e'); PX(g, 6, 6, '#8fd0ff'); } else { PX(g, 10, 5, '#15161d'); PX(g, 5, 6, S(c, 0.5)); }
    } });

  D('conveyor', { w: 2, d: 1, rise: 8, scalable: true, frames: 4, fps: 6, label: 'Conveyor',
    draw(g, o, W, H) {
      const f = o.frame | 0, c = '#6d7a8c';
      // legs
      for (let x = 2; x < W; x += 14) { R(g, x, H - 9, 2, 9, S(c, -0.5)); R(g, x, H - 2, 4, 2, S(c, -0.5)); }
      R(g, 0, H - 6, W, 1, S(c, -0.4));
      // side rails + belt
      R(g, 0, 3, W, 15, S(c, -0.65)); R(g, 0, 4, W, 2, c); HL(g, 0, 4, W, S(c, 0.35)); R(g, 0, 15, W, 3, c); HL(g, 0, 15, W, S(c, 0.35)); HL(g, 0, 17, W, S(c, -0.3));
      R(g, 0, 6, W, 9, '#23232c'); for (let x = -32; x < W + 32; x += 8) { const xx = x + f * 2; VL(g, xx, 6, 9, '#34343f'); }
      for (let x = 0; x < W; x += 4) PX(g, x, 16, '#ffcf5a' ); for (let x = 2; x < W; x += 8) PX(g, x, 5, S(c, -0.4));
      // parcels (period 32px, 8px per frame)
      for (let x = -32, n = 0; x < W + 32; x += 32, n++) {
        const xx = x + f * 8 + 4, k = ((n % 3) + 3) % 3;
        g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
        if (k === 0) carton(g, xx, 14, 9, 6, 6, '#b88a55'); else if (k === 1) { carton(g, xx + 1, 14, 7, 5, 4, '#c69a62'); R(g, xx + 3, 6, 3, 2, '#efe8d8'); } else { box(g, xx, 14, 10, 6, 3, '#3f74c9'); HL(g, xx + 2, 7, 5, '#efe8d8'); }
        const x2 = xx + 16; if (k !== 1) { box(g, x2, 13, 6, 4, 3, '#efe8d8'); PX(g, x2 + 2, 8, '#d1423f'); }
        g.restore();
      }
    } });

  D('machine_press', { w: 2, d: 2, rise: 22, frames: 3, fps: 3, label: 'Hydraulic press',
    draw(g, o, W, H) {
      const f = o.frame | 0, c = o.c || '#3f7a6a', st = '#8b93a3';
      // base block
      box(g, 1, H, W - 2, 16, 14, c); for (let i = 2; i < W - 3; i += 4) { R(g, i, H - 4, 2, 3, '#f6d960'); R(g, i + 2, H - 4, 2, 3, '#16121f'); }
      R(g, 6, H - 11, 20, 5, S(c, -0.3)); HL(g, 7, H - 9, 18, S(c, -0.5));
      // bed plate + workpiece
      R(g, 6, 27, 20, 9, S(st, -0.55)); R(g, 7, 28, 18, 7, S(st, 0.1)); HL(g, 7, 28, 18, S(st, 0.4)); R(g, 12, 30, 8, 3, f === 2 ? '#ffb060' : '#c9d0d8'); HL(g, 12, 30, 8, f === 2 ? '#ffe9a0' : '#f4f6fa');
      // columns
      for (const x of [3, W - 7]) { R(g, x, 6, 4, 26, S(st, -0.6)); R(g, x + 1, 6, 2, 25, st); VL(g, x + 1, 6, 25, S(st, 0.4)); }
      // crosshead
      box(g, 1, 14, W - 2, 6, 8, c); R(g, 12, 8, 8, 4, '#f6d960'); px.text(g, '!', 15, 8, '#16121f');
      // ram
      const ry = [0, 6, 12][f]; R(g, 12, 14, 8, 3 + ry, S(st, -0.55)); R(g, 13, 14, 6, 2 + ry, S(st, 0.2)); VL(g, 14, 14, 2 + ry, S(st, 0.5)); R(g, 10, 16 + ry, 12, 4, S(st, -0.6)); R(g, 11, 17 + ry, 10, 2, st);
      // control box
      R(g, W - 6, 34, 5, 8, '#2a2a34'); PX(g, W - 5, 36, '#5cf29a'); PX(g, W - 3, 36, '#ff6464'); PX(g, W - 4, 39, '#ffb52e');
    },
    glow(g, o, W, H) { const f = o.frame | 0; PX(g, W - 5, 36, '#5cf29a'); PX(g, W - 3, 36, '#ff6464'); if (f === 2) { R(g, 12, 30, 8, 3, '#ffd080'); for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, r = 5 + (k % 3) * 2; PX(g, Math.round(16 + Math.cos(a) * r), Math.round(31 - Math.abs(Math.sin(a)) * r * 0.6), k & 1 ? '#fff6c0' : '#ffb040'); } } },
    light(o) { return { x: 16, y: 31, r: 14, c: '#ffb060' }; } });

  D('lathe', { w: 2, d: 1, rise: 12, label: 'Lathe',
    draw(g, o, W, H) {
      const c = o.c || '#4f8a6a', st = '#8b93a3';
      R(g, 2, H - 9, 6, 9, S(c, -0.6)); R(g, 3, H - 8, 4, 7, S(c, -0.15)); R(g, W - 8, H - 9, 6, 9, S(c, -0.6)); R(g, W - 7, H - 8, 4, 7, S(c, -0.15)); R(g, 8, H - 5, W - 16, 3, 'rgba(12,8,24,0.35)');
      box(g, 0, H - 8, W, 9, 5, c); R(g, 9, 11, 20, 2, S(st, -0.4)); HL(g, 9, 11, 20, S(st, 0.3)); R(g, 9, 14, 20, 1, S(st, -0.2));
      box(g, 0, H - 9, 9, 8, 9, S(c, 0.05)); px.circle(g, 2.5, H - 14, 1.5, '#15161d'); PX(g, 6, H - 15, '#ff6464'); PX(g, 6, H - 13, '#5cf29a');
      R(g, 9, 5, 3, 7, S(st, -0.6)); R(g, 10, 6, 2, 5, st); PX(g, 10, 6, '#f4f6fa');
      R(g, 12, 7, 12, 3, '#b8c4d0'); HL(g, 12, 7, 12, '#f4f6fa'); HL(g, 12, 9, 12, '#6d7a8c'); px.speckle(g, 14, 12, 8, 2, '#e8b830', 0.3, 3);
      box(g, 24, H - 10, 6, 5, 7, S(c, -0.05)); HL(g, 22, 8, 3, st); px.circle(g, 29.5, H - 6.5, 1.5, '#15161d'); PX(g, 29, H - 7, '#c9d0d8');
      box(g, 15, H - 10, 5, 4, 3, '#3a3d4a'); VL(g, 17, 9, 3, '#c9d0d8');
    } });

  D('control_panel', { w: 1, d: 1, rise: 14, label: 'Control panel',
    btn(g) { const cs = ['#ff5c5c', '#5cf29a', '#ffcf5a', '#5cf29a', '#3ff0ff', '#ff5c5c']; for (let i = 0; i < 6; i++) PX(g, 3 + (i % 3) * 2, 8 + Math.floor(i / 3) * 2, cs[i]); R(g, 10, 7, 3, 2, '#5cf29a'); },
    draw(g, o, W, H) {
      const c = o.c || '#6d7a8c';
      box(g, 1, H, 14, 3, 14, c); // pedestal
      // slanted console top
      R(g, 0, 4, 16, 10, S(c, -0.62)); R(g, 1, 5, 14, 8, '#2a2a34'); HL(g, 1, 5, 14, '#565b6e'); R(g, 1, 13, 14, 1, S(c, 0.3));
      R(g, 9, 6, 5, 4, '#15161d'); R(g, 10, 7, 3, 2, '#2f6f50'); px.circle(g, 11, 11, 1, '#c9d0d8'); PX(g, 11, 11, '#d1423f');
      this.btn(g); R(g, 3, H - 10, 10, 7, S(c, -0.25)); for (let i = 0; i < 3; i++) HL(g, 4, H - 9 + i * 2, 8, S(c, -0.5));
      R(g, 4, 1, 2, 4, '#3a3d4a'); px.circle(g, 4.5, 1, 1.5, '#ff5c5c');
    },
    glow(g) { this.btn(g); px.circle(g, 4.5, 1, 1.5, '#ff7a7a'); },
    light: { x: 6, y: 9, r: 9, c: '#8cffc0' } });

  D('forklift', { w: 2, d: 1, rise: 16, rot: true, label: 'Forklift',
    draw(g, o, W, H) {
      const c = o.c || '#f0b443', dk = '#2a2a34', st = '#565b6e', rot = o.rot | 0;
      if (rot === 0 || rot === 3) {
        const cv = px.sprite(W, H, (q) => {
          shadow(q, 2, H - 1, 26);
          // mast + forks (east)
          R(q, 23, 2, 3, H - 5, S(st, -0.5)); VL(q, 24, 3, H - 7, '#8b93a3'); R(q, 26, H - 6, 6, 2, st); HL(q, 26, H - 6, 6, '#b8c4d0'); R(q, 26, H - 12, 1, 6, st); R(q, 22, 2, 5, 1, dk);
          // body
          R(q, 2, H - 15, 20, 11, S(c, -0.62)); R(q, 3, H - 14, 18, 9, c); HL(q, 3, H - 14, 18, S(c, 0.4)); R(q, 3, H - 8, 18, 3, S(c, -0.22));
          R(q, 2, H - 16, 7, 6, S(c, -0.62)); R(q, 3, H - 15, 5, 5, S(c, -0.1)); // counterweight
          for (let i = 0; i < 3; i++) R(q, 4 + i * 2, H - 13, 1, 3, dk);
          // overhead guard
          R(q, 8, 3, 14, 2, dk); HL(q, 8, 3, 14, st); VL(q, 9, 5, 9, dk); VL(q, 20, 5, 8, dk); VL(q, 21, 5, 8, st);
          // seat + wheel
          R(q, 11, H - 18, 5, 5, '#15161d'); R(q, 11, H - 21, 2, 4, '#15161d'); px.line(q, 18, H - 15, 19, H - 19, st); PX(q, 18, H - 20, dk);
          // wheels
          px.circle(q, 6.5, H - 4, 3.5, '#15161d'); px.circle(q, 6.5, H - 4, 1.5, st); px.circle(q, 18.5, H - 4.5, 4, '#15161d'); px.circle(q, 18.5, H - 4.5, 1.8, st);
          R(q, 12, H - 11, 6, 3, '#16121f'); px.text(q, 'LH', 11, H - 12, '#16121f', { sp: 0 });
          PX(q, 9, 2, '#ffb52e'); PX(q, 10, 2, '#ffb52e');
        });
        g.drawImage(rot === 0 ? cv : px.flipX(cv), 0, 0);
      } else {
        const south = rot === 1;
        shadow(g, 1, H - 1, 14);
        if (!south) { // facing north: mast at the far end, we see the counterweight
          R(g, 3, 1, 2, 22, S(st, -0.5)); R(g, 11, 1, 2, 22, S(st, -0.5)); VL(g, 3, 2, 20, '#8b93a3'); VL(g, 11, 2, 20, '#8b93a3'); HL(g, 3, 1, 10, dk); HL(g, 3, 9, 10, st); R(g, 2, 17, 2, 10, st); R(g, 12, 17, 2, 10, st);
          R(g, 2, 14, 12, 3, dk); R(g, 3, 14, 10, 2, st);
          VL(g, 3, 16, 14, dk); VL(g, 12, 16, 14, dk);
          R(g, 1, 24, 14, 20, S(c, -0.62)); R(g, 2, 25, 12, 12, S(c, 0.18)); HL(g, 2, 25, 12, S(c, 0.45)); R(g, 5, 26, 6, 6, '#15161d'); R(g, 5, 31, 6, 2, '#2a2a34');
          R(g, 2, 37, 12, 6, c); HL(g, 2, 37, 12, S(c, 0.3)); HL(g, 2, 42, 12, S(c, -0.25)); for (let i = 0; i < 4; i++) R(g, 4 + i * 2, 39, 1, 3, dk); PX(g, 2, 38, '#ff5c5c'); PX(g, 13, 38, '#ff5c5c');
          R(g, 0, 40, 2, 6, '#15161d'); R(g, 14, 40, 2, 6, '#15161d');
        } else { // facing south: mast + forks toward the camera
          R(g, 1, 6, 14, 22, S(c, -0.62)); R(g, 2, 7, 12, 14, S(c, 0.18)); HL(g, 2, 7, 12, S(c, 0.45)); R(g, 4, 9, 8, 3, S(c, -0.15)); R(g, 5, 13, 6, 6, '#15161d'); R(g, 5, 13, 6, 2, '#2a2a34');
          R(g, 2, 21, 12, 7, c); R(g, 2, 2, 12, 2, dk); HL(g, 2, 2, 12, st); VL(g, 2, 4, 6, dk); VL(g, 13, 4, 6, dk);
          R(g, 3, 8, 2, 30, S(st, -0.5)); R(g, 11, 8, 2, 30, S(st, -0.5)); VL(g, 3, 9, 28, '#8b93a3'); VL(g, 11, 9, 28, '#8b93a3'); HL(g, 3, 8, 10, dk); HL(g, 3, 20, 10, st); HL(g, 3, 30, 10, st);
          R(g, 0, 26, 3, 8, '#15161d'); R(g, 13, 26, 3, 8, '#15161d'); VL(g, 1, 27, 6, st); VL(g, 14, 27, 6, st);
          R(g, 3, 36, 3, 11, st); R(g, 10, 36, 3, 11, st); VL(g, 3, 36, 11, '#b8c4d0'); VL(g, 10, 36, 11, '#b8c4d0'); HL(g, 3, 36, 10, dk);
          PX(g, 2, 22, '#fff6c0'); PX(g, 13, 22, '#fff6c0');
        }
      }
    } });

  D('hand_truck', { w: 1, d: 1, rise: 14, label: 'Hand truck',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f'; shadow(g, 2, H - 1, 12);
      VL(g, 4, 2, H - 6, c); VL(g, 11, 2, H - 6, c); VL(g, 5, 2, H - 6, S(c, -0.4)); VL(g, 12, 2, H - 6, S(c, -0.4)); HL(g, 4, 2, 9, c); HL(g, 4, 1, 9, '#15161d'); HL(g, 5, 9, 7, c); HL(g, 5, 15, 7, c);
      if (o.v !== 'empty' && o.v !== 1) { carton(g, 3, H - 3, 10, 4, 8, '#b88a55'); carton(g, 4, H - 14, 8, 3, 5, '#c69a62'); }
      R(g, 2, H - 4, 12, 2, '#8b93a3'); HL(g, 2, H - 4, 12, '#c9d0d8'); px.circle(g, 3, H - 3.5, 2.5, '#15161d'); px.circle(g, 12, H - 3.5, 2.5, '#15161d'); PX(g, 3, H - 4, '#8b93a3'); PX(g, 12, H - 4, '#8b93a3');
    } });

  D('time_clock', { w: 1, d: 1, wall: true, rise: 16, label: 'Time clock',
    draw(g, o, W, H) {
      metal(g, 1, 1, 8, 11, '#6d7a8c', false); R(g, 2, 3, 6, 3, '#15161d'); px.text(g, '9', 3, 3, '#5cf29a', { sp: 0 }); PX(g, 6, 4, '#5cf29a'); PX(g, 7, 4, '#5cf29a'); R(g, 3, 8, 4, 1, '#15161d'); PX(g, 7, 10, '#ff6464');
      R(g, 10, 2, 6, 13, '#4a3226'); for (let i = 0; i < 4; i++) { R(g, 11, 3 + i * 3, 4, 2, i === 2 ? '#2a1c12' : '#efe8d8'); if (i !== 2) PX(g, 12, 3 + i * 3, ['#d1423f', '#3f74c9', '#4f9a52', '#f0b443'][i]); }
    },
    glow(g) { px.text(g, '9', 3, 3, '#8cffc0', { sp: 0 }); PX(g, 6, 4, '#8cffc0'); PX(g, 7, 4, '#8cffc0'); PX(g, 7, 10, '#ff6464'); } });

  const LOCV = ['closed', 'open', 'dented'];
  D('locker', { w: 1, d: 1, rise: 22, label: 'Lockers',
    draw(g, o, W, H) {
      const v = vi(o, LOCV), c = o.c || '#5a7896';
      box(g, 0, H, 16, 8, 29, c, S(c, 0.2));
      for (let k = 0; k < 2; k++) {
        const x = 1 + k * 7, y = H - 28;
        R(g, x, y, 7, 27, S(c, -0.4)); R(g, x + 1, y, 5, 26, k ? S(c, -0.06) : c); VL(g, x + 1, y, 26, S(c, 0.25));
        for (let i = 0; i < 3; i++) HL(g, x + 2, y + 2 + i * 2, 3, S(c, -0.5)); for (let i = 0; i < 2; i++) HL(g, x + 2, y + 21 + i * 2, 3, S(c, -0.5));
        PX(g, x + 5, y + 13, '#c9d0d8'); PX(g, x + 5, y + 14, '#2a2a34'); if (!(o.item && k === 0)) R(g, x + 2, y + 9, 3, 2, '#efe8d8');
      }
      if (o.item) px.text(g, String(o.item).slice(0, 1), 3, H - 20, '#f4efe6', { sp: 0 });
      if (v === 1) { R(g, 2, H - 28, 5, 26, '#0e0d14'); R(g, 3, H - 25, 3, 9, o.c2 || '#e2803a'); HL(g, 2, H - 26, 5, '#565b6e'); R(g, 2, H - 8, 5, 3, '#6b4a34'); R(g, 0, H - 28, 2, 27, S(c, 0.3)); VL(g, 0, H - 28, 27, S(c, -0.5)); }
      if (v === 2) { px.line(g, 10, H - 18, 13, H - 9, S(c, -0.45)); px.line(g, 11, H - 18, 14, H - 10, S(c, 0.3)); R(g, 9, H - 7, 4, 3, '#f6d960'); PX(g, 10, H - 6, '#16121f'); PX(g, 3, H - 6, S(c, -0.5)); px.line(g, 2, H - 14, 5, H - 12, S(c, -0.4)); }
    } });

  D('tool_chest', { w: 1, d: 1, rise: 12, label: 'Tool chest',
    draw(g, o, W, H) {
      const c = o.c || '#c2302e'; shadow(g, 1, H - 1, 14);
      PX(g, 2, H - 1, '#15161d'); PX(g, 3, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d');
      box(g, 1, H - 1, 14, 9, 17, c);
      for (let i = 0; i < 5; i++) { const y = H - 17 + i * 3; R(g, 2, y, 12, 3, S(c, -0.35)); R(g, 2, y, 12, 2, i === 4 ? S(c, -0.1) : c); HL(g, 4, y + 1, 8, '#c9d0d8'); }
      R(g, 3, 3, 10, 6, '#2a2a34'); px.line(g, 4, 7, 9, 4, '#c9d0d8'); PX(g, 4, 7, '#8b93a3'); R(g, 10, 5, 2, 3, '#f0b443'); HL(g, 5, 5, 3, '#3f74c9');
    } });

  const WBNV = ['tools', 'parts', 'solder'];
  D('workbench', { w: 2, d: 1, rise: 12, label: 'Workbench',
    draw(g, o, W, H) {
      const v = vi(o, WBNV), c = o.c || '#b08050', st = '#565b6e';
      R(g, 2, H - 9, W - 4, 4, 'rgba(12,8,24,0.42)'); R(g, 3, H - 6, W - 6, 2, st); HL(g, 3, H - 6, W - 6, '#8b93a3');
      R(g, 5, H - 5, 5, 3, '#c2302e'); R(g, 14, H - 5, 6, 3, '#3a3d4a'); R(g, 23, H - 4, 4, 2, '#b88a55');
      table(g, 0, H, W, 13, 12, c, st, 4);
      // vice
      R(g, 2, 6, 6, 5, S('#3f74c9', -0.55)); R(g, 3, 6, 4, 4, '#3f74c9'); HL(g, 3, 6, 4, '#8fb8ff'); R(g, 1, 4, 8, 2, '#8b93a3'); HL(g, 1, 4, 8, '#d4dae4'); HL(g, 0, 9, 3, '#c9d0d8');
      if (v === 0) { px.line(g, 12, 10, 18, 5, '#8a5a36'); R(g, 17, 3, 4, 3, '#6d7a8c'); HL(g, 17, 3, 4, '#c9d0d8'); px.line(g, 22, 5, 27, 10, '#c9d0d8'); PX(g, 21, 4, '#c9d0d8'); PX(g, 23, 4, '#c9d0d8'); R(g, 25, 3, 4, 2, '#f0b443'); HL(g, 12, 13, 5, '#d1423f'); }
      else if (v === 1) { R(g, 12, 4, 9, 7, '#565b6e'); R(g, 13, 5, 7, 5, '#8b93a3'); px.circle(g, 16, 7, 2, '#3a3d4a'); PX(g, 16, 7, '#c9d0d8'); px.circle(g, 25.5, 8, 2.5, '#c9982e'); px.circle(g, 25.5, 8, 1, '#3a2412'); PX(g, 22, 12, '#c9d0d8'); PX(g, 28, 12, '#c9d0d8'); px.speckle(g, 10, 11, 12, 3, '#2a2a34', 0.2, 4); }
      else { R(g, 12, 5, 10, 7, '#2f6b47'); px.speckle(g, 12, 5, 10, 7, '#c9982e', 0.2, 6); R(g, 14, 7, 3, 2, '#15161d'); px.line(g, 28, 3, 23, 9, '#3f74c9'); PX(g, 23, 9, '#ffe9a0'); R(g, 26, 9, 4, 3, '#2a2a34'); PX(g, 27, 10, '#ff6464'); mug(g, 10, 3, '#efe8d8'); }
    },
    glow(g, o) { if (vi(o, WBNV) === 2) { PX(g, 23, 9, '#fff6c0'); PX(g, 22, 9, 'rgba(255,220,140,0.6)'); PX(g, 27, 10, '#ff6464'); } } });

  D('welding_station', { w: 1, d: 1, rise: 14, frames: 2, fps: 6, label: 'Welding station',
    draw(g, o, W, H) {
      shadow(g, 1, H - 1, 14);
      // gas cylinder
      R(g, 11, 4, 4, H - 5, '#1f3a2c'); R(g, 12, 4, 2, H - 6, '#3f7a52'); VL(g, 12, 5, H - 8, '#7cc48e'); R(g, 12, 2, 2, 2, '#c9982e'); PX(g, 12, 1, '#c9d0d8');
      // welder box
      box(g, 0, H - 1, 11, 7, 12, o.c || '#d1423f'); R(g, 2, H - 11, 7, 4, '#2a2a34'); px.circle(g, 3.5, H - 9, 1, '#c9d0d8'); px.circle(g, 7.5, H - 9, 1, '#c9d0d8'); HL(g, 2, H - 5, 7, '#f6d960'); PX(g, 1, H - 2, '#15161d'); PX(g, 9, H - 2, '#15161d');
      // cable + torch
      px.line(g, 5, 10, 3, 6, '#15161d'); px.line(g, 3, 6, 6, 3, '#15161d'); R(g, 6, 2, 3, 2, '#8b93a3'); PX(g, 9, 3, '#c9982e');
      if ((o.frame | 0) === 0) { PX(g, 10, 3, '#bfe4ff'); }
    },
    glow(g, o) { if ((o.frame | 0) === 0) { PX(g, 10, 3, '#ffffff'); PX(g, 11, 2, '#9fd8ff'); PX(g, 10, 1, '#9fd8ff'); PX(g, 9, 5, '#9fd8ff'); PX(g, 12, 4, '#ffe9a0'); PX(g, 8, 0, '#ffe9a0'); } else PX(g, 10, 3, '#ffb060'); },
    light(o) { return { x: 10, y: 3, r: 16, c: '#a8d8ff' }; } });

  D('dumpster_indoor', { w: 2, d: 1, rise: 12, label: 'Rolling bin',
    draw(g, o, W, H) {
      const c = o.c || '#2f6b8a'; shadow(g, 2, H - 1, 28);
      for (const x of [3, 26]) { R(g, x, H - 3, 3, 3, '#15161d'); PX(g, x + 1, H - 2, '#8b93a3'); }
      box(g, 1, H - 2, 30, 12, 13, c);
      R(g, 2, 2, 28, 10, '#16121f'); px.speckle(g, 3, 3, 26, 8, '#b88a55', 0.3, 5); px.speckle(g, 3, 3, 26, 8, '#efe8d8', 0.14, 8); px.speckle(g, 3, 3, 26, 8, '#3a3d4a', 0.3, 2); R(g, 8, 4, 7, 4, '#b88a55'); HL(g, 8, 4, 7, '#d6b07a'); R(g, 19, 6, 5, 4, '#2a2a34');
      for (let i = 0; i < 4; i++) VL(g, 4 + i * 8, H - 14, 11, S(c, -0.25)); HL(g, 1, H - 15, 30, S(c, 0.45)); R(g, 13, H - 10, 6, 4, '#efe8d8'); px.text(g, 'R', 15, H - 10, c, { sp: 0 });
      R(g, 0, H - 13, 1, 3, '#15161d'); R(g, 31, H - 13, 1, 3, '#15161d');
    } });

  D('generator', { w: 2, d: 1, rise: 14, label: 'Generator',
    lamps(g, H) { PX(g, 4, H - 14, '#5cf29a'); PX(g, 6, H - 14, '#ffb52e'); PX(g, 8, H - 14, '#ff5c5c'); R(g, 4, H - 11, 5, 2, '#5cf29a'); },
    draw(g, o, W, H) {
      const c = o.c || '#e8b830'; shadow(g, 1, H - 1, 30);
      R(g, 1, H - 3, 30, 3, '#2a2a34'); HL(g, 1, H - 3, 30, '#565b6e');
      box(g, 0, H - 2, W, 11, 16, c);
      R(g, 2, H - 16, 9, 10, '#2a2a34'); R(g, 3, H - 12, 7, 4, '#15161d'); R(g, 4, H - 11, 5, 2, '#2f6f50'); this.lamps(g, H);
      for (let i = 0; i < 5; i++) HL(g, 13, H - 15 + i * 2, 12, S(c, -0.45)); R(g, 26, H - 15, 4, 8, S(c, -0.2)); px.text(g, 'B', 27, H - 14, '#16121f', { sp: 0 });
      for (let i = 2; i < W - 3; i += 4) { R(g, i, H - 5, 2, 2, '#16121f'); }
      R(g, 22, 0, 4, 6, '#3a3d4a'); R(g, 23, 0, 2, 5, '#6d7a8c'); R(g, 21, 0, 6, 1, '#15161d'); R(g, 5, 4, 12, 5, S(c, -0.2)); HL(g, 5, 4, 12, S(c, 0.4));
    },
    glow(g, o, W, H) { this.lamps(g, H); },
    light: { x: 6, y: 16, r: 9, c: '#8cffc0' } });

  D('pipe_stack', { w: 2, d: 1, rise: 8, label: 'Pipe stack',
    draw(g, o, W, H) {
      const c = o.c || '#8b93a3'; shadow(g, 1, H - 1, 30);
      R(g, 3, H - 3, 3, 3, '#6b4a34'); R(g, 26, H - 3, 3, 3, '#6b4a34');
      const pipe = (x, y, len) => { R(g, x, y, len, 5, S(c, -0.62)); R(g, x, y + 1, len - 1, 3, c); HL(g, x, y + 1, len - 1, S(c, 0.45)); HL(g, x, y + 3, len - 1, S(c, -0.25)); px.circle(g, x + len - 1.5, y + 2, 2.5, S(c, -0.62)); px.circle(g, x + len - 1.5, y + 2, 1.5, '#16121f'); PX(g, x + len - 3, y + 1, S(c, 0.3)); };
      for (let i = 0; i < 4; i++) pipe(1, H - 7 - i * 4, 29 - (i & 1));
      for (let i = 0; i < 3; i++) pipe(0, H - 9 - i * 4 - 6, 27 + (i & 1));
    } });

  D('cable_spool', { w: 1, d: 1, rise: 12, label: 'Cable spool',
    draw(g, o, W, H) {
      const c = '#a67444', cab = o.c || '#e2803a'; shadow(g, 1, H - 1, 14);
      // spool lying with its axle east-west: two flanges edge-on, cable drum between
      const flange = (cx, front) => { px.ellipse(g, cx, 14, 3.4, 12.5, S(c, -0.62)); px.ellipse(g, cx, 14, 2.4, 11.5, front ? c : S(c, -0.2)); VL(g, Math.round(cx - 1), 5, 18, S(c, front ? 0.3 : 0.05)); for (let y = 6; y < 23; y += 4) PX(g, Math.round(cx), y, S(c, -0.4)); };
      flange(3.5, false);
      R(g, 4, 6, 9, 17, S(cab, -0.55)); R(g, 4, 7, 9, 14, cab); for (let x = 5; x < 13; x += 2) VL(g, x, 7, 14, S(cab, -0.25)); HL(g, 4, 7, 9, S(cab, 0.4)); HL(g, 4, 8, 9, S(cab, 0.2)); HL(g, 4, 19, 9, S(cab, -0.35)); HL(g, 4, 20, 9, S(cab, -0.35));
      flange(12, true); px.ellipse(g, 12, 14, 1, 2.5, '#3a2412'); PX(g, 12, 14, '#c9d0d8');
      R(g, 1, H - 3, 3, 2, '#6b4a34'); R(g, 11, H - 3, 4, 2, '#6b4a34'); px.line(g, 8, 20, 10, 25, cab);
    } });

  D('scaffold', { w: 2, d: 1, rise: 30, label: 'Scaffold',
    draw(g, o, W, H) {
      const c = o.c || '#8b93a3', d = S(c, -0.5), pl = '#b08050';
      shadow(g, 1, H - 1, 30);
      // rear frame
      for (const x of [3, W - 4]) VL(g, x, 2, H - 14, d);
      HL(g, 3, 14, W - 6, d);
      // decks (plank tops)
      for (const y of [1, 24]) { R(g, 0, y, W, 9, S(pl, -0.6)); for (let i = 0; i < 3; i++) { R(g, 1, y + 1 + i * 2 + (i === 2 ? 1 : 0), W - 2, 2, i & 1 ? S(pl, 0.05) : S(pl, 0.2)); } R(g, 1, y + 7, W - 2, 1, S(pl, -0.25)); }
      // front frame + braces
      for (const x of [0, W - 2]) { R(g, x, 6, 2, H - 6, d); VL(g, x, 6, H - 6, c); }
      px.line(g, 2, 10, W - 3, 23, c); px.line(g, W - 3, 10, 2, 23, d); px.line(g, 2, 33, W - 3, H - 3, c); px.line(g, W - 3, 33, 2, H - 3, d);
      HL(g, 0, H - 1, 4, '#15161d'); HL(g, W - 4, H - 1, 4, '#15161d');
      R(g, 20, 0, 5, 4, '#d1423f'); HL(g, 20, 0, 5, '#ff8a80'); R(g, 6, 22, 4, 3, '#f0b443');
    } });

  /* =========================== GARAGE =========================== */
  D('car_lift', { w: 3, d: 2, rise: 20, label: 'Two-post lift',
    draw(g, o, W, H) {
      const c = o.c || '#2f5f9c', y0 = 20, st = '#6d7a8c';
      // floor plate + hazard box
      R(g, 6, y0 + 13, W - 12, 3, S(st, -0.5)); HL(g, 6, y0 + 13, W - 12, st);
      for (let x = 4; x < W - 4; x += 4) { PX(g, x, y0 + 1, '#f6d960'); PX(g, x + 1, y0 + 1, '#f6d960'); PX(g, x, H - 2, '#f6d960'); PX(g, x + 1, H - 2, '#f6d960'); }
      // swing arms (lowered)
      for (const s of [0, 1]) {
        const bx = s ? W - 6 : 5, dir = s ? -1 : 1;
        px.line(g, bx, y0 + 14, bx + dir * 12, y0 + 6, S(st, -0.55)); px.line(g, bx, y0 + 15, bx + dir * 12, y0 + 7, st); px.line(g, bx, y0 + 15, bx + dir * 12, y0 + 24, S(st, -0.55)); px.line(g, bx, y0 + 14, bx + dir * 12, y0 + 23, st);
        px.circle(g, bx + dir * 12, y0 + 6.5, 1.8, '#15161d'); px.circle(g, bx + dir * 12, y0 + 23.5, 1.8, '#15161d');
      }
      // posts
      for (const x of [0, W - 6]) {
        R(g, x, 4, 6, 34, S(c, -0.62)); R(g, x + 1, 5, 4, 32, c); VL(g, x + 1, 5, 32, S(c, 0.4)); VL(g, x + 4, 6, 31, S(c, -0.25)); R(g, x, 3, 6, 3, S(c, -0.62)); R(g, x + 1, 3, 4, 2, S(c, 0.25));
        R(g, x + 2, 9, 2, 22, '#15161d'); R(g, x + 1, 26, 4, 5, st); HL(g, x + 1, 26, 4, '#c9d0d8');
        R(g, x - (x ? 0 : 0), 36, 6, 3, S(c, -0.62)); HL(g, x + 1, 36, 4, S(c, 0.1));
      }
      // power unit on the right post + release lever
      R(g, W - 9, 12, 4, 8, '#15161d'); R(g, W - 8, 13, 2, 6, '#f0b443'); PX(g, W - 8, 13, '#fff0a0'); px.line(g, W - 9, 21, W - 11, 24, '#d1423f');
      R(g, 1, 0, 4, 4, '#f6d960'); px.text(g, '!', 2, 0, '#16121f', { sp: 0 });
    } });

  D('tire_stack', { w: 1, d: 1, rise: 10, label: 'Tyre stack',
    draw(g, o, W, H) {
      const n = o.v === 'low' || o.v === 1 ? 2 : 4; shadow(g, 1, H - 1, 14);
      for (let i = 0; i < n; i++) { const y = H - 5 - i * 5; px.ellipse(g, 7.5, y, 7, 4.2, '#0e0d14'); px.ellipse(g, 7.5, y - 1, 6.5, 3.6, '#2a2a34'); for (let x = 2; x < 14; x += 2) PX(g, x, y + 2 + (x > 3 && x < 12 ? 1 : 0), '#15161d'); HL(g, 3, y - 3, 5, '#474b5c'); }
      const ty = H - 5 - (n - 1) * 5 - 1; px.ellipse(g, 7.5, ty, 3.5, 1.8, '#0e0d14'); px.ellipse(g, 7.5, ty + 0.3, 2.2, 1, '#565b6e');
    } });

  D('engine_hoist', { w: 1, d: 1, rise: 20, label: 'Engine hoist',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f', d = S(c, -0.55); shadow(g, 1, H - 1, 14);
      // legs
      px.line(g, 2, H - 2, 12, H - 2, d); px.line(g, 3, H - 6, 13, H - 6, d); HL(g, 2, H - 3, 11, c); PX(g, 2, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 13, H - 5, '#15161d');
      // mast
      R(g, 2, 6, 3, H - 8, d); VL(g, 3, 6, H - 9, c); VL(g, 2, 7, H - 10, S(c, 0.35));
      // boom
      px.line(g, 3, 6, 14, 2, d); px.line(g, 3, 5, 14, 1, c); px.line(g, 3, 4, 13, 1, S(c, 0.3));
      // ram
      px.line(g, 5, H - 9, 9, 5, '#c9d0d8'); px.line(g, 6, H - 9, 10, 5, '#6d7a8c');
      // chain + hook
      for (let y = 3; y < 13; y += 2) PX(g, 13, y, '#c9d0d8'); for (let y = 4; y < 13; y += 2) PX(g, 13, y, '#565b6e'); PX(g, 13, 13, '#c9982e'); PX(g, 12, 14, '#c9982e'); PX(g, 13, 15, '#c9982e'); PX(g, 14, 14, '#c9982e');
    } });

  D('engine_block', { w: 1, d: 1, rise: 10, label: 'Engine on stand',
    draw(g, o, W, H) {
      const st = '#8b93a3'; shadow(g, 1, H - 1, 14);
      // stand
      R(g, 2, H - 2, 12, 2, '#8f2b3a'); HL(g, 2, H - 2, 12, '#d1423f'); VL(g, 3, H - 9, 7, '#d1423f'); VL(g, 12, H - 9, 7, '#8f2b3a'); PX(g, 2, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d');
      // block
      box(g, 3, H - 4, 10, 7, 9, st); R(g, 4, 6, 8, 5, '#3a3d4a'); for (let i = 0; i < 4; i++) { R(g, 4 + i * 2, 6, 2, 2, o.c || '#d1423f'); PX(g, 4 + i * 2, 6, '#ff8a80'); } HL(g, 4, 9, 8, '#c9982e');
      px.circle(g, 6, H - 8, 2, '#15161d'); PX(g, 6, H - 8, '#c9d0d8'); px.circle(g, 10.5, H - 7.5, 1.5, '#15161d'); px.line(g, 6, H - 10, 11, H - 9, '#15161d');
      // headers
      for (let i = 0; i < 3; i++) px.line(g, 12, 8 + i * 2, 14, 10 + i * 2, '#a8781e');
    } });

  D('oil_drum', { w: 1, d: 1, rise: 14, label: 'Oil drum & pump',
    draw(g, o, W, H) {
      const c = o.c || '#2f6b47'; px.ellipse(g, 7.5, H - 3, 8, 3, '#15161d'); px.ellipse(g, 7.5, H - 3.5, 7, 2.2, '#2a2a34'); PX(g, 3, H - 3, '#5a3a22'); PX(g, 11, H - 2, '#5a3a22');
      drum(g, 3, H - 3, 10, 13, c); R(g, 4, H - 13, 8, 5, '#f6d960'); px.text(g, 'OIL', 3, H - 13, '#16121f', { sp: 0 }); HL(g, 4, H - 7, 8, S(c, -0.3));
      // hand pump
      VL(g, 8, 2, 8, '#c9d0d8'); VL(g, 9, 3, 7, '#6d7a8c'); HL(g, 8, 2, 5, '#c9d0d8'); VL(g, 12, 2, 4, '#6d7a8c'); px.line(g, 6, 1, 3, 4, '#d1423f');
    } });

  D('diag_computer', { w: 1, d: 1, rise: 16, frames: 2, fps: 2, label: 'Diagnostic cart',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f'; shadow(g, 1, H - 1, 14);
      PX(g, 2, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d');
      box(g, 1, H - 1, 14, 6, 13, c); R(g, 3, H - 11, 10, 3, S(c, -0.35)); HL(g, 5, H - 10, 6, '#c9d0d8'); R(g, 3, H - 7, 10, 4, S(c, -0.35)); HL(g, 5, H - 6, 6, '#c9d0d8');
      R(g, 3, 13, 9, 3, '#2a2a34'); px.dither(g, 3, 14, 9, 2, '#8b93a3', 0.5);
      mon(g, 2, 1, 12, 10); scr(g, 3, 2, 10, 8, 'chart', 5, o.frame | 0); R(g, 7, 11, 2, 2, '#15161d');
      px.line(g, 14, 12, 15, 20, '#f0b443'); PX(g, 15, 21, '#15161d');
    },
    glow(g, o) { scr(g, 3, 2, 10, 8, 'chart', 5, o.frame | 0); },
    light: { x: 8, y: 6, r: 12, c: '#7fe0c0' } });

  D('air_compressor', { w: 1, d: 1, rise: 12, label: 'Air compressor',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f'; shadow(g, 1, H - 1, 14);
      // tank (horizontal)
      px.rrect(g, 1, H - 11, 14, 9, S(c, -0.62), 2); px.rrect(g, 2, H - 10, 12, 7, c, 2); HL(g, 3, H - 10, 10, S(c, 0.45)); HL(g, 3, H - 5, 10, S(c, -0.3)); VL(g, 12, H - 9, 5, S(c, -0.2));
      px.circle(g, 3.5, H - 2.5, 2, '#15161d'); PX(g, 3, H - 3, '#8b93a3'); R(g, 11, H - 3, 2, 3, '#2a2a34');
      // motor + pump head
      box(g, 3, H - 10, 7, 4, 5, '#3a3d4a'); for (let i = 0; i < 3; i++) VL(g, 4 + i * 2, H - 14, 3, '#15161d'); box(g, 10, H - 10, 4, 3, 4, '#6d7a8c');
      px.circle(g, 12, 5, 1.5, '#efe8d8'); PX(g, 12, 5, '#d1423f');
      // hose
      px.circle(g, 13, H - 6, 2, '#f0b443'); PX(g, 13, H - 6, c);
    } });

  D('fuel_pump', { w: 1, d: 2, rise: 18, label: 'Fuel pump',
    disp(g, glow) { R(g, 4, 13, 8, 5, glow ? '#c8ffd8' : '#cfe8d4'); px.text(g, '48', 5, 13, glow ? '#0c3a1c' : '#1f3a2c', { sp: 0 }); R(g, 4, 19, 8, 2, glow ? '#ffd080' : '#f6d960'); },
    draw(g, o, W, H) {
      const c = o.c || '#1f8a8a', a2 = o.c2 || '#f0803a';
      // concrete island
      px.rrect(g, 0, 18, W, H - 18, '#55535c', 2); px.rrect(g, 1, 19, W - 2, H - 23, '#b5b1a8', 2); HL(g, 2, 19, W - 4, '#d6d2c8'); R(g, 1, H - 4, W - 2, 3, '#8a8780'); for (let x = 1; x < W - 1; x += 4) R(g, x, H - 4, 2, 3, '#f6d960');
      R(g, 2, H - 16, 12, 9, 'rgba(12,8,24,0.25)');
      // pump body
      box(g, 2, H - 9, 12, 5, 27, '#e6e2da'); R(g, 3, 10, 10, 2, c); R(g, 3, 23, 10, 6, c); HL(g, 3, 23, 10, S(c, 0.35)); R(g, 3, 29, 10, 2, a2);
      R(g, 3, 12, 10, 10, '#2a2a34'); this.disp(g, false);
      px.circle(g, 8, 26, 2, '#f4efe6'); PX(g, 8, 26, a2); // Solvane sun mark
      // top sign
      R(g, 1, 0, 14, 6, S(c, -0.6)); R(g, 2, 1, 12, 4, c); px.text(g, 'SOL', 2, 1, '#f4efe6', { sp: 1 }); R(g, 7, 6, 2, 2, '#8b93a3');
      // hose + nozzle
      px.line(g, 14, 16, 15, 26, '#15161d'); px.line(g, 15, 26, 13, 33, '#15161d'); R(g, 12, 31, 3, 4, '#2a2a34'); PX(g, 12, 31, a2); R(g, 13, 14, 2, 3, '#2a2a34');
    },
    glow(g, o, W, H) { this.disp(g, true); R(g, 2, 1, 12, 4, px.rgba(o.c || '#1f8a8a', 0.5)); px.text(g, 'SOL', 2, 1, '#ffffff', { sp: 1 }); },
    light: { x: 8, y: 14, r: 16, c: '#d8fff0' } });

  D('car_wash_brush', { w: 1, d: 2, rise: 22, frames: 2, fps: 6, label: 'Car wash brush',
    draw(g, o, W, H) {
      const f = o.frame | 0, a = o.c || '#3f74c9', b = o.c2 || '#d1423f', st = '#8b93a3';
      // floor rail + drain
      R(g, 6, 24, 4, H - 26, '#3a3d4a'); VL(g, 7, 24, H - 26, '#6d7a8c'); px.ellipse(g, 7.5, H - 4, 7.5, 3, 'rgba(12,8,24,0.3)');
      // gantry arm
      R(g, 0, 0, W, 4, S(st, -0.6)); R(g, 0, 1, W, 2, st); HL(g, 0, 1, W, '#d4dae4'); R(g, 7, 3, 2, 4, '#565b6e');
      // brush drum
      for (let y = 6; y < H - 5; y++) {
        const t = (y - 6) / (H - 11), hw = 5 + Math.round(Math.sin(t * 3.14) * 2.4), band = ((y + f * 2) >> 2) & 1;
        const col = band ? a : b;
        HL(g, 8 - hw, y, hw * 2, S(col, -0.15)); HL(g, 8 - hw + 1, y, hw, col); PX(g, 8 - hw + 1 + ((y * 7 + f * 3) % Math.max(1, hw)), y, S(col, 0.45)); PX(g, 8 - hw, y, S(col, -0.55)); PX(g, 7 + hw, y, S(col, -0.55));
        if ((y + f) % 3 === 0) { PX(g, 8 - hw - 1, y, col); PX(g, 8 + hw, y, S(col, -0.3)); }
      }
      PX(g, 3, H - 3, '#bfe4ff'); PX(g, 11, H - 2, '#bfe4ff'); PX(g, 7, H - 1, '#bfe4ff');
    } });

  /* =========================== MEDICAL =========================== */
  D('hospital_bed', { w: 1, d: 2, rise: 10, rot: true, label: 'Hospital bed',
    draw(g, o, W, H) {
      const rot = o.rot | 0, fr = '#b8c4d0', sh = '#f4f2ee', bl = o.c || '#7fb4d6';
      if (rot === 0 || rot === 3) {
        const hn = rot === 0; // head north
        shadow(g, 1, H - 1, 14); PX(g, 2, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d'); VL(g, 2, H - 6, 5, '#6d7a8c'); VL(g, 13, H - 6, 5, '#6d7a8c');
        R(g, 1, 4, 14, H - 9, S(fr, -0.6)); R(g, 2, 5, 12, H - 13, sh); R(g, 1, H - 8, 14, 3, S(fr, -0.2)); HL(g, 1, H - 8, 14, '#f4f6fa');
        if (hn) { R(g, 1, 0, 14, 6, S(fr, -0.6)); R(g, 2, 1, 12, 4, fr); HL(g, 2, 1, 12, '#f4f6fa'); px.rrect(g, 4, 6, 8, 5, '#d9d6cf', 1); px.rrect(g, 4, 6, 8, 4, '#ffffff', 1); R(g, 2, 15, 12, H - 23, bl); HL(g, 2, 15, 12, S(bl, 0.4)); R(g, 2, 13, 12, 2, sh); VL(g, 13, 16, H - 25, S(bl, -0.25)); R(g, 1, H - 11, 14, 4, S(fr, -0.6)); R(g, 2, H - 10, 12, 2, fr); }
        else { R(g, 2, 5, 12, H - 24, bl); HL(g, 2, 5, 12, S(bl, 0.4)); R(g, 2, H - 20, 12, 2, sh); px.rrect(g, 4, H - 17, 8, 5, '#d9d6cf', 1); px.rrect(g, 4, H - 17, 8, 4, '#ffffff', 1); R(g, 1, 2, 14, 3, S(fr, -0.6)); HL(g, 2, 3, 12, fr); R(g, 1, H - 14, 14, 9, S(fr, -0.6)); R(g, 2, H - 13, 12, 7, fr); HL(g, 2, H - 13, 12, '#f4f6fa'); for (let i = 0; i < 3; i++) VL(g, 4 + i * 4, H - 11, 4, S(fr, -0.3)); }
        // side rails
        VL(g, 0, 14, 12, '#8b93a3'); VL(g, 15, 14, 12, '#8b93a3'); PX(g, 0, 13, '#c9d0d8'); PX(g, 15, 13, '#c9d0d8');
        R(g, 14, hn ? 3 : H - 16, 2, 3, '#d1423f');
      } else {
        const hw = rot === 1; // head west
        const cv = px.sprite(W, H, (q) => {
          shadow(q, 1, H - 1, 30); for (const x of [3, 27]) { PX(q, x, H - 1, '#15161d'); VL(q, x, H - 6, 5, '#6d7a8c'); }
          R(q, 1, 6, 30, 16, S(fr, -0.6)); R(q, 2, 7, 28, 10, sh); R(q, 2, 17, 28, 4, S(fr, -0.15)); HL(q, 2, 17, 28, '#f4f6fa');
          R(q, 0, 2, 3, 20, S(fr, -0.6)); R(q, 1, 3, 1, 18, fr);            // headboard
          px.rrect(q, 4, 8, 6, 8, '#d9d6cf', 1); px.rrect(q, 4, 8, 5, 7, '#ffffff', 1);
          R(q, 13, 7, 17, 10, bl); HL(q, 13, 7, 17, S(bl, 0.4)); R(q, 11, 7, 2, 10, sh); HL(q, 13, 16, 17, S(bl, -0.25));
          R(q, 30, 5, 2, 17, S(fr, -0.6)); VL(q, 30, 6, 15, fr);
          HL(q, 12, 19, 12, '#8b93a3'); R(q, 1, 0, 2, 3, '#d1423f');
        });
        g.drawImage(hw ? cv : px.flipX(cv), 0, 0);
      }
    } });

  D('exam_table', { w: 1, d: 2, rise: 9, label: 'Exam table',
    draw(g, o, W, H) {
      const c = o.c || '#2f9c95', b = '#e6e2da'; shadow(g, 1, H - 1, 14);
      box(g, 2, H - 1, 12, 4, 6, b); R(g, 4, H - 6, 8, 3, S(b, -0.25)); HL(g, 6, H - 5, 4, '#8b93a3');
      px.rrect(g, 1, 1, 14, H - 8, S(c, -0.62), 2); px.rrect(g, 2, 2, 12, H - 13, c, 1); HL(g, 3, 2, 10, S(c, 0.4)); R(g, 2, H - 11, 12, 3, S(c, -0.25));
      R(g, 4, 3, 8, H - 15, '#f4f2ee'); R(g, 4, 3, 8, 1, '#ffffff'); HL(g, 4, 9, 8, '#d9d6cf'); R(g, 3, 1, 10, 2, '#d9d6cf'); // paper roll
      px.rrect(g, 5, 4, 6, 4, '#ffffff', 1);
      R(g, 0, H - 5, 5, 4, '#565b6e'); HL(g, 0, H - 5, 5, '#8b93a3');
    } });

  D('med_cabinet', { w: 1, d: 1, rise: 20, label: 'Medicine cabinet',
    draw(g, o, W, H) {
      const c = '#e9e6df'; box(g, 1, H, 14, 7, 28, c);
      R(g, 2, H - 27, 12, 17, S(c, -0.35)); R(g, 3, H - 26, 10, 15, '#b9d8e4');
      for (let r = 0; r < 3; r++) { const y = H - 22 + r * 5; HL(g, 3, y, 10, '#8fa6b0'); for (let i = 0; i < 5; i++) { const cc = ['#d1423f', '#3f74c9', '#f0b443', '#f4f2ee', '#4f9a52', '#a073e0'][(i + r * 2) % 6], hh = 2 + ((i + r) % 2); R(g, 3 + i * 2, y - hh, 2, hh, cc); PX(g, 3 + i * 2, y - hh, '#f4f2ee'); } }
      VL(g, 8, H - 26, 15, S(c, -0.35)); VL(g, 4, H - 25, 8, 'rgba(255,255,255,0.6)'); VL(g, 10, H - 25, 5, 'rgba(255,255,255,0.45)');
      R(g, 2, H - 9, 12, 7, S(c, -0.12)); VL(g, 8, H - 9, 7, S(c, -0.4)); PX(g, 7, H - 6, '#8b93a3'); PX(g, 9, H - 6, '#8b93a3');
      R(g, 6, 1, 4, 5, '#f4f2ee'); R(g, 7, 1, 2, 5, '#d1423f'); R(g, 6, 3, 4, 1, '#d1423f');
    } });

  D('iv_stand', { w: 1, d: 1, rise: 22, label: 'IV stand',
    draw(g, o, W, H) {
      shadow(g, 3, H - 1, 10); HL(g, 3, H - 2, 10, '#6d7a8c'); px.line(g, 5, H - 4, 10, H - 4, '#8b93a3'); PX(g, 3, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 8, H - 1, '#15161d');
      VL(g, 8, 2, H - 4, '#b8c4d0'); VL(g, 7, 3, H - 6, '#f4f6fa'); HL(g, 5, 2, 7, '#b8c4d0'); PX(g, 5, 3, '#b8c4d0'); PX(g, 11, 3, '#b8c4d0');
      px.rrect(g, 9, 4, 5, 9, '#8fa6b0', 1); R(g, 10, 5, 3, 7, '#dff2f8'); R(g, 10, 8, 3, 4, o.c || '#a8e0f0'); VL(g, 10, 5, 6, '#ffffff'); px.line(g, 11, 13, 10, 22, '#dff2f8'); PX(g, 11, 15, '#8fa6b0');
      R(g, 3, 4, 3, 5, '#d1423f'); PX(g, 4, 5, '#ff8a80');
    } });

  D('xray_viewer', { w: 2, d: 1, wall: true, rise: 18, label: 'X-ray viewer',
    films(g, glow) {
      for (const x of [3, 17]) { R(g, x, 3, 12, 12, glow ? '#1c2c40' : '#16202e'); }
      const b = glow ? '#e8f6ff' : '#b8d0e0', m = glow ? '#9cc4dc' : '#6f8ea6';
      // ribcage
      VL(g, 9, 4, 10, b); for (let i = 0; i < 4; i++) { HL(g, 5, 5 + i * 2, 4, m); HL(g, 10, 5 + i * 2, 4, m); PX(g, 4, 6 + i * 2, m); PX(g, 14, 6 + i * 2, m); } px.ellipse(g, 9, 4, 2, 1, m);
      // hand
      R(g, 21, 10, 5, 4, m); for (let i = 0; i < 4; i++) { VL(g, 20 + i * 2, 4 + (i === 0 || i === 3 ? 1 : 0), 6, b); PX(g, 20 + i * 2, 7, m); } px.line(g, 26, 11, 28, 9, b); VL(g, 23, 14, 1, m);
    },
    draw(g, o, W, H) { R(g, 1, 1, W - 2, H - 2, '#8b93a3'); R(g, 2, 2, W - 4, H - 4, '#dfeaf2'); this.films(g, false); R(g, 14, H - 2, 4, 1, '#15161d'); PX(g, 28, H - 2, '#5cf29a'); },
    glow(g, o, W, H) { R(g, 2, 2, W - 4, H - 4, 'rgba(210,235,255,0.75)'); this.films(g, true); },
    light: { x: 16, y: 9, r: 20, c: '#cfe8ff' } });

  D('waiting_chairs', { w: 3, d: 1, rise: 10, rot: true, label: 'Waiting chairs',
    draw(g, o, W, H) {
      const c = o.c || '#3f74c9', rot = o.rot | 0, st = '#6d7a8c', d = S(c, -0.62);
      if (rot === 0 || rot === 3) {
        shadow(g, 2, H - 1, W - 4); R(g, 2, H - 5, W - 4, 2, S(st, -0.4)); HL(g, 2, H - 5, W - 4, st); for (const x of [4, W - 6]) { VL(g, x, H - 4, 3, st); HL(g, x - 1, H - 1, 4, '#15161d'); }
        for (let i = 0; i < 3; i++) {
          const x = 2 + i * 15 - (i ? i : 0);
          if (rot === 0) { px.rrect(g, x, 1, 13, 12, d, 2); px.rrect(g, x + 1, 2, 11, 9, c, 1); HL(g, x + 2, 2, 9, S(c, 0.4)); HL(g, x + 4, 6, 5, S(c, -0.3)); px.rrect(g, x, 12, 13, 9, d, 2); px.rrect(g, x + 1, 12, 11, 6, S(c, 0.15), 1); R(g, x + 1, 18, 11, 2, S(c, -0.2)); }
          else { px.rrect(g, x, 8, 13, 9, d, 2); px.rrect(g, x + 1, 9, 11, 6, S(c, 0.15), 1); px.rrect(g, x, 8, 13, 13, d, 2); px.rrect(g, x + 1, 9, 11, 11, S(c, -0.08), 1); HL(g, x + 2, 9, 9, S(c, 0.3)); HL(g, x + 4, 13, 5, S(c, -0.35)); R(g, x + 1, 5, 11, 3, S(c, 0.2)); HL(g, x + 1, 4, 11, d); }
        }
      } else {
        const cv = px.sprite(W, H, (q) => {     // row runs north-south, chairs face west
          shadow(q, 2, H - 1, 12); R(q, 8, 12, 3, H - 16, S(st, -0.4)); VL(q, 8, 12, H - 16, st);
          for (let i = 0; i < 3; i++) { const y = 2 + i * 15; px.rrect(q, 10, y, 6, 15, d, 1); R(q, 11, y + 1, 4, 9, c); VL(q, 11, y + 1, 9, S(c, 0.35)); R(q, 11, y + 10, 4, 4, S(c, -0.2)); px.rrect(q, 1, y + 5, 11, 12, d, 1); R(q, 2, y + 6, 9, 7, S(c, 0.15)); HL(q, 2, y + 6, 9, S(c, 0.4)); R(q, 2, y + 13, 9, 3, S(c, -0.2)); }
          VL(q, 9, H - 4, 3, st); HL(q, 7, H - 1, 5, '#15161d');
        });
        g.drawImage(rot === 1 ? cv : px.flipX(cv), 0, 0);
      }
    } });

  D('wheelchair', { w: 1, d: 1, rise: 12, label: 'Wheelchair',
    draw(g, o, W, H) {
      const c = o.c || '#2b4a86', st = '#b8c4d0'; shadow(g, 1, H - 1, 14);
      px.circle(g, 6.5, H - 6.5, 6, '#15161d'); px.circle(g, 6.5, H - 6.5, 5, st); px.circle(g, 6.5, H - 6.5, 4, '#3a3f4e'); px.line(g, 3, H - 7, 10, H - 7, '#8b93a3'); px.line(g, 6, H - 10, 6, H - 3, '#8b93a3'); px.line(g, 4, H - 9, 9, H - 4, '#6d7a8c'); px.line(g, 9, H - 9, 4, H - 4, '#6d7a8c'); px.circle(g, 6.5, H - 6.5, 1, '#15161d'); PX(g, 4, H - 11, '#f4f6fa');
      R(g, 2, 5, 3, 11, S(c, -0.6)); R(g, 3, 5, 1, 10, c); HL(g, 1, 4, 4, '#15161d');            // back + handle
      R(g, 4, 14, 9, 3, S(c, -0.6)); HL(g, 4, 14, 9, c); HL(g, 4, 11, 7, st);                    // seat + arm
      px.line(g, 12, 16, 14, 23, st); HL(g, 12, 24, 4, '#6d7a8c'); px.circle(g, 13, H - 2.5, 1.5, '#15161d');
    } });

  D('pharmacy_counter', { w: 2, d: 1, rise: 16, label: 'Pharmacy counter',
    draw(g, o, W, H) {
      const c = '#eeeae2', gr = o.c || '#2f9a5f';
      box(g, 0, H, W, 10, 13, c); R(g, 1, H - 12, W - 2, 2, gr); HL(g, 1, H - 2, W - 2, S(c, -0.3));
      R(g, 11, H - 9, 10, 7, gr); R(g, 15, H - 8, 2, 5, '#f4f2ee'); R(g, 13, H - 6, 6, 1, '#f4f2ee'); R(g, 14, H - 7, 4, 3, '#f4f2ee'); R(g, 15, H - 8, 2, 5, '#f4f2ee');
      // sneeze guard
      R(g, 1, 6, 14, 11, 'rgba(160,215,235,0.30)'); VL(g, 3, 7, 9, 'rgba(255,255,255,0.55)'); HL(g, 1, 6, 14, '#b8c4d0'); VL(g, 1, 6, 12, '#b8c4d0'); VL(g, 14, 6, 12, '#b8c4d0'); R(g, 5, 15, 6, 2, 'rgba(20,24,40,0.45)');
      // register + pill bottles + bag
      box(g, 18, 16, 8, 4, 5, '#3a3d4a'); R(g, 19, 8, 5, 2, '#8cffc0'); for (let i = 0; i < 3; i++) { R(g, 27 + (i % 2) * 2, 9 + i * 2, 2, 3, ['#f0803a', '#f4f2ee', '#3f74c9'][i]); PX(g, 27 + (i % 2) * 2, 9 + i * 2, '#f4f2ee'); }
      R(g, 16, 13, 4, 4, '#f4f2ee'); PX(g, 17, 14, gr); PX(g, 18, 15, gr);
    },
    glow(g) { R(g, 19, 8, 5, 2, '#8cffc0'); } });

  /* =========================== GYM / GROOMING =========================== */
  D('gym_rack', { w: 2, d: 1, rise: 12, label: 'Dumbbell rack',
    draw(g, o, W, H) {
      const st = '#3a3d4a'; shadow(g, 1, H - 1, 30);
      for (const x of [1, W - 4]) { R(g, x, 6, 3, H - 6, '#15161d'); VL(g, x + 1, 7, H - 8, st); HL(g, x - 1 < 0 ? 0 : x - 1, H - 1, 5, '#15161d'); }
      for (let t = 0; t < 2; t++) {
        const y = 8 + t * 10; R(g, 2, y + 5, W - 4, 3, '#15161d'); HL(g, 2, y + 5, W - 4, '#6d7a8c');
        for (let i = 0; i < 4; i++) { const s = t === 0 ? 3 + (i >> 1) : 4 + (i >> 1), x = 4 + i * 7, col = t ? '#2a2a34' : ['#d1423f', '#f0b443', '#3f74c9', '#4f9a52'][i]; R(g, x, y + 5 - s, 2, s, S(col, -0.3)); R(g, x + 4, y + 5 - s, 2, s, S(col, -0.3)); R(g, x, y + 5 - s, 2, 1, S(col, 0.3)); R(g, x + 4, y + 5 - s, 2, 1, S(col, 0.3)); VL(g, x, y + 5 - s, s, col); VL(g, x + 4, y + 5 - s, s, col); HL(g, x + 2, y + 4 - (s >> 1), 2, '#c9d0d8'); }
      }
    } });

  D('squat_rack', { w: 2, d: 2, rise: 26, label: 'Power rack',
    draw(g, o, W, H) {
      const c = o.c || '#c2302e', d = S(c, -0.6), y0 = 26;
      // platform
      R(g, 0, y0, W, 32, '#15161d'); R(g, 1, y0 + 1, W - 2, 28, '#2a2a34'); R(g, 7, y0 + 1, W - 14, 28, '#b08050'); for (let y = y0 + 4; y < y0 + 28; y += 5) HL(g, 7, y, W - 14, '#8a5f38'); R(g, 1, H - 3, W - 2, 2, '#1c1c24');
      px.dither(g, 1, y0 + 1, 6, 28, '#3a3d4a', 0.25); px.dither(g, W - 7, y0 + 1, 6, 28, '#3a3d4a', 0.25);
      // rear uprights + top
      for (const x of [3, W - 6]) { R(g, x, 2, 3, 30, d); VL(g, x + 1, 3, 28, S(c, -0.2)); }
      R(g, 3, 1, W - 6, 3, d); HL(g, 4, 2, W - 8, S(c, -0.1));
      // side top bars
      R(g, 3, 4, 3, 22, d); VL(g, 4, 4, 22, S(c, 0.1)); R(g, W - 6, 4, 3, 22, d); VL(g, W - 5, 4, 22, S(c, 0.1));
      // barbell on hooks
      R(g, 0, 32, W, 2, '#8b93a3'); HL(g, 0, 32, W, '#f4f6fa'); for (const x of [0, W - 3]) { R(g, x, 28, 3, 10, '#15161d'); R(g, x + (x ? 0 : 1), 29, 2, 8, '#2a2a34'); VL(g, x + 1, 30, 6, '#d1423f'); }
      // front uprights + top
      for (const x of [3, W - 6]) { R(g, x, 24, 3, H - 26, d); VL(g, x + 1, 25, H - 28, c); VL(g, x, 25, H - 28, S(c, 0.3)); for (let y = 28; y < H - 6; y += 3) PX(g, x + 1, y, d); HL(g, x - 1, H - 2, 5, d); }
      R(g, 3, 23, W - 6, 3, d); HL(g, 4, 24, W - 8, c); HL(g, 4, 23, W - 8, S(c, 0.3));
      R(g, 6, 31, 2, 3, '#f0b443'); R(g, W - 8, 31, 2, 3, '#f0b443');
    } });

  D('bike_machine', { w: 1, d: 2, rise: 14, frames: 2, fps: 5, label: 'Spin bike',
    draw(g, o, W, H) {
      const c = o.c || '#2a2a34', a = o.c2 || '#d1423f', st = '#8b93a3', f = o.frame | 0;
      px.ellipse(g, 7.5, H - 3, 7, 2.5, 'rgba(12,8,24,0.3)');
      // floor stabilisers (far + near)
      R(g, 3, 23, 10, 2, '#15161d'); HL(g, 3, 23, 10, st); R(g, 1, H - 4, 14, 3, '#15161d'); HL(g, 1, H - 4, 14, st);
      // flywheel seen edge-on from behind, in its shroud
      px.rrect(g, 5, 9, 6, 15, '#15161d', 2); R(g, 6, 10, 4, 13, a); VL(g, 6, 10, 13, S(a, 0.4)); VL(g, 9, 11, 12, S(a, -0.35)); for (let y = 11 + f; y < 23; y += 3) HL(g, 7, y, 2, S(a, -0.5));
      // main frame down to the rear stabiliser
      R(g, 7, 22, 2, H - 26, c); VL(g, 7, 22, H - 26, '#565b6e');
      // cranks + pedals
      HL(g, 2, 27 + f * 3, 4, st); R(g, 1, 26 + f * 3, 3, 2, '#15161d'); HL(g, 10, 31 - f * 3, 4, st); R(g, 12, 30 - f * 3, 3, 2, '#15161d');
      // handlebar post, bars with grips, console
      R(g, 7, 4, 2, 7, c); VL(g, 7, 4, 7, '#565b6e'); R(g, 1, 4, 14, 2, c); HL(g, 1, 4, 14, '#565b6e'); R(g, 0, 3, 3, 4, '#15161d'); R(g, 13, 3, 3, 4, '#15161d');
      R(g, 5, 0, 6, 4, '#15161d'); R(g, 6, 1, 4, 2, '#5cf29a');
      // seat post + saddle (nearest the camera)
      VL(g, 8, H - 12, 6, st); VL(g, 7, H - 12, 6, '#565b6e');
      px.rrect(g, 3, H - 17, 10, 6, '#15161d', 2); px.rrect(g, 4, H - 16, 8, 3, '#3a3d4a', 1); HL(g, 5, H - 16, 6, '#6a7084');
    },
    glow(g) { R(g, 6, 1, 4, 2, '#8cffc0'); } });

  D('rowing_machine', { w: 1, d: 2, rise: 8, label: 'Rowing machine',
    draw(g, o, W, H) {
      const st = '#b8c4d0', c = '#2a2a34';
      px.ellipse(g, 7.5, H - 2.5, 6, 2, 'rgba(12,8,24,0.3)');
      // fan housing (north)
      px.circle(g, 7.5, 7, 6.5, '#15161d'); px.circle(g, 7.5, 7, 5.5, c); px.circle(g, 7.5, 7, 3.5, '#474b5c'); for (let k = 0; k < 6; k++) px.line(g, 7, 7, Math.round(7.5 + Math.cos(k * 1.05) * 4), Math.round(7 + Math.sin(k * 1.05) * 4), '#15161d'); PX(g, 7, 7, st);
      R(g, 5, 0, 5, 3, '#15161d'); R(g, 6, 0, 3, 2, '#5cf29a');
      // rail
      R(g, 6, 13, 4, H - 16, S(st, -0.5)); R(g, 7, 13, 2, H - 17, st); VL(g, 7, 13, H - 17, '#f4f6fa'); R(g, 3, H - 4, 10, 3, '#15161d'); HL(g, 3, H - 4, 10, '#565b6e');
      // foot plates, handle, seat
      R(g, 2, 14, 4, 5, c); R(g, 10, 14, 4, 5, c); HL(g, 2, 14, 4, '#565b6e'); HL(g, 10, 14, 4, '#565b6e'); HL(g, 3, 17, 2, o.c || '#d1423f'); HL(g, 11, 17, 2, o.c || '#d1423f');
      HL(g, 3, 12, 10, c); PX(g, 8, 11, st); PX(g, 8, 10, st);
      px.rrect(g, 4, 26, 8, 6, '#15161d', 1); R(g, 5, 27, 6, 3, '#3a3d4a'); HL(g, 5, 27, 6, '#6a7084');
    },
    glow(g) { R(g, 6, 0, 3, 2, '#8cffc0'); } });

  D('gym_mat', { w: 2, d: 2, flat: true, scalable: true, label: 'Gym mat',
    draw(g, o, W, H) {
      const c = o.c || '#3f74c9'; px.rrect(g, 0, 0, W, H, S(c, -0.55), 1); R(g, 1, 1, W - 2, H - 3, c); R(g, 1, H - 2, W - 2, 1, S(c, -0.3));
      for (let x = 16; x < W; x += 16) { VL(g, x, 1, H - 3, S(c, -0.3)); VL(g, x - 1, 1, H - 3, S(c, 0.2)); } for (let y = 16; y < H; y += 16) { HL(g, 1, y, W - 2, S(c, -0.3)); HL(g, 1, y - 1, W - 2, S(c, 0.2)); }
      HL(g, 1, 1, W - 2, S(c, 0.3)); px.dither(g, 1, 1, W - 2, H - 3, S(c, 0.12), 0.12);
    } });

  D('boxing_ring', { w: 4, d: 3, rise: 12, flat: true, label: 'Boxing ring',
    draw(g, o, W, H) {
      const c = o.c || '#c9d6e4', ap = o.c2 || '#8f2b3a', y0 = 12, rope = ['#d1423f', '#f4efe6', '#3f74c9'];
      // apron + canvas
      R(g, 0, y0 - 2, W, H - y0 + 2, S(ap, -0.6)); R(g, 1, y0 - 1, W - 2, 38, c); HL(g, 1, y0 - 1, W - 2, S(c, 0.4)); px.dither(g, 1, y0 - 1, W - 2, 38, S(c, -0.1), 0.2);
      px.circle(g, W / 2, y0 + 18, 8, S(c, -0.14)); px.circle(g, W / 2, y0 + 18, 6, c); px.text(g, 'PV', W / 2 - 3, y0 + 16, S(c, -0.3), { sp: 1 });
      R(g, 1, H - 11, W - 2, 10, ap); HL(g, 1, H - 11, W - 2, S(ap, 0.35)); HL(g, 1, H - 2, W - 2, S(ap, -0.3)); for (let x = 8; x < W; x += 12) VL(g, x, H - 10, 8, S(ap, -0.25)); px.textC(g, 'VERITY BOXING', W / 2, H - 8, '#f4efe6');
      // back ropes
      for (let i = 0; i < 3; i++) HL(g, 3, y0 - 9 + i * 3, W - 6, rope[i]);
      // side ropes (run north-south)
      for (let i = 0; i < 3; i++) { VL(g, 2, y0 - 9 + i * 3, 37, S(rope[i], -0.25)); VL(g, W - 3, y0 - 9 + i * 3, 37, S(rope[i], -0.25)); }
      // front ropes
      for (let i = 0; i < 3; i++) HL(g, 3, y0 + 28 + i * 3, W - 6, rope[i]);
      // corner posts
      const post = (x, yb, col) => { R(g, x, yb - 13, 4, 13, S(col, -0.6)); R(g, x + 1, yb - 12, 2, 11, col); VL(g, x + 1, yb - 12, 11, S(col, 0.4)); R(g, x, yb - 14, 4, 2, '#f4efe6'); };
      post(0, y0 + 1, '#d1423f'); post(W - 4, y0 + 1, '#3f74c9'); post(0, y0 + 38, '#f4efe6'); post(W - 4, y0 + 38, '#f4efe6');
    } });

  D('barber_chair', { w: 1, d: 1, rise: 14, rot: true, label: 'Barber chair',
    draw(g, o, W, H) {
      const c = o.c || '#a8263a', ch = '#c9d0d8', d = S(c, -0.62), rot = o.rot | 0;
      px.ellipse(g, 7.5, H - 2.5, 6, 2.5, '#3a3d4a'); px.ellipse(g, 7.5, H - 3, 5, 1.8, ch); R(g, 6, H - 9, 4, 6, '#6d7a8c'); VL(g, 6, H - 9, 6, '#f4f6fa');
      if (rot === 0) {
        px.rrect(g, 2, 3, 12, 14, d, 2); px.rrect(g, 3, 4, 10, 11, c, 1); HL(g, 4, 4, 8, S(c, 0.4)); for (let y = 7; y < 14; y += 3) HL(g, 4, y, 8, S(c, -0.25)); px.rrect(g, 5, 0, 6, 4, d, 1); R(g, 6, 1, 4, 2, S(c, 0.15));
        px.rrect(g, 2, 15, 12, 7, d, 1); R(g, 3, 15, 10, 4, S(c, 0.2)); R(g, 3, 19, 10, 2, S(c, -0.2));
        R(g, 0, 11, 3, 8, '#6d7a8c'); VL(g, 0, 11, 8, ch); R(g, 13, 11, 3, 8, '#6d7a8c'); VL(g, 14, 11, 8, ch); R(g, 4, H - 6, 8, 2, '#6d7a8c'); HL(g, 4, H - 6, 8, ch);
      } else if (rot === 3) {
        px.rrect(g, 5, 0, 6, 4, d, 1); R(g, 6, 1, 4, 2, S(c, -0.05));
        px.rrect(g, 2, 3, 12, 18, d, 2); px.rrect(g, 3, 4, 10, 16, S(c, -0.1), 1); HL(g, 4, 4, 8, S(c, 0.3)); VL(g, 12, 6, 13, S(c, -0.3)); R(g, 6, 8, 4, 8, S(c, -0.22)); HL(g, 4, 19, 8, ch);
        R(g, 0, 11, 3, 8, '#6d7a8c'); VL(g, 0, 11, 8, ch); R(g, 13, 11, 3, 8, '#6d7a8c'); VL(g, 14, 11, 8, ch);
      } else {
        const cv = px.sprite(W, H, (q) => { // faces west
          px.rrect(q, 9, 1, 5, 17, d, 1); R(q, 10, 2, 3, 15, S(c, -0.1)); VL(q, 10, 2, 15, S(c, 0.3)); px.rrect(q, 9, 0, 5, 4, d, 1); R(q, 10, 1, 3, 2, c);
          px.rrect(q, 2, 13, 12, 7, d, 1); R(q, 3, 14, 10, 3, S(c, 0.2)); R(q, 3, 17, 10, 2, S(c, -0.2)); HL(q, 4, 11, 8, ch); VL(q, 4, 11, 3, '#6d7a8c');
          px.line(q, 3, 20, 0, 23, '#6d7a8c'); HL(q, 0, 24, 4, ch);
        });
        g.globalCompositeOperation = 'source-over'; g.drawImage(rot === 1 ? cv : px.flipX(cv), 0, 0);
      }
    } });

  D('salon_mirror', { w: 1, d: 1, wall: true, rise: 24, label: 'Salon mirror',
    bulbs(g, col) { for (let x = 2; x < 15; x += 3) { PX(g, x, 1, col); } for (let y = 4; y < 15; y += 3) { PX(g, 1, y, col); PX(g, 14, y, col); } },
    draw(g, o, W, H) {
      const fr = o.c || '#2a2a34'; R(g, 0, 0, 16, 17, fr); R(g, 3, 3, 10, 12, '#9cc4dc'); R(g, 3, 3, 10, 12, 'rgba(255,255,255,0.15)'); px.line(g, 4, 10, 9, 4, '#d4ecf8'); px.line(g, 7, 13, 12, 7, '#bfe0f0'); HL(g, 3, 14, 10, '#6f96b0');
      this.bulbs(g, '#fff0c0');
      R(g, 1, 19, 14, 3, '#6b4a34'); HL(g, 1, 19, 14, '#a67444'); R(g, 3, 16, 2, 3, '#e56aa8'); R(g, 6, 15, 2, 4, '#3f9c95'); PX(g, 6, 15, '#f4efe6'); R(g, 9, 17, 3, 2, '#f0b443'); VL(g, 13, 15, 4, '#c9d0d8');
    },
    glow(g) { this.bulbs(g, '#fff8dc'); R(g, 3, 3, 10, 12, 'rgba(255,240,200,0.18)'); },
    light: { x: 8, y: 8, r: 18, c: '#fff0c8' } });

  D('tattoo_chair', { w: 1, d: 2, rise: 9, label: 'Tattoo chair',
    draw(g, o, W, H) {
      const c = o.c || '#23232c', d = '#0e0d14', ch = '#c9d0d8'; shadow(g, 1, H - 1, 12);
      R(g, 4, H - 8, 6, 7, '#6d7a8c'); VL(g, 4, H - 8, 7, ch); R(g, 2, H - 3, 10, 2, '#3a3d4a'); HL(g, 2, H - 3, 10, ch);
      px.rrect(g, 1, 0, 12, H - 8, d, 2); px.rrect(g, 2, 1, 10, 11, S(c, 0.25), 1); px.rrect(g, 2, 13, 10, 12, S(c, 0.15), 1); R(g, 2, 25, 10, 5, S(c, 0.05)); HL(g, 2, 12, 10, d); HL(g, 2, 25, 10, d); HL(g, 3, 1, 8, '#565b6e'); HL(g, 3, 13, 8, '#474b5c');
      R(g, 2, H - 11, 10, 2, S(c, -0.2)); px.rrect(g, 4, 2, 6, 4, '#3a3d4a', 1);
      R(g, 0, 15, 2, 8, d); VL(g, 0, 15, 8, '#474b5c');
      // ink tray on a stand
      R(g, 12, 16, 4, 6, '#8b93a3'); HL(g, 12, 16, 4, '#f4f6fa'); PX(g, 13, 17, '#d1423f'); PX(g, 14, 18, '#3f74c9'); PX(g, 13, 19, '#16121f'); PX(g, 14, 20, '#4f9a52'); VL(g, 14, 22, H - 23, '#6d7a8c'); HL(g, 12, H - 1, 4, '#3a3d4a');
    } });

  D('wash_basin', { w: 1, d: 1, rise: 12, label: 'Wash basin',
    draw(g, o, W, H) {
      const c = o.c || '#eeeae2'; shadow(g, 3, H - 1, 10);
      R(g, 5, H - 12, 6, 12, S(c, -0.55)); R(g, 6, H - 12, 4, 11, S(c, -0.08)); VL(g, 6, H - 12, 11, c);
      px.rrect(g, 1, 4, 14, 13, S(c, -0.55), 2); px.rrect(g, 2, 5, 12, 8, c, 2); R(g, 2, 13, 12, 3, S(c, -0.15));
      px.ellipse(g, 7.5, 9.5, 4.5, 3, S(c, -0.3)); px.ellipse(g, 7.5, 10, 3.5, 2.2, '#a8d8ec'); PX(g, 7, 10, '#3a3d4a'); PX(g, 6, 9, '#ffffff');
      R(g, 7, 2, 2, 5, '#c9d0d8'); HL(g, 6, 2, 4, '#f4f6fa'); PX(g, 5, 5, '#3f74c9'); PX(g, 10, 5, '#d1423f');
    } });

  /* ===================== SCHOOL / CIVIC / POLICE ===================== */
  D('school_desk', { w: 1, d: 1, rise: 9, label: 'School desk',
    draw(g, o, W, H) {
      const c = o.c || '#c99a5e', st = '#6d7a8c', v = (o.v | 0) % 3;
      table(g, 1, 17, 14, 9, 9, c, st, 3);
      if (v === 0) { R(g, 4, 3, 6, 5, '#efe8d8'); VL(g, 7, 3, 5, '#b9b0a0'); HL(g, 11, 5, 3, '#f0b443'); } else if (v === 1) { R(g, 3, 2, 5, 6, '#3f74c9'); HL(g, 3, 2, 5, '#8fb8ff'); R(g, 10, 4, 3, 3, '#d1423f'); } 
      // chair behind (south)
      R(g, 4, H - 9, 8, 6, S(c, -0.62)); R(g, 5, H - 8, 6, 4, S(c, -0.05)); HL(g, 5, H - 8, 6, S(c, 0.3)); VL(g, 4, H - 3, 3, st); VL(g, 11, H - 3, 3, st);
    } });

  D('lectern', { w: 1, d: 1, rise: 14, label: 'Lectern',
    draw(g, o, W, H) {
      const c = o.c || '#6b4a34'; shadow(g, 2, H - 1, 12);
      box(g, 3, H - 1, 10, 3, 17, c); R(g, 5, H - 15, 6, 10, S(c, -0.25)); R(g, 6, H - 14, 4, 8, S(c, 0.06)); px.circle(g, 7.5, H - 10, 1.5, '#c9982e');
      R(g, 1, 4, 14, 9, S(c, -0.62)); R(g, 2, 5, 12, 6, S(c, 0.25)); HL(g, 2, 5, 12, S(c, 0.45)); R(g, 2, 11, 12, 1, c);
      R(g, 4, 6, 7, 4, '#efe8d8'); HL(g, 5, 7, 5, '#a9a4b8'); HL(g, 5, 9, 4, '#a9a4b8');
      px.line(g, 12, 6, 13, 2, '#2a2a34'); R(g, 12, 0, 3, 3, '#2a2a34'); PX(g, 13, 1, '#6a7084');
    } });

  const BBV = ['math', 'econ', 'notes', 'circuit', 'blank'];
  D('blackboard', { w: 3, d: 1, wall: true, rise: 20, label: 'Blackboard',
    draw(g, o, W, H) {
      const v = vi(o, BBV), c = o.c || '#2f5a48', ch = '#eef2e6', fr = '#8a5a36';
      R(g, 0, 0, W, H - 2, S(fr, -0.5)); R(g, 1, 1, W - 2, H - 4, fr); R(g, 2, 2, W - 4, H - 6, c); px.speckle(g, 2, 2, W - 4, H - 6, S(c, 0.2), 0.08, 3); px.dither(g, 20, 6, 14, 6, S(c, 0.12), 0.25);
      if (v === 0) { px.text(g, 'X', 5, 4, ch); PX(g, 9, 4, ch); px.text(g, '+3X=10', 12, 4, ch); px.text(g, 'X=2', 5, 10, '#f6d960'); HL(g, 4, 16, 14, '#f6d960'); px.text(g, 'A=', 30, 9, ch); px.circle(g, 41, 11, 3, ch); px.circle(g, 41, 11, 2, c); }
      else if (v === 1) { VL(g, 6, 3, 12, ch); HL(g, 6, 14, 18, ch); px.line(g, 8, 4, 21, 13, '#ff9ad0'); px.line(g, 8, 13, 21, 4, '#8fd0ff'); PX(g, 14, 8, '#f6d960'); PX(g, 15, 8, '#f6d960'); px.text(g, 'P', 3, 3, ch); px.text(g, 'Q', 25, 11, ch); px.text(g, 'S=D', 30, 4, '#f6d960'); HL(g, 30, 10, 12, ch); HL(g, 30, 12, 9, ch); }
      else if (v === 2) { px.text(g, 'TODAY:', 4, 3, '#f6d960'); for (let i = 0; i < 3; i++) { PX(g, 5, 10 + i * 2, ch); HL(g, 7, 10 + i * 2, 14 - i * 3, ch); } px.text(g, 'QUIZ', 28, 4, '#ff9ad0'); px.text(g, 'FRI', 30, 10, ch); }
      else if (v === 3) { R(g, 6, 5, 16, 9, ch); R(g, 7, 6, 14, 7, c); R(g, 12, 4, 4, 3, c); HL(g, 12, 4, 1, ch); VL(g, 12, 4, 3, ch); VL(g, 15, 3, 5, ch); px.circle(g, 22, 10, 2, '#f6d960'); px.text(g, 'V=IR', 28, 6, ch); }
      R(g, 2, H - 4, W - 4, 2, S(fr, 0.2)); HL(g, 2, H - 4, W - 4, S(fr, 0.45)); R(g, 8, H - 5, 3, 1, '#f4f2ee'); R(g, 14, H - 5, 2, 1, '#f6d960'); R(g, 36, H - 6, 6, 2, '#6b6570'); HL(g, 36, H - 6, 6, '#3a3d4a');
    } });

  D('library_shelf', { w: 2, d: 1, rise: 28, label: 'Library shelf',
    draw(g, o, W, H) {
      const c = o.c || '#6b4a34', sd = o.v | 0;
      box(g, 0, H, W, 7, 37, c, S(c, 0.2));
      const bc = ['#a2513d', '#3f74c9', '#4f9a52', '#e8b830', '#7a4fb8', '#d2b48a', '#2f9c95', '#8f2b3a', '#22305a', '#e2803a'];
      for (let r = 0; r < 5; r++) {
        const y = H - 36 + r * 7; R(g, 1, y, W - 2, 6, '#1e1410');
        let x = 2; while (x < W - 3) { const k = rnd(x, r, sd), bw = k < 0.2 ? 1 : 2, bh = 4 + (rnd(r, x, sd + 1) < 0.4 ? 1 : 0), col = bc[Math.floor(rnd(x, r * 7, sd + 2) * bc.length)]; if (k > 0.93) { x += 2; continue; } R(g, x, y + 6 - bh, bw, bh, col); PX(g, x, y + 6 - bh, S(col, 0.4)); if (bw === 2) PX(g, x + 1, y + 8 - bh, '#f3e3b3'); x += bw + (rnd(x, r, 5) < 0.12 ? 1 : 0); }
        HL(g, 1, y + 6, W - 2, S(c, 0.25));
      }
      // rolling ladder
      px.line(g, 24, H - 1, 27, 5, '#c99a5e'); px.line(g, 28, H - 1, 31, 5, '#a67444'); for (let i = 0; i < 6; i++) { const y = H - 5 - i * 6; HL(g, 24 + Math.round(i * 0.6), y, 5, '#c99a5e'); }
      PX(g, 24, H - 1, '#15161d'); PX(g, 28, H - 1, '#15161d');
    } });

  D('study_carrel', { w: 1, d: 1, rise: 14, label: 'Study carrel',
    draw(g, o, W, H) {
      const c = o.c || '#b08050';
      R(g, 0, 0, 16, 16, S(c, -0.62)); R(g, 1, 1, 14, 2, S(c, 0.3)); R(g, 1, 3, 14, 12, S(c, -0.12)); R(g, 0, 0, 2, 22, S(c, -0.62)); R(g, 14, 0, 2, 22, S(c, -0.62)); VL(g, 0, 1, 20, S(c, 0.2)); VL(g, 15, 1, 20, S(c, -0.2));
      box(g, 2, H - 2, 12, 9, 6, c, S(c, 0.25)); R(g, 3, H - 7, 10, 4, 'rgba(12,8,24,0.4)');
      R(g, 3, 3, 10, 2, '#fff0c0'); HL(g, 3, 5, 10, 'rgba(255,240,190,0.5)');
      R(g, 4, 16, 8, 5, '#efe8d8'); VL(g, 8, 16, 5, '#b9b0a0'); HL(g, 5, 18, 2, '#a9a4b8'); HL(g, 9, 18, 2, '#a9a4b8'); R(g, 11, 13, 2, 3, '#3f74c9'); R(g, 3, 13, 3, 2, '#d1423f');
    },
    glow(g) { R(g, 3, 3, 10, 2, '#fff6d8'); R(g, 3, 5, 10, 9, 'rgba(255,236,180,0.28)'); },
    light: { x: 8, y: 10, r: 14, c: '#ffe8b0' } });

  D('judge_bench', { w: 3, d: 1, rise: 20, label: "Judge's bench",
    draw(g, o, W, H) {
      const c = o.c || '#5a3524', gd = '#c9982e';
      box(g, 0, H, W, 10, 25, c, S(c, 0.16)); HL(g, 1, H - 25, W - 2, gd);
      for (const x of [2, 33]) { R(g, x, H - 22, 13, 18, S(c, -0.3)); R(g, x + 1, H - 21, 11, 16, S(c, 0.06)); HL(g, x + 1, H - 21, 11, S(c, 0.26)); R(g, x + 3, H - 18, 7, 10, S(c, -0.14)); }
      R(g, 16, H - 23, 16, 21, S(c, -0.3)); R(g, 17, H - 22, 14, 19, S(c, 0.1));
      px.circle(g, 24, H - 13, 6, S(gd, -0.4)); px.circle(g, 24, H - 13, 5, gd); px.circle(g, 24, H - 13, 3.5, S(gd, -0.25)); VL(g, 24, H - 16, 7, '#fff0a0'); HL(g, 21, H - 15, 7, '#fff0a0'); PX(g, 21, H - 14, '#fff0a0'); PX(g, 27, H - 14, '#fff0a0'); PX(g, 21, H - 13, '#fff0a0'); PX(g, 27, H - 13, '#fff0a0');
      R(g, 1, H - 3, W - 2, 2, S(c, -0.35));
      // gavel + block, nameplate, lamp, papers
      px.ellipse(g, 9, 7, 3, 1.6, '#3a2018'); R(g, 6, 4, 6, 2, '#8a5a36'); HL(g, 6, 4, 6, '#c99a5e'); px.line(g, 9, 5, 13, 2, '#c99a5e');
      R(g, 19, 6, 10, 3, gd); HL(g, 19, 6, 10, '#fff0a0'); HL(g, 21, 7, 6, '#3a2412');
      papers(g, 33, 4, 6, 5); VL(g, 43, 2, 6, gd); R(g, 40, 1, 6, 3, '#1f6b47'); HL(g, 41, 4, 4, '#ffe9a0');
    },
    glow(g) { HL(g, 41, 4, 4, '#ffe9a0'); R(g, 40, 5, 6, 3, 'rgba(255,220,130,0.3)'); },
    light: { x: 43, y: 5, r: 16, c: '#ffd890' } });

  D('police_desk', { w: 2, d: 1, rise: 12, label: 'Police desk',
    draw(g, o, W, H) {
      const c = o.c || '#5d6b84', v = (o.v | 0) % 3;
      box(g, 0, H, W, 14, 13, c, '#8d97aa'); R(g, 2, H - 11, 8, 9, S(c, -0.3)); for (let i = 0; i < 3; i++) { R(g, 3, H - 10 + i * 3, 6, 2, S(c, 0.1)); PX(g, 6, H - 9 + i * 3, '#c9d0d8'); } R(g, 12, H - 10, 18, 8, 'rgba(12,8,24,0.4)');
      // monitor turned side-on (officer sits north)
      R(g, 3, 1, 4, 9, '#15161d'); R(g, 4, 2, 2, 7, '#2b2e3a'); VL(g, 6, 2, 7, '#8fd0ff'); R(g, 4, 10, 2, 2, '#15161d'); R(g, 9, 8, 7, 3, '#22242e'); px.dither(g, 9, 9, 7, 2, '#8b93a3', 0.5);
      // paper stacks, phone, mug, donut box
      for (let i = 0; i < 3; i++) { R(g, 18, 6 - i, 6, 4, '#efe8d8'); HL(g, 18, 9 - i, 6, '#b9b0a0'); } R(g, 18, 3, 6, 1, '#d2b48a');
      if (v !== 1) { R(g, 25, 9, 6, 4, '#f0a0b4'); R(g, 26, 10, 2, 2, '#d2a05a'); PX(g, 29, 11, '#6b4a34'); HL(g, 25, 9, 6, '#f4efe6'); }
      if (v === 1) { R(g, 25, 8, 5, 5, '#d2b48a'); HL(g, 25, 8, 5, '#d1423f'); px.text(g, 'X', 26, 8, '#8f2b3a', { sp: 0 }); }
      mug(g, 26, 3, '#22305a'); R(g, 10, 3, 5, 3, '#15161d'); PX(g, 11, 4, '#ff5c5c'); HL(g, 10, 2, 5, '#2a2a34');
      px.circle(g, 21, H - 6, 2.5, '#c9982e'); PX(g, 21, H - 6, '#22305a');
    },
    glow(g) { VL(g, 6, 2, 7, '#bfe4ff'); R(g, 7, 3, 2, 6, 'rgba(160,210,255,0.3)'); PX(g, 11, 4, '#ff5c5c'); },
    light: { x: 7, y: 6, r: 12, c: '#a8d4ff' } });

  D('holding_cell', { w: 3, d: 1, wall: true, rise: 30, frames: 2, fps: 1, label: 'Holding cell',
    draw(g, o, W, H) {
      const st = '#8b93a3', open = (o.frame | 0) === 1;
      R(g, 0, 0, W, H, '#3a3d4a'); R(g, 1, 2, W - 2, H - 2, '#12111a'); px.dither(g, 1, H - 8, W - 2, 8, '#262432', 0.5);
      // bench + toilet silhouettes inside
      R(g, 3, 18, 18, 3, '#3a3d4a'); HL(g, 3, 18, 18, '#565b6e'); VL(g, 4, 21, 5, '#2a2a34'); VL(g, 19, 21, 5, '#2a2a34'); R(g, 38, 17, 5, 8, '#474b5c'); HL(g, 38, 17, 5, '#6d7a8c');
      R(g, 30, 4, 6, 4, '#1e2a3a'); VL(g, 32, 4, 4, '#3a3d4a'); VL(g, 34, 4, 4, '#3a3d4a');
      // bars
      for (let x = 2; x < W - 1; x += 3) { if (open && x > 17 && x < 31) continue; VL(g, x, 2, H - 2, st); if (x % 2) PX(g, x, 3, '#f4f6fa'); }
      HL(g, 1, 2, W - 2, st); HL(g, 1, 13, W - 2, st); HL(g, 1, H - 2, W - 2, st); HL(g, 1, 1, W - 2, '#c9d0d8');
      // door frame + lock plate
      R(g, 17, 2, 2, H - 2, '#565b6e'); R(g, 30, 2, 2, H - 2, '#565b6e');
      if (!open) { R(g, 28, 12, 4, 6, '#565b6e'); R(g, 29, 13, 2, 4, '#c9982e'); PX(g, 29, 15, '#15161d'); }
      else { R(g, 32, 2, 3, H - 2, '#565b6e'); VL(g, 33, 3, H - 4, st); }
    } });

  D('evidence_shelf', { w: 2, d: 1, rise: 24, label: 'Evidence shelf',
    draw(g, o, W, H) {
      const st = '#6d7a8c', sd = o.v | 0;
      R(g, 1, 1, W - 2, H - 2, 'rgba(12,8,24,0.5)');
      for (let l = 0; l < 3; l++) {
        const yb = H - 2 - l * 11; let x = 3;
        for (let k = 0; k < 4 && x < W - 8; k++) {
          const r = rnd(l, k, sd + 4);
          if (r < 0.55) { const bw = 7; carton(g, x, yb, bw, 2, 7, '#c9b48a'); R(g, x + 1, yb - 5, 5, 2, '#efe8d8'); HL(g, x + 2, yb - 4, 3, '#d1423f'); x += bw + 1; }
          else if (r < 0.85) { R(g, x, yb - 6, 5, 6, 'rgba(210,230,240,0.55)'); HL(g, x, yb - 6, 5, '#d1423f'); R(g, x + 1, yb - 3, 3, 2, ['#2a2a34', '#c9982e', '#3f74c9'][k % 3]); PX(g, x + 4, yb - 5, '#f6d960'); x += 6; }
          else { R(g, x, yb - 3, 8, 3, '#2a2a34'); HL(g, x, yb - 3, 8, '#565b6e'); PX(g, x + 6, yb - 4, '#f6d960'); x += 9; }
        }
        R(g, 1, yb, W - 2, 2, S(st, -0.5)); HL(g, 1, yb, W - 2, '#b8c4d0');
      }
      for (const x of [0, W - 2]) { R(g, x, 0, 2, H, S(st, -0.55)); VL(g, x, 0, H, st); }
      HL(g, 0, 0, W, '#b8c4d0'); px.line(g, 2, 2, W - 3, 2, st);
      R(g, 10, 1, 12, 5, '#f6d960'); px.text(g, 'EV', 12, 1, '#16121f', { sp: 1 });
    } });

  D('jail_bunk', { w: 1, d: 2, rise: 16, label: 'Bunk bed',
    draw(g, o, W, H) {
      const st = '#565b6e', m = o.c || '#8d97aa';
      shadow(g, 0, H - 1, 16);
      // lower bunk (only its south end shows under the upper)
      R(g, 1, 30, 14, 14, 'rgba(12,8,24,0.55)'); R(g, 1, H - 9, 14, 5, S(m, -0.5)); R(g, 2, H - 9, 12, 3, S(m, -0.05)); HL(g, 2, H - 9, 12, S(m, 0.3)); R(g, 1, H - 5, 14, 2, st);
      // upper bunk top surface
      R(g, 0, 0, 16, 32, S(st, -0.6)); R(g, 1, 1, 14, 28, m); HL(g, 1, 1, 14, S(m, 0.35)); for (let y = 8; y < 28; y += 6) HL(g, 2, y, 12, S(m, -0.18)); VL(g, 14, 2, 26, S(m, -0.2));
      px.rrect(g, 3, 2, 10, 5, '#d9d6cf', 1); px.rrect(g, 3, 2, 10, 4, '#f4f2ee', 1);
      R(g, 1, 16, 14, 13, o.c2 || '#5a6a4a'); HL(g, 1, 16, 14, S(o.c2 || '#5a6a4a', 0.35)); HL(g, 1, 20, 14, S(o.c2 || '#5a6a4a', -0.2));
      R(g, 1, 29, 14, 3, st); HL(g, 1, 29, 14, '#8b93a3');
      // posts + ladder
      R(g, 0, 28, 2, H - 28, S(st, -0.6)); VL(g, 0, 29, H - 30, st); R(g, 14, 28, 2, H - 28, S(st, -0.6)); VL(g, 14, 29, H - 30, st);
      VL(g, 9, 32, H - 33, '#8b93a3'); VL(g, 12, 32, H - 33, '#8b93a3'); for (let y = 34; y < H - 2; y += 4) HL(g, 9, y, 4, '#8b93a3');
    } });

  D('mugshot_wall', { w: 1, d: 1, wall: true, rise: 28, label: 'Height chart',
    draw(g, o, W, H) {
      R(g, 0, 0, 16, H, '#8b8794'); R(g, 1, 1, 14, H - 2, '#e9e6df');
      for (let i = 0; i < 6; i++) { const y = 3 + i * 4; HL(g, i % 2 ? 9 : 6, y, i % 2 ? 6 : 9, i % 2 ? '#8b8794' : '#2a2a34'); if (i % 2 === 0) px.text(g, String(6 - i / 2), 2, y - 2, '#2a2a34', { sp: 0 }); HL(g, 11, y + 2, 4, '#b9b4c4'); }
      R(g, 5, H - 5, 7, 4, '#2a2a34'); HL(g, 6, H - 4, 5, '#efe8d8'); HL(g, 6, H - 3, 3, '#efe8d8');
    } });

  D('flag', { w: 1, d: 1, rise: 26, frames: 2, fps: 2, label: 'Flag',
    draw(g, o, W, H) {
      const v = vi(o, ['city', 'state', 'police']), f = o.frame | 0, gd = '#c9982e';
      const a = o.c || ['#22305a', '#8f2b3a', '#1c1c24'][v], b = o.c2 || ['#ffb52e', '#f4efe6', '#3f74c9'][v];
      shadow(g, 4, H - 1, 8); px.ellipse(g, 7.5, H - 2.5, 4, 2, S(gd, -0.5)); px.ellipse(g, 7.5, H - 3, 3, 1.3, gd);
      R(g, 7, 3, 2, H - 6, S(gd, -0.4)); VL(g, 7, 3, H - 6, '#f4d47a'); px.circle(g, 7.5, 1.5, 1.5, gd); PX(g, 7, 1, '#fff0a0');
      // drape
      for (let y = 0; y < 19; y++) {
        const w = 7 - Math.floor(y / 5) + ((y + f) % 4 === 0 ? 1 : 0), x0 = 9;
        for (let x = 0; x < w; x++) { const fold = ((x + f) % 3 === 2); let col = v === 0 ? (y < 9 ? a : b) : v === 1 ? ((x + (y >> 1)) % 4 < 2 ? a : b) : (y > 7 && y < 10 ? b : a); if (fold) col = S(col, -0.25); PX(g, x0 + x, 4 + y, col); }
      }
      if (v === 0) { PX(g, 11, 8, '#f4efe6'); PX(g, 12, 7, '#f4efe6'); PX(g, 12, 9, '#f4efe6'); PX(g, 13, 8, '#f4efe6'); PX(g, 12, 8, '#f4efe6'); }
      VL(g, 9, 4, 19, S(a, -0.4));
    } });
})();
