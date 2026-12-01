/* HYPERCITY — character sprite generator.
   Every pedestrian, worker and the player is composed from a `look` descriptor (see ARCHITECTURE.md).
   Frames are rasterised in a tiny software framebuffer (Uint32), outlined with a dark shade of the
   local colour, and cached as 16x24 canvases (feet on the bottom row, anchor = bottom centre).

   HC.art.charSheet(look)  -> lazy sheet { walk[dir][4], run[dir][4], idle[dir][2], carry[dir][4], punch[dir][2],
                                           sit[dir], aim[dir], ride[dir], hands[dir], talk, sleep, down }
   HC.art.charFrame(look, pose, dir, frame) -> canvas
   HC.art.portrait(look, size, mood)        -> 32x32 bust (scaled to `size`), mood: neutral|happy|angry|scared|flirty
   HC.art.randomLook(rng, {wealth, gender, age, district}) -> look
   HC.art.lookFromWorn(baseLook, wornProducts[]) -> look
   HC.art.lookKey(look) -> compact stable cache key
   dirs: 0 south, 1 west, 2 east (mirror of west), 3 north.  sleep/down are 24x16. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, art = HC.art, PAL = px.PAL;
  const FW = 16, FH = 24;

  /* ---------- colour packing ---------- */
  const cc = new Map(), mc = new Map();
  function C(hex) {
    let v = cc.get(hex);
    if (v === undefined) { const c = px.rgb(hex); v = (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; cc.set(hex, v); }
    return v;
  }
  /* material ramp: b base, d dark, dd darker, l light */
  function M(hex) {
    let m = mc.get(hex);
    if (!m) {
      const lum = px.lum(hex);
      if (lum < 0.17) m = { b: C(px.shade(hex, 0.1)), d: C(hex), dd: C(px.shade(hex, -0.35)), l: C(px.shade(hex, 0.3)), hex };
      else m = { b: C(hex), d: C(px.shade(hex, -0.2)), dd: C(px.shade(hex, -0.42)), l: C(px.shade(hex, lum > 0.8 ? 0.5 : 0.24)), hex };
      mc.set(hex, m);
    }
    return m;
  }
  function skinMat(i) {
    const hex = PAL.skin[i];
    return px.cache('skinmat' + i, () => ({ b: C(hex), d: C(px.mix(hex, '#5a2438', 0.24)), dd: C(px.mix(hex, '#3a1830', 0.45)), l: C(px.mix(hex, '#fff2e0', 0.3)), hex }));
  }
  const EYE = C('#1e1626'), SOLE = C('#e9e4d8'), GOLD = C('#f0c040'), SILVER = C('#c9d0d8'), GUN = C('#22222c'), GUN2 = C('#4a4a58'), LENS = C('#16121f'), GLINT = C('#4a4868'), VISOR = C('#15131c'), STRING = C('#e8e4da'), MOUTH = C('#5a1c2a');

  /* ---------- software framebuffer ---------- */
  let B = null, BW = FW, BH = FH;
  function P(x, y, c) { if (x >= 0 && x < BW && y >= 0 && y < BH) B[y * BW + x] = c; }
  function R(x, y, w, h, c) { for (let j = 0; j < h; j++) { const yy = y + j; if (yy < 0 || yy >= BH) continue; for (let i = 0; i < w; i++) { const xx = x + i; if (xx >= 0 && xx < BW) B[yy * BW + xx] = c; } } }
  function HL(x0, x1, y, c) { R(x0, y, x1 - x0 + 1, 1, c); }
  function VL(x, y0, y1, c) { R(x, y0, 1, y1 - y0 + 1, c); }
  function G(x, y) { return x >= 0 && x < BW && y >= 0 && y < BH ? B[y * BW + x] : 0; }

  function darken(n) {
    const r = n & 255, g = (n >> 8) & 255, b = (n >> 16) & 255;
    return (0xff000000 | (((b * 0.36 + 0x2a * 0.64) | 0) << 16) | (((g * 0.36 + 0x10 * 0.64) | 0) << 8) | ((r * 0.36 + 0x18 * 0.64) | 0)) >>> 0;
  }
  /* outline: every empty pixel touching the figure takes a dark shade of its neighbour */
  function outline(buf, w, h) {
    const out = new Uint32Array(buf);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (buf[i]) continue;
      let n = 0;
      if (y + 1 < h && buf[i + w]) n = buf[i + w];
      else if (x > 0 && buf[i - 1]) n = buf[i - 1];
      else if (x + 1 < w && buf[i + 1]) n = buf[i + 1];
      else if (y > 0 && buf[i - w]) n = buf[i - w];
      if (n) out[i] = darken(n);
    }
    for (let x = 0; x < w; x++) if (buf[x]) out[x] = darken(buf[x]); /* top-row tips become their own outline */
    return out;
  }
  function mirror(buf, w, h) { const o = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * w + (w - 1 - x)] = buf[y * w + x]; return o; }
  /* rotate 16x24 -> 24x16. ccw: head ends up on the left. cw: head on the right. */
  function rotate(buf, ccw) {
    const o = new Uint32Array(FH * FW);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const v = buf[y * FW + x]; if (!v) continue;
      if (ccw) o[(FW - 1 - x) * FH + y] = v; else o[x * FH + (FH - 1 - y)] = v;
    }
    return o;
  }
  function toCanvas(buf, w, h) {
    const c = px.mk(w, h);
    c.g.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer, buf.byteOffset, w * h * 4), w, h), 0, 0);
    return c;
  }

  /* ---------- style tables ---------- */
  art.HAIR_STYLES = ['Crop', 'Side Part', 'Buzz', 'Long', 'Ponytail', 'Bun', 'Afro', 'Curls', 'Mohawk', 'Bob', 'Braids', 'Slick Back', 'Bald', 'Shaggy', 'Pixie', 'Top Knot', 'Waves', 'Locs'];
  art.TOP_STYLES = ['tee', 'shirt', 'polo', 'tank', 'sweater', 'blouse', 'dress'];
  art.OUTER_STYLES = ['hoodie', 'jacket', 'bomber', 'blazer', 'coat', 'puffer', 'suit', 'vest'];
  art.BOTTOM_STYLES = ['jeans', 'slacks', 'shorts', 'skirt', 'sweats', 'cargo'];
  art.SHOE_STYLES = ['sneaker', 'boot', 'dress', 'sandal'];
  art.HAT_STYLES = ['cap', 'beanie', 'fedora', 'bucket'];
  art.WORK_HATS = ['hardhat', 'chef', 'police', 'helmet'];
  art.EYE_STYLES = ['shades', 'specs'];
  art.BAG_STYLES = ['backpack', 'tote', 'messenger'];
  art.SKIN_TONES = PAL.skin; art.HAIR_COLORS = PAL.hair;

  /* work outfits: override clothing, keep the person underneath */
  const UNI = {
    bunbaron: { top: { s: 'polo', c: '#d1423f', c2: '#f6d960' }, bot: { s: 'slacks', c: '#2b2a33' }, shoe: { s: 'sneaker', c: '#2b2a33' }, hat: { s: 'cap', c: '#d1423f', c2: '#f6d960' } },
    drip: { top: { s: 'shirt', c: '#f1ebdf' }, bot: { s: 'jeans', c: '#2f3a52' }, shoe: { s: 'sneaker', c: '#3a3a44' }, apron: '#2d6a66', roll: 1 },
    freshway: { top: { s: 'polo', c: '#f4efe6', c2: '#4f9a52' }, bot: { s: 'slacks', c: '#3d3f4a' }, shoe: { s: 'sneaker', c: '#2b2a33' }, apron: '#3f8a48' },
    pennywise: { top: { s: 'tee', c: '#f2cf3a' }, outer: { s: 'vest', c: '#2f5fb8' }, bot: { s: 'slacks', c: '#2b2a33' }, shoe: { s: 'sneaker', c: '#2b2a33' }, patch: '#f4efe6' },
    chef: { top: { s: 'shirt', c: '#f4f1ea' }, bot: { s: 'slacks', c: '#8a8a94' }, shoe: { s: 'dress', c: '#1c1a22' }, hat: { s: 'chef', c: '#f8f6f0' }, buttons: '#9a98a8', check: 1 },
    server: { top: { s: 'shirt', c: '#f4efe6' }, outer: { s: 'vest', c: '#1c1a22' }, bot: { s: 'slacks', c: '#1c1a22' }, shoe: { s: 'dress', c: '#1c1a22' }, apronShort: '#15131a' },
    mechanic: { top: { s: 'shirt', c: '#3f5878' }, bot: { s: 'slacks', c: '#3f5878' }, shoe: { s: 'boot', c: '#3a2c24' }, patch: '#e8e4da', belt: '#2a3a52', smudge: 1 },
    construction: { top: { s: 'tee', c: '#8a8f9a' }, outer: { s: 'vest', c: '#f07a1e' }, bot: { s: 'jeans', c: '#3b5a8a' }, shoe: { s: 'boot', c: '#8a5a2e' }, hat: { s: 'hardhat', c: '#f2cf3a' }, stripe: '#f6ee9a' },
    warehouse: { top: { s: 'tee', c: '#6b6f7a' }, outer: { s: 'vest', c: '#c8e034' }, bot: { s: 'cargo', c: '#4a4638' }, shoe: { s: 'boot', c: '#3a2c24' }, stripe: '#e8eef2' },
    courier: { top: { s: 'tee', c: '#2b2a33' }, outer: { s: 'bomber', c: '#18a0a8', c2: '#f07a1e' }, bot: { s: 'shorts', c: '#2b2a33' }, shoe: { s: 'sneaker', c: '#f07a1e' }, hat: { s: 'helmet', c: '#e8e4da' }, bag: { s: 'backpack', c: '#f07a1e' } },
    police: { top: { s: 'shirt', c: '#27365e' }, bot: { s: 'slacks', c: '#1d2744' }, shoe: { s: 'boot', c: '#15131a' }, hat: { s: 'police', c: '#1d2744' }, badge: 1, belt: '#12101a' },
    guard: { top: { s: 'shirt', c: '#8f9db0' }, bot: { s: 'slacks', c: '#22222c' }, shoe: { s: 'boot', c: '#15131a' }, hat: { s: 'cap', c: '#22222c' }, badge: 1, belt: '#12101a' },
    medic: { top: { s: 'shirt', c: '#24427a' }, bot: { s: 'cargo', c: '#1d2f55' }, shoe: { s: 'boot', c: '#15131a' }, stripe: '#e8eef2', patch: '#e23c3c' },
    doctor: { top: { s: 'shirt', c: '#7fc0c8' }, outer: { s: 'coat', c: '#f6f4ee' }, bot: { s: 'slacks', c: '#3d3f4a' }, shoe: { s: 'dress', c: '#2b2a33' }, steth: 1 },
    nurse: { top: { s: 'tee', c: '#3fa8a0' }, bot: { s: 'sweats', c: '#3fa8a0' }, shoe: { s: 'sneaker', c: '#f4efe6' }, patch: '#f4efe6' },
    suit_exec: { top: { s: 'shirt', c: '#f4efe6' }, outer: { s: 'suit', c: '#232a40', c2: '#b02a3a' }, bot: { s: 'slacks', c: '#232a40' }, shoe: { s: 'dress', c: '#15131a' } },
    janitor: { top: { s: 'shirt', c: '#5f7a6a' }, bot: { s: 'slacks', c: '#5f7a6a' }, shoe: { s: 'boot', c: '#2b2a33' }, hat: { s: 'cap', c: '#4a6052' }, patch: '#e8e4da', belt: '#3f5246' },
    bartender: { top: { s: 'shirt', c: '#22222c' }, outer: { s: 'vest', c: '#6e1f2e' }, bot: { s: 'slacks', c: '#15131a' }, shoe: { s: 'dress', c: '#15131a' }, roll: 1 },
    dealer: { top: { s: 'shirt', c: '#f4efe6' }, outer: { s: 'vest', c: '#1f5a44' }, bot: { s: 'slacks', c: '#15131a' }, shoe: { s: 'dress', c: '#15131a' }, bow: '#8f1d2c' },
    bouncer: { top: { s: 'tee', c: '#15131a' }, bot: { s: 'slacks', c: '#15131a' }, shoe: { s: 'boot', c: '#15131a' }, broad: 1, ear: 1 },
    valet: { top: { s: 'shirt', c: '#f4efe6' }, outer: { s: 'bomber', c: '#a8242e', c2: '#e8b830' }, bot: { s: 'slacks', c: '#15131a' }, shoe: { s: 'dress', c: '#15131a' }, hat: { s: 'cap', c: '#a8242e' } },
    teller: { top: { s: 'shirt', c: '#bcd4ee' }, outer: { s: 'blazer', c: '#27365e' }, bot: { s: 'slacks', c: '#27365e' }, shoe: { s: 'dress', c: '#15131a' }, bow: '#b8922e' }
  };
  art.UNIFORMS = Object.keys(UNI);

  const SLEEVE = { tee: 2, polo: 2, shirt: 5, tank: 0, sweater: 5, blouse: 3, dress: 1 };

  function part(o) { return o ? (o.s || '') + ',' + (o.c || '') + ',' + (o.c2 || '') : ''; }
  art.lookKey = function (l) {
    return [l.skin | 0, l.hair | 0, l.hc | 0, l.body | 0, l.beard | 0, l.uniform || '', part(l.top), part(l.outer), part(l.bot), part(l.shoe), part(l.hat), part(l.eyes), part(l.bag), l.neck ? l.neck.c : '', l.watch ? l.watch.c : ''].join('|');
  };

  /* resolve a look into drawable materials */
  function resolve(look) {
    const U = look.uniform ? UNI[look.uniform] : null;
    const L = {
      skin: HC.clamp(look.skin | 0, 0, 5), hair: HC.clamp(look.hair | 0, 0, art.HAIR_STYLES.length - 1), hc: HC.clamp(look.hc | 0, 0, PAL.hair.length - 1),
      broad: look.body === 1, beard: look.beard | 0,
      top: look.top || { s: 'tee', c: '#e8e4da' }, outer: look.outer || null, bot: look.bot || { s: 'jeans', c: '#3b5a8a' }, shoe: look.shoe || { s: 'sneaker', c: '#4a4a55' },
      hat: look.hat || null, eyes: look.eyes || null, bag: look.bag || null, neck: look.neck || null, watch: look.watch || null, u: U || {}
    };
    if (U) {
      L.top = U.top; L.outer = U.outer || null; L.bot = U.bot; L.shoe = U.shoe;
      if (U.hat) L.hat = U.hat; else if (L.hat && look.uniform !== 'bouncer') L.hat = null;
      if (U.bag) L.bag = U.bag; if (U.broad) L.broad = true;
    }
    L.mS = skinMat(L.skin);
    const hh = PAL.hair[L.hc]; L.mH = M(hh);
    L.stub = C(px.mix(PAL.skin[L.skin], hh, 0.5)); L.shine = C(px.mix(PAL.skin[L.skin], '#fff6e8', 0.16));
    L.mT = M(L.top.c || '#e8e4da'); L.ts = L.top.s || 'tee'; L.tc2 = L.top.c2 ? C(L.top.c2) : 0;
    L.mO = L.outer ? M(L.outer.c || '#444') : null; L.os = L.outer ? L.outer.s || 'jacket' : null; L.oc2 = L.outer && L.outer.c2 ? C(L.outer.c2) : 0;
    L.mB = M(L.bot.c || '#3b5a8a'); L.bs = L.bot.s || 'jeans';
    L.mF = M(L.shoe.c || '#444'); L.fs = L.shoe.s || 'sneaker';
    L.dress = L.ts === 'dress';
    L.bulk = L.os === 'puffer';
    if (L.mO && L.os !== 'vest') { L.mSl = L.mO; L.sleeve = 5; } else { L.mSl = L.mT; L.sleeve = SLEEVE[L.ts] == null ? 2 : SLEEVE[L.ts]; }
    if (L.u.roll) L.sleeve = Math.min(L.sleeve, 2);
    return L;
  }

  /* ================================================================== hair */
  /* tones in the mask: 1 base, 2 dark, 3 light, 4 stubble, 5 scalp shine */
  const HM = new Uint8Array(FW * FH);
  const cropS = (h) => { h(5, 10, 2); h(4, 11, 3); h(4, 11, 4); h(4, 5, 5); h(10, 11, 5); h(6, 8, 2, 3); };
  const cropW = (h) => { h(5, 10, 2); h(4, 11, 3); h(5, 11, 4); h(8, 11, 5); h(9, 11, 6); h(9, 11, 7); h(10, 11, 8); h(6, 8, 2, 3); };
  const cropN = (h) => { h(5, 10, 2); for (let y = 3; y <= 7; y++) h(4, 11, y); h(5, 10, 8); h(6, 8, 2, 3); };
  const buzzS = (h) => { h(5, 10, 3, 4); h(4, 11, 4, 4); h(4, 4, 5, 4); h(11, 11, 5, 4); };
  const buzzW = (h) => { h(5, 10, 3, 4); h(5, 11, 4, 4); h(9, 11, 5, 4); h(9, 11, 6, 4); h(10, 11, 7, 4); };
  const buzzN = (h) => { h(5, 10, 3, 4); for (let y = 4; y <= 7; y++) h(4, 11, y, 4); h(5, 10, 8, 4); };
  const HAIR = [
    /* 0 crop */ (d, h) => { d === 0 ? cropS(h) : d === 1 ? cropW(h) : cropN(h); },
    /* 1 side part */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(3, 11, 3); h(3, 11, 4); h(3, 7, 5); h(11, 11, 5); h(3, 3, 6); h(9, 9, 3, 2); h(5, 7, 3, 3); }
      else if (d === 1) { h(4, 10, 2); h(4, 11, 3); h(4, 11, 4); h(4, 4, 5); h(8, 11, 5); h(9, 11, 6); h(9, 11, 7); h(10, 11, 8); h(5, 8, 2, 3); }
      else { cropN(h); h(4, 11, 8); h(9, 9, 2, 2); h(9, 9, 3, 2); h(9, 9, 4, 2); }
    },
    /* 2 buzz */ (d, h) => { d === 0 ? buzzS(h) : d === 1 ? buzzW(h) : buzzN(h); },
    /* 3 long */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(4, 11, 3); h(3, 12, 4); h(3, 4, 5); h(11, 12, 5); h(3, 4, 6); h(11, 12, 6); for (let y = 7; y <= 13; y++) { h(3, 3, y); h(12, 12, y); } h(3, 3, 13, 2); h(12, 12, 13, 2); h(6, 8, 2, 3); }
      else if (d === 1) { h(5, 10, 2); h(4, 11, 3); h(5, 12, 4); for (let y = 5; y <= 9; y++) h(8, 12, y); for (let y = 10; y <= 13; y++) h(10, 12, y); h(11, 12, 13, 2); h(6, 8, 2, 3); h(10, 10, 6, 2); h(10, 10, 8, 2); }
      else { h(5, 10, 2); for (let y = 3; y <= 11; y++) h(3, 12, y); h(4, 11, 12); h(4, 11, 13, 2); for (let y = 6; y <= 12; y++) { h(6, 6, y, 2); } for (let y = 5; y <= 12; y++) h(9, 9, y, 2); h(6, 8, 2, 3); }
    },
    /* 4 ponytail */ (d, h) => {
      if (d === 0) { cropS(h); h(12, 12, 4); h(12, 12, 5); h(12, 13, 6); h(13, 13, 7); }
      else if (d === 1) { cropW(h); h(12, 12, 4, 2); h(12, 13, 5); h(13, 13, 6); h(13, 13, 7); h(12, 13, 8); h(12, 12, 9); }
      else { cropN(h); h(7, 8, 5, 2); for (let y = 6; y <= 11; y++) h(7, 8, y); h(7, 7, 12); h(8, 8, 8, 3); }
    },
    /* 5 bun */ (d, h) => {
      if (d === 0) { cropS(h); h(6, 9, 1); h(7, 8, 0); h(7, 7, 1, 3); }
      else if (d === 1) { cropW(h); h(11, 12, 1); h(11, 12, 2); h(12, 12, 3, 2); h(11, 11, 1, 3); }
      else { cropN(h); h(6, 9, 1); h(7, 8, 0); h(7, 7, 1, 3); h(6, 9, 2, 2); }
    },
    /* 6 afro */ (d, h) => {
      if (d === 0) { h(5, 10, 1); h(3, 12, 2); h(2, 13, 3); h(2, 13, 4); h(2, 4, 5); h(11, 13, 5); h(2, 3, 6); h(12, 13, 6); h(3, 3, 7); h(12, 12, 7); h(4, 4, 3, 3); h(7, 7, 2, 3); h(10, 10, 3, 3); h(6, 6, 4, 2); h(9, 9, 2, 2); }
      else if (d === 1) { h(5, 11, 1); h(4, 12, 2); h(3, 13, 3); h(4, 13, 4); h(8, 13, 5); h(8, 13, 6); h(9, 13, 7); h(10, 12, 8); h(6, 6, 2, 3); h(9, 9, 3, 3); h(11, 11, 5, 2); h(8, 8, 2, 2); }
      else { h(5, 10, 1); h(3, 12, 2); for (let y = 3; y <= 6; y++) h(2, 13, y); h(3, 12, 7); h(4, 11, 8); h(5, 5, 3, 3); h(9, 9, 2, 3); h(7, 7, 5, 2); h(11, 11, 4, 2); h(4, 4, 6, 2); }
    },
    /* 7 curls */ (d, h) => {
      if (d === 0) { h(5, 6, 1); h(9, 10, 1); h(4, 11, 2); h(3, 12, 3); h(3, 12, 4); h(3, 4, 5); h(7, 7, 5); h(11, 12, 5); for (let y = 6; y <= 8; y++) { h(3, 3, y); h(12, 12, y); } h(2, 2, 5); h(13, 13, 5); h(2, 2, 7); h(13, 13, 7); h(5, 5, 2, 3); h(8, 8, 3, 3); h(10, 10, 2, 3); h(6, 6, 3, 2); h(9, 9, 4, 2); }
      else if (d === 1) { h(5, 5, 1); h(8, 9, 1); h(4, 11, 2); h(4, 12, 3); h(4, 12, 4); for (let y = 5; y <= 8; y++) h(8, 12, y); h(13, 13, 4); h(13, 13, 6); h(13, 13, 8); h(9, 11, 9); h(6, 6, 2, 3); h(10, 10, 3, 3); h(9, 9, 6, 2); h(11, 11, 4, 2); }
      else { h(5, 6, 1); h(9, 10, 1); h(4, 11, 2); for (let y = 3; y <= 8; y++) h(3, 12, y); h(2, 2, 4); h(13, 13, 4); h(2, 2, 6); h(13, 13, 6); h(2, 2, 8); h(13, 13, 8); h(4, 5, 9); h(7, 8, 9); h(10, 11, 9); h(5, 5, 3, 3); h(9, 9, 2, 3); h(7, 7, 5, 2); h(10, 10, 6, 2); h(5, 5, 7, 2); }
    },
    /* 8 mohawk */ (d, h) => {
      if (d === 0) { buzzS(h); for (let y = 0; y <= 4; y++) h(7, 8, y); h(7, 7, 0, 3); h(7, 7, 1, 3); }
      else if (d === 1) { buzzW(h); h(6, 8, 0); h(5, 10, 1); h(4, 11, 2); h(11, 12, 3); h(11, 11, 4); h(6, 7, 0, 3); h(5, 6, 1, 3); h(10, 10, 1, 2); h(11, 11, 2, 2); h(12, 12, 3, 2); }
      else { buzzN(h); for (let y = 0; y <= 7; y++) h(7, 8, y); h(7, 7, 0, 3); h(7, 7, 1, 3); }
    },
    /* 9 bob */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(3, 12, 3); h(3, 12, 4); h(3, 12, 5); for (let y = 6; y <= 9; y++) { h(3, 4, y); h(11, 12, y); } h(5, 9, 3, 3); h(3, 4, 9, 2); h(11, 12, 9, 2); }
      else if (d === 1) { h(5, 10, 2); h(4, 12, 3); h(4, 12, 4); h(4, 5, 5); for (let y = 5; y <= 9; y++) h(8, 12, y); h(8, 12, 9, 2); h(6, 9, 3, 3); }
      else { h(5, 10, 2); for (let y = 3; y <= 9; y++) h(3, 12, y); h(4, 11, 10, 2); h(5, 9, 3, 3); }
    },
    /* 10 braids */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(4, 11, 3); h(4, 11, 4); h(4, 4, 5); h(11, 11, 5); h(7, 8, 2, 2); for (let y = 5; y <= 12; y++) { h(3, 3, y, y & 1 ? 1 : 2); h(12, 12, y, y & 1 ? 1 : 2); } h(3, 3, 13, 3); h(12, 12, 13, 3); }
      else if (d === 1) { h(5, 10, 2); h(4, 11, 3); h(5, 11, 4); h(8, 11, 5); h(9, 11, 6); for (let y = 7; y <= 12; y++) h(9, 10, y, y & 1 ? 1 : 2); h(9, 10, 13, 3); }
      else { h(5, 10, 2); for (let y = 3; y <= 7; y++) h(4, 11, y); for (let y = 2; y <= 6; y++) h(7, 7, y, 2); for (let y = 8; y <= 12; y++) { h(4, 5, y, y & 1 ? 1 : 2); h(10, 11, y, y & 1 ? 1 : 2); } h(4, 5, 13, 3); h(10, 11, 13, 3); }
    },
    /* 11 slick back */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(4, 11, 3); h(4, 4, 4); h(11, 11, 4); h(6, 9, 2, 3); h(5, 5, 3, 2); h(8, 8, 3, 2); }
      else if (d === 1) { h(5, 10, 2); h(5, 11, 3); h(10, 11, 4); h(10, 12, 5); h(10, 12, 6); h(10, 11, 7); h(10, 11, 8); h(6, 9, 2, 3); }
      else { h(5, 10, 2); for (let y = 3; y <= 8; y++) h(4, 11, y); for (let y = 3; y <= 7; y++) { h(6, 6, y, 3); h(9, 9, y, 2); } }
    },
    /* 12 bald */ (d, h) => { if (d === 0) { h(6, 6, 4, 5); h(10, 10, 3, 6); h(11, 11, 4, 6); } else if (d === 1) { h(6, 6, 4, 5); h(10, 10, 3, 6); h(11, 11, 4, 6); h(10, 11, 5, 6); h(10, 11, 6, 6); h(11, 11, 7, 6); h(9, 9, 6, 6); } else { h(6, 6, 4, 5); h(10, 10, 3, 6); for (let y = 4; y <= 8; y++) h(11, 11, y, 6); h(5, 10, 8, 6); h(9, 10, 7, 6); } },
    /* 13 shaggy */ (d, h) => {
      if (d === 0) { h(6, 6, 1); h(8, 9, 1); h(4, 11, 2); h(3, 12, 3); h(3, 12, 4); h(3, 6, 5); h(8, 8, 5); h(10, 12, 5); h(3, 3, 6); h(5, 5, 6); h(12, 12, 6); h(3, 3, 7); h(12, 12, 7); h(3, 3, 8); h(12, 12, 8); h(5, 7, 3, 3); h(9, 9, 4, 2); }
      else if (d === 1) { h(6, 6, 1); h(9, 9, 1); h(4, 11, 2); h(4, 12, 3); h(4, 12, 4); h(4, 4, 5); h(6, 6, 5); for (let y = 5; y <= 8; y++) h(8, 12, y); h(9, 9, 9); h(11, 12, 9); h(6, 8, 3, 3); h(10, 10, 6, 2); }
      else { h(6, 6, 1); h(8, 9, 1); h(4, 11, 2); for (let y = 3; y <= 8; y++) h(3, 12, y); h(4, 5, 9); h(7, 8, 9); h(10, 11, 9); h(4, 4, 10); h(8, 8, 10); h(11, 11, 10); h(5, 7, 3, 3); h(6, 6, 6, 2); h(9, 9, 5, 2); }
    },
    /* 14 pixie */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(4, 11, 3); h(4, 11, 4); h(4, 4, 5); h(7, 11, 5); h(10, 11, 6); h(5, 8, 3, 3); }
      else if (d === 1) { h(5, 10, 2); h(4, 11, 3); h(4, 11, 4); h(4, 4, 5); h(9, 11, 5); h(9, 11, 6); h(10, 11, 7); h(6, 8, 2, 3); }
      else { h(5, 10, 2); for (let y = 3; y <= 6; y++) h(4, 11, y); h(5, 10, 7); h(6, 9, 8); h(6, 8, 2, 3); }
    },
    /* 15 top knot */ (d, h) => {
      if (d === 0) { buzzS(h); h(6, 9, 2); h(6, 9, 3); h(7, 8, 1, 2); h(7, 8, 0); h(7, 7, 0, 3); }
      else if (d === 1) { buzzW(h); h(5, 10, 2); h(6, 10, 3); h(7, 9, 1); h(8, 8, 0); h(7, 7, 1, 3); }
      else { buzzN(h); for (let y = 2; y <= 4; y++) h(6, 9, y); h(7, 8, 1, 2); h(7, 8, 0); h(7, 7, 0, 3); }
    },
    /* 16 waves (shoulder length, flicked ends) */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(4, 11, 3); h(3, 12, 4); h(3, 5, 5); h(11, 12, 5); for (let y = 6; y <= 9; y++) { h(3, 3, y); h(12, 12, y); } h(2, 3, 10); h(12, 13, 10); h(2, 2, 11); h(13, 13, 11); h(5, 8, 3, 3); h(3, 3, 7, 2); h(12, 12, 8, 2); }
      else if (d === 1) { h(5, 10, 2); h(4, 11, 3); h(4, 12, 4); h(4, 4, 5); for (let y = 5; y <= 9; y++) h(8, 12, y); h(9, 13, 10); h(12, 13, 11); h(6, 8, 2, 3); h(10, 10, 7, 2); }
      else { h(5, 10, 2); for (let y = 3; y <= 9; y++) h(3, 12, y); h(2, 13, 10); h(2, 3, 11); h(6, 9, 11); h(12, 13, 11); h(6, 8, 2, 3); h(5, 5, 6, 2); h(5, 5, 8, 2); h(10, 10, 5, 2); h(10, 10, 7, 2); h(8, 8, 9, 2); }
    },
    /* 17 locs */ (d, h) => {
      if (d === 0) { h(5, 10, 2); h(4, 11, 3); h(3, 12, 4); h(3, 4, 5); h(6, 6, 5); h(9, 9, 5); h(11, 12, 5); for (let y = 6; y <= 11; y++) { h(3, 3, y, y % 3 ? 1 : 2); h(12, 12, y, y % 3 ? 1 : 2); } h(4, 4, 6); h(4, 4, 7); h(11, 11, 6); h(11, 11, 7); h(6, 6, 2, 3); h(9, 9, 3, 3); }
      else if (d === 1) { h(5, 10, 2); h(4, 11, 3); h(4, 12, 4); h(4, 4, 5); for (let y = 5; y <= 11; y++) { h(8, 8, y, y % 3 ? 1 : 2); h(9, 9, y); h(10, 10, y, (y + 1) % 3 ? 1 : 2); h(11, 11, y); h(12, 12, y, (y + 2) % 3 ? 1 : 2); } h(8, 8, 10, 0); h(8, 8, 11, 0); h(6, 7, 2, 3); }
      else { h(5, 10, 2); for (let y = 3; y <= 11; y++) { h(3, 12, y); for (let x = 4; x <= 12; x += 2) h(x, x, y, (y + x) % 3 ? 2 : 1); } h(3, 3, 12); h(5, 5, 12); h(8, 8, 12); h(10, 10, 12); h(12, 12, 12); h(6, 6, 2, 3); }
    }
  ];
  const EARS = { 0: 1, 2: 1, 8: 1, 11: 1, 12: 1, 14: 1, 15: 1 };
  const HATLINE = { cap: 4, beanie: 5, fedora: 4, bucket: 5, hardhat: 4, chef: 5, police: 4, helmet: 5 };

  function drawHair(L, dir, hy) {
    HM.fill(0);
    const h = (x0, x1, y, t) => { y += hy; if (y < 0 || y >= FH) return; for (let x = x0; x <= x1; x++) HM[y * FW + x] = t === 0 ? 0 : t || 1; };
    HAIR[L.hair](dir, h);
    if (L.hat) { const lim = (HATLINE[L.hat.s] == null ? 4 : HATLINE[L.hat.s]) + hy; for (let y = 0; y <= lim && y < FH; y++) for (let x = 0; x < FW; x++) HM[y * FW + x] = 0; }
    const m = L.mH;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      let t = HM[y * FW + x]; if (!t) continue;
      if (t === 1) {
        if (x >= 8 && (x === FW - 1 || !HM[y * FW + x + 1])) t = 2;
        else if (dir === 3 && y > 6 + hy && (y === FH - 1 || !HM[(y + 1) * FW + x])) t = 2;
      }
      P(x, y, t === 1 ? m.b : t === 2 ? m.d : t === 3 ? m.l : t === 4 ? L.stub : t === 6 ? L.mS.d : L.shine);
    }
  }

  function drawHat(L, dir, hy) {
    const hat = L.hat, m = M(hat.c || '#444'), c2 = hat.c2 ? C(hat.c2) : 0, y = hy;
    switch (hat.s) {
      case 'cap':
        HL(5, 10, 2 + y, m.b); R(4, 3 + y, 8, 2, m.b); HL(6, 8, 2 + y, m.l); VL(11, 3 + y, 4 + y, m.d);
        if (dir === 0) { HL(4, 11, 5 + y, m.dd); if (c2) HL(7, 8, 3 + y, c2); }
        else if (dir === 1) { HL(1, 5, 5 + y, m.dd); HL(4, 11, 4 + y, m.b); if (c2) P(5, 3 + y, c2); }
        else { HL(4, 11, 5 + y, m.b); HL(7, 8, 5 + y, m.dd); VL(11, 3 + y, 5 + y, m.d); }
        break;
      case 'beanie':
        HL(6, 9, 1 + y, m.b); HL(5, 10, 2 + y, m.b); R(4, 3 + y, 8, 2, m.b); HL(4, 11, 5 + y, c2 || m.l); HL(6, 8, 1 + y, m.l); VL(11, 3 + y, 4 + y, m.d);
        if (dir !== 0) HL(4, 11, 5 + y, c2 || m.l);
        break;
      case 'fedora':
        HL(6, 9, 1 + y, m.b); R(5, 2 + y, 6, 2, m.b); HL(6, 8, 1 + y, m.l); HL(5, 10, 4 + y, c2 || m.dd); HL(2, 13, 5 + y, m.b); P(13, 5 + y, m.d); P(12, 5 + y, m.d); VL(10, 2 + y, 3 + y, m.d);
        break;
      case 'bucket':
        HL(5, 10, 2 + y, m.b); R(4, 3 + y, 8, 2, m.b); HL(6, 8, 2 + y, m.l); HL(3, 12, 5 + y, m.d); VL(11, 3 + y, 4 + y, m.d);
        if (dir === 1) { P(2, 6 + y, m.d); P(3, 6 + y, m.dd); } else { P(2, 6 + y, m.d); P(13, 6 + y, m.dd); }
        break;
      case 'hardhat':
        HL(6, 9, 1 + y, m.b); HL(5, 10, 2 + y, m.b); R(4, 3 + y, 8, 2, m.b); R(7, 1 + y, 2, 3, m.l); VL(11, 3 + y, 4 + y, m.d);
        if (dir === 0) HL(3, 12, 5 + y, m.d); else if (dir === 1) HL(2, 11, 5 + y, m.d); else HL(4, 11, 5 + y, m.d);
        break;
      case 'chef':
        HL(4, 11, 0 + y, m.b); HL(3, 12, 1 + y, m.b); HL(3, 12, 2 + y, m.b); HL(4, 11, 3 + y, m.b); R(4, 4 + y, 8, 1, m.d); HL(5, 10, 3 + y, m.d); P(5, 2 + y, m.d); P(8, 2 + y, m.d); P(11, 2 + y, m.d); P(12, 1 + y, m.d); P(12, 2 + y, m.d); HL(5, 8, 0 + y, m.l); HL(4, 11, 4 + y, m.b); HL(4, 11, 5 + y, m.d);
        break;
      case 'police':
        HL(5, 10, 1 + y, m.b); HL(3, 12, 2 + y, m.b); HL(4, 11, 3 + y, m.b); HL(4, 11, 4 + y, m.dd); HL(5, 8, 1 + y, m.l); P(12, 2 + y, m.d);
        if (dir === 0) { HL(7, 8, 3 + y, GOLD); HL(4, 11, 5 + y, VISOR); }
        else if (dir === 1) { P(4, 3 + y, GOLD); HL(2, 6, 5 + y, VISOR); }
        break;
      case 'helmet':
        HL(5, 10, 1 + y, m.b); HL(4, 11, 2 + y, m.b); HL(3, 12, 3 + y, m.b); HL(3, 12, 4 + y, m.b); HL(6, 8, 1 + y, m.l); P(6, 2 + y, m.dd); P(9, 2 + y, m.dd); P(12, 3 + y, m.d); P(12, 4 + y, m.d);
        if (dir === 0) { HL(3, 4, 5 + y, m.d); HL(11, 12, 5 + y, m.d); P(4, 8 + y, VISOR); P(11, 8 + y, VISOR); }
        else if (dir === 1) { HL(8, 12, 5 + y, m.d); HL(2, 3, 4 + y, m.d); P(7, 8 + y, VISOR); }
        else HL(3, 12, 5 + y, m.d);
        break;
    }
  }

  /* ================================================================== heads */
  function headSkin(L, y) {
    const s = L.mS;
    HL(5, 10, 3 + y, s.b); R(4, 4 + y, 8, 5, s.b); HL(5, 10, 9 + y, s.b);
  }
  function headS(L, ps, y) {
    const s = L.mS; headSkin(L, y);
    VL(11, 5 + y, 8 + y, s.d); P(10, 9 + y, s.d); P(4, 8 + y, s.b);
    if (EARS[L.hair] && !(L.hat && (L.hat.s === 'beanie' || L.hat.s === 'helmet' || L.hat.s === 'bucket'))) { P(3, 7 + y, s.b); P(12, 7 + y, s.d); }
    /* face */
    if (ps.eyes === 'closed') { P(6, 7 + y, s.dd); P(9, 7 + y, s.dd); }
    else if (ps.eyes !== 'none') { P(6, 7 + y, EYE); P(9, 7 + y, EYE); }
    if (ps.mouth) HL(7, 8, 8 + y, MOUTH);
    if (L.beard === 1) { P(5, 8 + y, L.stub); P(10, 8 + y, L.stub); HL(5, 10, 9 + y, L.stub); }
    else if (L.beard === 2) { HL(4, 5, 8 + y, L.mH.b); HL(10, 11, 8 + y, L.mH.d); HL(5, 10, 9 + y, L.mH.b); P(10, 9 + y, L.mH.d); P(4, 7 + y, L.mH.b); P(11, 7 + y, L.mH.d); if (ps.mouth) HL(7, 8, 8 + y, MOUTH); }
    drawHair(L, 0, y);
    if (L.eyes && ps.eyes !== 'none') {
      const f = C(L.eyes.c || '#15131c');
      const dark = px.lum(L.eyes.c || '#15131c') < 0.2, br = dark ? s.dd : f;
      if (L.eyes.s === 'shades') { HL(5, 6, 7 + y, LENS); HL(9, 10, 7 + y, LENS); P(5, 7 + y, GLINT); P(9, 7 + y, GLINT); HL(7, 8, 7 + y, br); P(4, 7 + y, br); P(11, 7 + y, br); }
      else { const fr = C(px.mix(s.hex, L.eyes.c || '#15131c', 0.7)); P(5, 7 + y, fr); P(10, 7 + y, fr); P(4, 7 + y, fr); P(11, 7 + y, fr); HL(7, 8, 7 + y, C(px.mix(s.hex, L.eyes.c || '#15131c', 0.4))); }
    }
    if (L.u.ear) P(12, 7 + y, GUN2);
    if (L.hat) drawHat(L, 0, y);
  }
  function headW(L, ps, y, hx) {
    const s = L.mS, o = hx | 0;
    /* skin, shifted by o for leaning poses */
    HL(5 + o, 10 + o, 3 + y, s.b); R(4 + o, 4 + y, 8, 5, s.b); HL(5 + o, 10 + o, 9 + y, s.b);
    P(3 + o, 7 + y, s.b); P(8 + o, 7 + y, s.d); HL(7 + o, 10 + o, 9 + y, s.d);
    if (ps.eyes === 'closed') P(5 + o, 7 + y, s.dd); else P(5 + o, 7 + y, EYE);
    if (L.beard === 1) { HL(4 + o, 6 + o, 9 + y, L.stub); P(4 + o, 8 + y, L.stub); P(7 + o, 8 + y, L.stub); }
    else if (L.beard === 2) { HL(4 + o, 7 + o, 9 + y, L.mH.b); HL(4 + o, 4 + o, 8 + y, L.mH.b); HL(6 + o, 8 + o, 8 + y, L.mH.b); P(8 + o, 9 + y, L.mH.d); }
    if (o) { const sv = B; const tmp = new Uint32Array(FW * FH); B = tmp; drawHair(L, 1, y); if (L.hat) drawHat(L, 1, y); B = sv; for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const v = tmp[j * FW + i]; if (v) P(i + o, j, v); } }
    else drawHair(L, 1, y);
    if (L.eyes) {
      const f = C(L.eyes.c || '#15131c');
      const dark = px.lum(L.eyes.c || '#15131c') < 0.2, br = dark ? s.dd : f;
      if (L.eyes.s === 'shades') { HL(4 + o, 5 + o, 7 + y, LENS); P(4 + o, 7 + y, GLINT); HL(6 + o, 7 + o, 7 + y, br); }
      else { const fr = C(px.mix(s.hex, L.eyes.c || '#15131c', 0.7)); P(4 + o, 7 + y, fr); HL(6 + o, 8 + o, 7 + y, fr); }
    }
    if (L.hat && !o) drawHat(L, 1, y);
  }
  function headN(L, ps, y) {
    const s = L.mS; headSkin(L, y);
    VL(11, 5 + y, 8 + y, s.d); HL(5, 10, 9 + y, s.d);
    drawHair(L, 3, y);
    if (L.eyes) { const f = C(L.eyes.c || '#15131c'); P(4, 7 + y, f); P(11, 7 + y, f); }
    if (L.hat) drawHat(L, 3, y);
  }

  /* ================================================================== bodies: south / north */
  function shoeFB(L, x0, y, inner) {
    const f = L.mF, s = L.mS;
    switch (L.fs) {
      case 'boot': HL(x0, x0 + 2, y - 1, f.b); HL(x0, x0 + 2, y, f.b); HL(x0, x0 + 2, y + 1, f.dd); P(x0 + 1, y - 1, f.l); break;
      case 'dress': HL(x0, x0 + 2, y, f.b); HL(x0, x0 + 2, y + 1, f.dd); P(x0 + (inner > 0 ? 0 : 1), y, f.l); break;
      case 'sandal': HL(x0, x0 + 2, y, s.b); P(x0 + 1, y, f.b); HL(x0, x0 + 2, y + 1, f.d); break;
      default: HL(x0, x0 + 2, y, f.b); HL(x0, x0 + 2, y + 1, SOLE); P(x0 + 1, y, f.l);
    }
    P(inner > 0 ? x0 + 2 : x0, y, f.d);
  }
  function legsFB(L, ps, ly, tx0, tx1) {
    const b = L.mB, s = L.mS, bs = L.dress ? 'skirt' : L.bs, skirtM = L.dress ? L.mT : b;
    if (ps.legs === 'ride') {
      HL(tx0, tx1, ly - 1, b.b);
      for (let k = 0; k < 2; k++) { const x0 = k ? 9 : 4; R(x0, ly, 3, 22 - ly, b.b); VL(k ? 9 : 6, ly, 21, b.d); if (bs === 'shorts' || bs === 'skirt') R(x0, ly + 2, 3, 20 - ly, s.b); shoeFB(L, x0, 22, k ? -1 : 1); }
      HL(7, 8, ly, b.d);
      return;
    }
    if (ps.legs === 'sit') {
      if (ps.back) { HL(tx0, tx1, ly - 1, b.b); HL(tx0, tx1, ly, b.d); R(5, ly + 1, 2, 2, b.dd); R(9, ly + 1, 2, 2, b.dd); return; }
      HL(tx0, tx1, ly - 1, b.b);
      for (let k = 0; k < 2; k++) {
        const x0 = k ? 8 : 5; const bare = bs === 'shorts' || bs === 'skirt';
        HL(x0, x0 + 2, ly, bare ? (bs === 'skirt' ? skirtM.b : b.b) : b.l); HL(x0, x0 + 2, ly + 1, bare ? s.b : b.b);
        shoeFB(L, x0, 22, k ? -1 : 1);
      }
      P(7, ly + 1, bs === 'shorts' || bs === 'skirt' ? s.d : b.d);
      if (bs === 'skirt') HL(tx0 - (L.broad ? 0 : 1), tx1 + (L.broad ? 0 : 1), ly, skirtM.b);
      return;
    }
    const liftL = ps.step === 'B' ? 1 : 0, liftR = ps.step === 'A' ? 1 : 0;
    HL(tx0, tx1, ly - 1, b.b); P(tx1, ly - 1, b.d);
    for (let k = 0; k < 2; k++) {
      const x0 = k ? 8 : 5, lift = k ? liftR : liftL, ye = 21 - lift;
      for (let y = ly; y <= ye; y++) {
        let bare = (bs === 'shorts' && y >= ly + 2) || bs === 'skirt';
        if (bs === 'skirt') { if (y >= ly + 3) { HL(x0 + (k ? 1 : 0), x0 + (k ? 2 : 1), y, s.b); } continue; }
        HL(x0, x0 + 2, y, bare ? s.b : lift ? b.d : b.b);
        if (k === 0) P(7, y, bare ? s.d : b.d); else if (!bare) P(10, y, b.d);
      }
      if (bs === 'sweats') HL(x0, x0 + 2, ye, b.d);
      if (bs === 'cargo') { P(k ? 10 : 5, ly + 2, b.dd); P(k ? 10 : 5, ly + 3, b.d); }
      if (bs === 'jeans') P(k ? 9 : 5, ly + 1, b.l);
      if (bs === 'slacks') VL(k ? 9 : 6, ly + 1, ye, b.l);
      if (L.u.check) { for (let y = ly; y <= ye; y++) for (let x = x0; x <= x0 + 2; x++) if ((x + y) & 1) P(x, y, b.d); }
      shoeFB(L, x0, ye + 1, k ? -1 : 1);
    }
    if (bs === 'skirt') {
      const m = skirtM, f0 = Math.max(3, tx0 - 1), f1 = Math.min(12, tx1 + 1);
      HL(tx0, tx1, ly - 1, m.b); HL(tx0, tx1, ly, m.b); HL(f0, f1, ly + 1, m.b); HL(f0, f1, ly + 2, m.b);
      P(tx1, ly, m.d); P(f1, ly + 1, m.d); HL(f0 + 1, f1, ly + 2, m.d); P(f0 + 2, ly + 1, m.l);
    }
    if (L.u.belt) { HL(tx0, tx1, ly - 1, C(L.u.belt)); HL(7, 8, ly - 1, GOLD); }
  }

  /* torso, front view */
  function torsoF(L, ty, tx0, tx1, ly) {
    const T = L.mT, s = L.mS, w = tx1 - tx0 + 1;
    R(tx0, ty, w, 6, T.b); VL(tx1, ty + 1, ty + 5, T.d);
    switch (L.ts) {
      case 'shirt': HL(7, 8, ty, s.d); P(6, ty, T.l); P(9, ty, T.l); P(8, ty + 2, T.d); P(8, ty + 4, T.d); break;
      case 'polo': HL(7, 8, ty, s.b); P(6, ty, L.tc2 || T.l); P(9, ty, L.tc2 || T.l); P(7, ty + 1, T.d); if (L.tc2) HL(tx0, tx1, ty + 5, L.tc2); break;
      case 'tank': HL(tx0, tx1, ty, s.b); P(6, ty, T.b); P(9, ty, T.b); P(tx1, ty, s.d); break;
      case 'sweater': HL(6, 9, ty, T.d); HL(tx0, tx1, ty + 5, T.d); if (L.tc2) { HL(tx0, tx1, ty + 2, L.tc2); } break;
      case 'blouse': HL(7, 8, ty, s.b); HL(7, 8, ty + 1, s.b); P(6, ty, T.l); P(9, ty, T.l); P(6, ty + 1, T.l); break;
      case 'dress': HL(6, 9, ty, s.b); P(tx0, ty, T.b); P(tx1, ty, T.b); if (L.tc2) HL(tx0, tx1, ty + 5, L.tc2); break;
      default: HL(7, 8, ty, s.b); if (L.tc2) R(7, ty + 2, 2, 2, L.tc2);
    }
    const O = L.mO;
    if (O) {
      const lw = 7 - tx0, c2 = L.oc2;
      switch (L.os) {
        case 'jacket': R(tx0, ty, lw, 6, O.b); R(9, ty, lw, 6, O.b); VL(tx1, ty + 1, ty + 5, O.d); P(6, ty, O.l); P(9, ty, O.l); VL(9, ty + 1, ty + 5, O.d); if (c2) { P(tx0, ty + 2, c2); } break;
        case 'bomber': R(tx0, ty, w, 6, O.b); VL(tx1, ty + 1, ty + 4, O.d); HL(6, 9, ty, c2 || O.dd); HL(tx0, tx1, ty + 5, c2 || O.dd); VL(8, ty + 1, ty + 4, O.d); P(6, ty + 2, O.l); break;
        case 'blazer': case 'vest':
          R(tx0, ty, w, 6, O.b); HL(6, 9, ty, T.b); P(6, ty, T.l); P(9, ty, T.l); HL(7, 8, ty, L.ts === 'shirt' ? s.d : s.b); HL(7, 8, ty + 1, T.b); HL(7, 8, ty + 2, T.b);
          P(6, ty + 1, O.d); P(9, ty + 1, O.d); P(6, ty + 2, O.l); VL(tx1, ty + 1, ty + 5, O.d); P(8, ty + 4, O.dd); break;
        case 'suit':
          R(tx0, ty, w, 6, O.b); P(6, ty, T.l); P(9, ty, T.l); HL(7, 8, ty, c2 || C('#8f2b3a')); R(7, ty + 1, 2, 2, c2 || C('#8f2b3a')); P(8, ty + 2, T.b);
          P(6, ty + 1, O.d); P(9, ty + 1, O.d); VL(tx1, ty + 1, ty + 5, O.d); P(8, ty + 4, O.dd); P(tx0 + 1, ty + 2, O.l); break;
        case 'coat': {
          const hgt = ly + 2 - ty;
          R(tx0, ty, w, hgt, O.b); HL(6, 9, ty, T.b); HL(7, 8, ty, s.b); HL(7, 8, ty + 1, T.b); P(6, ty, O.l); P(9, ty, O.l); P(6, ty + 1, O.d); P(9, ty + 1, O.d);
          VL(tx1, ty + 1, ty + hgt - 1, O.d); VL(8, ty + 2, ty + hgt - 1, O.d); P(7, ty + 3, O.dd); P(7, ty + 5, O.dd); HL(tx0, tx1, ty + hgt - 1, O.d); break;
        }
        case 'puffer': R(tx0, ty, w, 6, O.b); HL(6, 9, ty, O.l); HL(tx0, tx1, ty + 1, O.d); HL(tx0, tx1, ty + 3, O.d); HL(tx0, tx1, ty + 5, O.d); VL(8, ty + 1, ty + 5, O.dd); P(tx0, ty + 2, O.l); P(tx0, ty + 4, O.l); break;
        default: /* hoodie */
          R(tx0, ty, w, 6, O.b); VL(tx1, ty + 1, ty + 5, O.d); P(5, ty, O.l); P(6, ty, O.l); P(9, ty, O.l); P(10, ty, O.l); HL(7, 8, ty, s.d); P(7, ty + 1, STRING); P(8, ty + 2, STRING); HL(6, 9, ty + 4, O.d); HL(tx0, tx1, ty + 5, O.d);
      }
    }
    const u = L.u;
    if (u.apron) { const A = M(u.apron); R(6, ty + 1, 4, 2, A.b); R(tx0, ty + 3, w, ly + 2 - (ty + 3), A.b); VL(tx1, ty + 3, ly + 1, A.d); P(6, ty, A.d); P(9, ty, A.d); P(9, ty + 1, A.d); HL(tx0 + 1, tx1 - 1, ty + 5, A.d); }
    if (u.apronShort) { const A = M(u.apronShort); R(tx0, ly - 1, w, 3, A.b); VL(tx1, ly - 1, ly + 1, A.d); }
    if (u.stripe) { const sc = C(u.stripe); HL(tx0, tx1, ty + 3, sc); P(tx0 + 1, ty + 1, sc); P(tx1 - 1, ty + 1, sc); P(tx0 + 1, ty + 2, sc); P(tx1 - 1, ty + 2, sc); }
    if (u.badge) P(tx1 - 1, ty + 1, GOLD);
    if (u.patch) P(tx1 - 1, ty + 1, C(u.patch));
    if (u.buttons) { const bc = C(u.buttons); P(6, ty + 1, bc); P(9, ty + 1, bc); P(6, ty + 3, bc); P(9, ty + 3, bc); }
    if (u.bow) { HL(7, 8, ty, C(u.bow)); }
    if (u.steth) { P(6, ty + 1, GUN); P(9, ty + 1, GUN); P(9, ty + 2, SILVER); P(6, ty + 2, GUN); }
    if (u.smudge) P(tx0 + 1, ty + 4, T.dd);
    if (L.neck) { const nc = C(L.neck.c || '#f0c040'); P(7, ty + 1, nc); P(8, ty + 1, nc); }
  }
  /* torso, back view */
  function torsoB(L, ty, tx0, tx1, ly) {
    const T = L.mT, s = L.mS, w = tx1 - tx0 + 1;
    R(tx0, ty, w, 6, T.b); VL(tx1, ty + 1, ty + 5, T.d);
    if (L.ts === 'tank') { HL(tx0, tx1, ty, s.b); P(6, ty, T.b); P(9, ty, T.b); }
    else if (L.ts === 'shirt' || L.ts === 'polo') HL(6, 9, ty, L.tc2 && L.ts === 'polo' ? L.tc2 : T.l);
    else if (L.ts === 'sweater') { HL(6, 9, ty, T.d); HL(tx0, tx1, ty + 5, T.d); if (L.tc2) HL(tx0, tx1, ty + 2, L.tc2); }
    else if (L.ts === 'dress') { HL(6, 9, ty, s.b); }
    const O = L.mO;
    if (O) {
      const c2 = L.oc2;
      if (L.os === 'coat') { const hgt = ly + 2 - ty; R(tx0, ty, w, hgt, O.b); VL(tx1, ty + 1, ty + hgt - 1, O.d); HL(6, 9, ty, O.l); VL(8, ty + 4, ty + hgt - 1, O.d); HL(tx0, tx1, ty + hgt - 1, O.d); }
      else {
        R(tx0, ty, w, 6, O.b); VL(tx1, ty + 1, ty + 5, O.d);
        if (L.os === 'hoodie') { R(6, ty, 4, 3, O.d); HL(6, 9, ty, O.l); P(6, ty + 2, O.b); P(9, ty + 2, O.b); HL(tx0, tx1, ty + 5, O.d); }
        else if (L.os === 'bomber') { HL(6, 9, ty, c2 || O.dd); HL(tx0, tx1, ty + 5, c2 || O.dd); }
        else if (L.os === 'puffer') { HL(6, 9, ty, O.l); HL(tx0, tx1, ty + 1, O.d); HL(tx0, tx1, ty + 3, O.d); HL(tx0, tx1, ty + 5, O.d); }
        else if (L.os === 'vest') { HL(6, 9, ty, T.l); }
        else { HL(6, 9, ty, O.l); VL(8, ty + 3, ty + 5, O.d); }
      }
    }
    const u = L.u;
    if (u.apron) { const A = M(u.apron); P(7, ty, A.d); P(8, ty, A.d); HL(tx0, tx1, ty + 3, A.d); P(7, ty + 4, A.b); P(8, ty + 4, A.b); }
    if (u.apronShort) { const A = M(u.apronShort); HL(tx0, tx1, ly - 1, A.b); HL(7, 8, ly, A.b); }
    if (u.stripe) { const sc = C(u.stripe); HL(tx0, tx1, ty + 3, sc); P(tx0 + 1, ty + 1, sc); P(tx1 - 1, ty + 1, sc); P(tx0 + 1, ty + 2, sc); P(tx1 - 1, ty + 2, sc); }
  }

  /* one arm in front/back views. side: -1 screen-left, +1 screen-right */
  function armFB(L, side, mode, ty, ax, back) {
    const sl = L.sleeve, m = L.mSl, s = L.mS, bulk = L.bulk;
    const seg = (x, y, i, hand) => {
      if (hand || i >= sl) { P(x, y, hand ? s.b : side > 0 ? s.d : s.b); return; }
      if (bulk) { P(x, y, m.b); P(x + side, y, m.d); } else P(x, y, side > 0 ? m.dd : m.d);
    };
    switch (mode) {
      case 'fwd': for (let i = 0; i < 5; i++) seg(ax, ty + 1 + i, i); seg(ax, ty + 6, 5, true); break;
      case 'back': for (let i = 0; i < 3; i++) seg(ax, ty + 1 + i, i); seg(ax, ty + 4, 3, true); break;
      case 'carry': seg(ax, ty + 1, 0); seg(ax, ty + 2, 1); seg(ax, ty + 3, 2); if (!back) { seg(ax - side, ty + 3, 3); seg(ax - side, ty + 4, 4, true); } break;
      case 'p0': seg(ax, ty + 1, 0); seg(ax, ty + 2, 1); seg(ax + side, ty + 2, 2); seg(ax + side, ty + 1, 4, true); break;
      case 'p1':
        if (back) { seg(ax, ty + 1, 0); seg(ax, ty, 1); seg(ax, ty - 1, 2); seg(ax, ty - 2, 3); seg(ax, ty - 3, 4, true); P(ax, ty - 4, s.b); }
        else { seg(ax, ty + 1, 0); seg(ax, ty + 2, 1); seg(ax, ty + 3, 2); const fx = side > 0 ? ax - 1 : ax; R(fx, ty + 4, 2, 2, s.b); HL(fx, fx + 1, ty + 6, s.d); P(fx + 1, ty + 5, s.d); }
        break;
      case 'aim':
        if (back) { seg(ax, ty + 1, 0); seg(ax, ty + 2, 1); seg(ax - side, ty + 2, 2); }
        else { seg(ax, ty + 1, 0); seg(ax - side, ty + 2, 1); seg(ax - side * 2, ty + 3, 3, true); }
        break;
      case 'up': seg(ax, ty + 1, 0); seg(ax + side, ty, 1); for (let i = 0; i < 3; i++) seg(ax + side * 2, ty - 1 - i, 2 + i); seg(ax + side * 2, ty - 4, 5, true); seg(ax + side * 2, ty - 5, 5, true); break;
      case 'bars': seg(ax, ty + 1, 0); seg(ax + side, ty + 2, 1); seg(ax + side, ty + 3, 2); seg(ax + side, ty + 4, 5, true); break;
      default: for (let i = 0; i < 4; i++) seg(ax, ty + 1 + i, i); seg(ax, ty + 5, 4, true);
    }
  }

  function bodyFB(L, ps, back) {
    const yb = ps.yb | 0, ty = 10 + yb, ly = 17 + yb;
    const tx0 = L.broad ? 4 : 5, tx1 = L.broad ? 11 : 10, ax0 = tx0 - 1, ax1 = tx1 + 1;
    let aL = 'down', aR = 'down';
    if (ps.step) { const sw = ps.step === 'A'; aL = sw ? 'back' : 'fwd'; aR = sw ? 'fwd' : 'back'; }
    if (ps.arm === 'carry' || ps.arm === 'aim' || ps.arm === 'up' || ps.arm === 'bars') aL = aR = ps.arm;
    else if (ps.arm === 'p0' || ps.arm === 'p1') { if (back) { aL = ps.arm; aR = 'down'; } else { aR = ps.arm; aL = 'down'; } }
    if (ps.drib) { const m = ps.drib === 'lo' ? 'fwd' : 'back'; if (back) { aR = m; aL = 'down'; } else { aL = m; aR = 'down'; } }
    if (ps.armL) aL = ps.armL; if (ps.armR) aR = ps.armR;
    legsFB(L, Object.assign({}, ps, { back }), ly, tx0, tx1);
    if (back) torsoB(L, ty, tx0, tx1, ly); else torsoF(L, ty, tx0, tx1, ly);
    armFB(L, -1, aL, ty, ax0, back); armFB(L, 1, aR, ty, ax1, back);
    if (L.watch && aL !== 'up') P(ax0, ty + (aL === 'fwd' ? 5 : aL === 'back' ? 3 : aL === 'carry' ? 2 : 4), C(L.watch.c || '#c9d0d8'));
    /* bags */
    if (L.bag) {
      const g = M(L.bag.c || '#5a4636'), bs = L.bag.s;
      if (bs === 'backpack') {
        if (back) { R(5, ty, 6, 6, g.b); VL(10, ty + 1, ty + 5, g.d); HL(5, 10, ty + 5, g.d); R(6, ty + 3, 4, 2, g.d); HL(7, 8, ty, g.l); P(6, ty + 1, g.l); }
        else { VL(tx0, ty, ty + 3, g.d); VL(tx1, ty, ty + 3, g.dd); }
      } else if (bs === 'tote') {
        const bx = back ? ax1 : ax0 - 2, hy2 = ty + 5;
        if (aL === 'down' || aL === 'fwd' || aL === 'back') { R(bx, hy2 + 1, 3, 4, g.b); VL(bx + 2, hy2 + 1, hy2 + 4, g.d); HL(bx, bx + 2, hy2 + 4, g.d); P(bx + 1, hy2, g.dd); P(bx, hy2 + 1, g.l); }
      } else {
        if (back) { for (let i = 0; i < 5; i++) P(6 + i, ty + i, g.d); R(9, ty + 5, 3, 3, g.b); HL(9, 11, ty + 7, g.d); }
        else { for (let i = 0; i < 5; i++) P(9 - i, ty + i, g.d); R(3, ty + 5, 3, 3, g.b); HL(3, 5, ty + 7, g.d); P(5, ty + 6, g.d); P(4, ty + 5, g.l); }
      }
    }
    if (ps.arm === 'aim' && !back) { R(7, ty + 3, 2, 3, GUN); P(7, ty + 3, GUN2); }
    if (back) headN(L, ps, yb); else headS(L, ps, yb);
  }

  /* ================================================================== body: west (east is mirrored) */
  function shoeW(L, x, y, dark) {
    const f = L.mF, s = L.mS, a = dark ? f.d : f.b, b = dark ? f.dd : f.d;
    switch (L.fs) {
      case 'boot': HL(x, x + 1, y - 1, a); HL(x - 1, x + 2, y, a); HL(x - 1, x + 2, y + 1, f.dd); break;
      case 'dress': HL(x - 1, x + 2, y, a); HL(x - 1, x + 2, y + 1, f.dd); if (!dark) P(x - 1, y, f.l); break;
      case 'sandal': HL(x - 1, x + 2, y, dark ? s.d : s.b); P(x, y, a); HL(x - 1, x + 2, y + 1, b); break;
      default: HL(x - 1, x + 2, y, a); HL(x - 1, x + 2, y + 1, dark ? C('#b9b4a8') : SOLE); if (!dark) P(x, y, f.l);
    }
  }
  function legW(L, x, ly, off, lift, dark, skirt) {
    const b = L.mB, s = L.mS, bs = L.bs, ye = 21 - lift, n = ye - ly + 1;
    let lx = x;
    for (let i = 0; i < n; i++) {
      const y = ly + i, t = n > 1 ? i / (n - 1) : 0;
      lx = x + Math.round(off * t);
      const bare = skirt || (bs === 'shorts' && i >= 2);
      const c1 = bare ? (dark ? s.d : s.b) : dark ? b.d : b.b, c2 = bare ? (dark ? s.dd : s.d) : dark ? b.dd : b.d;
      P(lx, y, c1); P(lx + 1, y, c2);
      if (L.u.check && !bare && (y & 1)) P(lx, y, b.d);
    }
    if (bs === 'sweats' && !skirt) HL(lx, lx + 1, ye, b.dd);
    if (bs === 'cargo' && !skirt && !dark && n > 3) P(lx + 1, ly + 2, b.dd);
    shoeW(L, lx, ye + 1, dark);
  }
  function bodyW(L, ps) {
    const yb = ps.yb | 0, ty = 10 + yb, ly = 17 + yb, hx = ps.hx | 0;
    const x0 = L.broad ? 5 : 6, x1 = 10 + (L.bulk ? 1 : 0), w = x1 - x0 + 1;
    const T = L.mT, O = L.mO, s = L.mS, b = L.mB, m = L.mSl, sl = L.sleeve, st = ps.stride || 1;
    const skirt = L.dress || L.bs === 'skirt', skM = L.dress ? L.mT : b;
    let arm = ps.arm || 'down';
    if (ps.step && !ps.arm) arm = ps.step === 'A' ? 'back' : 'fwd';
    /* far arm peeks out opposite the near arm while walking */
    if (ps.step && !ps.arm) {
      const fc = sl >= 3 ? m.dd : s.dd;
      if (arm === 'back') { P(x0 - 1, ty + 2, fc); P(x0 - 1, ty + 3, fc); P(x0 - 2, ty + 4, s.d); if (st > 1) P(x0 - 2, ty + 3, fc); }
      else { P(x1 + 1, ty + 2, fc); P(x1 + 1, ty + 3, fc); P(x1 + 2, ty + 4, s.d); }
    }
    /* legs */
    if (ps.legs === 'sit' || ps.legs === 'ride') {
      const ride = ps.legs === 'ride';
      const bare = skirt || L.bs === 'shorts';
      R(x0, ly - 1, w, 1, b.b);
      R(ride ? 5 : 4, ly - 1, ride ? 5 : 6, 2, skirt ? skM.b : b.b); HL(ride ? 5 : 4, 9, ly, skirt ? skM.d : b.d);
      const sx = ride ? 5 : 4;
      for (let y = ly + 1; y <= 21; y++) { P(sx, y, bare ? s.b : b.b); P(sx + 1, y, bare ? s.d : b.d); }
      shoeW(L, sx, 22, false);
    } else {
      HL(x0 + 1, 10, ly - 1, b.b); P(10, ly - 1, b.d);
      let nOff = 0, fOff = 0, nLift = 0, fLift = 0;
      if (ps.step === 'A') { nOff = -st - 1; fOff = st + 1; fLift = 1; }
      else if (ps.step === 'B') { nOff = st + 1; fOff = -st - 1; nLift = 1; }
      else if (ps.pass === 1) { fLift = 1; fOff = -1; } else if (ps.pass === 2) { nLift = 1; nOff = -1; }
      legW(L, 8, ly, fOff, fLift, true, skirt);
      legW(L, 7, ly, nOff, nLift, false, skirt);
      if (skirt) { R(x0, ly - 1, 10 - x0 + 1, 4, skM.b); VL(10, ly - 1, ly + 2, skM.d); HL(x0, 10, ly + 2, skM.d); P(x0 - 1, ly + 2, skM.d); P(x0, ly + 2, skM.b); }
      if (L.u.belt) HL(x0 + 1, 10, ly - 1, C(L.u.belt));
    }
    /* backpack sits behind the torso */
    if (L.bag && L.bag.s === 'backpack') { const g = M(L.bag.c || '#5a4636'); R(x1 + 1, ty, 2, 6, g.b); VL(x1 + 2, ty + 1, ty + 5, g.d); HL(x1 + 1, x1 + 2, ty + 5, g.dd); P(x1 + 1, ty, g.l); }
    /* torso */
    R(x0, ty, w, 6, T.b); VL(x1, ty + 1, ty + 5, T.d);
    if (L.ts === 'shirt' || L.ts === 'polo' || L.ts === 'blouse') P(x0, ty, L.tc2 && L.ts === 'polo' ? L.tc2 : T.l);
    if (L.ts === 'tank') { HL(x0 + 1, x1 - 1, ty, s.b); }
    if (L.ts === 'sweater') { HL(x0, x1, ty + 5, T.d); if (L.tc2) HL(x0, x1, ty + 2, L.tc2); }
    if (L.ts === 'tee' && L.tc2) P(x0, ty + 2, L.tc2);
    if (O) {
      const c2 = L.oc2;
      if (L.os === 'coat') { const hgt = ly + 2 - ty; R(x0, ty, w, hgt, O.b); VL(x1, ty + 1, ty + hgt - 1, O.d); HL(x0, x1, ty + hgt - 1, O.d); P(x0, ty, O.l); P(x0, ty + 1, T.b); }
      else {
        R(x0, ty, w, 6, O.b); VL(x1, ty + 1, ty + 5, O.d);
        if (L.os === 'jacket') { VL(x0, ty, ty + 5, T.b); P(x0 + 1, ty, O.l); }
        else if (L.os === 'blazer' || L.os === 'vest') { VL(x0, ty, ty + 2, T.b); P(x0 + 1, ty, O.l); }
        else if (L.os === 'suit') { P(x0, ty, T.l); VL(x0, ty + 1, ty + 2, c2 || C('#8f2b3a')); }
        else if (L.os === 'hoodie') { P(x1 + 1, ty - 1, O.d); P(x1 + 1, ty, O.b); P(x1, ty, O.l); P(x0 + 1, ty + 4, O.d); HL(x0, x1, ty + 5, O.d); P(x0, ty + 1, STRING); }
        else if (L.os === 'bomber') { HL(x0, x1, ty + 5, c2 || O.dd); P(x0, ty, c2 || O.dd); P(x0 + 1, ty, c2 || O.dd); }
        else if (L.os === 'puffer') { HL(x0, x1, ty + 1, O.d); HL(x0, x1, ty + 3, O.d); HL(x0, x1, ty + 5, O.d); P(x0, ty, O.l); P(x0 + 1, ty, O.l); }
      }
    }
    const u = L.u;
    if (u.apron) { const A = M(u.apron); VL(x0, ty + 1, ly + 1, A.b); VL(x0 + 1, ty + 3, ly + 1, A.d); P(x1, ty + 3, A.d); }
    if (u.apronShort) { const A = M(u.apronShort); R(x0, ly - 1, 3, 3, A.b); }
    if (u.stripe) { HL(x0, x1, ty + 3, C(u.stripe)); P(x0 + 1, ty + 1, C(u.stripe)); }
    if (u.badge) P(x0 + 1, ty + 1, GOLD);
    if (u.patch) P(x0 + 1, ty + 1, C(u.patch));
    if (u.bow) P(x0, ty, C(u.bow));
    if (u.steth) { P(x0, ty + 1, GUN); P(x0, ty + 2, SILVER); }
    if (L.neck) P(x0, ty + 1, C(L.neck.c || '#f0c040'));
    if (L.bag && L.bag.s === 'messenger') { const g = M(L.bag.c || '#5a4636'); P(7, ty, g.d); P(8, ty + 1, g.d); P(9, ty + 2, g.d); P(9, ty + 3, g.d); R(8, ty + 4, 3, 4, g.b); VL(10, ty + 4, ty + 7, g.d); HL(8, 10, ty + 7, g.d); P(8, ty + 4, g.l); }
    /* near arm */
    const ax = 8;
    const seg = (x, y, i, hand) => {
      if (hand || i >= sl) { P(x, y, s.b); P(x + 1, y, s.d); }
      else if (L.bulk) { P(x - 1, y, m.d); P(x, y, m.b); P(x + 1, y, m.d); }
      else { P(x, y, i === 0 ? m.l : m.b); P(x + 1, y, m.d); P(x - 1, y, G(x - 1, y) === m.b ? m.d : G(x - 1, y)); }
    };
    const head = () => headW(L, ps, yb, hx);
    let headDone = false;
    switch (arm) {
      case 'fwd': { const o = st > 1 ? [0, -1, -1, -2, -3] : [0, 0, -1, -1, -2]; for (let i = 0; i < 4; i++) seg(ax + o[i], ty + 1 + i, i); seg(ax + o[4], ty + 5, 4, true); break; }
      case 'back': { const o = st > 1 ? [0, 1, 1, 2, 3] : [0, 0, 1, 1, 2]; for (let i = 0; i < 4; i++) seg(ax + o[i], ty + 1 + i, i); seg(ax + o[4], ty + 5, 4, true); break; }
      case 'carry': seg(ax, ty + 1, 0); seg(ax, ty + 2, 1); for (let i = 0; i < 3; i++) { P(ax - 1 - i, ty + 3, i + 2 < sl ? m.d : s.b); P(ax - 1 - i, ty + 4, i + 2 < sl ? m.dd : s.d); } P(4, ty + 3, s.b); P(4, ty + 4, s.d); break;
      case 'p0': seg(ax, ty + 1, 0); seg(ax + 1, ty + 2, 1); P(ax, ty + 3, sl > 2 ? m.d : s.b); P(ax - 1, ty + 3, sl > 3 ? m.d : s.b); R(ax - 2, ty + 2, 2, 2, s.b); P(ax - 2, ty + 3, s.d); break;
      case 'p1': seg(ax, ty + 1, 0); for (let i = 0; i < 5; i++) { P(ax - i, ty + 2, i < sl ? m.d : s.b); P(ax - i, ty + 3, i < sl ? m.dd : s.d); } R(1, ty + 1, 3, 3, s.b); HL(1, 3, ty + 3, s.d); P(3, ty + 1, s.l); break;
      case 'aim': seg(ax, ty + 1, 0); for (let i = 0; i < 4; i++) { P(ax - i, ty + 2, i < sl ? m.d : s.b); } P(ax, ty + 3, sl > 1 ? m.dd : s.d); P(4, ty + 2, s.b); P(4, ty + 3, s.d); HL(1, 3, ty + 1, GUN); P(1, ty + 1, GUN2); P(3, ty + 2, GUN); break;
      case 'up': { head(); headDone = true; const up = [[6, 0], [5, 0], [4, -1], [3, -1], [2, -2], [2, -3], [2, -4]]; for (let i = 0; i < up.length; i++) P(up[i][0], ty + up[i][1], i < sl + 1 ? (i & 1 ? m.d : m.b) : s.b); P(2, ty - 5, s.b); P(2, ty - 6, s.b); P(1, ty - 6, s.b); P(1, ty - 5, s.d); break; }
      case 'bars': seg(ax, ty + 1, 0); seg(ax - 1, ty + 2, 1); seg(ax - 2, ty + 3, 2); seg(ax - 3, ty + 3, 3); P(ax - 4, ty + 4, s.b); P(ax - 3, ty + 4, s.d); break;
      default: for (let i = 0; i < 4; i++) seg(ax, ty + 1 + i, i); seg(ax, ty + 5, 4, true);
    }
    if (L.watch && (arm === 'down' || arm === 'fwd' || arm === 'back')) { const o = arm === 'fwd' ? -1 : arm === 'back' ? 1 : 0; P(ax + o, ty + 4, C(L.watch.c || '#c9d0d8')); }
    if (L.bag && L.bag.s === 'tote' && (arm === 'down' || arm === 'fwd' || arm === 'back')) {
      const g = M(L.bag.c || '#5a4636'), o = arm === 'fwd' ? -2 : arm === 'back' ? 2 : 0, bx = ax - 1 + o, by = ty + 6;
      P(bx + 1, by, g.dd); R(bx, by + 1, 4, 4, g.b); VL(bx + 3, by + 1, by + 4, g.d); HL(bx, bx + 3, by + 4, g.d); P(bx, by + 1, g.l);
    }
    if (!headDone) head();
  }

  /* ================================================================== poses */
  function poseOf(name, f) {
    switch (name) {
      case 'walk': case 'run': case 'carry': {
        const stp = f === 0 ? 'A' : f === 2 ? 'B' : null;
        const ps = { yb: stp ? 1 : 0, step: stp, stride: name === 'run' ? 2 : 1, pass: stp ? 0 : f === 1 ? 1 : 2 };
        if (name === 'carry') ps.arm = 'carry';
        return ps;
      }
      case 'idle': return { eyes: f === 1 ? 'closed' : 'open' };
      case 'talk': return { mouth: 1 };
      case 'sit': return { yb: 3, legs: 'sit' };
      case 'ride': return { yb: 2, legs: 'ride', arm: 'bars', hx: -1 };
      case 'punch': return f ? { arm: 'p1', yb: 1, step: 'A', stride: 1 } : { arm: 'p0' };
      case 'aim': return { arm: 'aim' };
      case 'hands': return { arm: 'up' };
      case 'dribble': { const stp = f === 0 ? 'A' : f === 2 ? 'B' : null; return { yb: 1, step: stp, stride: 1, pass: stp ? 0 : f === 1 ? 1 : 2, arm: f & 1 ? 'p0' : 'fwd', drib: f & 1 ? 'hi' : 'lo' }; }
      case 'dribidle': return f ? { yb: 1, arm: 'p0', drib: 'hi' } : { yb: 1, arm: 'fwd', drib: 'lo' };
      case 'shoot': return f === 0 ? { yb: 2, arm: 'carry' } : f === 1 ? { arm: 'up' } : { arm: 'up', armL: 'down' };
      case 'guard': return { yb: 1, arm: 'p0', armL: 'p0', armR: 'p0' };
      case 'asleep': return { eyes: 'closed' };
      case 'ko': return { eyes: 'closed', arm: 'up', mouth: 1 };
      default: return {};
    }
  }
  /* raw (un-outlined) 16x24 fill for dir 0|1|3 */
  function raster(L, ps, dir) {
    const buf = new Uint32Array(FW * FH);
    B = buf; BW = FW; BH = FH;
    if (dir === 0) bodyFB(L, ps, false); else if (dir === 3) bodyFB(L, ps, true); else bodyW(L, ps);
    return buf;
  }
  function frame(L, name, dir, f) {
    const ps = poseOf(name, f);
    if ((name === 'punch') && dir !== 1 && dir !== 2) { ps.step = null; if (f) ps.yb = 0; }
    let buf = raster(L, ps, dir === 2 ? 1 : dir);
    if (dir === 2) buf = mirror(buf, FW, FH);
    return toCanvas(outline(buf, FW, FH), FW, FH);
  }
  function lying(L, name) {
    const buf = rotate(raster(L, poseOf(name, 0), 0), name === 'asleep');
    /* settle onto the ground: push rows down so the body rests on the bottom edge */
    let low = 0; for (let y = FW - 1; y >= 0 && !low; y--) for (let x = 0; x < FH; x++) if (buf[y * FH + x]) { low = y; break; }
    const sh = Math.max(0, FW - 2 - low), o = new Uint32Array(FH * FW);
    for (let y = 0; y < FW - sh; y++) for (let x = 0; x < FH; x++) o[(y + sh) * FH + x] = buf[y * FH + x];
    return toCanvas(outline(o, FH, FW), FH, FW);
  }

  /* ---------- sheets ---------- */
  const DIRS = [0, 1, 2, 3];
  function Sheet(look) { this.look = look; this.L = resolve(look); this._ = {}; }
  function lazy(name, build) { Object.defineProperty(Sheet.prototype, name, { get() { return this._[name] || (this._[name] = build(this.L)); } }); }
  const multi = (name, n) => (L) => DIRS.map((d) => { const a = []; for (let f = 0; f < n; f++) a.push(frame(L, name, d, f)); return a; });
  const single = (name) => (L) => DIRS.map((d) => frame(L, name, d, 0));
  lazy('walk', multi('walk', 4)); lazy('run', multi('run', 4)); lazy('carry', multi('carry', 4));
  lazy('idle', multi('idle', 2)); lazy('punch', multi('punch', 2));
  lazy('sit', single('sit')); lazy('aim', single('aim')); lazy('ride', single('ride')); lazy('hands', single('hands'));
  lazy('dribble', multi('dribble', 4)); lazy('dribidle', multi('dribidle', 2)); lazy('shoot', multi('shoot', 3)); lazy('guard', single('guard'));
  lazy('talk', (L) => frame(L, 'talk', 0, 0));
  lazy('sleep', (L) => lying(L, 'asleep')); lazy('down', (L) => lying(L, 'ko'));

  const sheets = new Map();
  art.charSheet = function (look) {
    const k = art.lookKey(look);
    let s = sheets.get(k);
    if (!s) {
      if (sheets.size > 1400) { let n = 0; for (const key of sheets.keys()) { sheets.delete(key); if (++n > 350) break; } }
      s = new Sheet(look); sheets.set(k, s);
    }
    return s;
  };
  art.charFrame = function (look, pose, dir, f) {
    const s = art.charSheet(look), p = s[pose || 'idle'];
    if (!p) return s.idle[dir | 0][0];
    if (!Array.isArray(p)) return p;
    const d = p[(dir | 0) & 3];
    return Array.isArray(d) ? d[(f | 0) % d.length] : d;
  };
  art.CHAR_W = FW; art.CHAR_H = FH;

  /* ================================================================== portrait (32x32 bust) */
  function scale2x(src, w, h) {
    const o = new Uint32Array(w * 2 * h * 2), W2 = w * 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = src[y * w + x];
      const a = y > 0 ? src[(y - 1) * w + x] : p, b = x < w - 1 ? src[y * w + x + 1] : p, c = x > 0 ? src[y * w + x - 1] : p, d = y < h - 1 ? src[(y + 1) * w + x] : p;
      let e0 = p, e1 = p, e2 = p, e3 = p;
      if (c !== b && a !== d) { if (c === a) e0 = a; if (a === b) e1 = b; if (d === c) e2 = c; if (b === d) e3 = d; }
      const i = y * 2 * W2 + x * 2; o[i] = e0; o[i + 1] = e1; o[i + W2] = e2; o[i + W2 + 1] = e3;
    }
    return o;
  }
  const pcache = new Map();
  art.portrait = function (look, size, mood) {
    size = size || 32; mood = mood || 'neutral';
    const key = art.lookKey(look) + '#' + size + mood;
    let cv = pcache.get(key); if (cv) return cv;
    const L = resolve(look), s = L.mS;
    const eyesItem = L.eyes; L.eyes = null;
    const raw = raster(L, { eyes: 'none' }, 0);
    L.eyes = eyesItem;
    const big = scale2x(raw.subarray(0, FW * 16), FW, 16);
    B = big; BW = 32; BH = 32;
    const isSkin = (x, y) => { const v = G(x, y); return v === s.b || v === s.d || v === s.l; };
    const brow = L.hair === 12 ? s.dd : L.mH.d, WHITE = C('#f6f2ea'), BLUSH = C(px.mix(s.hex, '#e0507a', 0.4));
    /* soft face shading: cheek shadow + nose */
    P(15, 16, s.d); P(16, 17, s.d);
    if (mood === 'flirty' || mood === 'happy') { HL(10, 11, 16, BLUSH); HL(20, 21, 16, BLUSH); }
    const shades = eyesItem && eyesItem.s === 'shades';
    if (!shades) {
      const eye = (x, wink) => {
        if (mood === 'happy' || wink) { HL(x, x + 1, 14, EYE); P(x - 1, 15, EYE); P(x + 2, 15, EYE); }
        else if (mood === 'scared') { R(x, 13, 2, 3, WHITE); P(x - 1, 14, WHITE); P(x + 2, 14, WHITE); P(x, 14, EYE); HL(x, x + 1, 12, s.dd); }
        else { R(x, 13, 2, 3, EYE); P(x - 1, 14, WHITE); P(x - 1, 15, WHITE); P(x, 13, WHITE); HL(x - 1, x + 2, 12, s.dd); if (mood === 'angry') { P(x - 1, 14, EYE); } }
      };
      eye(12, false); eye(18, mood === 'flirty');
      /* brows (only over bare skin so fringes win) */
      const br = (x, y) => { if (isSkin(x, y)) P(x, y, brow); };
      if (mood === 'angry') { br(11, 10); br(12, 10); br(13, 11); br(14, 11); br(20, 10); br(19, 10); br(18, 11); br(17, 11); }
      else if (mood === 'scared') { for (let x = 11; x <= 13; x++) br(x, 10); for (let x = 18; x <= 20; x++) br(x, 10); }
      else { for (let x = 11; x <= 14; x++) br(x, 11); for (let x = 17; x <= 20; x++) br(x, 11); }
    }
    /* mouth */
    if (mood === 'happy' || mood === 'flirty') { HL(14, 17, 18, MOUTH); P(13, 17, MOUTH); P(18, 17, MOUTH); if (mood === 'happy') HL(14, 17, 17, WHITE); }
    else if (mood === 'angry') { HL(14, 17, 17, MOUTH); P(13, 18, MOUTH); P(18, 18, MOUTH); }
    else if (mood === 'scared') { R(15, 17, 2, 2, MOUTH); }
    else { HL(14, 17, 18, C(px.mix(s.hex, '#6a1c30', 0.55))); }
    if (L.beard === 2) { for (let x = 13; x <= 18; x++) if (G(x, 18) === s.b) P(x, 18, L.mH.b); }
    /* eyewear at full res */
    if (eyesItem) {
      const f = C(eyesItem.c || '#15131c');
      if (shades) { R(10, 13, 5, 3, LENS); R(17, 13, 5, 3, LENS); HL(10, 14, 12, f); HL(17, 21, 12, f); HL(15, 16, 13, f); HL(7, 9, 13, f); HL(22, 24, 13, f); P(11, 13, C('#5a5a78')); P(18, 13, C('#5a5a78')); }
      else { for (const x0 of [10, 17]) { HL(x0, x0 + 4, 12, f); HL(x0, x0 + 4, 16, f); VL(x0, 12, 16, f); VL(x0 + 4, 12, 16, f); } HL(15, 16, 13, f); HL(7, 9, 13, f); HL(22, 24, 13, f); }
    }
    /* hat brims etc. were scaled with the sprite; redraw nothing else */
    cv = toCanvas(outline(big, 32, 32), 32, 32);
    const k = Math.max(1, Math.round(size / 32));
    if (k > 1) cv = px.scale(cv, k);
    if (pcache.size > 600) pcache.clear();
    pcache.set(key, cv);
    return cv;
  };

  /* ================================================================== random looks */
  const CL = {
    thrift: ['#6b6f7a', '#7a6a58', '#566b5a', '#8a5a4a', '#4a5570', '#9a8f7a', '#5d5066', '#3f4a45', '#a39a8c', '#70594a', '#7d3f3a', '#44506a'],
    casual: ['#d1423f', '#3f74c9', '#4f9a52', '#e2803a', '#f4efe6', '#2b2a33', '#7a4fb8', '#2f9c95', '#e8b830', '#e56aa8', '#8aa0b8', '#c96a4a', '#5b8fd0', '#b8d06a'],
    smart: ['#f4efe6', '#cfd8e6', '#2b3a5c', '#5a4636', '#7d8a6a', '#b8a078', '#8f2b3a', '#3d5a50', '#d8c8b0', '#4a4458', '#9ab4c8', '#c8a0a8'],
    shirt: ['#f4efe6', '#f4efe6', '#cfe0f2', '#f2d8dc', '#e6ead8', '#d8d2ee', '#bcd4ee'],
    biz: ['#22283c', '#2f2f38', '#3d3f4a', '#1f2a44', '#4a3b32', '#5a5f6e', '#15151c', '#2c3a34'],
    lux: ['#c8a06a', '#efe6d2', '#14131a', '#6e1f2e', '#1f3d36', '#2a2350', '#b88a2e', '#e6dcd0', '#3b2a22', '#f2f0ea', '#8a1f3c'],
    neon: ['#ff4fa3', '#3ff0ff', '#b6ff3d', '#b05cff', '#14131a', '#ffb52e', '#f4efe6', '#14131a'],
    work: ['#8a5a2e', '#566b5a', '#6b6f7a', '#3f5878', '#a2513d', '#4a4638', '#c8a030'],
    beach: ['#f4efe6', '#8ed6b8', '#73b7e6', '#f0a0b4', '#f6d960', '#e8f0f4', '#4fd4e0', '#5b8fd0', '#f08a6a'],
    world: ['#d1423f', '#e8b830', '#2f9c95', '#7a4fb8', '#e2803a', '#3f74c9', '#d43d8f', '#4f9a52', '#f4efe6', '#a2513d'],
    earth: ['#a2513d', '#7a6a58', '#566b5a', '#b8a078', '#6b4a34', '#8a8f7a', '#c9a070', '#4a5570'],
    denim: ['#3b5a8a', '#2f456e', '#5273a8', '#24304e', '#6a86b0', '#1f2638'],
    pants: ['#2b2a33', '#3d3f4a', '#5a4636', '#6b6f7a', '#22283c', '#7a6a58', '#3f4a45', '#c8b890', '#15151c'],
    shoes: ['#f4efe6', '#2b2a33', '#d1423f', '#3f74c9', '#5a4636', '#8a8a90', '#1c1a22', '#e8b830', '#4f9a52'],
    leather: ['#3a2c24', '#5a3a26', '#15131a', '#6b4a34', '#2b2a33'],
    bag: ['#5a4636', '#2b2a33', '#3f5878', '#8a5a4a', '#566b5a', '#c8a06a', '#d1423f', '#14131a']
  };
  const HW = {
    m: [5, 4, 3, 0.5, 0.3, 0.2, 1.2, 1.5, 0.4, 0, 0.5, 2, 1.5, 2, 0.2, 0.6, 0.3, 0.6],
    f: [0.5, 1, 0.3, 5, 4, 3, 1.2, 2.5, 0.2, 3.5, 2, 0.2, 0.05, 1.5, 2, 0.5, 3, 0.8],
    n: [2.5, 2.5, 1.5, 2.5, 2, 1.5, 1.2, 2, 0.6, 1.8, 1.2, 1, 0.5, 2, 1.5, 0.8, 1.5, 0.8]
  };
  function wpick(r, pairs) { const i = r.w(pairs.map((p) => p[1])); return pairs[i][0]; }
  art.randomLook = function (rng, o) {
    const r = rng || HC.rng; o = o || {};
    const w = HC.clamp(Math.round(o.wealth || 2), 1, 5), g = o.gender || r.pick(['f', 'm', 'm', 'f', 'n']), age = o.age || wpick(r, [['young', 3], ['adult', 5], ['old', 1.5]]), dist = o.district || '';
    const fem = g === 'f', masc = g === 'm';
    const L = { skin: r.w([2.2, 2.4, 2, 1.6, 1.3, 1]), hair: 0, hc: 0, body: r.chance(masc ? 0.32 : 0.14) ? 1 : 0 };
    const hw = HW[g] ? HW[g].slice() : HW.n.slice();
    if (age === 'old' && !fem) hw[12] *= 4;
    if (age === 'old') { hw[8] = 0; hw[15] *= 0.2; }
    L.hair = r.w(hw);
    if (age === 'old' && r.chance(0.78)) L.hc = r.chance(0.6) ? 6 : 11;
    else if (age !== 'old' && r.chance(dist === 'ent' ? 0.22 : age === 'young' ? 0.09 : 0.03)) L.hc = r.pick([7, 8, 9, 10, 5]);
    else L.hc = r.w([5, 5, 4, 2.5, 2.2, 0.5, 0.25, 0.9]);
    if (L.skin >= 3 && L.hc >= 3 && L.hc <= 5 && r.chance(0.75)) L.hc = r.i(2);
    if (!fem && age !== 'young' ? r.chance(0.4) : !fem && r.chance(0.18)) L.beard = r.chance(0.55) ? 1 : 2;

    let pal = w <= 1 ? CL.thrift : w === 2 ? CL.casual : w === 3 ? CL.smart : w === 4 ? CL.smart : CL.lux;
    if (dist === 'ent' && r.chance(0.45)) pal = CL.neon;
    else if (dist === 'industrial' && r.chance(0.5)) pal = CL.work;
    else if (dist === 'waterfront' && r.chance(0.45)) pal = CL.beach;
    else if (dist === 'intl' && r.chance(0.45)) pal = CL.world;
    else if (dist === 'oldtown' && r.chance(0.4)) pal = CL.earth;
    const c = () => r.pick(pal);

    /* top */
    let ts;
    if (w <= 1) ts = wpick(r, [['tee', 5], ['tank', 1], ['sweater', 2], ['shirt', 2]]);
    else if (w === 2) ts = wpick(r, [['tee', 4], ['polo', 1.5], ['shirt', 2.5], ['sweater', 2], ['blouse', fem ? 1.5 : 0], ['dress', fem ? 1 : 0], ['tank', 0.6]]);
    else if (w === 3) ts = wpick(r, [['shirt', 3.5], ['sweater', 2.5], ['polo', 1.5], ['blouse', fem ? 3 : 0], ['tee', 1], ['dress', fem ? 2 : 0]]);
    else ts = wpick(r, [['shirt', 6], ['blouse', fem ? 3.5 : 0], ['sweater', 1.2], ['dress', fem ? 2.5 : 0], ['polo', w === 5 ? 0.8 : 0.3]]);
    L.top = { s: ts, c: (ts === 'shirt' || ts === 'blouse') && w >= 3 ? r.pick(CL.shirt) : c() };
    if ((ts === 'tee' && r.chance(0.3)) || (ts === 'sweater' && r.chance(0.3)) || (ts === 'polo' && r.chance(0.4))) L.top.c2 = r.pick(pal === CL.thrift ? CL.casual : CL.smart);

    /* outer */
    const oc = [0, 0.55, 0.45, 0.5, 0.8, 0.85][w] * (ts === 'dress' ? 0.45 : 1) * (dist === 'waterfront' ? 0.6 : 1);
    if (r.chance(oc)) {
      let os;
      if (w <= 1) os = wpick(r, [['hoodie', 5], ['jacket', 2.5], ['puffer', 1.5], ['vest', 1]]);
      else if (w === 2) os = wpick(r, [['jacket', 3], ['bomber', 2.5], ['hoodie', 3], ['puffer', 1.5]]);
      else if (w === 3) os = wpick(r, [['jacket', 3], ['blazer', 3], ['coat', 2], ['bomber', 1.5]]);
      else if (w === 4) os = wpick(r, [['suit', fem ? 2 : 4.5], ['blazer', 3.5], ['coat', 2.5]]);
      else os = wpick(r, [['coat', 3.5], ['suit', fem ? 1.5 : 3], ['blazer', 2.5], ['puffer', 1], ['bomber', 0.6]]);
      const formal = os === 'suit' || os === 'blazer';
      L.outer = { s: os, c: formal && w >= 3 && w < 5 ? r.pick(CL.biz) : w >= 5 ? r.pick(CL.lux) : os === 'coat' ? r.pick(w >= 3 ? CL.lux.concat(CL.biz) : CL.thrift) : c() };
      if (os === 'suit') L.outer.c2 = r.pick(['#b02a3a', '#2f5fb8', '#b8922e', '#3d5a50', '#6e1f6a', '#22283c', '#d1423f']);
      if (os === 'bomber' && r.chance(0.5)) L.outer.c2 = r.pick(CL.casual);
      if (formal && ts !== 'shirt' && ts !== 'blouse' && ts !== 'dress') L.top = { s: 'shirt', c: r.pick(CL.shirt) };
    } else L.outer = null;

    /* bottom */
    let bs;
    if (w <= 1) bs = wpick(r, [['jeans', 4], ['sweats', 3], ['cargo', 2], ['shorts', 1]]);
    else if (w === 2) bs = wpick(r, [['jeans', 5.5], ['cargo', 1], ['shorts', 1], ['slacks', 1.5], ['skirt', fem ? 1.5 : 0], ['sweats', 0.8]]);
    else if (w === 3) bs = wpick(r, [['slacks', 4], ['jeans', 4], ['skirt', fem ? 2.5 : 0], ['shorts', 0.4]]);
    else bs = wpick(r, [['slacks', 8], ['skirt', fem ? 3.5 : 0], ['jeans', w === 5 ? 1.2 : 0.6]]);
    if (dist === 'waterfront' && r.chance(0.3)) bs = 'shorts';
    if (dist === 'industrial' && r.chance(0.35)) bs = r.chance(0.5) ? 'cargo' : 'jeans';
    const suitC = L.outer && L.outer.s === 'suit' ? L.outer.c : null;
    L.bot = { s: bs, c: suitC && bs !== 'jeans' ? suitC : bs === 'jeans' ? r.pick(CL.denim) : bs === 'skirt' ? (w >= 4 ? r.pick(CL.biz.concat(CL.lux)) : c()) : bs === 'slacks' && w >= 4 ? r.pick(CL.biz) : r.pick(CL.pants) };

    /* shoes */
    let ss;
    if (w <= 2) ss = wpick(r, [['sneaker', 6], ['boot', 3], ['sandal', dist === 'waterfront' ? 2 : 0.4]]);
    else if (w === 3) ss = wpick(r, [['dress', 4], ['sneaker', 4], ['boot', 2]]);
    else ss = wpick(r, [['dress', 8], ['boot', 1.2], ['sneaker', w === 5 ? 1.2 : 0.5]]);
    if (dist === 'industrial' && r.chance(0.45)) ss = 'boot';
    L.shoe = { s: ss, c: ss === 'sneaker' ? r.pick(CL.shoes) : r.pick(CL.leather) };

    /* accessories */
    const hc = [0, 0.3, 0.2, 0.1, 0.05, 0.1][w] + (age === 'young' ? 0.06 : 0);
    if (r.chance(hc)) L.hat = { s: w >= 4 ? 'fedora' : wpick(r, [['cap', 4], ['beanie', 3], ['bucket', 1.2], ['fedora', w === 3 ? 1 : 0.2]]), c: w >= 4 ? r.pick(CL.lux) : c() };
    else L.hat = null;
    const ec = [0, 0.06, 0.08, 0.2, 0.26, 0.38][w];
    if (r.chance(ec)) { const shd = r.chance(w === 5 ? 0.65 : dist === 'waterfront' || dist === 'ent' ? 0.55 : 0.3); L.eyes = { s: shd ? 'shades' : 'specs', c: shd ? r.pick(['#15131c', '#15131c', '#3a2c24', '#b8922e']) : r.pick(['#15131c', '#15131c', '#3a2c24', '#4a4a58']) }; }
    else L.eyes = null;
    const bc = [0, 0.3, 0.25, 0.3, 0.32, 0.2][w];
    if (r.chance(bc)) L.bag = { s: w <= 2 ? wpick(r, [['backpack', 5], ['tote', 1.5], ['messenger', 1.5]]) : wpick(r, [['tote', fem ? 4 : 1], ['messenger', 3], ['backpack', 1]]), c: w >= 4 ? r.pick(CL.leather.concat(CL.lux)) : r.pick(CL.bag) };
    else L.bag = null;
    L.neck = r.chance([0, 0.04, 0.07, 0.08, 0.14, 0.38][w]) ? { c: w >= 4 ? '#f0c040' : r.pick(['#c9d0d8', '#f0c040']) } : null;
    L.watch = r.chance([0, 0.06, 0.15, 0.32, 0.62, 0.85][w]) ? { c: w >= 5 ? '#f0c040' : w >= 3 ? '#c9d0d8' : r.pick(['#2b2a33', '#c9d0d8', '#3f74c9']) } : null;
    return L;
  };

  /* overlay worn products (objects with .wear, or product ids) onto a base look */
  const SLOT = { top: 'top', outer: 'outer', bottom: 'bot', shoes: 'shoe', hat: 'hat', eyes: 'eyes', bag: 'bag', neck: 'neck', watch: 'watch' };
  art.lookFromWorn = function (base, worn) {
    base = base || {};
    const L = {
      skin: base.skin | 0, hair: base.hair | 0, hc: base.hc | 0, body: base.body | 0, beard: base.beard | 0,
      top: base.top || { s: 'tank', c: '#e8e4da' }, outer: null, bot: base.bot || { s: 'shorts', c: '#6b6f7a' }, shoe: base.shoe || { s: 'sandal', c: '#5a4636' },
      hat: null, eyes: null, bag: null, neck: null, watch: null, uniform: base.uniform || null
    };
    for (let p of worn || []) {
      if (!p) continue;
      if (typeof p === 'string') p = (HC.catalog && HC.catalog.get && HC.catalog.get(p)) || (HC.data.products && HC.data.products[p]);
      const wr = p && (p.wear || (p.slot ? p : null)); if (!wr) continue;
      const k = SLOT[wr.slot]; if (!k) continue;
      L[k] = k === 'neck' || k === 'watch' ? { c: wr.c || '#f0c040' } : { s: wr.s, c: wr.c, c2: wr.c2 };
      if (!L[k].c2) delete L[k].c2;
    }
    return L;
  };
})();
