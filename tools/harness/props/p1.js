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
  D('tree_palm', 44, 66, 22, 63, [-2, -3, 5, 4], { seasonal: true, shadow: { x: 6, y: 1, rx: 12, ry: 4 }, label: 'palm' }, (g, o) => {
    const tr = rp('#a08462');
    for (let y = 22; y <= 63; y++) { const t = (63 - y) / 41, x = Math.round(22 + Math.sin(t * 1.6) * 5 - 5 * t * t), w = y > 56 ? 4 : 3; R(g, x - 1, y, w, 1, y % 3 === 0 ? tr[1] : tr[2]); X(g, x - 1, y, tr[3]); X(g, x + w - 2, y, tr[1]); }
    const cx = 19, cy = 21, lf = o.season === 3 ? '#4f8a50' : o.season === 2 ? '#6a9a48' : '#4fa055', r = rp(lf);
    const fr = [[-2.9, 17], [-2.35, 19], [-1.75, 16], [-1.2, 18], [-0.55, 19], [0.05, 17], [0.55, 12], [2.6, 12]];
    fr.forEach(([a, len], k) => {
      let x = cx, y = cy;
      for (let i = 0; i < len; i++) {
        const t = i / len, ang = a + (a > -1.57 ? 1 : -1) * t * t * 1.25; x += Math.cos(ang); y += Math.sin(ang) * 0.85 + t * 0.35;
        const c = k % 2 ? r[2] : r[3]; X(g, x, y, c); X(g, x, y + 1, r[1]);
        if (i > 2 && i % 2 === 0) { X(g, x, y + 2, r[2]); if (t < 0.75) X(g, x + (a > -1.57 ? -1 : 1), y + 3, r[1]); X(g, x, y - 1, r[3]); }
      }
    });
    px.circle(g, cx, cy, 2.5, r[1]); X(g, cx - 1, cy + 2, '#8a5a30'); X(g, cx + 1, cy + 3, '#6b4526'); X(g, cx + 2, cy + 2, '#8a5a30');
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
    for (let x = 0; x < W; x += 2) X(g, x + ((x >> 1) & 1), 0, r[3]);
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
    const w = '#a67444'; for (let x = 1; x < 16; x += 5) pole(g, x, 2, 33, w, 1); for (let y = 4; y < 32; y += 6) R(g, 0, y, 16, 1, sh(w, -0.15));
    for (let i = -16; i < 34; i += 6) { L(g, 0, i, 16, i + 16, sh(w, 0.1)); }
    if (o.season === 3) { for (let y = 4; y < 32; y += 6) R(g, 2, y - 1, 5, 1, SNOW); return; }
    const col = ['#7cc05a', '#3f8a48', '#b5522e'][o.season], r = rp(col), rng = HC.RNG(o.seed);
    for (let i = 0; i < 90; i++) { const x = rng.i(16), y = 2 + rng.i(30); if ((x * 3 + y) % 7 < 5) X(g, x, y, r[1 + rng.i(3)]); }
    if (o.season < 2) for (let i = 0; i < 6; i++) X(g, rng.i(16), 3 + rng.i(28), o.season ? '#c58cff' : '#fff0f6');
  });
