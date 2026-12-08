/* HYPERCITY — outdoor prop sprites: vegetation, street furniture, alley grit, construction,
   waterfront, estate dressing and small animals. Everything is drawn through HC.px and cached.

   HC.art.propDefs[kind] = {
     w, h            image size in px
     ax, ay          anchor: the image pixel that sits on the prop's world position (centre of the front
                     edge of its ground contact). Depth sorting uses this point.
     solid           null | {x, y, w, h}  collision box relative to the anchor (small: trunk / post / base)
     solids          optional extra boxes (same format) for multi-part props (metro entrance, gates)
     variants        n | [names]     frames, fps (fps 0 = state frames, the caller picks)
     anims           optional {name: [frameIdx...]} for animals / state props
     light           null | {x, y, r, c}  ground light pool relative to the anchor
     halo            null | {x, y, r, c}  small glare at the light source itself
     glow            true if a glow overlay exists
     shadow          null | {x, y, rx, ry} ground shadow ellipse hint relative to the anchor (not drawn in the sprite)
     tall            rises above 24px (renderer may fade it)      flat: lies on the ground (draw under everything)
     tile            px pitch at which the prop repeats horizontally (fences, hedges)
     seasonal        sprite differs per season       wires: [[x,y]...] power-line attach points (rel. to anchor)
     label }
   HC.art.prop(kind, o) -> { img, glow, frames, glows, def, light, halo }   (cached)
     o = { v (variant index or name), season 0..3, c, c2, district, text, lit, frame, state } */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, art = HC.art, P = px.PAL;
  const R = px.rect, X = px.pix, sh = px.shade, mix = px.mix, L = px.line, T = px.text;
  const INK = '#1a1426', SNOW = '#f2f5fa', SNOWD = '#c3d0e6';
  const defs = (art.propDefs = {});

  function D(kind, w, h, ax, ay, solid, o, draw, glow) {
    const d = Object.assign({
      kind, w, h, ax, ay, solid: solid ? { x: solid[0], y: solid[1], w: solid[2], h: solid[3] } : null,
      variants: 1, frames: 1, fps: 0, light: null, halo: null, glow: !!glow, tall: h > 24, flat: false, shadow: null,
      label: kind.replace(/_/g, ' ')
    }, o || {});
    if (d.solids) d.solids = d.solids.map((s) => ({ x: s[0], y: s[1], w: s[2], h: s[3] }));
    d.draw = draw; d.drawGlow = glow || null; defs[kind] = d; return d;
  }

  /* 1px dark outline around the silhouette, painted into the transparent neighbours */
  function outline(c, col) {
    const g = c.g, W = c.width, H = c.height, id = g.getImageData(0, 0, W, H), d = id.data, a = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] > 70 ? 1 : 0;
    const k = px.rgb(col || INK);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (a[i]) continue;
      if ((x > 0 && a[i - 1]) || (x < W - 1 && a[i + 1]) || (y > 0 && a[i - W]) || (y < H - 1 && a[i + W])) { d[i * 4] = k[0]; d[i * 4 + 1] = k[1]; d[i * 4 + 2] = k[2]; d[i * 4 + 3] = 232; }
    }
    g.putImageData(id, 0, 0);
  }

  const cache = new Map();
  art.prop = function (kind, o) {
    o = o || {};
    const def = defs[kind] || defs._missing;
    const names = Array.isArray(def.variants) ? def.variants : null, nv = names ? names.length : def.variants || 1;
    let v = o.v || 0; if (typeof v === 'string') { v = names ? names.indexOf(v) : 0; if (v < 0) v = 0; }
    v = (((v | 0) % nv) + nv) % nv;
    const season = def.seasonal ? (o.season == null ? 1 : o.season & 3) : 0;
    const dist = def.byDistrict ? o.district || 'downtown' : '';
    const key = kind + '|' + v + '|' + season + '|' + (o.c || '') + '|' + (o.c2 || '') + '|' + dist + '|' + (o.text || '') + '|' + (o.lit ? 1 : 0);
    let r = cache.get(key);
    if (!r) {
      const frames = [], glows = [], n = def.frames || 1;
      for (let f = 0; f < n; f++) {
        const oo = { v, vn: names ? names[v] : '', season, c: o.c, c2: o.c2, district: dist, text: o.text, lit: !!o.lit, frame: f, seed: (HC.strHash(kind) + v * 977) | 0 };
        const c = px.sprite(def.w, def.h, (g) => { try { def.draw(g, oo, def.w, def.h); } catch (e) { console.error('[prop:' + kind + ']', e); R(g, 0, 0, def.w, def.h, '#f0f'); } });
        if (def.ol !== false) outline(c);
        frames.push(c);
        if (def.drawGlow) glows.push(px.sprite(def.w, def.h, (g) => { try { def.drawGlow(g, oo, def.w, def.h); } catch (e) { console.error('[prop glow:' + kind + ']', e); } }));
      }
      const oo = { v, vn: names ? names[v] : '', season, c: o.c, c2: o.c2, district: dist };
      r = {
        img: frames[0], glow: glows[0] || null, frames, glows, def,
        light: typeof def.light === 'function' ? def.light(oo) : def.light,
        halo: typeof def.halo === 'function' ? def.halo(oo) : def.halo
      };
      cache.set(key, r);
    }
    let f = o.frame;
    if (f == null && o.state != null && def.states) f = Math.max(0, def.states.indexOf(o.state));
    if (f != null && r.frames.length > 1) { f = ((f | 0) % r.frames.length + r.frames.length) % r.frames.length; return Object.assign({}, r, { img: r.frames[f], glow: r.glows[f] || null }); }
    return r;
  };
  art.propKinds = () => Object.keys(defs).filter((k) => k[0] !== '_');
  D('_missing', 10, 12, 5, 11, null, {}, (g) => { px.box(g, 1, 1, 8, 10, '#5b4a6e', INK); T(g, '?', 4, 4, '#efe8d8'); });

  /* ---------------------------------------------------------------- helpers */
  const rp = px.ramp;
  /* vertical post with highlight / shade */
  function pole(g, x, y0, y1, c, w) { w = w || 2; R(g, x, y0, w, y1 - y0, c); R(g, x, y0, 1, y1 - y0, sh(c, 0.3)); if (w > 2) R(g, x + w - 1, y0, 1, y1 - y0, sh(c, -0.3)); }
  /* 3/4 box: lit top face (t px) over a front face (f px) */
  function box3(g, x, y, w, t, f, c) {
    R(g, x, y, w, t, sh(c, 0.2)); R(g, x, y, w, 1, sh(c, 0.42)); R(g, x, y + t, w, f, c); R(g, x, y + t, w, 1, sh(c, -0.14));
    R(g, x + w - 1, y + t, 1, f, sh(c, -0.26)); R(g, x, y + t + f - 1, w, 1, sh(c, -0.32));
  }
  function snow(g, x, y, w) { R(g, x, y, w, 1, SNOW); if (w > 2) R(g, x + 1, y + 1, w - 2, 1, SNOWD); }
  function fit(str, maxW, o) { str = String(str || ''); while (str.length && px.textW(str, o) > maxW) str = str.slice(0, -1); return str; }
  /* clumpy foliage mass */
  function blob(g, cx, cy, rx, ry, col, seed, n, hi) {
    const r = rp(col), rng = HC.RNG(seed | 0 || 7);
    px.ellipse(g, cx, cy, rx * 0.72, ry * 0.72, r[1]);
    n = n || Math.max(5, Math.round((rx * ry) / 13));
    const cs = [];
    for (let i = 0; i < n; i++) {
      const a = rng.f() * 6.283, d = Math.sqrt(rng.f()) * 0.68, rad = rng.fr(0.3, 0.46) * Math.min(rx, ry) + 1.6;
      cs.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, rad]);
    }
    cs.sort((a, b) => a[1] - b[1]);
    for (const c of cs) {
      px.circle(g, c[0], c[1], c[2], r[1]);
      px.circle(g, c[0] - 0.8, c[1] - 0.9, c[2] - 1.1, r[2]);
      px.circle(g, c[0] - c[2] * 0.32, c[1] - c[2] * 0.38, c[2] * 0.48, r[3]);
      X(g, Math.round(c[0] - c[2] * 0.4), Math.round(c[1] - c[2] * 0.5), hi || r[4]);
      X(g, Math.round(c[0] + c[2] * 0.3), Math.round(c[1] + c[2] * 0.45), r[0]);
    }
    /* leaf texture */
    for (let i = 0; i < n * 3; i++) {
      const a = rng.f() * 6.283, d = Math.sqrt(rng.f()) * 0.8, x = Math.round(cx + Math.cos(a) * d * rx), y = Math.round(cy + Math.sin(a) * d * ry);
      X(g, x, y, rng.chance(0.5) ? r[3] : r[1]);
    }
  }
  function trunk(g, x, yTop, yBase, w, c) {
    const r = rp(c || '#6b4a34');
    for (let y = yTop; y <= yBase; y++) {
      const t = (y - yTop) / (yBase - yTop || 1), ww = Math.round(w + t * t * 2), x0 = Math.round(x - ww / 2);
      R(g, x0, y, ww, 1, r[2]); X(g, x0, y, r[3]); X(g, x0 + ww - 1, y, r[1]); if (ww > 3 && (y * 7 + x) % 4 === 0) X(g, x0 + 1 + (y % 2), y, r[1]);
    }
    X(g, Math.round(x - w / 2) - 2, yBase, r[1]); X(g, Math.round(x + w / 2) + 1, yBase, r[0]);
  }
  function bare(g, x, y, len, ang, rng, depth, c, snowy) {
    const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
    L(g, x, y, x1, y1, c); if (depth > 1) L(g, x + 1, y, x1 + 1, y1, sh(c, -0.25));
    if (snowy && depth < 3) { const mx = (x + x1) / 2, my = (y + y1) / 2; X(g, mx, my - 1, SNOW); X(g, x1, y1 - 1, SNOW); if (rng.chance(0.5)) X(g, mx + 1, my - 1, SNOWD); }
    if (depth > 0) {
      bare(g, x1, y1, len * rng.fr(0.6, 0.78), ang - rng.fr(0.35, 0.75), rng, depth - 1, c, snowy);
      bare(g, x1, y1, len * rng.fr(0.6, 0.78), ang + rng.fr(0.35, 0.75), rng, depth - 1, c, snowy);
      if (depth > 1 && rng.chance(0.6)) bare(g, x1, y1, len * 0.6, ang + rng.fr(-0.2, 0.2), rng, depth - 1, c, snowy);
    }
  }
  function grate(g, cx, by) { R(g, cx - 7, by - 2, 14, 5, '#47454f'); R(g, cx - 6, by - 1, 12, 3, '#2e2c36'); for (let i = -5; i < 6; i += 2) X(g, cx + i, by, '#5a5864'); }
  function litter(g, cx, by, col, rng, n) { for (let i = 0; i < n; i++) X(g, cx + rng.r(-14, 14), by + rng.r(-2, 2), rng.chance(0.5) ? col : sh(col, -0.2)); }
  const LEAF = {
    plane: ['#93cc5c', '#4f9a52', '#c9a23a'], maple: ['#a2d466', '#3f8a48', '#d1523a'], gingko: ['#bfdc6c', '#7fb84a', '#f0c23a'],
    cherry: ['#f3a6c8', '#5a9a4a', '#c7703a'], elm: ['#86c060', '#3a7a44', '#b8862e'], oak: ['#7fbf58', '#3f7a40', '#b5722e'],
    bush: ['#86c45a', '#4a8f48', '#a8843a'], hedge: ['#6aa84f', '#3f7a40', '#5c7a3a']
  };
  const BARK = { plane: '#8a7a66', maple: '#5e4332', gingko: '#6f5a44', cherry: '#4f3530', elm: '#6b4a34', oak: '#5a4030' };
  const leaf = (sp, s) => LEAF[sp][Math.min(s, 2)];

  /* ---------------------------------------------------------------- vegetation */
  const TS = { plane: [16, 13, 21], maple: [14, 15, 22], gingko: [10, 18, 23], cherry: [17, 11, 24], elm: [15, 13, 19] };
  D('tree_street', 40, 60, 20, 56, [-3, -3, 6, 4], { variants: ['plane', 'maple', 'gingko', 'cherry', 'elm'], seasonal: true, shadow: { x: 5, y: 1, rx: 14, ry: 5 }, label: 'street tree' }, (g, o) => {
    const sp = o.vn, [rx, ry, cy] = TS[sp], rng = HC.RNG(o.seed + 3), bk = BARK[sp];
    grate(g, 20, 56);
    if (o.season === 3) {
      trunk(g, 20, cy + 6, 56, 3, bk);
      const c = sh(bk, -0.1);
      bare(g, 20, cy + 8, ry * 0.75, -1.57, rng, 3, c, true); bare(g, 19, cy + 12, ry * 0.7, -2.45, rng, 2, c, true); bare(g, 20, cy + 12, ry * 0.7, -0.7, rng, 2, c, true);
      R(g, 15, 54, 4, 1, SNOW); R(g, 22, 55, 3, 1, SNOW);
      return;
    }
    trunk(g, 20, cy + ry - 5, 56, sp === 'gingko' ? 2 : 3, bk);
    if (sp === 'plane') { X(g, 20, 44, '#b5a892'); X(g, 19, 49, '#b5a892'); X(g, 21, 40, '#b5a892'); }
    const col = leaf(sp, o.season);
    if (sp === 'gingko') { blob(g, 20, cy + 6, rx, ry * 0.62, col, o.seed, 6); blob(g, 20, cy - 5, rx * 0.72, ry * 0.5, col, o.seed + 1, 5); }
    else if (sp === 'elm') { blob(g, 13, cy + 2, rx * 0.6, ry * 0.7, col, o.seed, 5); blob(g, 27, cy + 2, rx * 0.6, ry * 0.7, col, o.seed + 1, 5); blob(g, 20, cy - 3, rx * 0.75, ry * 0.7, col, o.seed + 2, 6); }
    else blob(g, 20, cy, rx, ry, col, o.seed);
    if (sp === 'cherry' && o.season === 0) { for (let i = 0; i < 26; i++) X(g, 20 + rng.r(-15, 15), cy + rng.r(-9, 9), rng.chance(0.5) ? '#fff0f6' : '#e77fae'); litter(g, 20, 56, '#f3a6c8', rng, 9); }
    if (sp === 'maple' && o.season === 2) for (let i = 0; i < 14; i++) X(g, 20 + rng.r(-11, 11), cy + rng.r(-11, 11), '#f0903a');
    if (o.season === 2) litter(g, 20, 56, col, rng, 8);
    if (o.season === 0 && sp !== 'cherry') for (let i = 0; i < 7; i++) X(g, 20 + rng.r(-10, 10), cy + rng.r(-9, 8), '#f4f6d8');
  });
  D('tree_palm', 44, 66, 22, 63, [-2, -3, 5, 4], { seasonal: true, shadow: { x: 6, y: 1, rx: 13, ry: 4 }, label: 'palm' }, (g, o) => {
    const tr = rp('#a08462');
    for (let y = 22; y <= 63; y++) { const t = (63 - y) / 41, x = Math.round(22 + Math.sin(t * 1.6) * 5 - 5 * t * t), w = y > 56 ? 4 : 3; R(g, x - 1, y, w, 1, y % 3 === 0 ? tr[1] : tr[2]); X(g, x - 1, y, tr[3]); X(g, x + w - 2, y, tr[1]); }
    const cx = 21, cy = 21, lf = o.season === 3 ? '#4f8a50' : o.season === 2 ? '#6a9a48' : o.season === 0 ? '#5cb060' : '#4fa055', r = rp(lf);
    /* fronds: tip offset from the crown; back fronds first, drooping front fronds last */
    const fr = [[-19, -3, 0], [19, -4, 0], [-13, -13, 0], [13, -14, 0], [-3, -18, 0], [5, -17, 1], [-17, 8, 1], [18, 7, 1], [-9, 13, 1], [10, 13, 1]];
    fr.forEach(([tx, ty, front], k) => {
      const mx = tx * 0.5, my = Math.min(ty, 0) * 0.6 - 7, n = 22;
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t, x = Math.round(cx + 2 * u * t * mx + t * t * tx), y = Math.round(cy + 2 * u * t * my + t * t * ty);
        const len = Math.round(1 + Math.sin(t * 3.1) * (front ? 4 : 3)), side = tx < 0 ? -1 : 1;
        if (i > 1) for (let j = 1; j <= len; j++) X(g, x + (i % 2 ? 0 : side) * (j > 2 ? 1 : 0), y + j, j === len ? r[0] : (i + k) % 2 ? r[1] : r[2]);
        X(g, x, y, front ? r[3] : r[2]); if (i % 3 === 0) X(g, x, y - 1, r[front ? 4 : 3]);
      }
    });
    px.circle(g, cx, cy, 2.6, r[1]); X(g, cx - 1, cy - 1, r[3]); px.circle(g, cx - 2, cy + 3, 1.4, '#8a5a30'); px.circle(g, cx + 2, cy + 3, 1.4, '#6b4526'); X(g, cx - 2, cy + 2, '#b8824a');
  });
  D('tree_pine', 28, 60, 14, 57, [-2, -3, 5, 4], { seasonal: true, shadow: { x: 4, y: 1, rx: 10, ry: 4 }, label: 'pine' }, (g, o) => {
    trunk(g, 14, 46, 57, 3, '#5a4030');
    const r = rp(o.season === 0 ? '#3f8a55' : '#2f6b47');
    for (let t = 0; t < 5; t++) {
      const top = 3 + t * 9, hh = 15, hw = 5 + t * 2;
      for (let y = 0; y < hh; y++) { const w = Math.round((y / hh) * hw) + 1, yy = top + y; R(g, 14 - w, yy, w * 2, 1, r[2]); R(g, 14 - w, yy, Math.max(1, w >> 1), 1, r[3]); R(g, 14 + (w >> 1), yy, w - (w >> 1), 1, r[1]); }
      for (let x = -hw; x < hw; x += 2) X(g, 14 + x, top + hh - 1 + ((x + t) & 1), r[0]);
      if (o.season === 3) { snow(g, 14 - Math.round(hw * 0.5), top + 6, Math.round(hw * 0.9)); X(g, 13, top + 1, SNOW); X(g, 14, top, SNOW); }
    }
  });
  D('tree_big', 68, 80, 34, 76, [-5, -5, 10, 6], { seasonal: true, shadow: { x: 8, y: 2, rx: 26, ry: 8 }, label: 'park oak' }, (g, o) => {
    const rng = HC.RNG(o.seed + 11), bk = BARK.oak;
    if (o.season === 3) {
      trunk(g, 34, 34, 76, 6, bk); const c = sh(bk, -0.1);
      bare(g, 34, 38, 16, -1.57, rng, 4, c, true); bare(g, 32, 44, 16, -2.6, rng, 3, c, true); bare(g, 36, 44, 16, -0.55, rng, 3, c, true); bare(g, 33, 40, 14, -2.1, rng, 3, c, true); bare(g, 35, 40, 14, -1.0, rng, 3, c, true);
      R(g, 24, 75, 8, 1, SNOW); R(g, 38, 76, 6, 1, SNOW); return;
    }
    trunk(g, 34, 44, 76, 6, bk); L(g, 31, 50, 24, 42, bk); L(g, 37, 50, 45, 42, sh(bk, -0.2)); X(g, 33, 60, sh(bk, -0.4)); X(g, 34, 61, sh(bk, -0.4));
    const col = leaf('oak', o.season);
    blob(g, 18, 34, 15, 13, col, o.seed, 8); blob(g, 50, 34, 15, 13, col, o.seed + 1, 8); blob(g, 34, 24, 22, 17, col, o.seed + 2, 14); blob(g, 34, 38, 14, 8, sh(col, -0.12), o.seed + 3, 6);
    if (o.season === 2) litter(g, 34, 76, col, rng, 16);
    if (o.season === 0) for (let i = 0; i < 12; i++) X(g, 34 + rng.r(-24, 24), 26 + rng.r(-14, 14), '#f4f6d8');
  });
  D('tree_topiary', 16, 38, 8, 36, [-4, -4, 8, 5], { variants: ['spiral', 'ball', 'cone'], seasonal: true, shadow: { x: 2, y: 0, rx: 6, ry: 2 }, label: 'topiary' }, (g, o) => {
    box3(g, 3, 29, 10, 2, 6, '#c9b9a0'); R(g, 4, 30, 8, 1, '#4a3226'); R(g, 3, 32, 10, 1, '#e3d9c6'); pole(g, 7, 12, 30, '#5a4030');
    const col = o.season === 0 ? '#58a556' : '#3f7a40', r = rp(col), sn = o.season === 3;
    if (o.vn === 'ball') { blob(g, 8, 20, 6, 6, col, o.seed, 5); blob(g, 8, 8, 5, 5, col, o.seed + 1, 4); if (sn) { snow(g, 5, 3, 6); snow(g, 4, 14, 7); } }
    else if (o.vn === 'cone') { for (let y = 2; y < 28; y++) { const w = Math.round(1 + (y - 2) * 0.22); R(g, 8 - w, y, w * 2, 1, r[2]); R(g, 8 - w, y, Math.max(1, w - 1), 1, r[3]); X(g, 8 + w - 1, y, r[1]); if (y % 3 === 0) X(g, 8 - w + 2 + (y % 4), y, r[1]); } if (sn) { X(g, 7, 2, SNOW); X(g, 8, 2, SNOW); snow(g, 5, 12, 4); snow(g, 4, 21, 5); } }
    else { for (let k = 0; k < 4; k++) { const cy = 6 + k * 6, w = 3 + k; px.ellipse(g, 8, cy, w, 2.6, r[1]); px.ellipse(g, 7.5, cy - 0.6, w - 0.8, 1.8, r[2]); R(g, 8 - w + 1, cy - 2, Math.max(2, w - 1), 1, r[3]); if (sn) R(g, 8 - w + 1, cy - 3, w, 1, SNOW); } }
  });
  D('bush', 20, 16, 10, 14, [-6, -4, 12, 4], { variants: ['round', 'wide', 'berry'], seasonal: true, shadow: { x: 2, y: 0, rx: 8, ry: 2 }, label: 'bush' }, (g, o) => {
    const rng = HC.RNG(o.seed);
    if (o.season === 3) { const c = '#5e4a3a'; for (let i = -2; i <= 2; i++) bare(g, 10 + i, 14, 5, -1.57 + i * 0.4, rng, 1, c, true); snow(g, 5, 6, 9); R(g, 4, 14, 12, 1, SNOWD); return; }
    const col = o.vn === 'berry' && o.season === 2 ? '#8a6a3a' : leaf('bush', o.season);
    if (o.vn === 'wide') { blob(g, 6, 9, 5, 4.5, col, o.seed, 4); blob(g, 14, 9, 5, 4.5, col, o.seed + 1, 4); blob(g, 10, 7, 6, 5, col, o.seed + 2, 4); }
    else blob(g, 10, 8, 7.5, 6, col, o.seed, 6);
    if (o.vn === 'berry') for (let i = 0; i < 7; i++) X(g, 10 + rng.r(-6, 6), 8 + rng.r(-4, 4), o.season === 0 ? '#fff4d6' : P.red);
    if (o.vn === 'round' && o.season === 0) for (let i = 0; i < 5; i++) X(g, 10 + rng.r(-6, 6), 8 + rng.r(-4, 3), '#f6d960');
  });
  function hedgeSeg(g, o, W, H, face) {
    const col = o.season === 3 ? '#44704a' : leaf('hedge', o.season), r = rp(col), rng = HC.RNG(o.seed + 5), top = 6;
    R(g, 0, 1, W, top, r[3]); R(g, 0, top + 1, W, face, r[2]); R(g, 0, top + 1, W, 1, r[1]); R(g, 0, H - 2, W, 1, r[0]);
    for (let i = 0; i < W * (top + face) * 0.22; i++) { const x = rng.i(W), y = 1 + rng.i(top + face); X(g, x, y, y <= top ? (rng.chance(0.5) ? r[4] : r[2]) : rng.chance(0.5) ? r[1] : r[3]); }
    for (let x = 0; x < W; x++) if (HC.rand01(x, 3, o.seed) < 0.45) X(g, x, 0, x % 3 ? r[3] : r[2]);
    if (o.vn === 'flowering' && o.season < 2) for (let i = 0; i < 7; i++) { const x = rng.i(W), y = 1 + rng.i(top + face - 1); X(g, x, y, o.season === 0 ? '#ffd6ea' : '#f0a0b4'); if (rng.chance(0.4)) X(g, x + 1, y, '#fff'); }
    if (o.season === 3) { R(g, 0, 0, W, 2, SNOW); for (let x = 0; x < W; x += 3) X(g, x + 1, 2, SNOW); R(g, 0, 3, W, 1, SNOWD); }
  }
  D('hedge', 16, 15, 8, 14, [-8, -5, 16, 5], { variants: ['plain', 'flowering'], seasonal: true, tile: 16, label: 'hedge' }, (g, o, W, H) => hedgeSeg(g, o, W, H, 7));
  D('hedge_tall', 16, 32, 8, 31, [-8, -5, 16, 5], { variants: ['plain', 'flowering'], seasonal: true, tile: 16, tall: true, label: 'privacy hedge' }, (g, o, W, H) => hedgeSeg(g, o, W, H, 24));
  D('flowerbed', 26, 13, 13, 12, null, { variants: ['red', 'yellow', 'violet'], seasonal: true, flat: true, label: 'flowerbed' }, (g, o) => {
    const rng = HC.RNG(o.seed + 2), fc = [[P.red, '#ff8a8a'], [P.yellow, '#fff2a0'], [P.violet, '#d8b8ff']][o.v];
    px.rrect(g, 1, 2, 24, 10, '#8a8478', 1); R(g, 2, 3, 22, 8, '#4a3226'); px.speckle(g, 2, 3, 22, 8, '#5e4332', 0.3, 4);
    if (o.season === 3) { px.speckle(g, 2, 3, 22, 8, SNOW, 0.55, 9); R(g, 3, 3, 18, 2, SNOW); return; }
    const n = o.season === 2 ? 7 : 16;
    for (let i = 0; i < 24; i++) X(g, 2 + rng.i(22), 3 + rng.i(8), rng.chance(0.5) ? '#4f9a52' : '#6fb84f');
    for (let i = 0; i < n; i++) { const x = 3 + rng.i(20), y = 3 + rng.i(7), c = o.season === 2 ? '#d98a3a' : fc[0]; X(g, x, y, c); X(g, x + 1, y, o.season === 2 ? '#b5722e' : fc[1]); if (o.season === 0 && rng.chance(0.5)) X(g, x, y - 1, fc[1]); }
  });
  D('planter', 26, 22, 13, 20, [-12, -7, 24, 7], { variants: ['concrete', 'steel'], seasonal: true, shadow: { x: 2, y: 0, rx: 12, ry: 2 }, label: 'planter' }, (g, o) => {
    const steel = o.vn === 'steel', c = steel ? '#5a6474' : '#a8a49c';
    box3(g, 1, 10, 24, 3, 8, c); R(g, 2, 11, 22, 2, '#3a2a20');
    if (steel) { R(g, 1, 15, 24, 1, '#8a96a8'); X(g, 3, 17, '#b8c4d0'); X(g, 22, 17, '#b8c4d0'); } else px.speckle(g, 1, 13, 24, 8, '#8f8b83', 0.14, 3);
    if (o.season === 3) { snow(g, 2, 10, 22); bare(g, 8, 11, 5, -1.4, HC.RNG(3), 1, '#5e4a3a', true); bare(g, 17, 11, 5, -1.7, HC.RNG(5), 1, '#5e4a3a', true); return; }
    const col = leaf('bush', o.season);
    blob(g, 8, 8, 5.5, 5, col, o.seed, 4); blob(g, 18, 8, 5.5, 5, col, o.seed + 1, 4); blob(g, 13, 6, 5, 5, steel ? sh(col, -0.1) : col, o.seed + 2, 4);
    if (o.season === 0 || !steel) { const rng = HC.RNG(o.seed + 9); for (let i = 0; i < 6; i++) X(g, 4 + rng.i(18), 4 + rng.i(7), steel ? '#fff' : P.pink); }
  });
  D('grass_tuft', 9, 7, 4, 6, null, { variants: 3, seasonal: true, ol: false, flat: true, label: 'grass tuft' }, (g, o) => {
    const c = ['#7cc05a', '#5a9a4a', '#a8a050', '#9fb0a0'][o.season], d = sh(c, -0.25), rng = HC.RNG(o.seed);
    for (let i = 0; i < 5 + o.v; i++) { const x = 1 + rng.i(7), hh = 2 + rng.i(4); L(g, x, 6, x + rng.r(-1, 1), 6 - hh, rng.chance(0.5) ? c : d); }
    if (o.v === 2 && o.season < 2) X(g, 4, 1, '#fff4a0');
  });
  D('reeds', 14, 20, 7, 19, null, { variants: 2, seasonal: true, ol: false, label: 'reeds' }, (g, o) => {
    const c = ['#7cb05a', '#5a8a4a', '#b09a50', '#a09a80'][o.season], rng = HC.RNG(o.seed);
    for (let i = 0; i < 8; i++) { const x = 2 + rng.i(10), hh = 9 + rng.i(9); L(g, x, 19, x + rng.r(-2, 2), 19 - hh, i % 2 ? c : sh(c, -0.25)); if (i % 3 === 0) R(g, x + rng.r(-1, 1), 19 - hh - 2, 1, 4, '#5e4332'); }
  });
  D('lily_pad', 11, 7, 5, 4, null, { variants: ['pad', 'flower'], ol: false, flat: true, label: 'lily pad' }, (g, o) => {
    px.ellipse(g, 5, 4, 4.5, 2.5, '#3f8a55'); px.ellipse(g, 4.5, 3.5, 3.2, 1.6, '#5aa868'); L(g, 5, 4, 9, 2, '#2a6f9e'); X(g, 3, 3, '#8ed6b8');
    if (o.vn === 'flower') { X(g, 6, 2, '#fff'); X(g, 5, 2, P.rose); X(g, 7, 2, P.rose); X(g, 6, 1, P.rose); X(g, 6, 3, P.yellow); }
  });
  D('garden_gnome', 8, 13, 4, 12, [-2, -2, 4, 2], { variants: 2, label: 'garden gnome' }, (g, o) => {
    const hat = o.v ? P.blue : P.red;
    X(g, 4, 0, hat); R(g, 3, 1, 2, 2, hat); R(g, 2, 3, 4, 2, hat); X(g, 3, 1, sh(hat, 0.3)); R(g, 2, 5, 4, 2, P.skin[0]); R(g, 2, 6, 4, 3, '#f4efe6'); X(g, 3, 5, INK); X(g, 5, 5, INK);
    R(g, 1, 8, 6, 3, o.v ? P.red : P.blue); R(g, 2, 11, 2, 1, '#4a3226'); R(g, 4, 11, 2, 1, '#4a3226'); X(g, 3, 9, P.gold);
  });
  D('vine_trellis', 16, 34, 8, 33, [-8, -3, 16, 3], { seasonal: true, tile: 16, tall: true, label: 'vine trellis' }, (g, o) => {
    const w = '#b08a58', d = sh(w, -0.3), stem = '#5e4a3a';
    for (let i = -32; i < 32; i += 8) { L(g, i, 3, i + 29, 32, w); L(g, i + 29, 3, i, 32, d); }
    R(g, 0, 2, 16, 1, w); R(g, 0, 32, 16, 1, d); R(g, 0, 2, 1, 31, w); R(g, 1, 2, 1, 31, d);
    L(g, 6, 32, 8, 22, stem); L(g, 8, 22, 5, 12, stem); L(g, 8, 22, 12, 16, stem);
    if (o.season === 3) { L(g, 5, 12, 9, 5, stem); L(g, 12, 16, 14, 9, stem); R(g, 0, 1, 16, 1, SNOW); for (const [x, y] of [[5, 11], [9, 4], [13, 8], [8, 21], [3, 18], [12, 26]]) X(g, x, y, SNOW); return; }
    const col = ['#7cc05a', '#3f8a48', '#b5522e'][o.season], rng = HC.RNG(o.seed + 4);
    blob(g, 5, 9, 6, 5.5, col, o.seed, 5); blob(g, 12, 17, 5, 6, col, o.seed + 1, 5); blob(g, 4, 25, 5, 5, col, o.seed + 2, 4); blob(g, 13, 29, 3.5, 3, col, o.seed + 3, 3);
    if (o.season < 2) for (let i = 0; i < 7; i++) { const c = [[5, 9], [12, 17], [4, 25]][i % 3]; X(g, c[0] + rng.r(-4, 4), c[1] + rng.r(-4, 4), o.season ? '#c58cff' : '#fff0f6'); }
  });

  /* ---------------------------------------------------------------- street furniture */
  const LAMPC = { downtown: '#dfeaff', oldtown: '#ffc880', ent: '#ff9ad0', industrial: '#ffb060', intl: '#ffd27a', waterfront: '#fff0c8', hills: '#fff6da', suburb: '#ffe9c0', yards: '#ffc070' };
  const LAMPH = { downtown: [22, 7], oldtown: [14, 9], ent: [14, 8], industrial: [22, 9], intl: [20, 15], waterfront: [14, 7], hills: [14, 10], suburb: [14, 9], yards: [22, 9] };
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
    } else if (d === 'industrial' || d === 'yards') {
      const c = '#6b4a34';
      if (!lit) { pole(g, 12, 3, 47, c, 3); R(g, 11, 45, 5, 2, sh(c, -0.2)); for (let y = 8; y < 44; y += 9) X(g, 13, y, sh(c, -0.4)); L(g, 14, 9, 21, 6, '#6d7a8c'); L(g, 14, 12, 19, 8, '#465063'); R(g, 19, 5, 7, 3, '#6d7a8c'); R(g, 19, 5, 7, 1, '#9aa6b6'); R(g, 10, 19, 7, 7, '#e3d9c6'); R(g, 11, 20, 5, 2, P.red); R(g, 11, 23, 5, 1, '#3b3a45'); R(g, 11, 24, 3, 1, '#3b3a45'); R(g, 11, 30, 5, 1, '#8a8a90'); }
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
    R(g, 2, 6, 9, 3, r[0]); R(g, 3, 6, 7, 1, '#16121f'); R(g, 5, 8, 3, 1, r[4]); R(g, 3, 11, 7, 4, '#e3d9c6'); L(g, 3, 11, 6, 13, r[1]); L(g, 9, 11, 6, 13, r[1]); R(g, 1, 16, 11, 1, r[0]);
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
    R(g, 35, 14, 4, 9, lit ? '#ffffff' : '#f4efe6'); R(g, 35, 16, 4, 3, lit ? '#fff4a0' : '#f6d960'); R(g, 35, 13, 4, 1, '#c9d0d8'); X(g, 36, 17, ad); X(g, 37, 16, ad); X(g, 37, 18, ad); R(g, 33, 24, 8, 1, '#fff'); R(g, 34, 26, 6, 1, lit ? '#fff' : sh(ad, 0.4));
    if (lit) R(g, 4, 9, 24, 1, '#eaf4ff');
  }
  D('bus_shelter', 46, 36, 23, 34, [-21, -9, 42, 3], { label: 'bus shelter', tall: true, light: { x: 0, y: -2, r: 26, c: '#dfeaff' }, shadow: { x: 2, y: 0, rx: 22, ry: 3 }, sampleText: 'ZAP!' }, (g, o) => shelter(g, o, false), (g, o) => shelter(g, o, true));
  D('bus_stop_sign', 12, 32, 6, 30, [-1, -2, 3, 2], { label: 'bus stop sign' }, (g, o) => {
    pole(g, 5, 10, 30, '#8a96a8', 2); R(g, 4, 29, 4, 1, '#5a6474'); px.rrect(g, 1, 1, 10, 10, '#f4efe6', 1); px.rrect(g, 2, 2, 8, 8, '#2b4a86', 1); R(g, 3, 4, 6, 3, '#f4efe6'); R(g, 3, 5, 6, 1, '#8ab6e6'); X(g, 4, 8, '#f4efe6'); X(g, 7, 8, '#f4efe6');
    R(g, 3, 13, 6, 6, '#e3d9c6'); R(g, 4, 14, 4, 1, '#3b3a45'); R(g, 4, 16, 3, 1, '#3b3a45'); X(g, 4, 17, P.red);
  });
  function bike(g, x, y, c) {
    const ring = (cx) => { for (let a = 0; a < 6.283; a += 0.35) X(g, Math.round(cx + Math.cos(a) * 3), Math.round(y + 7 + Math.sin(a) * 3), '#16121f'); X(g, cx, y + 7, '#8a96a8'); };
    ring(x + 3); ring(x + 12);
    L(g, x + 3, y + 7, x + 6, y + 3, c); L(g, x + 6, y + 3, x + 11, y + 3, c); L(g, x + 11, y + 2, x + 12, y + 7, c); L(g, x + 6, y + 3, x + 8, y + 7, c); L(g, x + 8, y + 7, x + 11, y + 3, sh(c, -0.25)); L(g, x + 3, y + 7, x + 8, y + 7, sh(c, -0.25));
    R(g, x + 4, y + 2, 4, 1, '#16121f'); R(g, x + 10, y + 1, 3, 1, '#16121f'); X(g, x + 8, y + 7, '#c9d0d8');
  }
  D('bike_rack', 34, 20, 17, 18, [-15, -3, 30, 3], { variants: ['empty', 'bikes'], ol: false, label: 'bike rack' }, (g, o) => {
    const s = '#b8c4d0', d = '#5a6474', bikes = o.vn === 'bikes';
    R(g, 1, 17, 32, 1, 'rgba(20,12,38,0.35)');
    for (let i = 0; i < 4; i++) { const x = 3 + i * 8; R(g, x, 9, 1, 8, s); R(g, x + 4, 9, 1, 8, d); R(g, x + 1, 8, 3, 1, s); X(g, x, 8, d); X(g, x + 4, 8, d); X(g, x - 1, 16, INK); X(g, x + 5, 16, INK); }
    R(g, 2, 16, 30, 1, d);
    if (bikes) { bike(g, 1, 6, P.red); bike(g, 18, 7, P.teal); }
  });
  D('newspaper_box', 34, 19, 17, 17, [-15, -4, 30, 4], { label: 'newspaper boxes', shadow: { x: 1, y: 0, rx: 15, ry: 2 } }, (g) => {
    [[P.red, 'VL'], ['#2b4a86', 'V6'], [P.amber, 'FR']].forEach(([c, t], i) => {
      const x = 2 + i * 10, r = rp(c);
      R(g, x + 1, 14, 1, 3, INK); R(g, x + 7, 14, 1, 3, INK); R(g, x, 2, 9, 12, r[2]); R(g, x, 2, 9, 2, r[3]); R(g, x, 2, 1, 12, r[3]); R(g, x + 8, 3, 1, 11, r[1]);
      R(g, x + 1, 5, 7, 5, '#16121f'); R(g, x + 2, 6, 5, 4, '#f4efe6'); R(g, x + 2, 6, 5, 1, '#3b3a45'); R(g, x + 3, 8, 3, 1, '#8a8a90'); R(g, x + 1, 11, 5, 2, '#f4efe6'); R(g, x + 2, 12, 3, 1, r[0]); X(g, x + 7, 11, '#c9d0d8'); X(g, x + 7, 12, INK);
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
    if (!lit) { R(g, 1, 8, 14, 18, r[2]); R(g, 1, 8, 1, 18, r[3]); R(g, 14, 8, 1, 18, r[1]); R(g, 0, 25, 16, 2, r[0]); R(g, 1, 1, 14, 7, r[1]); R(g, 1, 1, 14, 1, r[3]); R(g, 3, 17, 10, 4, '#c9d0d8'); for (let y = 18; y < 20; y++) for (let x = 4; x < 10; x += 2) X(g, x, y, '#465063'); R(g, 11, 18, 1, 2, P.green); R(g, 3, 22, 10, 1, INK); R(g, 4, 23, 6, 1, '#f4efe6'); }
    R(g, 2, 2, 12, 5, lit ? '#fff6c8' : '#e3d9c6'); T(g, 'ATM', 3, 2, r[0]);
    R(g, 3, 9, 10, 7, lit ? '#8af0ff' : '#3fb6c2'); R(g, 4, 10, 5, 1, '#fff'); R(g, 4, 12, 7, 1, lit ? '#fff' : '#bfeff4'); R(g, 4, 14, 3, 1, lit ? '#fff' : '#bfeff4');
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
  /* headline that word-wraps / steps down in scale until it fits (wA x hA box centred on cx, top y0); returns height used */
  function headline(g, txt, cx, y0, wA, hA, col, shc) {
    const words = String(txt).split(' ');
    const split = (o2) => { let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(px.textW(a, o2), px.textW(b, o2)); if (m <= wA && (!best || m < best[2])) best = [a, b, m]; } return best; };
    for (const sc of [2, 1]) {
      const o2 = { scale: sc, shadow: sc === 1 ? shc : null }, lh = 5 * sc, gap = sc === 2 ? 2 : 2;
      if (px.textW(txt, o2) <= wA && hA >= lh) { px.textC(g, txt, cx, y0 + Math.floor((hA - lh) / 2), col, o2); return lh; }
      const sp = hA >= lh * 2 + gap - 1 ? split(o2) : null;
      if (sp) { const y = y0 + Math.floor((hA - lh * 2 - gap) / 2); px.textC(g, sp[0], cx, y, col, o2); px.textC(g, sp[1], cx, y + lh + gap, col, o2); return lh * 2 + gap; }
    }
    px.textC(g, fit(txt, wA), cx, y0 + Math.floor((hA - 5) / 2), col, { shadow: shc }); return 5;
  }
  function bboard(g, o, lit) {
    const c = o.c || '#d1423f', c2 = o.c2 || '#f6d960', parts = String(o.text || 'BUN BARON').split('|'), dk = sh(c, -0.5);
    if (!lit) { pole(g, 8, 28, 44, '#5a6474', 3); pole(g, 41, 28, 44, '#5a6474', 3); L(g, 10, 30, 20, 40, '#465063'); L(g, 42, 30, 32, 40, '#465063'); R(g, 0, 1, 52, 28, '#2c2a33'); R(g, 0, 1, 52, 1, '#5a5866'); R(g, 2, 29, 48, 2, '#465063'); for (let x = 3; x < 50; x += 6) X(g, x, 30, '#8a96a8'); for (const x of [10, 26, 42]) { R(g, x - 1, 0, 3, 1, '#8a96a8'); } }
    const x0 = 2, y0 = 3, w = 48, hh = 24, cx = x0 + w / 2;
    R(g, x0, y0, w, hh, c);
    if (o.v === 0) {
      R(g, x0, y0 + hh - 7, w, 7, c2); R(g, x0, y0 + hh - 8, w, 1, dk);
      const one = px.textW(parts[0], { scale: 2 }) <= w - 4;
      if (one) { headline(g, parts[0], cx, y0 + 1, w - 4, 15, '#fff', dk); if (parts[1]) px.textC(g, fit(parts[1], w - 4), cx, y0 + hh - 6, dk); else for (let x = x0 + 3; x < x0 + w - 2; x += 5) R(g, x, y0 + hh - 5, 3, 2, sh(c2, -0.25)); }
      else { R(g, x0, y0 + hh - 8, w, 8, c); R(g, x0, y0 + hh - 2, w, 2, c2); headline(g, parts[0], cx, y0 + 1, w - 4, hh - 3, '#fff', dk); }
    } else if (o.v === 1) {
      for (let y = 0; y < hh; y++) R(g, x0 + w - 20 + Math.round(y * 0.5) - 6, y0 + y, 26 - Math.round(y * 0.5), 1, c2);
      px.circle(g, x0 + w - 10, y0 + 12, 7, '#fff'); px.circle(g, x0 + w - 10, y0 + 12, 5, c); px.circle(g, x0 + w - 11, y0 + 11, 2, c2);
      const used = headline(g, parts[0], x0 + 15, y0 + 2, 27, parts[1] ? 12 : 20, '#fff', dk);
      if (parts[1]) { let ws = parts[1].split(' '); while (ws.length > 1 && px.textW(ws.join(' ')) > 27) ws.pop(); T(g, fit(ws.join(' '), 27), x0 + 2, y0 + 17, c2); }
    } else {
      R(g, x0, y0, w, hh, c2); R(g, x0 + 2, y0 + 2, w - 4, hh - 4, c);
      for (let a = 0; a < 12; a++) L(g, cx, y0 + hh / 2, cx + Math.cos(a * 0.524) * 30, y0 + hh / 2 + Math.sin(a * 0.524) * 16, sh(c, a % 2 ? 0.14 : -0.1));
      R(g, x0, y0, w, 2, c2); R(g, x0, y0 + hh - 2, w, 2, c2); R(g, x0, y0, 2, hh, c2); R(g, x0 + w - 2, y0, 2, hh, c2);
      const one = px.textW(parts[0], { scale: 2 }) <= w - 8;
      if (one && parts[1]) { headline(g, parts[0], cx, y0 + 3, w - 8, 10, '#fff', dk); px.textC(g, fit(parts[1], w - 8), cx, y0 + 15, c2, { shadow: dk }); }
      else headline(g, parts[0], cx, y0 + 1, w - 6, hh - 2, '#fff', dk);
    }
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
  D('crane_base', 96, 96, 48, 94, [-9, -8, 18, 8], { variants: ['mast', 'jib'], tall: true, label: 'tower crane', halo: (o) => (o.vn === 'jib' ? { x: 0, y: -93, r: 8, c: '#ff4444' } : null) }, (g, o) => {
    const y = P.amber, d = sh(P.amber, -0.3), l = sh(P.amber, 0.3);
    const lattice = (x, y0, y1) => { R(g, x, y0, 2, y1 - y0, y); R(g, x + 12, y0, 2, y1 - y0, d); R(g, x, y0, 1, y1 - y0, l); for (let yy = y0; yy < y1; yy += 8) { R(g, x, yy, 14, 1, d); L(g, x + 1, yy, x + 12, Math.min(y1, yy + 8), y); L(g, x + 12, yy, x + 1, Math.min(y1, yy + 8), d); } };
    if (o.vn === 'mast') { lattice(41, 0, 86); box3(g, 34, 84, 28, 3, 8, '#a8a49c'); for (const x of [36, 58]) R(g, x, 86, 2, 2, '#465063'); R(g, 41, 59, 14, 7, '#f4efe6'); R(g, 41, 59, 14, 1, '#fff'); T(g, 'SPT', 43, 60, P.red); return; }
    lattice(41, 34, 96);
    /* jib + counter-jib */
    R(g, 4, 20, 90, 2, y); R(g, 4, 20, 90, 1, l); R(g, 48, 14, 46, 1, d); for (let x = 48; x < 94; x += 6) { L(g, x, 14, x + 3, 20, d); L(g, x + 3, 20, x + 6, 14, y); }
    R(g, 4, 22, 14, 8, '#7f7e86'); R(g, 4, 22, 14, 1, '#b8b4aa'); R(g, 10, 22, 1, 8, '#5a5a5e'); R(g, 4, 29, 14, 1, '#465063');
    /* apex + ties */
    L(g, 47, 20, 48, 2, y); L(g, 49, 20, 48, 2, d); L(g, 48, 3, 90, 19, '#465063'); L(g, 48, 3, 8, 19, '#465063'); R(g, 47, 1, 3, 2, '#3b3a45');
    /* cab */
    R(g, 38, 22, 20, 12, '#f4efe6'); R(g, 38, 22, 20, 2, l); R(g, 50, 25, 7, 6, '#5d86a8'); R(g, 50, 25, 7, 1, '#9cc4dc'); R(g, 40, 25, 8, 2, P.red); R(g, 40, 29, 8, 1, '#8a867e'); R(g, 40, 31, 5, 1, '#8a867e'); R(g, 38, 33, 20, 1, '#8a867e');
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
    const b = o.frame, c = ['#a67444', '#e8e4da', P.red][o.v], r = rp(c), y = 3 + b, floor = o.v ? '#c9a86a' : '#7a5234', plank = o.v ? '#e8c88a' : '#c99a5e';
    const rows = [[4, 22], [3, 25], [2, 27], [2, 28], [2, 28], [2, 27], [3, 25], [4, 22]];
    rows.forEach(([a, e], i) => { R(g, a, y + i, e - a + 1, 1, i === 0 ? r[4] : i === 7 ? r[2] : r[3]); if (i > 0 && i < 7) R(g, a + 1, y + i, e - a - 2, 1, i === 1 ? sh(floor, -0.2) : floor); });
    for (const x of [9, 17]) { R(g, x, y + 1, 3, 6, plank); R(g, x + 2, y + 1, 1, 6, sh(plank, -0.2)); }
    R(g, 23, y + 2, 2, 4, plank); X(g, 27, y + 3, r[4]); X(g, 27, y + 4, r[4]);
    R(g, 4, y + 8, 19, 1, r[2]); R(g, 5, y + 9, 16, 1, r[1]); R(g, 23, y + 8, 3, 1, r[1]); R(g, 4, y + 8, 19, 1, o.v === 1 ? '#2b4a86' : r[2]);
    L(g, 5, y + 5, 14, y + 5, '#e8d8b0'); R(g, 14, y + 5, 3, 1, '#f4efe6');
    R(g, 0, y + 3, 3, 3, '#3b3a45'); X(g, 0, y + 3, '#8a8a90'); X(g, 1, y + 4, P.red);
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
      T(g, 'AURELIA', 26, y + 4, navy); waterline(g, 4, y + 17, 76, b);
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
})();
