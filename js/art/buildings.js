/* HYPERCITY — procedural building facades.
   HC.art.building(def) -> { img, glowA, glowB, glowS:[f0,f1], W, H, facH, roofH, head, doorX, doorW, doorH, lights }
   Oblique projection: the sprite is  [headroom][roof = footprint depth][facade]  and its bottom edge sits on the
   south edge of the footprint. glowA = evening window lights, glowB = late-night subset, glowS = signage + shopfront. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, P = px.PAL, art = HC.art;
  const sh = px.shade;

  const STYLES = {
    shopfront: { wall: 'brick', ground: 'store', win: 'sash', roofProps: ['ac', 'vent', 'access', 'tank'], cornice: 4 },
    brick: { wall: 'brick', ground: 'lobby', win: 'sash', roofProps: ['ac', 'vent', 'access'], cornice: 4 },
    tenement: { wall: 'brick', ground: 'stoop', win: 'sash', fe: true, roofProps: ['tank', 'vent', 'ac', 'access', 'dish', 'laundry'], cornice: 4 },
    brownstone: { wall: 'stone', ground: 'stoop', win: 'tall', roofProps: ['vent', 'access', 'garden'], cornice: 4, boxes: true },
    deco: { wall: 'panel', ground: 'store', win: 'tall', roofProps: ['ac', 'vent', 'flag'], cornice: 5, piers: true },
    glass: { wall: 'glass', ground: 'lobby', roofProps: ['mech', 'helipad', 'antenna'], cornice: 2 },
    corp: { wall: 'panel', ground: 'lobby', win: 'strip', roofProps: ['mech', 'ac', 'ac', 'antenna'], cornice: 3 },
    bankc: { wall: 'stone', ground: 'columns', win: 'arched', roofProps: ['flag', 'skylight'], cornice: 6, frieze: true },
    civic: { wall: 'stone', ground: 'columns', win: 'tall', roofProps: ['flag', 'vent'], cornice: 5, frieze: true },
    hospital: { wall: 'panel', ground: 'lobby', win: 'strip', roofProps: ['helipad', 'mech', 'ac'], cornice: 3 },
    hotel: { wall: 'stone', ground: 'canopy', win: 'sash', balcony: true, roofProps: ['mech', 'pool', 'ac'], cornice: 4, roofSign: true },
    luxshop: { wall: 'marble', ground: 'boutique', win: 'modern', roofProps: ['ac', 'garden'], cornice: 3 },
    showroom: { wall: 'panel', ground: 'showroom', win: 'modern', roofProps: ['ac', 'ac', 'vent'], cornice: 3 },
    fastfood: { wall: 'panel', ground: 'store', win: 'modern', roofProps: ['ac', 'vent', 'vent'], cornice: 5, mansard: true },
    diner: { wall: 'chrome', ground: 'store', win: 'modern', roofProps: ['vent', 'ac'], cornice: 4 },
    bigbox: { wall: 'panel', ground: 'bigbox', win: 'none', roofProps: ['ac', 'ac', 'ac', 'vent', 'skylight'], cornice: 5 },
    neon: { wall: 'dark', ground: 'store', win: 'modern', roofProps: ['ac', 'vent', 'dish'], cornice: 3, neonTrim: true },
    marquee: { wall: 'dark', ground: 'marquee', win: 'none', roofProps: ['ac', 'vent', 'vent'], cornice: 4, neonTrim: true },
    casino: { wall: 'dark', ground: 'casino', win: 'arched', roofProps: ['mech', 'ac', 'ac'], cornice: 5, bulbs: true, roofSign: true },
    intl: { wall: 'stucco', ground: 'store', win: 'shutter', roofProps: ['tank', 'vent', 'laundry', 'garden'], cornice: 2, eave: true, boxes: true },
    modern: { wall: 'stuccoW', ground: 'lobby', win: 'wide', balcony: true, roofProps: ['garden', 'solar', 'ac'], cornice: 2 },
    beach: { wall: 'siding', ground: 'store', win: 'sash', roof: 'pitched', cornice: 0 },
    house: { wall: 'siding', ground: 'house', win: 'sash', roof: 'pitched', cornice: 0, chimney: true },
    mansion_classic: { wall: 'stuccoW', ground: 'mansion', win: 'arched', roof: 'pitched', cornice: 3, columns: true, chimney: true },
    mansion_stone: { wall: 'stone', ground: 'mansion', win: 'tall', roof: 'pitched', cornice: 3, chimney: true, vines: true },
    mansion_med: { wall: 'stucco', ground: 'mansion', win: 'arched', roof: 'pitched', cornice: 0, tile: '#b5553a' },
    mansion_modern: { wall: 'stuccoW', ground: 'mansion', win: 'wide', roofProps: ['solar', 'garden', 'pool'], cornice: 2, cantilever: true },
    factory: { wall: 'brick', ground: 'dock', win: 'grid', roof: 'sawtooth', cornice: 3, stacks: true },
    warehouse: { wall: 'metal', ground: 'dock', win: 'none', roof: 'metal', cornice: 2 },
    arena: { wall: 'metal', ground: 'marquee', win: 'none', roofProps: ['mech', 'mech', 'ac', 'ac', 'antenna'], cornice: 5, neonTrim: true, roofSign: true },
    garage: { wall: 'block', ground: 'bays', win: 'grid', roofProps: ['vent', 'ac', 'tires'], cornice: 3 },
    shack: { wall: 'siding', ground: 'store', win: 'sash', roof: 'metal', cornice: 0 },
    motel: { wall: 'stucco', ground: 'motel', win: 'none', roofProps: ['ac', 'ac', 'vent'], cornice: 3 },
    gas: { wall: 'panel', ground: 'store', win: 'none', roofProps: ['ac', 'vent'], cornice: 5 }
  };
  art.buildingStyles = STYLES;

  /* ---------- wall materials ---------- */
  function wall(g, x, y, w, h, kind, c, seed) {
    const d = sh(c, -0.22), dd = sh(c, -0.42), l = sh(c, 0.14);
    px.rect(g, x, y, w, h, c);
    if (kind === 'brick') {
      for (let j = 0; j < h; j += 3) {
        px.rect(g, x, y + j + 2, w, 1, d);
        const off = ((j / 3) & 1) * 3;
        for (let i = off; i < w; i += 6) px.pix(g, x + i, y + j, d), px.pix(g, x + i, y + j + 1, d);
      }
      px.speckle(g, x, y, w, h, l, 0.06, seed); px.speckle(g, x, y, w, h, dd, 0.03, seed + 7);
    } else if (kind === 'stone') {
      for (let j = 0; j < h; j += 5) {
        px.rect(g, x, y + j + 4, w, 1, d);
        const off = ((j / 5) & 1) * 5;
        for (let i = off; i < w; i += 10) px.rect(g, x + i, y + j, 1, 4, d);
      }
      px.speckle(g, x, y, w, h, l, 0.08, seed);
    } else if (kind === 'panel') {
      for (let i = 0; i < w; i += 16) px.rect(g, x + i, y, 1, h, d);
      px.speckle(g, x, y, w, h, l, 0.03, seed);
    } else if (kind === 'marble') {
      px.speckle(g, x, y, w, h, l, 0.1, seed);
      for (let k = 0; k < w / 9; k++) { const sx = x + ((HC.hash(seed, k, 3) % w)), sy = y + (HC.hash(seed, k, 5) % Math.max(1, h - 6)); px.line(g, sx, sy, sx + 4, sy + 5, d); }
    } else if (kind === 'stucco' || kind === 'stuccoW') {
      px.speckle(g, x, y, w, h, l, 0.12, seed); px.speckle(g, x, y, w, h, d, 0.05, seed + 3);
    } else if (kind === 'siding') {
      for (let j = 2; j < h; j += 3) px.rect(g, x, y + j, w, 1, d);
    } else if (kind === 'metal') {
      for (let i = 0; i < w; i += 3) px.rect(g, x + i, y, 1, h, d);
      for (let i = 1; i < w; i += 3) px.rect(g, x + i, y, 1, h, l);
      px.speckle(g, x, y, w, h, sh('#8a5a3a', 0), 0.015, seed);
    } else if (kind === 'block') {
      for (let j = 0; j < h; j += 4) { px.rect(g, x, y + j + 3, w, 1, d); const off = ((j / 4) & 1) * 4; for (let i = off; i < w; i += 8) px.rect(g, x + i, y + j, 1, 3, d); }
    } else if (kind === 'chrome') {
      px.bands(g, x, y, w, h, [sh(c, 0.3), c, sh(c, -0.12), c, sh(c, 0.2), sh(c, -0.2)]);
      for (let j = 3; j < h; j += 5) px.rect(g, x, y + j, w, 1, sh(c, -0.3));
    } else if (kind === 'dark') {
      px.speckle(g, x, y, w, h, l, 0.05, seed);
      for (let i = 0; i < w; i += 12) px.rect(g, x + i, y, 1, h, d);
    }
    /* soft edge shading so the block reads as a volume */
    px.rect(g, x, y, 1, h, sh(c, 0.18)); px.rect(g, x + w - 1, y, 1, h, dd);
  }

  const LIT = ['#ffd97a', '#ffe9a8', '#fff1c9', '#ffc860', '#9fd0ff', '#ffb0c0', '#c8f0d8'];
  /* one window; returns nothing. lit tint drawn on glow canvases by caller via litWin() */
  function win(g, x, y, w, h, type, frame, seed) {
    const gl = P.glassD, gh = P.glass, f = frame;
    if (type === 'arched') { px.rect(g, x, y + 1, w, h - 1, f); px.rect(g, x + 1, y, w - 2, 1, f); px.rect(g, x + 1, y + 1, w - 2, h - 2, gl); px.pix(g, x + 1, y + 1, f); px.pix(g, x + w - 2, y + 1, f); }
    else { px.rect(g, x, y, w, h, f); px.rect(g, x + 1, y + 1, w - 2, h - 2, gl); }
    /* sky reflection */
    px.rect(g, x + 1, y + 1, Math.max(1, (w - 2) >> 1), 1, gh); px.pix(g, x + 1, y + 2, gh);
    if (HC.rand01(seed, x, y) < 0.3) px.pix(g, x + w - 2, y + h - 2, sh(gl, -0.3));
    if (type === 'sash') { px.rect(g, x + 1, y + (h >> 1), w - 2, 1, f); }
    else if (type === 'tall') { px.rect(g, x + (w >> 1), y + 1, 1, h - 2, f); px.rect(g, x + 1, y + 2, w - 2, 1, f); }
    else if (type === 'grid') { for (let i = 2; i < w - 1; i += 2) px.rect(g, x + i, y + 1, 1, h - 2, f); px.rect(g, x + 1, y + (h >> 1), w - 2, 1, f); }
    else if (type === 'shutter') { px.rect(g, x + (w >> 1), y + 1, 1, h - 2, f); }
  }
  function litWin(g, x, y, w, h, seed, type) {
    const c = LIT[HC.hash(seed, x, y) % LIT.length];
    const yy = type === 'arched' ? y + 1 : y + 1;
    px.rect(g, x + 1, yy, w - 2, h - 2, c);
    const r = HC.hash(seed, y, x) % 6;
    if (r === 0) px.rect(g, x + 1, yy, w - 2, 2, sh(c, -0.25));                 // blind
    else if (r === 1) px.rect(g, x + 1, yy, 1, h - 2, sh(c, -0.3));             // curtain
    else if (r === 2) { px.rect(g, x + (w >> 1), yy + h - 5, 2, 3, sh(c, -0.6)); px.pix(g, x + (w >> 1), yy + h - 6, sh(c, -0.6)); } // someone home
    else if (r === 3) px.rect(g, x + w - 2, yy, 1, h - 2, sh(c, -0.3));
    if (type === 'sash') px.rect(g, x + 1, y + (h >> 1), w - 2, 1, sh(c, -0.45));
    if (type === 'tall' || type === 'shutter') px.rect(g, x + (w >> 1), y + 1, 1, h - 2, sh(c, -0.45));
  }

  /* ---------- roof ---------- */
  function roofProps(c, list, x0, y0, w, h) {
    const g = c.g, rnd = c.rnd, placed = [];
    const n = HC.clamp(Math.floor((w * h) / 380) + 2, 3, 14);
    const uniq = { tank: 1, helipad: 1, pool: 1, antenna: 1, flag: 1, access: 1, garden: 2, laundry: 1, mech: 2, chairs: 1, coop: 1 }, used = {};
    const pool = list.slice(); rnd.shuffle(pool);
    const filler = ['vent', 'ac', 'duct', 'hatch', 'stain', 'pipes', 'vent', 'chairs', 'coop', 'stain'];
    while (pool.length < n) pool.push(filler[rnd.i(filler.length)]);
    for (let k = 0; k < n; k++) {
      const kind = pool[k];
      if (uniq[kind] && (used[kind] || 0) >= uniq[kind]) continue; used[kind] = (used[kind] || 0) + 1;
      const sz = { ac: [9, 7], vent: [4, 5], access: [10, 9], tank: [11, 9], dish: [6, 5], laundry: [20, 4], mech: [18, 12], helipad: [22, 16], antenna: [3, 3], garden: [18, 10], pool: [22, 12], solar: [16, 10], skylight: [12, 8], flag: [3, 3], tires: [8, 6], duct: [22, 5], hatch: [6, 5], stain: [9, 6], pipes: [14, 4], chairs: [14, 8], coop: [9, 8] }[kind] || [6, 6];
      if (sz[0] + 6 > w || sz[1] + 6 > h) continue;
      let ok = false, bx, by;
      for (let t = 0; t < 12 && !ok; t++) {
        bx = x0 + 3 + rnd.i(w - sz[0] - 6); by = y0 + 3 + rnd.i(h - sz[1] - 6); ok = true;
        for (const p of placed) if (bx < p[0] + p[2] + 2 && bx + sz[0] + 2 > p[0] && by < p[1] + p[3] + 2 && by + sz[1] + 2 > p[1]) { ok = false; break; }
      }
      if (!ok) continue; placed.push([bx, by, sz[0], sz[1]]);
      roofProp(c, kind, bx, by);
    }
  }
  function roofProp(c, kind, x, y) {
    const g = c.g, m = P.steel, md = P.steelD, ml = P.chrome;
    const shadow = (w, h) => px.rect(g, x + 2, y + h, w, 2, 'rgba(10,8,20,0.35)');
    if (kind === 'ac') {
      shadow(9, 6); px.rect(g, x, y, 9, 4, ml); px.rect(g, x, y + 4, 9, 3, m); px.frame(g, x, y, 9, 7, md);
      px.circle(g, x + 4, y + 2, 1.6, md); px.pix(g, x + 4, y + 2, ml); for (let i = 1; i < 8; i += 2) px.pix(g, x + i, y + 5, md);
    } else if (kind === 'vent') {
      shadow(4, 4); px.rect(g, x, y + 1, 4, 4, m); px.rect(g, x, y, 4, 2, ml); px.frame(g, x, y, 4, 5, md); px.rect(g, x + 1, y - 2, 2, 2, md);
    } else if (kind === 'access') {
      shadow(10, 8); px.rect(g, x, y, 10, 4, sh(c.def.c, -0.1)); px.rect(g, x, y + 4, 10, 5, sh(c.def.c, -0.3)); px.frame(g, x, y, 10, 9, sh(c.def.c, -0.55));
      px.rect(g, x + 3, y + 5, 4, 4, P.steelD); px.pix(g, x + 6, y + 7, P.yellow);
    } else if (kind === 'tank') {
      /* wooden water tower on legs — pokes into the headroom */
      shadow(11, 8);
      for (const lx of [1, 5, 9]) px.rect(g, x + lx, y + 2, 1, 7, md);
      px.line(g, x + 1, y + 8, x + 9, y + 3, md); px.line(g, x + 1, y + 3, x + 9, y + 8, md);
      const wd = P.wood, wdd = P.brownD;
      px.rect(g, x, y - 10, 11, 12, wd); for (let i = 0; i < 11; i += 2) px.rect(g, x + i, y - 10, 1, 12, sh(wd, -0.25));
      px.rect(g, x, y - 7, 11, 1, wdd); px.rect(g, x, y - 2, 11, 1, wdd); px.frame(g, x, y - 10, 11, 12, wdd);
      px.rect(g, x + 1, y - 12, 9, 2, sh(wd, -0.35)); px.rect(g, x + 3, y - 14, 5, 2, sh(wd, -0.45)); px.pix(g, x + 5, y - 15, wdd);
      px.rect(g, x + 1, y - 9, 1, 10, sh(wd, 0.25));
    } else if (kind === 'dish') {
      px.rect(g, x + 2, y + 2, 1, 3, md); px.ellipse(g, x + 3, y + 1.5, 3, 2, ml); px.ellipse(g, x + 3, y + 1.5, 2, 1, m); px.pix(g, x + 4, y, md);
    } else if (kind === 'laundry') {
      px.rect(g, x, y, 1, 4, md); px.rect(g, x + 19, y, 1, 4, md); px.rect(g, x, y, 20, 1, '#d8d0c0');
      const cols = [P.red, P.white, P.blue, P.yellow, P.pink, P.teal];
      for (let i = 2; i < 18; i += 3) px.rect(g, x + i, y + 1, 2, 3, cols[c.rnd.i(cols.length)]);
    } else if (kind === 'mech') {
      shadow(18, 11); px.rect(g, x, y, 18, 6, sh(m, 0.1)); px.rect(g, x, y + 6, 18, 6, md); px.frame(g, x, y, 18, 12, sh(md, -0.4));
      for (let i = 2; i < 17; i += 3) px.rect(g, x + i, y + 7, 1, 4, sh(md, -0.3));
      px.circle(g, x + 5, y + 3, 2, md); px.circle(g, x + 12, y + 3, 2, md); px.pix(g, x + 5, y + 3, ml); px.pix(g, x + 12, y + 3, ml);
    } else if (kind === 'helipad') {
      px.ellipse(g, x + 11, y + 8, 11, 7.5, '#4a4a55'); px.ellipse(g, x + 11, y + 8, 10, 6.5, '#5a5a66');
      for (let a = 0; a < 16; a++) { const t = (a / 16) * 6.283; px.pix(g, x + 11 + Math.round(Math.cos(t) * 9), y + 8 + Math.round(Math.sin(t) * 5.6), P.yellow); }
      px.rect(g, x + 8, y + 5, 1, 7, P.white); px.rect(g, x + 13, y + 5, 1, 7, P.white); px.rect(g, x + 8, y + 8, 6, 1, P.white);
      c.blink = c.blink || []; c.blink.push([x + 1, y + 8], [x + 21, y + 8]);
    } else if (kind === 'antenna') {
      px.rect(g, x + 1, y - 22, 1, 25, md); px.rect(g, x, y - 12, 3, 1, md); px.rect(g, x, y - 6, 3, 1, md); px.rect(g, x, y, 3, 3, m);
      c.blink = c.blink || []; c.blink.push([x + 1, y - 23]);
    } else if (kind === 'garden') {
      px.rect(g, x, y, 18, 10, P.brownD); px.rect(g, x + 1, y + 1, 16, 8, P.grassD);
      px.speckle(g, x + 1, y + 1, 16, 8, P.leaf, 0.35, c.seed); px.speckle(g, x + 1, y + 1, 16, 8, P.pink, 0.05, c.seed + 1); px.speckle(g, x + 1, y + 1, 16, 8, P.yellow, 0.04, c.seed + 2);
    } else if (kind === 'pool') {
      px.rect(g, x, y, 22, 12, '#d8d3c8'); px.rect(g, x + 2, y + 2, 18, 8, P.waterL); px.rect(g, x + 2, y + 2, 18, 1, P.water);
      px.speckle(g, x + 2, y + 3, 18, 7, '#bfe9f5', 0.12, c.seed); px.rect(g, x + 1, y + 1, 20, 1, '#f4efe6');
      c.poolGlow = [x + 2, y + 2, 18, 8];
    } else if (kind === 'solar') {
      for (let i = 0; i < 2; i++) { px.rect(g, x + i * 8, y, 7, 10, '#1f2c52'); px.frame(g, x + i * 8, y, 7, 10, '#9aa3b0'); px.rect(g, x + i * 8 + 3, y + 1, 1, 8, '#3a4a7a'); px.rect(g, x + i * 8 + 1, y + 4, 5, 1, '#3a4a7a'); px.pix(g, x + i * 8 + 1, y + 1, '#7f9be0'); }
    } else if (kind === 'skylight') {
      px.rect(g, x, y, 12, 8, md); px.rect(g, x + 1, y + 1, 10, 6, P.glass); px.rect(g, x + 1, y + 1, 5, 1, P.glassL); px.rect(g, x + 6, y + 1, 1, 6, md);
    } else if (kind === 'flag') {
      px.rect(g, x + 1, y - 20, 1, 22, ml); px.rect(g, x + 2, y - 20, 8, 5, c.def.c2 || P.blue); px.rect(g, x + 2, y - 18, 8, 1, P.white); px.rect(g, x, y, 3, 2, md);
    } else if (kind === 'duct') {
      shadow(22, 4); px.rect(g, x, y, 22, 3, ml); px.rect(g, x, y + 3, 22, 2, m); for (let i = 5; i < 22; i += 6) px.rect(g, x + i, y, 1, 5, md); px.rect(g, x + 18, y - 3, 4, 4, m); px.rect(g, x + 18, y - 3, 4, 1, ml);
    } else if (kind === 'hatch') {
      px.rect(g, x, y, 6, 5, md); px.rect(g, x + 1, y + 1, 4, 3, m); px.pix(g, x + 4, y + 2, P.yellow);
    } else if (kind === 'stain') {
      g.globalAlpha = 0.22; px.ellipse(g, x + 4, y + 3, 4.5, 2.6, '#0d0b16'); px.ellipse(g, x + 6, y + 4, 2.5, 1.6, '#0d0b16'); g.globalAlpha = 1;
    } else if (kind === 'pipes') {
      px.rect(g, x, y, 14, 1, '#b5553a'); px.rect(g, x, y + 2, 14, 1, ml); px.rect(g, x, y + 1, 14, 1, 'rgba(10,8,20,0.3)'); px.rect(g, x + 4, y, 1, 4, md); px.rect(g, x + 10, y, 1, 4, md);
    } else if (kind === 'chairs') {
      const cc = [P.red, P.teal, P.yellow, P.blue][c.rnd.i(4)];
      px.rect(g, x, y + 2, 4, 5, cc); px.rect(g, x, y + 1, 4, 2, sh(cc, 0.25)); px.rect(g, x + 10, y + 2, 4, 5, cc); px.rect(g, x + 10, y + 1, 4, 2, sh(cc, 0.25));
      px.ellipse(g, x + 7, y + 4, 2.4, 1.8, P.white); px.pix(g, x + 7, y + 3, P.greenD); px.rect(g, x + 1, y + 7, 13, 1, 'rgba(10,8,20,0.3)');
    } else if (kind === 'coop') {
      shadow(9, 7); px.rect(g, x, y + 2, 9, 6, P.wood); px.rect(g, x, y, 9, 3, P.brownD); for (let i = 1; i < 9; i += 2) px.rect(g, x + i, y + 4, 1, 4, P.brownD); px.pix(g, x + 2, y - 1, '#c9d0d8'); px.pix(g, x + 6, y - 1, '#8d8a84');
    } else if (kind === 'tires') {
      px.ellipse(g, x + 3, y + 3, 3, 2.4, P.ink); px.ellipse(g, x + 3, y + 3, 1.2, 1, '#4a4a55'); px.ellipse(g, x + 6, y + 2, 2.4, 2, '#22202c');
    }
  }
  function drawRoof(c) {
    const g = c.g, S = c.S, def = c.def, x = 0, y = c.head, w = c.W, h = c.RH;
    const kind = S.roof || 'flat';
    if (kind === 'pitched') {
      const tc = S.tile || def.c2 || '#7a4a3a', r = px.ramp(tc);
      const ridge = y + Math.round(h * 0.42);
      px.rect(g, x, y, w, ridge - y, r[1]); px.rect(g, x, ridge, w, y + h - ridge, r[2]);
      for (let j = y + 2; j < y + h; j += 3) { px.rect(g, x, j, w, 1, j < ridge ? r[0] : r[1]); for (let i = ((j / 3) & 1) * 3; i < w; i += 6) px.pix(g, x + i, j - 1, j < ridge ? r[0] : r[1]); }
      px.rect(g, x, ridge - 1, w, 2, r[4]); px.rect(g, x, ridge + 1, w, 1, r[0]);
      px.rect(g, x, y, w, 1, r[0]); px.rect(g, x, y, 1, h, r[3]); px.rect(g, x + w - 1, y, 1, h, r[0]);
      px.rect(g, x, y + h - 2, w, 2, r[3]); px.rect(g, x, y + h, w, 2, 'rgba(10,8,20,0.4)');
      if (S.chimney) {
        const cx = x + Math.round(w * (c.rnd.chance(0.5) ? 0.2 : 0.75));
        px.rect(g, cx, ridge - 12, 6, 12, P.brickD); px.rect(g, cx, ridge - 12, 2, 12, P.brick); px.rect(g, cx - 1, ridge - 14, 8, 3, sh(P.brickD, -0.3)); px.rect(g, cx + 2, ridge, 6, 2, 'rgba(10,8,20,0.35)');
        c.smoke = [cx + 3, ridge - 15];
      }
      if (w > 120) { /* dormers */
        for (const fx of [0.3, 0.7]) { const dx = x + Math.round(w * fx) - 5; px.rect(g, dx, ridge + 3, 10, 8, sh(def.c, -0.1)); px.rect(g, dx - 1, ridge + 1, 12, 3, r[0]); px.rect(g, dx + 2, ridge + 5, 6, 5, P.glassD); px.rect(g, dx + 2, ridge + 5, 3, 1, P.glass); c.wins.push([dx + 1, ridge + 4, 8, 7, 'modern']); }
      }
      return;
    }
    if (kind === 'sawtooth') {
      for (let i = 0; i < w; i += 16) {
        px.rect(g, x + i, y, 16, h, '#4d4a52'); px.rect(g, x + i, y, 5, h, '#7fa3b8'); px.rect(g, x + i, y, 1, h, '#b8d6e2');
        for (let j = 4; j < h; j += 8) px.rect(g, x + i, y + j, 5, 1, '#55606e');
        px.rect(g, x + i + 5, y, 1, h, '#2f2c36'); px.speckle(g, x + i + 6, y, 10, h, '#3a3740', 0.2, c.seed + i);
      }
      px.frame(g, x, y, w, h, '#2f2c36'); px.rect(g, x, y + h - 2, w, 2, '#6a646c');
      if (S.stacks) for (const fx of [0.18, 0.82]) {
        const sx = x + Math.round(w * fx);
        px.rect(g, sx, y - 20, 7, 26, P.brickD); px.rect(g, sx, y - 20, 2, 26, P.brick); px.rect(g, sx - 1, y - 21, 9, 3, '#3a2a2a'); px.rect(g, sx, y - 12, 7, 2, P.white); px.rect(g, sx + 3, y + 6, 8, 3, 'rgba(10,8,20,0.35)');
        (c.smokes = c.smokes || []).push([sx + 3, y - 22]);
      }
      return;
    }
    if (kind === 'metal') {
      const mc = sh(def.c, -0.25);
      px.rect(g, x, y, w, h, mc); for (let i = 0; i < w; i += 4) px.rect(g, x + i, y, 1, h, sh(mc, -0.25)); for (let i = 2; i < w; i += 4) px.rect(g, x + i, y, 1, h, sh(mc, 0.15));
      px.rect(g, x, y + (h >> 1) - 1, w, 2, sh(mc, 0.3));
      for (let i = 12; i < w - 12; i += 28) { px.rect(g, x + i, y + 4, 10, h - 8, '#8fb0c2'); px.frame(g, x + i, y + 4, 10, h - 8, sh(mc, -0.4)); px.rect(g, x + i + 1, y + 5, 3, h - 10, '#c4dde8'); }
      px.frame(g, x, y, w, h, sh(mc, -0.5)); px.speckle(g, x, y, w, h, '#7a4a2a', 0.02, c.seed);
      return;
    }
    /* flat roof with parapet */
    const base = { glass: '#3a3d4a', corp: '#44424c', modern: '#cfc8ba', luxshop: '#4a4650', mansion_modern: '#d8d2c4' }[def.style] || (def.f <= 2 ? '#56525a' : '#4a4750');
    const surf = c.seed % 5;
    px.rect(g, x, y, w, h, base);
    if (surf === 1 && def.f <= 6) {            /* silver-coat roof with lap seams */
      const sv = '#8f929c'; px.rect(g, x, y, w, h, sv); px.speckle(g, x, y, w, h, '#a6a9b2', 0.2, c.seed); px.speckle(g, x, y, w, h, '#74767f', 0.1, c.seed + 5);
      for (let j = 9; j < h; j += 12) px.rect(g, x + 2, y + j, w - 4, 1, '#6a6c76');
    } else if (surf === 2) {                    /* torch-down membrane, white seams */
      px.speckle(g, x, y, w, h, sh(base, -0.2), 0.15, c.seed);
      for (let i = 10; i < w; i += 18) px.rect(g, x + i, y + 2, 1, h - 4, sh(base, 0.28)); for (let j = 14; j < h; j += 20) px.rect(g, x + 2, y + j, w - 4, 1, sh(base, 0.2));
    } else {
      px.speckle(g, x, y, w, h, sh(base, 0.15), 0.12, c.seed); px.speckle(g, x, y, w, h, sh(base, -0.25), 0.08, c.seed + 5);
      for (let i = 14; i < w; i += 22) px.rect(g, x + i, y + 2, 1, h - 4, sh(base, -0.18));
    }
    if (surf === 3 && w > 60 && def.f <= 5) {  /* a slab of wooden roof deck */
      const dw = Math.min(34, w - 20), dx = x + 6 + (c.seed % Math.max(1, w - dw - 12)), dy = y + h - 22;
      px.rect(g, dx, dy, dw, 16, P.wood); for (let j = 0; j < 16; j += 3) px.rect(g, dx, dy + j, dw, 1, P.brown); px.frame(g, dx, dy, dw, 16, P.brownD);
      px.rect(g, dx + 3, dy + 3, 5, 9, '#d9d2c2'); px.rect(g, dx + 3, dy + 3, 5, 2, P.sky); px.rect(g, dx + dw - 9, dy + 4, 6, 6, P.greenD); px.speckle(g, dx + dw - 9, dy + 3, 6, 5, P.leaf, 0.6, c.seed);
    }
    const par = sh(def.c, -0.05), parL = sh(def.c, 0.25), parD = sh(def.c, -0.45);
    px.rect(g, x, y, w, 2, par); px.rect(g, x, y, w, 1, parL); px.rect(g, x, y, 2, h, par); px.rect(g, x + w - 2, y, 2, h, parD);
    px.rect(g, x, y + h - 3, w, 3, par); px.rect(g, x, y + h - 3, w, 1, parL);
    px.rect(g, x + 2, y + 2, w - 4, 1, 'rgba(10,8,20,0.3)'); px.rect(g, x + 2, y + 2, 1, h - 5, 'rgba(10,8,20,0.3)');
    roofProps(c, S.roofProps || ['ac', 'vent'], x + 2, y + 2, w - 4, h - 6);
  }

  /* ---------- upper floors ---------- */
  function drawUpper(c) {
    const g = c.g, S = c.S, def = c.def, W = c.W, top = c.fy, FH = c.FH, n = def.f - 1, CH = c.CH;
    const wc = def.c, trim = S.wall === 'brick' ? sh(def.c2 || P.bone, 0) : sh(wc, 0.3);
    const y0 = top + CH, hU = n * FH;
    if (S.wall === 'glass') {
      /* curtain wall */
      const r = px.ramp(wc);
      for (let i = 0; i < n; i++) {
        const fy = y0 + i * FH, t = i / Math.max(1, n - 1);
        for (let xx = 2; xx < W - 2; xx += 7) {
          const v = HC.rand01(c.seed, xx, i);
          const col = px.mix(r[3], r[1], Math.min(1, t * 0.8 + v * 0.3));
          px.rect(g, xx, fy, 6, FH - 1, col);
          if (v > 0.6) px.rect(g, xx, fy, 6, 2, px.mix(col, '#e6f6ff', 0.35));
          c.wins.push([xx - 1, fy - 1, 8, FH + 1, 'panel']);
        }
        px.rect(g, 0, fy + FH - 1, W, 1, r[0]);
      }
      for (let xx = 1; xx < W; xx += 7) px.rect(g, xx, y0, 1, hU, r[0]);
      /* long diagonal sky reflection */
      g.globalAlpha = 0.16; g.fillStyle = '#e8f8ff';
      for (let k = 0; k < hU; k++) { const xr = Math.round(W * 0.2 + k * 0.45); g.fillRect(xr, y0 + k, Math.round(W * 0.18), 1); }
      g.globalAlpha = 1;
      px.rect(g, 0, y0, 2, hU, r[1]); px.rect(g, W - 2, y0, 2, hU, r[0]);
    } else {
      wall(g, 0, y0, W, hU, S.wall, wc, c.seed);
      const type = S.win || 'sash';
      if (type !== 'none') {
        const strip = type === 'strip', wide = type === 'wide';
        const ww = strip ? W - 12 : wide ? 12 : type === 'grid' ? 10 : type === 'modern' ? 8 : 7;
        const wh = Math.max(4, FH - (strip ? 5 : 4));
        const gap = wide ? 6 : type === 'grid' ? 6 : 4;
        const cnt = strip ? 1 : Math.max(1, Math.floor((W - 8 + gap) / (ww + gap)));
        const x0 = Math.round((W - (cnt * ww + (cnt - 1) * gap)) / 2);
        for (let i = 0; i < n; i++) {
          const fy = y0 + i * FH + 2;
          for (let k = 0; k < cnt; k++) {
            const xx = x0 + k * (ww + gap);
            if (strip) {
              px.rect(g, xx, fy, ww, wh, sh(wc, -0.5)); px.rect(g, xx + 1, fy + 1, ww - 2, wh - 2, P.glassD);
              for (let m = xx + 1; m < xx + ww - 1; m += 8) { px.rect(g, m, fy + 1, 7, 1, P.glass); px.rect(g, m + 7, fy + 1, 1, wh - 2, sh(wc, -0.5)); c.wins.push([m - 1, fy, 9, wh, 'modern']); }
            } else {
              const fr = type === 'shutter' ? sh(wc, -0.45) : S.wall === 'brick' ? trim : sh(wc, -0.4);
              win(g, xx, fy, ww, wh, type, fr, c.seed);
              c.wins.push([xx, fy, ww, wh, type]);
              if (S.wall === 'brick' || S.wall === 'stone') { px.rect(g, xx - 1, fy + wh, ww + 2, 1, sh(trim, 0.1)); px.rect(g, xx, fy - 1, ww, 1, sh(wc, -0.35)); }
              if (type === 'shutter') { const sc = def.c2 || P.teal; px.rect(g, xx - 2, fy, 2, wh, sc); px.rect(g, xx + ww, fy, 2, wh, sc); px.rect(g, xx - 2, fy + 2, 2, 1, sh(sc, -0.3)); px.rect(g, xx + ww, fy + 2, 2, 1, sh(sc, -0.3)); }
              if (S.boxes && HC.rand01(c.seed, k, i) < 0.4) { px.rect(g, xx, fy + wh, ww, 2, P.brownD); for (let q = 0; q < ww; q += 2) px.pix(g, xx + q, fy + wh - 1, [P.pink, P.red, P.yellow, P.leaf][HC.hash(c.seed, q, k) % 4]); px.pix(g, xx + 1, fy + wh - 1, P.leaf); }
              if (S.wall === 'brick' && def.f > 2 && HC.rand01(c.seed, k * 7, i * 3) < 0.13) { px.rect(g, xx, fy + wh - 3, ww, 4, P.silver); px.rect(g, xx, fy + wh, ww, 1, P.steelD); px.rect(g, xx + 1, fy + wh - 2, ww - 2, 1, P.steel); }
            }
          }
          if (S.balcony && (i % 2 === 0 || S.wall === 'stuccoW')) {
            const by = fy + wh + 1;
            if (def.style === 'modern') { px.rect(g, 4, by, W - 8, 1, '#f4efe6'); g.globalAlpha = 0.45; px.rect(g, 4, by - 3, W - 8, 3, '#bfe4ee'); g.globalAlpha = 1; px.rect(g, 4, by - 3, W - 8, 1, '#e8f4f8'); }
            else { px.rect(g, 3, by, W - 6, 1, sh(wc, -0.5)); for (let q = 3; q < W - 3; q += 2) px.pix(g, q, by - 1, sh(wc, -0.5)); px.rect(g, 3, by - 2, W - 6, 1, sh(wc, -0.55)); }
          }
          if (S.piers) { px.rect(g, 3, fy - 2, 2, FH, sh(wc, 0.2)); px.rect(g, W - 5, fy - 2, 2, FH, sh(wc, -0.25)); }
        }
        if (S.fe && n >= 2) fireEscape(c, x0 + (cnt > 2 ? (c.rnd.i(cnt - 1)) * (ww + gap) : 0) - 2, y0, ww + gap + ww + 4, n, FH);
        if (S.vines) { for (let k = 0; k < 3; k++) { const vx = 2 + c.rnd.i(W - 10), vh = 8 + c.rnd.i(hU - 8); px.speckle(g, vx, y0 + hU - vh, 7, vh, P.greenD, 0.5, c.seed + k); px.speckle(g, vx, y0 + hU - vh, 7, vh, P.leaf, 0.2, c.seed + k + 9); } }
      }
      if (S.wall === 'brick' && def.f >= 3 && c.rnd.chance(0.5)) ghostSign(c, y0, hU);
    }
    /* cornice */
    if (CH > 0) {
      const cc = S.wall === 'brick' ? sh(def.c2 || P.bone, -0.05) : sh(wc, 0.22);
      px.rect(g, 0, top, W, CH, cc); px.rect(g, 0, top, W, 1, sh(cc, 0.3)); px.rect(g, 0, top + CH - 1, W, 1, sh(cc, -0.45));
      if (CH >= 4) for (let i = 2; i < W - 2; i += 4) px.pix(g, i, top + CH - 2, sh(cc, -0.35));
      px.rect(g, 0, top + CH, W, 1, 'rgba(10,8,20,0.3)');
    }
    if (S.eave) {
      /* tiled eave with upturned corners — Tradewinds */
      const tc = def.c2 || P.teal, r = px.ramp(tc);
      px.rect(g, -0, top - 1, W, 5, r[2]); px.rect(g, 0, top - 1, W, 1, r[4]); px.rect(g, 0, top + 3, W, 1, r[0]);
      for (let i = 0; i < W; i += 3) px.rect(g, i, top, 1, 3, r[1]);
      px.rect(g, 0, top - 3, 3, 2, r[2]); px.rect(g, W - 3, top - 3, 3, 2, r[2]); px.pix(g, 0, top - 4, r[3]); px.pix(g, W - 1, top - 4, r[3]);
      px.rect(g, 0, top + 4, W, 2, 'rgba(10,8,20,0.3)');
    }
    if (S.mansard) {
      const mc = def.c2 && px.lum(def.c2) < 0.75 ? sh(def.c, -0.35) : '#5a2a2a';
      px.rect(g, 0, top, W, 5, sh(def.c, -0.3)); for (let i = 0; i < W; i += 2) px.pix(g, i, top + 4, sh(def.c, -0.5)); px.rect(g, 0, top, W, 1, sh(def.c, 0.1));
    }
  }
  function fireEscape(c, x, y0, w, n, FH) {
    const g = c.g, ir = '#1d1a26', ir2 = '#3a3648';
    x = HC.clamp(x, 2, c.W - w - 2);
    for (let i = 0; i < n; i++) {
      const fy = y0 + i * FH + FH - 2;
      px.rect(g, x, fy, w, 1, ir); px.rect(g, x, fy + 1, w, 1, 'rgba(10,8,20,0.35)');
      px.rect(g, x, fy - 4, w, 1, ir2); for (let q = 0; q < w; q += 3) px.rect(g, x + q, fy - 4, 1, 4, ir2);
      if (i < n - 1) { const dir = i & 1; for (let k = 0; k < FH - 1; k++) { const lx = dir ? x + w - 3 - k : x + 2 + k; px.pix(g, lx, fy + 1 + k, ir); px.pix(g, lx + 1, fy + 1 + k, ir2); } }
    }
    /* drop ladder */
    const ly = y0 + n * FH - 2; px.rect(g, x + 2, ly, 1, 7, ir); px.rect(g, x + 5, ly, 1, 7, ir); for (let k = 1; k < 7; k += 2) px.rect(g, x + 2, ly + k, 4, 1, ir2);
  }
  function ghostSign(c, y0, hU) {
    /* faded painted advert on old brick */
    const g = c.g, words = ['SALT', 'TEA', 'SOAP', 'CANNERY', 'TONIC', 'INK', 'ALE', 'COAL', 'RICE'];
    const t = words[c.rnd.i(words.length)], w = px.textW(t);
    if (w + 8 > c.W || hU < 14) return;
    g.globalAlpha = 0.22; px.rect(g, c.W - w - 8, y0 + 2, w + 6, 9, '#f4efe6'); g.globalAlpha = 0.35; px.text(g, t, c.W - w - 5, y0 + 4, '#2a2030'); g.globalAlpha = 1;
  }

  /* ---------- ground floor ---------- */
  const DISPLAY = {
    grocery: 'produce', intlgrocery: 'produce', convenience: 'boxes', bakery: 'bread', liquor: 'bottles', pharmacy: 'boxes', thrift: 'clothes', clothing_street: 'clothes', clothing_mid: 'clothes',
    clothing_designer: 'mannequin', clothing_import: 'clothes', shoes: 'shoes', jewelry: 'gems', watches: 'gems', electronics: 'screens', electronics_vintage: 'screens', furniture_budget: 'sofa', furniture_mid: 'sofa',
    furniture_lux: 'sofa', homegoods: 'sofa', pawn: 'pawn', bookstore: 'books', discount: 'boxes', weapons: 'boxes', sporting: 'clothes', hardware: 'boxes', collectibles: 'cards', gallery: 'art', music: 'cards', florist: 'flowers'
  };
  function displayWin(c, x, y, w, h, kind) {
    const g = c.g, gs = c.gS, rnd = c.rnd, fr = sh(c.def.c, -0.5);
    px.rect(g, x, y, w, h, fr); px.rect(g, x + 1, y + 1, w - 2, h - 2, '#2c3f58');
    px.rect(g, x + 1, y + 1, w - 2, 2, '#3f5a78');
    /* glow version: warm lit interior */
    const lit = kind === 'screens' ? '#bfe6ff' : kind === 'gems' ? '#fff6dc' : '#ffdf9a';
    for (const G of gs) { px.rect(G, x + 1, y + 1, w - 2, h - 2, lit); px.rect(G, x + 1, y + 1, w - 2, 2, sh(lit, 0.3)); }
    const fl = y + h - 2, iw = w - 4, ix = x + 2;
    const both = (fn) => { fn(g, false); for (const G of gs) fn(G, true); };
    const cols = [P.red, P.blue, P.yellow, P.green, P.pink, P.orange, P.teal, P.purple, P.white];
    const rc = () => cols[rnd.i(cols.length)];
    if (kind === 'mannequin' || kind === 'clothes') {
      for (let i = 2; i < iw - 2; i += kind === 'mannequin' ? 7 : 5) { const col = rc(), col2 = rc(); both((G, l) => { px.rect(G, ix + i, fl - 8, 3, 5, l ? sh(col, -0.1) : sh(col, -0.25)); px.rect(G, ix + i, fl - 3, 1, 3, l ? sh(col2, -0.2) : sh(col2, -0.4)); px.rect(G, ix + i + 2, fl - 3, 1, 3, l ? sh(col2, -0.2) : sh(col2, -0.4)); px.pix(G, ix + i + 1, fl - 10, l ? '#e8d8c0' : '#9a8f84'); px.pix(G, ix + i + 1, fl - 9, l ? '#e8d8c0' : '#9a8f84'); }); }
    } else if (kind === 'produce' || kind === 'bread' || kind === 'flowers') {
      for (let i = 0; i < iw - 3; i += 5) { const col = kind === 'bread' ? [P.woodL, P.tan, P.wood][rnd.i(3)] : kind === 'flowers' ? [P.pink, P.red, P.yellow, P.violet, P.white][rnd.i(5)] : [P.red, P.orange, P.leaf, P.yellow, P.purple][rnd.i(5)]; both((G, l) => { px.rect(G, ix + i, fl - 3, 4, 3, l ? P.wood : P.brownD); px.rect(G, ix + i, fl - 5, 4, 2, l ? col : sh(col, -0.3)); px.pix(G, ix + i + 1, fl - 6, l ? sh(col, 0.2) : sh(col, -0.15)); if (kind === 'flowers') px.rect(G, ix + i + 1, fl - 3, 1, 2, l ? P.leaf : P.greenD); }); }
    } else if (kind === 'bottles') {
      for (let j = 0; j < 2; j++) for (let i = 0; i < iw - 1; i += 2) { const col = [P.greenD, P.amber, P.redD, P.glassL, '#3a2a1a'][rnd.i(5)]; both((G, l) => { px.rect(G, ix + i, fl - 4 - j * 6, 1, 4, l ? sh(col, 0.2) : sh(col, -0.2)); }); }
      both((G, l) => px.rect(G, ix, fl - 6, iw, 1, l ? P.wood : P.brownD));
    } else if (kind === 'screens') {
      for (let i = 1; i < iw - 6; i += 9) { const col = [P.cyan, P.pink, P.lime, P.violet][rnd.i(4)]; both((G, l) => { px.rect(G, ix + i, fl - 9, 7, 6, '#16121f'); px.rect(G, ix + i + 1, fl - 8, 5, 4, l ? col : sh(col, -0.45)); px.rect(G, ix + i + 3, fl - 3, 1, 2, '#16121f'); px.rect(G, ix + i + 1, fl - 1, 5, 1, '#16121f'); }); }
    } else if (kind === 'gems') {
      for (let i = 1; i < iw - 2; i += 4) { const col = [P.gold, P.cyan, P.white, P.rose, P.silver][rnd.i(5)]; both((G, l) => { px.rect(G, ix + i, fl - 3, 3, 3, l ? '#2a2433' : '#1c1826'); px.pix(G, ix + i + 1, fl - 4, col); px.pix(G, ix + i + 1, fl - 5, l ? '#ffffff' : sh(col, -0.2)); }); }
    } else if (kind === 'books' || kind === 'cards' || kind === 'boxes') {
      for (let j = 0; j < 2; j++) { both((G, l) => px.rect(G, ix, fl - j * 6, iw, 1, l ? P.wood : P.brownD)); for (let i = 0; i < iw - 1; i += kind === 'boxes' ? 4 : 2) { const col = rc(), hh = kind === 'boxes' ? 3 : 3 + rnd.i(2), ww = kind === 'boxes' ? 3 : 1; both((G, l) => px.rect(G, ix + i, fl - j * 6 - hh, ww, hh, l ? col : sh(col, -0.35))); } }
    } else if (kind === 'sofa') {
      const col = rc(); both((G, l) => { const cc = l ? col : sh(col, -0.35); px.rect(G, ix + 2, fl - 6, Math.min(12, iw - 4), 3, sh(cc, -0.2)); px.rect(G, ix + 1, fl - 4, Math.min(14, iw - 2), 4, cc); if (iw > 22) { px.rect(G, ix + 18, fl - 9, 1, 9, l ? P.brown : P.brownD); px.rect(G, ix + 16, fl - 11, 5, 3, l ? '#fff1c9' : P.cream); } });
    } else if (kind === 'pawn') {
      both((G, l) => { px.rect(G, ix + 1, fl - 6, 6, 5, '#16121f'); px.rect(G, ix + 2, fl - 5, 4, 3, l ? P.cyan : P.glassD); const gc = l ? P.amber : P.goldD; px.rect(G, ix + 10, fl - 9, 1, 6, P.brown); px.ellipse(G, ix + 10.5, fl - 2.5, 2, 2.5, gc); if (iw > 18) { px.rect(G, ix + 15, fl - 3, 5, 3, l ? P.gold : P.goldD); px.pix(G, ix + 17, fl - 4, P.white); } });
    } else if (kind === 'art') {
      for (let i = 1; i < iw - 7; i += 10) { const a = rc(), b = rc(); both((G, l) => { px.rect(G, ix + i, fl - 10, 8, 8, l ? P.gold : P.goldD); px.rect(G, ix + i + 1, fl - 9, 6, 6, l ? a : sh(a, -0.3)); px.rect(G, ix + i + 2, fl - 7, 3, 3, l ? b : sh(b, -0.3)); }); }
    } else if (kind === 'shoes') {
      for (let j = 0; j < 2; j++) { both((G, l) => px.rect(G, ix, fl - j * 5, iw, 1, l ? '#e8e8e8' : '#8a8a90')); for (let i = 1; i < iw - 3; i += 5) { const col = rc(); both((G, l) => { px.rect(G, ix + i, fl - j * 5 - 2, 4, 1, l ? P.white : '#b0b0b0'); px.rect(G, ix + i, fl - j * 5 - 3, 3, 1, l ? col : sh(col, -0.3)); }); } }
    } else if (kind === 'food') {
      /* cafe / diner tables seen through the glass */
      for (let i = 2; i < iw - 5; i += 9) both((G, l) => { px.rect(G, ix + i, fl - 4, 5, 1, l ? P.woodL : P.brown); px.rect(G, ix + i + 2, fl - 3, 1, 3, l ? P.brown : P.brownD); px.rect(G, ix + i + 1, fl - 9, 3, 4, l ? '#3a2a3a' : '#1c1826'); px.pix(G, ix + i + 2, fl - 10, l ? '#d8b090' : '#7a6a60'); });
    } else if (kind === 'cars') {
      const col = [P.red, P.blue, P.white, P.yellow][rnd.i(4)];
      for (let i = 2; i < iw - 16; i += 22) both((G, l) => { const cc = l ? col : sh(col, -0.35); px.rect(G, ix + i, fl - 5, 18, 4, cc); px.rect(G, ix + i + 4, fl - 8, 9, 3, cc); px.rect(G, ix + i + 5, fl - 7, 7, 2, l ? '#bfe6ff' : P.glassD); px.rect(G, ix + i + 2, fl - 2, 3, 2, '#16121f'); px.rect(G, ix + i + 13, fl - 2, 3, 2, '#16121f'); });
    } else if (kind === 'bar') {
      const nc = c.def.neon || P.neonAmber; px.rect(g, ix + 2, y + 4, 8, 5, sh(nc, -0.6)); for (const G of gs) { px.rect(G, x + 1, y + 1, w - 2, h - 2, '#3a2418'); px.frame(G, ix + 2, y + 4, 8, 5, nc); px.rect(G, ix + 4, y + 6, 4, 1, nc); }
    }
    /* glass glare on top */
    g.globalAlpha = 0.16; g.fillStyle = '#dff3ff'; for (let k = 0; k < h - 2; k++) g.fillRect(x + 2 + k, y + 1 + k, 3, 1); g.globalAlpha = 1;
    px.rect(g, x, y + h - 1, w, 1, sh(c.def.c, -0.6));
  }
  function door(c, cx, wd, hd, style) {
    /* draws a closed door centred at cx on the ground line; records geometry */
    const g = c.g, y = c.H - hd, x = Math.round(cx - wd / 2), def = c.def;
    const fr = style === 'glass' ? '#c9d0d8' : style === 'steel' ? P.steelD : sh(def.c2 || P.brown, -0.3);
    const body = style === 'wood' ? (px.lum(def.c2 || P.brown) > 0.7 ? P.brown : def.c2 || P.brown) : style === 'steel' ? P.steel : '#2c3f58';
    px.rect(g, x - 1, y - 1, wd + 2, hd + 1, fr);
    px.rect(g, x, y, wd, hd, body);
    if (style === 'glass') {
      px.rect(g, x, y, wd, 2, '#3f5a78'); if (wd > 10) px.rect(g, x + (wd >> 1), y, 1, hd, fr);
      px.rect(g, x + (wd > 10 ? (wd >> 1) - 2 : wd - 3), y + (hd >> 1), 1, 4, P.chrome); if (wd > 10) px.rect(g, x + (wd >> 1) + 2, y + (hd >> 1), 1, 4, P.chrome);
      g.globalAlpha = 0.18; g.fillStyle = '#dff3ff'; for (let k = 0; k < hd - 4; k++) g.fillRect(x + 1 + (k >> 1), y + 2 + k, 2, 1); g.globalAlpha = 1;
      for (const G of c.gS) { px.rect(G, x, y, wd, hd, '#ffe2a6'); if (wd > 10) px.rect(G, x + (wd >> 1), y, 1, hd, sh(fr, -0.3)); px.rect(G, x, y + hd - 3, wd, 3, '#e8c890'); }
    } else if (style === 'wood') {
      px.rect(g, x + 1, y + 1, wd - 2, (hd >> 1) - 2, sh(body, 0.12)); px.rect(g, x + 1, y + (hd >> 1) + 1, wd - 2, (hd >> 1) - 2, sh(body, 0.12));
      px.rect(g, x, y, 1, hd, sh(body, -0.3)); px.pix(g, x + wd - 3, y + (hd >> 1), P.gold);
      if (wd > 10) { px.rect(g, x + (wd >> 1), y, 1, hd, sh(body, -0.4)); px.pix(g, x + (wd >> 1) - 2, y + (hd >> 1), P.gold); px.pix(g, x + (wd >> 1) + 2, y + (hd >> 1), P.gold); }
      px.rect(g, x + 2, y + 2, wd - 4, 3, P.glassD); for (const G of c.gA_B) px.rect(G, x + 2, y + 2, wd - 4, 3, '#ffd97a');
    } else {
      for (let k = 2; k < hd; k += 3) px.rect(g, x, y + k, wd, 1, P.steelD); px.pix(g, x + wd - 2, y + (hd >> 1), P.yellow);
    }
    px.rect(g, x - 1, c.H - 1, wd + 2, 1, sh(def.c, -0.6));
    c.doorX = cx; c.doorW = wd; c.doorH = hd;
  }
  function awning(c, x, y, w, col) {
    const g = c.g, d = sh(col, -0.3), stripe = px.lum(col) > 0.8 ? P.red : P.white;
    px.rect(g, x, y, w, 2, sh(col, 0.15)); px.rect(g, x - 1, y + 2, w + 2, 3, col);
    for (let i = 0; i < w + 2; i += 6) { px.rect(g, x - 1 + i, y + 2, 3, 3, stripe); px.rect(g, x + i, y, 2, 2, sh(stripe, 0.1)); }
    for (let i = 0; i < w + 2; i += 3) px.pix(g, x - 1 + i, y + 5, i % 6 < 3 ? sh(stripe, -0.2) : d);
    px.rect(g, x - 1, y + 6, w + 2, 1, 'rgba(10,8,20,0.45)'); px.rect(g, x - 1, y + 7, w + 2, 1, 'rgba(10,8,20,0.2)');
  }
  /* sign band: text on a board, optionally neon (lit in glowS) */
  function signBand(c, x, y, w, h, text, o) {
    const g = c.g, def = c.def; o = o || {};
    const neon = o.neon || def.neon, bg = o.bg || (neon ? '#16121f' : sh(def.c2 || P.navy, px.lum(def.c2 || P.navy) > 0.6 ? -0.65 : -0.2));
    const fg = o.fg || (neon ? sh(neon, -0.35) : px.lum(bg) > 0.5 ? P.ink : (px.lum(def.c2 || P.cream) > 0.6 ? def.c2 : P.cream));
    px.rect(g, x, y, w, h, bg); px.frame(g, x, y, w, h, sh(bg, -0.4)); px.rect(g, x + 1, y + 1, w - 2, 1, sh(bg, 0.18));
    let sc = o.scale || 1, t = text;
    while (px.textW(t, { scale: sc, bold: o.bold }) > w - 4 && sc > 1) sc--;
    while (px.textW(t, { scale: sc }) > w - 4 && t.length > 3) t = t.slice(0, -1);
    const tw = px.textW(t, { scale: sc }), tx = Math.round(x + (w - tw) / 2), ty = Math.round(y + (h - 5 * sc) / 2);
    px.text(g, t, tx, ty, fg, { scale: sc, shadow: sc > 1 ? sh(bg, -0.5) : null });
    const lit = neon || (px.lum(fg) > 0.5 ? fg : P.cream);
    c.gS.forEach((G, fi) => {
      if (neon) { px.text(G, t, tx, ty, fi === 1 && o.flick ? sh(lit, -0.15) : lit, { scale: sc }); px.frame(G, x, y, w, h, fi ? sh(neon, -0.3) : neon); }
      else { px.rect(G, x + 1, y + 1, w - 2, h - 2, sh(bg, 0.25)); px.text(G, t, tx, ty, sh(lit, 0.3), { scale: sc }); }
    });
    if (neon) c.lights.push({ x: x + w / 2, y: y + h, r: Math.min(60, w * 0.7), c: neon });
  }
  function bulbsRow(c, x, y, w, step) {
    for (let i = 0; i < w; i += step || 3) { px.pix(c.g, x + i, y, '#8a6a2a'); c.gS.forEach((G, fi) => px.pix(G, x + i, y, ((i / (step || 3)) & 1) === fi ? '#fff3b0' : '#ffb52e')); }
  }

  function drawGround(c) {
    const g = c.g, S = c.S, def = c.def, W = c.W, H = c.H, GH = c.GH, gy = H - GH;
    const type = S.ground;
    const wc = def.c, base = sh(wc, -0.55);
    const doorTile = def.doorTile != null ? def.doorTile : Math.floor((def.w - 1) / 2);
    const dcx = doorTile * 16 + 8;
    const name = def.sign || def.name.toUpperCase();
    if (type === 'store' || type === 'boutique' || type === 'showroom' || type === 'bigbox') {
      const lux = type === 'boutique', show = type === 'showroom', big = type === 'bigbox';
      wall(g, 0, gy, W, GH, S.wall === 'glass' ? 'panel' : S.wall, big ? wc : sh(wc, -0.12), c.seed + 1);
      const sc2 = (big || W > 110) && px.textW(name, { scale: 2 }) <= W - 10;
      const sbH = sc2 ? 14 : 8, sbY = gy + 1;
      signBand(c, lux ? 6 : 2, sbY, W - (lux ? 12 : 4), sbH, name, { scale: sc2 ? 2 : 1, flick: true, bg: big ? def.c2 : lux ? sh(wc, -0.1) : null, fg: big ? (px.lum(def.c2) > 0.6 ? P.ink : P.white) : lux ? (px.lum(wc) > 0.5 ? P.ink : def.c2) : null });
      let wy = sbY + sbH + 1;
      if (def.aw && !lux) { awning(c, 2, wy, W - 4, def.aw); wy += 6; }
      const wh = H - 4 - wy, dw = big ? 16 : 10, dh = Math.min(20, H - wy - 1);
      const kind = def.kind === 'food' ? (def.serve === 'bar' ? 'bar' : 'food') : def.kind === 'dealer' ? 'cars' : DISPLAY[def.shop] || (def.kind === 'barber' ? 'mannequin' : 'boxes');
      const lx = 3, lw = dcx - dw / 2 - 2 - lx, rx = dcx + dw / 2 + 2, rw = W - 3 - rx;
      if (lw >= 7) displayWin(c, lx, wy, lw, wh, kind);
      if (rw >= 7) displayWin(c, rx, wy, rw, wh, kind);
      px.rect(g, 0, H - 4, W, 4, base); px.rect(g, 0, H - 4, W, 1, sh(base, 0.2));
      door(c, dcx, dw, dh, 'glass');
      if (def.kind === 'barber') { const bx = dcx + dw / 2 + 1; for (let k = 0; k < 9; k++) px.rect(g, bx, H - 16 + k, 2, 1, [P.red, P.white, P.blue][k % 3]); px.rect(g, bx, H - 17, 2, 1, P.chrome); px.rect(g, bx, H - 7, 2, 1, P.chrome); c.gS.forEach((G, fi) => { for (let k = 0; k < 9; k++) px.rect(G, bx, H - 16 + k, 2, 1, [P.red, P.white, P.blue][(k + fi) % 3]); }); }
      if (lux) { px.rect(g, 0, gy, 3, GH, sh(wc, 0.15)); px.rect(g, W - 3, gy, 3, GH, sh(wc, -0.3)); px.rect(g, 1, H - 9, 1, 5, def.c2); px.rect(g, W - 2, H - 9, 1, 5, def.c2); }
      if (!def.neon) c.lights.push({ x: W / 2, y: H + 4, r: Math.min(70, W * 0.6), c: '#ffd9a0', open: true });
      else c.lights.push({ x: W / 2, y: H + 4, r: Math.min(70, W * 0.6), c: px.mix(def.neon, '#ffd9a0', 0.5), open: true });
    } else if (type === 'lobby' || type === 'canopy') {
      wall(g, 0, gy, W, GH, S.wall === 'glass' ? 'panel' : S.wall, sh(wc, S.wall === 'glass' ? -0.45 : -0.15), c.seed + 1);
      const dw = 14, dh = 19;
      /* tall lobby glazing */
      for (let xx = 4; xx < W - 10; xx += 12) { if (Math.abs(xx + 4 - dcx) < dw / 2 + 6) continue; px.rect(g, xx, gy + 6, 9, GH - 10, sh(wc, -0.6)); px.rect(g, xx + 1, gy + 7, 7, GH - 12, '#2c3f58'); px.rect(g, xx + 1, gy + 7, 7, 2, '#3f5a78'); px.rect(g, xx + 1, H - 9, 7, 3, '#3a5a3a'); px.pix(g, xx + 3, H - 10, P.leaf); px.pix(g, xx + 5, H - 11, P.leaf); for (const G of c.gS) { px.rect(G, xx + 1, gy + 7, 7, GH - 12, '#ffe6b0'); px.rect(G, xx + 1, H - 9, 7, 3, '#5a7a4a'); } }
      px.rect(g, 0, H - 4, W, 4, base); px.rect(g, 0, H - 4, W, 1, sh(base, 0.25));
      door(c, dcx, dw, dh, 'glass');
      if (type === 'canopy') {
        const cw = 30, cc = def.c2 || P.redD; px.rect(g, dcx - cw / 2, H - dh - 7, cw, 5, cc); px.rect(g, dcx - cw / 2, H - dh - 7, cw, 1, sh(cc, 0.3)); px.rect(g, dcx - cw / 2, H - dh - 2, cw, 1, 'rgba(10,8,20,0.5)');
        px.rect(g, dcx - cw / 2, H - dh - 2, 1, dh + 1, P.gold); px.rect(g, dcx + cw / 2 - 1, H - dh - 2, 1, dh + 1, P.gold);
        bulbsRow(c, dcx - cw / 2 + 1, H - dh - 3, cw - 2, 3);
        signBand(c, Math.max(2, dcx - 34), gy + 1, Math.min(W - 4, 68), 8, name, { fg: P.gold, bg: sh(wc, -0.5) });
      } else {
        px.rect(g, dcx - 12, H - dh - 4, 24, 3, sh(wc, 0.3)); px.rect(g, dcx - 12, H - dh - 1, 24, 1, 'rgba(10,8,20,0.5)');
        signBand(c, Math.max(2, dcx - 40), gy + 1, Math.min(W - 4, 80), 7, name, { bg: sh(wc, -0.5), fg: S.wall === 'glass' ? '#dff3ff' : null });
      }
      c.lights.push({ x: dcx, y: H + 2, r: 34, c: '#ffe6b0' });
    } else if (type === 'stoop') {
      wall(g, 0, gy, W, GH, S.wall, sh(wc, -0.14), c.seed + 1);
      const dw = 10, dh = 18;
      /* ground floor windows + basement grates */
      for (let xx = 4; xx < W - 10; xx += 13) { if (Math.abs(xx + 4 - dcx) < dw / 2 + 7) continue; win(g, xx, gy + 6, 8, 10, 'sash', sh(def.c2 || P.bone, 0), c.seed); c.wins.push([xx, gy + 6, 8, 10, 'sash']); px.rect(g, xx - 1, gy + 16, 10, 1, sh(def.c2 || P.bone, 0.1)); px.rect(g, xx + 1, H - 6, 6, 3, '#1d1a26'); for (let q = 0; q < 6; q += 2) px.pix(g, xx + 1 + q, H - 5, '#4a4658'); for (let q = 0; q < 8; q += 2) px.rect(g, xx + q, gy + 11, 1, 5, '#1d1a26'); }
      px.rect(g, 0, H - 3, W, 3, base);
      door(c, dcx, dw, dh, 'wood');
      /* stoop steps + rails */
      px.rect(g, dcx - 8, H - 3, 16, 3, '#9a968f'); px.rect(g, dcx - 8, H - 3, 16, 1, '#c4c0b8'); px.rect(g, dcx - 9, H - 9, 1, 9, '#1d1a26'); px.rect(g, dcx + 8, H - 9, 1, 9, '#1d1a26');
      /* lintel + number + buzzer */
      px.rect(g, dcx - 7, H - dh - 4, 14, 3, sh(def.c2 || P.bone, 0)); px.text(g, String(10 + (c.seed % 80)), dcx - 3, H - dh - 11, sh(def.c2 || P.bone, 0.1));
      px.rect(g, dcx + 7, H - 12, 2, 4, P.steel); px.pix(g, dcx + 7, H - 11, P.red);
      /* porch lamp */
      px.pix(g, dcx - 8, H - dh + 1, P.amber); for (const G of c.gS) { px.rect(G, dcx - 9, H - dh, 3, 3, '#ffd97a'); } c.lights.push({ x: dcx - 8, y: H - dh + 6, r: 22, c: '#ffc870' });
      if (def.sign) signBand(c, 3, gy + 1, Math.min(W - 6, px.textW(def.sign) + 8), 7, def.sign, { bg: sh(wc, -0.5) });
    } else if (type === 'columns') {
      /* civic / bank: steps, colonnade, big doors, engraved frieze */
      const st = sh(wc, 0.1), sd = sh(wc, -0.3);
      px.rect(g, 0, gy, W, GH, sh(wc, -0.2));
      px.rect(g, 0, gy, W, 9, st); px.rect(g, 0, gy + 8, W, 1, sd); px.rect(g, 0, gy, W, 1, sh(wc, 0.35));
      const t = name, sc = px.textW(t, { scale: 1 }) <= W - 8 ? 1 : 1; let tt = t; while (px.textW(tt) > W - 6 && tt.length > 3) tt = tt.slice(0, -1);
      px.text(g, tt, Math.round((W - px.textW(tt)) / 2), gy + 2, sh(wc, -0.6)); for (const G of c.gS) px.text(G, tt, Math.round((W - px.textW(tt)) / 2), gy + 2, '#fff1c9');
      const n = Math.max(4, Math.floor(W / 18)), sp = (W - 8) / (n - 1);
      px.rect(g, 0, gy + 9, W, GH - 13, sh(wc, -0.42));                    // shadowed portico
      for (let xx = 10; xx < W - 14; xx += 14) { if (Math.abs(xx + 3 - dcx) < 12) continue; win(g, xx, gy + 11, 6, 9, 'tall', sd, c.seed); c.wins.push([xx, gy + 11, 6, 9, 'tall']); }
      door(c, dcx, 14, 15, 'wood');
      for (let i = 0; i < n; i++) { const cx = Math.round(4 + i * sp); if (Math.abs(cx - dcx) < 8) continue; px.rect(g, cx - 2, gy + 9, 4, GH - 13, st); px.rect(g, cx - 2, gy + 9, 1, GH - 13, sh(wc, 0.4)); px.rect(g, cx + 1, gy + 9, 1, GH - 13, sd); px.rect(g, cx - 3, gy + 9, 6, 1, st); px.rect(g, cx - 3, H - 5, 6, 1, st); }
      px.rect(g, 0, H - 4, W, 2, sh(wc, 0.05)); px.rect(g, 0, H - 2, W, 2, sh(wc, -0.12)); px.rect(g, 0, H - 4, W, 1, sh(wc, 0.3));
      px.rect(g, dcx - 10, H - 4, 20, 4, sh(wc, 0.18)); px.rect(g, dcx - 10, H - 2, 20, 1, sd);
      c.lights.push({ x: dcx, y: H + 2, r: 40, c: '#ffe6b0' });
      if (def.dome) { const dx = W / 2, dy = c.head + c.RH * 0.45; px.ellipse(g, dx, dy, 15, 10, sh(def.c2, -0.2)); px.ellipse(g, dx - 1, dy - 1, 13, 8, def.c2); px.ellipse(g, dx - 4, dy - 4, 5, 3, sh(def.c2, 0.3)); px.rect(g, dx - 1, dy - 16, 2, 7, P.gold); px.pix(g, dx, dy - 17, P.yellow); px.ellipse(g, dx + 3, dy + 10, 15, 3, 'rgba(10,8,20,0.3)'); }
    } else if (type === 'marquee' || type === 'casino') {
      wall(g, 0, gy, W, GH, 'dark', sh(wc, -0.1), c.seed + 1);
      const nc = def.neon || P.neonAmber;
      /* marquee box */
      const mh = 11; px.rect(g, 2, gy, W - 4, mh, '#f4efe6'); px.frame(g, 2, gy, W - 4, mh, '#16121f');
      const now = type === 'casino' ? 'SLOTS * CARDS * 24H' : (HC.data.flavor && HC.data.flavor.movies ? 'NOW SHOWING' : 'NOW SHOWING');
      px.textC(g, now, W / 2, gy + 3, '#16121f'); for (const G of c.gS) { px.rect(G, 3, gy + 1, W - 6, mh - 2, '#fff6dc'); px.textC(G, now, W / 2, gy + 3, '#3a1a2a'); }
      bulbsRow(c, 3, gy - 1, W - 6, 3); bulbsRow(c, 3, gy + mh, W - 6, 3);
      const dw = 18, dh = 13;
      for (let xx = 5; xx < W - 14; xx += 15) { if (Math.abs(xx + 5 - dcx) < dw / 2 + 7) continue; px.rect(g, xx, gy + mh + 3, 10, 9, '#16121f'); const pc = [P.red, P.blue, P.yellow, P.teal, P.purple][HC.hash(c.seed, xx, 1) % 5]; px.rect(g, xx + 1, gy + mh + 4, 8, 7, sh(pc, -0.2)); px.rect(g, xx + 3, gy + mh + 5, 4, 3, sh(pc, 0.4)); for (const G of c.gS) { px.rect(G, xx + 1, gy + mh + 4, 8, 7, pc); px.rect(G, xx + 3, gy + mh + 5, 4, 3, sh(pc, 0.5)); px.frame(G, xx, gy + mh + 3, 10, 9, nc); } }
      px.rect(g, 0, H - 3, W, 3, base);
      door(c, dcx, dw, dh, 'glass');
      if (type === 'casino') { px.rect(g, dcx - 14, H - 2, 28, 2, P.redD); for (let i = 2; i < W - 2; i += 10) { px.rect(g, i, gy + mh + 2, 2, GH - mh - 5, sh(P.gold, -0.2)); px.rect(g, i, gy + mh + 2, 1, GH - mh - 5, P.gold); } }
      c.lights.push({ x: W / 2, y: H + 4, r: Math.min(90, W * 0.7), c: nc });
    } else if (type === 'dock' || type === 'bays') {
      wall(g, 0, gy, W, GH, S.wall, sh(wc, -0.12), c.seed + 1);
      const bays = type === 'bays';
      signBand(c, 3, gy + 1, W - 6, 9, name, { scale: W > 150 ? 2 : 1, bg: bays ? sh(def.c2, -0.1) : sh(wc, -0.5), fg: bays ? P.ink : def.c2 });
      const bw = bays ? 26 : 24, bh = bays ? 14 : 13, by = H - bh - (bays ? 0 : 3);
      const slots = Math.floor((W - 30) / (bw + 5));
      let xx = Math.round((W - (slots * (bw + 5) + 20)) / 2) + 2;
      c.bays = [];
      /* personnel door first */
      const pd = xx + 6; c.def._doorTile = Math.floor(pd / 16);
      const pcx = Math.floor(pd / 16) * 16 + 8; door(c, pcx, 9, 16, 'steel'); px.pix(g, pcx - 6, H - 13, P.amber); for (const G of c.gS) px.rect(G, pcx - 7, H - 14, 3, 3, '#ffc870'); c.lights.push({ x: pcx - 6, y: H - 8, r: 24, c: '#ffb060' });
      xx = pcx + 12;
      for (let i = 0; i < slots && xx + bw < W - 3; i++, xx += bw + 5) {
        px.rect(g, xx - 1, by - 1, bw + 2, bh + 1, sh(wc, -0.6));
        const open = bays && i === 0;
        if (open) { px.rect(g, xx, by, bw, bh, '#1c1826'); px.rect(g, xx, by, bw, 3, P.steel); px.rect(g, xx + 3, by + 6, 20, 5, '#2a2440'); for (const G of c.gS) { px.rect(G, xx, by + 3, bw, bh - 3, '#ffe0a0'); px.rect(G, xx + 4, by + 7, 18, 5, '#8a6a4a'); } }
        else { px.rect(g, xx, by, bw, bh, P.steel); for (let k = 1; k < bh; k += 2) px.rect(g, xx, by + k, bw, 1, P.steelD); px.rect(g, xx, by, bw, 1, P.chrome); px.rect(g, xx + (bw >> 1) - 1, by + bh - 2, 3, 1, P.yellow); }
        if (!bays) { px.rect(g, xx - 1, H - 3, bw + 2, 3, '#2a2440'); px.rect(g, xx - 1, H - 3, bw + 2, 1, P.yellow); px.text(g, String(i + 1), xx + (bw >> 1) - 1, by - 7, P.white); }
        c.bays.push(xx + bw / 2);
      }
      if (!bays) px.rect(g, 0, H - 3, W, 1, sh(wc, -0.5));
      /* hazard stripes at base corners + pipes */
      for (let k = 0; k < 6; k++) { px.rect(g, 1, H - 2 - k * 2, 2, 1, k & 1 ? P.yellow : P.ink); px.rect(g, W - 3, H - 2 - k * 2, 2, 1, k & 1 ? P.yellow : P.ink); }
      px.rect(g, W - 7, gy + 11, 1, GH - 11, P.steelD); px.rect(g, W - 6, gy + 11, 1, GH - 11, P.chrome);
    } else if (type === 'motel') {
      /* two storeys of doors + windows with an exterior walkway; office on the left */
      const fl = (y, hh, upper) => {
        wall(g, 0, y, W, hh, 'stucco', upper ? wc : sh(wc, -0.1), c.seed + (upper ? 3 : 4));
        for (let i = 0, xx = 28; xx < W - 14; xx += 24, i++) {
          const dc = [P.teal, P.red, P.orange, P.blue][i % 4];
          px.rect(g, xx, y + hh - 14, 7, 14, sh(dc, -0.3)); px.rect(g, xx + 1, y + hh - 13, 5, 13, dc); px.pix(g, xx + 5, y + hh - 7, P.gold); px.text(g, String((upper ? 201 : 101) + i), xx - 1, y + hh - 20, sh(wc, -0.6));
          win(g, xx + 9, y + hh - 13, 10, 8, 'tall', sh(wc, -0.5), c.seed); c.wins.push([xx + 9, y + hh - 13, 10, 8, 'tall']);
          px.rect(g, xx + 10, y + hh - 4, 8, 3, P.silver); px.rect(g, xx + 10, y + hh - 2, 8, 1, P.steelD);
        }
      };
      const hh = 22; fl(c.fy + c.CH, hh, true); fl(H - GH, GH, false);
      /* walkway + railing */
      const wy = H - GH - 1; px.rect(g, 0, wy, W, 3, sh(wc, -0.35)); px.rect(g, 0, wy, W, 1, sh(wc, 0.1)); px.rect(g, 0, wy + 3, W, 2, 'rgba(10,8,20,0.35)');
      px.rect(g, 0, wy - 6, W, 1, def.c2); for (let q = 0; q < W; q += 3) px.rect(g, q, wy - 6, 1, 6, def.c2);
      for (let q = 22; q < W; q += 24) px.rect(g, q, wy + 3, 2, GH - 2, sh(wc, -0.3));
      /* office with stairs */
      px.rect(g, 2, H - GH + 3, 22, GH - 3, sh(wc, -0.25)); displayWin(c, 13, H - 17, 10, 10, 'boxes'); door(c, 8, 9, 17, 'glass');
      px.rect(g, 2, H - GH + 3, 22, 6, '#16121f'); px.text(g, 'OFFICE', 3, H - GH + 4, sh(def.neon || P.cyan, -0.3)); for (const G of c.gS) px.text(G, 'OFFICE', 3, H - GH + 4, def.neon || P.cyan);
      c.lights.push({ x: 12, y: H + 2, r: 30, c: def.neon || '#3ff0ff' });
    } else if (type === 'house' || type === 'mansion') {
      const man = type === 'mansion';
      wall(g, 0, gy, W, GH, S.wall, sh(wc, -0.06), c.seed + 1);
      const dw = man ? 14 : 9, dh = man ? 19 : 17;
      const garW = man ? 46 : 0, garX = W - garW - 4;
      for (let xx = 5; xx < W - 12 - garW; xx += man ? 18 : 15) {
        if (Math.abs(xx + 5 - dcx) < dw / 2 + 9) continue;
        const wt = S.win === 'wide' ? 'modern' : S.win; const ww = man ? 11 : 9, wh2 = man ? 14 : 11;
        win(g, xx, gy + 6, ww, wh2, wt, S.win === 'wide' ? '#2a2c36' : sh(def.c2 || P.white, 0.2), c.seed); c.wins.push([xx, gy + 6, ww, wh2, wt]);
        if (S.win !== 'wide') { px.rect(g, xx - 1, gy + 6 + wh2, ww + 2, 1, sh(wc, 0.3)); px.rect(g, xx, H - 5, ww, 3, P.greenD); px.speckle(g, xx, H - 6, ww, 3, P.leaf, 0.5, c.seed + xx); px.speckle(g, xx, H - 6, ww, 2, P.pink, 0.15, c.seed + xx + 1); }
      }
      if (man) {
        /* multi-car garage */
        for (let i = 0; i < 2; i++) { const gx = garX + i * 23; px.rect(g, gx, H - 15, 21, 15, sh(wc, -0.5)); px.rect(g, gx + 1, H - 14, 19, 14, S.cantilever ? '#3a3d4a' : sh(wc, 0.2)); for (let k = 3; k < 14; k += 4) px.rect(g, gx + 1, H - 14 + k, 19, 1, S.cantilever ? '#2a2c36' : sh(wc, -0.15)); for (let q = 3; q < 18; q += 5) px.rect(g, gx + q, H - 13, 3, 2, P.glassD); }
        c.garageX = garX + 23;
        if (S.columns) { for (const ox of [-13, -9, 8, 12]) { px.rect(g, dcx + ox, gy + 2, 3, GH - 4, '#f8f4ec'); px.rect(g, dcx + ox + 2, gy + 2, 1, GH - 4, sh(wc, -0.3)); } px.rect(g, dcx - 16, gy, 32, 4, '#f8f4ec'); px.rect(g, dcx - 16, gy + 3, 32, 1, sh(wc, -0.3)); /* pediment */ for (let k = 0; k < 7; k++) px.rect(g, dcx - 14 + k * 2, gy - 1 - k, 28 - k * 4, 1, k === 0 ? sh(wc, -0.2) : '#f8f4ec'); }
        if (S.cantilever) { px.rect(g, 0, gy, W, 3, '#2a2c36'); px.rect(g, 0, gy + 3, W, 1, 'rgba(10,8,20,0.4)'); for (let xx = 4; xx < garX - 6; xx += 14) { if (Math.abs(xx + 6 - dcx) < 16) continue; px.rect(g, xx, gy + 5, 12, GH - 9, '#2c3f58'); px.rect(g, xx, gy + 5, 12, 2, '#4a6a8a'); c.wins.push([xx - 1, gy + 4, 14, GH - 7, 'panel']); } }
      } else { px.rect(g, dcx - 9, H - dh - 5, 18, 4, sh(def.c2, -0.1)); px.rect(g, dcx - 9, H - dh - 1, 18, 1, 'rgba(10,8,20,0.4)'); px.rect(g, dcx - 8, H - dh, 1, dh, '#f4efe6'); px.rect(g, dcx + 7, H - dh, 1, dh, '#f4efe6'); }
      px.rect(g, 0, H - 2, W, 2, sh(wc, -0.4));
      door(c, dcx, dw, dh, 'wood');
      px.rect(g, dcx - dw / 2 - 2, H - 2, dw + 4, 2, '#c4c0b8');
      px.pix(g, dcx - dw / 2 - 3, H - dh + 2, P.amber); px.pix(g, dcx + dw / 2 + 2, H - dh + 2, P.amber);
      for (const G of c.gS) { px.rect(G, dcx - dw / 2 - 4, H - dh + 1, 3, 3, '#ffd97a'); px.rect(G, dcx + dw / 2 + 1, H - dh + 1, 3, 3, '#ffd97a'); }
      c.lights.push({ x: dcx, y: H, r: man ? 46 : 28, c: '#ffd9a0' });
    }
    if (c.def._doorTile != null && def.doorTile == null) { /* dock styles pick their own door tile */ }
  }

  /* ---------- extra signage: blade signs, rooftop letters, tower crowns ---------- */
  function drawExtras(c) {
    const g = c.g, S = c.S, def = c.def, W = c.W;
    const name = def.sign || def.name.toUpperCase();
    if (def.neon && def.f >= 2 && !S.roofSign && S.ground !== 'marquee') {
      /* vertical blade sign on the upper facade */
      const t = name.replace(/[^A-Z0-9&']/g, '').slice(0, Math.max(2, Math.floor(((def.f - 1) * c.FH - 2) / 6)));
      const bx = c.rnd.chance(0.5) ? 3 : W - 9, by = c.fy + c.CH + 1, bh = t.length * 6 + 3;
      if (bh <= (def.f - 1) * c.FH + 2) {
        px.rect(g, bx, by, 7, bh, '#16121f'); px.frame(g, bx, by, 7, bh, '#2a2440');
        for (let i = 0; i < t.length; i++) px.text(g, t[i], bx + 2, by + 2 + i * 6, sh(def.neon, -0.4));
        c.gS.forEach((G, fi) => { px.frame(G, bx, by, 7, bh, fi ? sh(def.neon, -0.35) : def.neon); for (let i = 0; i < t.length; i++) px.text(G, t[i], bx + 2, by + 2 + i * 6, (i + fi) % 5 === 4 ? sh(def.neon, -0.3) : def.neon); });
        c.lights.push({ x: bx + 3, y: by + bh / 2, r: 30, c: def.neon });
      }
    }
    if (S.roofSign || (S.wall === 'glass' && def.sign) || def.style === 'corp') {
      /* rooftop letters on a frame at the front parapet */
      let t = name.split(' ').slice(0, 3).join(' '); const sc = W > 130 && px.textW(t, { scale: 2 }) < W - 8 ? 2 : 1;
      while (px.textW(t, { scale: sc }) > W - 6 && t.length > 3) t = t.slice(0, -1);
      const tw = px.textW(t, { scale: sc }), tx = Math.round((W - tw) / 2), ty = c.fy - 5 * sc - 3;
      const nc = def.neon || (S.wall === 'glass' ? '#dff6ff' : def.c2 || P.amber);
      px.rect(g, tx - 2, ty + 5 * sc, tw + 4, 1, P.steelD); for (let i = tx; i < tx + tw; i += 8) px.rect(g, i, ty + 5 * sc, 1, 3, P.steelD);
      px.text(g, t, tx, ty, sh(nc, -0.45), { scale: sc });
      c.gS.forEach((G, fi) => px.text(G, t, tx, ty, fi && def.neon ? sh(nc, -0.12) : nc, { scale: sc }));
      c.lights.push({ x: W / 2, y: ty + 8, r: Math.min(64, tw), c: nc });
    }
    if (S.bulbs) { bulbsRow(c, 1, c.fy + c.CH, W - 2, 3); for (let i = 1; i < def.f - 1; i += 2) bulbsRow(c, 1, c.fy + c.CH + i * c.FH + c.FH - 1, W - 2, 4); }
    if (S.neonTrim && def.neon) { const y = c.fy + c.CH; px.rect(g, 1, y, W - 2, 1, sh(def.neon, -0.5)); for (const G of c.gS) { px.rect(G, 1, y, W - 2, 1, def.neon); px.rect(G, 1, y, 1, c.facH - c.CH - c.GH, def.neon); px.rect(G, W - 2, y, 1, c.facH - c.CH - c.GH, def.neon); } }
    if (def.style === 'hospital') { const cx = W - 16, cy = c.fy + c.CH + 4; px.rect(g, cx - 6, cy, 12, 12, P.white); px.rect(g, cx - 1, cy + 2, 3, 8, P.red); px.rect(g, cx - 4, cy + 5, 9, 3, P.red); for (const G of c.gS) { px.rect(G, cx - 6, cy, 12, 12, '#ffffff'); px.rect(G, cx - 1, cy + 2, 3, 8, '#ff4444'); px.rect(G, cx - 4, cy + 5, 9, 3, '#ff4444'); } c.lights.push({ x: cx, y: cy + 6, r: 26, c: '#ff8080' }); }
    if (def.antenna) roofProp(c, 'antenna', W / 2 - 1, c.head + 6);
    if (def.style === 'intl') { /* lantern string under the eave */ const y = c.H - c.GH - 2; for (let i = 6; i < W - 4; i += 9) { const lc = i % 18 < 9 ? P.red : P.gold; px.rect(g, i, y, 3, 4, sh(lc, -0.2)); px.pix(g, i + 1, y - 1, P.ink); c.gS.forEach((G) => { px.rect(G, i, y, 3, 4, lc === P.red ? '#ff6a4a' : '#ffd060'); }); } px.rect(g, 4, y - 1, W - 8, 1, '#2a2030'); }
    if (def.f >= 3 && (def.style === 'tenement' || def.style === 'shopfront') && c.rnd.chance(0.55)) { /* graffiti near the base */ const tags = (HC.data.flavor && HC.data.flavor.tags) || ['KRSH', 'VRTY', 'SALT', 'NOX', 'HERON', 'ZAP']; const t = tags[c.rnd.i(tags.length)].slice(0, 6), col = [P.neonPink, P.neonCyan, P.neonLime, P.orange, P.white][c.rnd.i(5)]; g.globalAlpha = 0.7; px.text(g, t, c.rnd.chance(0.5) ? 2 : Math.max(2, W - px.textW(t) - 3), c.H - 9, col); g.globalAlpha = 1; }
  }

  /* ---------- window glow maps ---------- */
  function drawGlow(c) {
    const def = c.def, res = def.kind === 'apt' || def.kind === 'hotel' || def.kind === 'motel' || def.kind === 'mansion' || def.kind === 'house';
    const office = def.kind === 'office' || def.kind === 'tower' || def.kind === 'bank' || def.kind === 'broker' || def.kind === 'cityhall';
    const pA = res ? 0.62 : office ? 0.4 : def.kind === 'hospital' ? 0.8 : 0.3, pB = res ? (def.kind === 'hotel' ? 0.3 : 0.13) : def.kind === 'hospital' ? 0.55 : 0.07;
    for (const w of c.wins) {
      const r = HC.rand01(c.seed, w[0] * 3 + 1, w[1] * 7 + 2);
      const draw = (G) => {
        if (w[4] === 'panel') { const col = office || !res ? (HC.hash(c.seed, w[0], w[1]) % 3 ? '#dff1ff' : '#fff1c9') : LIT[HC.hash(c.seed, w[0], w[1]) % LIT.length]; px.rect(G, w[0] + 1, w[1] + 1, w[2] - 2, w[3] - 2, col); if (HC.hash(c.seed, w[1], w[0]) % 4 === 0) px.rect(G, w[0] + 1, w[1] + 1, w[2] - 2, 2, sh(col, -0.3)); }
        else litWin(G, w[0], w[1], w[2], w[3], c.seed, w[4]);
      };
      if (r < pA) draw(c.gA); if (r < pB) draw(c.gB);
    }
    if (c.poolGlow) for (const G of [c.gA, c.gB]) { const p = c.poolGlow; px.rect(G, p[0], p[1], p[2], p[3], '#5fd4e8'); px.speckle(G, p[0], p[1], p[2], p[3], '#c8f6ff', 0.15, c.seed); }
    if (c.blink) for (const b of c.blink) { px.pix(c.gS[0], b[0], b[1], '#ff3030'); px.pix(c.gA, b[0], b[1], '#801818'); }
  }

  function build(def) {
    const S = STYLES[def.style] || STYLES.shopfront;
    const seed = HC.strHash(def.id), rnd = HC.RNG(seed);
    const W = def.w * 16, RH = def.d * 16, f = def.f;
    const GH = S.ground === 'columns' ? 31 : 28;
    const FH = def.kind === 'motel' ? 22 : f >= 8 ? 9 : 12, CH = S.cornice == null ? 3 : S.cornice;
    const facH = GH + (f - 1) * FH + CH, head = 28, H = head + RH + facH;
    const img = px.mk(W, H), gA = px.mk(W, H), gB = px.mk(W, H), gS0 = px.mk(W, H), gS1 = px.mk(W, H);
    const c = { def, S, seed, rnd, W, H, RH, facH, head, GH, FH, CH, g: img.g, gA: gA.g, gB: gB.g, gS: [gS0.g, gS1.g], gA_B: [gA.g, gB.g], fy: head + RH, wins: [], lights: [] };
    drawRoof(c);
    if (def.kind !== 'motel') drawUpper(c); else { px.rect(c.g, 0, c.fy, W, CH, sh(def.c, 0.2)); px.rect(c.g, 0, c.fy + CH - 1, W, 1, sh(def.c, -0.4)); }
    drawGround(c);
    drawExtras(c);
    drawGlow(c);
    /* dark outline down both sides and along the base for separation from neighbours */
    px.rect(c.g, 0, c.fy, 1, facH, sh(def.c, -0.6)); px.rect(c.g, W - 1, c.fy, 1, facH, sh(def.c, -0.7));
    const doorTile = c.def._doorTile != null && def.doorTile == null ? c.def._doorTile : Math.floor((c.doorX || W / 2) / 16);
    return { img, glowA: gA, glowB: gB, glowS: [gS0, gS1], W, H, facH, roofH: RH, head, doorX: c.doorX || W / 2, doorW: c.doorW || 10, doorH: c.doorH || 18, doorTile, lights: c.lights, bays: c.bays || [], smoke: c.smokes || (c.smoke ? [c.smoke] : []), garageX: c.garageX };
  }

  art.building = function (def) { return px.cache('bld:' + def.id, () => build(def)); };
  /* which tile column (relative to the building's left edge) holds the door — needed before sprites exist */
  art.buildingDoorTile = function (def) {
    if (def.doorTile != null) return def.doorTile;
    const S = STYLES[def.style] || STYLES.shopfront;
    if (S.ground === 'dock' || S.ground === 'bays' || S.ground === 'motel') return art.building(def).doorTile;
    return Math.floor((def.w - 1) / 2);
  };
})();
