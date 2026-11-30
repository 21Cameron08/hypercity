/* HYPERCITY — home furniture & decor sprites (beds to grand pianos).
   Registered through HC.art.defFurn; see js/art/furn.js for the def contract.
   Colour inputs: o.c = main colour (fabric / paint / wood where the piece is all wood), o.c2 = accent.
   o.tier 1..5 changes materials and build quality; o.v picks a design variant. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, P = px.PAL, art = HC.art, R = px.rect, S = px.shade;
  const D = (k, def) => art.defFurn(k, def);
  const T = (o) => HC.clamp(o.tier | 0 || 1, 1, 5);
  const WOOD = ['', '#cdb082', '#b9884f', '#93603a', '#663f2a', '#4f2722'];
  const METAL = ['', '#7d7a74', '#8f949c', '#b8c4d0', '#b08a4a', '#e8b830'];
  const FAB = ['', '#8c8266', '#6f7f91', '#5c6f86', '#7b4a31', '#4a2f55'];
  const BED = ['', '#7f8a7a', '#5b7fa6', '#4d6f8f', '#8a3f4a', '#3c2f66'];
  const dk = (c, a) => S(c, -(a == null ? 0.5 : a)), lt = (c, a) => S(c, a == null ? 0.25 : a);
  const SH = 'rgba(12,8,24,.28)';
  const rnd = (a, b, c) => HC.rand01(a, b, c);
  const pix = px.pix;

  /* ---------- shared helpers ---------- */
  /* solid block: front bottom edge at yb (exclusive), footprint depth dp, height z */
  function box(g, x, yb, w, dp, z, c, o) {
    o = o || {}; const top = o.top || lt(c, 0.18), yt = yb - z - dp, e = o.e || dk(c, 0.55);
    R(g, x, yt, w, dp + z, e);
    if (dp > 1) { R(g, x + 1, yt + 1, w - 2, dp - 1, top); R(g, x + 1, yt + 1, w - 2, 1, lt(top, 0.2)); }
    if (z > 1) {
      R(g, x + 1, yb - z, w - 2, z - 1, c); R(g, x + 1, yb - z, w - 2, 1, lt(c, 0.28));
      if (w > 4 && z > 2) R(g, x + w - 2, yb - z + 1, 1, z - 2, dk(c, 0.18));
      if (z > 3) R(g, x + 1, yb - 2, w - 2, 1, dk(c, 0.22));
    }
  }
  /* slab on four legs */
  function table(g, x, yb, w, dp, z, c, o) {
    o = o || {}; const th = o.th || 3, lc = o.leg || dk(c, 0.18), lw = o.lw || 2, ly = yb - z + th;
    R(g, x + 1, Math.max(yb - dp, ly), w - 2, yb - Math.max(yb - dp, ly), SH);
    if (yb - dp > ly) { R(g, x + 1, ly, lw, yb - dp - ly, dk(lc, 0.35)); R(g, x + w - 1 - lw, ly, lw, yb - dp - ly, dk(lc, 0.35)); }
    if (!o.noLegs) for (const lx of [x + 1, x + w - 1 - lw]) { R(g, lx, ly - 1, lw, yb - ly + 1, lc); R(g, lx + lw - 1, ly, 1, yb - ly, dk(lc, 0.45)); pix(g, lx, yb - 1, dk(lc, 0.5)); }
    box(g, x, ly, w, dp, th, c, o);
  }
  function grain(g, x, y, w, h, c, seed) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rnd(i >> 2, j, seed) < 0.15 && rnd(i, j, seed + 7) < 0.8) pix(g, x + i, y + j, dk(c, 0.13));
  }
  function woodFace(g, x, y, w, h, c, t, seed) {
    if (w <= 0 || h <= 0) return;
    if (t === 1) px.speckle(g, x, y, w, h, dk(c, 0.14), 0.13, seed); else grain(g, x, y, w, h, c, seed);
    if (t >= 5 && w > 6) for (let i = 0; i < Math.min(h, 4); i++) pix(g, x + 2 + i, y + i, lt(c, 0.3));
  }
  function marble(g, x, y, w, h, seed, base) {
    R(g, x, y, w, h, base || '#ece8ee');
    for (let k = 0; k < Math.max(1, (w * h) >> 6); k++) {
      let vx = x + Math.floor(rnd(k, 1, seed) * w);
      for (let j = 0; j < h; j++) { pix(g, HC.clamp(vx, x, x + w - 1), y + j, '#c3bccb'); vx += rnd(k, j, seed + 3) < 0.5 ? 1 : rnd(k, j, seed + 9) < 0.3 ? -1 : 0; }
    }
  }
  function cush(g, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    R(g, x, y, w, h, c); R(g, x, y, w, 1, lt(c, 0.2)); R(g, x, y + h - 1, w, 1, dk(c, 0.2)); R(g, x + w - 1, y, 1, h, dk(c, 0.16));
    pix(g, x, y, dk(c, 0.1)); pix(g, x + w - 1, y + h - 1, dk(c, 0.34));
  }
  /* dark glass screen with reflection */
  function screen(g, x, y, w, h, frame) {
    R(g, x, y, w, h, frame || '#17141f'); R(g, x + 1, y + 1, w - 2, h - 2, '#232a3d');
    for (let i = 0; i < Math.min(w - 4, h - 2); i++) pix(g, x + 2 + i, y + h - 2 - i, '#39445e');
  }
  /* glowing screen content: f = frame, k = style */
  function screenGlow(g, x, y, w, h, f, k) {
    const pal = [['#4fd4e0', '#3f74c9', '#f6d960'], ['#e56aa8', '#7a4fb8', '#f0b443'], ['#62d68c', '#2f9c95', '#f4efe6']][((k | 0) + f) % 3];
    R(g, x, y, w, h, pal[1]);
    R(g, x, y, w, Math.max(1, (h * 0.45) | 0), pal[0]);
    for (let i = 0; i < w; i += 3) pix(g, x + i + (f % 2), y + h - 2 - ((i * 7 + f * 3) % Math.max(1, h - 2)), pal[2]);
    R(g, x + ((f * 3 + 1) % Math.max(1, w - 3)), y + (h >> 1), 3, 1, '#f4efe6');
  }
  /* registry flips rot 2 from the rot 1 drawing */
  function rw(fn) {
    return function (g, o, W, H) {
      if (o.rot === 2) { g.save(); g.translate(W, 0); g.scale(-1, 1); fn(g, Object.assign({}, o, { rot: 1, flip: true }), W, H); g.restore(); }
      else fn(g, o, W, H);
    };
  }
  const foot = (g, x, y, c) => { R(g, x, y, 2, 1, c); };
  function screws(g, pts) { for (const p of pts) pix(g, p[0], p[1], '#5d564c'); }
  function pot(g, cx, yb, w, h, c) {
    const x = cx - (w >> 1); R(g, x, yb - h, w, h, dk(c, 0.5)); R(g, x + 1, yb - h + 1, w - 2, h - 2, c); R(g, x + 1, yb - h + 1, 1, h - 2, lt(c, 0.25));
    R(g, x, yb - h, w, 2, dk(c, 0.5)); R(g, x + 1, yb - h, w - 2, 1, lt(c, 0.2)); pix(g, x, yb - 1, 'rgba(0,0,0,0)');
  }
  function leaf(g, x, y, c) { pix(g, x, y, c); }
  function books(g, x, y, w, h, seed) {
    const cs = [P.red, P.blue, P.green, P.amber, P.purple, P.teal, P.bone, P.brown, P.pink, P.navy, P.orange];
    let i = 0;
    while (i < w) {
      const r = rnd(i, y, seed), bw = r < 0.25 ? 2 : 1, bh = h - (rnd(i, y, seed + 5) < 0.35 ? 1 : 0) - (rnd(i, y, seed + 9) < 0.12 ? 1 : 0);
      if (rnd(i, y, seed + 2) < 0.1) { i += 1; continue; }
      const c = cs[Math.floor(rnd(i, y, seed + 1) * cs.length)];
      R(g, x + i, y + h - bh, Math.min(bw, w - i), bh, c); if (bw === 2 && i + 1 < w) R(g, x + i + 1, y + h - bh, 1, bh, dk(c, 0.2));
      if (bh > 3 && rnd(i, y, seed + 4) < 0.4) pix(g, x + i, y + h - bh + 1, lt(c, 0.4));
      i += bw;
    }
  }

  /* =====================================================================
     SLEEP / STORAGE
     ===================================================================== */
  function bedDraw(n) {
    return rw(function (g, o, W, H) {
      const t = T(o), c = o.c || BED[t], c2 = o.c2 || (t >= 5 ? P.gold : lt(c, 0.38));
      const fc = t === 1 ? METAL[1] : t === 3 ? '#70757f' : WOOD[t], sheet = t === 1 ? '#d6cfba' : '#f2eee6', pil = t === 1 ? '#e2d9bd' : '#fbf8f2';
      const z = t === 1 ? 5 : 6, hbx = [0, 6, 6, 7, 8, 10][t], seed = n * 31 + t;
      const hb = (x, yb, w) => {                                    // headboard seen from the front
        const hz = z + hbx, y0 = yb - hz;
        if (t === 1) { R(g, x, y0 - 1, w, 1, dk(fc, 0.4)); R(g, x, y0, w, 1, lt(fc, 0.2)); for (let i = x; i < x + w; i += 3) R(g, i, y0 + 1, 1, hz - 1, i === x || i >= x + w - 3 ? dk(fc, 0.3) : fc); R(g, x + w - 1, y0, 1, hz, dk(fc, 0.3)); return; }
        box(g, x, yb, w, 2, hz, fc);
        if (t === 2) woodFace(g, x + 1, y0 + 1, w - 2, hz - 3, fc, t, seed);
        if (t === 3) for (let i = x + 3; i < x + w - 1; i += 4) R(g, i, y0 + 1, 1, hz - 3, dk(fc, 0.22));
        if (t === 4) { px.frame(g, x + 2, y0 + 2, w - 4, hz - 5, dk(fc, 0.28)); R(g, x + 3, y0 + 3, w - 6, 1, lt(fc, 0.15)); }
        if (t === 5) {
          const v = dk(c, 0.25); R(g, x + 1, y0 + 1, w - 2, hz - 3, v); R(g, x + 1, y0, w - 2, 1, P.gold); R(g, x + 1, yb - 3, w - 2, 1, P.goldD);
          for (let j = y0 + 2; j < yb - 3; j += 3) for (let i = x + 2 + ((j / 3) & 1) * 2; i < x + w - 2; i += 4) { pix(g, i, j, lt(v, 0.4)); pix(g, i, j + 1, dk(v, 0.35)); }
        }
      };
      const dress = (bx, by, bw, bh) => {                           // blanket surface decoration (top face rect)
        if (t === 1) { for (let k = 0; k < 5; k++) { const ix = bx + 1 + Math.floor(rnd(k, 1, seed) * (bw - 4)), iy = by + 2 + Math.floor(rnd(k, 2, seed) * Math.max(1, bh - 4)); R(g, ix, iy, 3, 1, dk(c, 0.2)); pix(g, ix + 1, iy + 1, dk(c, 0.2)); } R(g, bx + bw - 4, by + bh - 4, 2, 2, dk(c, 0.3)); }
        if (t === 3) R(g, bx, by + bh - 5, bw, 2, c2);
        if (t === 4) { px.dither(g, bx, by + 2, bw, bh - 2, dk(c, 0.16), 0.25); R(g, bx, by + bh - 4, bw, 1, c2); }
        if (t === 5) { for (let k = 0; k < bw + bh; k += 6) for (let i = 0; i < 4; i++) { const ix = bx + k - i, iy = by + 3 + i; if (ix >= bx && ix < bx + bw && iy < by + bh) pix(g, ix, iy, lt(c, 0.22)); } }
      };
      const canopy = n === 3 && t >= 5;
      if (o.rot === 0 || o.rot === 3) {
        const x = 1, w = W - 2, yb = H, dp = 27, ty = yb - z - dp, np = n === 1 ? 1 : 2, pw = Math.floor((w - 4 - (np - 1)) / np);
        if (o.rot === 0) hb(x, yb - dp, w);
        box(g, x, yb, w, dp, z, fc);
        R(g, x + 1, ty + 1, w - 2, dp - 1, sheet); R(g, x + w - 2, ty + 1, 1, dp - 1, dk(sheet, 0.14));
        if (o.rot === 0) {
          for (let i = 0; i < np; i++) cush(g, x + 2 + i * (pw + 1), ty + 2, pw, 5, pil);
          if (t >= 4) for (let i = 0; i < np; i++) cush(g, x + 3 + i * (pw + 1) + (pw >> 2), ty + 5, pw >> 1, 3, t >= 5 ? c2 : dk(c, 0.1));
          const by = ty + 9 + (t === 1 ? 1 : 0), bx = x + 1 + (t === 1 ? 2 : 0), bw = w - 2 - (t === 1 ? 2 : 0), bh = yb - z - by;
          R(g, bx, by, bw, bh, c); R(g, bx, by, 1, bh, lt(c, 0.14)); R(g, bx + bw - 1, by, 1, bh, dk(c, 0.18));
          R(g, bx, by, bw, 2, t === 1 ? dk(c, 0.12) : sheet); if (t > 1) R(g, bx, by + 1, bw, 1, dk(sheet, 0.14));
          dress(bx, by + 2, bw, bh - 2);
          R(g, bx, yb - z, bw, z - 2, dk(c, 0.16)); R(g, bx, yb - z, bw, 1, lt(c, 0.12)); R(g, bx + bw - 1, yb - z, 1, z - 2, dk(c, 0.3));
          if (t === 5) { R(g, bx, yb - z - 6, bw, 3, c2); R(g, bx, yb - z - 6, bw, 1, lt(c2, 0.3)); R(g, bx, yb - z - 4, bw, 1, dk(c2, 0.3)); for (let i = bx + 1; i < bx + bw; i += 3) pix(g, i, yb - 3, c2); }
          if (t === 1) { R(g, x + 1, yb - 2, w - 2, 1, fc); pix(g, x + 1, yb - 1, dk(fc, 0.5)); }
        } else {
          const py = Math.max(ty + 12, yb - z - hbx - 7);
          const by = ty + 1, bh = py - 2 - by;
          R(g, x + 1, by, w - 2, bh, c); R(g, x + 1, by, 1, bh, lt(c, 0.14)); R(g, x + w - 2, by, 1, bh, dk(c, 0.18)); R(g, x + 1, by, w - 2, 1, lt(c, 0.18));
          R(g, x + 1, by + bh - 2, w - 2, 2, t === 1 ? dk(c, 0.12) : sheet);
          dress(x + 1, by, w - 2, bh - 2);
          for (let i = 0; i < np; i++) cush(g, x + 2 + i * (pw + 1), py, pw, 5, pil);
          hb(x, yb, w);
        }
        if (canopy) {
          const cw = WOOD[5], top = yb - dp - 21;
          R(g, x, top, 2, 21, dk(cw, 0.3)); R(g, x + w - 2, top, 2, 21, dk(cw, 0.3));
          R(g, x, top, w, 2, cw); R(g, x, top, w, 1, P.gold);
          for (let i = 0; i < w - 4; i++) { const sag = Math.round(3 * Math.sin((i / (w - 4)) * Math.PI)); R(g, x + 2 + i, top + 2, 1, 2 + sag, 'rgba(244,239,230,.55)'); }
          R(g, x + 2, top + 2, 2, 16, 'rgba(244,239,230,.5)'); R(g, x + w - 4, top + 2, 2, 16, 'rgba(244,239,230,.5)');
          R(g, x, yb - 21, 2, 21, cw); R(g, x + 1, yb - 21, 1, 21, dk(cw, 0.4)); R(g, x + w - 2, yb - 21, 2, 21, cw); R(g, x + w - 1, yb - 21, 1, 21, dk(cw, 0.4));
          R(g, x, yb - 22, w, 2, cw); R(g, x, yb - 22, w, 1, P.gold); R(g, x, top, 1, dp, cw); R(g, x + w - 1, top, 1, dp, dk(cw, 0.3));
          pix(g, x, yb - 23, P.gold); pix(g, x + w - 1, yb - 23, P.gold);
        }
      } else {
        const x = 1, w = W - 2, yb = H, dp = n * 16 - 3, ty = yb - z - dp, np = n === 1 ? 1 : 2, ph = Math.floor((dp - 3 - (np - 1)) / np);
        box(g, x, yb, w, dp, z, fc);
        R(g, x + 1, ty + 1, w - 2, dp - 1, sheet);
        for (let i = 0; i < np; i++) cush(g, 21, ty + 2 + i * (ph + 1), 6, ph, pil);
        if (t >= 4) for (let i = 0; i < np; i++) cush(g, 18, ty + 3 + i * (ph + 1) + (ph >> 2), 3, Math.max(2, ph >> 1), t >= 5 ? c2 : dk(c, 0.1));
        const bw = t === 1 ? 14 : 15, bx = x + 1, by = ty + 1 + (t === 1 ? 1 : 0), bh = yb - z - by;
        R(g, bx, by, bw, bh, c); R(g, bx, by, bw, 1, lt(c, 0.16)); R(g, bx + bw - 2, by, 2, bh, t === 1 ? dk(c, 0.12) : sheet); if (t > 1) R(g, bx + bw - 2, by, 1, bh, dk(sheet, 0.14));
        if (t === 1) { for (let k = 0; k < 4; k++) { const ix = bx + 1 + Math.floor(rnd(k, 1, seed) * (bw - 6)), iy = by + 1 + Math.floor(rnd(k, 2, seed) * Math.max(1, bh - 3)); R(g, ix, iy, 3, 1, dk(c, 0.2)); } }
        if (t === 3) R(g, bx + 2, by, 2, bh, c2);
        if (t === 4) { px.dither(g, bx, by, bw - 2, bh, dk(c, 0.16), 0.25); R(g, bx + 2, by, 1, bh, c2); }
        if (t === 5) { for (let k = 0; k < bw + bh; k += 6) for (let i = 0; i < 4; i++) { const ix = bx + k - i, iy = by + 1 + i; if (ix >= bx && ix < bx + bw - 2 && iy < by + bh) pix(g, ix, iy, lt(c, 0.22)); } R(g, bx + 2, by, 3, bh, c2); R(g, bx + 2, by, 1, bh, lt(c2, 0.3)); }
        R(g, bx, yb - z, bw, z - 2, dk(c, 0.16)); R(g, bx, yb - z, bw, 1, lt(c, 0.12));
        if (t === 5) R(g, bx + 2, yb - z, 3, z - 2, dk(c2, 0.2));
        const hz = z + hbx;                                           // headboard edge-on at the east end
        if (t === 1) { R(g, 28, yb - hz - dp, 2, dp, lt(fc, 0.1)); R(g, 28, yb - hz, 2, hz, fc); R(g, 29, yb - hz, 1, hz, dk(fc, 0.3)); for (let j = yb - hz - dp + 2; j < yb - hz; j += 3) pix(g, 28, j, dk(fc, 0.4)); }
        else { box(g, 28, yb, 3, dp, hz, fc); if (t === 5) { R(g, 28, yb - hz - dp, 3, 1, P.gold); R(g, 29, yb - hz - dp + 1, 1, dp - 1, dk(c, 0.2)); } }
        if (canopy) {
          const cw = WOOD[5], top = yb - dp - 21;
          R(g, x, top, 2, 21, dk(cw, 0.3)); R(g, x + w - 2, top, 2, 21, dk(cw, 0.3)); R(g, x, top, w, 2, cw); R(g, x, top, w, 1, P.gold);
          for (let i = 0; i < w - 4; i++) { const sag = Math.round(3 * Math.sin((i / (w - 4)) * Math.PI)); R(g, x + 2 + i, top + 2, 1, 2 + sag, 'rgba(244,239,230,.55)'); }
          R(g, x, yb - 21, 2, 21, cw); R(g, x + 1, yb - 21, 1, 21, dk(cw, 0.4)); R(g, x + w - 2, yb - 21, 2, 21, cw); R(g, x + w - 1, yb - 21, 1, 21, dk(cw, 0.4));
          R(g, x, yb - 22, w, 2, cw); R(g, x, yb - 22, w, 1, P.gold); R(g, x, top, 1, dp, cw); R(g, x + w - 1, top, 1, dp, dk(cw, 0.3));
        }
      }
    });
  }
  D('bed_single', { w: 1, d: 2, rise: 14, rot: true, label: 'Single bed', draw: bedDraw(1) });
  D('bed_double', { w: 2, d: 2, rise: 14, rot: true, label: 'Double bed', draw: bedDraw(2) });
  D('bed_king', { w: 3, d: 2, rise: 20, rot: true, label: 'King bed', draw: bedDraw(3) });

  D('mattress', { w: 1, d: 2, rise: 0, label: 'Mattress on the floor', draw(g, o, W, H) {
    const c = o.c || '#6f7f63', m = '#d9d0b6', v = o.v | 0;
    box(g, 1, H - 1, 14, 26, 3, m, { e: dk(m, 0.45) });
    for (let j = 6; j < 26; j += 5) for (let i = 4; i < 14; i += 4) pix(g, i, j, dk(m, 0.2));
    R(g, 9, 14, 3, 2, dk(m, 0.16)); pix(g, 10, 16, dk(m, 0.16)); pix(g, 4, 21, dk(m, 0.2));
    cush(g, 3 + (v & 1), 4, 9, 4, '#e6ddc2'); pix(g, 5, 5, dk('#e6ddc2', 0.2));
    const by = 13 + (v % 3);
    for (let j = by; j < 27; j++) { const off = Math.round(Math.sin(j * 1.3 + v) * 1.2); R(g, 2 + Math.max(0, off), j, 12 - Math.abs(off), 1, j === by ? lt(c, 0.2) : c); }
    R(g, 4, by + 3, 4, 1, dk(c, 0.22)); R(g, 7, by + 6, 5, 1, dk(c, 0.22)); R(g, 3, by + 9, 3, 1, dk(c, 0.22)); R(g, 2, 27, 12, 1, dk(c, 0.3));
  } });

  D('nightstand', { w: 1, d: 1, rise: 4, label: 'Nightstand', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#e6e2da' : WOOD[t]), m = METAL[t];
    if (t === 1) {                                                   // upturned crate + book
      box(g, 2, H, 12, 8, 9, '#b9884f'); for (let i = 4; i < 13; i += 3) R(g, i, H - 8, 1, 6, dk('#b9884f', 0.4)); R(g, 3, H - 5, 10, 1, dk('#b9884f', 0.3));
      R(g, 5, H - 15, 5, 3, P.redD); R(g, 5, H - 15, 5, 1, P.red); return;
    }
    const lg = t >= 3 ? 2 : 0;
    box(g, 2, H - lg, 12, 8, 10 - lg, c);
    if (lg) { R(g, 3, H - 2, 1, 2, t >= 5 ? P.gold : dk(c, 0.4)); R(g, 12, H - 2, 1, 2, t >= 5 ? P.goldD : dk(c, 0.5)); }
    const fy = H - 10 + 1;
    if (t === 5) marble(g, 3, H - 18 + 1, 10, 7, 5); else woodFace(g, 3, H - 17, 10, 7, lt(c, 0.18), t, 3);
    R(g, 3, fy + 3, 10, 1, dk(c, 0.3)); R(g, 7, fy + 1, 2, 1, m); if (t >= 2) R(g, 7, fy + 5 - (lg ? 1 : 0), 2, 1, m);
    if (t === 2) screws(g, [[3, fy], [12, fy]]);
    if (t >= 4) { R(g, 3, fy, 10, 1, t === 5 ? P.gold : lt(c, 0.3)); }
    R(g, 9, H - 16, 3, 2, t >= 4 ? P.navy : P.teal); pix(g, 5, H - 14, '#f4efe6');
  } });

  D('wardrobe', { w: 2, d: 1, rise: 20, label: 'Wardrobe', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 1 ? '#72828f' : t === 3 ? '#e6e2da' : WOOD[t]), m = METAL[t];
    const z = t === 1 ? 23 : t === 5 ? 27 : 26, lg = t >= 4 ? 1 : 0, x = 1, w = W - 2, yb = H - lg, fy = yb - z, mid = x + (w >> 1);
    box(g, x, yb, w, 8, z, c);
    if (lg) { R(g, x + 1, H - 1, 2, 1, t === 5 ? P.gold : dk(c, 0.5)); R(g, x + w - 3, H - 1, 2, 1, t === 5 ? P.goldD : dk(c, 0.5)); }
    if (t === 1) {                                                   // zip-up fabric wardrobe
      R(g, x + 1, fy - 7, w - 2, 7, lt(c, 0.12)); R(g, x + 6, fy - 4, w - 12, 2, dk(c, 0.12));
      for (let j = fy + 1; j < yb - 2; j += 2) pix(g, mid, j, '#d8d4c8'); R(g, mid - 1, fy + 8, 1, 2, '#3a3a40');
      for (let k = 0; k < 7; k++) { const ix = x + 3 + Math.floor(rnd(k, 3, 11) * (w - 7)), iy = fy + 3 + Math.floor(rnd(k, 4, 11) * (z - 8)); pix(g, ix, iy, dk(c, 0.2)); pix(g, ix + 1, iy + 1, dk(c, 0.2)); pix(g, ix + 1, iy + 2, dk(c, 0.2)); }
      R(g, x, fy, 1, z, METAL[1]); R(g, x + w - 1, fy, 1, z, dk(METAL[1], 0.3)); R(g, x + 1, yb - 2, w - 2, 1, dk(c, 0.3));
      return;
    }
    woodFace(g, x + 1, fy + 1, w - 2, z - 3, c, t, 21); woodFace(g, x + 1, fy - 7, w - 2, 6, lt(c, 0.18), t, 22);
    R(g, mid, fy + 1, 1, z - 3 - (t === 2 ? 0 : 0), dk(c, 0.4));
    if (t === 2) { R(g, mid + 1, yb - 3, w / 2 - 2, 1, dk(c, 0.45)); screws(g, [[x + 2, fy + 2], [x + w - 3, fy + 2], [x + 2, yb - 5], [x + w - 3, yb - 5]]); pix(g, mid - 2, fy + 12, '#55504a'); pix(g, mid + 2, fy + 12, '#55504a'); }
    if (t === 3) {
      R(g, x + 3, fy + 2, mid - x - 5, z - 6, P.glass); R(g, x + 3, fy + 2, mid - x - 5, 1, P.glassL);
      for (let i = 0; i < 6; i++) { pix(g, x + 5 + i, fy + 10 - i, P.glassL); pix(g, x + 6 + i, fy + 15 - i, lt(P.glass, 0.2)); }
      R(g, mid - 2, fy + 8, 1, 7, m); R(g, mid + 2, fy + 8, 1, 7, m);
    }
    if (t >= 4) {
      for (const dx of [x + 2, mid + 2]) { const dw = mid - x - 4; px.frame(g, dx, fy + 2, dw, 10, dk(c, 0.3)); R(g, dx + 1, fy + 3, dw - 2, 1, lt(c, 0.14)); px.frame(g, dx, fy + 13, dw, z - 17, dk(c, 0.3)); if (t === 5) { px.frame(g, dx + 1, fy + 3, dw - 2, 8, P.goldD); pix(g, dx + (dw >> 1), fy + 7, P.gold); pix(g, dx + (dw >> 1), fy + 17, P.gold); } }
      R(g, mid - 2, fy + 11, 1, 4, m); R(g, mid + 2, fy + 11, 1, 4, m);
      R(g, x, fy - 1, w, 2, dk(c, 0.2)); R(g, x, fy - 1, w, 1, t === 5 ? P.gold : lt(c, 0.3));
      if (t === 5) { R(g, x + 1, yb - 3, w - 2, 1, P.goldD); R(g, mid - 3, fy - 9, 7, 2, dk(c, 0.1)); R(g, mid - 2, fy - 10, 5, 1, P.gold); }
    }
  } });

  D('dresser', { w: 2, d: 1, rise: 6, label: 'Dresser', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#e6e2da' : WOOD[t]), m = METAL[t], lg = t >= 3 ? 2 : 0, x = 1, w = W - 2, yb = H - lg, z = 12 - lg, fy = yb - z;
    box(g, x, yb, w, 9, z, c);
    if (lg) for (const lx of [x + 1, x + w - 3]) R(g, lx, H - 2, 2, 2, t >= 5 ? P.gold : dk(c, 0.45));
    if (t === 5) marble(g, x + 1, fy - 8, w - 2, 8, 9); else woodFace(g, x + 1, fy - 8, w - 2, 8, lt(c, 0.18), t, 31);
    woodFace(g, x + 1, fy + 1, w - 2, z - 3, c, t, 32);
    const rows = t === 1 ? 2 : 3, rh = Math.floor((z - 2) / rows);
    for (let r = 0; r < rows; r++) {
      const y = fy + 1 + r * rh; if (r) R(g, x + 1, y - 1, w - 2, 1, dk(c, 0.35));
      if (t >= 4) { R(g, x + 3, y, w - 6, 1, lt(c, 0.12)); }
      const kx = [x + 7, x + w - 9]; for (const k of kx) { R(g, k, y + (rh >> 1) - 1, 2, 1, m); if (t >= 4) pix(g, k, y + (rh >> 1), dk(m, 0.3)); }
    }
    if (t === 1) { R(g, x + 13, fy + 2, 6, rh - 1, dk(c, 0.5)); R(g, x + 13, fy + 2, 6, 1, '#d1423f'); screws(g, [[x + 2, fy + 1], [x + w - 3, fy + 1]]); R(g, x + 20, fy + rh + 1, 5, 1, '#8f949c'); }
    if (t === 2) screws(g, [[x + 2, fy + 1], [x + w - 3, fy + 1], [x + 2, yb - 3], [x + w - 3, yb - 3]]);
    if (t === 5) { R(g, x + 1, fy, w - 2, 1, P.gold); R(g, x + 1, yb - 2, w - 2, 1, P.goldD); }
    /* things on top */
    if (t === 1) { R(g, x + 3, fy - 6, 4, 3, '#8f949c'); R(g, x + 19, fy - 5, 6, 2, P.red); pix(g, x + 12, fy - 3, P.amber); }
    else { R(g, x + 4, fy - 8, 3, 4, t >= 4 ? P.gold : P.teal); R(g, x + 4, fy - 8, 3, 1, lt(t >= 4 ? P.gold : P.teal)); R(g, x + 20, fy - 5, 5, 2, t >= 4 ? P.redD : P.bone); if (t >= 4) pix(g, x + 22, fy - 5, P.gold); }
  } });

  D('box_pile', { w: 1, d: 1, rise: 12, label: 'Moving boxes', draw(g, o, W, H) {
    const v = (o.v | 0) % 4, cb = '#b88d58', tape = '#d9c9a0';
    const bx = (x, yb, w, dp, z, sd) => { box(g, x, yb, w, dp, z, cb); R(g, x + (w >> 1) - 1, yb - z - dp + 1, 2, dp - 1, tape); R(g, x + (w >> 1) - 1, yb - z, 2, 2, tape); if (sd) px.text(g, sd, x + 2, yb - 7, dk(cb, 0.4)); };
    if (v === 0) { bx(1, H, 14, 9, 9); bx(3, H - 9, 10, 7, 7); pix(g, 11, H - 4, P.red); }
    else if (v === 1) { bx(1, H, 9, 8, 8); bx(8, H, 7, 7, 12); R(g, 3, H - 5, 5, 1, dk(cb, 0.4)); }
    else if (v === 2) { bx(1, H, 14, 10, 12); R(g, 3, H - 23, 4, 2, P.blue); R(g, 8, H - 24, 5, 3, P.bone); R(g, 4, H - 8, 7, 1, P.red); R(g, 4, H - 6, 5, 1, P.red); }
    else { bx(2, H, 12, 8, 6); bx(1, H - 6, 9, 7, 6); bx(5, H - 12, 9, 6, 5); }
  } });

  D('safe', { w: 1, d: 1, rise: 8, label: 'Safe', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#2e3038' : '#56606e'), m = t >= 5 ? P.gold : P.chrome, z = 14 + (t >= 3 ? 2 : 0);
    box(g, 1, H, 14, 8, z, c);
    const fy = H - z; px.frame(g, 3, fy + 2, 10, z - 5, dk(c, 0.4)); R(g, 4, fy + 3, 8, 1, lt(c, 0.15));
    px.circle(g, 7.5, fy + 7.5, 2, dk(c, 0.5)); px.circle(g, 7.5, fy + 7.5, 1.2, m); pix(g, 7, fy + 6, lt(m, 0.5));
    R(g, 11, fy + 5, 1, 5, m); R(g, 3, fy + 4, 1, 2, dk(c, 0.6)); R(g, 3, fy + z - 6, 1, 2, dk(c, 0.6));
    if (t >= 5) { px.frame(g, 2, fy + 1, 12, z - 3, P.goldD); }
    if (t === 1) { R(g, 9, fy + z - 5, 3, 1, P.orange); pix(g, 4, fy + z - 5, P.brown); }
  } });

  /* =====================================================================
     SEATING
     ===================================================================== */
  function couch(p) {
    return rw(function (g, o, W, H) {
      const t = T(o), c = o.c || FAB[t], c2 = o.c2 || (t >= 5 ? P.gold : lt(c, 0.4)), m = METAL[t];
      const lg = p.low ? 0 : t >= 3 ? 2 : 1, zs = p.seat, zb = p.back - (t === 1 && !p.low ? 1 : 0), za = p.arm, aw = p.aw, seed = W + t * 7;
      const leather = t >= 4 && !p.low, legc = t >= 5 ? P.gold : t >= 3 ? dk(WOOD[4], 0.2) : dk(c, 0.6);
      const sheen = (x, y, w, h) => { if (!leather || w < 5) return; for (let i = 0; i < Math.min(3, h - 1); i++) pix(g, x + 2 + i, y + 1 + i, lt(c, 0.38)); pix(g, x + w - 3, y + 1, lt(c, 0.3)); };
      const tuft = (x, y, w, h) => { if (t < 5 || p.low) return; for (let j = y + 1; j < y + h - 1; j += 3) for (let i = x + 2 + (((j - y) / 3) & 1) * 2; i < x + w - 1; i += 4) { pix(g, i, j, dk(c, 0.4)); pix(g, i, j - 1, lt(c, 0.2)); } };
      if (o.rot === 0 || o.rot === 3) {
        const x0 = 1, w = W - 2, yb = H - lg, dpT = 12, rarm = !p.chaise, n = Math.max(1, Math.round((w - 2 * aw) / 12));
        const xs = x0 + aw - 1, ws = w - (aw - 1) - (rarm ? aw - 1 : 0), cw = Math.floor((ws - 2) / n);
        for (const lx of [x0 + 1, x0 + w - 3]) R(g, lx, yb - 1, 2, lg + 1, legc);
        if (o.rot === 0) {
          box(g, x0, yb - (dpT - 3), w, 3, zb, c);
          const by = yb - 9 - zb + 1; for (let i = 0; i < n; i++) { const cx = xs + 1 + i * cw; cush(g, cx, by, i === n - 1 ? ws - 2 - i * cw : cw, zb - zs + 1, lt(c, 0.06)); sheen(cx, by, cw, zb - zs); tuft(cx, by, cw, zb - zs + 1); }
          box(g, xs, yb, ws, dpT - 3, zs, c, { top: lt(c, 0.12) });
          const sy = yb - zs - 8;
          for (let i = 0; i < n; i++) { const cx = xs + 1 + i * cw, ww = i === n - 1 ? ws - 2 - i * cw : cw; cush(g, cx, sy, ww, 8, lt(c, 0.14)); if (t === 3) { R(g, cx, sy + 7, ww, 1, c2); } }
          for (let i = 1; i < n; i++) R(g, xs + i * cw, yb - zs + 1, 1, zs - 2, dk(c, 0.3));
          if (t === 1) { R(g, xs + 4, sy + 2, 4, 4, dk(lt(c, 0.14), 0.25)); R(g, xs + cw + 3, sy + 3, 3, 3, '#9a6a4a'); pix(g, xs + cw + 3, sy + 3, P.bone); pix(g, xs + cw + 5, sy + 5, P.bone); R(g, xs + ws - 6, yb - zs + 1, 4, 2, '#9aa0a6'); }
          box(g, x0, yb, aw, dpT, za, c); if (rarm) box(g, x0 + w - aw, yb, aw, dpT, za, c);
          if (leather) { pix(g, x0 + 1, yb - za - 9, lt(c, 0.4)); pix(g, x0 + 1, yb - za - 8, lt(c, 0.3)); }
          if (t === 1) R(g, x0, yb - za - 4, aw, 2, '#9aa0a6');
          if (t >= 3 && !p.low) { cush(g, xs + 1, sy - 2, 5, 5, c2); pix(g, xs + 3, sy, dk(c2, 0.25)); }
          if (t >= 5 && n > 1) { cush(g, xs + ws - 7, sy - 2, 5, 5, c2); R(g, x0 + 1, yb - 2, w - 2, 1, P.goldD); }
          if (p.chaise) { const cx = xs + (n - 1) * cw + 1, ww = ws - 2 - (n - 1) * cw; R(g, cx + 1, sy + 2, ww - 2, 5, t >= 3 ? c2 : dk(c, 0.2)); R(g, cx + 1, sy + 2, ww - 2, 1, lt(t >= 3 ? c2 : c, 0.2)); R(g, cx + 2, yb - zs + 1, ww - 4, zs - 3, t >= 3 ? dk(c2, 0.2) : dk(c, 0.3)); }
          if (p.low) { R(g, x0 + 1, yb - 2, w - 2, 1, WOOD[Math.max(2, t)]); for (let i = x0 + 3; i < x0 + w - 2; i += 4) pix(g, i, yb - 2, dk(WOOD[2], 0.4)); }
        } else {
          box(g, xs, yb - 3, ws, dpT - 3, zs, c, { top: lt(c, 0.14) });
          box(g, x0, yb, aw, dpT, za, c); if (rarm) box(g, x0 + w - aw, yb, aw, dpT, za, c);
          box(g, x0, yb, w, 3, zb, c);
          const fy = yb - zb + 1; for (let i = 1; i < n; i++) R(g, xs + i * cw, fy, 1, zb - 3, dk(c, 0.22));
          if (t === 1) { R(g, x0 + 5, fy + 3, 5, 3, '#9aa0a6'); pix(g, x0 + w - 6, fy + 5, dk(c, 0.4)); pix(g, x0 + w - 5, fy + 6, dk(c, 0.4)); }
          if (leather) for (let i = 0; i < 4; i++) pix(g, x0 + 3 + i, fy + 1 + i, lt(c, 0.3));
          if (t >= 5) { for (let i = x0 + 2; i < x0 + w - 1; i += 3) pix(g, i, fy + 1, P.gold); R(g, x0 + 1, yb - 2, w - 2, 1, P.goldD); }
          if (p.low) R(g, x0 + 1, yb - 2, w - 2, 1, WOOD[Math.max(2, t)]);
        }
      } else {
        const yb = H - lg, Dp = H - p.rise - 2, y0 = yb - Dp, n = Math.max(1, Math.round((Dp - 2 * aw) / 12)), sarm = !p.chaise;
        for (const ly of [yb - 1]) { R(g, 2, ly, 2, lg + 1, legc); R(g, W - 4, ly, 2, lg + 1, legc); }
        box(g, 1, y0 + aw, W - 2, aw, za, c);                                   // north arm
        box(g, W - 4, yb, 3, Dp, zb, c);                                         // backrest, edge-on
        const s0 = y0 + aw - 1, s1 = sarm ? yb - aw + 1 : yb, sd = s1 - s0, ch = Math.floor((sd - 1) / n);
        box(g, 1, s1, W - 4, sd, zs, c, { top: lt(c, 0.12) });
        for (let i = 0; i < n; i++) { const cy = s0 - zs + 1 + i * ch, hh = i === n - 1 ? sd - 1 - i * ch : ch; cush(g, 2, cy, W - 7, hh, lt(c, 0.14)); if (t === 3) R(g, 2, cy, 1, hh, c2); if (leather) { pix(g, 4, cy + 1, lt(c, 0.38)); pix(g, 5, cy + 2, lt(c, 0.38)); } }
        R(g, W - 6, s0 - zs + 1, 2, sd - 1, lt(c, 0.04)); R(g, W - 6, s0 - zs + 1, 1, sd - 1, dk(c, 0.12));   // back cushions edge
        if (t >= 5) for (let j = s0 - zs + 2; j < s1 - zs - 1; j += 3) pix(g, W - 5, j, dk(c, 0.4));
        if (t === 1) { R(g, 4, s0 - zs + 4, 4, 3, '#9a6a4a'); pix(g, 4, s0 - zs + 4, P.bone); R(g, 3, s0 - zs + ch + 2, 5, 1, dk(c, 0.3)); }
        if (t >= 3 && !p.low) cush(g, W - 10, s0 - zs + 1, 4, 5, c2);
        if (sarm) box(g, 1, yb, W - 2, aw, za, c);
        else if (t >= 3) { R(g, 3, s1 - zs - 6, W - 9, 4, c2); R(g, 3, s1 - zs - 6, W - 9, 1, lt(c2, 0.2)); }
        if (t === 1 && sarm) R(g, 5, yb - za - aw + 1, 3, aw + 2, '#9aa0a6');
        if (t >= 5) R(g, 2, yb - 2, W - 4, 1, P.goldD);
        if (p.low) R(g, 2, yb - 2, W - 4, 1, WOOD[Math.max(2, t)]);
      }
    });
  }
  D('sofa', { w: 2, d: 1, rise: 10, rot: true, label: 'Sofa', draw: couch({ seat: 5, back: 11, arm: 8, aw: 4, rise: 10 }) });
  D('sofa_l', { w: 3, d: 1, rise: 10, rot: true, label: 'Sectional sofa', draw: couch({ seat: 5, back: 11, arm: 8, aw: 4, rise: 10, chaise: true }) });
  D('armchair', { w: 1, d: 1, rise: 10, rot: true, label: 'Armchair', draw: couch({ seat: 5, back: 12, arm: 8, aw: 3, rise: 10 }) });
  D('futon', { w: 2, d: 1, rise: 6, rot: true, label: 'Futon', draw: couch({ seat: 3, back: 7, arm: 4, aw: 2, rise: 6, low: true }) });

  D('chair', { w: 1, d: 1, rise: 8, rot: true, label: 'Chair', draw: rw(function (g, o, W, H) {
    const t = T(o), c = o.c || (t === 1 ? '#8a8f96' : t === 3 ? '#e6e2da' : WOOD[t]), pad = o.c2 || (t >= 5 ? '#7a2b3a' : t >= 3 ? '#5c6f86' : null), e = dk(c, 0.55);
    const yb = H, zs = 7, bh = t >= 4 ? 16 : 14;
    const seat = (x, y, w, dp) => { table(g, x, y, w, dp, zs, c, { th: 2, lw: 1, leg: t === 1 ? '#6c7078' : dk(c, 0.2) }); if (pad) { R(g, x + 1, y - zs - dp + 1, w - 2, dp - 1, pad); R(g, x + 1, y - zs - dp + 1, w - 2, 1, lt(pad, 0.25)); if (t >= 5) pix(g, x + (w >> 1), y - zs - (dp >> 1), dk(pad, 0.35)); } if (t === 1) { R(g, x + 2, y - zs - dp + 2, w - 4, dp - 3, P.red); R(g, x + 2, y - zs - dp + 2, w - 4, 1, lt(P.red)); R(g, x + 6, y - zs - 4, 3, 2, '#9aa0a6'); } };
    const back = (x, y, w) => {                                       // backrest standing on floor line y
      const top = y - bh; R(g, x, top, 1, bh - zs + 2, c); R(g, x + w - 1, top, 1, bh - zs + 2, dk(c, 0.25));
      R(g, x, top, w, 2, c); R(g, x, top - 1, w, 1, e); R(g, x + 1, top, w - 2, 1, lt(c, 0.3));
      if (t === 1) { R(g, x + 1, top + 2, w - 2, 3, P.red); R(g, x + 1, top + 2, w - 2, 1, lt(P.red)); }
      else if (t === 2) for (let i = x + 2; i < x + w - 1; i += 2) R(g, i, top + 2, 1, bh - zs - 1, dk(c, 0.1));
      else if (t === 3) R(g, x + 1, top + 4, w - 2, 1, c);
      else { R(g, x + 1, top + 2, w - 2, bh - zs - 2, pad || dk(c, 0.1)); R(g, x + 1, top + 2, w - 2, 1, lt(pad || c, 0.2)); if (t >= 5) { pix(g, x + 3, top + 4, dk(pad, 0.35)); pix(g, x + w - 4, top + 4, dk(pad, 0.35)); pix(g, x + (w >> 1), top + 6, dk(pad, 0.35)); R(g, x, top - 1, w, 1, P.gold); } }
    };
    if (o.rot === 0) { back(3, yb - 8, 10); seat(3, yb, 10, 8); }
    else if (o.rot === 3) { seat(3, yb - 1, 10, 8); back(3, yb, 10); R(g, 3, yb - zs + 2, 1, zs - 2, dk(c, 0.2)); R(g, 12, yb - zs + 2, 1, zs - 2, dk(c, 0.35)); }
    else { seat(3, yb, 9, 9); const top = yb - bh - 9; R(g, 11, top, 2, 9 + bh - zs, c); R(g, 12, top, 1, 9 + bh - zs, dk(c, 0.25)); R(g, 11, top, 2, 1, lt(c, 0.3)); R(g, 11, top - 1, 2, 1, t >= 5 ? P.gold : e); if (t >= 4 || t === 1) R(g, 11, top + 2, 1, 8, t === 1 ? P.red : pad); }
  }) });

  D('stool', { w: 1, d: 1, rise: 4, label: 'Stool', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#5a2d2d' : t === 3 ? '#2e3038' : WOOD[Math.max(1, t)]), m = t >= 5 ? P.gold : t >= 3 ? P.chrome : dk(WOOD[2], 0.2), z = t >= 3 ? 13 : 9, cy = H - z - 3;
    px.ellipse(g, 8, H - 2, 5, 2, SH);
    if (t >= 3) { R(g, 7, cy + 2, 2, z, m); R(g, 8, cy + 2, 1, z, dk(m, 0.3)); px.ellipse(g, 8, H - 2.5, 4, 1.5, dk(m, 0.4)); px.ellipse(g, 8, H - 3, 3.5, 1.2, m); px.ellipse(g, 8, H - 7, 3, 1, dk(m, 0.2)); }
    else { for (const lx of [4, 11]) { R(g, lx, cy + 2, 1, z + 1, m); } R(g, 7, cy + 3, 1, z - 2, dk(m, 0.3)); R(g, 5, H - 5, 6, 1, dk(m, 0.2)); }
    px.ellipse(g, 8, cy + 1.5, 5.5, 3, dk(c, 0.55)); px.ellipse(g, 8, cy, 5.5, 3, dk(c, 0.55)); px.ellipse(g, 8, cy, 4.5, 2.2, c); R(g, 5, cy - 1, 4, 1, lt(c, 0.3));
    if (t === 1) { R(g, 9, cy, 2, 1, '#9aa0a6'); pix(g, 6, cy + 1, dk(c, 0.3)); }
    if (t >= 5) { pix(g, 8, cy, dk(c, 0.4)); R(g, 4, cy + 3, 9, 1, P.goldD); }
  } });

  D('bench', { w: 2, d: 1, rise: 0, rot: true, label: 'Bench', draw: rw(function (g, o, W, H) {
    const t = T(o), c = o.c || WOOD[t], pad = t >= 4 ? (o.c2 || (t >= 5 ? '#4a2f55' : '#5c6f86')) : null, lc = t >= 5 ? P.gold : t >= 3 ? '#2e3038' : dk(c, 0.2);
    const vert = !(o.rot === 0 || o.rot === 3), x = vert ? 3 : 1, w = vert ? 10 : W - 2, dp = vert ? H - 9 : 8, yt = H - 7 - dp;
    table(g, x, H, w, dp, 7, c, { leg: lc, th: 3 });
    if (pad) { R(g, x + 1, yt + 1, w - 2, dp - 1, pad); R(g, x + 1, yt + 1, w - 2, 1, lt(pad, 0.25)); R(g, x + 1, H - 7, w - 2, 1, dk(pad, 0.1)); if (t >= 5) for (let j = yt + 3; j < yt + dp - 1; j += 3) for (let i = x + 3; i < x + w - 2; i += 4) pix(g, i, j, dk(pad, 0.4)); }
    else { woodFace(g, x + 1, yt + 1, w - 2, dp - 1, lt(c, 0.18), t, 41); if (vert) for (let i = x + 4; i < x + w - 1; i += 3) R(g, i, yt + 1, 1, dp - 1, dk(c, 0.18)); else for (let j = yt + 3; j < yt + dp; j += 3) R(g, x + 1, j, w - 2, 1, dk(c, 0.18)); if (t === 1) { pix(g, x + 2, yt + 2, '#5d564c'); pix(g, x + w - 3, yt + 2, '#5d564c'); R(g, x + 5, H - 6, 4, 1, dk(c, 0.3)); } }
  }) });

  D('bean_bag', { w: 1, d: 1, rise: 4, label: 'Bean bag', draw(g, o, W, H) {
    const t = T(o), c = o.c || [P.red, P.blue, P.lime, P.purple, P.amber, P.teal][(o.v | 0) % 6], e = dk(c, 0.55);
    px.ellipse(g, 8, H - 5.5, 7, 6, e); px.ellipse(g, 8, H - 6, 6, 5, c); px.ellipse(g, 7.5, H - 9, 4.5, 3, lt(c, 0.16)); px.ellipse(g, 8, H - 9.5, 3, 1.6, dk(c, 0.18));
    R(g, 4, H - 4, 8, 1, dk(c, 0.22)); pix(g, 4, H - 10, lt(c, 0.4)); pix(g, 5, H - 11, lt(c, 0.4)); pix(g, 11, H - 5, dk(c, 0.3)); pix(g, 8, H - 13, e);
    if (t === 1) { R(g, 9, H - 7, 3, 2, '#9aa0a6'); pix(g, 5, H - 5, P.bone); }
    if (t >= 4) for (let i = 0; i < 3; i++) pix(g, 5 + i, H - 7 + i, lt(c, 0.35));
  } });

  /* =====================================================================
     TABLES
     ===================================================================== */
  function tableTop(g, x, y, w, h, o, seed, c) {                    // surface finish by tier
    const t = T(o);
    if (t === 5) { marble(g, x, y, w, h, seed, o.c2 || '#ece8ee'); return; }
    R(g, x, y, w, h, lt(c, 0.18)); R(g, x, y, w, 1, lt(c, 0.34)); woodFace(g, x, y + 1, w, h - 1, lt(c, 0.18), t, seed);
    if (t === 1) { px.ellipse(g, x + w - 5, y + h - 3, 2, 1.4, dk(c, 0.05)); px.ellipse(g, x + w - 5, y + h - 3, 1.2, 0.7, lt(c, 0.18)); }
    if (t === 4) px.frame(g, x + 1, y + 1, w - 2, h - 2, dk(c, 0.05));
  }
  function tcol(o) { const t = T(o); return o.c || (t === 3 ? '#d9d4ca' : WOOD[t]); }
  const tleg = (o) => { const t = T(o); return t === 5 ? P.gold : t === 3 ? '#2e3038' : undefined; };

  D('table_small', { w: 1, d: 1, rise: 4, label: 'Side table', draw(g, o, W, H) {
    const t = T(o), c = tcol(o);
    if ((o.v | 0) % 2 === 1 && t >= 2) {                              // round pedestal table
      const m = tleg(o) || dk(c, 0.2); px.ellipse(g, 8, H - 2, 5, 2, SH); R(g, 7, H - 9, 2, 8, m); R(g, 5, H - 2, 6, 1, dk(m, 0.3));
      px.ellipse(g, 8, H - 10.5, 6.5, 4, dk(c, 0.55)); px.ellipse(g, 8, H - 11.5, 6.5, 4, dk(c, 0.55)); px.ellipse(g, 8, H - 11.5, 5.5, 3.2, t === 5 ? '#ece8ee' : lt(c, 0.18)); R(g, 5, H - 13, 4, 1, lt(c, 0.4)); if (t === 5) { pix(g, 7, H - 11, '#c3bccb'); pix(g, 8, H - 10, '#c3bccb'); pix(g, 9, H - 10, '#c3bccb'); }
      return;
    }
    table(g, 2, H, 12, 9, 9, c, { leg: tleg(o) }); tableTop(g, 3, H - 17, 10, 8, o, 51, c);
    if (t === 1) screws(g, [[3, H - 8], [12, H - 8]]);
  } });
  D('table_coffee', { w: 2, d: 1, rise: 0, label: 'Coffee table', draw(g, o, W, H) {
    const t = T(o), c = tcol(o);
    if (t >= 4 && (o.v | 0) % 2 === 0) {                               // glass top on metal frame
      const m = t === 5 ? P.gold : '#2e3038'; R(g, 3, H - 7, 26, 6, SH);
      for (const lx of [2, 28]) { R(g, lx, H - 6, 2, 6, m); R(g, lx + 1, H - 5, 1, 5, dk(m, 0.35)); }
      R(g, 1, H - 16, 30, 11, dk(m, 0.4)); R(g, 2, H - 15, 28, 9, 'rgba(156,196,220,.55)'); R(g, 2, H - 15, 28, 1, 'rgba(230,245,255,.8)');
      for (let i = 0; i < 6; i++) { pix(g, 6 + i, H - 8 - i, 'rgba(240,250,255,.8)'); pix(g, 18 + i, H - 8 - i, 'rgba(240,250,255,.5)'); }
      R(g, 1, H - 6, 30, 1, m); R(g, 20, H - 13, 6, 4, P.bone); R(g, 20, H - 13, 6, 1, P.redD); return;
    }
    table(g, 1, H, 30, 9, 6, c, { leg: tleg(o), th: t === 1 ? 2 : 3 }); tableTop(g, 2, H - 14, 28, 8, o, 52, c);
    R(g, 5, H - 12, 6, 4, P.bone); R(g, 5, H - 12, 6, 1, P.blue); R(g, 20, H - 10, 4, 2, '#2e3038'); pix(g, 21, H - 10, P.red);
    if (t === 1) { R(g, 14, H - 12, 3, 3, P.red); R(g, 14, H - 12, 3, 1, P.bone); screws(g, [[2, H - 5], [29, H - 5]]); }
  } });
  function dining(w) {
    return function (g, o, W, H) {
      const t = T(o), c = tcol(o), x = 2, tw = W - 4, dp = 24, z = 10, ty = H - z - dp + 3;
      table(g, x, H, tw, dp, z, c, { leg: tleg(o), lw: t >= 4 ? 3 : 2 }); tableTop(g, x + 1, ty + 1, tw - 2, dp - 1, o, 53 + w, c);
      const n = w === 3 ? 3 : 2, sx = (tw - 2) / n;
      if (t >= 4) { R(g, x + 1, ty + 9, tw - 2, 6, o.c2 || (t === 5 ? '#7a2b3a' : P.navy)); R(g, x + 1, ty + 9, tw - 2, 1, t === 5 ? P.gold : lt(P.navy)); R(g, x + 1, ty + 14, tw - 2, 1, t === 5 ? P.gold : dk(P.navy, 0.3)); }
      if (t >= 2) for (let i = 0; i < n; i++) for (const py of [ty + 5, ty + 19]) { const cx = x + 1 + sx * (i + 0.5); px.ellipse(g, cx, py, 3, 2, dk('#f4efe6', 0.25)); px.ellipse(g, cx, py - 0.5, 2.4, 1.4, '#f4efe6'); if (t >= 3) { pix(g, cx - 5, py, P.chrome); pix(g, cx + 4, py, P.chrome); } }
      const mx = x + (tw >> 1);
      if (t === 1) { R(g, mx - 6, ty + 8, 7, 5, '#c9a15e'); R(g, mx - 6, ty + 8, 7, 1, '#e3d9c6'); R(g, mx + 4, ty + 13, 3, 4, P.red); R(g, mx + 4, ty + 13, 3, 1, P.bone); pix(g, x + 4, ty + 18, P.amber); }
      else if (t === 5) { R(g, mx - 1, ty + 5, 2, 7, P.gold); R(g, mx - 5, ty + 7, 10, 1, P.gold); for (const cx of [mx - 5, mx - 1, mx + 4]) { R(g, cx, ty + 4, 1, 3, '#f4efe6'); pix(g, cx, ty + 3, P.amber); } R(g, mx - 2, ty + 12, 4, 1, P.goldD); }
      else { pot(g, mx, ty + 14, 5, 4, t >= 4 ? '#e3d9c6' : P.teal); pix(g, mx - 2, ty + 8, P.leaf); pix(g, mx, ty + 7, P.rose); pix(g, mx + 1, ty + 9, P.leaf); pix(g, mx - 1, ty + 9, P.red); pix(g, mx + 2, ty + 8, P.pink); }
    };
  }
  D('table_dining', { w: 2, d: 2, rise: 2, label: 'Dining table', draw: dining(2) });
  D('table_long', { w: 3, d: 2, rise: 2, label: 'Banquet table', draw: dining(3) });
  D('crate_table', { w: 1, d: 1, rise: 2, label: 'Milk-crate table', draw(g, o, W, H) {
    const c = o.c || [P.blue, P.red, P.green, P.orange][(o.v | 0) % 4];
    box(g, 3, H, 10, 7, 8, c); for (let j = H - 7; j < H - 1; j += 2) for (let i = 4; i < 12; i += 2) pix(g, i + ((j >> 1) & 1), j, dk(c, 0.55));
    box(g, 1, H - 8, 14, 9, 2, WOOD[1]); woodFace(g, 2, H - 18, 12, 8, lt(WOOD[1], 0.18), 2, 61); R(g, 2, H - 14, 12, 1, dk(WOOD[1], 0.2));
    R(g, 9, H - 17, 3, 3, '#f4efe6'); R(g, 9, H - 17, 3, 1, P.brown); pix(g, 12, H - 16, '#f4efe6'); R(g, 3, H - 13, 4, 2, P.redD);
  } });

  /* =====================================================================
     WORK / MEDIA
     ===================================================================== */
  const dcol = (o, dark) => { const t = T(o); return o.c || (dark ? ['', WOOD[1], '#5a5560', '#2e3038', '#1c1a24', '#ece8ee'][t] : t === 3 ? '#e6e2da' : WOOD[t]); };
  /* desk carcass shared by desk / pc_desk / gaming_rig. returns the top-surface rect */
  function deskBase(g, o, W, H, c) {
    const t = T(o), m = METAL[t], yb = H, lc = t >= 5 ? P.gold : t === 3 ? '#8f949c' : undefined;
    if (o.rot === 0 || o.rot === 3) {
      const x = 1, w = W - 2;
      table(g, x, yb, w, 10, 10, c, { leg: lc });
      R(g, x + 1, yb - 19, w - 2, 9, lt(c, 0.18)); R(g, x + 1, yb - 19, w - 2, 1, lt(c, 0.34)); woodFace(g, x + 1, yb - 18, w - 2, 8, lt(c, 0.18), t, 71);
      if (o.rot === 0) {
        if (t >= 2) { const dx = x + w - 11; R(g, dx, yb - 8, 10, 7, dk(c, 0.5)); R(g, dx + 1, yb - 7, 8, 5, dk(c, 0.08)); R(g, dx + 1, yb - 5, 8, 1, dk(c, 0.4)); R(g, dx + 4, yb - 7, 2, 1, m); R(g, dx + 4, yb - 4, 2, 1, m); }
        else { screws(g, [[x + 2, yb - 9], [x + w - 3, yb - 9]]); R(g, x + 12, yb - 3, 6, 1, dk(c, 0.3)); }
      } else { R(g, x + 3, yb - 7, w - 6, t === 1 ? 2 : 5, dk(c, 0.14)); R(g, x + 3, yb - 7, w - 6, 1, dk(c, 0.3)); }
      if (t >= 5) R(g, x + 1, yb - 10, w - 2, 1, P.gold);
      return { x: x + 1, y: yb - 19, w: w - 2, h: 9 };
    }
    table(g, 2, yb, 12, 28, 10, c, { leg: lc });
    R(g, 3, yb - 37, 10, 27, lt(c, 0.18)); R(g, 3, yb - 37, 10, 1, lt(c, 0.34)); woodFace(g, 3, yb - 36, 10, 26, lt(c, 0.18), t, 72);
    if (t >= 2) { R(g, 3, yb - 8, 10, 7, dk(c, 0.5)); R(g, 4, yb - 7, 8, 5, dk(c, 0.08)); R(g, 4, yb - 5, 8, 1, dk(c, 0.4)); R(g, 7, yb - 7, 2, 1, m); R(g, 7, yb - 4, 2, 1, m); }
    if (t >= 5) R(g, 3, yb - 10, 10, 1, P.gold);
    return { x: 3, y: yb - 37, w: 10, h: 27 };
  }
  D('desk', { w: 2, d: 1, rise: 6, rot: true, label: 'Desk', draw: rw(function (g, o, W, H) {
    const t = T(o), s = deskBase(g, o, W, H, dcol(o));
    if (o.rot === 1) { R(g, s.x + 2, s.y + 5, 5, 7, '#f4efe6'); R(g, s.x + 3, s.y + 7, 3, 1, P.steel); R(g, s.x + 3, s.y + 9, 3, 1, P.steel); R(g, s.x + 5, s.y + 18, 3, 3, t >= 4 ? P.gold : P.red); pix(g, s.x + 6, s.y + 17, '#2e3038'); R(g, s.x + 1, s.y + 22, 4, 3, P.blueD); return; }
    R(g, s.x + 4, s.y + 3, 7, 5, '#f4efe6'); R(g, s.x + 5, s.y + 4, 4, 1, P.steel); R(g, s.x + 5, s.y + 6, 5, 1, P.steel);
    R(g, s.x + 15, s.y + 2, 3, 3, t >= 4 ? P.gold : P.red); R(g, s.x + 15, s.y + 2, 3, 1, lt(t >= 4 ? P.gold : P.red)); pix(g, s.x + 16, s.y + 1, '#2e3038'); pix(g, s.x + 17, s.y, P.blue);
    R(g, s.x + 21, s.y + 4, 6, 3, t >= 4 ? P.redD : P.blueD); R(g, s.x + 21, s.y + 4, 6, 1, t >= 4 ? P.red : P.blue);
    if (t === 1) { R(g, s.x + 12, s.y + 6, 3, 2, P.amber); pix(g, s.x + 2, s.y + 7, P.brown); }
    if (t >= 5) { R(g, s.x + 1, s.y + 2, 2, 5, P.gold); R(g, s.x, s.y + 1, 4, 1, '#1d5c3a'); }
  }) });

  D('office_chair', { w: 1, d: 1, rise: 10, rot: true, label: 'Office chair', draw: rw(function (g, o, W, H) {
    const t = T(o), c = o.c || ['', '#4a4a52', '#2e3038', '#3a4252', '#4a2a22', '#2a1f1c'][t], m = t >= 4 ? P.chrome : '#3a3a42', e = dk(c, 0.6), bh = t >= 4 ? 14 : 11;
    const base = () => { px.ellipse(g, 8, H - 2, 6, 2, SH); R(g, 3, H - 3, 10, 1, m); R(g, 5, H - 2, 1, 1, dk(m, 0.4)); R(g, 10, H - 2, 1, 1, dk(m, 0.4)); pix(g, 3, H - 2, '#16121f'); pix(g, 12, H - 2, '#16121f'); pix(g, 8, H - 1, '#16121f'); R(g, 7, H - 7, 2, 5, m); R(g, 8, H - 7, 1, 5, dk(m, 0.4)); };
    const seat = (cx) => { px.ellipse(g, cx, H - 8, 5.5, 3, e); px.ellipse(g, cx, H - 9, 5.5, 3, e); px.ellipse(g, cx, H - 9, 4.5, 2.2, c); R(g, cx - 3, H - 10, 4, 1, lt(c, 0.25)); if (t === 1) R(g, cx + 1, H - 9, 3, 1, '#9aa0a6'); };
    const back = (y, front) => {
      const x = t >= 4 ? 3 : 4, w = t >= 4 ? 10 : 8; R(g, x, y - bh, w, bh, e); R(g, x + 1, y - bh, w - 2, 1, e); R(g, x + 1, y - bh + 1, w - 2, bh - 2, front ? c : dk(c, 0.2)); R(g, x + 1, y - bh + 1, w - 2, 1, lt(c, 0.25)); R(g, x + w - 2, y - bh + 2, 1, bh - 3, dk(c, 0.3));
      pix(g, x, y - bh, 'rgba(0,0,0,0)'); g.clearRect(x, y - bh, 1, 1); g.clearRect(x + w - 1, y - bh, 1, 1);
      if (front && t === 1) { R(g, x + 2, y - bh + 4, 4, 2, '#9aa0a6'); pix(g, x + 5, y - 4, '#d9c9a0'); pix(g, x + 4, y - 3, '#d9c9a0'); }
      if (front && t >= 5) for (let j = y - bh + 3; j < y - 2; j += 3) for (let i = x + 2 + (((j) / 3) & 1); i < x + w - 2; i += 3) pix(g, i, j, dk(c, 0.45));
      if (front && t === 3) R(g, x + 2, y - bh + 3, w - 4, bh - 6, lt(c, 0.1));
      if (!front) { R(g, x + (w >> 1) - 1, y - 3, 2, 3, m); if (t >= 4) for (let i = 0; i < 4; i++) pix(g, x + 2 + i, y - bh + 2 + i, lt(c, 0.3)); }
    };
    const arms = () => { if (t < 2) return; R(g, 2, H - 13, 1, 4, m); R(g, 13, H - 13, 1, 4, m); R(g, 1, H - 14, 3, 1, t >= 4 ? c : '#16121f'); R(g, 12, H - 14, 3, 1, t >= 4 ? c : '#16121f'); };
    base();
    if (o.rot === 0) { back(H - 9, true); seat(8); arms(); }
    else if (o.rot === 3) { seat(8); arms(); back(H - 8, false); }
    else { seat(7); R(g, 11, H - 12 - bh, 3, bh + 3, e); R(g, 12, H - 11 - bh, 1, bh + 1, dk(c, 0.15)); R(g, 11, H - 11 - bh, 1, bh + 1, c); pix(g, 11, H - 11 - bh, lt(c, 0.3)); if (t >= 2) { R(g, 5, H - 14, 5, 1, t >= 4 ? c : '#16121f'); R(g, 9, H - 13, 1, 3, m); } }
  }) });

  /* monitor rects for pc setups: [{x,y,w,h}] in image space */
  function monRects(o, W, H, n) {
    const t = T(o), yb = H;
    if (o.rot === 0) { if (n === 2) return [{ x: 2, y: yb - 27, w: 11, h: 8 }, { x: 13, y: yb - 27, w: 11, h: 8 }]; const w = t >= 4 ? 17 : t === 1 ? 11 : 14; return [{ x: 4 + (t === 1 ? 2 : 0), y: yb - 27 - (t >= 4 ? 0 : 0), w, h: t === 1 ? 9 : 9 }]; }
    if (o.rot === 3) { if (n === 2) return [{ x: 8, y: yb - 23, w: 11, h: 8 }, { x: 19, y: yb - 23, w: 11, h: 8 }]; return [{ x: 9, y: yb - 23, w: 14, h: 9 }]; }
    if (n === 2) return [{ x: 8, y: yb - 45, w: 5, h: 10 }, { x: 8, y: yb - 33, w: 5, h: 10 }];
    return [{ x: 8, y: yb - 36, w: 5, h: 12 }];
  }
  function pcDraw(n) {
    return rw(function (g, o, W, H) {
      const t = T(o), c = dcol(o, n === 2), s = deskBase(g, o, W, H, c), yb = H, bz = t === 1 ? '#cfc4ad' : t >= 5 ? '#e6e2da' : n === 2 ? '#16121f' : '#1c1a24', tw = t === 1 ? '#cfc4ad' : t >= 5 ? '#e6e2da' : n === 2 && t >= 3 ? '#1c1a24' : '#2e3038';
      const ms = monRects(o, W, H, n), glass = n === 2 && t >= 3;
      const tower = (x, y) => { box(g, x, y, 6, 5, 9, tw); if (glass) { R(g, x + 1, y - 8, 4, 6, '#0d0b16'); if (t >= 5) px.frame(g, x + 1, y - 8, 4, 6, P.goldD); } else { R(g, x + 2, y - 7, 2, 1, dk(tw, 0.4)); pix(g, x + 2, y - 4, P.neonLime); if (t === 1) R(g, x + 1, y - 5, 4, 1, dk(tw, 0.3)); } };
      if (o.rot === 0) {
        for (const m of ms) { R(g, m.x + (m.w >> 1) - 1, m.y + m.h, 2, 2, dk(bz, 0.2)); R(g, m.x + (m.w >> 1) - 3, m.y + m.h + 2, 6, 1, bz); if (t === 1 && (n === 1 || m === ms[0])) { box(g, m.x - (n === 1 ? 1 : 0), m.y + m.h + 1, m.w + (n === 1 ? 2 : 0), 4, m.h + 1, bz); R(g, m.x + 1, m.y + 1, m.w - 2, m.h - 3, '#232a3d'); pix(g, m.x + m.w - 2, m.y + m.h - 1, P.neonLime); } else screen(g, m.x, m.y, m.w, m.h, t === 1 ? '#3a3a44' : bz); }
        tower(n === 2 ? 25 : 23, yb - 12);
        const kx = n === 2 ? 6 : 8, kc = t === 1 ? '#bdb29b' : t >= 5 ? '#f4efe6' : n === 2 ? '#16121f' : '#3a3a44'; R(g, kx, yb - 14, 10, 3, kc); R(g, kx, yb - 14, 10, 1, lt(kc, 0.3)); R(g, kx + 12, yb - 13, 2, 2, t >= 5 ? '#f4efe6' : '#2e3038');
        if (n === 2) { if (t >= 4) { R(g, 2, yb - 15, 1, 4, t >= 5 ? P.gold : P.chrome); R(g, 1, yb - 17, 3, 3, '#16121f'); pix(g, 2, yb - 16, t >= 5 ? '#f4efe6' : '#3a3a44'); } else if (t === 1) { R(g, 2, yb - 15, 3, 3, P.neonLime); R(g, 2, yb - 15, 3, 1, '#16121f'); } else { R(g, 2, yb - 14, 3, 3, '#16121f'); } if (t >= 3) R(g, 20, yb - 15, 4, 4, t >= 5 ? '#f4efe6' : '#16121f'); else { R(g, 20, yb - 14, 3, 2, P.red); } }
        else if (t === 1) { R(g, 3, yb - 15, 3, 3, P.red); R(g, 3, yb - 15, 3, 1, P.bone); pix(g, 21, yb - 12, '#f4efe6'); }
        else if (t >= 4) { R(g, 2, yb - 15, 2, 4, t >= 5 ? P.gold : P.chrome); pix(g, 2, yb - 16, P.leaf); pix(g, 3, yb - 17, P.leaf); }
      } else if (o.rot === 3) {
        tower(n === 2 ? 1 : 2, yb - 12);
        for (const m of ms) { R(g, m.x, m.y, m.w, m.h, dk(bz, 0.5)); R(g, m.x + 1, m.y + 1, m.w - 2, m.h - 2, t === 1 && n === 1 ? dk(bz, 0.12) : '#2a2833'); R(g, m.x + 1, m.y + 1, m.w - 2, 1, '#3a3844'); pix(g, m.x + (m.w >> 1), m.y + (m.h >> 1), n === 2 ? P.neonPink : '#55535f'); R(g, m.x + (m.w >> 1) - 1, m.y + m.h, 2, 2, dk(bz, 0.3)); R(g, m.x + (m.w >> 1) - 3, m.y + m.h + 2, 6, 1, dk(bz, 0.2)); }
      } else {
        R(g, 5, yb - 33, 3, 9, n === 2 ? '#16121f' : t === 1 ? '#bdb29b' : '#3a3a44'); R(g, 5, yb - 33, 1, 9, n === 2 ? '#2e3038' : '#5a5a66'); R(g, 5, yb - 22, 2, 2, '#2e3038');
        for (const m of ms) { R(g, m.x + 2, m.y + m.h, 2, 2, dk(bz, 0.3)); R(g, m.x + 1, m.y + m.h + 2, 4, 1, dk(bz, 0.15)); R(g, m.x, m.y, m.w, m.h, dk(bz, 0.55)); R(g, m.x + 1, m.y + 1, 2, m.h - 2, '#232a3d'); pix(g, m.x + 1, m.y + m.h - 3, '#39445e'); pix(g, m.x + 2, m.y + m.h - 4, '#39445e'); R(g, m.x + 3, m.y + 1, 1, m.h - 2, t === 1 ? bz : lt(bz, 0.2)); if (t === 1 && (n === 1 || m === ms[0])) R(g, m.x + 4, m.y + 2, 3, m.h - 3, dk(bz, 0.25)); }
        tower(2, yb - 11);
      }
    });
  }
  function pcGlow(n) {
    return rw(function (g, o, W, H) {
      const ms = monRects(o, W, H, n), f = o.frame | 0, yb = H, rgb = [P.neonPink, P.neonCyan, P.neonLime, P.neonViolet];
      const t = T(o), rig = n === 2 && t >= 3;
      if (o.rot === 0) {
        ms.forEach((m, i) => screenGlow(g, m.x + 1, m.y + 1, m.w - 2, m.h - (t === 1 && (n === 1 || i === 0) ? 4 : 2), f + i, i + (o.v | 0)));
        if (rig) { for (let i = 0; i < 30; i++) pix(g, 1 + i, yb - 8, rgb[(((i >> 2) + f) % 4)]); R(g, 26, yb - 20, 4, 2, rgb[f % 4]); R(g, 26, yb - 17, 4, 2, rgb[(f + 1) % 4]); R(g, 20, yb - 15, 4, 1, rgb[(f + 2) % 4]); }
        if (n === 2 && t >= 2) for (let i = 0; i < 10; i += 2) pix(g, 6 + i, yb - 13, rgb[((i >> 1) + f) % 4]);
      } else if (o.rot === 3) { if (rig) { for (let i = 0; i < 30; i++) pix(g, 1 + i, yb - 8, rgb[(((i >> 2) + f) % 4)]); R(g, 2, yb - 20, 4, 2, rgb[f % 4]); R(g, 2, yb - 17, 4, 2, rgb[(f + 1) % 4]); ms.forEach((m) => pix(g, m.x + (m.w >> 1), m.y + (m.h >> 1), rgb[(f + 1) % 4])); } }
      else { ms.forEach((m, i) => screenGlow(g, m.x + 1, m.y + 1, 2, m.h - 2, f + i, i + (o.v | 0))); if (rig) { for (let j = 0; j < 27; j += 1) pix(g, 2, yb - 37 + j, rgb[(((j >> 2) + f) % 4)]); R(g, 6, yb - 19, 4, 2, rgb[f % 4]); R(g, 6, yb - 16, 4, 2, rgb[(f + 1) % 4]); } }
    });
  }
  D('pc_desk', { w: 2, d: 1, rise: 14, rot: true, label: 'Computer desk', draw: pcDraw(1), glow: pcGlow(1), light: (o, W, H) => ({ x: W >> 1, y: H - 20, r: 22, c: '#7fc8e8' }) });
  D('gaming_rig', { w: 2, d: 1, rise: 14, rot: true, frames: 3, fps: 3, label: 'Gaming battlestation', draw: pcDraw(2), glow: pcGlow(2), light: (o, W, H) => ({ x: W >> 1, y: H - 18, r: 30, c: '#b05cff' }) });

  function tvSmallScr(o, H) { const t = T(o); return t === 1 ? { x: 4, y: H - 18, w: 7, h: 6 } : { x: 2, y: H - 20, w: 12, h: 8 }; }
  D('tv_small', { w: 1, d: 1, rise: 8, label: 'Small TV', draw(g, o, W, H) {
    const t = T(o), s = tvSmallScr(o, H);
    if (t === 1) {
      const cc = P.blue; box(g, 2, H, 12, 7, 7, cc); for (let j = H - 6; j < H - 1; j += 2) for (let i = 3; i < 13; i += 2) pix(g, i + ((j >> 1) & 1), j, dk(cc, 0.55));
      const b = '#8a7a66'; box(g, 2, H - 7, 12, 6, 9, b); R(g, s.x, s.y, s.w, s.h, '#232a3d'); pix(g, s.x, s.y, b); pix(g, s.x + s.w - 1, s.y, b); pix(g, s.x + 1, s.y + 1, '#39445e');
      pix(g, 12, H - 17, '#16121f'); pix(g, 12, H - 15, '#16121f'); pix(g, 12, H - 12, P.red);
      px.line(g, 8, H - 22, 4, H - 24, '#9aa0a6'); px.line(g, 8, H - 22, 12, H - 24, '#9aa0a6'); return;
    }
    const c = o.c || (t === 3 ? '#e6e2da' : WOOD[t]); box(g, 1, H, 14, 8, 8, c); R(g, 2, H - 5, 12, 1, dk(c, 0.3)); R(g, 7, H - 7, 2, 1, METAL[t]); if (t === 2) screws(g, [[2, H - 7], [13, H - 7]]);
    if (t >= 5) R(g, 2, H - 8, 12, 1, P.gold);
    R(g, 6, H - 12, 4, 1, '#16121f'); R(g, 7, H - 13, 2, 1, '#2e3038'); screen(g, s.x, s.y, s.w, s.h);
  }, glow(g, o, W, H) { const s = tvSmallScr(o, H); screenGlow(g, s.x + 1, s.y + 1, s.w - 2, s.h - 2, o.frame | 0, o.v | 0); if (T(o) === 1) for (let j = 0; j < s.h - 2; j += 2) R(g, s.x + 1, s.y + 1 + j, s.w - 2, 1, 'rgba(255,255,255,.25)'); }, frames: 2, fps: 2, light: { x: 8, y: 10, r: 20, c: '#7fc8e8' } });

  function tvScr(o, H) { const t = T(o); return t >= 4 ? { x: 1, y: H - 29, w: 30, h: 17 } : t === 1 ? { x: 6, y: H - 25, w: 20, h: 12 } : { x: 3, y: H - 27, w: 26, h: 15 }; }
  D('tv', { w: 2, d: 1, rise: 14, frames: 2, fps: 2, label: 'Television', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#e6e2da' : t === 1 ? '#8a8a8a' : WOOD[t]), s = tvScr(o, H);
    if (t === 1) { for (const bx of [2, 22]) { box(g, bx, H, 8, 7, 6, '#8d8a84'); R(g, bx + 2, H - 4, 1, 2, '#16121f'); R(g, bx + 5, H - 4, 1, 2, '#16121f'); } box(g, 1, H - 6, 30, 8, 2, WOOD[1]); R(g, 22, H - 12, 5, 2, '#2e3038'); pix(g, 5, H - 10, P.red); }
    else {
      box(g, 1, H, 30, 8, 7, c); woodFace(g, 2, H - 14, 28, 6, lt(c, 0.18), t, 81);
      R(g, 2, H - 6, 28, 4, dk(c, 0.08)); R(g, 11, H - 6, 1, 4, dk(c, 0.4)); R(g, 20, H - 6, 1, 4, dk(c, 0.4));
      if (t >= 3) { R(g, 12, H - 6, 8, 4, '#16121f'); R(g, 13, H - 5, 6, 1, '#2e3038'); pix(g, 18, H - 4, P.neonCyan); } R(g, 5, H - 5, 2, 1, METAL[t]); R(g, 25, H - 5, 2, 1, METAL[t]);
      if (t >= 5) { R(g, 2, H - 7, 28, 1, P.gold); R(g, 4, H - 11, 24, 2, '#16121f'); R(g, 5, H - 11, 22, 1, '#3a3a44'); }
      if (t === 2) screws(g, [[2, H - 6], [29, H - 6]]);
    }
    R(g, 14, s.y + s.h, 4, 2, '#16121f'); R(g, 11, s.y + s.h + 2, 10, 1, '#2e3038');
    screen(g, s.x, s.y, s.w, s.h, t >= 5 ? '#0d0b16' : '#16121f'); if (t <= 2) { R(g, s.x, s.y + s.h - 2, s.w, 2, '#16121f'); pix(g, s.x + s.w - 3, s.y + s.h - 1, P.red); }
  }, glow(g, o, W, H) { const t = T(o), s = tvScr(o, H); screenGlow(g, s.x + 1, s.y + 1, s.w - 2, s.h - (t <= 2 ? 3 : 2), o.frame | 0, o.v | 0); if (t >= 3 && t < 5) pix(g, 18, H - 4, P.neonCyan); }, light: { x: 16, y: 10, r: 34, c: '#7fc8e8' } });

  D('tv_wall', { w: 2, wall: true, rise: 20, frames: 2, fps: 2, label: 'Wall-mounted TV', draw(g, o, W, H) {
    const t = T(o); R(g, 3, H - 2, 26, 1, 'rgba(12,8,24,.25)'); screen(g, 1, 1, 30, 17, t >= 5 ? '#0d0b16' : '#16121f');
    if (t >= 4) { R(g, 6, 19, 20, 1, '#16121f'); } if (t <= 2) { R(g, 1, 16, 30, 2, '#16121f'); pix(g, 28, 17, P.red); px.line(g, 16, 18, 14, 19, '#16121f'); }
    if (t >= 5) px.frame(g, 0, 0, 32, 19, P.goldD);
  }, glow(g, o, W, H) { screenGlow(g, 2, 2, 28, T(o) <= 2 ? 14 : 15, o.frame | 0, o.v | 0); }, light: { x: 16, y: 10, r: 34, c: '#7fc8e8' } });

  D('home_theater', { w: 3, d: 1, rise: 22, frames: 2, fps: 2, label: 'Home theatre', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#2a2630' : t === 3 ? '#e6e2da' : WOOD[t]), wood = t >= 5 ? WOOD[5] : '#1c1a24';
    box(g, 6, H, 36, 7, 6, c); R(g, 7, H - 5, 34, 3, dk(c, 0.1)); R(g, 18, H - 5, 1, 3, dk(c, 0.4)); R(g, 29, H - 5, 1, 3, dk(c, 0.4)); R(g, 20, H - 5, 8, 3, '#16121f'); pix(g, 26, H - 4, P.neonCyan);
    R(g, 10, H - 11, 28, 3, '#16121f'); R(g, 11, H - 11, 26, 1, '#3a3a44'); for (let i = 12; i < 37; i += 2) pix(g, i, H - 10, '#2e3038');
    for (const sx of [0, 42]) { box(g, sx, H, 6, 6, 26, wood); R(g, sx + 1, H - 25, 4, 23, '#16121f'); px.circle(g, sx + 3, H - 7, 1.6, '#3a3a44'); px.circle(g, sx + 3, H - 13, 1.6, '#3a3a44'); pix(g, sx + 2, H - 19, '#55535f'); pix(g, sx + 3, H - 19, '#55535f'); if (t >= 5) { R(g, sx + 1, H - 26, 4, 1, P.gold); pix(g, sx + 3, H - 7, P.gold); pix(g, sx + 3, H - 13, P.gold); } }
    R(g, 22, H - 15, 4, 3, '#16121f'); screen(g, 6, 1, 36, H - 16, '#0d0b16'); if (t >= 5) R(g, 6, H - 16, 36, 1, P.goldD);
  }, glow(g, o, W, H) { screenGlow(g, 7, 2, 34, H - 18, o.frame | 0, 1 + (o.v | 0)); pix(g, 26, H - 4, P.neonCyan); }, light: { x: 24, y: 14, r: 46, c: '#8fb8ff' } });

  D('console', { w: 1, d: 1, rise: 4, label: 'Game console', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#e6e2da' : WOOD[t]), u = t >= 4 ? '#f4efe6' : t === 1 ? '#8a8a90' : '#1c1a24';
    box(g, 2, H, 12, 8, 7, c); R(g, 3, H - 4, 10, 1, dk(c, 0.35)); if (t <= 2) screws(g, [[3, H - 6], [12, H - 6]]); if (t >= 5) R(g, 3, H - 7, 10, 1, P.gold);
    box(g, 4, H - 9, 8, 4, 3, u, { e: dk(u, 0.6) }); R(g, 5, H - 11, 6, 1, t >= 4 ? '#16121f' : dk(u, 0.3));
    R(g, 3, H - 9, 4, 2, t >= 4 ? '#f4efe6' : '#2e3038'); pix(g, 3, H - 8, dk('#2e3038', 0.3)); pix(g, 5, H - 9, P.red);
    if (t === 1) { R(g, 10, H - 17, 3, 2, P.amber); px.line(g, 7, H - 9, 9, H - 12, '#16121f'); }
  }, glow(g, o, W, H) { const t = T(o); pix(g, 10, H - 11, t >= 4 ? P.neonCyan : P.neonLime); if (t >= 4) R(g, 5, H - 11, 4, 1, 'rgba(63,240,255,.6)'); } });

  D('speaker', { w: 1, d: 1, rise: 14, label: 'Speaker', draw(g, o, W, H) {
    const t = T(o);
    if (t === 1) { const b = o.c || '#3a3a44'; box(g, 1, H, 14, 5, 9, b); px.circle(g, 4.5, H - 5, 2.2, '#16121f'); px.circle(g, 11.5, H - 5, 2.2, '#16121f'); pix(g, 4, H - 5, '#55535f'); pix(g, 11, H - 5, '#55535f'); R(g, 7, H - 8, 2, 2, '#8a8a90'); R(g, 3, H - 16, 10, 1, '#8a8a90'); pix(g, 3, H - 15, '#8a8a90'); pix(g, 12, H - 15, '#8a8a90'); px.line(g, 12, H - 15, 14, H - 21, '#9aa0a6'); return; }
    const c = o.c || (t >= 4 ? WOOD[t] : '#1c1a24'), z = 16 + t, fy = H - z, ring = t >= 5 ? P.gold : '#55535f';
    box(g, 3, H, 10, 7, z, c); R(g, 4, fy + 1, 8, z - 3, '#16121f');
    px.circle(g, 8, H - 6, 2.6, '#2e3038'); px.circle(g, 8, H - 6, 1.4, '#16121f'); pix(g, 7, H - 7, ring); pix(g, 9, H - 5, ring);
    px.circle(g, 8, H - 12, 1.8, '#2e3038'); pix(g, 8, H - 12, ring); pix(g, 8, fy + 3, ring); pix(g, 7, fy + 3, '#3a3a44');
    if (t >= 4) { R(g, 3, fy, 1, z, c); R(g, 12, fy, 1, z, dk(c, 0.25)); }
    if (t >= 3) { R(g, 4, H - 1, 2, 1, ring); R(g, 10, H - 1, 2, 1, ring); }
  } });

  D('stereo', { w: 2, d: 1, rise: 8, label: 'Stereo system', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? WOOD[t] : t === 1 ? '#77736b' : '#2a2630'), sp = t >= 4 ? WOOD[t] : '#1c1a24';
    for (const sx of [1, 23]) { box(g, sx, H, 8, 6, 13, sp); R(g, sx + 1, H - 12, 6, 10, '#16121f'); px.circle(g, sx + 4, H - 5, 2, '#2e3038'); pix(g, sx + 4, H - 5, t >= 5 ? P.gold : '#55535f'); pix(g, sx + 4, H - 10, t >= 5 ? P.gold : '#55535f'); pix(g, sx + 3, H - 10, '#3a3a44'); }
    box(g, 9, H, 14, 7, 10, c); R(g, 10, H - 9, 12, 3, '#16121f'); R(g, 10, H - 5, 12, 1, dk(c, 0.4)); px.circle(g, 12, H - 3.5, 1, METAL[Math.max(2, t)]); px.circle(g, 19.5, H - 3.5, 1, METAL[Math.max(2, t)]);
    if (t >= 3) { px.ellipse(g, 15.5, H - 14, 4.5, 2.6, '#16121f'); px.ellipse(g, 15.5, H - 14, 3.6, 2, '#2a2833'); pix(g, 15, H - 14, t >= 5 ? P.gold : P.red); px.line(g, 20, H - 16, 17, H - 14, P.chrome); }
    else { R(g, 12, H - 15, 6, 3, P.redD); R(g, 12, H - 15, 6, 1, P.red); if (t === 1) { px.line(g, 21, H - 10, 22, H - 18, '#9aa0a6'); R(g, 10, H - 2, 3, 1, '#9aa0a6'); } }
  }, glow(g, o, W, H) { const f = o.frame | 0; for (let i = 0; i < 6; i++) { const hgt = 1 + ((i * 5 + f * 3 + (i & 1)) % 3); R(g, 11 + i * 2, H - 7 - hgt, 1, hgt, i > 3 ? P.neonAmber : P.neonLime); } pix(g, 21, H - 4, P.neonRed); }, frames: 3, fps: 5 });

  /* =====================================================================
     KITCHEN / BATH
     ===================================================================== */
  function counterTop(g, x, y, w, h, t, seed, c2) {
    if (t >= 5) marble(g, x, y, w, h, seed, c2 || '#ece8ee');
    else if (t === 4) { R(g, x, y, w, h, c2 || '#3a3a44'); px.speckle(g, x, y, w, h, '#77736b', 0.14, seed); px.speckle(g, x, y, w, h, '#16121f', 0.08, seed + 1); }
    else if (t === 3) { R(g, x, y, w, h, c2 || '#c99a5e'); for (let i = x + 3; i < x + w; i += 4) R(g, i, y, 1, h, dk('#c99a5e', 0.15)); }
    else { R(g, x, y, w, h, c2 || (t === 1 ? '#b8ad98' : '#cfc9bd')); if (t === 1) { px.speckle(g, x, y, w, h, '#8f8672', 0.1, seed); } }
    R(g, x, y, w, 1, 'rgba(255,255,255,.25)');
  }
  const kcol = (o) => { const t = T(o); return o.c || ['', '#b7a47c', '#e6e2da', '#5c7a88', '#3a4a42', '#27323f'][t]; };
  function cabinet(g, x, yb, w, z, o, seed) {                       // counter-height cabinet run with doors
    const t = T(o), c = kcol(o), m = METAL[t], fy = yb - z;
    box(g, x, yb, w, 9, z, c); counterTop(g, x + 1, fy - 8, w - 2, 8, t, seed, o.c2); R(g, x + 1, fy, w - 2, 1, dk(c, 0.45));
    const n = Math.max(1, Math.round(w / 16)), dw = (w - 2) / n;
    for (let i = 0; i < n; i++) {
      const dx = Math.round(x + 1 + i * dw); if (i) R(g, dx, fy + 1, 1, z - 3, dk(c, 0.4));
      if (t >= 4) px.frame(g, dx + 2, fy + 3, Math.round(dw) - 4, z - 7, dk(c, 0.22));
      if (t === 1) { if (i % 2 === 0) R(g, dx + 1, fy + 2 + (i & 2 ? 1 : 0), Math.round(dw) - 2, 1, dk(c, 0.25)); pix(g, dx + Math.round(dw) - 4, fy + 5, '#5d564c'); }
      else if (t >= 3) R(g, dx + Math.round(dw) - 4, fy + 3, 1, 4, m); else R(g, dx + Math.round(dw) - 4, fy + 4, 2, 1, m);
    }
    if (t >= 2) R(g, x + 1, yb - 3, w - 2, 1, dk(c, 0.45));
    if (t >= 5) R(g, x + 1, fy + 1, w - 2, 1, P.goldD);
    return fy - 8;                                                    // y of the worktop's first row
  }
  D('kitchen_counter', { w: 2, d: 1, rise: 6, scalable: true, label: 'Kitchen counter', draw(g, o, W, H) {
    const t = T(o), ty = cabinet(g, 0, H, W, 13, o, 91);
    if (W >= 32) { R(g, 5, ty + 2, 7, 4, t >= 3 ? '#c99a5e' : '#e3d9c6'); R(g, 5, ty + 2, 7, 1, lt('#c99a5e')); pix(g, 8, ty + 4, P.red); pix(g, 9, ty + 3, P.green); R(g, W - 9, ty + 1, 3, 4, t >= 4 ? P.chrome : P.teal); R(g, W - 9, ty + 1, 3, 1, lt(P.teal, 0.4)); pix(g, W - 5, ty + 4, P.amber); }
    else { R(g, 5, ty + 2, 5, 3, '#f4efe6'); pix(g, 7, ty + 3, P.red); }
  } });
  D('sink', { w: 1, d: 1, rise: 10, label: 'Sink', draw(g, o, W, H) {
    const t = T(o), ty = cabinet(g, 0, H, W, 13, o, 92), m = t >= 5 ? P.gold : P.chrome;
    R(g, 3, ty + 2, 10, 5, dk(P.chrome, 0.45)); R(g, 4, ty + 3, 8, 3, t === 1 ? '#a3a39a' : P.silver); R(g, 4, ty + 3, 8, 1, dk(P.silver, 0.3)); pix(g, 8, ty + 5, '#465063');
    R(g, 7, ty - 3, 2, 5, m); R(g, 7, ty - 4, 4, 1, m); pix(g, 10, ty - 3, m); pix(g, 8, ty - 3, dk(m, 0.3));
    pix(g, 5, ty + 1, t >= 3 ? m : P.red); pix(g, 11, ty + 1, t >= 3 ? m : P.blue);
    if (t === 1) { pix(g, 10, ty - 2, P.waterL); pix(g, 10, ty, P.waterL); R(g, 5, ty + 4, 3, 1, '#f4efe6'); pix(g, 9, ty + 4, P.amber); }
  } });
  D('fridge', { w: 1, d: 1, rise: 18, label: 'Refrigerator', draw(g, o, W, H) {
    const t = T(o), c = o.c || ['', '#d9d0b4', '#eceae4', '#e6e9ee', '#2e3038', '#b8c4d0'][t], z = [0, 16, 22, 24, 25, 26][t], m = t >= 4 ? P.chrome : dk(c, 0.35), fy = H - z;
    box(g, 1, H, 14, 8, z, c);
    if (t === 5) {
      R(g, 8, fy + 1, 1, z - 3, dk(c, 0.45)); R(g, 6, fy + 4, 1, 12, P.silver); R(g, 10, fy + 4, 1, 12, P.silver); R(g, 2, fy + 18, 12, 1, dk(c, 0.45));
      R(g, 3, fy + 6, 3, 3, '#16121f'); for (let i = 0; i < 6; i++) { pix(g, 3 + i, fy + 16 - i * 2, lt(c, 0.5)); pix(g, 10 + (i >> 1), fy + 22 - i, lt(c, 0.4)); } R(g, 5, fy + 20, 6, 1, P.silver);
    } else {
      const sp = t === 1 ? fy + 5 : fy + 8; R(g, 2, sp, 12, 1, dk(c, 0.45)); R(g, 12, sp - 4 + (t === 1 ? 1 : 0), 1, 3, m); R(g, 12, sp + 2, 1, t === 1 ? 4 : 7, m);
      if (t === 1) { R(g, 3, sp + 3, 3, 2, P.red); R(g, 7, sp + 4, 2, 3, P.amber); pix(g, 4, sp + 7, P.blue); R(g, 3, fy + 2, 4, 2, dk(c, 0.2)); pix(g, 9, H - 4, dk(c, 0.3)); R(g, 2, H - 3, 12, 1, dk(c, 0.2)); R(g, 4, fy - 6, 6, 3, '#b88d58'); }
      if (t === 2) { R(g, 4, sp + 3, 3, 3, P.bone); pix(g, 5, sp + 4, P.red); pix(g, 8, sp + 8, P.yellow); }
      if (t === 3) for (let i = 0; i < 5; i++) pix(g, 3 + i, sp + 12 - i, lt(c, 0.4));
      if (t === 4) { R(g, 4, fy + 3, 4, 3, '#16121f'); for (let i = 0; i < 5; i++) pix(g, 3 + i, sp + 13 - i, lt(c, 0.35)); }
    }
  }, glow(g, o, W, H) { const t = T(o); if (t === 5) { R(g, 4, H - 26 + 7, 1, 1, P.neonCyan); } else if (t === 4) pix(g, 5, H - 25 + 4, P.neonCyan); } });
  D('stove', { w: 1, d: 1, rise: 8, label: 'Stove', draw(g, o, W, H) {
    const t = T(o);
    if (t === 1) {                                                    // hot plate on a crate
      box(g, 2, H, 12, 8, 9, '#b9884f'); for (let i = 4; i < 13; i += 3) R(g, i, H - 8, 1, 6, dk('#b9884f', 0.4));
      box(g, 3, H - 10, 10, 6, 2, '#d9d0b4'); px.ellipse(g, 6, H - 15, 2, 1.3, '#16121f'); px.ellipse(g, 11, H - 15, 1.6, 1, '#16121f'); pix(g, 5, H - 11, P.red); R(g, 4, H - 19, 5, 3, '#3a3a44'); R(g, 9, H - 18, 3, 1, '#16121f'); px.line(g, 12, H - 11, 14, H - 6, '#16121f'); return;
    }
    const c = o.c || ['', '', '#eceae4', '#e6e9ee', '#2e3038', '#b8c4d0'][t], fy = H - 13, m = t >= 4 ? P.chrome : dk(c, 0.35);
    box(g, 1, H, 14, 9, 13, c); R(g, 2, fy - 8, 12, 8, t >= 3 ? '#1c1a24' : '#3a3a44');
    for (const [bx, by] of [[5, fy - 6], [11, fy - 6], [5, fy - 3], [11, fy - 3]]) { px.ellipse(g, bx, by, 2, 1.2, t >= 3 ? '#2e3038' : '#16121f'); if (t >= 5) pix(g, bx, by, P.blue); }
    box(g, 1, fy - 8, 14, 1, 3, c); for (let i = 3; i < 13; i += 3) pix(g, i, fy - 10, t >= 5 ? P.gold : '#16121f');
    R(g, 3, fy + 3, 10, 6, '#16121f'); R(g, 4, fy + 4, 8, 4, '#2a2833'); for (let i = 0; i < 3; i++) pix(g, 5 + i, fy + 7 - i, '#3a445e'); R(g, 3, fy + 2, 10, 1, m);
    if (t === 2) { pix(g, 3, fy + 1, P.red); } if (t >= 5) R(g, 2, H - 3, 12, 1, P.goldD);
    R(g, 8, fy - 7, 4, 2, t >= 4 ? P.chrome : '#77736b'); pix(g, 12, fy - 6, '#16121f');
  }, glow(g, o, W, H) { if (T(o) >= 5) { pix(g, 5, H - 19, P.neonCyan); } if (T(o) === 1) pix(g, 5, H - 11, P.neonRed); } });
  D('microwave', { w: 1, d: 1, rise: 10, label: 'Microwave', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#b8c4d0' : t === 1 ? '#d9d0b4' : '#eceae4'), wc = t === 3 ? '#e6e2da' : WOOD[t], m = METAL[t];
    if (t === 1) { table(g, 2, H, 12, 8, 9, '#8f949c', { th: 2, lw: 1 }); R(g, 3, H - 4, 10, 1, '#8f949c'); }
    else { box(g, 2, H, 12, 8, 9, wc); R(g, 3, H - 8, 10, 6, dk(wc, 0.12)); R(g, 8, H - 8, 1, 6, dk(wc, 0.4)); pix(g, 6, H - 5, m); pix(g, 10, H - 5, m); if (t >= 5) R(g, 3, H - 9, 10, 1, P.gold); }
    box(g, 2, H - 10, 12, 5, 7, c); R(g, 3, H - 16, 7, 5, '#16121f'); R(g, 4, H - 15, 5, 3, '#2a2833'); pix(g, 4, H - 13, '#3a445e'); pix(g, 5, H - 14, '#3a445e');
    R(g, 11, H - 16, 2, 2, '#16121f'); pix(g, 11, H - 13, dk(c, 0.4)); pix(g, 12, H - 13, dk(c, 0.4)); if (t === 1) { pix(g, 6, H - 11, P.brown); R(g, 10, H - 22, 3, 2, P.red); }
  }, glow(g, o, W, H) { pix(g, 11, H - 16, P.neonLime); pix(g, 12, H - 16, P.neonLime); } });
  D('coffee_maker', { w: 1, d: 1, rise: 12, label: 'Coffee station', draw(g, o, W, H) {
    const t = T(o), wc = o.c || (t === 3 ? '#e6e2da' : WOOD[t]), m = METAL[t];
    box(g, 2, H, 12, 8, 10, wc); R(g, 3, H - 9, 10, 7, dk(wc, 0.1)); R(g, 3, H - 6, 10, 1, dk(wc, 0.4)); R(g, 7, H - 8, 2, 1, m); R(g, 7, H - 4, 2, 1, m); if (t <= 2) screws(g, [[3, H - 9], [12, H - 9]]); if (t >= 5) R(g, 3, H - 10, 10, 1, P.gold);
    const ty = H - 17;
    if (t >= 5) { const s = P.chrome; box(g, 3, ty + 6, 10, 4, 8, s); R(g, 4, ty - 1, 8, 2, '#16121f'); R(g, 5, ty + 2, 2, 2, '#2e3038'); R(g, 9, ty + 2, 2, 2, '#2e3038'); pix(g, 5, ty, P.gold); pix(g, 10, ty, P.gold); R(g, 4, ty - 6, 8, 1, P.gold); R(g, 5, ty + 4, 2, 1, '#f4efe6'); R(g, 9, ty + 4, 2, 1, '#f4efe6'); px.line(g, 13, ty, 14, ty + 3, s); for (let i = 0; i < 3; i++) pix(g, 4 + i, ty - 3 + i, '#f4efe6'); }
    else if (t === 1) { R(g, 5, ty + 1, 5, 5, P.red); R(g, 5, ty + 1, 5, 1, lt(P.red)); R(g, 4, ty, 7, 1, '#16121f'); pix(g, 10, ty + 3, '#16121f'); R(g, 11, ty + 4, 2, 2, '#f4efe6'); pix(g, 3, ty + 5, P.brown); }
    else { const b = t >= 4 ? '#2e3038' : '#3a3a44'; box(g, 4, ty + 6, 7, 3, 8, b); R(g, 5, ty + 1, 5, 4, 'rgba(156,196,220,.7)'); R(g, 5, ty + 3, 5, 2, '#4a3226'); R(g, 5, ty, 5, 1, '#16121f'); pix(g, 9, ty - 2, t >= 4 ? P.chrome : '#55535f'); R(g, 11, ty + 3, 2, 3, '#f4efe6'); pix(g, 13, ty + 4, '#f4efe6'); if (t >= 3) R(g, 11, ty + 1, 2, 2, P.bone); }
  }, glow(g, o, W, H) { if (T(o) > 1) pix(g, T(o) >= 5 ? 8 : 9, H - (T(o) >= 5 ? 16 : 19), P.neonAmber); } });
  D('washer', { w: 1, d: 1, rise: 8, label: 'Washing machine', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#b8c4d0' : t === 1 ? '#d9d0b4' : '#eceae4'), fy = H - 15;
    box(g, 1, H, 14, 8, 15, c); R(g, 2, fy + 1, 12, 3, dk(c, 0.12)); px.circle(g, 4.5, fy + 2.5, 1, t >= 4 ? '#16121f' : dk(c, 0.5)); R(g, 8, fy + 2, 5, 1, '#16121f');
    px.circle(g, 8, fy + 9, 4.4, dk(c, 0.5)); px.circle(g, 8, fy + 9, 3.4, t >= 4 ? P.chrome : '#8f949c'); px.circle(g, 8, fy + 9, 2.5, '#2a3a4e'); pix(g, 7, fy + 8, '#5d86a8'); pix(g, 6, fy + 9, '#5d86a8'); pix(g, 9, fy + 10, P.rose);
    if (t === 1) { R(g, 3, H - 3, 4, 1, P.brown); pix(g, 12, fy + 6, dk(c, 0.3)); R(g, 3, fy - 6, 6, 3, P.blue); R(g, 3, fy - 6, 6, 1, P.bone); } if (t >= 5) R(g, 2, fy, 12, 1, P.goldD);
  }, glow(g, o, W, H) { if (T(o) >= 3) { R(g, 8, H - 13, 3, 1, P.neonCyan); } } });
  D('toilet', { w: 1, d: 1, rise: 6, label: 'Toilet', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 1 ? '#ddd5bf' : '#f4f1ec'), e = dk(c, 0.5), m = t >= 5 ? P.gold : P.chrome;
    box(g, 3, H - 9, 10, 4, 9, c); pix(g, 11, H - 17, m); if (t >= 4) R(g, 4, H - 22, 8, 1, m);
    px.ellipse(g, 8, H - 5, 5.5, 4.5, e); R(g, 5, H - 5, 6, 4, e); R(g, 6, H - 5, 4, 3, dk(c, 0.15));
    px.ellipse(g, 8, H - 8, 5.5, 4, e); px.ellipse(g, 8, H - 8, 4.5, 3, c); px.ellipse(g, 8, H - 8, 3, 1.8, t === 1 ? '#8aa0a0' : '#9cc4dc'); R(g, 5, H - 10, 3, 1, lt(c, 0.5));
    if (t === 1) { pix(g, 5, H - 4, P.brown); px.line(g, 6, H - 20, 7, H - 22, e); R(g, 12, H - 3, 3, 3, '#f4efe6'); pix(g, 13, H - 2, P.bone); }
    if (t >= 5) { px.ellipse(g, 8, H - 8, 4.6, 3.1, P.gold); px.ellipse(g, 8, H - 8, 3.6, 2.3, c); px.ellipse(g, 8, H - 8, 3, 1.8, '#9cc4dc'); }
  } });
  D('shower', { w: 1, d: 1, rise: 22, label: 'Shower', draw(g, o, W, H) {
    const t = T(o), m = t >= 5 ? P.gold : P.chrome, tile = o.c || (t >= 4 ? '#3a4a52' : t === 1 ? '#c9c2a8' : '#dfe8ea');
    box(g, 0, H, 16, 14, 2, t >= 5 ? '#ece8ee' : '#e6e2da'); px.ellipse(g, 8, H - 9, 1.2, 0.8, '#55535f');
    R(g, 1, 1, 14, H - 17, dk(tile, 0.5)); R(g, 2, 2, 12, H - 19, tile); for (let j = 5; j < H - 18; j += 4) R(g, 2, j, 12, 1, dk(tile, 0.14)); for (let i = 5; i < 13; i += 4) R(g, i, 2, 1, H - 19, dk(tile, 0.14));
    R(g, 7, 3, 1, 5, m); R(g, 7, 3, 4, 1, m); R(g, 9, 4, 4, 2, m); R(g, 9, 6, 4, 1, dk(m, 0.4)); pix(g, 5, 14, m); pix(g, 5, 16, m);
    if (t === 1) {                                                    // mildewed curtain half drawn
      R(g, 0, 0, 16, 1, '#8f949c'); for (let i = 0; i < 10; i++) { const cc = i % 3 === 0 ? '#b9c7b0' : '#d2dcc6'; R(g, i, 1, 1, H - 4 - (i & 1), cc); } for (let i = 0; i < 10; i += 2) pix(g, i, 1, '#55535f');
      px.speckle(g, 0, H - 14, 10, 10, '#6f7f63', 0.25, 7); pix(g, 12, 12, '#6f7f63'); pix(g, 13, 13, '#6f7f63');
    } else {
      R(g, 0, 0, 16, H - 2, 'rgba(156,196,220,.22)'); px.frame(g, 0, 0, 16, H - 2, t >= 4 ? m : '#8f949c'); R(g, 8, 0, 1, H - 2, t >= 4 ? 'rgba(255,255,255,.35)' : '#8f949c');
      for (let i = 0; i < 9; i++) { pix(g, 2 + i, 20 - i, 'rgba(240,250,255,.7)'); pix(g, 3 + i, 26 - i, 'rgba(240,250,255,.4)'); } R(g, 9, 16, 1, 4, m);
    }
  } });
  D('bathtub', { w: 2, d: 1, rise: 6, label: 'Bathtub', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 1 ? '#ddd5bf' : '#f4f1ec'), e = dk(c, 0.5), m = t >= 5 ? P.gold : P.chrome, lg = t >= 4 ? 2 : 0, yb = H - lg;
    if (lg) for (const lx of [4, 26]) { R(g, lx, yb - 1, 2, 3, m); pix(g, lx - 1, H - 1, m); pix(g, lx + 2, H - 1, dk(m, 0.3)); }
    px.rrect(g, 1, yb - 19, 30, 19, e, 2); px.rrect(g, 2, yb - 18, 28, 17, c, 2); R(g, 3, yb - 8, 26, 6, dk(c, 0.08)); R(g, 3, yb - 3, 26, 1, dk(c, 0.2)); R(g, 3, yb - 18, 26, 1, lt(c, 0.6));
    px.rrect(g, 4, yb - 16, 24, 8, dk(c, 0.3), 2); px.rrect(g, 5, yb - 15, 22, 6, t === 1 ? '#a9bdb4' : '#9cc4dc', 1); R(g, 6, yb - 15, 20, 1, t === 1 ? '#c5d3c9' : '#c9e4f2');
    for (let i = 8; i < 25; i += 5) pix(g, i, yb - 12, '#e6f4fa');
    R(g, 25, yb - 21, 2, 4, m); R(g, 23, yb - 21, 4, 1, m); pix(g, 23, yb - 20, m); pix(g, 28, yb - 18, m);
    if (t === 1) { px.speckle(g, 3, yb - 7, 26, 4, '#b8a888', 0.12, 3); R(g, 5, yb - 18, 3, 1, P.amber); pix(g, 21, yb - 15, '#8a9a7a'); }
    if (t >= 4) { R(g, 3, yb - 19, 26, 1, t >= 5 ? P.gold : lt(c, 0.7)); R(g, 5, yb - 19, 5, 2, P.rose); pix(g, 9, yb - 20, '#f4efe6'); }
    if (t >= 5) { marble(g, 3, yb - 8, 26, 5, 4, '#ece8ee'); R(g, 3, yb - 3, 26, 1, P.goldD); }
  } });

  /* =====================================================================
     LIGHT / DECOR
     ===================================================================== */
  const WARM = '#ffd9a0';
  D('lamp_floor', { w: 1, d: 1, rise: 18, label: 'Floor lamp', draw(g, o, W, H) {
    const t = T(o), m = t >= 5 ? P.gold : t >= 3 ? '#2e3038' : t === 1 ? '#77736b' : P.brownD, sc = o.c || (t === 1 ? '#c9b98f' : t >= 5 ? '#f3e3b3' : '#e3d9c6');
    px.ellipse(g, 8, H - 2, 5, 2, SH); px.ellipse(g, 8, H - 2.5, 4, 1.5, dk(m, 0.4)); px.ellipse(g, 8, H - 3, 3.5, 1.2, m);
    if (t === 3 || t === 4) {                                         // arc lamp
      R(g, 11, H - 22, 1, 20, m); px.line(g, 11, H - 22, 9, H - 28, m); px.line(g, 9, H - 28, 5, H - 30, m); R(g, 10, H - 4, 3, 2, t === 4 ? '#ece8ee' : dk(m, 0.2));
      px.ellipse(g, 4.5, H - 27, 4, 2.6, dk(sc, 0.5)); px.ellipse(g, 4.5, H - 28, 3.4, 2, t === 4 ? P.chrome : sc); R(g, 2, H - 26, 5, 1, '#fff4d6'); return;
    }
    R(g, 7, H - 24, 2, 22, m); R(g, 8, H - 24, 1, 22, dk(m, 0.3)); if (t >= 5) { pix(g, 7, H - 12, lt(m, 0.5)); R(g, 6, H - 8, 4, 1, m); R(g, 6, H - 16, 4, 1, m); }
    if (t === 1) { px.line(g, 7, H - 14, 6, H - 24, m); R(g, 6, H - 13, 3, 2, '#9aa0a6'); }
    const sx = t === 1 ? 6 : 8;
    for (let j = 0; j < 9; j++) { const hw = 3 + Math.round(j * 0.28); R(g, sx - hw - 1, H - 33 + j, hw * 2 + 2, 1, dk(sc, 0.45)); R(g, sx - hw, H - 33 + j, hw * 2, 1, j === 0 ? lt(sc, 0.3) : sc); pix(g, sx + hw - 1, H - 33 + j, dk(sc, 0.18)); }
    R(g, sx - 6, H - 24, 12, 1, dk(sc, 0.45));
    if (t === 1) { R(g, sx + 1, H - 30, 2, 3, dk(sc, 0.3)); pix(g, sx - 3, H - 27, dk(sc, 0.3)); }
    if (t >= 5) { for (let i = sx - 5; i < sx + 5; i += 2) pix(g, i, H - 23, P.gold); R(g, sx - 3, H - 33, 6, 1, P.gold); }
    if (t === 2) R(g, sx - 5, H - 26, 10, 1, dk(sc, 0.14));
  }, glow(g, o, W, H) {
    const t = T(o); if (t === 3 || t === 4) { R(g, 2, H - 26, 5, 1, '#fff4d6'); R(g, 3, H - 25, 3, 1, 'rgba(255,217,160,.7)'); return; }
    const sx = t === 1 ? 6 : 8; for (let j = 1; j < 9; j++) { const hw = 3 + Math.round(j * 0.28); R(g, sx - hw + 1, H - 33 + j, hw * 2 - 2, 1, j > 5 ? '#fff4d6' : 'rgba(255,217,160,.75)'); }
  }, light: (o, W, H) => ({ x: T(o) === 3 || T(o) === 4 ? 5 : 8, y: 8, r: 44, c: WARM }) });

  D('lamp_table', { w: 1, d: 1, rise: 12, label: 'Table lamp', draw(g, o, W, H) {
    const t = T(o), wc = t === 3 ? '#e6e2da' : WOOD[t], sc = o.c || (t === 1 ? '#c9b98f' : '#e3d9c6'), bc = o.c2 || ['', '#8a8f96', P.teal, '#2e3038', '#b08a4a', P.gold][t];
    if (t === 1) { box(g, 3, H, 10, 7, 9, '#b88d58'); R(g, 7, H - 15, 2, 6, '#d9c9a0'); R(g, 7, H - 8, 2, 2, '#d9c9a0'); }
    else { table(g, 3, H, 10, 7, 9, wc, { leg: t >= 5 ? P.gold : undefined, lw: 1 }); if (t >= 5) marble(g, 4, H - 15, 8, 6, 6); }
    const by = H - 11;
    px.ellipse(g, 8, by - 0.5, 2.5, 1.2, dk(bc, 0.5)); R(g, 6, by - 5, 4, 5, dk(bc, 0.5)); R(g, 7, by - 5, 2, 4, bc); pix(g, 7, by - 4, lt(bc, 0.4)); R(g, 7, by - 7, 2, 2, dk(bc, 0.3));
    for (let j = 0; j < 6; j++) { const hw = 3 + (j >> 1); R(g, 8 - hw - 1, by - 13 + j, hw * 2 + 2, 1, dk(sc, 0.45)); R(g, 8 - hw, by - 13 + j, hw * 2, 1, j === 0 ? lt(sc, 0.3) : sc); pix(g, 8 + hw - 1, by - 13 + j, dk(sc, 0.18)); }
    R(g, 2, by - 7, 12, 1, dk(sc, 0.45)); if (t >= 5) R(g, 5, by - 13, 6, 1, P.gold); if (t === 1) pix(g, 10, by - 10, dk(sc, 0.35));
  }, glow(g, o, W, H) { const by = H - 11; for (let j = 1; j < 6; j++) { const hw = 3 + (j >> 1); R(g, 8 - hw + 1, by - 13 + j, hw * 2 - 2, 1, j > 3 ? '#fff4d6' : 'rgba(255,217,160,.75)'); } }, light: (o, W, H) => ({ x: 8, y: H - 20, r: 34, c: WARM }) });

  D('rug', { w: 2, d: 2, flat: true, scalable: true, label: 'Rug', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 8, c = o.c || [P.redD, '#8a3f2f', '#d9d0b6', '#2e3038', P.teal, P.blueD, P.amber, '#3c2f66'][v], c2 = o.c2 || [P.cream, P.gold, '#f4efe6', '#f4efe6', P.cream, P.bone, P.redD, P.gold][v], e = dk(c, 0.45);
    const x = 1, y = 1, w = W - 2, h = H - 2;
    if (v === 6) {                                                    // round
      px.ellipse(g, W / 2, H / 2, w / 2, h / 2, e); px.ellipse(g, W / 2, H / 2, w / 2 - 1, h / 2 - 1, c); px.ellipse(g, W / 2, H / 2, w / 2 - 3, h / 2 - 3, c2); px.ellipse(g, W / 2, H / 2, w / 2 - 4, h / 2 - 4, c);
      px.ellipse(g, W / 2, H / 2, w / 4, h / 4, dk(c, 0.14)); px.ellipse(g, W / 2, H / 2, w / 8, h / 8, c2);
    } else {
      R(g, x, y, w, h, e); R(g, x + 1, y + 1, w - 2, h - 2, c);
      if (v === 0) { px.frame(g, x + 2, y + 2, w - 4, h - 4, c2); if (t >= 4) px.frame(g, x + 4, y + 4, w - 8, h - 8, dk(c, 0.2)); }
      if (v === 1) {                                                  // persian
        px.frame(g, x + 1, y + 1, w - 2, h - 2, dk(c, 0.2)); px.frame(g, x + 2, y + 2, w - 4, h - 4, c2); px.frame(g, x + 4, y + 4, w - 8, h - 8, P.navy);
        for (let i = x + 3; i < x + w - 3; i += 2) { pix(g, i, y + 3, P.navy); pix(g, i, y + h - 4, P.navy); } for (let j = y + 3; j < y + h - 3; j += 2) { pix(g, x + 3, j, P.navy); pix(g, x + w - 4, j, P.navy); }
        const cx = W / 2, cy = H / 2; px.ellipse(g, cx, cy, Math.min(w / 4, 9), Math.min(h / 4, 6), P.navy); px.ellipse(g, cx, cy, Math.min(w / 4, 9) - 1.5, Math.min(h / 4, 6) - 1.5, c2); px.ellipse(g, cx, cy, Math.min(w / 6, 5), Math.min(h / 6, 3), c); pix(g, cx - 0.5, cy - 0.5, c2);
        for (let j = y + 6; j < y + h - 6; j += 3) for (let i = x + 6 + ((j / 3) & 1) * 2; i < x + w - 6; i += 4) if (Math.abs(i - cx) > w / 4 + 1 || Math.abs(j - cy) > h / 4 + 1) pix(g, i, j, c2);
        for (let i = x; i < x + w; i += 2) { pix(g, i, 0, c2); pix(g, i, H - 1, c2); }
      }
      if (v === 2) { px.speckle(g, x + 1, y + 1, w - 2, h - 2, lt(c, 0.25), 0.3, 5); px.speckle(g, x + 1, y + 1, w - 2, h - 2, dk(c, 0.2), 0.25, 6); for (let i = x; i < x + w; i += 2) { pix(g, i, y, lt(c, 0.25)); pix(g, i + 1, y + h - 1, lt(c, 0.1)); } }
      if (v === 3) for (let j = 0; j < h - 2; j++) for (let i = 0; i < w - 2; i++) if ((((i >> 2) + (j >> 2)) & 1)) pix(g, x + 1 + i, y + 1 + j, c2);
      if (v === 4) { R(g, x + 1, y + 1, Math.floor(w * 0.45), Math.floor(h * 0.6), c2); R(g, x + Math.floor(w * 0.55), y + Math.floor(h * 0.5), Math.floor(w * 0.35), Math.floor(h * 0.42), P.amber); R(g, x + Math.floor(w * 0.3), y + Math.floor(h * 0.7), Math.floor(w * 0.2), 2, P.ink); px.ellipse(g, x + w * 0.72, y + h * 0.26, Math.min(4, w / 8), Math.min(3, h / 8), P.red); }
      if (v === 5) for (let j = y + 3; j < y + h - 2; j += 4) { R(g, x + 1, j, w - 2, 2, c2); R(g, x + 1, j + 1, w - 2, 1, dk(c2, 0.14)); }
      if (v === 7) { px.frame(g, x + 2, y + 2, w - 4, h - 4, c2); for (let j = y + 5; j < y + h - 5; j++) for (let i = x + 5; i < x + w - 5; i++) { const a = (i - x) % 8, b = (j - y) % 8; if (Math.abs(a - 4) + Math.abs(b - 4) === 3) pix(g, i, j, c2); } if (t >= 4) px.frame(g, x + 1, y + 1, w - 2, h - 2, P.goldD); }
    }
    if (t === 1) { px.speckle(g, x + 2, y + 2, w - 4, h - 4, dk(c, 0.3), 0.07, 9); R(g, x + w - 7, y + h - 6, 4, 3, dk(c, 0.35)); R(g, x + 3, y + 4, 3, 2, 'rgba(90,70,40,.5)'); if (v !== 6) g.clearRect(x + w - 2, y, 2, 2); }
    if (t >= 5 && v !== 6 && v !== 2) px.frame(g, x + 1, y + 1, w - 2, h - 2, P.gold);
    if (v !== 6) { R(g, x + 1, y + 1, w - 2, 1, 'rgba(255,255,255,.12)'); }
  } });

  /* soft foliage clump */
  function clump(g, cx, cy, rx, ry, c) {
    px.ellipse(g, cx, cy, rx + 1, ry + 1, dk(c, 0.55)); px.ellipse(g, cx, cy, rx, ry, c); px.ellipse(g, cx - rx * 0.25, cy - ry * 0.3, rx * 0.55, ry * 0.5, lt(c, 0.22));
    pix(g, cx + rx * 0.4, cy + ry * 0.4, dk(c, 0.25)); pix(g, cx - rx * 0.5, cy + ry * 0.5, dk(c, 0.25));
  }
  function potFor(g, t, cx, yb, w, h, c2) {
    const c = c2 || ['', '#b8623a', '#c96a44', '#e6e2da', '#2e3038', '#ece8ee'][t];
    if (t === 1) { R(g, cx - (w >> 1), yb - h, w, h, '#5d6670'); R(g, cx - (w >> 1) + 1, yb - h, w - 2, h - 1, '#9aa5b0'); R(g, cx - (w >> 1) + 1, yb - h + 2, w - 2, 1, '#77808a'); R(g, cx - (w >> 1) + 1, yb - h + 3, w - 2, 2, P.red); return; }
    pot(g, cx, yb, w, h, c); if (t >= 5) { R(g, cx - (w >> 1) + 1, yb - h + 2, w - 2, 1, P.gold); R(g, cx - (w >> 1) + 1, yb - 2, w - 2, 1, P.goldD); } if (t === 4) R(g, cx - (w >> 1) + 1, yb - 2, w - 2, 1, P.gold);
  }
  D('plant_small', { w: 1, d: 1, rise: 8, label: 'Potted plant', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 6, lf = o.c || P.leaf, yb = H - 1; px.ellipse(g, 8, H - 1.5, 4.5, 1.5, SH);
    const py = yb - 7;
    if (v === 0) { for (const [dx, dy] of [[-3, 0], [3, 0], [-2, -2], [2, -2], [0, -3], [0, -1]]) { pix(g, 8 + dx, py + dy, dk(P.mint, 0.3)); pix(g, 8 + dx, py + dy - 1, P.mint); } px.ellipse(g, 8, py - 1, 2, 1.5, '#6fb8a0'); pix(g, 8, py - 2, lt(P.mint, 0.4)); }
    if (v === 1) { for (let a = 0; a < 7; a++) { const ang = Math.PI * (0.1 + a * 0.133), len = 6; for (let k = 1; k <= len; k++) { const fx = 8 + Math.cos(ang) * k * 1.0, fy = py - Math.sin(ang) * k * 1.1 + (k * k) * 0.07; pix(g, fx, fy, k < 3 ? dk(lf, 0.3) : a % 2 ? lf : lt(lf, 0.2)); } } }
    if (v === 2) { R(g, 7, py - 6, 1, 6, P.greenD); R(g, 9, py - 4, 1, 4, P.greenD); pix(g, 5, py - 3, P.greenD); pix(g, 6, py - 2, P.green); pix(g, 10, py - 2, P.green); const fc = o.c2 || [P.rose, P.yellow, P.red, P.violet][t % 4]; clump(g, 7, py - 8, 2, 2, fc); pix(g, 7, py - 8, P.yellow); clump(g, 10.5, py - 5.5, 1.5, 1.5, fc); pix(g, 4, py - 5, fc); pix(g, 4, py - 6, lt(fc, 0.3)); }
    if (v === 3) { R(g, 6, py - 8, 4, 9, dk(P.green, 0.55)); R(g, 7, py - 8, 2, 8, P.green); R(g, 7, py - 8, 1, 8, lt(P.green, 0.2)); R(g, 4, py - 5, 2, 3, P.green); R(g, 4, py - 3, 3, 1, P.green); R(g, 10, py - 6, 2, 3, P.green); R(g, 9, py - 4, 2, 1, P.green); pix(g, 7, py - 9, P.rose); for (let j = py - 7; j < py; j += 2) pix(g, 8, j, lt(P.green, 0.5)); }
    if (v === 4) { for (const [dx, hh] of [[-3, 7], [-1, 10], [1, 9], [3, 6], [0, 6]]) { R(g, 8 + dx, py - hh, 1, hh, dk(lf, 0.25)); R(g, 8 + dx, py - hh, 1, hh - 2, dx & 1 ? lf : lt(lf, 0.15)); pix(g, 8 + dx, py - hh, P.yellow); } }
    if (v === 5) { clump(g, 8, py - 2, 4, 2.5, lf); for (const [dx, hh] of [[-4, 6], [4, 8], [-2, 4], [3, 3]]) for (let k = 0; k < hh; k += 2) { pix(g, 8 + dx + (k & 2 ? 1 : 0), py + k - 1, k % 4 ? lf : dk(lf, 0.25)); } }
    potFor(g, t, 8, yb, 8, 7, o.c2 && v !== 2 ? o.c2 : null);
    if (v === 5 || v === 1) for (const [dx, hh] of [[-4, 5], [4, 6]]) for (let k = 0; k < hh; k += 2) pix(g, 8 + dx, py + 1 + k, lt(lf, 0.1));
  } });
  D('plant_tall', { w: 1, d: 1, rise: 22, label: 'Tall plant', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 4, lf = o.c || P.green, yb = H - 1, tr = '#6b4a34'; px.ellipse(g, 8, H - 1.5, 5, 1.6, SH);
    if (v === 3) {                                                    // bonsai on a stand
      const sc = t >= 4 ? WOOD[5] : WOOD[2]; table(g, 3, H, 10, 7, 12, sc, { lw: 1, leg: t >= 5 ? P.gold : undefined });
      const ty = H - 17; R(g, 4, ty, 8, 3, dk('#3a5a7a', 0.5)); R(g, 5, ty, 6, 2, t === 1 ? '#8a8f96' : '#3a5a7a'); R(g, 5, ty, 6, 1, lt('#3a5a7a', 0.3));
      px.line(g, 8, ty - 1, 7, ty - 5, tr); px.line(g, 7, ty - 5, 10, ty - 8, tr); px.line(g, 7, ty - 4, 4, ty - 6, tr); pix(g, 8, ty - 2, dk(tr, 0.3));
      clump(g, 11, ty - 10, 3.5, 2.2, P.greenD); clump(g, 4, ty - 8, 3, 2, P.greenD); clump(g, 8, ty - 13, 3, 1.8, lt(P.greenD, 0.1)); return;
    }
    const py = yb - 8;
    if (v === 0) {                                                    // fiddle-leaf fig
      R(g, 8, py - 16, 1, 16, tr); pix(g, 7, py - 6, tr); pix(g, 9, py - 10, tr);
      for (const [dx, dy, r] of [[-3, -8, 2.6], [3, -11, 2.8], [-3, -15, 3], [2, -18, 3], [-1, -21, 2.6], [4, -15, 2.2]]) { clump(g, 8 + dx, py + dy, r, r * 0.85, lf); pix(g, 8 + dx, py + dy, dk(lf, 0.2)); pix(g, 8 + dx, py + dy + 1, dk(lf, 0.2)); }
    }
    if (v === 1) {                                                    // palm
      R(g, 7, py - 16, 2, 16, tr); for (let j = py - 15; j < py; j += 3) R(g, 7, j, 2, 1, dk(tr, 0.3));
      for (let a = 0; a < 8; a++) { const ang = (a / 8) * Math.PI * 2 + 0.3; for (let k = 1; k <= 8; k++) { const fx = 8 + Math.cos(ang) * k * 0.95, fy = py - 18 + Math.sin(ang) * k * 0.45 + k * k * 0.09; pix(g, fx, fy, a % 2 ? lf : lt(lf, 0.2)); if (k > 2) pix(g, fx, fy + 1, dk(lf, 0.3)); } }
      pix(g, 8, py - 18, dk(lf, 0.4));
    }
    if (v === 2) {                                                    // monstera
      for (const [dx, hh] of [[-3, 9], [2, 13], [-1, 16], [4, 8]]) px.line(g, 8, py, 8 + dx, py - hh, P.greenD);
      for (const [dx, dy, r] of [[-4, -10, 3.2], [3, -14, 3.6], [-2, -18, 3.4], [5, -8, 2.6]]) { clump(g, 8 + dx, py + dy, r, r * 0.8, lf); pix(g, 8 + dx - 1, py + dy, dk(lf, 0.6)); pix(g, 8 + dx + 1, py + dy - 1, dk(lf, 0.6)); pix(g, 8 + dx + r - 1, py + dy, dk(lf, 0.6)); pix(g, 8 + dx, py + dy + 1, dk(lf, 0.25)); }
    }
    potFor(g, t, 8, yb, 10, 9, o.c2);
    if (t === 1) { pix(g, 3, yb - 1, P.brown); pix(g, 12, py - 7, '#a8884a'); pix(g, 4, py - 12, '#a8884a'); }
  } });

  D('bookshelf', { w: 2, d: 1, rise: 22, label: 'Bookshelf', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#e6e2da' : WOOD[t]), x = 1, w = W - 2, yb = H;
    if (t === 1) {                                                    // planks on cinder blocks
      for (let s = 0; s < 3; s++) { const y = yb - s * 10; for (const bx of [x + 1, x + w - 6]) { box(g, bx, y, 5, 5, 7, '#8d8a84'); R(g, bx + 1, y - 5, 1, 2, '#16121f'); R(g, bx + 3, y - 5, 1, 2, '#16121f'); } box(g, x, y - 7, w, 6, 2, WOOD[1]); if (s < 2) { books(g, x + 3 + s * 6, y - 15, 13 - s * 4, 6, 40 + s); } }
      R(g, x + 20, yb - 8, 5, 6, '#b88d58'); R(g, x + 9, yb - 4, 7, 2, P.redD); return;
    }
    const z = 28, fy = yb - z; box(g, x, yb, w, 7, z, c); woodFace(g, x + 1, fy - 6, w - 2, 5, lt(c, 0.18), t, 95);
    R(g, x + 2, fy + 2, w - 4, z - 5, dk(c, 0.55));
    const n = 4, sh = Math.floor((z - 5) / n);
    for (let s = 0; s < n; s++) {
      const sy = fy + 2 + s * sh; R(g, x + 2, sy + sh - 1, w - 4, 1, lt(c, 0.1));
      const full = t >= 3 || rnd(s, 1, 77) < 0.7; if (full) books(g, x + 3, sy + 1, w - 6 - (s === 1 ? 8 : 0), sh - 2, 50 + s * 3 + t);
      if (s === 1) { if (t >= 4) { R(g, x + w - 9, sy + 1, 3, sh - 2, P.gold); pix(g, x + w - 8, sy, P.gold); } else { R(g, x + w - 9, sy + 2, 5, sh - 3, P.teal); R(g, x + w - 9, sy + 2, 5, 1, lt(P.teal, 0.4)); } }
    }
    if (t === 2) screws(g, [[x + 1, fy + 1], [x + w - 2, fy + 1], [x + 1, yb - 3], [x + w - 2, yb - 3]]);
    if (t >= 4) { R(g, x, fy - 1, w, 2, dk(c, 0.2)); R(g, x, fy - 1, w, 1, t === 5 ? P.gold : lt(c, 0.3)); R(g, x + 1, yb - 3, w - 2, 2, c); }
    if (t === 5) { R(g, x + 1, yb - 3, w - 2, 1, P.goldD); R(g, x + (w >> 1), fy + 2, 1, z - 5, c); }
  } });

  D('shelf_wall', { w: 2, wall: true, rise: 16, label: 'Wall shelf', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#e6e2da' : WOOD[t]), y = H - 5;
    R(g, 2, y + 3, 28, 1, 'rgba(12,8,24,.25)'); R(g, 1, y, 30, 3, dk(c, 0.55)); R(g, 2, y, 28, 2, c); R(g, 2, y, 28, 1, lt(c, 0.3));
    for (const bx of [5, 26]) { R(g, bx, y + 3, 1, 2, t >= 5 ? P.gold : '#55535f'); pix(g, bx + (bx < 16 ? 1 : -1), y + 3, t >= 5 ? P.gold : '#55535f'); }
    const v = (o.v | 0);
    R(g, 3, y - 7, 5, 7, dk(P.bone, 0.5)); R(g, 4, y - 6, 3, 5, v & 1 ? P.sky : P.rose); pix(g, 5, y - 4, P.cream);                       // photo frame
    books(g, 10, y - 6, 7, 6, 60 + v); R(g, 17, y - 4, 2, 4, '#3a3a44');
    pot(g, 22, y, 4, 3, t >= 4 ? '#ece8ee' : P.orange); pix(g, 21, y - 4, P.leaf); pix(g, 22, y - 5, P.leaf); pix(g, 23, y - 4, P.green); pix(g, 22, y - 6, lt(P.leaf));
    R(g, 26, y - 5, 3, 5, t >= 4 ? P.gold : P.teal); pix(g, 27, y - 6, t >= 4 ? P.gold : P.teal); pix(g, 26, y - 4, lt(t >= 4 ? P.gold : P.teal, 0.5));
    if (t === 1) { screws(g, [[3, y + 1], [28, y + 1]]); R(g, 12, y - 9, 4, 3, '#b88d58'); }
  } });

  /* tiny canvases ---------------------------------------------------------------- */
  const ART = [
    (g, x, y, w, h) => { px.bands(g, x, y, w, h - 3, ['#3a2c5c', '#a8456a', '#e2803a', '#f6d960']); px.ellipse(g, x + w / 2, y + h - 4, 2.4, 2, '#fff4d6'); R(g, x, y + h - 3, w, 3, '#22305a'); for (let i = 1; i < w; i += 3) pix(g, x + i, y + h - 2, '#e2803a'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#f4efe6'); R(g, x, y, w >> 1, h * 0.6, P.red); R(g, x + (w >> 1) + 1, y + h * 0.4 + 1, w, h, P.blue); R(g, x, y + h * 0.6 + 1, w * 0.3, h, P.yellow); R(g, x + (w >> 1), y, 1, h, P.ink); R(g, x, y + Math.floor(h * 0.6), w, 1, P.ink); R(g, x + (w >> 1), y + Math.floor(h * 0.4), w, 1, P.ink); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#4a3a34'); const cx = x + w / 2; px.ellipse(g, cx, y + h, w * 0.42, h * 0.38, '#2b4a86'); px.ellipse(g, cx, y + h * 0.4, w * 0.2, h * 0.24, '#e9b98f'); R(g, cx - w * 0.22, y + h * 0.18, w * 0.44, 2, '#3d2a1e'); pix(g, cx - 1, y + h * 0.4, P.ink); pix(g, cx + 1, y + h * 0.4, P.ink); },
    (g, x, y, w, h) => { px.bands(g, x, y, w, h, ['#9cc4dc', '#c9e4f2', '#e6f4fa']); for (let i = 0; i < w; i++) { const a = Math.abs(i - w * 0.35), b = Math.abs(i - w * 0.75); const hh = Math.max(h * 0.75 - a * 1.1, h * 0.55 - b * 0.9, 2); R(g, x + i, y + h - hh, 1, hh, a < 1.5 && hh > h * 0.6 ? '#f4efe6' : i > w * 0.35 ? '#5c6f86' : '#73869c'); } R(g, x, y + h - 2, w, 2, P.greenD); },
    (g, x, y, w, h) => { R(g, x, y, w, h * 0.5, '#9cd2ec'); R(g, x, y + h * 0.5, w, h, P.water); for (let i = 0; i < w; i += 3) pix(g, x + i + 1, y + h - 2 - (i % 2), P.waterL); const bx = x + w * 0.55; R(g, bx - 2, y + h * 0.5 - 1, 5, 2, P.brownD); R(g, bx, y + h * 0.5 - 6, 1, 5, P.brownD); for (let k = 0; k < 4; k++) R(g, bx + 1, y + h * 0.5 - 6 + k, k + 1, 1, '#f4efe6'); pix(g, x + 2, y + 2, '#fff4d6'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#1b1a33'); for (let i = 0; i < w; i += 2) { const hh = 3 + Math.floor(rnd(i, 3, 5) * (h - 5)); R(g, x + i, y + h - hh, 2, hh, '#2a2440'); for (let j = y + h - hh + 1; j < y + h - 1; j += 2) if (rnd(i, j, 8) < 0.6) pix(g, x + i, j, P.amber); } pix(g, x + w - 3, y + 2, '#f4efe6'); pix(g, x + 2, y + 1, '#9c95b3'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#d9cdb0'); const cx = x + w / 2; R(g, cx - 2, y + h - 5, 4, 5, '#3f74c9'); R(g, cx - 2, y + h - 5, 1, 5, lt('#3f74c9')); for (const [dx, dy, c] of [[-3, -8, P.red], [0, -10, P.yellow], [3, -8, P.pink], [-1, -7, P.violet], [2, -6, P.orange]]) { pix(g, cx + dx, y + h + dy, c); pix(g, cx + dx + 1, y + h + dy, c); pix(g, cx + dx, y + h + dy + 1, P.greenD); } R(g, x, y + h - 1, w, 1, '#8a6a48'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#22305a'); px.ellipse(g, x + w * 0.35, y + h * 0.4, w * 0.28, h * 0.3, P.orange); px.ellipse(g, x + w * 0.65, y + h * 0.6, w * 0.24, h * 0.26, P.cyan); px.ellipse(g, x + w * 0.5, y + h * 0.5, w * 0.1, h * 0.12, '#f4efe6'); pix(g, x + w - 2, y + 1, P.pink); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#7a2b3a'); R(g, x + 1, y + 1, w - 2, h * 0.45, '#d1423f'); R(g, x + 1, y + h * 0.55, w - 2, h * 0.38, '#e2803a'); px.dither(g, x + 1, y + Math.floor(h * 0.45), w - 2, 2, '#d1423f', 0.5); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#b8d4a0'); R(g, x, y + h - 3, w, 3, '#3f7a40'); for (let i = 1; i < w; i += 3) { R(g, x + i, y + 3 + (i % 2), 1, h - 5, P.brownD); clump(g, x + i, y + 3 + (i % 2), 1.6, 2, i % 2 ? P.greenD : P.green); } },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#e8b830'); const cx = x + w / 2; px.ellipse(g, cx, y + h * 0.62, w * 0.3, h * 0.3, '#2e3038'); px.ellipse(g, cx, y + h * 0.35, w * 0.22, h * 0.2, '#2e3038'); pix(g, cx - 3, y + h * 0.2, '#2e3038'); pix(g, cx + 2, y + h * 0.2, '#2e3038'); pix(g, cx - 1.5, y + h * 0.35, P.lime); pix(g, cx + 1, y + h * 0.35, P.lime); px.line(g, cx + 3, y + h * 0.7, cx + 5, y + h * 0.4, '#2e3038'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#f4efe6'); const cs = [P.red, P.blue, P.ink, P.yellow, P.teal, P.magenta]; for (let k = 0; k < w * h * 0.35; k++) { const ix = x + Math.floor(rnd(k, 1, 31) * w), iy = y + Math.floor(rnd(k, 2, 31) * h); pix(g, ix, iy, cs[k % 6]); if (k % 3 === 0) pix(g, HC.clamp(ix + 1, x, x + w - 1), HC.clamp(iy + 1, y, y + h - 1), cs[k % 6]); } }
  ];
  function framed(g, t, x, y, w, h, art) {
    R(g, x + 1, y + h, w, 1, 'rgba(12,8,24,.22)'); R(g, x + w, y + 1, 1, h, 'rgba(12,8,24,.18)');
    if (t === 1) { R(g, x + 1, y + 1, w - 2, h - 2, '#f4efe6'); art(g, x + 2, y + 2, w - 4, h - 4); for (const [cx, cy] of [[x + 1, y + 1], [x + w - 3, y + 1]]) R(g, cx, cy, 2, 1, '#d9c9a0'); g.clearRect(x + w - 2, y + h - 2, 1, 1); return; }
    const fc = [0, 0, '#16121f', WOOD[2], WOOD[5], P.gold][t], f = t >= 4 ? 2 : 1, mat = t === 3 ? 1 : 0;
    R(g, x, y, w, h, dk(fc, 0.5)); R(g, x, y, w - 1, h - 1, fc); R(g, x, y, w - 1, 1, lt(fc, 0.3)); if (t >= 4) { R(g, x + 1, y + 1, w - 2, h - 2, dk(fc, 0.3)); if (t === 5) { pix(g, x, y, lt(fc, 0.6)); pix(g, x + w - 1, y, lt(fc, 0.6)); pix(g, x, y + h - 1, fc); pix(g, x + (w >> 1), y, lt(fc, 0.6)); pix(g, x + (w >> 1), y + h - 1, lt(fc, 0.4)); } }
    if (mat) R(g, x + f, y + f, w - f * 2, h - f * 2, '#f4efe6');
    art(g, x + f + mat, y + f + mat, w - (f + mat) * 2, h - (f + mat) * 2);
  }
  D('painting', { w: 1, wall: true, rise: 16, label: 'Painting', draw(g, o, W, H) { framed(g, T(o), 1, 1, 14, 13, ART[(o.v | 0) % ART.length]); } });
  const ARTL = [
    (g, x, y, w, h) => { px.bands(g, x, y, w, h, ['#2a2450', '#7a3f7a', '#d1603f', '#f0b443']); for (let i = 0; i < w; i += 2) { const hh = 2 + Math.floor(rnd(i, 1, 13) * (h * 0.6)) * (Math.abs(i - w / 2) < w * 0.3 ? 1 : 0.5); R(g, x + i, y + h - hh, 2, hh, '#1b1a33'); if (hh > 4) pix(g, x + i, y + h - hh + 2, P.amber); } },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#f4efe6'); const cs = ['#22305a', P.blue, P.cyan, P.mint]; for (let k = 0; k < 4; k++) for (let i = 0; i < w; i++) { const yy = y + h * (0.25 + k * 0.18) + Math.sin(i * 0.5 + k) * 2; R(g, x + i, yy, 1, y + h - yy, cs[k]); } },
    (g, x, y, w, h) => { R(g, x, y, w, h * 0.5, '#c9e4f2'); for (let i = 0; i < w; i++) { const hh = Math.max(h * 0.4 - Math.abs(i - w * 0.3) * 0.7, h * 0.3 - Math.abs(i - w * 0.72) * 0.6, 0); R(g, x + i, y + h * 0.5 - hh, 1, hh, hh > h * 0.3 ? '#f4efe6' : '#73869c'); } R(g, x, y + h * 0.5, w, h, P.water); for (let i = 0; i < w; i++) { const hh = Math.max(h * 0.4 - Math.abs(i - w * 0.3) * 0.7, h * 0.3 - Math.abs(i - w * 0.72) * 0.6, 0); if (hh > 1) R(g, x + i, y + h * 0.5, 1, hh * 0.6, P.waterD); } R(g, x, y + h - 2, w * 0.3, 2, P.greenD); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#f4efe6'); const tw = Math.floor((w - 4) / 3); [P.teal, P.amber, P.magenta].forEach((c, i) => { R(g, x + 1 + i * (tw + 1), y + 1, tw, h - 2, c); px.ellipse(g, x + 1 + i * (tw + 1) + tw / 2, y + h / 2, tw * 0.3, h * 0.25, lt(c, 0.5)); }); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#3a2630'); for (const [fx, sc, cc] of [[0.3, '#e9b98f', '#8f2b3a'], [0.68, '#a9714a', '#22305a']]) { const cx = x + w * fx; px.ellipse(g, cx, y + h, w * 0.16, h * 0.4, cc); px.ellipse(g, cx, y + h * 0.4, w * 0.08, h * 0.22, sc); R(g, cx - w * 0.08, y + h * 0.2, w * 0.17, 2, '#1c1714'); } },
    (g, x, y, w, h) => { px.bands(g, x, y, w, h * 0.55, ['#2a3040', '#465063', '#6d7a8c']); R(g, x, y + h * 0.55, w, h, '#1f5580'); for (let i = 0; i < w; i += 2) { const yy = y + h * 0.55 + ((i * 7) % 5); R(g, x + i, yy, 2, 1, '#f4efe6'); } const bx = x + w * 0.5; R(g, bx - 4, y + h * 0.55 - 2, 9, 3, P.brownD); R(g, bx, y + 2, 1, h * 0.5, P.brownD); for (let k = 0; k < 5; k++) { R(g, bx + 1, y + 3 + k, k + 1, 1, '#e3d9c6'); R(g, bx - 1 - k * 0.6, y + 4 + k, k * 0.6 + 1, 1, '#cfc4ad'); } px.line(g, x + w - 5, y + 1, x + w - 7, y + 5, P.yellow); },
    (g, x, y, w, h) => { px.bands(g, x, y, w, h * 0.5, ['#f6d960', '#f0b443', '#e2803a']); R(g, x, y + h * 0.5, w, h, P.sand); for (let i = 0; i < w; i++) { const yy = y + h * 0.5 + Math.sin(i * 0.4) * 1.5 + 2; R(g, x + i, yy, 1, 1, dk(P.sand, 0.2)); } px.ellipse(g, x + w * 0.75, y + 3, 2.4, 2.4, '#fff4d6'); const cx = x + w * 0.25; R(g, cx, y + h * 0.3, 2, h * 0.5, P.greenD); R(g, cx - 3, y + h * 0.45, 3, 1, P.greenD); R(g, cx - 3, y + h * 0.35, 1, 3, P.greenD); R(g, cx + 2, y + h * 0.55, 3, 1, P.greenD); R(g, cx + 4, y + h * 0.4, 1, 4, P.greenD); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#16121f'); const cs = [P.neonPink, P.neonCyan, P.neonAmber, P.neonViolet]; for (let k = 0; k < 5; k++) { const s = 2 + k * 2; px.frame(g, x + w / 2 - s * 1.6, y + h / 2 - s * 0.8, s * 3.2, s * 1.6, cs[k % 4]); } }
  ];
  D('painting_large', { w: 2, wall: true, rise: 20, label: 'Large painting', draw(g, o, W, H) { framed(g, T(o), 1, 1, 30, 17, ARTL[(o.v | 0) % ARTL.length]); } });
  const POSTER = [
    (g, x, y, w, h) => { R(g, x, y, w, h, '#16121f'); px.line(g, x + 1, y + 3, x + w - 2, y + 1, P.neonPink); px.line(g, x + 1, y + 4, x + w - 2, y + 2, P.magenta); pix(g, x + w - 3, y + 1, '#f4efe6'); px.textC(g, 'KR', x + w / 2, y + 6, P.yellow); px.textC(g, 'SH', x + w / 2, y + 12, P.neonPink); },
    (g, x, y, w, h) => { px.bands(g, x, y, w, h, ['#1b1a33', '#3a2c5c', '#8f2b3a']); px.ellipse(g, x + w / 2, y + h * 0.3, 2, 2, '#f6d960'); R(g, x + w / 2 - 1, y + h * 0.42, 3, 5, '#16121f'); R(g, x + 1, y + h - 5, w - 2, 1, '#f4efe6'); R(g, x + 2, y + h - 3, w - 4, 1, '#9c95b3'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#22305a'); R(g, x, y + h * 0.55, w, h, '#3b3a45'); R(g, x + 1, y + h * 0.5, w - 2, 3, P.red); R(g, x + 3, y + h * 0.5 - 2, w - 6, 2, P.red); R(g, x + 4, y + h * 0.5 - 2, w - 8, 1, P.glassL); pix(g, x + 2, y + h * 0.5 + 3, '#16121f'); pix(g, x + w - 3, y + h * 0.5 + 3, '#16121f'); pix(g, x + 1, y + h * 0.5 + 1, P.yellow); px.text(g, 'V12', x + 1, y + 1, P.yellow); },
    (g, x, y, w, h) => { px.bands(g, x, y, w, h, ['#3a2c5c', '#a8456a', '#e2803a']); for (let i = 0; i < w; i += 2) { const hh = 3 + Math.floor(rnd(i, 2, 21) * (h * 0.55)); R(g, x + i, y + h - hh, 2, hh, '#16121f'); if (hh > 5) pix(g, x + i, y + h - hh + 2, P.amber); } },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#16121f'); const a = ['..#..#..', '...##...', '..####..', '.##..##.', '########', '#.####.#', '#.#..#.#', '...##...']; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (a[j][i] === '#') pix(g, x + 1 + i, y + 2 + j, P.neonLime); R(g, x + 1, y + h - 3, w - 2, 1, P.neonPink); },
    (g, x, y, w, h) => { px.bands(g, x, y, w, h, ['#f6d960', '#f0a060', '#e56aa8', '#7a4fb8']); px.ellipse(g, x + w / 2, y + h * 0.55, 3, 3, '#fff4d6'); R(g, x, y + h * 0.7, w, h, '#22305a'); R(g, x + 2, y + 3, 1, h * 0.6, '#16121f'); for (const [dx, dy] of [[-1, 0], [1, 0], [2, 1], [-2, 1], [3, 2]]) pix(g, x + 2 + dx, y + 3 + dy, '#16121f'); },
    (g, x, y, w, h) => { R(g, x, y, w, h, '#f4efe6'); R(g, x, y, w, 3, P.red); px.text(g, 'GET', x + 1, y + 4, '#16121f'); px.text(g, 'UP', x + 1, y + 10, P.red); },
    (g, x, y, w, h) => { R(g, x, y, w, h, P.greenD); px.ellipse(g, x + w / 2, y + h * 0.45, 3.5, 3.5, '#f4efe6'); pix(g, x + w / 2, y + h * 0.45, '#16121f'); pix(g, x + w / 2 - 2, y + h * 0.45 - 2, '#16121f'); pix(g, x + w / 2 + 2, y + h * 0.45 + 1, '#16121f'); R(g, x + 1, y + h - 4, w - 2, 2, P.yellow); }
  ];
  D('poster', { w: 1, wall: true, rise: 20, label: 'Poster', draw(g, o, W, H) {
    const t = T(o), fn = POSTER[(o.v | 0) % POSTER.length];
    R(g, 3, H - 1, 12, 1, 'rgba(12,8,24,.2)');
    if (t >= 3) { const fc = t >= 5 ? P.gold : t === 4 ? '#16121f' : '#e6e2da'; R(g, 1, 0, 14, 19, fc); R(g, 14, 1, 1, 18, dk(fc, 0.35)); R(g, 2, 18, 13, 1, dk(fc, 0.35)); R(g, 1, 0, 14, 1, lt(fc, 0.3)); fn(g, 2, 1, 12, 17); return; }
    fn(g, 2, 1, 12, 17);
    if (t === 1) { g.clearRect(12, 16, 2, 2); pix(g, 12, 15, '#cfc4ad'); R(g, 2, 1, 2, 1, '#d9c9a0'); R(g, 12, 1, 2, 1, '#d9c9a0'); px.line(g, 5, 8, 9, 9, 'rgba(255,255,255,.2)'); }
    else { pix(g, 3, 2, P.red); pix(g, 12, 2, P.red); pix(g, 3, 16, P.blue); pix(g, 12, 16, P.blue); }
  } });

  D('mirror', { w: 1, wall: true, rise: 22, label: 'Mirror', draw(g, o, W, H) {
    const t = T(o), fc = o.c || [0, '#8a8f96', '#16121f', WOOD[2], WOOD[5], P.gold][t], round = (o.v | 0) % 2 === 1;
    const glass = () => { for (let i = 0; i < 7; i++) { pix(g, 4 + i, 13 - i, '#e6f4fa'); pix(g, 5 + i, 16 - i, '#c9e4f2'); } };
    if (round) { px.ellipse(g, 8, 10.5, 7, 9, dk(fc, 0.5)); px.ellipse(g, 8, 10, 7, 9, fc); px.ellipse(g, 8, 10, 5.6, 7.6, '#9cc4dc'); px.ellipse(g, 7, 8, 3, 4, '#b4d6e8'); glass(); if (t >= 5) for (let a = 0; a < 12; a++) pix(g, 8 + Math.cos(a * 0.524) * 7.4, 10 + Math.sin(a * 0.524) * 9.4, lt(P.gold, 0.6)); }
    else { R(g, 2, 21, 13, 1, 'rgba(12,8,24,.2)'); R(g, 1, 0, 14, 21, dk(fc, 0.5)); R(g, 1, 0, 13, 20, fc); R(g, 1, 0, 13, 1, lt(fc, 0.35)); const f = t >= 4 ? 2 : 1; R(g, 1 + f, f, 13 - f * 2, 20 - f * 2, '#9cc4dc'); R(g, 1 + f, f, 6, 9, '#b4d6e8'); glass(); if (t >= 5) { for (const [cx, cy] of [[1, 0], [13, 0], [1, 19], [13, 19], [7, 0], [7, 19]]) pix(g, cx, cy, lt(P.gold, 0.7)); } }
    if (t === 1) { px.line(g, 9, 4, 6, 10, '#5d86a8'); px.line(g, 6, 10, 8, 13, '#5d86a8'); pix(g, 11, 16, '#7a8a8a'); }
  } });
  D('clock', { w: 1, wall: true, rise: 14, label: 'Wall clock', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 3, fc = o.c || [0, P.red, '#16121f', WOOD[3], WOOD[5], P.gold][t], face = t === 4 ? '#f3e3b3' : '#f4efe6', hd = '#16121f';
    if (v === 2 && t >= 2) {                                          // pendulum / cuckoo
      R(g, 4, 1, 8, 9, dk(fc, 0.5)); R(g, 5, 2, 6, 7, fc); for (let i = 0; i < 4; i++) R(g, 7 - i, i, 2 + i * 2, 1, dk(fc, 0.2)); px.circle(g, 8, 6, 2.2, face); pix(g, 8, 6, hd); pix(g, 8, 5, hd); pix(g, 9, 6, hd); R(g, 8, 10, 1, 3, P.goldD); pix(g, 8, 13, P.gold); pix(g, 5, 10, P.goldD); pix(g, 11, 11, P.goldD); return;
    }
    if (t >= 5) for (let a = 0; a < 12; a++) px.line(g, 8, 7, 8 + Math.round(Math.cos(a * 0.524) * 7), 7 + Math.round(Math.sin(a * 0.524) * 6.5), a % 2 ? P.goldD : P.gold);
    if (v === 1) { R(g, 2, 1, 12, 12, dk(fc, 0.5)); R(g, 2, 1, 11, 11, fc); R(g, 3, 2, 9, 9, face); }
    else { px.circle(g, 8, 7.4, 6, dk(fc, 0.5)); px.circle(g, 8, 7, 6, fc); px.circle(g, 8, 7, 4.6, face); }
    for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) pix(g, 8 + dx, 7 + dy, t >= 4 ? P.goldD : '#77736b');
    px.line(g, 8, 7, 8, 4, hd); px.line(g, 8, 7, 10, 8, hd); pix(g, 8, 7, P.red); if (t === 1) pix(g, 6, 9, P.red);
  } });

  const NEON = [
    { c: P.neonPink, pts: (W, H) => { const a = []; const s = ['..##...##..', '.#..#.#..#.', '#....#....#', '#.........#', '.#.......#.', '..#.....#..', '...#...#...', '....#.#....', '.....#.....']; s.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') a.push([10 + i, 3 + j, 0]); }); return a; } },
    { c: P.neonCyan, text: true },
    { c: P.neonViolet, pts: () => { const a = []; for (let i = 0; i < 11; i++) a.push([10 + i, 3, 0]); for (let k = 1; k < 6; k++) { a.push([10 + k, 3 + k, 0]); a.push([20 - k, 3 + k, 0]); } for (let j = 9; j < 13; j++) a.push([15, j, 0]); for (let i = 12; i < 19; i++) a.push([i, 13, 0]); a.push([17, 2, 1]); a.push([18, 1, 1]); a.push([19, 0, 1]); a.push([20, 1, 1]); a.push([13, 5, 1]); a.push([14, 5, 1]); a.push([15, 5, 1]); a.push([16, 5, 1]); a.push([17, 5, 1]); return a; }, c2: P.neonAmber },
    { c: P.neonAmber, pts: () => { const a = []; const s = ['.....###', '....###.', '...###..', '..######', '....###.', '...###..', '..###...', '.###....', '.##.....', '.#......']; s.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#' && (i === 0 || r[i - 1] !== '#' || i === r.length - 1 || r[i + 1] !== '#' || j === 0 || j === 3)) a.push([12 + i, 3 + j, 0]); }); return a; } }
  ];
  function neonPaint(g, o, W, H, lit) {
    const v = (o.v | 0) % 4, n = NEON[v], f = o.frame | 0, c = o.c || n.c, c2 = o.c2 || n.c2 || P.neonLime;
    const col = (k) => { const base = k ? c2 : c; if (!lit) return px.mix(base, '#6c6585', 0.7); return f === 1 && k ? px.mix(base, '#16121f', 0.55) : base; };
    if (n.text) { px.text(g, 'GAME', 9, 2, col(0)); px.text(g, 'ON', 13, 9, col(1), {}); if (lit) { px.text(g, 'GAME', 9, 2, 'rgba(255,255,255,.35)'); } px.frame(g, 6, 0, 21, 16, lit ? (f === 1 ? px.mix(c2, '#16121f', 0.3) : c2) : px.mix(c2, '#6c6585', 0.75)); return; }
    for (const p of n.pts(W, H)) pix(g, p[0], p[1], col(p[2]));
    if (lit && f === 0) for (const p of n.pts(W, H)) if ((p[0] + p[1]) % 3 === 0) pix(g, p[0], p[1], lt(col(p[2]), 0.5));
  }
  D('neon_sign', { w: 2, wall: true, rise: 16, frames: 2, fps: 3, label: 'Neon sign', draw(g, o, W, H) { R(g, 8, 15, 16, 1, 'rgba(12,8,24,.2)'); pix(g, 9, 1, '#3a3452'); pix(g, 22, 1, '#3a3452'); neonPaint(g, o, W, H, false); },
    glow(g, o, W, H) { neonPaint(g, o, W, H, true); }, light: (o) => ({ x: 16, y: 8, r: 30, c: o.c || NEON[(o.v | 0) % 4].c }) });

  function flames(g, x, yb, w, f, big) {
    for (let i = 0; i < w; i++) {
      const hh = Math.max(1, Math.round((big ? 7 : 4) * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.3 + f * 2.1))) * (1 - Math.abs(i - w / 2) / (w * 0.75))));
      for (let j = 0; j < hh; j++) pix(g, x + i, yb - 1 - j, j < hh * 0.35 ? '#fff4d6' : j < hh * 0.7 ? P.neonAmber : '#ff6a2a');
    }
  }
  D('fireplace', { w: 2, d: 1, rise: 22, frames: 3, fps: 6, label: 'Fireplace', draw(g, o, W, H) {
    const t = T(o), c = o.c || ['', '#3a3a44', P.brick, '#8d8a84', '#e6e2da', '#ece8ee'][t], mc = t >= 4 ? (t === 5 ? '#ece8ee' : WOOD[5]) : t === 1 ? '#2e3038' : WOOD[3], yb = H, z = 22, fy = yb - z;
    if (t === 1) {                                                    // plug-in electric fire
      box(g, 4, yb, 24, 6, 15, c); R(g, 6, yb - 12, 20, 9, '#16121f'); R(g, 7, yb - 5, 18, 2, '#4a3226'); R(g, 9, yb - 6, 5, 1, '#6b4a34'); R(g, 16, yb - 6, 6, 1, '#6b4a34'); R(g, 6, yb - 14, 20, 1, '#55535f'); pix(g, 24, yb - 14, P.red); px.line(g, 28, yb - 3, 31, yb - 1, '#16121f'); return;
    }
    box(g, 2, yb, 28, 6, z, c);
    if (t === 2) for (let j = fy + 1; j < yb - 1; j += 3) { R(g, 3, j + 2, 26, 1, dk(c, 0.35)); for (let i = 5 + ((j / 3) & 1) * 3; i < 29; i += 6) R(g, i, j, 1, 2, dk(c, 0.35)); }
    if (t === 3) for (let j = fy + 1; j < yb - 2; j += 5) for (let i = 3 + ((j / 5) & 1) * 4; i < 28; i += 8) { px.frame(g, i, j, 8, 5, dk(c, 0.25)); pix(g, i + 2, j + 1, lt(c, 0.25)); }
    if (t === 4) { px.frame(g, 4, fy + 2, 24, z - 3, dk(c, 0.2)); R(g, 5, fy + 3, 22, 1, lt(c, 0.5)); }
    if (t === 5) { marble(g, 3, fy + 1, 26, z - 3, 12); R(g, 3, fy + 1, 26, 1, P.gold); for (const cx of [4, 26]) { R(g, cx, fy + 3, 2, z - 5, '#d8d2dc'); R(g, cx, fy + 3, 1, z - 5, '#f8f6fa'); } }
    R(g, 8, yb - 15, 16, 14, dk(c, 0.6)); R(g, 9, yb - 14, 14, 13, '#16121f'); pix(g, 9, yb - 14, dk(c, 0.6)); pix(g, 22, yb - 14, dk(c, 0.6));
    if (t >= 5) px.frame(g, 8, yb - 15, 16, 15, P.goldD);
    R(g, 10, yb - 3, 12, 2, '#3a2a22'); R(g, 11, yb - 4, 5, 1, '#6b4a34'); R(g, 16, yb - 5, 5, 2, '#5a3a2a'); pix(g, 13, yb - 3, P.orange); pix(g, 18, yb - 3, P.red); R(g, 10, yb - 1, 12, 1, '#55535f');
    box(g, 0, fy + 2, 32, 7, 3, mc); if (t === 5) { marble(g, 1, fy - 7, 30, 6, 14); R(g, 1, fy, 30, 1, P.gold); }
    const ty = fy - 7;
    if (t >= 4) { R(g, 14, ty - 2, 4, 6, P.gold); px.circle(g, 16, ty, 1.2, '#f4efe6'); for (const cx of [6, 25]) { R(g, cx, ty + 1, 1, 4, '#f4efe6'); pix(g, cx, ty, P.amber); R(g, cx - 1, ty + 5, 3, 1, P.gold); } }
    else { R(g, 5, ty + 1, 4, 4, dk(P.bone, 0.4)); R(g, 6, ty + 2, 2, 2, P.sky); pot(g, 24, ty + 6, 4, 3, P.orange); pix(g, 24, ty + 1, P.leaf); pix(g, 23, ty + 2, P.green); pix(g, 25, ty + 2, P.leaf); R(g, 13, ty + 3, 6, 2, P.redD); }
  }, glow(g, o, W, H) {
    const t = T(o), f = o.frame | 0;
    if (t === 1) { for (let j = 0; j < 3; j++) R(g, 8, H - 11 + j * 2, 16, 1, j === f % 3 ? '#ffb060' : '#ff6a2a'); flames(g, 9, H - 5, 14, f, false); return; }
    flames(g, 10, H - 3, 12, f, true); R(g, 10, H - 3, 12, 1, '#ff6a2a'); pix(g, 12 + f * 3, H - 12 - f, P.neonAmber); pix(g, 19 - f * 2, H - 10 - (f & 1) * 2, '#ff8a3a');
    if (t >= 4) { pix(g, 6, H - 22 - 7, P.neonAmber); pix(g, 25, H - 22 - 7, P.neonAmber); }
  }, light: (o, W, H) => ({ x: 16, y: H - 8, r: 46, c: '#ff9a40' }) });

  D('aquarium', { w: 2, d: 1, rise: 14, frames: 3, fps: 3, label: 'Aquarium', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#2e3038' : WOOD[t]), yb = H, f = o.frame | 0, wt = t === 1 ? '#5f8a78' : '#3f8fc0';
    box(g, 1, yb, 30, 8, 9, c); R(g, 2, yb - 8, 28, 6, dk(c, 0.1)); R(g, 16, yb - 8, 1, 6, dk(c, 0.4)); pix(g, 13, yb - 5, METAL[t]); pix(g, 19, yb - 5, METAL[t]); if (t >= 5) R(g, 2, yb - 9, 28, 1, P.gold); if (t <= 2) screws(g, [[2, yb - 8], [29, yb - 8]]);
    const gy = yb - 10, gh = 14;
    R(g, 2, gy - gh - 6, 28, 6, dk(wt, 0.35)); R(g, 3, gy - gh - 5, 26, 5, lt(wt, 0.25));       // water surface seen from above
    R(g, 2, gy - gh, 28, gh + 1, '#16121f'); R(g, 3, gy - gh + 1, 26, gh - 1, wt); R(g, 3, gy - gh + 1, 26, 1, lt(wt, 0.4));
    R(g, 3, gy - 3, 26, 2, t === 1 ? '#8a7a5a' : '#d9c9a0'); for (let i = 4; i < 28; i += 3) pix(g, i, gy - 3, t === 1 ? '#6a5a40' : '#f3e3b3');
    for (const [px0, hh] of [[6, 6], [9, 4], [24, 7], [21, 3]]) for (let k = 0; k < hh; k++) pix(g, px0 + (k & 1), gy - 4 - k, t === 1 ? '#4a6a4a' : k & 1 ? P.leaf : P.green);
    if (t >= 4) { R(g, 13, gy - 6, 5, 3, '#8d8a84'); pix(g, 15, gy - 5, '#16121f'); pix(g, 12, gy - 4, P.pink); pix(g, 18, gy - 5, P.orange); pix(g, 19, gy - 4, P.violet); pix(g, 11, gy - 5, P.red); }
    const fish = t === 1 ? [[14, 6, P.orange]] : t >= 4 ? [[8, 4, P.orange], [18, 7, P.yellow], [22, 3, P.cyan], [12, 9, P.red], [25, 8, '#f4efe6'], [5, 8, P.violet]] : [[8, 4, P.orange], [18, 7, P.yellow], [22, 3, P.cyan]];
    fish.forEach(([fx, fyy, fc], i) => { const dir = i % 2 ? -1 : 1, x = 3 + ((fx - 3 + dir * f * 2 + 26) % 24), y = gy - gh + 1 + fyy + ((f + i) % 2); pix(g, x, y, fc); pix(g, x + dir, y, fc); pix(g, x - dir, y, dk(fc, 0.3)); });
    for (let k = 0; k < 3; k++) pix(g, 27, gy - 5 - ((k * 4 + f * 2) % 10), '#e6f4fa');
    R(g, 2, gy - gh - 6, 28, 1, '#16121f'); R(g, 2, gy - gh - 6, 1, 6, '#16121f'); R(g, 29, gy - gh - 6, 1, 6, '#16121f');
    for (let i = 0; i < 5; i++) pix(g, 5 + i, gy - gh + 6 - i, 'rgba(240,250,255,.5)');
    if (t === 1) { px.speckle(g, 3, gy - gh + 1, 26, gh - 4, '#3a5a4a', 0.12, 3); R(g, 3, gy - gh + 1, 26, 2, '#4a6a50'); }
  }, glow(g, o, W, H) {
    const t = T(o), gy = H - 10, gh = 14; if (t === 1) { R(g, 3, gy - gh + 1, 26, gh - 4, 'rgba(120,190,150,.25)'); return; }
    R(g, 3, gy - gh + 1, 26, gh - 4, 'rgba(90,200,255,.45)'); R(g, 3, gy - gh + 1, 26, 2, 'rgba(200,240,255,.7)'); R(g, 3, gy - gh - 5, 26, 5, 'rgba(120,210,255,.35)');
  }, light: (o, W, H) => ({ x: 16, y: H - 18, r: 30, c: '#5fc8ff' }) });

  function plinth(g, t, x, yb, w, z, c) {
    c = c || ['', '#b8ad98', '#e6e2da', '#f4efe6', '#2e3038', '#ece8ee'][t]; box(g, x, yb, w, 7, z, c);
    if (t >= 5) { marble(g, x + 1, yb - z + 1, w - 2, z - 3, 17); R(g, x + 1, yb - z, w - 2, 1, P.gold); R(g, x + 1, yb - 2, w - 2, 1, P.goldD); }
    if (t === 4) R(g, x + 1, yb - z, w - 2, 1, P.gold);
    if (t === 1) { pix(g, x + 2, yb - 3, dk(c, 0.35)); pix(g, x + 3, yb - 4, dk(c, 0.35)); R(g, x + w - 4, yb - z + 2, 2, 1, dk(c, 0.3)); }
    return yb - z - 4;                                                // y where an object rests (middle of the top face)
  }
  D('sculpture', { w: 1, d: 1, rise: 18, label: 'Sculpture', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 7, c = o.c || ['', '#8a6a48', '#6d7a8c', '#2e3038', '#b08a4a', P.gold][t], e = dk(c, 0.55), hi = lt(c, 0.45), by = plinth(g, t, 3, H, 10, 8) + 1;
    const ball = (cx, cy, r) => { px.circle(g, cx, cy, r + 0.8, e); px.circle(g, cx, cy, r, c); pix(g, cx - r * 0.4, cy - r * 0.4, hi); pix(g, cx + r * 0.5, cy + r * 0.5, dk(c, 0.3)); };
    if (v === 0) { ball(8, by - 3, 3.2); ball(8.5, by - 9, 2.4); ball(7.5, by - 14, 1.7); }
    if (v === 1) { for (let j = 0; j < 17; j++) { const off = Math.round(Math.sin(j * 0.7) * 2.2), w = Math.max(1, 4 - (j >> 2)); R(g, 8 + off - (w >> 1) - 1, by - j, w + 2, 1, e); R(g, 8 + off - (w >> 1), by - j, w, 1, j & 1 ? c : lt(c, 0.15)); } pix(g, 8, by - 17, hi); }
    if (v === 2) { px.ellipse(g, 8, by - 8, 5.6, 7.6, e); px.ellipse(g, 8, by - 8, 4.6, 6.6, c); px.ellipse(g, 8, by - 8, 2.4, 4.2, e); g.clearRect(7, by - 11, 2, 6); pix(g, 6, by - 12, 'rgba(0,0,0,0)'); px.frame(g, 6, by - 12, 4, 8, e); g.clearRect(7, by - 11, 2, 6); R(g, 5, by - 13, 2, 3, hi); R(g, 6, by - 1, 4, 2, e); }
    if (v === 3) { box(g, 4, by + 1, 7, 4, 6, c); g.save(); box(g, 6, by - 8, 6, 3, 5, lt(c, 0.1)); g.restore(); R(g, 5, by - 17, 4, 4, e); R(g, 6, by - 16, 2, 2, hi); pix(g, 9, by - 13, e); }
    if (v === 4) { for (let i = 0; i < 11; i++) { const y0 = by - 5 - Math.round(Math.sin(i * 0.6) * 4) - i * 0.5; R(g, 3 + i, y0 - 1, 1, 5, e); R(g, 3 + i, y0, 1, 3, i % 3 === 0 ? hi : c); } R(g, 7, by - 2, 2, 3, e); }
    if (v === 5) { R(g, 7, by - 12, 2, 13, e); R(g, 8, by - 11, 1, 11, c); px.circle(g, 8, by - 14, 1.4, e); pix(g, 8, by - 14, c); px.line(g, 7, by - 9, 4, by - 4, e); px.line(g, 9, by - 9, 12, by - 12, e); R(g, 6, by, 5, 1, e); pix(g, 7, by - 6, hi); }
    if (v === 6) { const cc = o.c || [P.magenta, P.blue, P.red, P.orange, P.gold][t % 5], ee = dk(cc, 0.55); const b2 = (cx, cy, rx, ry) => { px.ellipse(g, cx, cy, rx + 0.8, ry + 0.8, ee); px.ellipse(g, cx, cy, rx, ry, cc); pix(g, cx - rx * 0.4, cy - ry * 0.5, '#fff'); }; b2(8, by - 5, 4, 2.2); b2(5, by - 1, 1, 1.6); b2(11, by - 1, 1, 1.6); b2(4.5, by - 9, 1.4, 2.6); b2(4, by - 13, 2.2, 1.6); b2(12, by - 8, 1, 1.6); pix(g, 2, by - 14, ee); pix(g, 6, by - 15, ee); }
  } });
  D('statue', { w: 1, d: 1, rise: 20, label: 'Statue', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 4, c = o.c || (t === 1 ? '#b8b2a4' : t === 4 ? '#8a6a48' : '#ece8ee'), e = dk(c, 0.5), s = dk(c, 0.18), hi = lt(c, 0.5), by = plinth(g, t, 3, H, 10, v === 0 ? 13 : 8, t === 4 ? '#2e3038' : t === 5 ? null : t === 1 ? '#8d8a84' : '#a09c94') + 1;
    const fig = (rows, x0) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.') continue; pix(g, x0 + i, by - rows.length + 1 + j, ch === '#' ? e : ch === 'o' ? c : ch === 's' ? s : hi); } });
    if (v === 0) fig(['...####..', '..#hhoo#.', '..#hooos#', '..#oooos#', '..#ooos#.', '...#oo#..', '...#os#..', '.##hoos##', '#hooooos#', '#hoooooss#', '.########'], 3);
    if (v === 1) fig(['...##....', '..#ho#...', '..#oo#...', '...#o#...', '..#hoo#..', '.#hooos#.', '.#ooos#..', '..#oos#..', '..#hoo#..', '..#ooos#.', '.#hoooos#', '.#oooos#.', '.#ooooos#', '.#oooss#.', '.########'], 3);
    if (v === 2) fig(['.......##.', '......#ho#', '..##..#oo#', '.#ho#.#o#.', '.#oo##oo#.', '..#ooooo#.', '...#hoos#.', '...#ooo#..', '..#hoos#..', '..#o##o#..', '.#ho#.#o#.', '.#o#..#os#', '.#o#...#o#', '####..####'], 3);
    if (v === 3) fig(['....###...', '...#hoo#..', '..#hooo##.', '.#hoooooo#', '.#oo#ooos#', '.###hooos#', '...#ooos#.', '..#hooos#.', '..#oooos#.', '..#ooos#..', '.#hoooos#.', '.#######..'], 3);
    if (t === 1) { g.clearRect(9, by - 6, 2, 2); pix(g, 6, by - 3, s); pix(g, 7, by - 2, e); }
    if (t >= 5 && v === 0) R(g, 5, by, 6, 1, P.gold);
  } });
  D('fountain_indoor', { w: 2, d: 2, rise: 8, frames: 3, fps: 5, label: 'Indoor fountain', draw(g, o, W, H) {
    const t = T(o), c = o.c || ['', '#8d8a84', '#a09c94', '#cfc9bd', '#e6e2da', '#ece8ee'][t], e = dk(c, 0.5), f = o.frame | 0, wt = '#4a94bf', cx = 16, cy = H - 14;
    px.ellipse(g, cx, cy + 5, 15, 9, e); px.ellipse(g, cx, cy + 4, 14, 8, dk(c, 0.15)); px.ellipse(g, cx, cy, 15, 9, e); px.ellipse(g, cx, cy, 14, 8, c); px.ellipse(g, cx, cy, 12, 6.4, dk(c, 0.35)); px.ellipse(g, cx, cy, 11.4, 6, wt);
    for (let a = 0; a < 6; a++) { const ang = a * 1.05 + f * 0.35; pix(g, cx + Math.cos(ang) * 8, cy + Math.sin(ang) * 4, lt(wt, 0.5)); pix(g, cx + Math.cos(ang + 0.5) * 5, cy + Math.sin(ang + 0.5) * 2.6, lt(wt, 0.3)); }
    R(g, 4, cy - 7, 8, 1, lt(c, 0.5)); if (t >= 5) { for (let a = 0; a < 16; a++) pix(g, cx + Math.cos(a * 0.393) * 14, cy + 4 + Math.sin(a * 0.393) * 8, P.gold); }
    R(g, cx - 2, cy - 13, 4, 14, e); R(g, cx - 1, cy - 13, 2, 13, c); pix(g, cx - 1, cy - 10, lt(c, 0.5));
    px.ellipse(g, cx, cy - 12, 6, 3, e); px.ellipse(g, cx, cy - 13, 5.4, 2.4, c); px.ellipse(g, cx, cy - 13, 4, 1.5, wt); R(g, cx - 1, cy - 17, 2, 4, e); pix(g, cx, cy - 17, t >= 4 ? P.gold : c);
    const wc = '#c9e4f2'; for (let k = 0; k < 4; k++) pix(g, cx - 1 + (k & 1), cy - 21 + ((k + f) % 4), wc);
    for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) if ((k + f) % 3 !== 0) pix(g, cx + sx * (5 + (k > 5 ? 1 : 0)), cy - 11 + k, k % 2 ? wc : wt);
    if (t === 1) { px.speckle(g, 3, cy + 2, 26, 6, '#5a6a4a', 0.12, 4); pix(g, 8, cy + 1, P.amber); }
  } });

  /* =====================================================================
     COLLECTION DISPLAY
     ===================================================================== */
  const TRINK = [P.gold, P.red, P.cyan, P.violet, P.silver, P.orange, P.lime, P.pink];
  D('display_case', { w: 2, d: 1, rise: 22, label: 'Display cabinet', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#2e3038' : t === 1 ? '#b8ad98' : WOOD[t]), m = t >= 5 ? P.gold : t >= 3 ? P.chrome : dk(c, 0.2), v = o.v | 0, yb = H;
    box(g, 1, yb, 30, 7, 6, c); R(g, 2, yb - 5, 28, 3, dk(c, 0.1)); R(g, 16, yb - 5, 1, 3, dk(c, 0.4)); pix(g, 13, yb - 4, METAL[t]); pix(g, 19, yb - 4, METAL[t]);
    box(g, 1, yb - 6, 30, 7, 25, c); const gy = yb - 30, gh = 23;
    R(g, 2, gy, 28, gh, t >= 3 ? '#232031' : dk(c, 0.5)); R(g, 3, gy, 26, gh, t >= 4 ? '#3a2630' : '#3a3648');
    for (let s = 0; s < 3; s++) {
      const sy = gy + 7 + s * 8; R(g, 3, sy, 26, 1, 'rgba(200,225,240,.85)'); R(g, 3, sy + 1, 26, 1, 'rgba(12,8,24,.35)');
      if (v > 0) for (let k = 0; k < 4; k++) { const ix = 5 + k * 6 + ((s + v) & 1), cc = TRINK[(k + s * 3 + v) % TRINK.length], hh = 2 + ((k + s + v) % 3); if ((k + s * 2 + v) % 5 === 0) continue; R(g, ix, sy - hh, 3, hh, cc); pix(g, ix, sy - hh, lt(cc, 0.5)); pix(g, ix + 2, sy - 1, dk(cc, 0.3)); if (hh === 4) pix(g, ix + 1, sy - hh - 1, cc); }
    }
    R(g, 2, gy, 28, gh, 'rgba(156,196,220,.14)'); R(g, 16, gy, 1, gh, m); px.frame(g, 2, gy - 1, 28, gh + 2, m);
    for (let i = 0; i < 9; i++) { pix(g, 5 + i, gy + 14 - i, 'rgba(240,250,255,.55)'); pix(g, 19 + i, gy + 19 - i, 'rgba(240,250,255,.35)'); }
    if (t === 1) { screws(g, [[2, yb - 5], [29, yb - 5]]); px.line(g, 22, gy + 3, 26, gy + 9, 'rgba(240,250,255,.6)'); pix(g, 25, gy + 10, 'rgba(240,250,255,.6)'); }
    if (t >= 5) { R(g, 2, yb - 6, 28, 1, P.gold); R(g, 1, gy - 8, 30, 1, P.gold); }
  }, glow(g, o, W, H) {
    const t = T(o), gy = H - 30; if (t === 1) return; const lc = t >= 4 ? 'rgba(255,225,170,.9)' : 'rgba(210,240,255,.9)';
    for (let s = 0; s < 3; s++) { const y = gy + s * 8 + (s ? 1 : 0); R(g, 3, y, 26, 1, lc); R(g, 3, y + 1, 26, 5, t >= 4 ? 'rgba(255,217,160,.2)' : 'rgba(180,225,255,.2)'); }
  }, light: (o, W, H) => (T(o) === 1 ? null : { x: 16, y: H - 18, r: 26, c: T(o) >= 4 ? WARM : '#cfeaff' }) });

  D('pedestal', { w: 1, d: 1, rise: 12, label: 'Display pedestal', draw(g, o, W, H) {
    const t = T(o); plinth(g, t, 3, H, 10, 12, o.c); if (t >= 3) { px.ellipse(g, 8, H - 15.5, 3.4, 2, t >= 5 ? '#f8f6fa' : 'rgba(255,255,255,.35)'); }
    if (t === 2) R(g, 5, H - 17, 6, 3, '#7a2b3a'); if (t >= 4) { R(g, 4, H - 18, 8, 5, t >= 5 ? '#4a2f55' : '#22305a'); R(g, 4, H - 18, 8, 1, lt('#4a2f55', 0.3)); }
  }, glow(g, o, W, H) {
    const t = T(o); if (t === 1) return;
    px.ellipse(g, 8, H - 15.5, 4, 2.4, 'rgba(255,244,214,.75)'); for (let j = 0; j < 8; j++) R(g, 8 - 2 - (j >> 2), H - 26 + j, 4 + (j >> 1), 1, 'rgba(255,244,214,' + (0.05 + j * 0.02) + ')');
  }, light: (o, W, H) => (T(o) === 1 ? null : { x: 8, y: H - 18, r: 20, c: '#fff4d6' }) });

  function cup(g, x, yb, s, c) {                                      // little trophy; s = size 0..2
    const w = 3 + s, h = 3 + s; R(g, x + (w >> 1), yb - 2, 1, 2, dk(c, 0.3)); R(g, x + (w >> 1) - 1, yb - 1, 3, 1, dk(c, 0.45)); R(g, x, yb - 2 - h, w, h, c); R(g, x, yb - 2 - h, 1, h, lt(c, 0.5)); R(g, x + w - 1, yb - 2 - h, 1, h, dk(c, 0.3));
    pix(g, x, yb - 3, 'rgba(0,0,0,0)'); g.clearRect(x, yb - 3, 1, 1); g.clearRect(x + w - 1, yb - 3, 1, 1); pix(g, x - 1, yb - h, c); pix(g, x + w, yb - h, dk(c, 0.2));
  }
  D('trophy_shelf', { w: 2, wall: true, rise: 18, label: 'Trophy shelf', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#2e3038' : WOOD[t]), y = H - 5, v = o.v | 0;
    R(g, 2, y + 3, 28, 1, 'rgba(12,8,24,.25)'); R(g, 1, y, 30, 3, dk(c, 0.55)); R(g, 2, y, 28, 2, c); R(g, 2, y, 28, 1, lt(c, 0.3)); if (t >= 5) R(g, 2, y + 1, 28, 1, P.gold);
    for (const bx of [5, 26]) { R(g, bx, y + 3, 1, 2, t >= 5 ? P.gold : '#55535f'); }
    if (t === 1) { cup(g, 6, y, 0, '#c9a15e'); R(g, 18, y - 9, 3, 5, P.blue); R(g, 18, y - 4, 1, 3, P.blue); R(g, 20, y - 4, 1, 2, P.blue); pix(g, 19, y - 8, P.yellow); R(g, 24, y - 4, 4, 4, dk(P.bone, 0.3)); R(g, 25, y - 3, 2, 2, P.sky); screws(g, [[3, y + 1], [28, y + 1]]); return; }
    const big = t >= 4 ? 2 : 1; cup(g, 13, y, big, P.gold); if (t >= 4) { pix(g, 15, y - 9, lt(P.gold, 0.6)); R(g, 14, y - 1, 4, 1, WOOD[5]); }
    cup(g, 4, y, 1, t >= 3 ? P.silver : '#b08a4a'); cup(g, 24, y, t >= 3 ? 1 : 0, t >= 5 ? P.gold : '#b8763a');
    if (t >= 3) { R(g, 9, y - 5, 2, 3, P.redD); px.circle(g, 10, y - 2, 1.2, P.gold); }
    if (t >= 4) { R(g, 20, y - 6, 3, 6, WOOD[5]); R(g, 21, y - 5, 1, 3, P.gold); }
    if (t >= 5) { cup(g, 29 - 1, y, 0, P.silver); px.text(g, '1', 14 + (v & 1), y - 13, P.gold); }
  } });

  const SNK = [P.red, '#f4efe6', P.blue, P.lime, P.orange, '#16121f', P.violet, P.gold, P.cyan, P.pink, P.teal, '#8a8a90'];
  D('sneaker_wall', { w: 2, d: 1, rise: 22, label: 'Sneaker wall', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#1c1a24' : t === 1 ? WOOD[1] : '#e6e2da'), v = o.v | 0, yb = H, z = 30, fy = yb - z;
    box(g, 1, yb, 30, 6, z, c); R(g, 2, fy + 1, 28, z - 3, t >= 4 ? '#0d0b16' : dk(c, 0.3));
    const rows = 4, sh = 7;
    for (let s = 0; s < rows; s++) {
      const sy = fy + 1 + (s + 1) * sh - 1; R(g, 2, sy, 28, 1, lt(c, 0.15)); R(g, 2, sy + 1, 28, 1, dk(c, 0.45));
      const n = t === 1 ? (s === 0 ? 1 : s === 2 ? 2 : 0) : 3;
      for (let k = 0; k < n; k++) {
        const ix = 3 + k * 9 + (t === 1 ? 3 : 0), cc = SNK[(k + s * 3 + v * 5) % SNK.length], c2 = SNK[(k * 2 + s + v * 3 + 4) % SNK.length], sole = cc === '#f4efe6' ? '#cfc4ad' : '#f4efe6';
        R(g, ix + 1, sy - 4, 3, 1, cc); R(g, ix, sy - 3, 5, 1, cc); R(g, ix, sy - 2, 8, 1, cc); R(g, ix, sy - 1, 8, 1, sole); pix(g, ix + 7, sy - 2, dk(cc, 0.25));
        pix(g, ix + 3, sy - 3, c2); pix(g, ix + 4, sy - 2, c2); pix(g, ix + 2, sy - 2, c2); pix(g, ix + 1, sy - 4, dk(cc, 0.35)); pix(g, ix + 5, sy - 3, lt(cc, 0.3));
      }
    }
    if (t === 1) { R(g, 20, yb - 8, 7, 5, '#b88d58'); R(g, 20, yb - 8, 7, 1, '#d9c9a0'); screws(g, [[2, fy + 1], [29, fy + 1]]); }
    if (t >= 5) { R(g, 2, fy, 28, 1, P.gold); R(g, 2, yb - 2, 28, 1, P.goldD); }
    if (t >= 3) R(g, 2, fy + 1, 28, z - 3, 'rgba(156,196,220,.08)');
  }, glow(g, o, W, H) {
    const t = T(o); if (t < 2) return; const fy = H - 30, lc = t >= 4 ? [P.neonCyan, P.neonViolet, P.neonPink, P.neonCyan][(o.v | 0) % 4] : '#f4efe6';
    for (let s = 0; s < 4; s++) { R(g, 3, fy + 1 + s * 7 + (s ? 1 : 0), 26, 1, lc); if (t >= 3) R(g, 3, fy + 2 + s * 7 + (s ? 1 : 0), 26, 4, px.rgba(lc, 0.16)); }
  }, light: (o, W, H) => (T(o) < 2 ? null : { x: 16, y: H - 16, r: 28, c: T(o) >= 4 ? '#9fe8ff' : '#f4efe6' }) });

  /* =====================================================================
     LEISURE / LUXURY
     ===================================================================== */
  D('piano', { w: 3, d: 2, rise: 10, label: 'Grand piano', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 1 ? '#5a3a2a' : '#1c1a24'), white = px.lum(c) > 0.6, e = white ? dk(c, 0.5) : '#07060b', hi = white ? '#ffffff' : '#5a5870', m = t >= 4 ? P.gold : '#b08a4a';
    const y0 = 4, rows = 26, rx = (j) => (j >= 17 ? 43 : 23 + Math.round(20 * (j / 17) * (j / 17) * (3 - 2 * j / 17))), lx = (j) => (j < 2 ? 7 - j : 5);
    R(g, 7, H - 8, 34, 7, SH);
    for (const [x, w] of [[6, 3], [39, 3]]) { R(g, x, H - 8, w, 8, e); R(g, x + 1, H - 8, w - 2, 7, c); pix(g, x + 1, H - 1, m); }
    R(g, 21, H - 7, 5, 6, e); R(g, 22, H - 7, 3, 5, c); pix(g, 21, H - 1, m); pix(g, 23, H - 1, m); pix(g, 25, H - 1, m);
    R(g, 4, y0 + rows, 41, 6, e); R(g, 5, y0 + rows, 39, 5, white ? dk(c, 0.12) : '#14121b'); R(g, 5, y0 + rows + 1, 39, 1, white ? dk(c, 0.05) : '#2a2833');
    for (let j = 0; j < rows; j++) { R(g, lx(j) - 1, y0 + j, rx(j) - lx(j) + 2, 1, e); }
    R(g, lx(0), y0 - 1, rx(0) - lx(0), 1, e);
    for (let j = 0; j < rows; j++) R(g, lx(j), y0 + j, rx(j) - lx(j), 1, c);
    for (let j = 1; j < 17; j++) pix(g, rx(j) - 1, y0 + j, white ? dk(c, 0.2) : '#2e2c3a');                        // curved rim
    for (let k = 0; k < 14; k++) { pix(g, 8 + k, y0 + 16 - k, hi); if (k < 10) pix(g, 9 + k, y0 + 19 - k, white ? '#f4f2ee' : '#3a3848'); if (k < 6 && 22 + k < rx(6 - k)) pix(g, 20 + k, y0 + 12 - k, white ? '#f4f2ee' : '#3a3848'); }
    R(g, 5, y0 + 19, 39, 1, white ? dk(c, 0.3) : '#000'); R(g, 6, y0 + 20, 37, 2, white ? dk(c, 0.1) : '#232031'); R(g, 23, y0 + 20, 3, 1, m);                // fallboard
    R(g, 6, y0 + 22, 37, 4, '#16121f'); R(g, 7, y0 + 22, 35, 3, t === 1 ? '#e3d9c6' : '#fbf8f2'); R(g, 7, y0 + 24, 35, 1, '#cfc4ad');
    for (let i = 0; i < 35; i++) { const k = i % 7; if (k === 1 || k === 2 || k === 4 || k === 5 || k === 6) { if (i % 1 === 0 && (i * 3) % 2 === 0 || true) { /* black keys */ } } }
    for (let i = 8; i < 42; i += 2) { const k = ((i - 8) / 2) % 7; if (k !== 2 && k !== 6) R(g, i, y0 + 22, 1, 2, '#16121f'); }
    R(g, 17, y0 + 15, 13, 4, e); R(g, 18, y0 + 15, 11, 3, white ? dk(c, 0.1) : '#2a2833'); R(g, 20, y0 + 16, 7, 2, '#f4efe6'); pix(g, 22, y0 + 16, '#16121f'); pix(g, 24, y0 + 17, '#16121f');
    if (t === 1) { g.fillStyle = '#16121f'; R(g, 19, y0 + 22, 2, 3, '#3a3a44'); pix(g, 33, y0 + 23, '#cfc4ad'); R(g, 12, y0 + 6, 5, 3, dk(c, 0.25)); px.line(g, 30, y0 + 8, 34, y0 + 12, lt(c, 0.25)); }
    if (t >= 4) { for (let j = 2; j < 17; j++) pix(g, rx(j), y0 + j, 'rgba(0,0,0,0)'); R(g, 5, y0 + rows, 39, 1, m); if (t >= 5) { R(g, 5, y0 + rows + 4, 39, 1, P.goldD); R(g, 9, y0 + 3, 2, 2, P.gold); } }
  } });

  D('guitar_stand', { w: 1, d: 1, rise: 18, label: 'Guitar on stand', draw(g, o, W, H) {
    const v = (o.v | 0) % 5, t = T(o), yb = H - 1, spec = [
      { b: o.c || '#c98a44', n: '#6b4a34', ac: true }, { b: o.c || P.red, n: '#d9b47a', pg: '#f4efe6' }, { b: o.c || '#1c1a24', n: '#3a2a22', gold: true },
      { b: o.c || '#b8562a', n: '#3a2a22', bass: true, burst: true }, { b: o.c || '#f4efe6', n: '#3a2a22', vee: true }][v], b = spec.b, e = dk(b, 0.6);
    px.ellipse(g, 8, H - 1.5, 5, 1.5, SH); px.line(g, 8, yb - 9, 3, yb, '#2e3038'); px.line(g, 8, yb - 9, 13, yb, '#2e3038'); R(g, 8, yb - 12, 1, 12, '#3a3a44'); pix(g, 5, yb - 4, '#55535f'); pix(g, 11, yb - 4, '#55535f');
    const ny = yb - 30; R(g, 6, ny, 4, 4, dk(spec.n, 0.5)); R(g, 7, ny + 1, 2, 3, spec.gold ? '#1c1a24' : spec.n); pix(g, 6, ny + 1, P.chrome); pix(g, 9, ny + 2, P.chrome);
    R(g, 7, ny + 4, 2, spec.bass ? 14 : 12, spec.n); R(g, 8, ny + 4, 1, spec.bass ? 14 : 12, dk(spec.n, 0.25)); for (let j = ny + 5; j < ny + 15; j += 2) pix(g, 7, j, lt(spec.n, 0.4));
    if (spec.vee) { for (let k = 0; k < 9; k++) { R(g, 7 - k * 0.6 - 1, yb - 14 + k, 3, 1, e); R(g, 8 + k * 0.6, yb - 14 + k, 3, 1, e); } for (let k = 0; k < 8; k++) { R(g, 7 - k * 0.6, yb - 14 + k, 2, 1, b); R(g, 8 + k * 0.6, yb - 14 + k, 2, 1, k > 5 ? dk(b, 0.15) : b); } R(g, 7, yb - 14, 2, 5, b); pix(g, 7, yb - 11, '#16121f'); pix(g, 8, yb - 9, '#16121f'); }
    else {
      px.ellipse(g, 8, yb - 13.5, 4, 3.4, e); px.ellipse(g, 8, yb - 7, 5.5, 5, e); px.ellipse(g, 8, yb - 13.5, 3.1, 2.6, b); px.ellipse(g, 8, yb - 7, 4.6, 4.1, b);
      if (spec.burst) { px.ellipse(g, 8, yb - 7, 2.6, 2.4, P.amber); px.ellipse(g, 8, yb - 13.5, 1.6, 1.4, P.amber); }
      pix(g, 5, yb - 10, lt(b, 0.45)); pix(g, 5, yb - 9, lt(b, 0.45)); pix(g, 6, yb - 15, lt(b, 0.45)); pix(g, 11, yb - 4, dk(b, 0.25));
      if (spec.ac) { px.circle(g, 8, yb - 9.5, 1.5, '#2a1a12'); R(g, 6, yb - 5, 5, 1, '#3a2a22'); } else { if (spec.pg) { R(g, 9, yb - 10, 2, 6, spec.pg); } R(g, 7, yb - 11, 3, 1, spec.gold ? P.gold : '#16121f'); R(g, 7, yb - 8, 3, 1, spec.gold ? P.gold : '#16121f'); R(g, 7, yb - 5, 3, 1, P.chrome); pix(g, 11, yb - 6, spec.gold ? P.gold : '#16121f'); }
    }
    R(g, 8, ny + 4, 1, 22, 'rgba(240,240,240,.35)');
    if (t === 1) { R(g, 6, yb - 5, 3, 2, '#9aa0a6'); pix(g, 11, yb - 9, dk(b, 0.4)); } if (t >= 5) { pix(g, 7, ny, P.gold); pix(g, 8, ny, P.gold); }
  } });

  const ARC = [{ m: P.neonPink, s: 'ZAP' }, { m: P.neonAmber, s: 'PAK' }, { m: P.neonCyan, s: 'VEX' }, { m: P.neonLime, s: 'K.O' }];
  function arcScreen(g, x, y, v, f) {                                 // 8x7 game screens
    R(g, x, y, 8, 7, '#0d0b16');
    if (v === 0) { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) pix(g, x + 1 + i * 2 + (f & 1), y + 1 + j * 2, j ? P.neonLime : P.neonPink); pix(g, x + 2 + f * 2, y + 6, P.neonCyan); pix(g, x + 2 + f * 2, y + 4 - f, '#f4efe6'); }
    if (v === 1) { px.frame(g, x, y, 8, 7, P.blue); R(g, x + 2, y + 2, 4, 1, P.blue); R(g, x + 2, y + 4, 4, 1, P.blue); pix(g, x + 1 + f * 2, y + 3, P.yellow); pix(g, x + 6, y + 3 + (f & 1), P.red); for (let i = 1; i < 7; i += 2) pix(g, x + i, y + 5, '#f4efe6'); }
    if (v === 2) { R(g, x, y, 8, 3, '#3a2c5c'); R(g, x, y + 3, 8, 4, '#3b3a45'); for (let j = 0; j < 4; j++) { pix(g, x + 3 - (j >> 1), y + 3 + j, '#f4efe6'); pix(g, x + 4 + (j >> 1), y + 3 + j, '#f4efe6'); } R(g, x + 3 + (f - 1), y + 5, 2, 2, P.red); pix(g, x + 6, y + 1, P.yellow); }
    if (v === 3) { R(g, x, y + 5, 8, 2, '#5a3a2a'); R(g, x + 1 + (f & 1), y + 2, 2, 3, P.blue); pix(g, x + 1 + (f & 1), y + 1, '#e9b98f'); R(g, x + 5 - (f === 2 ? 1 : 0), y + 2, 2, 3, P.red); pix(g, x + 6 - (f === 2 ? 1 : 0), y + 1, '#e9b98f'); if (f === 1) pix(g, x + 4, y + 3, P.yellow); R(g, x, y, 3, 1, P.neonLime); R(g, x + 5 + (f === 2 ? 1 : 0), y, 3 - (f === 2 ? 1 : 0), 1, P.neonLime); }
  }
  D('arcade_cabinet', { w: 1, d: 1, rise: 20, frames: 3, fps: 4, label: 'Arcade cabinet', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 4, c = o.c || [P.blueD, P.redD, '#2a2440', '#1c1a24'][v], a = ARC[v], yb = H, fy = yb - 27;
    box(g, 2, yb, 12, 7, 27, c); R(g, 3, fy + 1, 10, 25, '#16121f');
    R(g, 3, fy + 1, 10, 4, px.mix(a.m, '#16121f', 0.55)); px.text(g, a.s, 3, fy + 1, px.mix(a.m, '#f4efe6', 0.2), { sp: 0 });
    R(g, 3, fy + 6, 10, 9, '#07060b'); arcScreen(g, 4, fy + 7, v, 0); R(g, 4, fy + 7, 8, 7, 'rgba(8,6,14,.45)');
    R(g, 2, fy + 16, 12, 3, dk(c, 0.5)); R(g, 3, fy + 16, 10, 2, lt(c, 0.25)); pix(g, 5, fy + 15, P.red); pix(g, 5, fy + 16, '#16121f'); pix(g, 8, fy + 16, P.yellow); pix(g, 10, fy + 16, P.neonCyan); pix(g, 11, fy + 17, P.red);
    R(g, 3, fy + 19, 10, 7, c); R(g, 3, fy + 19, 1, 7, lt(c, 0.25)); R(g, 6, fy + 20, 4, 5, dk(c, 0.5)); R(g, 7, fy + 21, 2, 3, '#2e3038'); pix(g, 7, fy + 22, P.red); R(g, 3, fy + 25, 10, 1, dk(c, 0.3));
    R(g, 12, fy + 19, 1, 6, a.m); if (t === 1) { R(g, 4, fy + 9, 8, 2, '#f4efe6'); px.text(g, 'X', 7, fy + 8, P.red); pix(g, 12, yb - 3, dk(c, 0.4)); } if (t >= 5) { R(g, 3, fy, 10, 1, P.gold); R(g, 2, yb - 2, 12, 1, P.goldD); }
  }, glow(g, o, W, H) {
    const v = (o.v | 0) % 4, a = ARC[v], fy = H - 27, f = o.frame | 0; if (T(o) === 1) { pix(g, 7, fy + 22, P.neonRed); return; }
    R(g, 3, fy + 1, 10, 4, px.rgba(a.m, f === 2 ? 0.55 : 0.8)); px.text(g, a.s, 3, fy + 1, '#fff4f8', { sp: 0 }); arcScreen(g, 4, fy + 7, v, f); pix(g, 7, fy + 22, P.neonRed); pix(g, 8, fy + 16, P.neonAmber); pix(g, 10, fy + 16, P.neonCyan);
  }, light: (o, W, H) => (T(o) === 1 ? null : { x: 8, y: H - 18, r: 22, c: ARC[(o.v | 0) % 4].m }) });

  D('pool_table', { w: 3, d: 2, rise: 4, label: 'Pool table', draw(g, o, W, H) {
    const t = T(o), c = o.c2 || WOOD[Math.max(2, t)], felt = o.c || ['', '#3f7a52', '#2f8a55', '#2f8a55', '#2b5a9a', '#7a2b3a'][t], m = t >= 5 ? P.gold : t >= 3 ? P.chrome : '#3a3a44';
    table(g, 1, H, 46, 24, 11, c, { th: 5, lw: 4, leg: t >= 4 ? dk(c, 0.1) : undefined });
    const ty = H - 11 + 5 - 5 - 24;
    R(g, 2, ty + 1, 44, 23, c); R(g, 2, ty + 1, 44, 1, lt(c, 0.35)); woodFace(g, 2, ty + 2, 44, 22, c, t, 23);
    R(g, 4, ty + 3, 40, 19, dk(felt, 0.45)); R(g, 5, ty + 4, 38, 17, felt); R(g, 5, ty + 4, 38, 1, dk(felt, 0.2)); R(g, 5, ty + 4, 1, 17, dk(felt, 0.2)); px.speckle(g, 6, ty + 5, 36, 15, lt(felt, 0.1), 0.08, 5);
    for (const [cx, cy] of [[5, ty + 4], [24, ty + 3], [42, ty + 4], [5, ty + 20], [24, ty + 21], [42, ty + 20]]) { R(g, cx - 1, cy - 1, 3, 3, m); R(g, cx - 1, cy, 2, 2, '#07060b'); pix(g, cx, cy - 1, '#07060b'); }
    for (let i = 10; i < 40; i += 5) if (Math.abs(i - 24) > 2) { pix(g, i, ty + 2, t >= 4 ? P.gold : '#f4efe6'); pix(g, i, ty + 22, t >= 4 ? P.gold : '#f4efe6'); }
    const bc = [P.yellow, P.red, P.blue, P.purple, P.orange, '#16121f', P.green, P.redD, P.amber, P.blueD];
    if (t === 1) { [[30, 10], [33, 14], [20, 8], [14, 16]].forEach((p, i) => { pix(g, p[0], ty + p[1], bc[i]); pix(g, p[0], ty + p[1] + 1, dk(felt, 0.3)); }); R(g, 26, ty + 12, 4, 3, dk(felt, 0.2)); px.line(g, 9, ty + 9, 12, ty + 10, lt(felt, 0.3)); }
    else { let k = 0; for (let r = 0; r < 4; r++) for (let q = 0; q <= r; q++) { const bx = 30 + r * 2, by = ty + 12 - r + q * 2; pix(g, bx, by, bc[k++ % 10]); pix(g, bx, by + 1, dk(felt, 0.3)); } }
    pix(g, 12, ty + 12, '#f4efe6'); pix(g, 12, ty + 13, dk(felt, 0.3)); px.line(g, 3, ty + 20, 15, ty + 16, '#c99a5e'); pix(g, 16, ty + 16, '#f4efe6'); pix(g, 3, ty + 20, '#3a2a22'); pix(g, 4, ty + 20, '#3a2a22');
    R(g, 2, H - 10, 44, 3, c); R(g, 2, H - 10, 44, 1, lt(c, 0.25)); if (t >= 4) { R(g, 21, H - 9, 6, 2, m); } if (t >= 5) R(g, 2, H - 7, 44, 1, P.goldD); if (t === 1) { screws(g, [[3, H - 9], [44, H - 9]]); R(g, 30, H - 9, 5, 1, dk(c, 0.3)); }
  } });

  D('pinball', { w: 1, d: 2, rise: 14, frames: 2, fps: 3, label: 'Pinball machine', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 3, c = o.c || [P.redD, P.blueD, '#2a2440'][v], a = [P.neonAmber, P.neonCyan, P.neonPink][v], yb = H - 5;
    for (const lx of [2, 12]) { R(g, lx, yb - 1, 2, 6, P.chrome); R(g, lx + 1, yb, 1, 5, dk(P.chrome, 0.4)); } R(g, 3, H - 6, 10, 5, SH);
    box(g, 1, yb, 14, 26, 6, c); const ty = yb - 6 - 26 + 1;
    R(g, 2, ty, 12, 25, '#16121f'); R(g, 3, ty + 1, 10, 23, '#1b2a4a'); R(g, 12, ty + 3, 1, 21, '#0d0b16');
    for (const [bx, by, bc] of [[5, 5, P.red], [9, 4, P.yellow], [7, 9, P.cyan]]) { px.circle(g, bx + 0.5, ty + by + 0.5, 1.3, '#f4efe6'); pix(g, bx, ty + by, bc); }
    for (let j = 12; j < 19; j += 2) { pix(g, 4, ty + j, P.orange); pix(g, 10, ty + j, P.orange); } px.line(g, 4, ty + 20, 6, ty + 22, '#f4efe6'); px.line(g, 10, ty + 20, 8, ty + 22, '#f4efe6'); pix(g, 7, ty + 16, P.silver); pix(g, 12, ty + 22, P.silver);
    for (let i = 0; i < 6; i++) pix(g, 4 + i, ty + 14 - i, 'rgba(240,250,255,.3)');
    R(g, 2, yb - 5, 12, 3, dk(c, 0.15)); pix(g, 2, yb - 4, P.red); pix(g, 13, yb - 4, P.red); R(g, 6, yb - 4, 4, 2, '#16121f'); pix(g, 11, yb - 3, P.chrome);
    R(g, 1, 0, 14, ty + 4, dk(c, 0.55)); R(g, 2, 1, 12, ty + 2, c); R(g, 3, 2, 10, ty - 1, '#16121f'); px.ellipse(g, 8, 5, 3, 2.4, px.mix(a, '#16121f', 0.5)); pix(g, 5, 3, px.mix(a, '#16121f', 0.4)); pix(g, 11, 7, px.mix(a, '#16121f', 0.4)); R(g, 4, ty - 2, 8, 2, '#2a1a12');
    if (t === 1) { px.text(g, '?', 7, 3, '#77736b'); R(g, 5, ty + 10, 6, 2, '#f4efe6'); } if (t >= 5) { R(g, 2, 0, 12, 1, P.gold); R(g, 2, yb - 2, 12, 1, P.goldD); }
  }, glow(g, o, W, H) {
    const t = T(o); if (t === 1) return; const v = (o.v | 0) % 3, a = [P.neonAmber, P.neonCyan, P.neonPink][v], f = o.frame | 0, yb = H - 5, ty = yb - 31;
    R(g, 3, 2, 10, ty - 3, px.rgba(a, 0.35)); px.ellipse(g, 8, 5, 3, 2.4, f ? lt(a, 0.4) : a); pix(g, 5, 3, '#fff'); pix(g, 11, 7, f ? '#fff' : a); for (let i = 0; i < 4; i++) pix(g, 5 + i * 2, ty - 2, i % 2 === f ? P.neonRed : '#ff9a40');
    [[5, 5, P.neonRed], [9, 4, P.neonAmber], [7, 9, P.neonCyan]].forEach(([bx, by, bc], i) => { if ((i + f) % 2 === 0) px.circle(g, bx + 0.5, ty + by + 0.5, 1.3, bc); });
    for (let j = 12; j < 19; j += 2) { if (((j >> 1) + f) % 2) { pix(g, 4, ty + j, P.neonAmber); pix(g, 10, ty + j, P.neonAmber); } }
  }, light: (o, W, H) => (T(o) === 1 ? null : { x: 8, y: 8, r: 20, c: [P.neonAmber, P.neonCyan, P.neonPink][(o.v | 0) % 3] }) });

  const JUKE = [P.neonPink, P.neonAmber, P.neonLime, P.neonCyan, P.neonViolet];
  function jukeArch(fn) { for (let a = 0; a <= 16; a++) { const ang = Math.PI * (a / 16), x = Math.round(7.5 - Math.cos(ang) * 5.5), y = Math.round(9 - Math.sin(ang) * 6.5); fn(x, y, a); } }
  D('jukebox', { w: 1, d: 1, rise: 16, frames: 3, fps: 4, label: 'Jukebox', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 1 ? '#6b4a34' : t >= 5 ? '#4f2722' : '#7a3a22'), e = dk(c, 0.6), m = t >= 4 ? P.gold : '#b08a4a';
    px.ellipse(g, 8, H - 1.5, 6, 1.5, SH); px.ellipse(g, 8, 9, 7, 8.5, e); R(g, 1, 9, 14, H - 10, e); px.ellipse(g, 8, 9, 6, 7.5, c); R(g, 2, 9, 12, H - 11, c); R(g, 2, 9, 1, H - 11, lt(c, 0.25)); R(g, 13, 9, 1, H - 11, dk(c, 0.25));
    jukeArch((x, y) => { pix(g, x, y, '#8a7a8a'); pix(g, x, y + 1, '#6a5a6a'); }); for (let j = 10; j < H - 9; j++) { pix(g, 2, j, '#8a7a8a'); pix(g, 13, j, '#8a7a8a'); }
    px.ellipse(g, 8, 9, 4, 4.6, '#16121f'); R(g, 4, 9, 8, 4, '#16121f'); px.ellipse(g, 8, 9, 2.6, 1.4, '#2a2833'); pix(g, 8, 9, P.red); R(g, 5, 12, 6, 1, m);
    R(g, 4, 14, 8, 3, '#f3e3b3'); for (let i = 5; i < 11; i += 2) pix(g, i, 15, P.redD); R(g, 4, 17, 8, 1, m);
    R(g, 4, 19, 8, H - 23, dk(m, 0.35)); for (let j = 19; j < H - 4; j += 2) R(g, 4, j, 8, 1, m); for (let i = 5; i < 12; i += 2) R(g, i, 19, 1, H - 23, dk(m, 0.2)); R(g, 1, H - 4, 14, 3, e); R(g, 2, H - 4, 12, 2, dk(c, 0.2)); R(g, 2, H - 4, 12, 1, m);
    if (t === 1) { R(g, 5, 14, 5, 2, '#9aa0a6'); pix(g, 12, 22, e); pix(g, 11, 23, e); } if (t >= 5) { pix(g, 8, 1, P.gold); R(g, 7, 2, 2, 1, P.gold); }
  }, glow(g, o, W, H) {
    const f = o.frame | 0, t = T(o); if (t === 1) { pix(g, 8, 9, P.neonRed); return; }
    jukeArch((x, y, a) => { const cc = JUKE[((a >> 1) + f) % JUKE.length]; pix(g, x, y, cc); pix(g, x, y + 1, px.rgba(cc, 0.6)); });
    for (let j = 10; j < H - 9; j++) { const cc = JUKE[((j >> 1) + f) % JUKE.length]; pix(g, 2, j, cc); pix(g, 13, j, cc); } R(g, 4, 14, 8, 3, 'rgba(255,230,160,.6)'); px.ellipse(g, 8, 9, 2.6, 1.4, 'rgba(255,180,80,.35)');
  }, light: (o, W, H) => (T(o) === 1 ? null : { x: 8, y: 12, r: 24, c: '#ffb060' }) });

  function bottle(g, x, yb, h, c) { R(g, x, yb - h + 2, 2, h - 2, c); pix(g, x, yb - h + 2, lt(c, 0.5)); pix(g, x, yb - h, dk(c, 0.2)); pix(g, x, yb - h + 1, dk(c, 0.1)); pix(g, x, yb - h - 0, c); pix(g, x + 1, yb - 2, '#f4efe6'); pix(g, x + 1, yb - 1, dk(c, 0.3)); }
  D('bar_cart', { w: 1, d: 1, rise: 12, label: 'Bar cart', draw(g, o, W, H) {
    const t = T(o), m = t >= 5 ? P.gold : t === 4 ? '#b08a4a' : t === 3 ? P.chrome : t === 2 ? '#2e3038' : '#77736b', sh = t >= 4 ? 'rgba(156,196,220,.6)' : t === 1 ? WOOD[1] : WOOD[3], yb = H - 2;
    px.ellipse(g, 8, H - 1.5, 6, 1.5, SH); for (const wx of [3, 12]) { px.circle(g, wx + 0.5, H - 2, 1.5, '#16121f'); pix(g, wx, H - 2, m); }
    R(g, 2, yb - 14, 1, 13, m); R(g, 13, yb - 14, 1, 13, dk(m, 0.3)); R(g, 2, yb - 21, 1, 7, dk(m, 0.2)); R(g, 13, yb - 21, 1, 7, dk(m, 0.4));
    R(g, 2, yb - 10, 12, 7, dk(m, 0.4)); R(g, 3, yb - 9, 10, 5, sh); R(g, 3, yb - 4, 10, 1, m);                          // lower shelf
    bottle(g, 4, yb - 5, 6, '#2f6b47'); bottle(g, 7, yb - 5, 5, '#7a3a22'); R(g, 10, yb - 8, 3, 3, P.chrome); R(g, 10, yb - 8, 3, 1, '#e6f4fa');
    R(g, 2, yb - 21, 12, 8, dk(m, 0.4)); R(g, 3, yb - 20, 10, 6, sh); R(g, 3, yb - 14, 10, 1, m); R(g, 3, yb - 20, 10, 1, t >= 4 ? 'rgba(240,250,255,.8)' : lt(sh, 0.3));
    const top = yb - 15; bottle(g, 4, top, 8, '#2f6b47'); bottle(g, 6, top - 1, 7, '#c98a2a'); if (t >= 2) bottle(g, 9, top - 2, 6, '#d9e4ea'); if (t >= 4) bottle(g, 11, top, 9, '#3a1a2a');
    if (t >= 3) { pix(g, 9, top, '#e6f4fa'); pix(g, 9, top + 1, '#c9e4f2'); pix(g, 11 - (t >= 4 ? 4 : 0) + 2, top + 1, '#e6f4fa'); }
    if (t === 1) { R(g, 10, top - 2, 3, 3, P.red); R(g, 10, top - 2, 3, 1, P.silver); } if (t >= 5) { R(g, 1, yb - 22, 3, 1, P.gold); pix(g, 7, top - 8, P.gold); }
  } });
  D('wine_rack', { w: 1, d: 1, rise: 16, label: 'Wine rack', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t === 3 ? '#2e3038' : WOOD[t]), z = 24, fy = H - z; box(g, 2, H, 12, 6, z, c); R(g, 3, fy + 1, 10, z - 3, dk(c, 0.55));
    for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) {
      const x = 3 + q * 3 + (q > 0 ? 1 : 0), y = fy + 2 + r * 4; R(g, x + 3, y - 1, 1, 4, c); if (r) R(g, 3, y - 1, 10, 1, lt(c, 0.1));
      const has = t === 1 ? (r * 3 + q) % 5 === 0 : t === 2 ? (r * 3 + q) % 3 !== 1 : (r * 3 + q) % 7 !== 3;
      if (has) { px.circle(g, x + 1.5, y + 1, 1.1, '#1f3a2a'); pix(g, x + 1, y + 1, t >= 5 ? P.gold : (r + q) % 3 ? P.redD : P.gold); pix(g, x + 1, y, '#3a5a44'); }
    }
    const ty = fy - 2; if (t >= 3) { R(g, 4, ty - 5, 3, 5, 'rgba(200,225,240,.8)'); R(g, 4, ty - 2, 3, 2, '#7a2b3a'); pix(g, 5, ty - 6, 'rgba(200,225,240,.8)'); pix(g, 10, ty - 3, '#e6f4fa'); pix(g, 10, ty - 2, '#7a2b3a'); pix(g, 10, ty - 1, '#e6f4fa'); pix(g, 10, ty, '#e6f4fa'); }
    else { bottle(g, 5, ty + 1, 7, '#2f6b47'); if (t === 1) { R(g, 9, ty - 2, 3, 3, '#b88d58'); screws(g, [[3, fy + 1], [12, fy + 1]]); } }
    if (t >= 5) { R(g, 3, fy, 10, 1, P.gold); R(g, 3, H - 2, 10, 1, P.goldD); }
  } });

  D('hot_tub', { w: 2, d: 2, rise: 6, frames: 2, fps: 3, label: 'Hot tub', draw(g, o, W, H) {
    const t = T(o), f = o.frame | 0, wt = t === 1 ? '#4a8ab0' : '#3fa8cf';
    const bub = (x0, y0, w, h) => { for (let k = 0; k < 16; k++) { const ix = x0 + Math.floor(rnd(k, f, 3) * w), iy = y0 + Math.floor(rnd(k, f + 5, 4) * h); pix(g, ix, iy, k % 3 ? '#e6f4fa' : lt(wt, 0.4)); } };
    if (t === 1) {                                                    // inflatable
      const c = o.c || '#3f74c9', e = dk(c, 0.55), cy = H - 16;
      px.ellipse(g, 16, cy + 6, 15, 10, e); px.ellipse(g, 16, cy + 5, 14, 9, dk(c, 0.15)); for (let i = 4; i < 29; i += 4) R(g, i, cy + 6, 1, 8 - Math.abs(i - 16) * 0.3, dk(c, 0.35));
      px.ellipse(g, 16, cy, 15, 10, e); px.ellipse(g, 16, cy, 14, 9, c); px.ellipse(g, 14, cy - 2, 11, 6, lt(c, 0.18)); px.ellipse(g, 16, cy, 10.5, 6, dk(c, 0.4)); px.ellipse(g, 16, cy + 0.5, 10, 5.4, wt); bub(8, cy - 3, 16, 7);
      R(g, 5, cy - 7, 6, 1, lt(c, 0.5)); R(g, 24, cy + 8, 4, 3, '#9aa0a6'); px.line(g, 28, cy + 10, 31, cy + 13, '#16121f'); return;
    }
    const c = o.c || (t >= 5 ? '#ece8ee' : t === 4 ? '#3a3a44' : WOOD[t + 1]), rim = t >= 4 ? '#f4f1ec' : '#e3d9c6', yb = H, ty = yb - 10 - 24;
    box(g, 1, yb, 30, 24, 10, c);
    if (t >= 5) { marble(g, 2, yb - 9, 28, 7, 8); R(g, 2, yb - 10, 28, 1, P.gold); } else if (t === 4) { for (let j = yb - 8; j < yb - 2; j += 2) R(g, 2, j, 28, 1, dk(c, 0.2)); } else for (let i = 4; i < 30; i += 3) R(g, i, yb - 9, 1, 7, dk(c, 0.3));
    R(g, 2, ty + 1, 28, 23, rim); R(g, 2, ty + 1, 28, 1, '#ffffff'); R(g, 29, ty + 2, 1, 22, dk(rim, 0.15));
    px.rrect(g, 4, ty + 3, 24, 19, dk(rim, 0.4), 2); px.rrect(g, 5, ty + 4, 22, 17, lt(wt, 0.2), 2); px.rrect(g, 7, ty + 6, 18, 13, wt, 2); R(g, 7, ty + 6, 18, 1, dk(wt, 0.2));
    bub(8, ty + 7, 16, 11); for (const [jx, jy] of [[6, ty + 8], [6, ty + 16], [25, ty + 8], [25, ty + 16], [12, ty + 5], [19, ty + 5]]) pix(g, jx, jy, t >= 5 ? P.gold : P.chrome);
    R(g, 11, ty + 2, 4, 2, '#2e3038'); R(g, 18, ty + 2, 4, 2, '#2e3038'); R(g, 25, ty + 21, 3, 2, '#16121f'); pix(g, 26, ty + 21, P.neonLime);
    if (t >= 4) { R(g, 3, ty + 20, 4, 3, '#f4efe6'); R(g, 3, ty + 20, 4, 1, P.rose); }
  }, glow(g, o, W, H) {
    const t = T(o); if (t < 3) return; const ty = H - 34, lc = [P.neonCyan, P.neonViolet, P.neonPink][(o.v | 0) % 3], f = o.frame | 0;
    px.rrect(g, 7, ty + 6, 18, 13, px.rgba(lc, 0.4), 2); for (const [jx, jy] of [[8, ty + 8], [8, ty + 16], [23, ty + 8], [23, ty + 16]]) { pix(g, jx, jy, '#fff'); pix(g, jx + (jx < 16 ? 1 : -1), jy, lc); } pix(g, 26, ty + 21, P.neonLime);
    for (let k = 0; k < 6; k++) pix(g, 9 + Math.floor(rnd(k, f, 3) * 14), ty + 8 + Math.floor(rnd(k, f + 5, 4) * 9), '#e6ffff');
  }, light: (o, W, H) => (T(o) < 3 ? null : { x: 16, y: H - 22, r: 30, c: [P.neonCyan, P.neonViolet, P.neonPink][(o.v | 0) % 3] }) });

  D('treadmill', { w: 1, d: 2, rise: 12, label: 'Treadmill', draw(g, o, W, H) {
    const t = T(o), c = o.c || (t >= 4 ? '#1c1a24' : t === 1 ? '#77736b' : '#3a3a44'), m = t >= 5 ? P.gold : t >= 3 ? P.chrome : '#8f949c', yb = H;
    box(g, 2, yb, 12, 26, 4, c); const ty = yb - 4 - 26 + 1;
    R(g, 4, ty + 3, 8, 22, '#16121f'); for (let j = ty + 5; j < ty + 24; j += 3) R(g, 4, j, 8, 1, '#2a2833'); R(g, 4, ty + 3, 8, 1, '#3a3a44'); R(g, 3, ty + 1, 10, 2, dk(c, 0.1));
    if (t >= 3) { pix(g, 3, ty + 8, m); pix(g, 12, ty + 8, m); } if (t === 1) { R(g, 6, ty + 14, 4, 2, '#9aa0a6'); px.line(g, 5, ty + 20, 8, ty + 21, '#3a3a44'); }
    const by = ty + 2;                                                // uprights rise from the north end
    R(g, 3, by - 17, 1, 17, m); R(g, 12, by - 17, 1, 17, dk(m, 0.3)); R(g, 2, by - 12, 1, 12, m); R(g, 13, by - 12, 1, 12, dk(m, 0.3));
    R(g, 2, by - 12, 1, 1, lt(m, 0.4)); R(g, 2, by - 20, 12, 6, '#07060b'); R(g, 3, by - 19, 10, 4, c); R(g, 5, by - 19, 6, 3, '#16121f'); pix(g, 4, by - 17, P.red); pix(g, 11, by - 17, P.green);
    R(g, 3, by - 14, 10, 1, '#16121f'); if (t === 1) { R(g, 9, by - 19, 5, 3, '#8a3f2f'); R(g, 9, by - 19, 5, 1, '#a85a4a'); } if (t >= 5) R(g, 2, by - 21, 12, 1, P.gold);
    if (t >= 4) { R(g, 7, by - 22, 3, 2, '#16121f'); }
  }, glow(g, o, W, H) { const t = T(o); if (t === 1) return; const by = H - 4 - 26 + 3; R(g, 6, by - 19, 4, 2, t >= 4 ? P.neonCyan : P.neonLime); pix(g, 6 + ((o.frame | 0) % 3), by - 18, '#fff'); pix(g, 4, by - 17, P.neonRed); pix(g, 11, by - 17, P.neonLime); } });

  D('weight_bench', { w: 1, d: 2, rise: 10, label: 'Weight bench', draw(g, o, W, H) {
    const t = T(o), pad = o.c || (t === 1 ? '#5a4a3a' : t >= 5 ? '#1c1a24' : t === 4 ? '#7a2b3a' : '#2e3038'), m = t >= 5 ? P.gold : t >= 3 ? P.chrome : '#77736b', pl = t === 1 ? '#8d8a84' : t >= 4 ? '#16121f' : '#3a3a44', yb = H;
    R(g, 5, yb - 4, 6, 3, SH); R(g, 3, yb - 22, 10, 3, SH);
    for (const lx of [4, 11]) R(g, lx, yb - 4, 1, 4, dk(m, 0.2)); R(g, 4, yb - 1, 8, 1, dk(m, 0.35));
    box(g, 5, yb - 3, 6, 21, 4, pad); R(g, 6, yb - 27, 4, 1, lt(pad, 0.35)); if (t === 1) { R(g, 6, yb - 16, 4, 2, '#9aa0a6'); pix(g, 7, yb - 10, '#d9c9a0'); } if (t >= 4) for (let j = yb - 24; j < yb - 8; j += 4) R(g, 6, j, 4, 1, dk(pad, 0.3));
    const by = yb - 22;                                               // rack at the head end
    R(g, 2, by - 16, 2, 16, dk(m, 0.5)); R(g, 2, by - 16, 1, 16, m); R(g, 12, by - 16, 2, 16, dk(m, 0.5)); R(g, 12, by - 16, 1, 16, m); R(g, 1, by - 1, 4, 1, dk(m, 0.4)); R(g, 11, by - 1, 4, 1, dk(m, 0.4));
    R(g, 0, by - 14, 16, 1, lt(P.chrome, 0.2)); R(g, 0, by - 13, 16, 1, dk(P.chrome, 0.35));
    for (const [x, hh] of [[0, 7], [1, 5], [14, 5], [15, 7]]) { R(g, x, by - 14 - (hh >> 1) + 0, 1, hh, pl); pix(g, x, by - 14 - (hh >> 1), lt(pl, 0.3)); }
    if (t >= 4) { pix(g, 0, by - 13, t >= 5 ? P.gold : P.red); pix(g, 15, by - 13, t >= 5 ? P.gold : P.red); } if (t === 1) { pix(g, 1, by - 12, '#8a4a2a'); pix(g, 14, by - 15, '#8a4a2a'); }
    if (t >= 3) { R(g, 7, yb - 6, 2, 2, m); }
  } });

  D('punching_bag', { w: 1, d: 1, rise: 22, label: 'Punching bag', draw(g, o, W, H) {
    const t = T(o), c = o.c || ['', '#6b4a34', P.red, P.redD, '#1c1a24', '#1c1a24'][t], e = dk(c, 0.6), m = t >= 5 ? P.gold : '#2e3038';
    px.ellipse(g, 8, H - 2, 7, 2.4, SH); px.ellipse(g, 8, H - 3.5, 6.5, 3.2, '#07060b'); px.ellipse(g, 8, H - 4.5, 6.5, 3, '#16121f'); px.ellipse(g, 8, H - 5, 5.5, 2.2, '#2e3038'); R(g, 5, H - 6, 4, 1, '#55535f');
    R(g, 7, H - 9, 2, 5, m);
    R(g, 3, 4, 10, H - 13, e); R(g, 4, 3, 8, H - 11, e); R(g, 4, 4, 8, H - 13, c); R(g, 5, 4, 2, H - 13, lt(c, 0.22)); R(g, 10, 4, 2, H - 13, dk(c, 0.25)); R(g, 5, 3, 6, 1, lt(c, 0.3)); R(g, 5, H - 9, 6, 1, dk(c, 0.3));
    R(g, 4, 8, 8, 1, dk(c, 0.4)); R(g, 4, H - 14, 8, 1, dk(c, 0.4));
    if (t === 1) { R(g, 4, 13, 8, 3, '#9aa0a6'); R(g, 4, 13, 8, 1, '#c0c6cc'); R(g, 6, 20, 5, 2, '#9aa0a6'); pix(g, 9, 11, e); pix(g, 10, 12, e); }
    else if (t >= 4) { px.text(g, 'KO', 4, 12, t >= 5 ? P.gold : '#f4efe6', { sp: 1 }); if (t >= 5) { R(g, 4, 8, 8, 1, P.gold); R(g, 4, H - 14, 8, 1, P.goldD); } }
    else { R(g, 4, 12, 8, 4, '#f4efe6'); R(g, 5, 13, 6, 1, c); R(g, 5, 14, 4, 1, c); }
  } });

  D('yoga_mat', { w: 1, d: 2, flat: true, rise: 0, label: 'Yoga mat', draw(g, o, W, H) {
    const t = T(o), v = (o.v | 0) % 2, c = o.c || [P.violet, P.teal, P.pink, P.blue, P.lime][(t + (o.v | 0)) % 5], e = dk(c, 0.5), y0 = v ? 8 : 2;
    R(g, 3, y0, 10, H - 2 - y0, e); R(g, 4, y0 + 1, 8, H - 4 - y0, c); R(g, 4, y0 + 1, 1, H - 4 - y0, lt(c, 0.25)); for (let j = y0 + 3; j < H - 3; j += 2) px.dither(g, 5, j, 6, 1, dk(c, 0.14), 0.5);
    if (v) { R(g, 3, 3, 10, 6, e); R(g, 4, 4, 8, 4, lt(c, 0.12)); R(g, 4, 4, 8, 1, lt(c, 0.4)); pix(g, 12, 6, e); pix(g, 11, 6, dk(c, 0.3)); }
    if (t >= 3) { px.circle(g, 8, H - 8, 2, lt(c, 0.3)); pix(g, 8, H - 8, c); } if (t >= 5) { px.frame(g, 4, y0 + 1, 8, H - 4 - y0, P.goldD); }
    if (t === 1) { g.clearRect(11, H - 4, 2, 2); pix(g, 6, y0 + 9, e); pix(g, 7, y0 + 10, e); R(g, 8, H - 12, 3, 2, dk(c, 0.3)); }
  } });
})();
