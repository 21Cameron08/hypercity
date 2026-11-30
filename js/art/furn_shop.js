/* HYPERCITY — commercial fixtures: shops, food service, nightlife, casino, cinema, street market, auto retail.
   Every kind registers through HC.art.defFurn (see js/art/furn.js). Three-quarter view: each object shows its
   top surface and its south face; light comes from the top-left. o.v may be an int or a variant name. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, P = px.PAL, D = HC.art.defFurn;
  const R = px.rect, X = px.pix, HL = px.hline, VL = px.vline, sh = px.shade, mix = px.mix, rnd = HC.rand01;
  const SH = 'rgba(12,8,24,0.34)';
  const STEEL = '#aab2c0', STEELD = '#6f7889', DARK = '#23212e', CHROME = '#d6dde6';

  /* ---------- shared helpers ---------- */
  const vi = (o, list) => { const v = o.v; if (typeof v === 'string') { const i = list.indexOf(v); return i < 0 ? 0 : i; } return (((v | 0) % list.length) + list.length) % list.length; };
  const vn = (o, list) => list[vi(o, list)];
  const pk = (arr, a, b) => arr[Math.floor(rnd(a, b, 91) * arr.length) % arr.length];
  const gsh = (g, x, w, H) => R(g, x, H - 1, w, 1, SH);
  /* 3/4 block. front face rows [by-z, by), top face rows [by-z-dp, by-z) */
  function block(g, x, by, w, dp, z, col, top, ol) {
    ol = ol || sh(col, -0.55); top = top || sh(col, 0.25);
    R(g, x, by - z - dp, w, z + dp, ol);
    if (dp > 1) R(g, x + 1, by - z - dp + 1, w - 2, dp - 1, top);
    R(g, x + 1, by - z, w - 2, z - 1, col);
    HL(g, x + 1, by - z, w - 2, sh(col, 0.16));
    if (z > 4) HL(g, x + 1, by - 2, w - 2, sh(col, -0.22));
  }
  function post(g, x, y, h, col, w) { w = w || 2; R(g, x, y, w, h, col); VL(g, x, y, h, sh(col, 0.3)); if (w > 1) VL(g, x + w - 1, y, h, sh(col, -0.3)); }
  /* glass sheen over whatever is already drawn */
  function glass(g, x, y, w, h) {
    R(g, x, y, w, h, 'rgba(150,205,235,0.18)'); g.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < h; i++) { const xx = x + w - 3 - i; if (xx >= x) g.fillRect(xx, y + i, 1, 1); if (xx - 3 >= x && i % 2 === 0) g.fillRect(xx - 3, y + i, 1, 1); }
  }
  /* draw via an irregular-shape painter then add a 1px dark outline inside the same canvas */
  function outlined(g, W, H, col, fn) { const t = px.sprite(W, H, fn); g.drawImage(px.outline(t, col, false), 0, 0); }
  function mirrored(g, W, fn) { g.save(); g.translate(W, 0); g.scale(-1, 1); fn(); g.restore(); }
  const wash = (g, x, y, w, h, hex, a) => R(g, x, y, w, h, px.rgba(hex, a));

  /* tiny goods. item() paints one product with its bottom on row yb-1 and returns the x advance */
  const MINW = { bottle: 2, can: 2, jar: 3, box: 3, bag: 3, book: 2, record: 1, fold: 5, shoe: 5, round: 3, loaf: 5, gadget: 4, tool: 2, toy: 3, card: 2, filter: 3, disc: 4, hat: 5 };
  function item(g, st, x, yb, hm, c, r) {
    switch (st) {
      case 'bottle': { const ih = Math.max(4, hm - (r < 0.3 ? 1 : 0)); R(g, x, yb - ih + 2, 2, ih - 2, c); X(g, x, yb - ih + 2, sh(c, 0.4)); R(g, x, yb - ih, 1, 2, sh(c, 0.2)); X(g, x, yb - ih, r > 0.5 ? P.gold : P.redD); if (ih > 5) HL(g, x, yb - 3, 2, P.cream); return 3; }
      case 'can': { R(g, x, yb - 3, 2, 3, c); HL(g, x, yb - 3, 2, P.silver); X(g, x, yb - 2, sh(c, 0.35)); return 3; }
      case 'jar': { const ih = Math.min(hm, 4 + (r > 0.6 ? 1 : 0)); R(g, x, yb - ih, 3, ih, c); HL(g, x, yb - ih, 3, r > 0.4 ? P.goldD : P.redD); X(g, x, yb - ih + 1, sh(c, 0.45)); X(g, x + 1, yb - 2, P.cream); return 4; }
      case 'box': { const iw = 2 + (r > 0.55 ? 1 : 0), ih = Math.max(3, hm - Math.floor(r * 3)); R(g, x, yb - ih, iw, ih, c); HL(g, x, yb - ih, iw, sh(c, 0.32)); VL(g, x + iw - 1, yb - ih + 1, ih - 1, sh(c, -0.25)); if (ih > 3) X(g, x, yb - ih + 2, P.cream); return iw + 1; }
      case 'bag': { const ih = Math.min(hm, 5); R(g, x, yb - ih, 3, ih, c); HL(g, x, yb - ih, 3, sh(c, 0.5)); X(g, x + 1, yb - ih + 2, P.cream); X(g, x + 2, yb - 1, sh(c, -0.3)); return 4; }
      case 'book': { const iw = 1 + (r > 0.6 ? 1 : 0), ih = Math.max(4, hm - Math.floor(r * 2.2)); R(g, x, yb - ih, iw, ih, c); X(g, x, yb - ih + 1, P.gold); if (iw > 1) VL(g, x + 1, yb - ih, ih, sh(c, -0.28)); return iw; }
      case 'record': { R(g, x, yb - hm, 1, hm, c); return r > 0.72 ? 2 : 1; }
      case 'fold': { const n = Math.min(Math.floor(hm / 2), 2 + (r > 0.5 ? 1 : 0)); for (let i = 0; i < n; i++) { const cc = i % 2 ? sh(c, 0.18) : c; R(g, x, yb - 2 - i * 2, 5, 2, cc); HL(g, x, yb - 1 - i * 2, 5, sh(cc, -0.3)); X(g, x, yb - 2 - i * 2, sh(cc, 0.3)); } return 6; }
      case 'shoe': { HL(g, x, yb - 1, 5, P.white); R(g, x, yb - 3, 3, 2, c); R(g, x + 3, yb - 2, 2, 1, c); X(g, x + 2, yb - 3, sh(c, 0.4)); X(g, x, yb - 3, sh(c, -0.3)); return 6; }
      case 'round': { R(g, x, yb - 2, 3, 2, c); X(g, x + 1, yb - 3, c); X(g, x, yb - 2, sh(c, 0.45)); X(g, x + 2, yb - 1, sh(c, -0.3)); return 3; }
      case 'loaf': { R(g, x, yb - 3, 5, 3, c); HL(g, x + 1, yb - 4, 3, sh(c, 0.12)); X(g, x + 1, yb - 3, sh(c, 0.4)); X(g, x + 3, yb - 3, sh(c, 0.4)); HL(g, x, yb - 1, 5, sh(c, -0.3)); return 6; }
      case 'gadget': { const ih = Math.min(hm, 5); R(g, x, yb - ih, 4, ih, c); R(g, x + 1, yb - ih + 1, 2, Math.max(1, ih - 3), r > 0.5 ? P.glassL : P.cyan); X(g, x + 3, yb - 1, P.neonRed); return 5; }
      case 'tool': { R(g, x, yb - 3, 1, 3, c); R(g, x, yb - hm, 1, hm - 3, P.silver); X(g, x + 1, yb - hm, P.steel); return 3; }
      case 'toy': {
        if (r < 0.35) { R(g, x, yb - 3, 3, 3, c); HL(g, x, yb - 2, 3, P.white); X(g, x, yb - 3, sh(c, 0.4)); return 4; }
        if (r < 0.7) { R(g, x, yb - 3, 3, 3, P.tan); X(g, x, yb - 4, P.brown); X(g, x + 2, yb - 4, P.brown); X(g, x + 1, yb - 2, P.ink); X(g, x + 1, yb - 1, c); return 4; }
        return item(g, 'box', x, yb, hm, c, r * 0.9);
      }
      case 'card': { R(g, x, yb - 3, 2, 3, c); X(g, x + 1, yb - 3, P.white); X(g, x, yb - 1, sh(c, -0.3)); return 3; }
      case 'filter': { R(g, x, yb - 4, 3, 4, c); HL(g, x, yb - 4, 3, DARK); X(g, x, yb - 3, sh(c, 0.4)); HL(g, x, yb - 1, 3, sh(c, -0.3)); return 4; }
      case 'disc': { R(g, x, yb - 4, 4, 4, P.silver); R(g, x + 1, yb - 3, 2, 2, STEELD); X(g, x + 1, yb - 3, DARK); return 5; }
      case 'hat': { HL(g, x, yb - 1, 5, sh(c, -0.25)); R(g, x + 1, yb - 3, 3, 2, c); X(g, x + 1, yb - 3, sh(c, 0.35)); return 6; }
    }
    return 3;
  }
  function row(g, x, yb, w, hm, pal, seed, st) {
    let cx = x, i = 0;
    while (i < 40) {
      const r = rnd(seed, i, 5), c = pal[Math.floor(rnd(seed, i, 9) * pal.length) % pal.length];
      const s2 = st === 'misc' ? ['box', 'jar', 'can', 'gadget'][Math.floor(r * 4) % 4] : st;
      if (cx + MINW[s2] > x + w) break;
      cx += item(g, s2, cx, yb, hm, c, r); i++;
    }
  }
  /* things lying on a surface, seen from above (display cases / tables). x,y = top-left of a ~5x4 cell */
  function lay(g, k, x, y, r, c) {
    switch (k) {
      case 'jewelry':
        if (r < 0.4) { R(g, x + 1, y + 1, 2, 2, P.gold); X(g, x + 1, y, c); X(g, x + 1, y + 1, '#fff6d0'); }
        else if (r < 0.75) { X(g, x, y, P.gold); X(g, x + 1, y + 1, P.gold); X(g, x + 2, y + 2, c); X(g, x + 3, y + 1, P.gold); X(g, x + 4, y, P.gold); }
        else { HL(g, x, y + 1, 4, P.silver); X(g, x + 1, y + 1, c); X(g, x + 3, y + 1, P.white); }
        break;
      case 'watches': R(g, x + 1, y, 2, 4, r > 0.5 ? P.brownD : DARK); R(g, x, y + 1, 4, 2, r > 0.4 ? P.gold : P.silver); R(g, x + 1, y + 1, 2, 2, r > 0.7 ? P.navy : P.white); break;
      case 'phones': R(g, x, y, 3, 4, DARK); R(g, x, y, 3, 3, c); X(g, x, y, sh(c, 0.5)); break;
      case 'knives': px.line(g, x, y + 3, x + 3, y, P.silver); X(g, x + 3, y, P.white); R(g, x, y + 3, 2, 1, P.brown); break;
      case 'cards': R(g, x, y, 3, 4, P.white); R(g, x, y + 1, 3, 2, c); X(g, x + 1, y + 1, sh(c, 0.5)); break;
      case 'guns': R(g, x, y, 5, 2, DARK); HL(g, x, y, 5, STEELD); R(g, x, y + 2, 2, 2, r > 0.5 ? P.brown : '#16141d'); break;
      case 'clothes': R(g, x, y, 5, 4, c); HL(g, x, y + 2, 5, sh(c, -0.25)); HL(g, x, y, 5, sh(c, 0.3)); X(g, x + 2, y, sh(c, -0.3)); break;
      case 'laptops': R(g, x, y + 2, 5, 2, P.silver); HL(g, x + 1, y + 3, 3, STEELD); R(g, x, y - 1, 5, 3, DARK); R(g, x + 1, y, 3, 1, c); break;
      case 'sneakers': HL(g, x, y + 1, 5, P.white); HL(g, x, y, 4, c); X(g, x + 1, y, sh(c, 0.4)); HL(g, x, y + 3, 5, P.white); HL(g, x + 1, y + 2, 4, c); break;
    }
  }

  /* ================= RETAIL ================= */
  const FR = { metal: '#b4b9c6', wood: P.wood, white: '#dcd7cb', dark: '#4a4e62', red: '#a63a34' };
  const SHELF = {
    food: ['metal', ['box', 'can', 'box'], [P.red, P.amber, P.blue, P.green, P.cream, P.orange], P.green],
    snacks: ['metal', ['bag', 'bag', 'box'], [P.yellow, P.red, P.orange, P.purple, P.cyan, P.lime], P.orange],
    drinks: ['metal', ['bottle', 'can', 'bottle'], [P.red, P.green, P.orange, P.cyan, P.purple, P.amber], P.blue],
    produce: ['wood', ['round', 'round', 'round'], [P.red, P.orange, P.leaf, P.yellow, P.purple, P.lime], P.leaf],
    bread: ['wood', ['loaf', 'loaf', 'loaf'], [P.tan, P.woodL, '#e6c88a', '#b9824a'], P.cream],
    clothes: ['white', ['fold', 'fold', 'fold'], [P.blue, P.red, P.cream, P.navy, P.green, P.pink, P.concrete, P.amber], P.navy],
    shoes: ['white', ['shoe', 'shoe', 'shoe'], [P.red, '#f0f0f0', '#2a2833', P.blue, P.lime, P.orange], P.red],
    electronics: ['dark', ['gadget', 'gadget', 'box'], ['#2a2a36', '#3a3a4a', P.silver, '#1f2430', '#f0f0f0'], P.cyan],
    books: ['wood', ['book', 'book', 'book'], [P.redD, P.blueD, P.greenD, P.amber, P.purple, P.cream, P.teal, P.brown], P.brownD],
    toys: ['white', ['toy', 'box', 'toy'], [P.red, P.yellow, P.blue, P.pink, P.lime, P.cyan, P.orange], P.pink],
    tools: ['dark', ['tool', 'box', 'tool'], [P.red, P.yellow, P.orange, P.blue], P.amber],
    misc: ['metal', ['misc', 'jar', 'misc'], [P.red, P.teal, P.amber, P.purple, P.cream, P.blue, P.pink], P.purple],
    liquor: ['wood', ['bottle', 'bottle', 'bottle'], ['#7a4a1c', '#2f6b47', '#c9d0d8', '#8f2b3a', '#e8b830', '#2a2230'], P.redD],
    pharmacy: ['white', ['jar', 'box', 'box'], ['#f0f0f0', P.cyan, P.mint, P.blue, P.rose, '#f08a3a'], P.teal],
    import: ['red', ['jar', 'box', 'can'], [P.red, P.gold, P.green, P.cream, P.teal, P.magenta], P.gold],
    records: ['wood', ['record', 'record', 'record'], [P.red, P.amber, P.blue, P.pink, P.cream, P.teal, P.purple, '#2a2833', P.lime, P.orange], P.violet],
    cards: ['dark', ['card', 'box', 'card'], [P.red, P.blue, P.gold, P.purple, P.green, P.cyan], P.neonViolet],
    pawn: ['wood', ['gadget', 'jar', 'misc'], [P.goldD, '#3a3a4a', P.silver, P.redD, P.teal, P.brown], P.goldD],
    guns: ['dark', ['box', 'box', 'box'], ['#5a6b3a', '#8a6a48', '#3a3a45', P.amber, P.redD, '#6d7a5c'], '#5a6b3a'],
    parts: ['dark', ['box', 'filter', 'disc'], [P.blue, P.orange, P.yellow, '#f0f0f0', P.red], P.orange]
  };
  const SHELF_V = ['food', 'snacks', 'drinks', 'produce', 'bread', 'clothes', 'shoes', 'electronics', 'books', 'toys', 'tools', 'misc', 'liquor', 'pharmacy', 'import', 'records', 'cards', 'pawn', 'guns'];
  function shelfUnit(g, W, H, name, o) {
    const S = SHELF[name], fr = o.c || FR[S[0]], tiers = S[1], pal = S[2], hd = o.c2 || S[3];
    const by = H - 1, dp = 8, z = H - 2 - dp, fy = by - z, n = tiers.length, seed = HC.strHash(name) % 9973 + (o.tier || 0) * 31;
    block(g, 0, by, W, dp, z, fr);
    /* stock cartons on top */
    if (rnd(seed, 1, 2) > 0.3) { R(g, 4, fy - dp + 2, 8, 4, sh(P.tan, -0.5)); R(g, 5, fy - dp + 2, 6, 3, P.tan); HL(g, 5, fy - dp + 3, 6, sh(P.tan, 0.3)); }
    if (rnd(seed, 3, 4) > 0.5) { R(g, W - 11, fy - dp + 3, 6, 3, sh(pal[0], -0.5)); R(g, W - 10, fy - dp + 3, 4, 2, pal[0]); }
    R(g, 1, fy + 1, W - 2, 2, hd); HL(g, 1, fy + 2, W - 2, sh(hd, -0.25)); HL(g, 3, fy + 1, 6, sh(hd, 0.45));
    const iy = fy + 3, ih = z - 5, th = Math.floor(ih / n);
    R(g, 2, iy, W - 4, ih + 1, sh(fr, -0.66));
    for (let t = 0; t < n; t++) {
      const yb = iy + (t + 1) * th - 1;
      row(g, 2, yb, W - 4, th - 2, pal, seed + t * 17, tiers[t]);
      HL(g, 1, yb, W - 2, sh(fr, 0.12));
      for (let x = 4; x < W - 3; x += 7) X(g, x, yb, P.white);
    }
    gsh(g, 0, W, H);
  }
  D('shelf', { w: 2, d: 1, rise: 20, label: 'Shelf', variants: SHELF_V, draw(g, o, W, H) { shelfUnit(g, W, H, vn(o, SHELF_V), o); } });
  D('parts_shelf', { w: 2, d: 1, rise: 20, label: 'Parts shelf', draw(g, o, W, H) { shelfUnit(g, W, H, 'parts', o); } });

  const WALLG = ['jars', 'bottles', 'boxes', 'shoes', 'hats'];
  D('shelf_wall_goods', {
    w: 2, wall: true, rise: 18, label: 'Wall shelf', variants: WALLG,
    draw(g, o, W, H) {
      const k = vn(o, WALLG), wood = o.c || P.wood;
      const st = { jars: 'jar', bottles: 'bottle', boxes: 'box', shoes: 'shoe', hats: 'hat' }[k];
      const pal = { jars: [P.amber, P.red, P.green, P.cream, P.orange], bottles: SHELF.liquor[2], boxes: SHELF.food[2], shoes: SHELF.shoes[2], hats: [P.navy, P.red, P.tan, '#2a2833', P.green] }[k];
      for (let t = 0; t < 2; t++) {
        const yb = 7 + t * 9;
        row(g, 2, yb, W - 4, 6, pal, 40 + t * 7 + vi(o, WALLG) * 3, st);
        R(g, 0, yb, W, 2, sh(wood, -0.5)); HL(g, 1, yb, W - 2, sh(wood, 0.2));
        X(g, 3, yb + 2, sh(wood, -0.5)); X(g, W - 4, yb + 2, sh(wood, -0.5));
      }
    }
  });

  const GARMV = ['mixed', 'denim', 'pastel', 'neutral', 'warm'];
  const GARM = [[P.red, P.blue, P.amber, P.green, P.pink, P.cream, P.purple], ['#2b3550', '#3d4f7a', '#22202c', '#4a4e62', '#5a6b8a'], [P.rose, P.mint, '#f3e3b3', '#c6b8f0', P.sky], ['#1d1b26', '#c9a878', '#f0ece2', '#6b4a34', '#8a8a90'], [P.red, P.redD, P.orange, P.magenta, P.amber]];
  D('rack_clothes', {
    w: 2, d: 1, rise: 14, label: 'Clothes rack', variants: GARMV,
    draw(g, o, W, H) {
      const vv = vi(o, GARMV), pal = GARM[vv];
      R(g, 0, H - 3, 6, 2, STEELD); HL(g, 0, H - 3, 6, STEEL); R(g, W - 6, H - 3, 6, 2, STEELD); HL(g, W - 6, H - 3, 6, STEEL);
      post(g, 2, 3, H - 6, STEEL, 2); post(g, W - 4, 3, H - 6, STEEL, 2);
      HL(g, 2, 3, W - 4, sh(STEEL, -0.45)); HL(g, 2, 4, W - 4, CHROME); HL(g, 2, 5, W - 4, STEELD);
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 4, c = pk(pal, i, vv + 3), r = rnd(i, vv, 17), ol = sh(c, -0.55), hi = sh(c, 0.3), lo = sh(c, -0.25);
        const kind = r < 0.34 ? 'tee' : r < 0.6 ? 'coat' : r < 0.82 ? 'dress' : 'pants', L = kind === 'tee' ? 11 : kind === 'coat' ? 17 : kind === 'dress' ? 15 : 16, sl = kind === 'tee' ? 4 : kind === 'coat' ? 9 : 0;
        X(g, x + 2, 3, '#16141d'); X(g, x + 3, 4, '#16141d'); HL(g, x + 1, 6, 4, '#16141d');
        if (kind === 'pants') { R(g, x, 7, 6, L, ol); R(g, x + 1, 7, 4, L - 1, c); VL(g, x + 1, 7, L - 1, hi); VL(g, x + 3, 10, L - 4, lo); HL(g, x + 1, 7, 4, P.goldD); HL(g, x + 1, 8, 4, lo); continue; }
        R(g, x, 7, 6, sl || 2, ol); R(g, x, 7, 5, L, ol);
        if (kind === 'dress') R(g, x, 7 + L - 5, 7, 5, ol);
        R(g, x + 1, 7, 4, L - 1, c); if (sl) { R(g, x, 8, 1, sl - 2, lo); R(g, x + 5, 8, 1, sl - 2, lo); }
        if (kind === 'dress') { R(g, x + 1, 7 + L - 5, 5, 4, c); HL(g, x + 1, 7 + L - 6, 4, lo); VL(g, x + 5, 7 + L - 5, 4, lo); }
        VL(g, x + 1, 7, L - 1, hi); VL(g, x + 4, 8, L - 2, lo); HL(g, x + 2, 7, 2, ol);
        if (kind === 'coat') { VL(g, x + 3, 9, L - 4, ol); X(g, x + 2, 11, P.gold); X(g, x + 2, 14, P.gold); }
        if (kind === 'tee' && r < 0.2) R(g, x + 2, 10, 2, 2, '#f6f2ea');
        if (rnd(i, 3, vv) > 0.55) X(g, x + 4, 7 + L - 2, '#f6f2ea');
      }
      gsh(g, 2, W - 4, H);
    }
  });
  D('mannequin', {
    w: 1, d: 1, rise: 12, label: 'Mannequin', variants: ['torso', 'full'],
    draw(g, o, W, H) {
      const c = o.c || P.blue, c2 = o.c2 || '#2b3550', full = vi(o, ['torso', 'full']) === 1, sk = '#e6dccb';
      outlined(g, W, H, sh(c, -0.6), (t) => {
        px.ellipse(t, 8, H - 3, 4.5, 1.6, STEELD); HL(t, 5, H - 4, 5, STEEL);
        if (full) { R(t, 5, 18, 3, 7, c2); R(t, 9, 18, 3, 7, c2); VL(t, 5, 18, 7, sh(c2, 0.25)); VL(t, 11, 18, 7, sh(c2, -0.3)); R(t, 5, 24, 3, 1, sk); R(t, 9, 24, 3, 1, sk); }
        else R(t, 7, 18, 2, 7, STEEL);
        R(t, 4, 9, 9, 3, c); R(t, 5, 12, 7, 6, c); R(t, 3, 10, 1, 6, c); R(t, 13, 10, 1, 6, c);
        VL(t, 5, 10, 8, sh(c, 0.28)); VL(t, 11, 10, 8, sh(c, -0.25)); HL(t, 5, 17, 7, sh(c, -0.3)); X(t, 3, 16, sk); X(t, 13, 16, sk);
        R(t, 8, 9, 1, 3, sh(c, -0.3));
        R(t, 7, 7, 3, 2, sh(sk, -0.15)); px.ellipse(t, 8.5, 4.5, 2.6, 3, sk); VL(t, 10, 3, 4, sh(sk, -0.18)); X(t, 7, 3, '#fffaf0');
      });
      gsh(g, 4, 9, H);
    }
  });

  /* glass-topped jewellery style case */
  const DG = ['jewelry', 'watches', 'phones', 'knives', 'cards'];
  const DGFELT = { jewelry: '#1f2a52', watches: '#17151f', phones: '#e4e2dc', knives: '#6e1f2a', cards: '#1f4a35', guns: '#5c1a22' };
  function glassTop(g, W, H, k, base, seed) {
    const by = H - 1, z = 11, dp = H - 1 - z, fy = by - z, felt = DGFELT[k];
    block(g, 0, by, W, dp, z, base);
    R(g, 1, fy - dp + 1, W - 2, dp - 1, CHROME); R(g, 2, fy - dp + 2, W - 4, dp - 3, felt);
    const gems = [P.cyan, P.red, P.neonLime, P.violet, P.white], scr = [P.cyan, P.sky, P.pink, P.amber, P.mint], cc = [P.red, P.blue, P.gold, P.purple, P.green];
    for (let cx = 3, i = 0; cx < W - 7; cx += 6, i++) {
      const r = rnd(seed, i, 3), c = k === 'jewelry' ? pk(gems, i, seed) : k === 'phones' ? pk(scr, i, seed) : pk(cc, i, seed);
      lay(g, k, cx, fy - dp + 2 + (i % 2), r, c);
    }
    glass(g, 2, fy - dp + 2, W - 4, dp - 3);
    HL(g, 1, fy, W - 2, CHROME);
    R(g, 2, fy + 1, W - 4, 4, sh(felt, -0.25)); for (let x = 4; x < W - 4; x += 5) X(g, x, fy + 3, rnd(x, seed, 8) > 0.5 ? P.gold : P.silver);
    glass(g, 2, fy + 1, W - 4, 4); HL(g, 1, fy + 5, W - 2, CHROME);
    R(g, 3, fy + 7, W - 6, 2, sh(base, -0.2)); HL(g, 3, fy + 7, W - 6, sh(base, 0.2));
    gsh(g, 0, W, H);
  }
  function glassTopGlow(g, W, H, seed) {
    const z = 11, dp = H - 1 - z, fy = H - 1 - z;
    wash(g, 2, fy - dp + 2, W - 4, 1, '#fff6dc', 0.7); wash(g, 2, fy + 1, W - 4, 1, '#fff6dc', 0.6);
    for (let cx = 4, i = 0; cx < W - 5; cx += 6, i++) X(g, cx + (i % 2), fy - dp + 3 + (i % 3), 'rgba(255,255,255,0.85)');
  }
  D('display_glass', {
    w: 2, d: 1, rise: 4, label: 'Display case', variants: DG, light: { x: 16, y: 6, r: 12, c: '#fff0d0' },
    draw(g, o, W, H) { glassTop(g, W, H, vn(o, DG), o.c || '#5a3d2e', 11 + vi(o, DG)); }, glow(g, o, W, H) { glassTopGlow(g, W, H); }
  });
  D('gun_case', {
    w: 2, d: 1, rise: 4, label: 'Gun case', light: { x: 16, y: 6, r: 10, c: '#ffe8d0' },
    draw(g, o, W, H) { glassTop(g, W, H, 'guns', o.c || '#3f4354', 77); R(g, W / 2 - 1, H - 8, 3, 3, P.goldD); X(g, W / 2, H - 7, DARK); }, glow(g, o, W, H) { glassTopGlow(g, W, H); }
  });

  function table(g, x, by, w, dp, z, col, o) {
    o = o || {}; const leg = o.leg || sh(col, -0.35), ty = by - z - dp;
    R(g, x + 2, by - 1, 3, 1, SH); R(g, x + w - 5, by - 1, 3, 1, SH);
    post(g, x + 2, by - z + 2, z - 3, leg); post(g, x + w - 4, by - z + 2, z - 3, leg);
    R(g, x, ty, w, dp + 3, sh(col, -0.55)); R(g, x + 1, ty + 1, w - 2, dp - 1, col); HL(g, x + 1, ty + 1, w - 2, sh(col, 0.25));
    R(g, x + 1, ty + dp, w - 2, 2, sh(col, -0.2)); HL(g, x + 1, ty + dp, w - 2, o.edge || sh(col, 0.1));
  }
  const DT = ['clothes', 'phones', 'laptops', 'sneakers'];
  D('display_table', {
    w: 2, d: 1, rise: 4, label: 'Display table', variants: DT,
    draw(g, o, W, H) {
      const k = vn(o, DT), col = o.c || (k === 'clothes' ? P.woodL : k === 'sneakers' ? '#e4e2dc' : '#eceae4');
      table(g, 0, H - 1, W, 9, 9, col);
      const pal = k === 'clothes' ? SHELF.clothes[2] : k === 'sneakers' ? SHELF.shoes[2] : [P.cyan, P.sky, P.pink, P.mint, P.amber];
      for (let j = 0; j < 2; j++) for (let cx = 2 + j * 2, i = 0; cx < W - 7; cx += 7, i++) { const cc = pk(pal, i + j * 5, 6); if (k === 'sneakers') { R(g, cx, H - 15 + j * 4, 6, 1, 'rgba(12,8,24,0.25)'); item(g, 'shoe', cx, H - 15 + j * 4, 3, cc, 0); } else lay(g, k, cx, H - 18 + j * 4 + (k === 'laptops' ? 1 : 0), rnd(i, j, 4), cc); }
    },
    glow(g, o, W, H) { const k = vn(o, DT); if (k !== 'phones' && k !== 'laptops') return; for (let j = 0; j < 2; j++) for (let cx = 2 + j * 2; cx < W - 7; cx += 7) k === 'phones' ? wash(g, cx, H - 18 + j * 4, 3, 3, '#bfeaff', 0.7) : wash(g, cx + 1, H - 17 + j * 4, 3, 1, '#bfeaff', 0.8); }
  });

  /* counters */
  function counter(g, x, by, w, col, top, o) {
    o = o || {}; const z = o.z || 11, dp = o.dp || 10;
    block(g, x, by, w, dp, z, col, top);
    HL(g, x + 1, by - z - dp + 1, w - 2, sh(top, 0.3));
    R(g, x + 1, by - 3, w - 2, 2, sh(col, -0.42));
    for (let px0 = x; px0 < x + w; px0 += 16) {
      const pw = Math.min(16, x + w - px0);
      px.frame(g, px0 + 2, by - z + 2, pw - 4, z - 6, sh(col, -0.25)); HL(g, px0 + 3, by - z + 3, pw - 6, sh(col, 0.18));
      if (px0 > x) VL(g, px0, by - z + 1, z - 2, sh(col, -0.4));
    }
  }
  D('counter', {
    w: 2, d: 1, rise: 6, scalable: true, label: 'Counter',
    draw(g, o, W, H) { counter(g, 0, H - 1, W, o.c || '#8a5a3c', o.c2 || '#d8cdb8'); gsh(g, 0, W, H); }
  });
  D('register', {
    w: 1, d: 1, rise: 12, label: 'Register', light: { x: 7, y: 8, r: 7, c: '#7dffb0' },
    draw(g, o, W, H) {
      counter(g, 0, H - 1, W, o.c || '#8a5a3c', o.c2 || '#d8cdb8'); gsh(g, 0, W, H);
      R(g, 2, 9, 10, 6, '#16141d'); R(g, 3, 10, 8, 4, '#4a4e62'); HL(g, 3, 10, 8, '#6b7088'); HL(g, 4, 13, 6, DARK);           // cash drawer
      R(g, 3, 3, 8, 7, '#16141d'); R(g, 4, 4, 6, 3, '#123a2a'); HL(g, 5, 5, 3, '#7dffb0'); R(g, 4, 8, 6, 1, '#8a90a8'); X(g, 5, 8, P.red); X(g, 9, 8, P.amber); // till + screen + keys
      R(g, 12, 9, 3, 5, '#16141d'); R(g, 13, 10, 1, 2, P.cyan); X(g, 13, 13, STEEL);                                         // card reader
    },
    glow(g) { HL(g, 5, 5, 3, '#7dffb0'); wash(g, 4, 4, 6, 3, '#7dffb0', 0.3); R(g, 13, 10, 1, 2, P.cyan); }
  });

  /* upright drinks cooler */
  D('fridge_case', {
    w: 2, d: 1, rise: 22, label: 'Drinks cooler', light: { x: 16, y: 22, r: 24, c: '#bfe8ff' },
    draw(g, o, W, H) {
      const body = '#d5d9e2', by = H - 1, dp = 7, z = H - 2 - dp, fy = by - z, hd = o.c || P.blue;
      block(g, 0, by, W, dp, z, body);
      R(g, 1, fy + 1, W - 2, 6, hd); HL(g, 1, fy + 1, W - 2, sh(hd, 0.35)); px.textC(g, 'COLD', W / 2, fy + 2, P.white);
      R(g, 1, by - 5, W - 2, 4, '#3d4152'); for (let x = 3; x < W - 3; x += 2) VL(g, x, by - 4, 2, '#1b1a26');
      for (let d = 0; d < 2; d++) {
        const dx = 2 + d * 14, dy = fy + 8, dh = z - 15;
        R(g, dx, dy, 14, dh, '#3d4760'); R(g, dx + 1, dy + 1, 12, dh - 2, '#1c2a44');
        for (let t = 0; t < 4; t++) { const yb = dy + 1 + Math.round(((t + 1) * (dh - 2)) / 4) - 1; row(g, dx + 1, yb, 12, 4, SHELF.drinks[2], 300 + d * 9 + t * 5, t % 2 ? 'can' : 'bottle'); HL(g, dx + 1, yb, 12, '#8fa6c4'); }
        glass(g, dx + 1, dy + 1, 12, dh - 2); VL(g, d ? dx + 1 : dx + 12, dy + 5, 7, CHROME);
      }
      gsh(g, 0, W, H);
    },
    glow(g, o, W, H) {
      const fy = H - 1 - (H - 2 - 7);
      for (let d = 0; d < 2; d++) { wash(g, 3 + d * 14, fy + 9, 12, H - 2 - 7 - 17, '#c8f0ff', 0.32); wash(g, 3 + d * 14, fy + 9, 12, 1, '#f0fbff', 0.95); }
      px.textC(g, 'COLD', W / 2, fy + 2, 'rgba(255,255,255,0.8)');
    }
  });
  D('freezer_chest', {
    w: 2, d: 1, rise: 2, label: 'Chest freezer',
    draw(g, o, W, H) {
      const by = H - 1, z = 10, dp = H - 1 - z, fy = by - z, c = o.c || P.blue;
      block(g, 0, by, W, dp, z, '#e2e4ea');
      R(g, 2, fy - dp + 2, W - 4, dp - 3, '#a9cfe6');
      const pal = [P.red, P.amber, P.green, P.pink, '#f0f0f0', P.purple];
      for (let j = 0; j < 2; j++) for (let x = 3; x < W - 5; x += 4) { const cc = pk(pal, x, j + 60); R(g, x, fy - dp + 2 + j * 3, 3, 2, cc); X(g, x, fy - dp + 2 + j * 3, sh(cc, 0.4)); }
      glass(g, 2, fy - dp + 2, W - 4, dp - 3); VL(g, W / 2, fy - dp + 1, dp - 1, CHROME); HL(g, 1, fy - dp + 1, W - 2, CHROME);
      R(g, 1, fy + 3, W - 2, 2, c); HL(g, 1, fy + 3, W - 2, sh(c, 0.35)); X(g, 4, fy + 6, c); X(g, 5, fy + 7, c); X(g, 3, fy + 7, c); X(g, 4, fy + 8, c);
      for (let x = W - 10; x < W - 3; x += 2) X(g, x, fy + 7, STEELD);
      gsh(g, 0, W, H);
    }
  });

  const PB = ['apples', 'citrus', 'greens', 'roots', 'tropical', 'mixed'];
  const PBP = { apples: [[P.red, '#b8322f', P.lime], [P.lime, '#8fc24a', P.red]], citrus: [[P.orange, '#f09a3a'], [P.yellow, '#e8c94a', P.lime]], greens: [[P.leaf, P.greenD, P.lime], [P.green, P.lime, '#7a3a8a']], roots: [['#b98a5a', '#a67444', '#c9a070'], [P.orange, '#d9702a']], tropical: [[P.yellow, '#e8c94a'], ['#d98a3a', P.orange, P.leaf]], mixed: [[P.red, P.orange, P.yellow], [P.leaf, P.purple, P.lime]] };
  D('produce_bin', {
    w: 2, d: 1, rise: 4, label: 'Produce bin', variants: PB,
    draw(g, o, W, H) {
      const k = vn(o, PB), wood = o.c || P.wood, by = H - 1, z = 8, dp = H - 1 - z, fy = by - z;
      block(g, 0, by, W, dp, z, wood);
      for (let s = 0; s < 2; s++) {
        const pal = PBP[k][s], x0 = 2 + s * 15, w = 13;
        R(g, x0, fy - dp + 2, w, dp - 2, sh(pal[0], -0.5));
        for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
          const xx = x0 + i * 3 - (j % 2) + 1, yy = fy - dp + 4 + j * 2 + (j === 3 ? 0 : 0), c = pk(pal, i + s * 9, j + vi(o, PB) * 7);
          if (xx < x0 || xx + 2 >= x0 + w) continue;
          if (k === 'greens') { R(g, xx, yy - 1, 3, 2, c); X(g, xx + 1, yy - 2, sh(c, 0.35)); X(g, xx, yy, sh(c, -0.3)); }
          else if (k === 'tropical' && s === 0) { HL(g, xx, yy - 1, 3, c); X(g, xx, yy - 2, c); X(g, xx + 2, yy, sh(c, -0.25)); }
          else item(g, 'round', xx, yy + 1, 3, c, 0.5);
        }
      }
      VL(g, W / 2 - 1, fy - dp + 1, dp - 1, sh(wood, -0.35)); VL(g, W / 2, fy - dp + 1, dp - 1, sh(wood, 0.2));
      HL(g, 1, fy + 3, W - 2, sh(wood, -0.3)); HL(g, 1, fy + 5, W - 2, sh(wood, -0.3));
      R(g, 4, fy + 1, 7, 5, '#22202c'); HL(g, 5, fy + 2, 4, P.white); HL(g, 5, fy + 4, 3, P.amber);
      R(g, W - 11, fy + 1, 7, 5, '#22202c'); HL(g, W - 10, fy + 2, 5, P.white); HL(g, W - 10, fy + 4, 2, P.amber);
      gsh(g, 0, W, H);
    }
  });

  /* glass-fronted serving case shared by bakery / pastry / deli */
  function serveCase(g, W, H, base, trim, inner, itemFn) {
    const by = H - 1, z = 15, dp = H - 1 - z, fy = by - z;
    block(g, 0, by, W, dp, z, base);
    R(g, 1, fy - dp + 1, W - 2, dp - 1, CHROME); R(g, 2, fy - dp + 2, W - 4, dp - 3, inner);
    itemFn(g, 3, fy - 1, W - 6, 0); glass(g, 2, fy - dp + 2, W - 4, dp - 3);
    R(g, 1, fy, W - 2, 9, CHROME); R(g, 2, fy + 1, W - 4, 7, sh(inner, -0.3));
    itemFn(g, 3, fy + 4, W - 6, 1); HL(g, 2, fy + 4, W - 4, mix(inner, '#ffffff', 0.4)); itemFn(g, 3, fy + 8, W - 6, 2);
    glass(g, 2, fy + 1, W - 4, 7);
    R(g, 1, fy + 10, W - 2, 2, trim); HL(g, 1, fy + 10, W - 2, sh(trim, 0.3));
    gsh(g, 0, W, H);
  }
  function serveGlow(g, W, H, hex) { const fy = H - 1 - 15, dp = H - 16; wash(g, 2, fy - dp + 2, W - 4, dp - 3, hex, 0.22); wash(g, 2, fy + 1, W - 4, 7, hex, 0.3); wash(g, 2, fy + 1, W - 4, 1, '#ffffff', 0.8); }
  const cake = (g, x, yb, c, c2) => { R(g, x, yb - 3, 4, 3, c); HL(g, x, yb - 3, 4, c2); X(g, x + 1, yb - 4, P.red); HL(g, x, yb - 1, 4, sh(c, -0.25)); };
  D('bakery_case', {
    w: 2, d: 1, rise: 8, label: 'Bakery case', light: { x: 16, y: 12, r: 16, c: '#ffd9a0' },
    draw(g, o, W, H) { serveCase(g, W, H, o.c || P.wood, P.cream, '#5a4030', (g2, x, yb, w, t) => row(g2, x, yb, w, 4, [P.tan, P.woodL, '#e6c88a', '#b9824a', '#d9a860'], 20 + t * 3, t === 2 ? 'round' : 'loaf')); },
    glow(g, o, W, H) { serveGlow(g, W, H, '#ffd9a0'); }
  });
  D('pastry_case', {
    w: 2, d: 1, rise: 8, label: 'Pastry case', light: { x: 16, y: 12, r: 16, c: '#ffe6f0' },
    draw(g, o, W, H) {
      const cols = [[P.rose, '#fff6f0'], ['#6b4226', '#f3e3b3'], ['#fff6f0', P.pink], [P.amber, '#fff6f0'], [P.mint, '#6b4226'], ['#c6b8f0', '#fff6f0']];
      serveCase(g, W, H, o.c || '#eceae4', o.c2 || P.pink, '#f6eee0', (g2, x, yb, w, t) => { for (let cx = x + (t % 2), i = 0; cx + 4 <= x + w; cx += 5, i++) { const c = pk(cols, i, t + 30); cake(g2, cx, yb, c[0], c[1]); } });
    },
    glow(g, o, W, H) { serveGlow(g, W, H, '#fff0f4'); }
  });
  const DELI = ['meat', 'fish', 'cheese'];
  D('deli_case', {
    w: 2, d: 1, rise: 8, label: 'Deli case', variants: DELI, light: { x: 16, y: 12, r: 16, c: '#eaf6ff' },
    draw(g, o, W, H) {
      const k = vn(o, DELI);
      const pal = { meat: ['#c8413f', '#e07a80', '#a8323a', '#f0a0a8', '#8f2b3a'], fish: ['#9fb6cc', '#c9d6e2', '#f0957a', '#7f98b4', '#f6b8a0'], cheese: ['#f0c84a', '#f6dc7a', '#e8a83a', '#fff0c0', '#f08a3a'] }[k];
      serveCase(g, W, H, '#dfe2e8', o.c || (k === 'meat' ? P.red : k === 'fish' ? P.blue : P.amber), k === 'fish' ? '#d6eaf6' : '#e9e4da', (g2, x, yb, w, t) => {
        for (let cx = x + (t % 2), i = 0; cx + 5 <= x + w; cx += 6, i++) {
          const c = pk(pal, i, t + 50 + vi(o, DELI));
          if (k === 'fish') { R(g2, cx, yb - 2, 4, 2, c); X(g2, cx + 4, yb - 3, c); X(g2, cx + 4, yb - 1, c); X(g2, cx, yb - 2, DARK); HL(g2, cx + 1, yb - 2, 2, sh(c, 0.4)); }
          else if (k === 'cheese') { R(g2, cx, yb - 3, 5, 3, c); HL(g2, cx + 1, yb - 3, 4, sh(c, 0.4)); X(g2, cx + 2, yb - 2, sh(c, -0.3)); X(g2, cx + 4, yb - 1, sh(c, -0.3)); }
          else { R(g2, cx, yb - 2, 5, 2, c); HL(g2, cx, yb - 3, 4, sh(c, 0.3)); X(g2, cx + 1, yb - 2, '#fff0f0'); X(g2, cx + 3, yb - 1, '#fff0f0'); }
        }
      });
    },
    glow(g, o, W, H) { serveGlow(g, W, H, '#eaf6ff'); }
  });
  D('bread_rack', {
    w: 1, d: 1, rise: 18, label: 'Bread rack',
    draw(g, o, W, H) {
      const wood = o.c || P.wood;
      for (let i = 0; i < 4; i++) { const c = [P.tan, '#e6c88a', P.woodL][i % 3]; R(g, 3 + i * 3, 0, 2, 8, sh(c, -0.45)); R(g, 3 + i * 3, 0, 1, 7, c); X(g, 3 + i * 3, 2, sh(c, 0.4)); X(g, 3 + i * 3, 5, sh(c, 0.4)); }
      R(g, 2, 6, 12, 3, sh(wood, -0.2)); HL(g, 2, 6, 12, sh(wood, 0.2));
      post(g, 1, 4, H - 6, wood); post(g, 13, 4, H - 6, wood);
      for (let t = 0; t < 4; t++) { const yb = 15 + t * 6; R(g, 3, yb - 5, 10, 5, sh(wood, -0.62)); row(g, 3, yb, 10, 4, [P.tan, '#e6c88a', '#b9824a', P.woodL], 70 + t, 'loaf'); R(g, 1, yb, 14, 2, sh(wood, -0.3)); HL(g, 1, yb, 14, sh(wood, 0.15)); }
      gsh(g, 1, 14, H);
    }
  });
  const FLW = ['roses', 'tulips', 'sunflowers', 'lilies', 'lavender', 'mixed'];
  D('flower_bucket', {
    w: 1, d: 1, rise: 8, label: 'Flowers', variants: FLW,
    draw(g, o, W, H) {
      const k = vn(o, FLW), b = o.c || STEEL;
      const pal = { roses: [P.red, P.rose, '#b8322f'], tulips: [P.red, P.yellow, P.pink, P.orange, P.purple], sunflowers: [P.yellow, P.amber], lilies: ['#fff6f0', '#f6e6ee'], lavender: [P.violet, P.purple], mixed: [P.red, P.yellow, P.pink, '#fff6f0', P.violet, P.orange] }[k];
      for (let i = 0; i < 7; i++) px.line(g, 4 + i * 1.3, 15, 2 + i * 2, 6 + (i % 3), i % 2 ? P.greenD : P.green);
      for (let i = 0; i < 12; i++) {
        const x = 1 + Math.floor(rnd(i, 3, vi(o, FLW)) * 12), y = 1 + Math.floor(rnd(i, 5, 9) * 9), c = pk(pal, i, 21);
        if (k === 'lavender') { VL(g, x + 1, y, 5, c); X(g, x + 1, y, sh(c, 0.4)); X(g, x, y + 2, c); X(g, x + 2, y + 3, c); }
        else if (k === 'sunflowers') { R(g, x, y, 3, 3, c); X(g, x + 1, y + 1, P.brownD); X(g, x + 1, y - 1, c); X(g, x + 1, y + 3, c); X(g, x - 1, y + 1, c); X(g, x + 3, y + 1, c); }
        else if (k === 'tulips') { R(g, x, y, 2, 3, c); X(g, x, y, sh(c, 0.4)); X(g, x + 1, y + 2, sh(c, -0.3)); }
        else { R(g, x, y, 2, 2, c); X(g, x, y, sh(c, 0.45)); X(g, x + 1, y + 1, sh(c, -0.35)); }
        if (i % 3 === 0) X(g, x + 2, y + 3, P.leaf);
      }
      outlined(g, W, H, sh(b, -0.6), (t) => { R(t, 4, 15, 9, 3, b); R(t, 5, 18, 7, 5, b); HL(t, 4, 15, 9, sh(b, 0.4)); VL(t, 5, 16, 6, sh(b, 0.25)); VL(t, 11, 16, 7, sh(b, -0.3)); HL(t, 5, 19, 7, sh(b, -0.2)); });
      R(g, 6, 18, 4, 3, '#22202c'); HL(g, 7, 19, 2, P.white);
      gsh(g, 4, 9, H);
    }
  });
  const SACK = ['paprika', 'turmeric', 'rice', 'coffee', 'lentils'];
  D('sack', {
    w: 1, d: 1, rise: 4, label: 'Sack', variants: SACK,
    draw(g, o, W, H) {
      const k = vn(o, SACK), c = { paprika: '#c8412a', turmeric: '#e8a82a', rice: '#f3efe2', coffee: '#4a2e1e', lentils: '#8aa040' }[k], b = o.c || '#c2a06a';
      outlined(g, W, H, sh(b, -0.6), (t) => {
        px.ellipse(t, 8, 13, 6.5, 5.5, b); R(t, 2, 12, 13, 6, b); px.ellipse(t, 8, 6, 6, 3.4, sh(b, 0.25)); px.ellipse(t, 8, 6, 4.6, 2.2, c);
        px.speckle(t, 4, 4, 9, 4, sh(c, 0.35), 0.3, 5); px.speckle(t, 4, 5, 9, 3, sh(c, -0.3), 0.18, 9);
        px.speckle(t, 2, 10, 13, 8, sh(b, -0.18), 0.2, 3); VL(t, 3, 10, 7, sh(b, 0.25)); VL(t, 13, 10, 8, sh(b, -0.28)); HL(t, 3, 18, 11, sh(b, -0.3));
        R(t, 10, 2, 4, 2, P.silver); R(t, 13, 0, 2, 3, STEELD);
      });
      R(g, 6, 12, 5, 4, P.cream); HL(g, 7, 13, 3, sh(c, -0.2)); HL(g, 7, 14, 2, P.brownD);
      gsh(g, 2, 13, H);
    }
  });
  D('cart_stack', {
    w: 1, d: 1, rise: 8, label: 'Shopping carts',
    draw(g, o, W, H) {
      const c = o.c || P.red;
      for (let i = 0; i < 3; i++) { const y = i * 2; HL(g, 2 + i, y, 12 - i * 2, c); VL(g, 2 + i, y, 3, STEEL); VL(g, 13 - i, y, 3, STEEL); }
      R(g, 1, 7, 14, 2, sh(c, -0.5)); HL(g, 1, 7, 14, c); HL(g, 2, 7, 4, sh(c, 0.4));
      R(g, 2, 9, 12, 9, 'rgba(20,16,32,0.35)'); px.frame(g, 2, 9, 12, 9, STEEL);
      for (let x = 4; x < 13; x += 2) VL(g, x, 10, 7, CHROME); HL(g, 3, 12, 10, STEELD); HL(g, 3, 15, 10, STEELD);
      HL(g, 3, 19, 10, STEELD); VL(g, 3, 18, 3, STEEL); VL(g, 12, 18, 3, STEEL);
      R(g, 2, 21, 3, 2, DARK); R(g, 11, 21, 3, 2, DARK); X(g, 3, 21, STEEL); X(g, 12, 21, STEEL);
      gsh(g, 1, 14, H);
    }
  });
  D('basket_stack', {
    w: 1, d: 1, rise: 4, label: 'Baskets',
    draw(g, o, W, H) {
      const c = o.c || P.green;
      px.line(g, 4, 6, 6, 2, DARK); HL(g, 6, 2, 4, DARK); px.line(g, 10, 2, 12, 6, DARK);
      for (let i = 0; i < 4; i++) { const y = 6 + i * 3; R(g, 2, y, 12, 4, sh(c, -0.55)); R(g, 3, y, 10, 3, c); HL(g, 3, y, 10, sh(c, 0.35)); for (let x = 4; x < 12; x += 2) X(g, x, y + 2, sh(c, -0.45)); }
      gsh(g, 2, 12, H);
    }
  });
  D('atm', {
    w: 1, d: 1, rise: 14, label: 'ATM', light: { x: 7, y: 14, r: 12, c: '#7fe6ff' },
    draw(g, o, W, H) {
      const by = H - 1, dp = 6, z = H - 2 - dp, fy = by - z, hd = o.c || '#2c5aa0';
      block(g, 1, by, 14, dp, z, '#cfd3dc');
      R(g, 2, fy + 1, 12, 7, hd); HL(g, 2, fy + 1, 12, sh(hd, 0.35)); px.text(g, 'ATM', 3, fy + 2, P.white);
      R(g, 3, fy + 9, 8, 6, '#16141d'); R(g, 4, fy + 10, 6, 4, '#12324a'); HL(g, 5, fy + 11, 4, P.cyan); HL(g, 5, fy + 13, 2, P.sky);
      R(g, 12, fy + 10, 2, 1, DARK); X(g, 12, fy + 12, P.neonLime);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) X(g, 4 + i * 2, fy + 16 + j, STEELD);
      X(g, 11, fy + 16, P.red); X(g, 11, fy + 18, P.green);
      R(g, 3, fy + 20, 10, 2, DARK); HL(g, 4, fy + 21, 8, '#5a6b3a');
      gsh(g, 1, 14, H);
    },
    glow(g, o, W, H) { const fy = 7; wash(g, 4, fy + 10, 6, 4, '#7fe6ff', 0.55); HL(g, 5, fy + 11, 4, '#d0f8ff'); X(g, 12, fy + 12, P.neonLime); px.text(g, 'ATM', 3, fy + 2, 'rgba(255,255,255,0.7)'); }
  });
  const VEND = ['snack', 'soda', 'zap'];
  D('vending', {
    w: 1, d: 1, rise: 18, label: 'Vending machine', variants: VEND,
    light(o) { const k = vn(o, VEND); return { x: 7, y: 16, r: 14, c: k === 'zap' ? P.neonLime : k === 'soda' ? '#ff8a80' : '#e8f4ff' }; },
    draw(g, o, W, H) {
      const k = vn(o, VEND), by = H - 1, dp = 6, z = H - 2 - dp, fy = by - z;
      const body = k === 'snack' ? '#3d4258' : k === 'soda' ? '#c8312f' : '#16141d';
      block(g, 1, by, 14, dp, z, body);
      if (k === 'snack') {
        R(g, 2, fy + 2, 9, 16, '#16141d'); R(g, 3, fy + 3, 7, 14, '#2a3550');
        for (let t = 0; t < 4; t++) { row(g, 3, fy + 6 + t * 3 + (t > 1 ? 1 : 0), 7, 3, SHELF.snacks[2], 90 + t, t % 2 ? 'can' : 'card'); }
        glass(g, 3, fy + 3, 7, 14);
        R(g, 12, fy + 3, 2, 3, '#16141d'); X(g, 12, fy + 4, P.neonRed); for (let j = 0; j < 4; j++) X(g, 12 + (j % 2), fy + 8 + j, STEEL); X(g, 13, fy + 14, P.gold);
      } else if (k === 'soda') {
        R(g, 2, fy + 2, 9, 16, '#e23d3a'); px.ellipse(g, 6.5, fy + 8, 3.6, 3.6, P.white); R(g, 6, fy + 6, 2, 5, '#c8312f'); X(g, 6, fy + 5, '#c8312f');
        px.line(g, 2, fy + 15, 10, fy + 12, P.white); px.line(g, 2, fy + 16, 10, fy + 13, '#ffd0cc');
        for (let j = 0; j < 5; j++) { R(g, 12, fy + 3 + j * 3, 2, 2, [P.red, P.orange, P.lime, P.cyan, P.purple][j]); }
      } else {
        R(g, 2, fy + 2, 12, 16, '#0f0e14'); const L = P.neonLime;
        px.line(g, 9, fy + 3, 5, fy + 8, L); HL(g, 5, fy + 8, 5, L); px.line(g, 9, fy + 8, 5, fy + 12, L); X(g, 8, fy + 3, L); X(g, 6, fy + 11, L);
        px.text(g, 'ZAP', 3, fy + 13, L); X(g, 14, fy + 6, P.neonRed);
      }
      R(g, 3, by - 7, 10, 4, '#0f0e14'); HL(g, 3, by - 7, 10, STEELD); HL(g, 4, by - 4, 8, '#2a2833');
      gsh(g, 1, 14, H);
    },
    glow(g, o, W, H) {
      const k = vn(o, VEND), fy = 7;
      if (k === 'snack') { wash(g, 3, fy + 3, 7, 14, '#e8f4ff', 0.35); HL(g, 3, fy + 3, 7, '#ffffff'); X(g, 12, fy + 4, P.neonRed); }
      else if (k === 'soda') { wash(g, 2, fy + 2, 9, 16, '#ff9088', 0.4); px.ellipse(g, 6.5, fy + 8, 3.6, 3.6, 'rgba(255,255,255,0.8)'); }
      else { const L = P.neonLime; px.line(g, 9, fy + 3, 5, fy + 8, L); HL(g, 5, fy + 8, 5, L); px.line(g, 9, fy + 8, 5, fy + 12, L); px.text(g, 'ZAP', 3, fy + 13, L); }
    }
  });

  D('gun_wall', {
    w: 2, wall: true, rise: 20, label: 'Gun wall',
    draw(g, o, W, H) {
      const b = o.c || '#8a7a62';
      R(g, 0, 0, W, H - 1, sh(b, -0.55)); R(g, 1, 1, W - 2, H - 3, b);
      for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 1; x += 2) X(g, x, y, sh(b, -0.22));
      const rifle = (x, y, wood) => { R(g, x, y, 6, 3, wood); HL(g, x, y, 5, sh(wood, 0.3)); R(g, x + 6, y, 8, 2, '#2a2833'); HL(g, x + 6, y, 8, '#4a4e62'); R(g, x + 14, y, 11, 1, '#3a3d4c'); R(g, x + 9, y + 2, 2, 2, '#16141d'); X(g, x + 7, y + 2, '#16141d'); X(g, x + 12, y - 1, '#16141d'); };
      rifle(3, 3, P.brown); rifle(4, 8, '#2a2833');
      for (let i = 0; i < 4; i++) { const x = 3 + i * 7, y = 13; R(g, x, y, 5, 2, i % 2 ? '#3a3d4c' : '#2a2833'); HL(g, x, y, 5, '#5a5e72'); R(g, x, y + 2, 2, 3, i % 2 ? P.brown : '#16141d'); X(g, x + 2, y + 2, '#16141d'); X(g, x + 2, y - 1, P.silver); }
    }
  });
  const FLASH = ['.#.#.#####.###...#..', '.###.#.#.######.#.#.', '..#...###...#..#.#.#.###.', '..#..#####.###..#.#.#...#', '..#....#...###...#....#..', '.##..####..##....#.#..##.', '..##..##..####...##..##..', '......###.#.#.#.###......'];
  D('flash_wall', {
    w: 2, wall: true, rise: 20, label: 'Tattoo flash',
    draw(g, o, W, H) {
      for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
        const x = 1 + i * 10 + (j ? 1 : 0), y = 1 + j * 9, n = (i + j * 3 + (o.v | 0)) % FLASH.length, f = FLASH[n], c = n % 3 === 0 ? P.red : n % 3 === 1 ? '#16141d' : P.blueD;
        R(g, x, y, 9, 8, '#8a8474'); R(g, x, y, 8, 7, n % 2 ? '#efe6d2' : '#f6f0e2');
        const rows = Math.floor(f.length / 5);
        for (let r = 0; r < rows && r < 5; r++) for (let q = 0; q < 5; q++) if (f[r * 5 + q] === '#') X(g, x + 1 + q, y + 1 + r, c);
        X(g, x + 4, y, P.red);
      }
    }
  });
  function tvScene(g, x, y, w, h, n) {
    switch (n % 4) {
      case 0: R(g, x, y, w, h, P.sky); R(g, x, y + h - 2, w, 2, P.green); X(g, x + w - 2, y + 1, P.yellow); break;
      case 1: R(g, x, y, w, h, P.blueD); R(g, x, y + h - 1, w, 1, P.red); R(g, x + 1, y + 1, 2, 2, P.skin[1]); HL(g, x + 4, y + 2, 2, P.white); break;
      case 2: R(g, x, y, w, h, '#2f8a45'); VL(g, x + Math.floor(w / 2), y, h, P.white); X(g, x + 1, y + 2, P.red); X(g, x + w - 2, y + 1, P.yellow); break;
      default: for (let i = 0; i < w; i++) VL(g, x + i, y, h, [P.white, P.yellow, P.cyan, P.green, P.magenta, P.red, P.blue][i % 7]);
    }
  }
  D('tv_wall_display', {
    w: 2, wall: true, rise: 18, frames: 3, fps: 0.7, label: 'TV wall', light: { x: 16, y: 9, r: 20, c: '#a8d0ff' },
    draw(g, o, W, H) { for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = 1 + i * 10, y = 1 + j * 8; R(g, x, y, 10, 8, '#0f0e14'); R(g, x + 1, y + 1, 8, 6, '#22202c'); tvScene(g, x + 1, y + 1, 8, 5, i + j * 2 + o.frame); X(g, x + 8, y + 6, P.neonRed); } },
    glow(g, o, W, H) { for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) tvScene(g, 2 + i * 10, 2 + j * 8, 8, 5, i + j * 2 + o.frame); }
  });
  D('claw_machine', {
    w: 1, d: 1, rise: 18, label: 'Claw machine', light: { x: 7, y: 14, r: 14, c: '#ffe0f4' },
    draw(g, o, W, H) {
      const c = o.c || P.magenta, by = H - 1, dp = 6, z = H - 2 - dp, fy = by - z;
      block(g, 1, by, 14, dp, z, c);
      R(g, 2, fy + 1, 12, 4, P.yellow); for (let x = 3; x < 13; x += 2) X(g, x, fy + 2, x % 4 === 3 ? P.red : P.white); HL(g, 2, fy + 4, 12, P.goldD);
      R(g, 2, fy + 5, 12, 12, '#16141d'); R(g, 3, fy + 6, 10, 10, '#39507a');
      const pl = [P.pink, P.yellow, P.cyan, P.lime, P.orange, P.violet, '#fff6f0'];
      for (let i = 0; i < 9; i++) { const x = 3 + (i * 7) % 9, y = fy + 12 + (i % 3), cc = pl[i % pl.length]; R(g, x, y, 3, 3, cc); X(g, x, y, sh(cc, 0.4)); X(g, x + 1, y + 1, DARK); }
      VL(g, 8, fy + 6, 3, CHROME); HL(g, 7, fy + 9, 3, CHROME); X(g, 7, fy + 10, CHROME); X(g, 9, fy + 10, CHROME);
      glass(g, 3, fy + 6, 10, 10);
      R(g, 2, fy + 17, 12, 3, sh(c, 0.2)); X(g, 5, fy + 17, P.red); VL(g, 5, fy + 18, 1, DARK); R(g, 9, fy + 18, 2, 1, P.yellow);
      R(g, 4, by - 5, 6, 3, '#0f0e14');
      gsh(g, 1, 14, H);
    },
    glow(g, o, W, H) { const fy = 7; wash(g, 3, fy + 6, 10, 10, '#fff0fa', 0.3); for (let x = 3; x < 13; x += 2) X(g, x, fy + 2, '#fff8c0'); wash(g, 2, fy + 1, 12, 4, P.yellow, 0.5); }
  });
  D('security_camera', {
    w: 1, wall: true, rise: 10, label: 'Camera',
    draw(g) { R(g, 7, 0, 2, 3, STEELD); R(g, 4, 3, 9, 4, '#16141d'); R(g, 5, 3, 7, 3, '#e4e6ec'); HL(g, 5, 3, 7, '#ffffff'); R(g, 4, 4, 2, 2, '#16141d'); X(g, 4, 4, P.blue); X(g, 11, 5, P.neonRed); HL(g, 6, 7, 5, 'rgba(12,8,24,0.3)'); },
    glow(g) { X(g, 11, 5, P.neonRed); }
  });
  D('metal_detector', {
    w: 1, d: 1, rise: 18, solid: false, label: 'Metal detector',
    draw(g, o, W, H) {
      const c = '#c7c2b4';
      R(g, 0, 2, 16, 5, sh(c, -0.55)); R(g, 1, 3, 14, 3, c); HL(g, 1, 3, 14, sh(c, 0.3)); R(g, 6, 4, 4, 1, '#16141d'); X(g, 7, 4, P.neonLime);
      for (const x of [0, 12]) { R(g, x, 6, 4, H - 8, sh(c, -0.55)); R(g, x + 1, 6, 2, H - 9, c); VL(g, x + 1, 6, H - 9, sh(c, 0.3)); for (let y = 10; y < H - 6; y += 4) X(g, x === 0 ? 2 : 13, y, P.neonLime); R(g, x, H - 3, 4, 2, STEELD); }
      gsh(g, 0, 4, H); gsh(g, 12, 4, H);
    },
    glow(g, o, W, H) { X(g, 7, 4, P.neonLime); for (let y = 10; y < H - 6; y += 4) { X(g, 2, y, P.neonLime); X(g, 13, y, P.neonLime); } }
  });
  function brassPost(g, x, H, col) { R(g, x - 1, H - 3, 4, 2, sh(col, -0.5)); HL(g, x - 1, H - 3, 4, col); R(g, x, 9, 2, H - 12, sh(col, -0.3)); VL(g, x, 9, H - 12, sh(col, 0.4)); R(g, x - 1, 7, 4, 2, sh(col, -0.45)); R(g, x, 6, 2, 3, col); X(g, x, 6, '#fff6c8'); }
  D('velvet_rope', {
    w: 1, d: 1, rise: 8, label: 'Velvet rope',
    draw(g, o, W, H) {
      const c = o.c || '#b8243a';
      const pts = [10, 11, 12, 13, 13, 13, 13, 12, 11, 10];
      for (let i = 0; i < pts.length; i++) { R(g, 3 + i, pts[i], 1, 2, c); X(g, 3 + i, pts[i], sh(c, 0.35)); X(g, 3 + i, pts[i] + 2, sh(c, -0.5)); }
      brassPost(g, 1, H, P.gold); brassPost(g, 13, H, P.gold);
      gsh(g, 0, 4, H); gsh(g, 12, 4, H);
    }
  });
  D('queue_post', {
    w: 1, d: 1, rise: 8, label: 'Queue post', variants: ['right', 'left', 'end'],
    draw(g, o, W, H) {
      const k = vi(o, ['right', 'left', 'end']), c = o.c || P.blue;
      if (k === 0) { R(g, 8, 9, 8, 2, c); HL(g, 8, 9, 8, sh(c, 0.35)); HL(g, 8, 11, 8, 'rgba(12,8,24,0.4)'); }
      if (k === 1) { R(g, 0, 9, 8, 2, c); HL(g, 0, 9, 8, sh(c, 0.35)); HL(g, 0, 11, 8, 'rgba(12,8,24,0.4)'); }
      brassPost(g, 7, H, '#3a3d4c'); R(g, 6, 7, 4, 2, CHROME); R(g, 7, 6, 2, 1, CHROME);
      gsh(g, 6, 4, H);
    }
  });
  D('sign_open', {
    w: 1, wall: true, rise: 12, frames: 2, fps: 1.2, label: 'Open sign', light: { x: 8, y: 6, r: 14, c: P.neonRed },
    draw(g, o) { const tube = o.frame ? '#1f5a66' : P.neonCyan; R(g, 0, 0, 16, 12, '#0f0e14'); R(g, 1, 1, 14, 10, '#1b1a26'); HL(g, 2, 1, 12, tube); HL(g, 2, 10, 12, tube); px.text(g, 'OPEN', 1, 3, o.c || P.neonRed); VL(g, 4, 0, 1, STEELD); VL(g, 11, 0, 1, STEELD); },
    glow(g, o) { if (!o.frame) { HL(g, 2, 1, 12, P.neonCyan); HL(g, 2, 10, 12, P.neonCyan); } px.text(g, 'OPEN', 1, 3, o.c || P.neonRed); }
  });
  D('luggage_cart', {
    w: 1, d: 1, rise: 14, label: 'Luggage cart',
    draw(g, o, W, H) {
      const b = P.gold;
      VL(g, 2, 4, H - 9, sh(b, -0.2)); VL(g, 13, 4, H - 9, sh(b, -0.2)); HL(g, 4, 2, 8, b); X(g, 3, 3, b); X(g, 12, 3, b); X(g, 2, 4, '#fff6c8'); HL(g, 5, 2, 3, '#fff6c8');
      R(g, 3, 16, 7, 6, sh(P.brown, -0.5)); R(g, 4, 17, 5, 4, P.brown); VL(g, 6, 17, 4, P.tan); HL(g, 4, 17, 5, sh(P.brown, 0.3));
      R(g, 9, 13, 5, 9, sh(P.blueD, -0.4)); R(g, 10, 14, 3, 7, P.blueD); HL(g, 10, 14, 3, P.blue); X(g, 11, 13, P.silver);
      R(g, 4, 12, 5, 4, sh(P.redD, -0.4)); R(g, 5, 13, 3, 2, P.red); X(g, 6, 12, P.silver);
      R(g, 1, 22, 14, 3, sh('#8f2b3a', -0.5)); R(g, 1, 22, 14, 2, '#a8323a'); HL(g, 1, 22, 14, b);
      R(g, 2, 26, 2, 2, DARK); R(g, 12, 26, 2, 2, DARK); VL(g, 3, 25, 1, STEEL); VL(g, 12, 25, 1, STEEL);
      gsh(g, 1, 14, H);
    }
  });

  /* ================= FOOD SERVICE ================= */
  const plate = (g, cx, cy, food) => { px.ellipse(g, cx, cy, 2.6, 1.6, '#b8b2a6'); px.ellipse(g, cx, cy - 0.4, 2.4, 1.3, '#f6f2ea'); if (food) { X(g, cx - 1, cy - 1, food); X(g, cx, cy - 1, sh(food, 0.3)); } };
  D('table_cafe', {
    w: 1, d: 1, rise: 4, label: 'Cafe table',
    draw(g, o, W, H) {
      const c = o.c || '#cdbfa8', iron = '#2a2833';
      px.ellipse(g, 8, H - 2.5, 4.5, 1.6, iron); HL(g, 5, H - 4, 6, '#4a4e62'); R(g, 7, 10, 2, 8, iron); VL(g, 7, 10, 8, '#4a4e62');
      outlined(g, W, H, sh(c, -0.6), (t) => { px.ellipse(t, 8, 8, 6.6, 3.6, sh(c, -0.3)); px.ellipse(t, 8, 6.5, 6.6, 3.6, c); px.ellipse(t, 7, 5.6, 4, 1.6, sh(c, 0.22)); });
      px.ellipse(g, 5.5, 7.4, 2.4, 1.2, '#b8b2a6'); R(g, 4, 5, 3, 2, '#f6f2ea'); HL(g, 4, 5, 3, '#4a2e1e'); X(g, 7, 6, '#f6f2ea'); R(g, 10, 5, 2, 3, P.glassL); X(g, 10, 5, '#ffffff'); VL(g, 11, 2, 3, P.green); R(g, 10, 1, 2, 2, P.red); X(g, 10, 1, P.rose); X(g, 12, 3, P.leaf);
      gsh(g, 4, 8, H);
    }
  });
  D('table_diner', {
    w: 2, d: 1, rise: 4, label: 'Diner table',
    draw(g, o, W, H) {
      const c = o.c || '#e9e2d0', by = H - 1;
      for (const x of [6, 22]) { R(g, x, by - 8, 3, 7, sh(STEEL, -0.2)); VL(g, x, by - 8, 7, CHROME); R(g, x - 2, by - 2, 7, 2, STEELD); HL(g, x - 2, by - 2, 7, STEEL); R(g, x - 2, by, 7, 1, SH); }
      R(g, 0, 1, W, 12, sh(c, -0.6)); R(g, 1, 2, W - 2, 8, c); HL(g, 1, 2, W - 2, sh(c, 0.3)); px.dither(g, 1, 3, W - 2, 7, sh(c, -0.08), 0.25);
      R(g, 1, 10, W - 2, 2, STEEL); HL(g, 1, 10, W - 2, CHROME);
      plate(g, 6, 6.5, P.amber); plate(g, 25, 6.5, P.red); X(g, 2, 6, P.silver); X(g, 2, 7, P.silver); X(g, 29, 6, P.silver); X(g, 29, 7, P.silver);
      R(g, 13, 3, 2, 4, P.red); X(g, 13, 2, '#f6f2ea'); R(g, 16, 3, 2, 4, P.yellow); X(g, 16, 2, P.red); R(g, 14, 7, 4, 2, P.silver); HL(g, 14, 6, 4, '#f6f2ea');
    }
  });
  D('table_fine', {
    w: 2, d: 2, rise: 2, label: 'Fine dining table', light: { x: 16, y: 9, r: 22, c: '#ffcf80' },
    draw(g, o, W, H) {
      const c = o.c || '#f4efe6', by = H - 1;
      R(g, 4, by - 3, 2, 3, P.brownD); R(g, W - 6, by - 3, 2, 3, P.brownD); gsh(g, 3, W - 6, H);
      R(g, 0, 0, W, by - 2, sh(c, -0.5)); R(g, 1, 1, W - 2, 20, c); HL(g, 1, 1, W - 2, '#ffffff');
      R(g, 1, 21, W - 2, by - 24, sh(c, -0.12)); HL(g, 1, 21, W - 2, sh(c, -0.22));
      for (let x = 3; x < W - 2; x += 4) VL(g, x, 22, by - 26, sh(c, -0.22)); for (let x = 1; x < W - 1; x += 4) { X(g, x, by - 4, sh(c, -0.5)); X(g, x + 1, by - 4, sh(c, -0.5)); }
      const gold = (cx, cy) => { px.ellipse(g, cx, cy, 3.2, 2.2, P.goldD); px.ellipse(g, cx, cy, 2.6, 1.6, '#fffdf6'); };
      gold(16, 4); gold(16, 17); gold(5, 10.5); gold(26, 10.5); X(g, 16, 3, '#a8323a'); X(g, 15, 16, P.leaf); X(g, 16, 17, '#c8843a');
      for (const p of [[11, 4], [21, 16], [8, 6], [24, 15]]) { X(g, p[0], p[1], '#8f2b3a'); X(g, p[0], p[1] - 1, P.glassL); VL(g, p[0], p[1] + 1, 2, P.silver); }
      X(g, 20, 4, P.silver); X(g, 12, 17, P.silver);
      R(g, 15, 10, 3, 2, P.goldD); HL(g, 15, 10, 3, P.gold); R(g, 16, 7, 1, 3, P.cream); X(g, 16, 6, P.amber); X(g, 16, 5, P.yellow);
      X(g, 12, 10, P.red); X(g, 13, 9, P.rose); X(g, 12, 11, P.leaf);
    },
    glow(g) { X(g, 16, 6, P.amber); X(g, 16, 5, '#fff6c0'); wash(g, 15, 4, 3, 4, '#ffd070', 0.35); }
  });
  D('booth', {
    w: 2, d: 1, rise: 12, rot: true, label: 'Booth',
    draw(g, o, W, H) {
      const c = o.c || '#a8323a', base = o.c2 || '#4a3226', ol = sh(c, -0.6), by = H - 1;
      const side = () => {                       /* faces west: backrest along the east edge */
        R(g, 0, by - 37, 11, 37, ol); R(g, 1, by - 36, 9, 29, sh(c, 0.16)); for (let y = by - 22; y < by - 8; y += 14) HL(g, 1, y, 9, sh(c, -0.2)); VL(g, 1, by - 36, 29, sh(c, 0.34));
        R(g, 1, by - 7, 9, 5, sh(c, -0.14)); HL(g, 1, by - 7, 9, c); R(g, 1, by - 2, 9, 1, base);
        R(g, 10, 0, 6, by, ol); R(g, 11, 1, 4, by - 17, sh(c, 0.3)); R(g, 11, by - 16, 4, 14, c); HL(g, 11, by - 16, 4, sh(c, 0.2)); VL(g, 14, by - 15, 13, sh(c, -0.2)); R(g, 11, by - 2, 4, 1, base);
        gsh(g, 0, W, H);
      };
      if (o.rot === 1) return side();
      if (o.rot === 2) return mirrored(g, W, side);
      if (o.rot === 3) {                          /* faces north: we see the back panel */
        R(g, 0, by - 20, W, 20, ol); R(g, 1, by - 19, W - 2, 2, sh(c, 0.3)); R(g, 1, by - 17, W - 2, 15, sh(c, -0.1)); HL(g, 1, by - 17, W - 2, c);
        px.frame(g, 3, by - 15, W - 6, 10, sh(c, -0.3)); R(g, 1, by - 3, W - 2, 2, base); HL(g, 1, by - 3, W - 2, sh(base, 0.25)); gsh(g, 0, W, H); return;
      }
      R(g, 0, 0, W, 13, ol); R(g, 1, 1, W - 2, 2, sh(c, 0.34)); R(g, 1, 3, W - 2, 9, c); HL(g, 1, 3, W - 2, sh(c, 0.2));
      for (let x = 6; x < W - 2; x += 5) { VL(g, x, 4, 8, sh(c, -0.22)); X(g, x, 7, sh(c, -0.45)); }
      R(g, 0, 12, W, by - 12, ol); R(g, 1, 12, W - 2, 8, sh(c, 0.18)); HL(g, 1, 12, W - 2, sh(c, -0.25)); HL(g, 1, 13, W - 2, sh(c, 0.36)); VL(g, W / 2, 13, 7, sh(c, -0.1));
      R(g, 1, 20, W - 2, 5, sh(c, -0.14)); HL(g, 1, 20, W - 2, c); R(g, 1, by - 2, W - 2, 1, base);
      gsh(g, 0, W, H);
    }
  });
  D('chair_diner', {
    w: 1, d: 1, rise: 8, rot: true, label: 'Chair',
    draw(g, o, W, H) {
      const c = o.c || '#a8323a', f = o.c2 || '#5a3d2e', by = H - 1, ol = sh(c, -0.6);
      const legs = (y) => { post(g, 3, y, by - y, f, 1); post(g, 12, y, by - y, f, 1); X(g, 3, by, SH); X(g, 12, by, SH); };
      const side = () => {                       /* faces west: back on the east side */
        legs(18); post(g, 5, 16, 4, sh(f, -0.2), 1);
        R(g, 2, 10, 12, 8, ol); R(g, 3, 11, 9, 5, sh(c, 0.18)); HL(g, 3, 11, 9, sh(c, 0.36)); HL(g, 3, 16, 10, sh(c, -0.18));
        R(g, 11, 1, 3, 16, sh(f, -0.55)); R(g, 12, 2, 1, 6, sh(f, 0.3)); R(g, 12, 8, 1, 8, f);
      };
      if (o.rot === 1) return side();
      if (o.rot === 2) return mirrored(g, W, side);
      if (o.rot === 3) {                          /* faces north: back toward the camera */
        legs(15); R(g, 2, 13, 12, 3, ol); HL(g, 3, 14, 10, sh(c, -0.18));
        R(g, 2, 3, 12, 11, sh(f, -0.55)); R(g, 3, 4, 10, 1, sh(f, 0.3)); R(g, 3, 5, 10, 8, f); R(g, 5, 6, 6, 5, sh(c, -0.12)); HL(g, 5, 6, 6, c); VL(g, 3, 5, 8, sh(f, 0.2));
        return;
      }
      legs(17);
      R(g, 2, 1, 12, 10, sh(f, -0.55)); R(g, 3, 2, 10, 1, sh(f, 0.35)); R(g, 3, 3, 10, 7, f); R(g, 5, 4, 6, 5, c); HL(g, 5, 4, 6, sh(c, 0.3));
      R(g, 2, 10, 12, 8, ol); R(g, 3, 11, 10, 5, sh(c, 0.18)); HL(g, 3, 11, 10, sh(c, 0.36)); HL(g, 3, 16, 10, sh(c, -0.18));
    }
  });
  D('stool_bar', {
    w: 1, d: 1, rise: 4, label: 'Bar stool',
    draw(g, o, W, H) {
      const c = o.c || '#a8323a';
      px.ellipse(g, 8, H - 2.5, 4.6, 1.6, STEELD); HL(g, 5, H - 4, 6, CHROME); R(g, 7, 9, 2, 8, STEEL); VL(g, 7, 9, 8, CHROME); HL(g, 5, 13, 6, STEELD); X(g, 4, 12, STEELD); X(g, 11, 12, STEELD);
      outlined(g, W, H, sh(c, -0.6), (t) => { px.ellipse(t, 8, 7.5, 5, 2.8, STEEL); px.ellipse(t, 8, 5.5, 5, 2.8, c); px.ellipse(t, 7, 4.8, 3, 1.2, sh(c, 0.3)); });
      gsh(g, 4, 8, H);
    }
  });
  D('bar_counter', {
    w: 2, d: 1, rise: 8, scalable: true, label: 'Bar',
    draw(g, o, W, H) {
      const c = o.c || '#5a3423', top = o.c2 || '#8a5230', by = H - 1;
      counter(g, 0, by, W, c, top, { z: 13, dp: 10 });
      for (let x = 3; x < W - 6; x += 9) { px.line(g, x + 4, 2, x, 6, sh(top, 0.3)); px.line(g, x + 6, 2, x + 3, 5, sh(top, 0.18)); }
      HL(g, 1, 9, W - 2, sh(top, -0.25));
      HL(g, 0, by - 4, W, P.gold); HL(g, 0, by - 3, W, sh(P.goldD, -0.3)); for (let x = 7; x < W; x += 16) { VL(g, x, by - 4, 3, P.goldD); X(g, x, by - 4, '#fff6c8'); }
      gsh(g, 0, W, H);
    }
  });
  D('bar_back', {
    w: 2, wall: true, rise: 24, label: 'Back bar', light: { x: 16, y: 12, r: 24, c: '#ffb866' },
    draw(g, o, W, H) {
      const wood = o.c || '#4a2c20';
      R(g, 0, 0, W, H, sh(wood, -0.5)); R(g, 1, 1, W - 2, 2, sh(wood, 0.25)); R(g, 2, 3, W - 4, H - 4, '#27324e');
      for (let x = 4; x < W - 3; x += 6) px.line(g, x + 3, 3, x, 6, '#3d4c70');
      for (let t = 0; t < 3; t++) { const yb = 9 + t * 7; row(g, 2, yb, W - 4, 6, SHELF.liquor[2].concat([P.cyan, P.amber]), 500 + t * 3 + (o.v | 0), 'bottle'); R(g, 1, yb, W - 2, 1, '#c8d6e6'); }
      VL(g, 0, 0, H, sh(wood, -0.5)); VL(g, W - 1, 0, H, sh(wood, -0.5)); VL(g, 1, 1, H - 1, wood); VL(g, W - 2, 1, H - 1, wood);
    },
    glow(g, o, W, H) { for (let t = 0; t < 3; t++) { const yb = 9 + t * 7; wash(g, 2, yb, W - 4, 1, t === 1 ? '#8fe8ff' : '#ffc060', 0.9); wash(g, 2, yb - 6, W - 4, 6, t === 1 ? '#8fe8ff' : '#ffb050', 0.22); } }
  });

  /* kitchen line */
  function steelUnit(g, W, H, z, o) { const by = H - 1, dp = H - 1 - z; block(g, 0, by, W, dp, z, o && o.c || STEEL, CHROME, '#3d4152'); R(g, 1, by - 3, W - 2, 2, STEELD); return by - z; }
  const knobs = (g, x, y, n, step) => { for (let i = 0; i < n; i++) { R(g, x + i * step, y, 2, 2, '#16141d'); X(g, x + i * step, y, P.red); } };
  D('kitchen_grill', {
    w: 2, d: 1, rise: 8, label: 'Grill', light: { x: 26, y: 5, r: 8, c: '#ff8a3a' },
    draw(g, o, W, H) {
      const fy = steelUnit(g, W, H, 13), ty = fy - (H - 14);
      R(g, 2, ty + 2, 19, 7, '#16141d'); R(g, 3, ty + 3, 17, 5, '#33323d'); px.dither(g, 3, ty + 3, 17, 5, '#3f3d4a', 0.4);
      for (const p of [[5, 4], [10, 3], [15, 4], [7, 6], [13, 6]]) { R(g, p[0], ty + p[1], 3, 2, '#6b3a22'); X(g, p[0], ty + p[1], '#9a5a34'); X(g, p[0] + 2, ty + p[1] + 1, '#3d2014'); }
      R(g, 17, ty + 6, 3, 1, P.amber);
      for (const x of [23, 27]) { R(g, x, ty + 3, 4, 4, '#16141d'); px.frame(g, x, ty + 3, 4, 4, '#4a4e62'); X(g, x + 1, ty + 4, P.cyan); X(g, x + 2, ty + 5, P.orange); }
      knobs(g, 3, fy + 2, 6, 5);
      R(g, 3, fy + 5, W - 6, 5, '#3d4152'); R(g, 4, fy + 6, W - 8, 3, '#1b1a26'); HL(g, 5, fy + 5, W - 10, CHROME);
      gsh(g, 0, W, H);
    },
    glow(g, o, W, H) { const ty = 0; for (const x of [23, 27]) { X(g, x + 1, ty + 4, P.cyan); X(g, x + 2, ty + 5, P.orange); X(g, x + 2, ty + 4, P.cyan); } wash(g, 3, ty + 3, 17, 5, '#ff5a2a', 0.12); }
  });
  D('fryer', {
    w: 1, d: 1, rise: 8, label: 'Fryer',
    draw(g, o, W, H) {
      const fy = steelUnit(g, W, H, 13), ty = fy - (H - 14);
      for (const x of [2, 9]) { R(g, x, ty + 2, 6, 7, '#3d4152'); R(g, x + 1, ty + 3, 4, 5, '#d9a030'); X(g, x + 1, ty + 3, '#f6d060'); X(g, x + 3, ty + 5, '#f6d060'); X(g, x + 2, ty + 6, '#b8801c'); px.frame(g, x + 1, ty + 4, 4, 3, '#5a5e72'); VL(g, x + 2, ty + 7, 4, '#16141d'); }
      knobs(g, 3, fy + 4, 2, 7); R(g, 5, fy + 2, 6, 1, '#16141d'); X(g, 6, fy + 2, P.neonRed);
      px.frame(g, 3, fy + 7, 10, 3, STEELD);
      gsh(g, 0, W, H);
    }
  });
  D('prep_table', {
    w: 2, d: 1, rise: 6, label: 'Prep table',
    draw(g, o, W, H) {
      const by = H - 1;
      R(g, 2, by - 5, W - 4, 2, STEELD); HL(g, 2, by - 5, W - 4, STEEL);
      for (let x = 4; x < W - 8; x += 7) { const c = [P.red, '#f0f0f0', P.blue, P.amber][(x / 7) % 4 | 0]; R(g, x, by - 9, 5, 4, '#e8eaf0'); HL(g, x, by - 9, 5, c); }
      table(g, 0, by, W, 9, 11, STEEL, { leg: STEELD, edge: CHROME });
      R(g, 3, 2, 11, 6, sh(P.woodL, -0.5)); R(g, 3, 2, 10, 5, P.woodL); HL(g, 3, 2, 10, sh(P.woodL, 0.3));
      px.line(g, 5, 5, 9, 3, P.silver); R(g, 9, 2, 3, 1, '#16141d'); X(g, 5, 3, P.red); X(g, 6, 4, P.red); X(g, 11, 5, P.leaf); X(g, 10, 5, P.lime); X(g, 12, 4, P.leaf);
      px.ellipse(g, 19, 5, 2.6, 1.8, '#b8b2a6'); px.ellipse(g, 19, 4.4, 2.4, 1.4, '#f6f2ea'); X(g, 19, 4, P.orange);
      px.ellipse(g, 25, 6, 2.6, 1.8, '#b8b2a6'); px.ellipse(g, 25, 5.4, 2.4, 1.4, '#f6f2ea'); X(g, 24, 5, P.leaf); X(g, 25, 5, P.red);
      R(g, 28, 2, 2, 5, P.red); X(g, 28, 1, '#f6f2ea'); R(g, 22, 1, 2, 3, P.yellow); X(g, 22, 0, P.red);
    }
  });
  D('oven_pizza', {
    w: 2, d: 1, rise: 18, label: 'Pizza oven', light: { x: 16, y: 17, r: 28, c: '#ff8a3a' },
    draw(g, o, W, H) {
      const br = o.c || P.brick, by = H - 1;
      R(g, 13, 0, 6, 4, '#3a3d4c'); HL(g, 13, 0, 6, '#5a5e72');
      outlined(g, W, H, sh(br, -0.6), (t) => {
        for (let y = 2; y < 23; y++) { const k = (y - 2) / 21, hw = 15.5 * Math.sqrt(1 - (1 - k) * (1 - k) * 0.92); const x0 = Math.round(16 - hw), w = Math.round(hw * 2); R(t, x0, y, w, 1, y < 7 ? sh(br, 0.18) : br); for (let x = x0; x < x0 + w; x++) if ((y % 3 === 0) || ((x + (Math.floor(y / 3) % 2) * 3) % 6 === 0 && y % 3 !== 0)) X(t, x, y, sh(br, -0.28)); }
        R(t, 0, 23, W, by - 23, '#8d8a84'); HL(t, 0, 23, W, '#b4b0a6'); HL(t, 0, 26, W, '#a09c94'); R(t, 0, 27, W, by - 27, '#77746e'); for (let x = 6; x < W; x += 9) VL(t, x, 27, by - 27, '#63605c');
      });
      for (let y = 10; y < 23; y++) { const k = (y - 10) / 12, hw = 6.5 * Math.sqrt(Math.min(1, k * 1.6 + 0.12)); R(g, Math.round(16 - hw) - 1, y, Math.round(hw * 2) + 2, 1, y % 2 ? '#d9c8a8' : '#bba888'); R(g, Math.round(16 - hw), y, Math.round(hw * 2), 1, '#1b0f0c'); }
      R(g, 10, 20, 12, 3, '#5a1c10'); for (let i = 0; i < 6; i++) { const x = 10 + i * 2, h = 2 + ((i * 5) % 3); R(g, x, 23 - h, 2, h, P.orange); X(g, x, 23 - h, P.yellow); X(g, x + 1, 22, '#fff0a0'); }
      px.ellipse(g, 8, 24.6, 4, 1.4, '#c8843a'); px.ellipse(g, 8, 24.4, 3.2, 1, '#f0c84a'); X(g, 7, 24, P.red); X(g, 9, 24, P.red); X(g, 8, 25, P.leaf);
      R(g, 22, 24, 8, 2, P.woodL); HL(g, 22, 24, 8, sh(P.woodL, 0.3)); R(g, 28, 24, 4, 1, P.wood);
      gsh(g, 0, W, H);
    },
    glow(g) { wash(g, 10, 14, 12, 9, '#ff7a20', 0.35); for (let i = 0; i < 6; i++) { const x = 10 + i * 2, h = 2 + ((i * 5) % 3); R(g, x, 23 - h, 2, h, P.orange); X(g, x, 23 - h, '#fff0a0'); } }
  });
  D('wok_station', {
    w: 2, d: 1, rise: 10, frames: 2, fps: 6, label: 'Wok station', light: { x: 16, y: 7, r: 16, c: '#ff9a40' },
    draw(g, o, W, H) {
      const fy = steelUnit(g, W, H, 13), ty = fy - (H - 14), f = o.frame;
      R(g, 0, 0, W, 4, '#3d4152'); R(g, 1, 1, W - 2, 3, STEEL); HL(g, 1, 1, W - 2, CHROME);
      for (const cx of [8, 23]) {
        for (let i = 0; i < 5; i++) { const x = cx - 5 + i * 2 + ((i + f) % 2), h = 2 + ((i + f) % 3); R(g, x, ty + 6 - h, 1, h, P.orange); X(g, x, ty + 6 - h, P.yellow); }
        px.ellipse(g, cx, ty + 7, 6, 3, '#0f0e14'); px.ellipse(g, cx, ty + 6.4, 5.4, 2.4, '#2a2833'); px.ellipse(g, cx, ty + 6.8, 4, 1.6, cx < 16 ? '#c8843a' : '#4f9a52');
        X(g, cx - 2, ty + 6, P.red); X(g, cx + 1, ty + 7, P.yellow); X(g, cx, ty + 6, cx < 16 ? P.leaf : P.orange); R(g, cx + 5, ty + 5, 4, 1, '#16141d');
      }
      VL(g, 15, ty + 1, 5, CHROME); HL(g, 15, ty + 1, 3, CHROME);
      knobs(g, 5, fy + 3, 2, 5); knobs(g, 20, fy + 3, 2, 5); R(g, 3, fy + 6, W - 6, 4, '#3d4152'); HL(g, 4, fy + 6, W - 8, CHROME);
      gsh(g, 0, W, H);
    },
    glow(g, o, W, H) { const ty = 2, f = o.frame; for (const cx of [8, 23]) for (let i = 0; i < 5; i++) { const x = cx - 5 + i * 2 + ((i + f) % 2), h = 2 + ((i + f) % 3); R(g, x, ty + 6 - h, 1, h, P.orange); X(g, x, ty + 6 - h, '#fff0a0'); } }
  });
  D('sushi_counter', {
    w: 2, d: 1, rise: 8, label: 'Sushi counter', light: { x: 16, y: 5, r: 12, c: '#f0fbff' },
    draw(g, o, W, H) {
      const c = o.c || '#d9b47a', by = H - 1;
      block(g, 0, by, W, 10, 13, c, '#ecd0a0'); for (let x = 4; x < W; x += 4) VL(g, x, by - 12, 10, sh(c, -0.2)); R(g, 1, by - 3, W - 2, 2, '#3a2a20');
      R(g, 3, 0, 26, 7, '#3d4152'); R(g, 4, 1, 24, 5, '#e8f2f6');
      const neta = ['#f0855a', '#c8312f', '#fff0e6', '#f0c84a', '#f6a0a0', '#e86a3a'];
      for (let i = 0; i < 6; i++) { const x = 5 + i * 4; R(g, x, 2, 3, 3, neta[i]); HL(g, x, 2, 3, sh(neta[i], 0.3)); X(g, x + 1, 4, '#fffdf6'); }
      glass(g, 4, 1, 24, 5);
      for (const x of [5, 13, 22]) { R(g, x, 9, 6, 2, '#22202c'); X(g, x + 1, 8, '#fffdf6'); X(g, x + 1, 9 - 2 + 1, neta[x % 6]); X(g, x + 3, 8, '#fffdf6'); X(g, x + 3, 9 - 2 + 1 - 0, neta[(x + 2) % 6]); X(g, x + 5, 9, P.leaf); }
      R(g, 28, 7, 2, 3, '#22202c'); X(g, 28, 6, P.red);
      gsh(g, 0, W, H);
    },
    glow(g) { wash(g, 4, 1, 24, 5, '#f0fbff', 0.3); HL(g, 4, 1, 24, '#ffffff'); }
  });
  D('coffee_machine', {
    w: 2, d: 1, rise: 14, label: 'Espresso bar',
    draw(g, o, W, H) {
      const c2 = o.c2 || P.red, by = H - 1;
      counter(g, 0, by, W, o.c || '#3d5a56', '#d8cdb8'); gsh(g, 0, W, H);
      block(g, 2, 17, 18, 5, 9, STEEL, CHROME, '#3d4152'); R(g, 3, 9, 16, 2, c2); HL(g, 3, 9, 16, sh(c2, 0.3));
      for (let i = 0; i < 4; i++) { R(g, 4 + i * 4, 3, 2, 2, '#fffdf6'); X(g, 4 + i * 4, 4, '#c8c2b6'); }
      for (const x of [6, 13]) { R(g, x, 11, 3, 2, '#16141d'); R(g, x + 1, 13, 4, 1, '#16141d'); R(g, x, 14, 2, 2, '#fffdf6'); }
      px.circle(g, 10.5, 13, 1.2, '#f6f2ea'); X(g, 10, 13, P.red); VL(g, 19, 10, 5, CHROME); X(g, 20, 14, CHROME);
      X(g, 17, 12, P.neonLime); X(g, 4, 12, P.amber);
      R(g, 23, 7, 6, 10, '#16141d'); R(g, 24, 8, 4, 8, '#2a2833'); VL(g, 24, 8, 8, '#4a4e62'); R(g, 25, 14, 2, 2, STEEL);
      outlined(g, W, H, '#3a2418', (t) => { R(t, 23, 2, 6, 2, '#b89a70'); R(t, 24, 4, 4, 3, '#b89a70'); R(t, 24, 3, 4, 3, '#4a2e1e'); px.speckle(t, 24, 3, 4, 3, '#6b4226', 0.4, 3); });
    },
    glow(g) { X(g, 17, 12, P.neonLime); X(g, 4, 12, P.amber); }
  });
  D('soda_fountain', {
    w: 1, d: 1, rise: 14, label: 'Soda fountain',
    draw(g, o, W, H) {
      const by = H - 1; counter(g, 0, by, W, o.c || '#8a5a3c', o.c2 || '#d8cdb8'); gsh(g, 0, W, H);
      block(g, 1, 17, 14, 4, 11, '#3d4152', '#5a5e72');
      const cs = [P.red, P.green, P.orange, P.purple];
      for (let i = 0; i < 4; i++) { R(g, 2 + i * 3, 7, 3, 3, cs[i]); X(g, 2 + i * 3, 7, sh(cs[i], 0.45)); R(g, 3 + i * 3, 11, 1, 2, '#16141d'); }
      R(g, 2, 14, 12, 2, STEELD); for (let x = 3; x < 14; x += 2) X(g, x, 14, '#16141d');
      R(g, 10, 0, 4, 3, '#fffdf6'); HL(g, 10, 1, 4, P.red);
    },
    glow(g) { const cs = [P.red, P.green, P.orange, P.purple]; for (let i = 0; i < 4; i++) R(g, 2 + i * 3, 7, 3, 3, px.rgba(cs[i], 0.8)); }
  });
  function menuContent(g, W, v) {
    for (let p = 0; p < 3; p++) {
      const x = p * 11 + 1;
      HL(g, x + 1, 3, 6, [P.amber, P.neonRed, P.neonCyan][(p + v) % 3]);
      if (p === 1) { R(g, x + 2, 6, 5, 1, P.tan); R(g, x + 2, 7, 5, 1, P.leaf); R(g, x + 2, 8, 5, 1, '#8a4a2a'); R(g, x + 2, 9, 5, 1, P.tan); HL(g, x + 1, 11, 4, P.cream); HL(g, x + 6, 11, 2, P.amber); }
      else for (let l = 0; l < 4; l++) { HL(g, x + 1, 5 + l * 2, 3 + ((l * 3 + p) % 3), P.cream); HL(g, x + 7, 5 + l * 2, 2, P.amber); }
    }
  }
  D('menu_board', {
    w: 2, wall: true, rise: 16, label: 'Menu board', light: { x: 16, y: 10, r: 18, c: '#fff0d0' },
    draw(g, o, W) { for (let p = 0; p < 3; p++) { const x = p * 11; R(g, x, 0, 10, 15, '#5a5e72'); R(g, x + 1, 1, 8, 13, '#191722'); } HL(g, 0, 15, 32, 'rgba(12,8,24,0.3)'); menuContent(g, W, o.v | 0); },
    glow(g, o, W) { for (let p = 0; p < 3; p++) wash(g, p * 11 + 1, 1, 8, 13, '#fff0d0', 0.1); menuContent(g, W, o.v | 0); }
  });
  D('popcorn_machine', {
    w: 1, d: 1, rise: 18, label: 'Popcorn', light: { x: 8, y: 12, r: 14, c: '#ffe890' },
    draw(g, o, W, H) {
      const c = o.c || '#c8312f', by = H - 1;
      R(g, 1, 20, 14, by - 22, sh(c, -0.55)); R(g, 2, 21, 12, by - 24, c); HL(g, 2, 21, 12, P.gold); px.frame(g, 4, 23, 8, 5, P.gold); px.text(g, 'POP', 3, 23, '#fff6c8', { sp: 0 });
      px.circle(g, 4.5, by - 3, 2.4, '#16141d'); px.circle(g, 4.5, by - 3, 1.2, P.gold); R(g, 11, by - 4, 2, 4, '#16141d');
      R(g, 1, 5, 14, 16, '#16141d'); R(g, 2, 6, 12, 14, '#5a4a3a');
      for (let y = 13; y < 20; y++) for (let x = 2; x < 14; x++) if (y > 14 || rnd(x, y, 4) > 0.45) X(g, x, y, rnd(x, y, 8) > 0.5 ? '#fff0a0' : rnd(x, y, 2) > 0.5 ? '#f6d84a' : '#fffdf0');
      R(g, 6, 7, 4, 3, STEEL); HL(g, 6, 7, 4, CHROME); VL(g, 8, 6, 1, STEELD);
      glass(g, 2, 6, 12, 14);
      R(g, 0, 1, 16, 5, sh(c, -0.55)); R(g, 1, 1, 14, 2, sh(c, 0.25)); R(g, 1, 3, 14, 2, c); for (let x = 1; x < 15; x += 2) X(g, x, 5, P.gold);
      gsh(g, 1, 14, H);
    },
    glow(g) { wash(g, 2, 6, 12, 14, '#ffe890', 0.35); HL(g, 2, 6, 12, '#fff8d0'); }
  });
  D('dish_pit', {
    w: 2, d: 1, rise: 8, label: 'Dish pit',
    draw(g, o, W, H) {
      const fy = steelUnit(g, W, H, 13), ty = fy - (H - 14);
      R(g, 2, ty + 2, 14, 7, '#3d4152'); R(g, 3, ty + 3, 12, 5, '#4a8aa8'); HL(g, 3, ty + 3, 12, '#2f6a88'); for (const p of [[4, 5], [6, 4], [10, 6], [12, 4], [8, 5], [13, 6]]) X(g, p[0], ty + p[1], '#f0fbff');
      VL(g, 8, ty - 1, 4, CHROME); HL(g, 8, ty - 2, 4, CHROME); X(g, 11, ty - 1, CHROME); X(g, 11, ty, STEELD); X(g, 6, ty + 1, P.red); X(g, 10, ty + 1, P.blue);
      R(g, 18, ty + 2, 12, 7, '#2f6b47'); for (let x = 19; x < 29; x += 2) { VL(g, x, ty + 2, 6, '#fffdf6'); X(g, x, ty + 2, '#c8c2b6'); }
      for (let i = 0; i < 3; i++) HL(g, 20, fy + 3 - i, 7, i % 2 ? '#c8c2b6' : '#fffdf6');
      R(g, 4, fy + 4, 10, 6, '#3d4152'); R(g, 8, fy + 4, 2, 5, STEELD); VL(g, 22, fy + 5, 5, '#16141d'); X(g, 23, fy + 4, '#16141d');
      gsh(g, 0, W, H);
    }
  });
  D('pass_window', {
    w: 2, wall: true, rise: 22, label: 'Kitchen pass', light: { x: 16, y: 13, r: 18, c: '#ffa050' },
    draw(g, o, W, H) {
      R(g, 0, 0, W, 17, STEELD); R(g, 1, 1, W - 2, 15, '#191722'); HL(g, 2, 9, W - 4, '#3d4152'); for (let x = 4; x < W - 3; x += 5) { VL(g, x, 10, 3, '#2a2833'); X(g, x, 13, '#3d4152'); }
      HL(g, 1, 2, W - 2, STEEL); for (let x = 3; x < W - 4; x += 6) { R(g, x, 3, 3, 4, '#fffdf6'); HL(g, x, 4, 2, '#8a8a90'); HL(g, x, 6, 3, '#c8c2b6'); }
      for (const x of [7, 16, 25]) { VL(g, x, 1, 3, '#16141d'); R(g, x - 2, 4, 5, 2, '#b8703a'); HL(g, x - 2, 4, 5, '#e09a5a'); HL(g, x - 1, 6, 3, P.amber); }
      R(g, 0, 16, W, 5, '#3d4152'); R(g, 0, 16, W, 3, CHROME); HL(g, 0, 18, W, STEEL); HL(g, 0, 21, W, 'rgba(12,8,24,0.3)');
      const fd = [P.red, P.amber, P.leaf]; for (let i = 0; i < 3; i++) { const cx = 7 + i * 9; px.ellipse(g, cx, 15.6, 3, 1.4, '#b8b2a6'); px.ellipse(g, cx, 15, 2.8, 1.2, '#fffdf6'); HL(g, cx - 1, 14, 2, fd[i]); X(g, cx + 1, 15, fd[(i + 1) % 3]); }
    },
    glow(g) { for (const x of [7, 16, 25]) { HL(g, x - 1, 6, 3, '#ffd080'); for (let y = 7; y < 16; y++) wash(g, x - 1 - Math.floor((y - 7) / 3), y, 3 + 2 * Math.floor((y - 7) / 3), 1, '#ffb060', 0.16 - (y - 7) * 0.012); } }
  });

  /* ================= NIGHTLIFE & LEISURE ================= */
  const EQ = [P.neonCyan, '#58b8ff', P.neonViolet, P.neonPink];
  function eqBars(g, x, yb, f, glowOnly) { for (let i = 0; i < 13; i++) { const hgt = 2 + Math.floor(rnd(i, f * 7 + 1, 33) * 7); for (let k = 0; k < hgt; k++) R(g, x + i * 2, yb - k, 1, 1, EQ[Math.min(3, Math.floor(k / 2))]); if (!glowOnly) for (let k = hgt; k < 9; k++) X(g, x + i * 2, yb - k, '#2a2440'); } }
  D('dj_booth', {
    w: 2, d: 1, rise: 10, frames: 2, fps: 3, label: 'DJ booth', light: { x: 16, y: 16, r: 22, c: P.neonPink },
    draw(g, o, W, H) {
      const by = H - 1, z = 14, dp = H - 1 - z, fy = by - z, b = '#1d1b28';
      block(g, 0, by, W, dp, z, b, '#2e2b3c', '#0c0a12');
      for (const cx of [7, 25]) { px.ellipse(g, cx, fy - dp + 5.5, 4.6, 3, '#0c0a12'); px.ellipse(g, cx, fy - dp + 5.2, 4, 2.4, '#33303f'); px.ellipse(g, cx, fy - dp + 5.2, 1.4, 1, cx < 16 ? P.neonPink : P.neonCyan); px.line(g, cx + 4, fy - dp + 3, cx + 2, fy - dp + 5, P.silver); }
      R(g, 13, fy - dp + 2, 6, 7, '#4a4e62'); for (let j = 0; j < 3; j++) { X(g, 14, fy - dp + 3 + j * 2, [P.neonLime, P.amber, P.neonRed][j]); X(g, 16, fy - dp + 3 + j * 2, CHROME); X(g, 17, fy - dp + 4 + j * 2, '#16141d'); }
      px.frame(g, 2, fy + 2, W - 4, z - 5, P.neonPink); R(g, 3, fy + 3, W - 6, z - 7, '#0c0a12'); eqBars(g, 4, fy + z - 6, o.frame);
      gsh(g, 0, W, H);
    },
    glow(g, o, W, H) { const fy = H - 15, dp = H - 15; px.frame(g, 2, fy + 2, W - 4, 9, P.neonPink); eqBars(g, 4, fy + 8, o.frame, true); for (let j = 0; j < 3; j++) X(g, 14, fy - dp + 3 + j * 2, [P.neonLime, P.amber, P.neonRed][j]); px.ellipse(g, 7, fy - dp + 5.2, 1.4, 1, P.neonPink); px.ellipse(g, 25, fy - dp + 5.2, 1.4, 1, P.neonCyan); }
  });
  D('speaker_stack', {
    w: 1, d: 1, rise: 20, label: 'Speakers',
    draw(g, o, W, H) {
      const by = H - 1, dp = 6, z = H - 2 - dp, fy = by - z, b = '#23212e';
      block(g, 1, by, 14, dp, z, b, '#34313f', '#0c0a12');
      const cone = (cy, r) => { px.circle(g, 8, cy, r, '#0c0a12'); px.circle(g, 8, cy, r - 1, '#4a4857'); px.circle(g, 8, cy, r - 2, '#1a1822'); px.circle(g, 8, cy, 1.2, '#5a5868'); X(g, 8 - r + 2, cy - r + 2, '#77748a'); };
      R(g, 5, fy + 2, 6, 3, '#0c0a12'); R(g, 6, fy + 3, 4, 1, '#4a4857'); cone(fy + 10, 4.5);
      HL(g, 1, fy + 15, 14, '#0c0a12'); HL(g, 2, fy + 16, 12, '#34313f'); cone(fy + 22, 5);
      for (const p of [[2, fy + 1], [13, fy + 1], [2, by - 2], [13, by - 2], [2, fy + 14], [13, fy + 14]]) X(g, p[0], p[1], STEEL);
      X(g, 12, fy + 3, P.cyan);
      gsh(g, 1, 14, H);
    },
    glow(g, o, W, H) { X(g, 12, 10, P.cyan); }
  });
  const DF = [P.neonPink, P.neonCyan, P.neonLime, P.neonAmber, P.neonViolet, '#ff6a3a'];
  function danceTiles(g, W, H, f, glow) {
    for (let ty = 0; ty < H; ty += 8) for (let tx = 0; tx < W; tx += 8) {
      const cx = tx / 8, cy = ty / 8, n = (cx * 3 + cy * 5 + f * 2 + ((cx ^ cy) & 1) * (f + 1)) % DF.length, on = ((cx + cy * 2 + f) % 3) !== 0, c = DF[n];
      if (glow) { if (on) wash(g, tx + 1, ty + 1, 6, 6, c, 0.75); continue; }
      R(g, tx, ty, 8, 8, '#0f0d18'); R(g, tx + 1, ty + 1, 6, 6, on ? c : mix(c, '#14121e', 0.72));
      if (on) { HL(g, tx + 1, ty + 1, 6, sh(c, 0.4)); X(g, tx + 2, ty + 2, '#ffffff'); } else HL(g, tx + 1, ty + 1, 6, mix(c, '#14121e', 0.6));
    }
  }
  D('dance_floor', {
    w: 2, d: 2, flat: true, scalable: true, frames: 4, fps: 2, label: 'Dance floor', light(o, W, H) { return { x: W / 2, y: H / 2, r: Math.max(W, H) * 0.8, c: '#d080ff' }; },
    draw(g, o, W, H) { danceTiles(g, W, H, o.frame, false); }, glow(g, o, W, H) { danceTiles(g, W, H, o.frame, true); }
  });
  D('stage', {
    w: 4, d: 2, flat: true, scalable: true, label: 'Stage',
    draw(g, o, W, H) {
      const c = o.c || '#7a5234';
      R(g, 0, 0, W, H, sh(c, -0.55)); R(g, 1, 1, W - 2, H - 6, c);
      for (let y = 1, r = 0; y < H - 5; y += 4, r++) { HL(g, 1, y, W - 2, sh(c, 0.14)); HL(g, 1, y + 3, W - 2, sh(c, -0.25)); for (let x = 6 + (r % 2) * 9; x < W - 1; x += 18) VL(g, x, y, 4, sh(c, -0.25)); }
      R(g, 1, H - 5, W - 2, 1, sh(c, 0.3)); R(g, 1, H - 4, W - 2, 3, '#191722'); for (let x = 5; x < W - 3; x += 8) { R(g, x, H - 7, 2, 2, '#16141d'); X(g, x, H - 7, P.amber); }
    },
    glow(g, o, W, H) { for (let x = 5; x < W - 3; x += 8) { X(g, x, H - 7, '#ffe090'); X(g, x + 1, H - 7, P.amber); } }
  });
  D('mic_stand', {
    w: 1, d: 1, rise: 10, solid: false, label: 'Mic stand',
    draw(g, o, W, H) {
      const by = H - 1; px.line(g, 8, by - 4, 4, by - 1, '#16141d'); px.line(g, 8, by - 4, 12, by - 1, '#16141d'); VL(g, 8, by - 4, 3, '#16141d');
      VL(g, 8, 6, by - 9, STEEL); X(g, 8, 12, CHROME); px.line(g, 8, 6, 10, 4, '#16141d'); R(g, 10, 2, 3, 3, '#3a3d4c'); R(g, 11, 1, 2, 2, CHROME); X(g, 11, 1, '#ffffff');
      R(g, 4, by, 9, 1, SH);
    }
  });
  D('drum_kit', {
    w: 2, d: 2, rise: 6, label: 'Drum kit',
    draw(g, o, W, H) {
      const c = o.c || P.red, by = H - 1, gold = '#e2b84a';
      const drum = (cx, cy, rx, ry, h) => { px.ellipse(g, cx, cy + h, rx + 0.6, ry + 0.6, '#16141d'); R(g, Math.round(cx - rx), Math.round(cy), Math.round(rx * 2), h, c); VL(g, Math.round(cx - rx), Math.round(cy), h, sh(c, 0.3)); px.ellipse(g, cx, cy + h, rx, ry, sh(c, -0.25)); px.ellipse(g, cx, cy, rx + 0.6, ry + 0.6, CHROME); px.ellipse(g, cx, cy, rx - 0.3, ry - 0.3, '#f4efe6'); };
      const cym = (cx, cy, rx) => { VL(g, cx, cy, by - cy - 2, STEELD); px.ellipse(g, cx, cy, rx, 1.6, sh(gold, -0.4)); px.ellipse(g, cx, cy - 0.5, rx, 1.3, gold); HL(g, cx - rx + 2, cy - 1, 3, '#fff0b0'); X(g, cx, cy - 1, '#16141d'); };
      px.ellipse(g, 16, 8, 3.6, 2, '#16141d'); px.ellipse(g, 16, 7.4, 3, 1.5, '#3a3d4c');
      cym(5, 8, 4.5); cym(27, 7, 5);
      drum(10.5, 16, 3.6, 2, 4); drum(21.5, 16, 3.6, 2, 4);
      VL(g, 2, 15, by - 17, STEELD); px.ellipse(g, 2.5, 15, 2.6, 1, gold); px.ellipse(g, 2.5, 13.6, 2.6, 1, gold);
      drum(27, 22, 4, 2.2, 7); VL(g, 23, 28, by - 29, STEEL); VL(g, 30, 28, by - 29, STEEL);
      drum(6, 23, 3.6, 2, 3); VL(g, 6, 27, by - 28, STEELD); px.line(g, 6, by - 4, 3, by - 1, STEELD); px.line(g, 6, by - 4, 9, by - 1, STEELD);
      px.circle(g, 16, 27, 8, '#16141d'); px.circle(g, 16, 27, 7, CHROME); px.circle(g, 16, 27, 6, '#f4efe6'); px.circle(g, 16, 27, 2.2, c); px.textC(g, 'PV', 16.5, 25, '#16141d', { sp: 0 });
      for (const a of [0, 1, 2, 3, 4, 5]) X(g, Math.round(16 + Math.cos(a * 1.047) * 7), Math.round(27 + Math.sin(a * 1.047) * 7), STEELD);
      R(g, 8, by, 17, 1, SH);
    }
  });
  const SYM = { cherry: (g, x, y) => { X(g, x + 1, y, P.leaf); R(g, x, y + 1, 1, 2, P.red); R(g, x + 2, y + 1, 1, 2, P.red); }, seven: (g, x, y) => { HL(g, x, y, 3, P.red); X(g, x + 2, y + 1, P.red); X(g, x + 1, y + 2, P.red); X(g, x + 1, y + 3, P.red); }, bar: (g, x, y) => { R(g, x, y + 1, 3, 2, '#16141d'); }, bell: (g, x, y) => { X(g, x + 1, y, P.gold); R(g, x, y + 1, 3, 2, P.gold); X(g, x + 1, y + 3, P.goldD); }, gem: (g, x, y) => { HL(g, x, y + 1, 3, P.cyan); X(g, x + 1, y, P.cyan); X(g, x + 1, y + 2, P.blue); } };
  const SYMK = ['cherry', 'seven', 'bar', 'bell', 'gem'];
  const SLOTV = ['red', 'violet', 'green', 'blue'];
  const SLOT = [['#b8243a', P.gold], ['#5a2f9a', P.neonCyan], ['#1f6b4a', P.gold], ['#2b4a9a', P.neonPink]];
  D('slot_machine', {
    w: 1, d: 1, rise: 16, frames: 3, fps: 5, label: 'Slot machine', variants: SLOTV,
    light(o) { return { x: 7, y: 10, r: 14, c: SLOT[vi(o, SLOTV)][1] }; },
    draw(g, o, W, H) {
      const s = SLOT[vi(o, SLOTV)], c = s[0], a = s[1], by = H - 1, dp = 6, z = H - 2 - dp, fy = by - z;
      VL(g, 14, fy + 7, 8, STEEL); R(g, 13, fy + 5, 3, 3, '#16141d'); R(g, 14, fy + 5, 2, 2, P.red); X(g, 14, fy + 5, '#ff9a9a');
      block(g, 0, by, 14, dp, z, c);
      R(g, 1, fy + 1, 12, 6, '#16141d'); px.text(g, '777', 2, fy + 2, a); 
      R(g, 1, fy + 8, 12, 7, P.gold); R(g, 2, fy + 9, 10, 5, '#f6f2ea'); VL(g, 5, fy + 9, 5, '#b8b2a6'); VL(g, 8, fy + 9, 5, '#b8b2a6');
      for (let i = 0; i < 3; i++) SYM[SYMK[(i * 2 + o.frame * (i + 1) + vi(o, SLOTV)) % 5]](g, 2 + i * 3, fy + 9 + (o.frame === 1 && i === 1 ? 1 : 0));
      R(g, 1, fy + 16, 12, 3, sh(c, 0.25)); for (let i = 0; i < 3; i++) R(g, 3 + i * 3, fy + 17, 2, 1, [P.neonLime, P.neonAmber, P.neonRed][i]);
      R(g, 3, by - 5, 8, 3, '#0f0e14'); HL(g, 2, by - 2, 10, STEEL); X(g, 5, by - 3, P.gold); X(g, 7, by - 3, P.gold);
      gsh(g, 0, 15, H);
    },
    glow(g, o, W, H) { const s = SLOT[vi(o, SLOTV)], fy = 7; px.text(g, '777', 2, fy + 2, s[1]); wash(g, 2, fy + 9, 10, 5, '#fff8e0', 0.5); for (let i = 0; i < 3; i++) R(g, 3 + i * 3, fy + 17, 2, 1, [P.neonLime, P.neonAmber, P.neonRed][i]); }
  });
  const chips = (g, x, y, n, c) => { for (let i = 0; i < n; i++) { HL(g, x, y - i, 2, i % 2 ? '#f6f2ea' : c); } };
  const cardp = (g, x, y, red) => { R(g, x, y, 2, 3, '#fffdf6'); X(g, x, y + 1, red ? P.red : '#16141d'); };
  D('card_table', {
    w: 2, d: 2, rise: 2, label: 'Blackjack table',
    draw(g, o, W, H) {
      const felt = o.c || '#1f7a4c', wood = '#5a3423', by = H - 1;
      R(g, 12, 22, 8, by - 23, sh(wood, -0.3)); VL(g, 12, 22, by - 23, wood); R(g, 9, by - 2, 14, 2, sh(wood, -0.45)); HL(g, 9, by - 2, 14, wood); R(g, 9, by, 14, 1, SH);
      outlined(g, W, H, sh(wood, -0.65), (t) => {
        for (let x = 0; x < W; x++) {
          const u = (x - 15.5) / 16, yb = Math.round(2 + 20 * Math.sqrt(Math.max(0, 1 - u * u)));
          if (yb <= 3) continue;
          R(t, x, 1, 1, yb - 1, felt); R(t, x, yb, 1, 4, sh(wood, -0.1)); X(t, x, yb, wood);
          R(t, x, Math.max(1, yb - 3), 1, 3, '#2a1c16'); X(t, x, Math.max(1, yb - 3), '#4a352a');
        }
        R(t, 1, 1, W - 2, 1, wood);
      });
      px.dither(g, 3, 2, W - 6, 10, sh(felt, 0.1), 0.2);
      R(g, 9, 2, 14, 3, '#16141d'); for (let i = 0; i < 6; i++) VL(g, 10 + i * 2, 2, 3, [P.red, P.blue, P.green, '#f6f2ea', '#16141d', P.gold][i]);
      R(g, 25, 3, 4, 3, '#16141d'); HL(g, 25, 3, 4, '#4a4e62');
      for (let i = 0; i < 5; i++) { const a = 0.45 + i * 0.56, cx = Math.round(15.5 - Math.cos(a) * 11), cy = Math.round(3 + Math.sin(a) * 11.5); px.frame(g, cx - 1, cy - 1, 4, 3, '#e8d890'); if (i % 2 === 0) { cardp(g, cx - 2, cy - 5, i === 2); cardp(g, cx + 1, cy - 5, i !== 2); } else chips(g, cx, cy, 2 + i, [P.red, P.blue, '#16141d'][i % 3]); }
      cardp(g, 14, 7, true); cardp(g, 17, 7, false);
    }
  });
  D('poker_table', {
    w: 3, d: 2, rise: 2, label: 'Poker table', variants: ['green', 'blue', 'red'],
    draw(g, o, W, H) {
      const felt = o.c || ['#1f7a4c', '#255a9a', '#8f2b3a'][vi(o, ['green', 'blue', 'red'])], wood = '#5a3423', rail = '#2a1c16', by = H - 1;
      for (const x of [10, 33]) { R(g, x, 20, 6, by - 21, sh(wood, -0.3)); VL(g, x, 20, by - 21, wood); R(g, x - 2, by - 2, 10, 2, sh(wood, -0.45)); HL(g, x - 2, by - 2, 10, wood); R(g, x - 2, by, 10, 1, SH); }
      outlined(g, W, H, '#140c0a', (t) => { px.ellipse(t, 24, 14.5, 23.4, 10.4, sh(wood, -0.2)); px.ellipse(t, 24, 11, 23.4, 10.4, rail); px.ellipse(t, 24, 10.4, 22, 9.2, '#4a352a'); px.ellipse(t, 24, 11, 20.4, 8, rail); px.ellipse(t, 24, 11, 19.6, 7.4, felt); });
      px.ellipse(g, 24, 11, 14, 4.6, sh(felt, 0.12)); px.ellipse(g, 24, 11, 13, 3.8, felt);
      for (let i = 0; i < 5; i++) cardp(g, 17 + i * 3, 9, i % 2 === 0);
      chips(g, 33, 12, 3, P.red); chips(g, 36, 11, 4, P.blue); chips(g, 12, 12, 2, '#16141d'); X(g, 30, 8, '#f6f2ea'); X(g, 31, 8, P.gold);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, cx = Math.round(24 + Math.cos(a) * 21.4), cy = Math.round(11 + Math.sin(a) * 8.8); X(g, cx, cy, CHROME); const sx = Math.round(24 + Math.cos(a) * 15.5), sy = Math.round(11 + Math.sin(a) * 5.4); if (i % 2) chips(g, sx, sy, 2 + (i % 3), [P.red, P.green, P.blue, P.gold][i % 4]); else { cardp(g, sx - 1, sy - 1, false); } }
    }
  });
  D('roulette', {
    w: 3, d: 2, rise: 4, label: 'Roulette table',
    draw(g, o, W, H) {
      const felt = o.c || '#1f7a4c', wood = '#5a3423', by = H - 1, z = 11, dp = H - 1 - z, fy = by - z;
      block(g, 0, by, W, dp, z, wood, sh(wood, 0.2)); R(g, 2, 2, W - 4, dp - 3, felt); px.frame(g, 3, fy + 2, W - 6, z - 6, sh(wood, -0.3)); HL(g, 1, by - 3, W - 2, P.goldD);
      px.ellipse(g, 11, 12, 9.6, 8.2, '#2a1c16'); px.ellipse(g, 11, 11.5, 9, 7.6, '#7a4a2e'); px.ellipse(g, 11, 11.5, 7.6, 6.2, '#16141d');
      for (let y = 4; y < 19; y++) for (let x = 3; x < 20; x++) { const dx = (x - 11) / 7.4, dy = (y - 11.5) / 6; const d = dx * dx + dy * dy; if (d < 1 && d > 0.42) { const sgm = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 18); X(g, x, y, sgm === 0 ? '#2fae5a' : sgm % 2 ? '#c8312f' : '#22202c'); } }
      px.ellipse(g, 11, 11.5, 4.4, 3.4, '#8a5a34'); px.ellipse(g, 11, 11, 2, 1.5, P.gold); X(g, 10, 10, '#fff6c8'); px.line(g, 8, 11, 14, 11, P.goldD); X(g, 15, 8, '#ffffff');
      R(g, 22, 4, 2, 9, '#2fae5a'); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { R(g, 24 + i * 2, 4 + j * 3, 2, 3, (i + j) % 2 ? '#c8312f' : '#22202c'); X(g, 24 + i * 2, 4 + j * 3, (i + j) % 2 ? '#e8605a' : '#4a4857'); }
      px.frame(g, 21, 3, 26, 11, '#e8d890'); for (let i = 0; i < 6; i++) { px.frame(g, 22 + i * 4, 14, 5, 5, '#e8d890'); } R(g, 31, 16, 2, 1, '#c8312f'); R(g, 35, 16, 2, 1, '#22202c');
      chips(g, 28, 9, 3, P.blue); chips(g, 39, 6, 2, P.gold); chips(g, 44, 17, 4, P.red); chips(g, 24, 17, 2, '#f6f2ea');
      gsh(g, 0, W, H);
    }
  });
  D('cashier_cage', {
    w: 2, d: 1, rise: 20, label: 'Cashier cage', light: { x: 16, y: 8, r: 18, c: '#ffcf70' },
    draw(g, o, W, H) {
      const wood = o.c || '#4a2c20', b = P.gold, by = H - 1;
      R(g, 0, 0, W, 21, sh(b, -0.6)); R(g, 1, 0, W - 2, 2, sh(b, 0.1)); R(g, 1, 2, W - 2, 6, '#5c1a22'); px.textC(g, 'CASHIER', W / 2 + 0.5, 3, P.neonAmber);
      R(g, 2, 8, W - 4, 12, '#1d2a33'); R(g, 4, 13, 6, 3, '#3d7a4a'); HL(g, 4, 13, 6, '#6fc080'); R(g, 22, 12, 6, 4, '#3d7a4a'); HL(g, 22, 12, 6, '#6fc080'); HL(g, 22, 14, 6, '#2a5a36'); R(g, 13, 10, 6, 2, P.goldD);
      for (let x = 3; x < W - 2; x += 3) { if (x >= 12 && x <= 19) { VL(g, x, 8, 5, b); } else { VL(g, x, 8, 12, b); X(g, x, 8, '#fff6c8'); } }
      HL(g, 2, 13, 10, sh(b, -0.2)); HL(g, 20, 13, 10, sh(b, -0.2)); HL(g, 11, 13, 10, b); px.frame(g, 1, 7, W - 2, 14, b);
      block(g, 0, by, W, 4, 12, wood); HL(g, 1, by - 15, W - 2, sh(wood, 0.4)); px.frame(g, 3, by - 10, W - 6, 6, sh(wood, -0.3)); R(g, 12, by - 9, 8, 3, P.goldD); HL(g, 13, by - 8, 6, '#fff6c8');
      gsh(g, 0, W, H);
    },
    glow(g, o, W) { px.textC(g, 'CASHIER', W / 2 + 0.5, 3, P.neonAmber); wash(g, 2, 8, W - 4, 3, '#ffcf70', 0.3); }
  });
  D('air_hockey', {
    w: 2, d: 1, rise: 6, label: 'Air hockey', light: { x: 16, y: 6, r: 16, c: P.neonCyan },
    draw(g, o, W, H) {
      const by = H - 1, z = 10, dp = H - 1 - z, fy = by - z, b = o.c || '#22305a';
      block(g, 0, by, W, dp, z, b); R(g, 1, 1, W - 2, dp - 1, P.neonCyan); R(g, 2, 2, W - 4, dp - 3, '#f0f6fa');
      VL(g, W / 2, 2, dp - 3, P.blue); px.frame(g, W / 2 - 3, 3, 7, dp - 5, '#8fb8e8'); R(g, 2, 4, 1, 4, P.red); R(g, W - 3, 4, 1, 4, P.red);
      R(g, 6, 5, 3, 2, P.orange); X(g, 7, 5, '#fff0c0'); R(g, 24, 4, 3, 2, P.neonLime); X(g, 25, 4, '#ffffff'); R(g, 13, 7, 2, 1, P.red);
      R(g, 1, fy + 2, W - 2, 2, P.neonPink); HL(g, 1, fy + 5, W - 2, P.neonCyan); R(g, 13, fy + 6, 6, 3, '#16141d'); X(g, 14, fy + 7, P.neonRed); X(g, 17, fy + 7, P.neonRed);
      gsh(g, 0, W, H);
    },
    glow(g, o, W, H) { const dp = H - 11, fy = H - 11; px.frame(g, 1, 1, W - 2, dp - 1, P.neonCyan); wash(g, 2, 2, W - 4, dp - 3, '#e0f8ff', 0.18); R(g, 1, fy + 2, W - 2, 2, P.neonPink); HL(g, 1, fy + 5, W - 2, P.neonCyan); }
  });
  D('cinema_seats', {
    w: 2, d: 1, rise: 8, scalable: true, label: 'Cinema seats', variants: ['back', 'front'],
    draw(g, o, W, H) {
      const c = o.c || '#a8243a', by = H - 1, front = vi(o, ['back', 'front']) === 1, ol = sh(c, -0.62);
      for (let x = 0; x < W; x += 8) {
        R(g, x + 1, by - 5, 6, 4, '#2a2833'); HL(g, x + 1, by - 1, 6, '#16141d'); R(g, x, by, 8, 1, SH);
        if (front) {
          R(g, x, 3, 8, 12, ol); R(g, x + 1, 4, 6, 10, c); HL(g, x + 1, 4, 6, sh(c, 0.3)); HL(g, x + 2, 3, 4, ol); HL(g, x + 2, 4, 4, sh(c, 0.3)); VL(g, x + 4, 6, 6, sh(c, -0.15));
          R(g, x, 13, 8, 6, ol); R(g, x + 1, 14, 6, 3, sh(c, 0.2)); HL(g, x + 1, 17, 6, sh(c, -0.2));
        } else {
          R(g, x, 4, 8, 15, ol); R(g, x + 1, 5, 6, 13, sh(c, -0.12)); HL(g, x + 2, 4, 4, sh(c, 0.3)); HL(g, x + 1, 5, 6, sh(c, 0.18)); px.frame(g, x + 2, 8, 4, 7, sh(c, -0.3)); X(g, x + 3, 16, P.gold);
        }
        R(g, x, 12, 1, 4, '#16141d'); R(g, x + 7, 12, 1, 4, '#16141d'); X(g, x + 7, 12, '#4a4e62');
      }
    }
  });
  function movie(g, x, y, w, h, f) {
    if (f === 0) {
      px.bands(g, x, y, w, h - 8, ['#3a2a6a', '#7a3a8a', '#c8507a', '#f0855a', '#f6c060']); px.ellipse(g, x + w * 0.62, y + h - 10, 6, 6, '#fff0a0');
      R(g, x, y + h - 8, w, 8, '#2a1c3a'); for (let i = 0; i < w; i++) { const hh = Math.round(3 + 3 * Math.sin(i * 0.19) + 2 * Math.sin(i * 0.53)); R(g, x + i, y + h - 8 - hh, 1, hh, '#3a2448'); }
      px.line(g, x + w / 2 - 8, y + h - 1, x + w / 2 + 2, y + h - 8, '#f6c060'); px.line(g, x + w / 2 + 12, y + h - 1, x + w / 2 + 4, y + h - 8, '#f6c060');
    } else if (f === 1) {
      R(g, x, y, w, h, '#101a3a'); for (let i = 0; i < 26; i++) X(g, x + Math.floor(rnd(i, 1, 77) * w), y + Math.floor(rnd(i, 2, 77) * 10), '#c8d6ff');
      for (let i = 0; i < w; i += 6) { const hh = 6 + Math.floor(rnd(i, 3, 5) * 11); R(g, x + i, y + h - 5 - hh, 5, hh, '#1c1830'); for (let k = 1; k < hh - 1; k += 2) if (rnd(i, k, 9) > 0.4) X(g, x + i + 1 + (k % 3), y + h - 5 - hh + k, P.amber); }
      R(g, x, y + h - 5, w, 5, '#22202c'); HL(g, x + 6, y + h - 3, 26, P.neonRed); HL(g, x + 30, y + h - 3, 5, '#ffffff'); HL(g, x + 44, y + h - 2, 22, '#ffffff'); HL(g, x + 64, y + h - 2, 5, P.neonRed);
    } else {
      R(g, x, y, w, h, '#0c0a16'); px.textC(g, 'STARLIGHT', x + w / 2, y + 3, P.neonAmber, { scale: 2 }); px.textC(g, 'PICTURES', x + w / 2, y + 16, '#f4efe6', { sp: 2 });
      for (let i = 0; i < 9; i++) { const sx = x + 6 + i * 8, sy = y + 24 - (i % 2); X(g, sx, sy, '#fff6c8'); X(g, sx - 1, sy, P.goldD); X(g, sx + 1, sy, P.goldD); X(g, sx, sy - 1, P.goldD); X(g, sx, sy + 1, P.goldD); }
    }
  }
  D('cinema_screen', {
    w: 6, wall: true, rise: 36, frames: 3, fps: 0.35, label: 'Cinema screen', light: { x: 48, y: 22, r: 64, c: '#aac8ff' },
    draw(g, o, W, H) {
      const c = '#8f1f30';
      R(g, 8, 4, W - 16, H - 5, '#0c0a12'); R(g, 9, 5, W - 18, H - 7, '#22202c'); movie(g, 10, 6, W - 20, H - 9, o.frame);
      for (const x0 of [0, W - 9]) { R(g, x0, 0, 9, H, sh(c, -0.55)); for (let i = 0; i < 4; i++) { R(g, x0 + 1 + i * 2, 3, 1, H - 4, sh(c, 0.2)); R(g, x0 + 2 + i * 2, 3, 1, H - 4, sh(c, -0.2)); } R(g, x0 + 1, H - 9, 7, 2, P.gold); }
      R(g, 0, 0, W, 4, sh(c, -0.55)); R(g, 1, 0, W - 2, 3, c); HL(g, 1, 0, W - 2, sh(c, 0.3)); for (let x = 2; x < W - 2; x += 6) { R(g, x, 3, 4, 2, c); HL(g, x + 1, 5, 2, sh(c, -0.2)); X(g, x + 1, 6, P.gold); }
    },
    glow(g, o, W, H) { movie(g, 10, 6, W - 20, H - 9, o.frame); }
  });
  D('ticket_booth', {
    w: 2, d: 1, rise: 20, label: 'Ticket booth', light: { x: 16, y: 12, r: 22, c: '#ffd890' },
    draw(g, o, W, H) {
      const c = o.c || '#7a2030', by = H - 1, dp = 7, z = H - 2 - dp, fy = by - z;
      block(g, 0, by, W, dp, z, c);
      R(g, 1, fy + 1, W - 2, 8, '#191722'); for (let x = 2; x < W - 2; x += 3) X(g, x, fy + 1, x % 2 ? P.amber : '#fff6c8'); px.textC(g, 'TICKETS', W / 2 + 0.5, fy + 3, P.cream); HL(g, 1, fy + 9, W - 2, P.gold);
      R(g, 4, fy + 10, W - 8, 10, P.gold); R(g, 5, fy + 11, W - 10, 8, '#3a2a24'); R(g, 13, fy + 13, 6, 6, '#22161a'); px.circle(g, 16, fy + 13.5, 2, P.skin[2]); R(g, 13, fy + 16, 6, 3, '#2b4a86');
      glass(g, 5, fy + 11, W - 10, 8); px.circle(g, 9, fy + 15, 1.2, P.goldD); R(g, 12, fy + 18, 8, 1, '#0f0e14');
      R(g, 2, fy + 20, W - 4, 2, sh(c, 0.3)); HL(g, 2, fy + 20, W - 4, P.gold);
      R(g, 5, fy + 23, 9, 3, '#191722'); HL(g, 6, fy + 24, 7, P.neonCyan); R(g, 18, fy + 23, 9, 3, '#191722'); HL(g, 19, fy + 24, 5, P.neonPink);
      gsh(g, 0, W, H);
    },
    glow(g, o, W, H) { const fy = 8; for (let x = 2; x < W - 2; x += 3) X(g, x, fy + 1, '#fff0b0'); px.textC(g, 'TICKETS', W / 2 + 0.5, fy + 3, 'rgba(255,240,200,0.8)'); wash(g, 5, fy + 11, W - 10, 8, '#ffd890', 0.3); HL(g, 6, fy + 24, 7, P.neonCyan); HL(g, 19, fy + 24, 5, P.neonPink); }
  });
  const POSTERS = ['action', 'romance', 'scifi', 'horror', 'gig', 'comedy'];
  D('poster_frame', {
    w: 1, wall: true, rise: 20, label: 'Poster', variants: POSTERS,
    draw(g, o, W, H) {
      const k = vn(o, POSTERS), x = 3, y = 3, w = 10, h = 13;
      R(g, 1, 1, 14, 18, '#16141d'); R(g, 2, 2, 12, 16, o.c || P.goldD); HL(g, 2, 2, 12, P.gold);
      if (k === 'action') { px.bands(g, x, y, w, h, ['#f6c060', '#f0855a', '#c8312f', '#7a1c2a']); R(g, x + 4, y + 4, 2, 2, '#16141d'); R(g, x + 3, y + 6, 4, 4, '#16141d'); X(g, x + 7, y + 6, '#16141d'); X(g, x + 8, y + 5, '#fff0a0'); R(g, x + 1, y + 11, 8, 1, '#fffdf6'); }
      else if (k === 'romance') { px.bands(g, x, y, w, h, ['#5a2f7a', '#a03a8a', '#e56aa8', '#f0a0b4']); px.circle(g, x + 3, y + 6, 2, '#2a1830'); px.circle(g, x + 7, y + 6, 2, '#2a1830'); X(g, x + 5, y + 3, P.red); X(g, x + 4, y + 2, P.red); X(g, x + 6, y + 2, P.red); R(g, x + 2, y + 11, 6, 1, '#fffdf6'); }
      else if (k === 'scifi') { R(g, x, y, w, h, '#0f1a3a'); for (let i = 0; i < 7; i++) X(g, x + (i * 7) % w, y + (i * 5) % 8, '#c8d6ff'); px.circle(g, x + 6, y + 5, 3, P.cyan); px.circle(g, x + 5.4, y + 4.4, 1.6, '#b0f6ff'); px.line(g, x + 1, y + 9, x + 9, y + 2, P.neonPink); R(g, x + 1, y + 11, 8, 1, P.neonCyan); }
      else if (k === 'horror') { R(g, x, y, w, h, '#0c0a12'); px.ellipse(g, x + 5, y + 6, 4, 4.4, '#1d2a24'); X(g, x + 3, y + 5, P.neonRed); X(g, x + 6, y + 5, P.neonRed); HL(g, x + 3, y + 8, 4, '#0c0a12'); R(g, x + 1, y + 10, 8, 1, P.neonLime); X(g, x + 2, y + 11, P.neonLime); X(g, x + 6, y + 11, P.neonLime); X(g, x + 6, y + 12, P.neonLime); }
      else if (k === 'gig') { R(g, x, y, w, h, P.yellow); px.line(g, x + 7, y + 1, x + 3, y + 6, '#16141d'); HL(g, x + 3, y + 6, 4, '#16141d'); px.line(g, x + 6, y + 6, x + 2, y + 10, '#16141d'); R(g, x + 1, y + 11, 8, 1, P.red); X(g, x + 1, y + 1, P.red); X(g, x + 8, y + 9, P.red); }
      else { R(g, x, y, w, h, P.sky); R(g, x, y + 9, w, 4, P.leaf); px.circle(g, x + 2, y + 2, 1.6, P.yellow); px.ellipse(g, x + 6, y + 7, 2.6, 3, P.orange); X(g, x + 5, y + 6, '#16141d'); X(g, x + 7, y + 6, '#16141d'); HL(g, x + 5, y + 8, 3, '#fffdf6'); R(g, x + 1, y + 11, 8, 1, P.red); }
      glass(g, x, y, w, h);
    }
  });

  /* ================= STREET & MARKET ================= */
  function awning(g, x, y, w, h, c, c2, sw) {
    R(g, x, y, w, h + 1, sh(c, -0.6));
    for (let i = 0; i < w - 2; i++) { const cc = Math.floor(i / sw) % 2 ? c2 : c; R(g, x + 1 + i, y + 1, 1, h - 4, sh(cc, 0.12)); HL(g, x + 1 + i, y + 1, 1, sh(cc, 0.4)); R(g, x + 1 + i, y + h - 3, 1, 3, sh(cc, -0.14)); X(g, x + 1 + i, y + h - 3, sh(cc, -0.35)); if (Math.floor(i / 2) % 2 === 0) X(g, x + 1 + i, y + h, sh(cc, -0.2)); }
  }
  const STALL = ['produce', 'fish', 'spices', 'textiles', 'electronics', 'streetfood', 'flowers', 'trinkets'];
  const STALLC = { produce: P.green, fish: P.blue, spices: P.orange, textiles: P.purple, electronics: '#3a6a9a', streetfood: P.red, flowers: P.pink, trinkets: '#c8312f' };
  D('market_stall', {
    w: 3, d: 2, rise: 22, label: 'Market stall', variants: STALL, light: { x: 24, y: 22, r: 32, c: '#ffd27a' },
    draw(g, o, W, H) {
      const k = vn(o, STALL), c = o.c || STALLC[k], by = H - 1, wood = P.wood;
      R(g, 3, 14, W - 6, 14, 'rgba(12,8,24,0.22)');
      post(g, 1, 12, by - 13, wood); post(g, W - 3, 12, by - 13, wood);
      /* hanging goods */
      if (k === 'textiles') for (let i = 0; i < 6; i++) { const cc = [P.red, P.amber, P.teal, P.purple, P.pink, P.blue][i]; R(g, 5 + i * 7, 14, 5, 10 + (i % 3) * 2, cc); VL(g, 5 + i * 7, 14, 10 + (i % 3) * 2, sh(cc, 0.3)); HL(g, 5 + i * 7, 18, 5, sh(cc, -0.3)); X(g, 7 + i * 7, 16, P.gold); }
      if (k === 'trinkets') for (let i = 0; i < 5; i++) { VL(g, 7 + i * 8, 14, 2, '#16141d'); R(g, 6 + i * 8, 16, 3, 4, P.red); X(g, 6 + i * 8, 16, '#ff8a80'); HL(g, 6 + i * 8, 20, 3, P.gold); X(g, 7 + i * 8, 21, P.gold); }
      if (k === 'electronics') for (let i = 0; i < 4; i++) { px.frame(g, 6 + i * 10, 15, 5, 5, '#16141d'); R(g, 6 + i * 10, 19, 2, 2, [P.red, P.cyan, P.lime, P.white][i]); R(g, 9 + i * 10, 19, 2, 2, [P.red, P.cyan, P.lime, P.white][i]); }
      if (k === 'streetfood') { R(g, 30, 15, 12, 8, '#16141d'); R(g, 31, 16, 10, 6, '#f6f2ea'); for (let l = 0; l < 3; l++) { HL(g, 32, 17 + l * 2, 5, P.red); HL(g, 38, 17 + l * 2, 2, '#16141d'); } }
      /* table */
      block(g, 2, by, W - 4, 14, 10, sh(c, -0.1), '#c9a56e'); for (let x = 5; x < W - 4; x += 5) VL(g, x, by - 9, 7, sh(c, -0.3)); HL(g, 3, by - 3, W - 6, sh(c, 0.2));
      const ty = by - 24;
      const crate = (x, y, fill) => { R(g, x, y, 10, 6, sh(wood, -0.5)); R(g, x + 1, y + 1, 8, 4, sh(wood, -0.2)); fill(x + 1, y + 1); };
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
        const x = 4 + i * 10, y = ty + 1 + j * 6, n = i + j * 4;
        if (k === 'produce') crate(x, y, (a, b) => { const cc = [P.red, P.orange, P.leaf, P.yellow, P.purple, P.lime, '#b98a5a', P.red][n]; for (let q = 0; q < 3; q++) { item(g, 'round', a + q * 3 - (q ? 1 : 0), b + 4, 3, cc, 0); } X(g, a + 7, b + 1, sh(cc, 0.3)); });
        else if (k === 'fish') crate(x, y, (a, b) => { R(g, a, b, 8, 4, '#dceef6'); const cc = n % 3 === 2 ? '#f0957a' : '#8fa6c0'; R(g, a + 1, b + 1, 5, 2, cc); HL(g, a + 1, b + 1, 4, sh(cc, 0.4)); X(g, a + 6, b, cc); X(g, a + 6, b + 3, cc); X(g, a + 1, b + 1, '#16141d'); });
        else if (k === 'spices') { const cc = ['#c8412a', '#e8a82a', '#8aa040', '#6b4226', '#f0c84a', '#b8322f', '#d98a3a', '#3f7a40'][n]; px.ellipse(g, x + 5, y + 3.4, 4.4, 2.6, '#8a7a62'); px.ellipse(g, x + 5, y + 3, 3.8, 2, cc); px.ellipse(g, x + 4.5, y + 2.4, 2, 0.9, sh(cc, 0.3)); }
        else if (k === 'textiles') { const cc = [P.red, P.teal, P.amber, P.purple, P.blue, P.pink, P.green, P.orange][n]; R(g, x, y + 1, 9, 4, sh(cc, -0.5)); R(g, x, y + 1, 8, 3, cc); HL(g, x, y + 1, 8, sh(cc, 0.35)); X(g, x + 8, y + 2, '#f6f2ea'); for (let q = 2; q < 8; q += 3) X(g, x + q, y + 3, P.gold); }
        else if (k === 'electronics') { if (j === 0) { R(g, x, y, 8, 5, '#22202c'); R(g, x + 1, y + 1, 6, 3, [P.cyan, P.sky, P.pink, P.mint][i]); X(g, x + 1, y + 1, '#ffffff'); } else for (let q = 0; q < 3; q++) lay(g, 'phones', x + q * 3, y + 1, 0.5, [P.cyan, P.pink, P.amber][q]); }
        else if (k === 'streetfood') { if (j === 0 && i < 2) { R(g, x, y, 10, 5, '#16141d'); R(g, x + 1, y + 1, 8, 3, '#5a1c10'); for (let q = 0; q < 4; q++) { VL(g, x + 1 + q * 2, y, 5, '#8a4a2a'); X(g, x + 1 + q * 2, y + 2, P.orange); } } else if (j === 0) { px.ellipse(g, x + 5, y + 3, 4, 2.4, STEELD); px.ellipse(g, x + 5, y + 2.6, 3.4, 1.8, i === 2 ? '#e8c890' : '#c8412a'); } else { px.ellipse(g, x + 4, y + 3, 3, 1.6, '#b8b2a6'); px.ellipse(g, x + 4, y + 2.6, 2.6, 1.2, '#fffdf6'); X(g, x + 3, y + 2, [P.amber, P.leaf, P.red, P.orange][i]); X(g, x + 5, y + 2, [P.red, P.amber, P.leaf, P.yellow][i]); } }
        else if (k === 'flowers') { const cc = [P.red, P.yellow, P.pink, '#fff6f0', P.violet, P.orange, P.rose, P.magenta][n]; R(g, x + 1, y + 2, 7, 4, STEELD); for (let q = 0; q < 7; q++) { const fx = x + 1 + q, fy2 = y + (q % 2) - 1 + (q % 3 === 0 ? 1 : 0); R(g, fx, fy2, 1, 2, cc); X(g, fx, fy2, sh(cc, 0.4)); if (q % 3 === 1) X(g, fx, fy2 + 2, P.leaf); } }
        else { const cc = [P.gold, P.red, P.teal, P.gold, P.violet, P.red, P.gold, P.cyan][n]; R(g, x, y + 1, 9, 4, '#3a1a24'); for (let q = 0; q < 4; q++) { X(g, x + 1 + q * 2, y + 2, cc); X(g, x + 1 + q * 2, y + 3, q % 2 ? P.gold : sh(cc, -0.3)); } }
      }
      for (const x of [9, 29]) { R(g, x, ty - 3, 5, 4, '#f6f2ea'); HL(g, x + 1, ty - 2, 3, P.red); HL(g, x + 1, ty, 2, '#16141d'); }
      /* canopy */
      awning(g, 0, 0, W, 13, c, o.c2 || '#f4efe6', 4);
      for (let i = 0; i < 7; i++) { const x = 5 + i * 6.3, y = 14 + Math.round(Math.sin((i / 6) * Math.PI) * 1.4); X(g, Math.round(x), y, '#fff0a0'); }
      gsh(g, 1, W - 2, H);
    },
    glow(g, o, W, H) { for (let i = 0; i < 7; i++) { const x = Math.round(5 + i * 6.3), y = 14 + Math.round(Math.sin((i / 6) * Math.PI) * 1.4); X(g, x, y, '#fff6c8'); wash(g, x - 1, y - 1, 3, 3, '#ffd27a', 0.35); } if (vn(o, STALL) === 'streetfood') for (let q = 0; q < 8; q++) X(g, 5 + q * 2 + (q > 3 ? 2 : 0), H - 22, P.orange); }
  });
  const CART = ['hotdog', 'pretzel', 'kebab', 'taco', 'boba', 'icecream'];
  const CARTC = { hotdog: ['#c8312f', P.yellow], pretzel: ['#8a5a34', P.cream], kebab: ['#2f6b47', '#f4efe6'], taco: ['#e2803a', P.teal], boba: ['#f0a0c0', '#fff6f0'], icecream: ['#f4f6fa', P.sky] };
  D('food_cart', {
    w: 2, d: 1, rise: 26, label: 'Food cart', variants: CART, light: { x: 16, y: 20, r: 18, c: '#ffe0a0' },
    draw(g, o, W, H) {
      const k = vn(o, CART), cc = CARTC[k], c = o.c || cc[0], c2 = o.c2 || cc[1], by = H - 1, uc = k === 'icecream' ? P.pink : c;
      R(g, 15, 9, 2, 16, STEEL); VL(g, 15, 9, 16, CHROME);
      /* cart body */
      const cb = by - 3;
      R(g, 29, cb - 16, 2, 3, STEEL); HL(g, 28, cb - 17, 4, STEELD);
      block(g, 2, cb, 27, 7, 12, c); R(g, 3, cb - 9, 25, 2, c2); HL(g, 3, cb - 9, 25, sh(c2, 0.3));
      const ty = cb - 19;
      if (k === 'hotdog') { R(g, 4, ty + 2, 9, 4, STEELD); R(g, 5, ty + 2, 7, 3, CHROME); R(g, 14, ty + 2, 9, 4, STEELD); R(g, 15, ty + 2, 7, 3, CHROME); R(g, 24, ty + 1, 2, 4, P.red); R(g, 26, ty + 1, 2, 4, P.yellow); R(g, 11, cb - 6, 9, 3, P.tan); HL(g, 12, cb - 5, 7, '#c8412a'); HL(g, 12, cb - 6, 7, sh(P.tan, 0.3)); }
      else if (k === 'pretzel') { R(g, 4, ty, 20, 6, '#16141d'); R(g, 5, ty + 1, 18, 4, '#f3e3b3'); for (let i = 0; i < 4; i++) { px.frame(g, 6 + i * 4, ty + 1, 4, 4, '#9a5a2a'); X(g, 7 + i * 4, ty + 2, '#fff6f0'); } glass(g, 5, ty + 1, 18, 4); px.frame(g, 12, cb - 7, 5, 5, '#f3e3b3'); X(g, 14, cb - 5, '#f3e3b3'); }
      else if (k === 'kebab') { R(g, 5, ty - 5, 1, 11, STEEL); R(g, 3, ty - 3, 5, 7, '#8a4a2a'); R(g, 4, ty - 4, 3, 1, '#a86a3a'); VL(g, 3, ty - 3, 7, '#b8703a'); X(g, 6, ty, '#5a2c16'); X(g, 4, ty + 2, '#5a2c16'); R(g, 9, ty - 3, 2, 8, '#16141d'); VL(g, 9, ty - 2, 6, P.orange); R(g, 14, ty + 2, 6, 3, '#f3e3b3'); R(g, 22, ty + 2, 3, 3, P.leaf); R(g, 25, ty + 2, 3, 3, P.red); HL(g, 7, cb - 5, 18, P.tan); for (let i = 0; i < 5; i++) { const kc = ['#8a4a2a', P.leaf, '#8a4a2a', P.red, '#8a4a2a'][i]; R(g, 9 + i * 3, cb - 6, 2, 3, kc); X(g, 9 + i * 3, cb - 6, sh(kc, 0.4)); } }
      else if (k === 'taco') { for (let i = 0; i < 4; i++) { px.ellipse(g, 6 + i * 6, ty + 3.6, 2.6, 1.8, STEELD); px.ellipse(g, 6 + i * 6, ty + 3.2, 2, 1.2, [P.red, P.leaf, P.yellow, '#f6f2ea'][i]); } for (let x = 4; x < 27; x += 4) { X(g, x, cb - 6, c2); X(g, x + 1, cb - 5, c2); X(g, x + 2, cb - 4, c2); X(g, x + 3, cb - 5, c2); } }
      else if (k === 'boba') { for (let i = 0; i < 5; i++) { const cu = [P.rose, '#c6b8f0', P.mint, '#f3e3b3', P.sky][i]; R(g, 4 + i * 4, ty, 3, 5, cu); HL(g, 4 + i * 4, ty, 3, '#fffdf6'); X(g, 5 + i * 4, ty + 4, '#3a2418'); X(g, 5 + i * 4, ty - 2, P.magenta); X(g, 5 + i * 4, ty - 1, P.magenta); } R(g, 24, ty, 4, 5, STEEL); for (let x = 5; x < 27; x += 3) X(g, x, cb - 5 + (x % 2), '#3a2418'); }
      else { R(g, 4, ty + 2, 8, 4, STEELD); R(g, 5, ty + 2, 6, 3, CHROME); R(g, 13, ty + 2, 8, 4, STEELD); R(g, 14, ty + 2, 6, 3, CHROME); for (let i = 0; i < 2; i++) { const sx = 22 + i * 4, sc = [P.pink, P.mint][i]; R(g, sx, ty + 2, 3, 2, '#d9a860'); X(g, sx + 1, ty + 4, '#b8823a'); R(g, sx, ty, 3, 2, sc); X(g, sx + 1, ty - 1, sc); X(g, sx, ty, sh(sc, 0.5)); } X(g, 15, cb - 7, P.pink); R(g, 14, cb - 6, 3, 2, P.pink); R(g, 14, cb - 4, 3, 1, '#d9a860'); X(g, 15, cb - 3, '#d9a860'); }
      for (const wx of [8, 23]) { px.circle(g, wx, by - 3, 3.4, '#16141d'); px.circle(g, wx, by - 3, 2.2, '#3a3d4c'); px.circle(g, wx, by - 3, 1, STEEL); R(g, wx - 3, by, 7, 1, SH); }
      /* umbrella */
      outlined(g, W, H, sh(uc, -0.6), (t) => {
        for (let y = 0; y < 10; y++) { const hw = 3 + 12.5 * Math.sqrt(y / 9); for (let x = Math.round(16 - hw); x < Math.round(16 + hw); x++) { const s = Math.floor((((x - 16) / hw) + 1) * 3.001); const col = s % 2 ? c2 : uc; X(t, x, y, y < 3 ? sh(col, 0.25) : y > 7 ? sh(col, -0.18) : col); } }
        for (let x = 1; x < 31; x += 4) R(t, x, 10, 2, 1, sh(uc, -0.2));
      });
      X(g, 16, 0, P.gold); X(g, 20, 12, '#fff0a0');
    },
    glow(g, o) { X(g, 20, 12, '#fff6c8'); wash(g, 19, 11, 3, 3, '#ffd27a', 0.4); if (vn(o, CART) === 'kebab') VL(g, 9, 15, 6, P.orange); }
  });
  D('newsstand', {
    w: 2, d: 1, rise: 20, label: 'Newsstand', light: { x: 16, y: 14, r: 22, c: '#fff0c8' },
    draw(g, o, W, H) {
      const c = o.c || '#2f6b47', by = H - 1, ol = sh(c, -0.6);
      R(g, 1, 9, W - 2, by - 9, ol); R(g, 2, 10, W - 4, 14, '#221c1a');
      const cov = [P.red, P.amber, P.cyan, P.pink, P.lime, '#f6f2ea', P.purple, P.orange, P.blue];
      for (let j = 0; j < 3; j++) { for (let i = 0; i < 7; i++) { const cc = cov[(i * 2 + j * 3) % cov.length], x = 3 + i * 4, y = 11 + j * 4; R(g, x, y, 3, 3, cc); HL(g, x, y, 3, '#fffdf6'); X(g, x + 1, y + 2, sh(cc, -0.4)); } HL(g, 2, 14 + j * 4, W - 4, '#5a4a3a'); }
      R(g, 1, 9, 3, by - 10, c); VL(g, 2, 9, by - 10, sh(c, 0.25)); R(g, W - 4, 9, 3, by - 10, c); VL(g, W - 2, 9, by - 10, sh(c, -0.25));
      R(g, 1, 23, W - 2, 3, sh(P.wood, -0.5)); R(g, 2, 23, W - 4, 2, P.woodL);
      R(g, 4, 26, W - 8, by - 27, sh(c, -0.2)); for (let s = 0; s < 3; s++) { const x = 5 + s * 8; R(g, x, 27, 6, 6, '#8a8474'); for (let l = 0; l < 3; l++) { R(g, x, 27 + l * 2, 6, 1, l % 2 ? '#e4dfd2' : '#f6f2ea'); } HL(g, x + 1, 27, 4, '#16141d'); VL(g, x + 3, 27, 6, '#b89a70'); }
      for (let i = 0; i < 3; i++) { R(g, 26, 26 + i * 2, 3, 2, [P.red, P.yellow, P.lime][i]); }
      R(g, 0, 0, W, 10, ol); R(g, 1, 0, W - 2, 3, sh(c, 0.3)); R(g, 1, 3, W - 2, 6, c); HL(g, 1, 3, W - 2, sh(c, 0.15)); px.textC(g, 'NEWS', W / 2 + 0.5, 4, P.cream); for (let x = 2; x < W - 1; x += 3) X(g, x, 10, sh(c, -0.2));
      gsh(g, 0, W, H);
    },
    glow(g, o, W) { wash(g, 4, 10, W - 8, 14, '#fff0c8', 0.28); HL(g, 4, 10, W - 8, '#fffbe6'); }
  });
  const CRATE = ['wood', 'plastic', 'cardboard', 'produce'];
  D('crate_stack', {
    w: 1, d: 1, rise: 12, label: 'Crates', variants: CRATE,
    draw(g, o, W, H) {
      const k = vn(o, CRATE), by = H - 1, c = k === 'plastic' ? (o.c || P.blue) : k === 'cardboard' ? '#c2a06a' : P.wood;
      const one = (x, b, w, z, i) => {
        block(g, x, b, w, 6, z, c);
        if (k === 'wood' || k === 'produce') { for (let y = b - z + 3; y < b - 2; y += 3) HL(g, x + 1, y, w - 2, sh(c, -0.3)); VL(g, x + 2, b - z + 1, z - 2, sh(c, -0.2)); VL(g, x + w - 3, b - z + 1, z - 2, sh(c, -0.2)); if (k === 'wood') px.line(g, x + 3, b - 3, x + w - 4, b - z + 2, sh(c, -0.22)); }
        else if (k === 'plastic') { for (let yy = b - z + 3; yy < b - 2; yy += 2) for (let xx = x + 2; xx < x + w - 2; xx += 2) X(g, xx, yy, sh(c, -0.45)); R(g, x + w / 2 - 2, b - z + 1, 4, 1, sh(c, -0.5)); }
        else { VL(g, x + (w >> 1), b - z - 5, z + 4, '#e8d8b0'); R(g, x + 2, b - z + 3, 4, 3, '#f6f2ea'); HL(g, x + 2, b - z + 4, 3, '#16141d'); X(g, x + w - 4, b - 4, P.red); X(g, x + w - 4, b - 5, P.red); X(g, x + w - 5, b - 4, P.red); X(g, x + w - 3, b - 4, P.red); }
        if (i && (k === 'produce' || k === 'plastic')) { const pal = k === 'produce' ? [P.red, P.orange, P.leaf] : ['#f6f2ea', '#e4e6ec']; R(g, x + 2, b - z - 4, w - 4, 3, sh(c, -0.5)); for (let q = 0; q < 3; q++) k === 'produce' ? item(g, 'round', x + 2 + q * 3, b - z - 1, 3, pal[q], 0) : (R(g, x + 2 + q * 3, b - z - 4, 2, 3, pal[q % 2]), X(g, x + 2 + q * 3, b - z - 5, [P.blue, P.red, P.blue][q])); }
      };
      one(1, by, 14, 9, 0); one(2, by - 9, 12, 8, 1);
      gsh(g, 1, 14, H);
    }
  });

  /* ================= AUTOMOTIVE RETAIL ================= */
  D('tire_rack', {
    w: 2, d: 1, rise: 18, label: 'Tyre rack',
    draw(g, o, W, H) {
      const c = o.c || '#c8552a', by = H - 1;
      const tyre = (cx, cy, alloy) => { px.circle(g, cx, cy, 5, '#0c0a12'); px.circle(g, cx, cy, 4.4, '#2a2833'); px.circle(g, cx, cy, 2.4, alloy ? STEEL : '#0f0e14'); if (alloy) { px.circle(g, cx, cy, 1, '#16141d'); X(g, cx - 1, cy - 2, CHROME); } for (let a = 0; a < 6; a++) X(g, Math.round(cx + Math.cos(a * 1.05 + 0.4) * 4), Math.round(cy + Math.sin(a * 1.05 + 0.4) * 4), '#4a4857'); X(g, Math.round(cx - 3), Math.round(cy - 3), '#5a5868'); };
      post(g, 0, 1, by - 1, c); post(g, W - 2, 1, by - 1, c);
      for (let r = 0; r < 2; r++) { const cy = 9 + r * 14; R(g, 2, cy + 5, W - 4, 2, sh(c, -0.4)); HL(g, 2, cy + 5, W - 4, c); for (let i = 0; i < 3; i++) tyre(6.5 + i * 9.5, cy, r === 1); }
      R(g, 13, 2, 6, 3, P.yellow); HL(g, 14, 3, 4, '#16141d');
      gsh(g, 0, W, H);
    }
  });
  const OIL = ['#e2b93a', '#c8312f', '#2b5aa8', '#4a4658'], OILV = ['gold', 'red', 'blue', 'black'];
  D('oil_display', {
    w: 1, d: 1, rise: 14, label: 'Oil display', variants: OILV,
    draw(g, o, W, H) {
      const c = o.c || OIL[vi(o, OILV)], by = H - 1;
      const jug = (x, y) => { R(g, x, y, 4, 5, sh(c, -0.55)); R(g, x, y + 1, 3, 3, c); X(g, x, y + 1, sh(c, 0.4)); X(g, x + 1, y + 2, '#f6f2ea'); R(g, x + 1, y - 1, 2, 2, '#16141d'); X(g, x + 3, y + 1, '#16141d'); };
      R(g, 1, by - 4, 14, 4, '#0f0e14'); R(g, 2, by - 4, 12, 2, '#3a3d4c'); HL(g, 2, by - 4, 12, '#5a5e72');
      for (let i = 0; i < 3; i++) jug(2 + i * 4, by - 9); for (let i = 0; i < 2; i++) jug(4 + i * 4, by - 15); jug(6, by - 21);
      R(g, 9, 2, 6, 6, P.red); px.text(g, '$', 11, 3, P.yellow); VL(g, 12, 8, 3, STEELD);
      gsh(g, 1, 14, H);
    }
  });
  D('car_platform', {
    w: 3, d: 2, flat: true, label: 'Showroom turntable', light: { x: 24, y: 16, r: 30, c: '#ffffff' },
    draw(g, o, W, H) {
      const c = o.c || '#c9ccd4';
      px.ellipse(g, 24, 16.5, 23.6, 15, '#16141d'); px.ellipse(g, 24, 16, 23, 14.4, '#4a4e62'); px.ellipse(g, 24, 15.6, 21, 13, sh(c, -0.12)); px.ellipse(g, 24, 15.4, 20, 12.2, c);
      px.ellipse(g, 24, 15.4, 12, 7.2, sh(c, -0.1)); px.ellipse(g, 24, 15.4, 11, 6.4, c); px.ellipse(g, 24, 15.4, 2, 1.4, STEELD);
      for (let a = 0; a < 12; a++) { const an = a * 0.5236, x = Math.round(24 + Math.cos(an) * 22), y = Math.round(16 + Math.sin(an) * 13.6); X(g, x, y, a % 3 === 0 ? P.yellow : '#fffdf6'); }
      px.line(g, 6, 15, 12, 15, sh(c, -0.2)); px.line(g, 36, 15, 42, 15, sh(c, -0.2)); px.ellipse(g, 17, 10, 6, 2, sh(c, 0.3));
    },
    glow(g) { for (let a = 0; a < 12; a++) { const an = a * 0.5236; if (a % 3) X(g, Math.round(24 + Math.cos(an) * 22), Math.round(16 + Math.sin(an) * 13.6), '#ffffff'); } }
  });
})();
