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
        const cp = corps[(n + (o.v | 0) * 3) % corps.length], up = rnd(n, o.v | 0, 4) > 0.42, pct = (rnd(n, 9, o.v | 0) * 4).toFixed(1);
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
