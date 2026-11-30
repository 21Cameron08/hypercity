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
  const dcol = (o, dark) => { const t = T(o); return o.c || (dark ? (t >= 5 ? '#ece8ee' : '#2e3038') : t === 3 ? '#e6e2da' : WOOD[t]); };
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
    if (n === 2) return [{ x: 10, y: yb - 45, w: 3, h: 15 }, { x: 10, y: yb - 32, w: 3, h: 15 }];
    return [{ x: 10, y: yb - 42, w: 3, h: 22 }];
  }
  function pcDraw(n) {
    return rw(function (g, o, W, H) {
      const t = T(o), c = dcol(o, n === 2), s = deskBase(g, o, W, H, c), yb = H, bz = n === 2 ? '#16121f' : t === 1 ? '#cfc4ad' : t >= 5 ? '#e6e2da' : '#1c1a24', tw = n === 2 ? '#1c1a24' : t === 1 ? '#cfc4ad' : t >= 5 ? '#e6e2da' : '#2e3038';
      const ms = monRects(o, W, H, n);
      const tower = (x, y) => { box(g, x, y, 6, 5, 9, tw); if (n === 2) { R(g, x + 1, y - 8, 4, 6, '#0d0b16'); } else { R(g, x + 2, y - 7, 2, 1, dk(tw, 0.4)); pix(g, x + 2, y - 4, P.neonLime); if (t === 1) R(g, x + 1, y - 5, 4, 1, dk(tw, 0.3)); } };
      if (o.rot === 0) {
        for (const m of ms) { R(g, m.x + (m.w >> 1) - 1, m.y + m.h, 2, 2, dk(bz, 0.2)); R(g, m.x + (m.w >> 1) - 3, m.y + m.h + 2, 6, 1, bz); if (t === 1 && n === 1) { box(g, m.x - 1, m.y + m.h + 1, m.w + 2, 4, m.h + 1, bz); R(g, m.x + 1, m.y + 1, m.w - 2, m.h - 3, '#232a3d'); pix(g, m.x + m.w - 2, m.y + m.h - 1, P.neonLime); } else screen(g, m.x, m.y, m.w, m.h, bz); }
        tower(n === 2 ? 25 : 23, yb - 12);
        const kx = n === 2 ? 6 : 8; R(g, kx, yb - 14, 10, 3, n === 2 ? '#16121f' : t === 1 ? '#bdb29b' : '#3a3a44'); R(g, kx, yb - 14, 10, 1, n === 2 ? '#2e3038' : t === 1 ? '#e3d9c6' : '#5a5a66'); R(g, kx + 12, yb - 13, 2, 2, t >= 5 ? '#f4efe6' : '#2e3038');
        if (n === 2) { R(g, 2, yb - 14, 3, 3, '#16121f'); pix(g, 3, yb - 15, '#16121f'); R(g, 20, yb - 15, 4, 4, '#16121f'); }
        else if (t === 1) { R(g, 3, yb - 15, 3, 3, P.red); R(g, 3, yb - 15, 3, 1, P.bone); pix(g, 21, yb - 12, '#f4efe6'); }
        else if (t >= 4) { R(g, 2, yb - 15, 2, 4, t >= 5 ? P.gold : P.chrome); pix(g, 2, yb - 16, P.leaf); pix(g, 3, yb - 17, P.leaf); }
      } else if (o.rot === 3) {
        tower(n === 2 ? 1 : 2, yb - 12);
        for (const m of ms) { R(g, m.x, m.y, m.w, m.h, dk(bz, 0.5)); R(g, m.x + 1, m.y + 1, m.w - 2, m.h - 2, t === 1 && n === 1 ? dk(bz, 0.12) : '#2a2833'); R(g, m.x + 1, m.y + 1, m.w - 2, 1, '#3a3844'); pix(g, m.x + (m.w >> 1), m.y + (m.h >> 1), n === 2 ? P.neonPink : '#55535f'); R(g, m.x + (m.w >> 1) - 1, m.y + m.h, 2, 2, dk(bz, 0.3)); R(g, m.x + (m.w >> 1) - 3, m.y + m.h + 2, 6, 1, dk(bz, 0.2)); }
      } else {
        R(g, 5, yb - 33, 3, 9, n === 2 ? '#16121f' : t === 1 ? '#bdb29b' : '#3a3a44'); R(g, 5, yb - 33, 1, 9, n === 2 ? '#2e3038' : '#5a5a66'); R(g, 5, yb - 22, 2, 2, '#2e3038');
        for (const m of ms) { R(g, m.x, m.y, m.w, m.h, dk(bz, 0.5)); R(g, m.x + 1, m.y + 1, 1, m.h - 2, t === 1 && n === 1 ? bz : '#2a2833'); R(g, m.x, m.y + 1, 1, m.h - 2, '#232a3d'); R(g, m.x + 1, m.y + m.h, 1, 2, dk(bz, 0.3)); }
        tower(n === 2 ? 5 : 5, yb - 11);
      }
    });
  }
  function pcGlow(n) {
    return rw(function (g, o, W, H) {
      const ms = monRects(o, W, H, n), f = o.frame | 0, yb = H, rgb = [P.neonPink, P.neonCyan, P.neonLime, P.neonViolet];
      if (o.rot === 0) {
        ms.forEach((m, i) => screenGlow(g, m.x + 1, m.y + 1, m.w - 2, m.h - (T(o) === 1 && n === 1 ? 4 : 2), f + i, i + (o.v | 0)));
        if (n === 2) { for (let i = 0; i < 30; i++) pix(g, 1 + i, yb - 8, rgb[(((i >> 2) + f) % 4)]); R(g, 26, yb - 20, 4, 2, rgb[f % 4]); R(g, 26, yb - 17, 4, 2, rgb[(f + 1) % 4]); for (let i = 0; i < 10; i += 2) pix(g, 6 + i, yb - 13, rgb[((i >> 1) + f) % 4]); R(g, 20, yb - 15, 4, 1, rgb[(f + 2) % 4]); }
      } else if (o.rot === 3) { if (n === 2) { for (let i = 0; i < 30; i++) pix(g, 1 + i, yb - 8, rgb[(((i >> 2) + f) % 4)]); R(g, 2, yb - 20, 4, 2, rgb[f % 4]); R(g, 2, yb - 17, 4, 2, rgb[(f + 1) % 4]); ms.forEach((m) => pix(g, m.x + (m.w >> 1), m.y + (m.h >> 1), rgb[(f + 1) % 4])); } }
      else { ms.forEach((m, i) => { for (let j = 1; j < m.h - 1; j++) pix(g, m.x, m.y + j, [P.cyan, P.blue, P.pink][(j + f + i) % 3]); }); if (n === 2) { for (let j = 0; j < 27; j += 1) pix(g, 2, yb - 37 + j, rgb[(((j >> 2) + f) % 4)]); R(g, 6, yb - 19, 4, 2, rgb[f % 4]); R(g, 6, yb - 16, 4, 2, rgb[(f + 1) % 4]); } }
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
    R(g, 6, H - 19, 2, 1, '#16121f'); R(g, 3, H - 9, 4, 2, t >= 4 ? '#f4efe6' : '#2e3038'); pix(g, 3, H - 8, dk('#2e3038', 0.3)); pix(g, 5, H - 9, P.red);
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
