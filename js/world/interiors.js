/* HYPERCITY — interiors. Every building door leads to a walkable room built from a template for its kind.
   world.enter(buildingId, floorId?)  ·  world.exit()  ·  world.interior(buildingId, floorId) -> map

   An interior map has the same shape the renderer and collision use for the city:
     { id, outdoor:false, W, H, tile, solid, cost, objs, spots, env, name, b, floor, entry:{x,y}, posts, seats, browse }
   Layout: rows 0..2 are the north wall face, the bottom row is the south wall with the exit doorway.

   Spots created here (handled by HC.act[t] in the gameplay modules):
     exit                      leave to the street (or to the lobby from an upper floor / unit)
     shelf    {shop, shopType, tier, shelf}      browse a fixture's goods
     register {shop, shopType, tier}             pay for the basket / sell to the shop
     order    {menu, serve, b}                   order at a counter or bar
     table    {menu, b, seat:{x,y,dir}}          sit down for table service
     svc      {svc, b}                           a service desk or activity (see SVC list in each template)
     clock    {b}                              staff time clock (jobs)
     hire     {b, jobs}                          manager's desk: ask for work
     elevator {b}                              floor / unit picker
     back     {b, back}                          a door that is not for everyone
   Staff stand at map.posts [{role, x, y, dir}], customers use map.seats [{x, y, dir}] and map.browse [{x, y}]. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, world = HC.world, D = HC.data, T = 16, R = px.rect, sh = px.shade;
  const IT = (world.IT = { VOID: 0, FLOOR: 1, WALL: 2, SIDE: 3, BOTTOM: 4, DOOR: 5, FLOOR2: 6, FLOOR3: 7, PWALL: 8 });

  /* ---------- builder ---------- */
  function Interior(w, h, style) {
    const m = {
      outdoor: false, W: w, H: h, pw: w * T, ph: h * T, tile: new Uint8Array(w * h), solid: new Uint8Array(w * h), cost: new Float32Array(w * h),
      objs: [], spots: [], posts: [], seats: [], browse: [], tables: [], style: Object.assign({ floor: 'wood', floorC: '#a67c52', wall: 'paint', wallC: '#cfc4ad', trim: '#6b4a34' }, style || {}),
      env: { amb: '#ffffff', nf: 0, wet: 0, rain: 0, fog: 0, cloud: 0, snow: 0, wind: 0 }, voidCol: '#0d0b16', paint: paintInterior, interior: true
    };
    this.m = m; this.w = w; this.h = h; this.dx = w >> 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let t = IT.FLOOR;
      if (y < 3) t = IT.WALL; else if (y === h - 1) t = IT.BOTTOM; else if (x === 0 || x === w - 1) t = IT.SIDE;
      m.tile[y * w + x] = t;
    }
  }
  const IP = Interior.prototype;
  IP.set = function (x, y, t) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m.tile[y * this.w + x] = t; };
  IP.door = function (x) { this.dx = x == null ? this.dx : x; this.set(this.dx, this.h - 1, IT.DOOR); this.m.entry = { x: this.dx * T + 8, y: (this.h - 2) * T + 10 }; this.m.spots.push({ t: 'exit', x: this.dx * T + 8, y: (this.h - 1) * T + 4, r: 12, label: 'Leave' }); return this; };
  /* horizontal partition (2 rows tall wall face) at `row` from x0..x1 with gaps [[x, w], ...] */
  IP.hwall = function (row, x0, x1, gaps) { for (let x = x0; x <= x1; x++) { let gap = false; for (const g of gaps || []) if (x >= g[0] && x < g[0] + (g[1] || 1)) gap = true; if (gap) continue; this.set(x, row, IT.PWALL); this.set(x, row - 1, IT.PWALL); } return this; };
  IP.vwall = function (col, y0, y1, gaps) { for (let y = y0; y <= y1; y++) { let gap = false; for (const g of gaps || []) if (y >= g[0] && y < g[0] + (g[1] || 1)) gap = true; if (!gap) this.set(col, y, IT.SIDE); } return this; };
  IP.floor = function (x, y, w, h, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y + j) * this.w + x + i; if (this.m.tile[k] === IT.FLOOR || this.m.tile[k] === IT.FLOOR2 || this.m.tile[k] === IT.FLOOR3) this.m.tile[k] = t; } return this; };
  /* place a fixture. Wall kinds: ty is ignored unless given (hangs on the north wall, or on a partition at row ty). */
  IP.put = function (kind, tx, ty, o, extra) {
    const def = HC.art.furnDefs[kind]; if (!def) { return null; }
    const ob = Object.assign({ src: 'furn', k: kind, tx, ty, x: tx * T, y: ty * T, o: o || {} }, extra || {});
    if (def.wall) { ob.wall = true; ob.y = (ty == null ? 3 : ty) * T; ob.ty = ty == null ? 3 : ty; }
    this.m.objs.push(ob); return ob;
  };
  IP.row = function (kind, x0, y, n, step, o, extra) { for (let i = 0; i < n; i++) this.put(kind, x0 + i * step, y, typeof o === 'function' ? o(i) : o, extra); return this; };
  IP.post = function (role, tx, ty, dir) { this.m.posts.push({ role, x: tx * T + 8, y: ty * T + 10, dir: dir == null ? 0 : dir }); return this; };
  IP.seat = function (tx, ty, dir, tbl) { this.m.seats.push({ x: tx * T + 8, y: ty * T + 10, dir: dir == null ? 0 : dir, tbl }); return this; };
  IP.browse = function (tx, ty) { this.m.browse.push({ x: tx * T + 8, y: ty * T + 10 }); return this; };
  IP.spot = function (s, tx, ty) { s.x = tx * T + 8; s.y = ty * T + 8; if (s.r == null) s.r = 15; this.m.spots.push(s); return s; };
  IP.env = function (amb, nf) { this.m.env.amb = amb; this.m.env.nf = nf || 0; return this; };
  IP.done = function (name) {
    const m = this.m, w = this.w, h = this.h; m.name = name;
    /* keep the way in clear: drop any fixture standing in the three tiles above the doorway */
    const dx0 = this.dx;
    m.objs = m.objs.filter((ob) => {
      const d = HC.art.furnDefs[ob.k]; if (!d || d.wall || d.flat || ob.fixed) return true;
      let fw = (d.scalable && ob.o.w) || d.w || 1, fd = (d.scalable && ob.o.d) || d.d || 1; if (d.rot && (ob.o.rot === 1 || ob.o.rot === 2)) { const t = fw; fw = fd; fd = t; }
      const hit = ob.tx <= dx0 && ob.tx + fw > dx0 && ob.ty + fd > h - 5 && ob.ty <= h - 2;
      if (hit) { const cx = (ob.tx + fw / 2) * T, cy = (ob.ty + fd / 2) * T; m.seats = m.seats.filter((q) => Math.hypot(q.x - cx, q.y - cy) > 26); m.spots = m.spots.filter((q) => (q.t !== 'shelf' && q.t !== 'table') || Math.hypot(q.x - cx, q.y - cy) > 26); }
      return !hit;
    });
    for (let i = 0; i < w * h; i++) { const t = m.tile[i]; const walk = t === IT.FLOOR || t === IT.FLOOR2 || t === IT.FLOOR3 || t === IT.DOOR; m.solid[i] = walk ? 0 : 1; m.cost[i] = walk ? 1 : 0; }
    m.BK = 64; m.bw = Math.ceil(m.pw / 64); m.bh = Math.ceil(m.ph / 64); m.rects = []; m.rb = Array.from({ length: m.bw * m.bh }, () => []); m.ob = Array.from({ length: m.bw * m.bh }, () => []);
    world.indexObjs(m);
    return m;
  };

  /* ---------- painting ---------- */
  function floorTile(g, x, y, tx, ty, kind, c) {
    const d = sh(c, -0.2), l = sh(c, 0.12), seed = tx * 7919 + ty * 104729;
    if (kind === 'wood') { R(g, x, y, 16, 16, c); for (let j = 0; j < 16; j += 4) { R(g, x, y + j + 3, 16, 1, d); const off = ((ty * 4 + (j >> 2)) % 4) * 4 + (tx & 1) * 2; R(g, x + (off % 16), y + j, 1, 3, d); } px.speckle(g, x, y, 16, 16, l, 0.05, seed); }
    else if (kind === 'tile') { const a = (tx + ty) & 1; R(g, x, y, 16, 16, a ? c : sh(c, -0.14)); R(g, x, y, 16, 1, sh(c, -0.3)); R(g, x, y, 1, 16, sh(c, -0.3)); px.pix(g, x + 2, y + 2, sh(c, 0.3)); }
    else if (kind === 'check') { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) R(g, x + i * 8, y + j * 8, 8, 8, (i + j) & 1 ? c : '#f1ece2'); R(g, x, y, 16, 1, 'rgba(10,8,20,0.12)'); }
    else if (kind === 'carpet') { R(g, x, y, 16, 16, c); px.speckle(g, x, y, 16, 16, d, 0.18, seed); px.speckle(g, x, y, 16, 16, l, 0.12, seed + 1); if (((tx + ty) & 3) === 0) px.pix(g, x + 8, y + 8, sh(c, 0.3)); }
    else if (kind === 'concrete') { R(g, x, y, 16, 16, c); px.speckle(g, x, y, 16, 16, d, 0.08, seed); px.speckle(g, x, y, 16, 16, l, 0.06, seed + 1); if ((tx & 1) === 0) R(g, x, y, 1, 16, d); if ((ty & 1) === 0) R(g, x, y, 16, 1, d); if (HC.rand01(tx, ty, 2) < 0.1) { g.globalAlpha = 0.2; px.ellipse(g, x + 8, y + 8, 5, 3, '#1c1826'); g.globalAlpha = 1; } }
    else if (kind === 'marble') { R(g, x, y, 16, 16, c); px.speckle(g, x, y, 16, 16, l, 0.1, seed); R(g, x, y, 16, 1, d); R(g, x, y, 1, 16, d); px.line(g, x + (seed & 7), y + 2, x + 6 + (seed & 7), y + 11, sh(c, -0.1)); px.pix(g, x, y, sh(c, -0.4)); }
    else if (kind === 'lino') { R(g, x, y, 16, 16, c); for (let j = 0; j < 16; j += 4) for (let i = (j >> 2 & 1) * 4; i < 16; i += 8) R(g, x + i, y + j, 4, 4, sh(c, -0.1)); }
    else if (kind === 'dance') { R(g, x, y, 16, 16, '#17141f'); R(g, x, y, 16, 1, '#2a2440'); R(g, x, y, 1, 16, '#2a2440'); }
    else if (kind === 'metal') { R(g, x, y, 16, 16, c); for (let j = 1; j < 16; j += 4) for (let i = 1 + (j >> 2 & 1) * 2; i < 16; i += 4) { px.pix(g, x + i, y + j, l); px.pix(g, x + i + 1, y + j + 1, d); } R(g, x, y, 16, 1, d); }
    else if (kind === 'asphalt') { R(g, x, y, 16, 16, '#45444e'); px.speckle(g, x, y, 16, 16, '#504f59', 0.1, seed); px.speckle(g, x, y, 16, 16, '#3a3943', 0.08, seed + 1); }
    else R(g, x, y, 16, 16, c);
  }
  function wallTile(g, x, y, tx, row, S, partition) {
    const c = S.wallC, d = sh(c, -0.2), dd = sh(c, -0.45), l = sh(c, 0.15), seed = tx * 131 + row * 17;
    /* row: 0 top cap, 1 upper face, 2 lower face (with baseboard). partitions use rows 1..2 */
    if (row === 0) { R(g, x, y, 16, 16, '#17141f'); R(g, x, y + 10, 16, 6, sh(c, -0.35)); R(g, x, y + 10, 16, 1, sh(c, 0.05)); R(g, x, y + 15, 16, 1, dd); return; }
    R(g, x, y, 16, 16, c);
    if (S.wall === 'brick') { for (let j = 0; j < 16; j += 4) { R(g, x, y + j + 3, 16, 1, d); for (let i = ((j >> 2) & 1) * 4; i < 16; i += 8) R(g, x + i, y + j, 1, 3, d); } px.speckle(g, x, y, 16, 16, l, 0.06, seed); }
    else if (S.wall === 'panel') { R(g, x, y, 1, 16, d); R(g, x + 8, y, 1, 16, sh(c, -0.1)); px.speckle(g, x, y, 16, 16, l, 0.04, seed); }
    else if (S.wall === 'tile') { for (let j = 0; j < 16; j += 4) R(g, x, y + j, 16, 1, d); for (let i = 0; i < 16; i += 4) R(g, x + i, y, 1, 16, d); }
    else if (S.wall === 'stripe') { for (let i = 0; i < 16; i += 4) R(g, x + i, y, 2, 16, sh(c, -0.08)); }
    else if (S.wall === 'metal') { for (let i = 0; i < 16; i += 3) R(g, x + i, y, 1, 16, d); }
    else if (S.wall === 'dark') { px.speckle(g, x, y, 16, 16, l, 0.05, seed); R(g, x, y, 1, 16, d); }
    else px.speckle(g, x, y, 16, 16, l, 0.05, seed);
    if (row === 1) { R(g, x, y, 16, 2, sh(c, -0.3)); R(g, x, y + 2, 16, 1, 'rgba(10,8,20,0.18)'); if (S.dado) R(g, x, y + 14, 16, 2, S.trim); }
    if (row === 2) {
      if (S.dado) { R(g, x, y, 16, 11, sh(S.trim, 0.1)); for (let i = 0; i < 16; i += 4) R(g, x + i, y, 1, 11, sh(S.trim, -0.2)); }
      R(g, x, y + 11, 16, 4, S.trim); R(g, x, y + 11, 16, 1, sh(S.trim, 0.25)); R(g, x, y + 15, 16, 1, 'rgba(10,8,20,0.5)');
    }
    /* windows on the main north wall */
    if (!partition && S.windows && row === 1 && tx % S.windows === 2) { R(g, x + 1, y + 4, 14, 12, sh(c, -0.5)); R(g, x + 2, y + 5, 12, 11, S.night ? '#22305a' : '#8fc4e6'); R(g, x + 2, y + 5, 12, 2, S.night ? '#33457a' : '#bfe0f2'); R(g, x + 7, y + 5, 1, 11, sh(c, -0.5)); }
    if (!partition && S.windows && row === 2 && tx % S.windows === 2) { R(g, x + 1, y, 14, 5, sh(c, -0.5)); R(g, x + 2, y, 12, 4, S.night ? '#22305a' : '#8fc4e6'); R(g, x + 7, y, 1, 4, sh(c, -0.5)); R(g, x, y + 5, 16, 1, sh(c, 0.3)); }
  }
  function paintInterior(map, g, tx, ty, x, y) {
    const S = map.style, t = map.tile[ty * map.W + tx];
    const at = (dx, dy) => { const xx = tx + dx, yy = ty + dy; return xx < 0 || yy < 0 || xx >= map.W || yy >= map.H ? IT.VOID : map.tile[yy * map.W + xx]; };
    if (t === IT.FLOOR || t === IT.DOOR) floorTile(g, x, y, tx, ty, S.floor, S.floorC);
    else if (t === IT.FLOOR2) floorTile(g, x, y, tx, ty, S.floor2 || 'tile', S.floor2C || '#d8d2c4');
    else if (t === IT.FLOOR3) floorTile(g, x, y, tx, ty, S.floor3 || 'carpet', S.floor3C || '#7a2e3a');
    else if (t === IT.WALL) wallTile(g, x, y, tx, ty, S, false);
    else if (t === IT.PWALL) wallTile(g, x, y, tx, at(0, -1) === IT.PWALL ? 2 : 1, S, true);
    else if (t === IT.SIDE) { R(g, x, y, 16, 16, '#17141f'); if (tx === 0 || at(1, 0) !== IT.SIDE && at(1, 0) !== IT.VOID && tx < map.W - 1 && at(-1, 0) === IT.VOID) R(g, x + 13, y, 3, 16, sh(S.wallC, -0.35)); if (tx === map.W - 1) R(g, x, y, 3, 16, sh(S.wallC, -0.5)); if (tx > 0 && tx < map.W - 1) { R(g, x + 5, y, 6, 16, sh(S.wallC, -0.3)); R(g, x + 5, y, 1, 16, sh(S.wallC, 0)); } }
    else if (t === IT.BOTTOM) { R(g, x, y, 16, 16, '#17141f'); R(g, x, y, 16, 3, sh(S.wallC, -0.5)); }
    else R(g, x, y, 16, 16, '#0d0b16');
    if (t === IT.DOOR) { R(g, x + 1, y + 2, 14, 12, '#3a2e28'); R(g, x + 2, y + 3, 12, 10, '#6b4a34'); for (let i = 3; i < 13; i += 2) R(g, x + i, y + 4, 1, 8, '#4a3226'); R(g, x, y + 14, 16, 2, '#e9d9b0'); }
    /* soft shadow under walls onto the floor */
    if ((t === IT.FLOOR || t === IT.FLOOR2 || t === IT.FLOOR3) && (at(0, -1) === IT.WALL || at(0, -1) === IT.PWALL)) { R(g, x, y, 16, 3, 'rgba(10,8,20,0.22)'); R(g, x, y + 3, 16, 2, 'rgba(10,8,20,0.1)'); }
  }

  /* ---------- template helpers ---------- */
  const SHELF_ART = [['produce', 'produce'], ['bread', 'bread'], ['bak', 'bread'], ['snack', 'snacks'], ['candy', 'snacks'], ['drink', 'drinks'], ['bev', 'drinks'], ['liq', 'liquor'], ['wine', 'liquor'], ['beer', 'liquor'], ['shoe', 'shoes'], ['sneak', 'shoes'], ['cloth', 'clothes'], ['wear', 'clothes'], ['top', 'clothes'], ['bottom', 'clothes'], ['outer', 'clothes'], ['book', 'books'], ['toy', 'toys'], ['tool', 'tools'], ['hard', 'tools'], ['pharm', 'pharmacy'], ['health', 'pharmacy'], ['record', 'records'], ['vinyl', 'records'], ['music', 'records'], ['card', 'cards'], ['coin', 'cards'], ['collect', 'cards'], ['gun', 'guns'], ['ammo', 'guns'], ['weapon', 'guns'], ['elec', 'electronics'], ['phone', 'electronics'], ['tech', 'electronics'], ['import', 'import'], ['food', 'food'], ['groc', 'food'], ['pantry', 'food']];
  function shelfArt(key, shopType) { const k = (key || '').toLowerCase(); for (const [a, b] of SHELF_ART) if (k.includes(a)) return b; if (shopType === 'pawn' || shopType === 'thrift') return 'pawn'; return 'misc'; }
  function shelves(shopType) { let s = null; try { s = HC.catalog && HC.catalog.shelves ? HC.catalog.shelves(shopType) : null; } catch (e) { s = null; } return s && s.length ? s : [{ key: 'all', label: 'Goods' }]; }
  const WALLS = { downtown: ['panel', '#d9d6cf', '#5d6470'], oldtown: ['paint', '#d2c3a4', '#6b4a34'], ent: ['dark', '#3a3250', '#1c1826'], industrial: ['brick', '#8a6a58', '#3b3a45'], yards: ['brick', '#7d6558', '#2f3340'], intl: ['paint', '#e3c9a0', '#8a3a30'], waterfront: ['paint', '#e6ecea', '#3f8fa0'], hills: ['panel', '#ece6da', '#8a7a55'], suburb: ['paint', '#e8e2d2', '#6f8f6a'] };
  function baseStyle(def, floor, floorC, over) { const w = WALLS[def.district] || WALLS.oldtown, st = { floor, floorC, wall: w[0], wallC: w[1], trim: w[2] }; for (const k in over || {}) if (over[k] !== undefined) st[k] = over[k]; return st; }
  function staffDoor(I, x, v) { I.put('door_inner', x, null, { v: v || 'staff' }); }

  /* fixture choice for a shop slot by shelf group */
  function shopFixture(I, shopType, grp, x, y, def) {
    const k = (grp.key || '').toLowerCase(), art = shelfArt(grp.key, shopType), c = def.c2;
    const fashion = /cloth|thrift|sport/.test(shopType);
    if (/jewel|watch/.test(shopType) || /jewel|watch|ring|chain|gem/.test(k)) return I.put('display_glass', x, y, { v: /watch/.test(k + shopType) ? 'watches' : 'jewelry' });
    if (shopType === 'gallery') return I.put((x + y) % 2 ? 'pedestal' : 'sculpture', x, y, { v: (x * 3 + y) % 6, tier: 5 });
    if (/furniture|homegoods/.test(shopType)) { const kinds = ['sofa', 'bed_double', 'table_dining', 'armchair', 'desk', 'bookshelf', 'tv', 'wardrobe', 'lamp_floor', 'dresser', 'table_coffee', 'plant_tall']; const kd = /bed/.test(k) ? 'bed_double' : /sofa|seat/.test(k) ? 'sofa' : /table/.test(k) ? 'table_dining' : /light|lamp/.test(k) ? 'lamp_floor' : /decor|art|rug/.test(k) ? 'bookshelf' : /appl|kitchen/.test(k) ? 'fridge' : /tv|elec|media/.test(k) ? 'tv' : kinds[(x + y * 3) % kinds.length]; return I.put(kd, x, y, { tier: def.tier >= 5 ? 5 : def.tier >= 3 ? 3 : 1, c: ['#7a8a9a', '#a85a4a', '#5a7a5a', '#c9a45a'][(x + y) % 4] }); }
    if (fashion) { if (art === 'shoes') return I.put('display_table', x, y, { v: 'sneakers' }); return I.put((x + y) % 3 === 0 ? 'display_table' : 'rack_clothes', x, y, { v: (x + y) % 5 }); }
    if (shopType === 'shoes') return I.put((x + y) % 2 ? 'display_table' : 'shelf', x, y, { v: (x + y) % 2 ? 'sneakers' : 'shoes' });
    if (/electronics/.test(shopType)) return I.put('display_table', x, y, { v: /laptop|comp/.test(k) ? 'laptops' : /phone/.test(k) ? 'phones' : (x + y) % 2 ? 'phones' : 'laptops' });
    if (shopType === 'weapons' && /gun|pistol|rifle|weapon/.test(k)) return I.put('gun_case', x, y, {});
    if (shopType === 'collectibles') return I.put((x + y) % 2 ? 'display_glass' : 'shelf', x, y, { v: 'cards' });
    if (shopType === 'pawn' && (x + y) % 2) return I.put('display_glass', x, y, { v: ['jewelry', 'watches', 'phones', 'knives'][(x + y) % 4] });
    if (shopType === 'florist') { I.put('flower_bucket', x, y, { v: (x + y) % 6 }); return I.put('flower_bucket', x + 1, y, { v: (x + y + 3) % 6 }); }
    if (/produce|fruit|veg/.test(k)) return I.put('produce_bin', x, y, { v: (x + y) % 6 });
    if (/frozen/.test(k)) return I.put('freezer_chest', x, y, {});
    if (/dairy|cold|drink|bev|chill/.test(k) && /grocery|convenience|discount|liquor/.test(shopType)) return I.put('fridge_case', x, y, {});
    if (/bak|bread|pastr/.test(k)) return I.put('bakery_case', x, y, {});
    if (/meat|fish|deli|cheese/.test(k)) return I.put('deli_case', x, y, { v: /fish/.test(k) ? 'fish' : /cheese/.test(k) ? 'cheese' : 'meat' });
    return I.put('shelf', x, y, { v: art, c });
  }

  /* ---------- templates ---------- */
  const TPL = {};

  TPL.shop = function (def, key) {
    const st = def.shop, big = def.w >= 8, w = HC.clamp(def.w * 2 + 2, 13, 24), h = big ? 15 : 13;
    const lux = def.tier >= 4, fl = /grocery|convenience|discount|pharmacy|bakery/.test(st) ? ['lino', '#d8d6cc'] : lux ? ['marble', '#e6e0d6'] : /electronics/.test(st) ? ['tile', '#c9ced6'] : ['wood', '#a67c52'];
    const I = new Interior(w, h, baseStyle(def, fl[0], fl[1], { windows: 0 }));
    I.door(w >> 1);
    const sk = key || def.id, gs = shelves(st), tier = def.tier;
    /* checkout at front-left */
    I.put('register', 1, h - 4, { c: def.c2 }); I.put('counter', 2, h - 4, { w: 2, c: def.c2 });
    I.post('clerk', 2, h - 5, 0);
    I.spot({ t: 'register', shop: sk, shopType: st, tier, b: def.id, label: 'Checkout', r: 16 }, 1, h - 3);
    I.put('basket_stack', (w >> 1) + 2, h - 2); if (big) I.put('cart_stack', (w >> 1) + 3, h - 2);
    /* goods */
    let n = 0;
    const rows = big ? [4, 7, 10] : [4, 7], addSlot = (x, y) => {
      if (y >= h - 5 && x <= 5) return;                                  // keep the checkout clear
      const grp = gs[n % gs.length]; n++;
      shopFixture(I, st, grp, x, y, def);
      I.spot({ t: 'shelf', shop: sk, shopType: st, tier, shelf: grp.key, b: def.id, label: grp.label || 'Browse', r: 14 }, x + 0.5, y + 1);
      I.browse(x + (n % 2), y + 1);
    };
    for (const y of rows) for (let x = 2; x + 2 <= w - 2; x += 3) addSlot(x, y);
    /* back wall dressing */
    for (let x = 1; x + 2 <= w - 4; x += 3) I.put(/cloth|thrift|shoes|sport/.test(st) ? 'shelf_wall_goods' : /gallery|furniture/.test(st) ? 'painting_large' : st === 'weapons' ? 'gun_wall' : /electronics/.test(st) ? 'tv_wall_display' : st === 'bookstore' ? 'shelf_wall' : 'shelf_wall_goods', x, null, { v: /cloth|thrift/.test(st) ? (x % 2 ? 'hats' : 'shoes') : (x * 7) % 5, tier: def.tier });
    staffDoor(I, w - 2, 'staff'); I.put('security_camera', w - 4, null, {});
    if (def.back) I.spot({ t: 'back', b: def.id, back: def.back, label: 'Back room', r: 12 }, w - 2, 3.4);
    if (st === 'convenience' || st === 'discount' || def.kind === 'gas') { I.put('atm', w - 2, h - 3); I.spot({ t: 'svc', svc: 'atm', b: def.id, label: 'ATM' }, w - 2, h - 2); I.put('vending', w - 3, h - 3, { v: 'zap' }); }
    if (/clothing|thrift|shoes/.test(st)) { I.put('mannequin', (w >> 1) - 2, h - 3, { c: def.c2 }); I.put('mannequin', (w >> 1) + 2, h - 3, { v: 1, c: def.c }); I.put('mirror', 1, null, { tier: def.tier }); }
    if (lux) { I.put('plant_tall', 1, 4, { v: 1, tier: 5 }); I.put('velvet_rope', w - 3, h - 3); I.post('guard', w - 2, h - 4, 1); }
    I.put('sign_open', (w >> 1) - 3 < 4 ? 4 : (w >> 1) - 3, null, {});
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 3, h - 3);
    if (def.jobs && def.jobs.length) { I.put('time_clock', w - 3, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, w - 3, 3.4); }
    return I.done(def.name);
  };

  TPL.food = function (def) {
    const m = def.menu, serve = def.serve || 'counter', w = HC.clamp(def.w * 2 + 3, 14, 22), h = serve === 'table' ? 15 : 14, fine = def.tier >= 4 && serve === 'table';
    const style = serve === 'bar' ? baseStyle(def, 'wood', '#6b4a34', { wall: 'brick', wallC: '#6a4038', trim: '#2a2030' }) : fine ? baseStyle(def, 'carpet', '#5a2a3a', { wall: 'panel', wallC: '#3a2e3a', trim: '#c9a45a', dado: true }) : m === 'diner' || m === 'fastfood' ? baseStyle(def, 'check', def.c || '#d1423f', { wall: 'tile', wallC: '#e9e4d6', trim: def.c || '#d1423f' }) : baseStyle(def, 'wood', '#b08a5a', { floor2: 'tile', floor2C: '#d8d2c4' });
    const I = new Interior(w, h, style); I.door(w >> 1);
    const kitchenKit = { fastfood: ['kitchen_grill', 'fryer', 'soda_fountain'], cafe: ['coffee_machine', 'pastry_case'], diner: ['kitchen_grill', 'fryer', 'coffee_machine'], pizzeria: ['oven_pizza', 'prep_table'], noodle: ['wok_station', 'prep_table'], taqueria: ['kitchen_grill', 'prep_table'], sushi: ['sushi_counter', 'prep_table'], curry: ['wok_station', 'prep_table'], dumpling: ['wok_station', 'prep_table'], bbq: ['kitchen_grill', 'prep_table'], seafood: ['kitchen_grill', 'prep_table'], steakhouse: ['kitchen_grill', 'oven_pizza'], finedining: ['kitchen_grill', 'prep_table'], icecream: ['freezer_chest', 'soda_fountain'], countryclub: ['kitchen_grill', 'prep_table'] }[m] || ['prep_table'];
    if (serve === 'bar') {
      I.env(m === 'club' ? '#6a5a9a' : '#c9b09a', 0.55);
      const bw = Math.min(w - 6, 9); I.put('bar_counter', 2, 5, { w: bw });
      for (let x = 2; x + 2 <= 2 + bw; x += 2) I.put('bar_back', x, null, {});
      for (let i = 0; i < bw; i++) { I.put('stool_bar', 2 + i, 6); I.seat(2 + i, 6, 3); }
      I.post('bartender', 3, 4, 0); if (bw > 6) I.post('bartender', 2 + bw - 2, 4, 0);
      I.spot({ t: 'order', menu: m, serve, b: def.id, label: 'Order at the bar', r: 18 }, 2 + (bw >> 1), 7);
      for (let i = 0, x = 2; x + 1 < w - 2; x += 4, i++) { const y = h - 4 - (i % 2) * 2; if (y <= 8) continue; I.put('table_cafe', x, y); I.put('chair_diner', x + 1, y, { rot: 1 }); I.seat(x + 1, y, 1); I.put('chair_diner', x - 1 < 1 ? x : x - 1, y + (x - 1 < 1 ? 1 : 0), { rot: x - 1 < 1 ? 3 : 2 }); }
      I.put('jukebox', w - 2, 4, { tier: 3 }); I.spot({ t: 'svc', svc: 'jukebox', b: def.id, label: 'Jukebox' }, w - 2, 5);
      if (w > 17) { I.put('pool_table', w - 6, 8, { tier: 3 }); I.spot({ t: 'svc', svc: 'pool', b: def.id, label: 'Shoot pool' }, w - 5, 10); }
      if (def.id === 'karaoke' || def.id === 'laughtrack') { I.put('stage', w - 7, 4, { w: 4, d: 2 }); I.put('mic_stand', w - 5, 4); I.spot({ t: 'svc', svc: def.id === 'karaoke' ? 'karaoke' : 'openmic', b: def.id, label: def.id === 'karaoke' ? 'Sing karaoke' : 'Open mic' }, w - 5, 6); }
      I.put('neon_sign', w - 5, null, { v: 2, tier: 3 }); staffDoor(I, w - 2, 'restroom');
      if (def.back) { I.put('door_inner', 1, null, { v: 'steel' }); I.spot({ t: 'back', b: def.id, back: def.back, label: 'Private door', r: 12 }, 1, 3.4); }
    } else if (serve === 'counter') {
      const cw = Math.min(w - 5, 8), cx = 2;
      I.floor(1, 3, w - 2, 2, IT.FLOOR2);
      I.put('register', cx, 5, { c: def.c2 }); I.put('counter', cx + 1, 5, { w: cw - 1, c: def.c2 });
      let kx = cx; for (const kd of kitchenKit) { const d = HC.art.furnDefs[kd]; if (!d) continue; I.put(kd, kx, 3, {}); kx += (d.w || 1) + (kx > cx ? 0 : 0); if (kx > cx + cw) break; }
      for (let x = 2; x + 2 <= cx + cw; x += 3) I.put('menu_board', x, null, {});
      I.post('cashier', cx, 4, 0); I.post('cook', cx + 3, 4, 3);
      I.spot({ t: 'order', menu: m, serve, b: def.id, label: 'Order', r: 16 }, cx, 6);
      for (let i = 0, x = 2; x + 2 < w - 1; x += 4, i++) for (const y of [8, 11]) { if (y > h - 3) continue; I.put('table_cafe', x + 1, y); I.put('chair_diner', x, y, { rot: 2 }); I.put('chair_diner', x + 2, y, { rot: 1 }); I.seat(x, y, 2); I.seat(x + 2, y, 1); m.length; }
      if (m === 'fastfood') { I.put('soda_fountain', w - 2, 6); I.put('vending', w - 2, h - 3, { v: 'soda' }); }
      staffDoor(I, w - 2, 'restroom'); I.put('poster_frame', w - 4, null, { v: 4 });
    } else {
      /* table service: dining room, kitchen behind a pass */
      I.hwall(5, 1, w - 2, [[w - 4, 2]]); I.floor(1, 3, w - 2, 1, IT.FLOOR2);
      let kx = 2; for (const kd of kitchenKit.concat(['dish_pit'])) { const d = HC.art.furnDefs[kd]; if (!d || kx + d.w > w - 5) continue; I.put(kd, kx, 3, {}); kx += d.w + 1; }
      I.put('pass_window', 3, 5, {}); I.post('cook', 3, 3, 0); I.post('cook', 6, 3, 0);
      I.put('reception_desk', (w >> 1) + 2, h - 3, { c: def.c2 }); I.post('host', (w >> 1) + 3, h - 4, 0);
      const tk = fine ? 'table_fine' : m === 'diner' ? 'booth' : 'table_diner';
      let ti = 0;
      for (const y of fine ? [7, 10] : [7, 10]) for (let x = 2; x + 3 < w - 1; x += fine ? 4 : 4) {
        if (y > h - 4 && x > (w >> 1) - 1) continue;
        const id = 't' + ti++;
        if (tk === 'table_fine') { I.put('table_fine', x, y, {}); I.put('chair_diner', x, y - 1, { rot: 0 }); I.put('chair_diner', x + 1, y + 2, { rot: 3 }); I.seat(x, y - 1, 0, id); I.seat(x + 1, y + 2, 3, id); }
        else { I.put('table_diner', x, y, {}); I.put(tk === 'booth' ? 'booth' : 'chair_diner', x, y - 1, { rot: 0, c: def.c2 }); if (tk !== 'booth') I.put('chair_diner', x + 1, y - 1, { rot: 0 }); I.seat(x, y - 1, 0, id); I.seat(x + 1, y - 1, 0, id); I.put('chair_diner', x, y + 1, { rot: 3 }); I.seat(x, y + 1, 3, id); }
        I.m.tables.push({ id, x: (x + 1) * T, y: (y + 1) * T });
        I.spot({ t: 'table', menu: m, b: def.id, tbl: id, label: 'Take a table', r: 18 }, tk === 'table_fine' ? x : x + 0.5, y + (tk === 'table_fine' ? 2.3 : 1.6));
      }
      I.post('server', 4, 6, 0); I.post('server', w - 6, 8, 0);
      if (fine) { I.put('plant_tall', 1, 6, { tier: 5 }); I.put('plant_tall', w - 2, h - 3, { tier: 5, v: 1 }); I.env('#e8d2b8', 0.4); }
      I.m.pass = { x: 4 * T, y: 6 * T + 6 };
    }
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, (w >> 1) + 1, h - 2);
    if (def.jobs && def.jobs.length) { I.put('time_clock', w - 4, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, w - 4, 3.4); }
    return I.done(def.name);
  };

  TPL.bank = function (def) {
    const rich = def.bank === 'aurum', w = 20, h = 14;
    const I = new Interior(w, h, baseStyle(def, 'marble', rich ? '#e8dfc8' : '#d9d6cf', { wall: 'panel', wallC: rich ? '#3a3226' : '#cdc6b6', trim: rich ? '#c9a45a' : '#2c5aa0', dado: true })); I.door(w >> 1);
    I.put('teller_counter', 3, 5, { w: 8, c: def.c2 }); for (let i = 0; i < 3; i++) { I.post('teller', 4 + i * 3, 4, 0); I.spot({ t: 'svc', svc: 'teller', b: def.id, bank: def.bank, label: 'Teller', r: 15 }, 4 + i * 3, 6); }
    I.put('vault_door', 13, null, {}); I.put('deposit_boxes', 16, null, {}); I.put('safe_wall', 1, null, {});
    I.put('bank_stand', 3, 9); I.put('bank_stand', 6, 9); for (let i = 0; i < 4; i++) I.put('rope_post', 9 + i, 8);
    I.put('exec_desk', 14, 8, {}); I.post('manager', 15, 7, 0); I.spot({ t: 'svc', svc: 'banker', b: def.id, bank: def.bank, label: 'Loans & accounts desk' }, 15, 9.4); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 16.5, 9.4);
    I.put('atm', 1, h - 3); I.spot({ t: 'svc', svc: 'atm', b: def.id, bank: def.bank, label: 'ATM' }, 1, h - 2);
    I.put('waiting_chairs', 15, h - 3, {}); I.seat(15, h - 3, 0); I.seat(17, h - 3, 0); I.put('office_plant', w - 2, 4, { v: 1 }); I.put('office_plant', 1, 4, {});
    I.post('guard', (w >> 1) + 2, h - 3, 0); I.put('security_camera', 10, null, {}); I.put('time_clock', 11, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 11, 3.4);
    I.m.vault = { x: 13.5 * T, y: 3.6 * T };
    return I.done(def.name);
  };

  TPL.broker = function (def) {
    const w = 24, h = 15, I = new Interior(w, h, baseStyle(def, 'carpet', '#2f3f5a', { wall: 'panel', wallC: '#d2cbbd', trim: '#2c5aa0', dado: true })); I.door(w >> 1);
    for (let x = 3; x + 4 <= w - 3; x += 5) I.put('ticker_board', x, null, {});
    for (const y of [5, 8]) for (let x = 2; x + 2 <= w - 8; x += 3) { I.put('trading_desk', x, y, {}); I.post('trader', x, y + 1, 3); }
    I.put('reception_desk', w - 7, h - 5, { c: def.c2 }); I.post('receptionist', w - 6, h - 6, 0);
    I.spot({ t: 'svc', svc: 'broker', b: def.id, label: 'Tradewise brokerage desk', r: 18 }, w - 5.5, h - 3.6);
    I.put('exec_desk', w - 6, 5, {}); I.post('manager', w - 5, 4, 0); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, w - 5, 6.4);
    I.put('water_cooler', 1, h - 3); I.put('office_plant', w - 2, h - 3, { v: 2 }); I.put('time_clock', 1, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 1, 3.4);
    I.put('waiting_chairs', 2, h - 3, {}); I.seat(2, h - 3, 0); I.seat(4, h - 3, 0); I.env('#eef2ff', 0.25);
    return I.done(def.name);
  };

  function office(def, name, fl) {
    fl = fl || {}; const w = 20, h = 14;
    const I = new Interior(w, h, baseStyle(def, 'carpet', fl.law ? '#4a3a32' : fl.fin ? '#2f3f5a' : '#5a6270', { wall: 'panel', wallC: fl.law ? '#5a4636' : '#d9d6cf', trim: fl.law ? '#c9a45a' : '#5d6470', dado: !!fl.law, windows: 4 })); I.door(w >> 1);
    I.put('reception_desk', (w >> 1) - 1, h - 5, { c: def.c2 }); I.post('receptionist', w >> 1, h - 6, 0);
    if (fl.fin) { for (let x = 2; x + 2 <= 11; x += 3) for (const y of [5, 8]) { I.put('trading_desk', x, y, {}); I.post('worker', x, y + 1, 3); } I.put('ticker_board', 3, null, {}); }
    else if (fl.dev) { for (let x = 2; x + 2 <= 11; x += 3) for (const y of [5, 8]) { I.put('gaming_rig', x, y, { tier: 3 }); I.post('worker', x, y + 1, 3); } I.put('whiteboard', 3, null, { v: 1 }); I.put('server_rack', 12, 4); I.put('server_rack', 13, 4); I.put('bean_bag', 12, 8, { v: 2 }); I.put('arcade_cabinet', 13, 8, { tier: 3 }); }
    else { for (let x = 2; x + 2 <= 11; x += 3) for (const y of [5, 8]) { I.put('cubicle', x, y - 1, { v: (x + y) % 4 }); I.post('worker', x, y + 1, 3); } I.put('whiteboard', 3, null, { v: fl.law ? 2 : 0 }); if (fl.law) { I.put('library_shelf', 12, 4); I.put('library_shelf', 12, 7); } else { I.put('copier', 12, 4); I.put('filing_cabinet', 13, 4, {}); } }
    I.put('exec_desk', w - 5, 5, {}); I.post('manager', w - 4, 4, 0); I.put('office_plant', w - 2, 4, { v: 1 });
    I.spot({ t: 'hire', b: def.id, floor: fl.id, jobs: fl.jobs || def.jobs || [], label: 'Ask about work' }, w - 4, 6.4);
    I.put('conference_table', w - 6, 8, {}); I.put('water_cooler', 1, h - 3); I.put('vending_coffee', 2, h - 3); I.put('coat_rack', w - 2, h - 3, {});
    I.put('time_clock', w - 8, null, {}); I.spot({ t: 'clock', b: def.id, floor: fl.id, label: 'Time clock', r: 12 }, w - 8, 3.4);
    I.put('door_inner', 1, null, { v: 'restroom' });
    return I.done(name || def.name);
  }
  TPL.office = function (def) { return office(def, def.name, { dev: !!(def.jobs && def.jobs.includes('developer')), jobs: def.jobs }); };

  /* lobby with lifts: towers (company floors) and apartment buildings (units) */
  function lobby(def, kind) {
    const lux = def.tier >= 4, w = lux ? 18 : 14, h = lux ? 12 : 11;
    const I = new Interior(w, h, baseStyle(def, lux ? 'marble' : def.tier <= 1 ? 'lino' : 'tile', lux ? '#e6e0d6' : def.tier <= 1 ? '#a8a08c' : '#c9c4b8', { dado: lux, trim: lux ? '#c9a45a' : undefined })); I.door(w >> 1);
    I.put('elevator', (w >> 1) - 1, null, {}); I.spot({ t: 'elevator', b: def.id, label: kind === 'apt' ? 'Lift to apartments' : 'Lift', r: 16 }, (w >> 1) - 0.5, 3.4);
    if (!lux && kind === 'apt') { I.put('stairs', w - 3, 3, {}); }
    I.put('mailboxes', 2, null, {}); I.put('notice_board', w - 5, null, {}); I.put('intercom', (w >> 1) + 2, null, {}); I.put('fire_extinguisher', 5, null, {});
    if (lux || kind === 'tower') { I.put(kind === 'hotel' ? 'hotel_desk' : 'reception_desk', 2, 6, { c: def.c2 }); I.post(kind === 'tower' ? 'receptionist' : 'concierge', 3, 5, 0); I.put('sofa', w - 5, 6, { tier: 4, rot: 0, c: '#3a4a5a' }); I.seat(w - 5, 6, 0); I.put('table_coffee', w - 5, 8, { tier: 4 }); I.put('plant_tall', w - 2, 4, { tier: 5 }); I.put('plant_tall', 1, 4, { tier: 5, v: 1 }); I.post('guard', (w >> 1) + 3, h - 3, 0); }
    else { I.put('radiator', 6, null, {}); I.put('box_pile', 1, h - 3, { v: 1 }); if (def.tier <= 1) I.m.style.grimy = true; }
    if (kind === 'apt') I.spot({ t: 'svc', svc: 'landlord', b: def.id, label: 'Building notice board', r: 12 }, w - 4.5, 3.4);
    return I.done(def.name + (kind === 'apt' ? ' — lobby' : ' — lobby'));
  }
  TPL.tower = (def) => lobby(def, 'tower');
  TPL.apt = (def) => lobby(def, 'apt');

  TPL.hotel = function (def) {
    const w = 20, h = 13, lux = def.tier >= 4;
    const I = new Interior(w, h, baseStyle(def, lux ? 'marble' : 'carpet', lux ? '#e6dcc8' : '#6a3a4a', { wall: 'panel', wallC: lux ? '#e9e2d2' : '#4a3a5a', trim: '#c9a45a', dado: true })); I.door(w >> 1);
    I.put('hotel_desk', 3, 5, { c: def.c2 }); I.post('concierge', 4, 4, 0); I.spot({ t: 'svc', svc: 'hoteldesk', b: def.id, rate: def.rate, label: 'Front desk', r: 18 }, 4.5, 6.4);
    I.put('elevator', w - 6, null, {}); I.spot({ t: 'elevator', b: def.id, label: 'Lift to rooms', r: 14 }, w - 5.5, 3.4);
    I.put('luggage_cart', 8, 5); I.put('sofa', w - 6, 7, { tier: 4, c: '#7a2e3a' }); I.seat(w - 6, 7, 0); I.put('armchair', w - 3, 8, { tier: 4, rot: 1, c: '#7a2e3a' }); I.seat(w - 3, 8, 1); I.put('table_coffee', w - 6, 9, { tier: 4 });
    I.put('plant_tall', 1, 4, { tier: 5 }); I.put('plant_tall', w - 2, 4, { tier: 5, v: 1 }); I.put('painting_large', 9, null, { v: 2, tier: 4 });
    if (lux) { I.put('fountain_indoor', 9, 8, { tier: 5 }); I.post('guard', (w >> 1) + 2, h - 3, 0); }
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 6.5, 6.4); I.put('time_clock', 1, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 1, 3.4);
    return I.done(def.name);
  };
  TPL.motel = function (def) {
    const w = 12, h = 10, I = new Interior(w, h, baseStyle(def, 'lino', '#b8a888', { wallC: '#d8c9a0', trim: '#3fb6c2' })); I.door(w >> 1);
    I.put('hotel_desk', 2, 5, { c: def.c2 }); I.post('concierge', 3, 4, 0); I.spot({ t: 'svc', svc: 'hoteldesk', b: def.id, rate: def.rate, label: 'Front desk', r: 18 }, 3.5, 6.4);
    I.put('vending', w - 2, 4, { v: 'snack' }); I.put('vending', w - 3, 4, { v: 'soda' }); I.spot({ t: 'vend', label: 'Vending machine', r: 13 }, w - 2.5, 5.2);
    I.put('door_inner', w - 4, null, { v: 'apt', item: '12' }); I.spot({ t: 'elevator', b: def.id, label: 'Rooms', r: 12 }, w - 4, 3.4);
    I.put('notice_board', 6, null, {}); I.put('plant_small', 1, h - 3, { v: 3 }); I.put('waiting_chairs', 6, h - 3, {}); I.seat(7, h - 3, 0);
    return I.done(def.name + ' — office');
  };

  TPL.dealer = function (def) {
    const moto = def.dealer === 'moto', ex = def.dealer === 'exotic', shack = def.style === 'shack', w = shack ? 12 : 22, h = shack ? 10 : 14;
    const I = new Interior(w, h, baseStyle(def, ex ? 'marble' : shack ? 'lino' : 'tile', ex ? '#1f1f28' : shack ? '#b8a888' : '#dfe3e8', { wall: 'panel', wallC: ex ? '#2a2a34' : '#e8eaee', trim: def.c2 })); I.door(w >> 1);
    I.put('exec_desk', 2, 5, {}); I.post('dealer', 3, 4, 0); I.spot({ t: 'svc', svc: 'dealer', dealer: def.dealer, b: def.id, label: 'Talk to sales', r: 18 }, 3, 6.4);
    if (!shack) { I.m.showcars = []; for (let i = 0, x = 7; x + 3 <= w - 2; x += 5, i++) for (const y of [5, 9]) { I.put('car_platform', x, y, {}); I.m.showcars.push({ x: (x + 1.5) * T, y: (y + 1) * T + 4, dealer: def.dealer, i: I.m.showcars.length }); I.spot({ t: 'svc', svc: 'dealer', dealer: def.dealer, b: def.id, label: 'View this model', r: 18 }, x + 1, y + 2.2); } I.put('office_plant', 1, h - 3, { v: 2 }); I.put('tv_wall_display', 8, null, {}); if (ex) I.env('#d8d8e8', 0.5); }
    else { I.put('filing_cabinet', w - 2, 4, {}); I.put('poster', 6, null, { v: 2 }); I.put('water_cooler', w - 2, h - 3); }
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 5, 6.4);
    return I.done(def.name);
  };
  TPL.garage = function (def) {
    const w = 20, h = 13, I = new Interior(w, h, { floor: 'concrete', floorC: '#7a7880', wall: 'brick', wallC: '#6a6a78', trim: '#f6d960' }); I.door(4);
    for (let i = 0; i < 3; i++) { I.put('car_lift', 6 + i * 4, 5, {}); }
    I.m.lifts = [{ x: 7.5 * T, y: 6 * T + 6 }, { x: 11.5 * T, y: 6 * T + 6 }, { x: 15.5 * T, y: 6 * T + 6 }];
    I.put('tool_chest', 1, 4); I.put('workbench', 2, 4, {}); I.put('tire_stack', w - 2, 4, {}); I.put('engine_hoist', w - 2, 8); I.put('engine_block', w - 3, 9); I.put('oil_drum', 1, 8); I.put('air_compressor', 1, 9); I.put('diag_computer', 5, 9); I.put('tire_rack', 12, 9); I.put('parts_shelf', 15, 9);
    I.put('counter', 1, h - 4, { w: 2 }); I.put('register', 3, h - 4); I.post('mechanic', 2, h - 5, 0); I.post('mechanic', 9, 8, 3);
    I.spot({ t: 'svc', svc: 'garage', b: def.id, label: 'Service desk', r: 18 }, 2, h - 2.6); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 4, h - 2.6);
    I.put('time_clock', 5, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 5, 3.4); I.put('poster', 8, null, { v: 2 }); I.put('whiteboard', 11, null, { v: 1 });
    I.m.floorSfx = 'step_concrete';
    return I.done(def.name);
  };
  TPL.parking = function (def) {
    const w = 22, h = 14, I = new Interior(w, h, { floor: 'asphalt', floorC: '#45444e', wall: 'metal', wallC: '#7f7e86', trim: '#f0b443' }); I.door(3);
    I.put('ticket_booth', 5, h - 4, {}); I.post('valet', 6, h - 5, 0); I.spot({ t: 'svc', svc: 'valet', b: def.id, label: 'Attendant', r: 18 }, 5.5, h - 2.4);
    I.m.bays = []; for (const y of [5, 9]) for (let x = 8; x < w - 2; x += 2) I.m.bays.push({ x: x * T + 8, y: y * T + 8 });
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 8, h - 2.4); I.put('time_clock', 1, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 1, 3.4);
    I.env('#c8c8d8', 0.5); I.m.floorSfx = 'step_concrete';
    return I.done(def.name);
  };

  TPL.club = function (def) {
    const w = 22, h = 15, I = new Interior(w, h, { floor: 'dance', floorC: '#17141f', wall: 'dark', wallC: '#241c3a', trim: '#b05cff' }); I.door(w >> 1);
    I.env('#4a3a78', 1);
    I.put('dance_floor', 7, 6, { w: 8, d: 5 }); I.spot({ t: 'svc', svc: 'dance', b: def.id, label: 'Dance', r: 30 }, 10.5, 8.5);
    I.put('dj_booth', 10, 4, {}); I.post('dj', 10, 3, 0); I.put('speaker_stack', 8, 4); I.put('speaker_stack', 13, 4);
    I.put('bar_counter', 1, 6, { w: 4 }); I.put('bar_back', 1, null, {}); I.put('bar_back', 3, null, {}); I.post('bartender', 2, 5, 0);
    I.spot({ t: 'order', menu: 'club', serve: 'bar', b: def.id, label: 'Order at the bar', r: 16 }, 2.5, 7.6);
    for (let i = 0; i < 4; i++) { I.put('stool_bar', 1 + i, 7); }
    for (const [x, y] of [[17, 5], [17, 9], [19, 7], [3, 11], [18, 12]]) { I.put('table_cafe', x, y); I.seat(x + 1, y, 1); I.browse(x - 1, y); }
    I.put('sofa', 16, 12, { tier: 4, c: '#5a1a4a' }); I.seat(16, 12, 0); I.put('velvet_rope', (w >> 1) + 2, h - 3); I.post('bouncer', (w >> 1) + 1, h - 3, 0);
    for (let x = 6; x < 16; x += 2) I.browse(x, 7 + (x % 3));
    I.put('neon_sign', 15, null, { v: 3, tier: 4 }); I.put('neon_sign', 5, null, { v: 2, tier: 4 });
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 5, 7.6); I.put('time_clock', w - 2, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, w - 2, 3.4);
    I.m.music = 'house'; I.m.amb = 'club';
    return I.done(def.name);
  };
  TPL.casino = function (def) {
    const w = 28, h = 17, I = new Interior(w, h, { floor: 'carpet', floorC: '#6a1f34', wall: 'panel', wallC: '#3a1a2a', trim: '#e8b830', dado: true }); I.door(w >> 1);
    I.env('#d8b898', 0.6);
    for (let x = 2; x <= 9; x++) for (const y of [4, 7, 10]) { if (x === 6) continue; I.put('slot_machine', x, y, { v: (x + y) % 4 }); if (x % 2 === 0) I.spot({ t: 'svc', svc: 'slots', b: def.id, label: 'Play slots', r: 13 }, x + 0.5, y + 1.2); I.browse(x, y + 1); }
    I.put('card_table', 12, 5, {}); I.post('dealer_casino', 12, 4, 0); I.spot({ t: 'svc', svc: 'blackjack', b: def.id, label: 'Blackjack', r: 18 }, 12.5, 7.4);
    I.put('card_table', 16, 5, {}); I.post('dealer_casino', 16, 4, 0); I.spot({ t: 'svc', svc: 'blackjack', b: def.id, label: 'Blackjack (high limit)', hi: true, r: 18 }, 16.5, 7.4);
    I.put('roulette', 12, 10, {}); I.post('dealer_casino', 13, 9, 0); I.spot({ t: 'svc', svc: 'roulette', b: def.id, label: 'Roulette', r: 20 }, 13, 12.4);
    I.put('poker_table', 17, 10, {}); I.post('dealer_casino', 18, 9, 0); I.spot({ t: 'svc', svc: 'poker', b: def.id, label: 'Poker table', r: 20 }, 18, 12.4);
    I.put('cashier_cage', 22, 4, {}); I.post('cashier', 22, 3, 0); I.spot({ t: 'svc', svc: 'cage', b: def.id, label: 'Cashier cage', r: 16 }, 22.5, 5.4);
    I.put('bar_counter', 22, 9, { w: 4 }); I.post('bartender', 23, 8, 0); I.spot({ t: 'order', menu: 'bar', serve: 'bar', b: def.id, label: 'Order at the bar', r: 16 }, 23.5, 10.6);
    I.put('atm', 26, 13); I.spot({ t: 'svc', svc: 'atm', b: def.id, label: 'ATM' }, 26, 14.2);
    I.post('guard', (w >> 1) + 2, h - 3, 0); I.post('guard', 20, 7, 1); I.put('velvet_rope', 20, 4); I.put('door_inner', 26, null, { v: 'steel' }); if (def.back) I.spot({ t: 'back', b: def.id, back: def.back, label: 'Stairs down', r: 12 }, 26, 3.4);
    for (let x = 4; x < 20; x += 5) I.put('painting_large', x, null, { v: x % 8, tier: 5 });
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 24.5, 5.4); I.put('time_clock', 24, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 24, 3.4);
    I.m.amb = 'casino';
    return I.done(def.name);
  };
  TPL.arcade = function (def) {
    const w = 18, h = 13, I = new Interior(w, h, { floor: 'carpet', floorC: '#2a2450', wall: 'dark', wallC: '#1f1a3a', trim: '#3ff0ff' }); I.door(w >> 1); I.env('#6a6aa8', 1);
    let n = 0; for (const y of [4, 8]) for (let x = 2; x < w - 5; x += 2) { I.put('arcade_cabinet', x, y, { v: n % 4, tier: 3, c: ['#d1423f', '#3f74c9', '#4f9a52', '#7a4fb8'][n % 4] }); I.spot({ t: 'svc', svc: 'arcade', game: n % 4, b: def.id, label: 'Play', r: 12 }, x, y + 1.2); I.browse(x, y + 1); n++; }
    I.put('claw_machine', w - 3, 4); I.spot({ t: 'svc', svc: 'claw', b: def.id, label: 'Claw machine', r: 12 }, w - 3, 5.2); I.put('air_hockey', w - 4, 8, {}); I.put('pinball', w - 2, 4, { tier: 3 }); I.spot({ t: 'svc', svc: 'arcade', game: 4, b: def.id, label: 'Pinball', r: 12 }, w - 2, 6.2);
    I.put('display_glass', 2, h - 4, { v: 'cards' }); I.post('clerk', 2, h - 5, 0); I.spot({ t: 'svc', svc: 'prizes', b: def.id, label: 'Prize counter', r: 14 }, 2.5, h - 2.6); I.put('vending', w - 2, h - 3, { v: 'zap' });
    I.m.amb = 'arcade';
    return I.done(def.name);
  };
  TPL.cinema = function (def) {
    const w = 20, h = 16, I = new Interior(w, h, { floor: 'carpet', floorC: '#5a1f2a', wall: 'dark', wallC: '#2a1a2a', trim: '#f6d960' }); I.door(w >> 1); I.env('#b8a090', 0.7);
    I.put('cinema_screen', 7, null, {}); for (const y of [5, 7, 9]) { I.put('cinema_seats', 5, y, { w: 10, v: 'back' }); for (let x = 5; x < 15; x += 2) I.seat(x, y, 3); }
    I.spot({ t: 'svc', svc: 'movie', b: def.id, fee: def.fee, label: 'Watch a film', r: 30 }, 10, 10.6);
    I.put('ticket_booth', 2, h - 5, {}); I.post('clerk', 2, h - 6, 0); I.spot({ t: 'svc', svc: 'movie', b: def.id, fee: def.fee, label: 'Box office', r: 16 }, 2.5, h - 3.4);
    I.put('popcorn_machine', 16, h - 4); I.put('counter', 14, h - 4, { w: 2 }); I.post('cashier', 15, h - 5, 0); I.spot({ t: 'order', menu: 'fastfood', serve: 'counter', b: def.id, label: 'Concessions', r: 14 }, 15, h - 2.6);
    for (let i = 0; i < 3; i++) I.put('poster_frame', 1 + i * 2, null, { v: i }); for (let i = 0; i < 3; i++) I.put('poster_frame', w - 6 + i * 2, null, { v: i + 3 });
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 5, h - 3.4);
    return I.done(def.name);
  };
  /* The Anvil: a bowl with stands north and south of the event floor, and the concourse behind a wall at the bottom.
     HC.arena.dress(map) fills the stands and sets the floor for whatever is on (it is called again when that changes). */
  TPL.arena = function (def) {
    const w = 30, h = 24, I = new Interior(w, h, { floor: 'concrete', floorC: '#5a5c68', wall: 'dark', wallC: '#2a2c38', trim: def.c2 || '#ffb52e', floor2: 'tile', floor2C: '#8a8c98' }); I.door(w >> 1);
    const north = I.put('arena_stand', 3, 3, { w: 24, d: 2, v: 0, c: '#2b4a86' }), floor = I.put('arena_floor', 7, 6, { w: 16, d: 6, v: 0 }), south = I.put('arena_stand', 3, 13, { w: 24, d: 2, v: 3, c: '#2b4a86' });
    I.hwall(17, 1, w - 2, [[4, 2], [w - 6, 2]]); I.floor(1, 18, w - 2, h - 19, IT.FLOOR2);
    for (const x of [5, w - 5]) I.spot({ t: 'svc', svc: 'seat', b: def.id, label: 'Take your seat', r: 20 }, x - 0.5, 16.4);
    I.put('ticket_booth', 2, 19, { c: '#2b4a86' }); I.post('clerk', 2, 18, 0); I.spot({ t: 'svc', svc: 'boxoffice', b: def.id, label: 'Box office', r: 16 }, 2.5, 20.6);
    I.put('market_stall', 7, 19, { v: 'textiles', c: '#3f74c9' }); I.spot({ t: 'stall', shop: 'sporting', key: 'anvilmerch', b: def.id, label: 'Merch stand', r: 18 }, 8.5, 21.2);
    I.put('reception_desk', 17, 19, { c: def.c2 }); I.post('guard', 18, 18, 0); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Arena operations — ask about work' }, 18.5, 20.6);
    I.put('time_clock', 20, 18, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 20, 18.6);
    I.put('counter', 23, 19, { w: 3 }); I.put('popcorn_machine', 26, 19); I.put('soda_fountain', 27, 19); I.post('cashier', 24, 18, 0); I.spot({ t: 'order', menu: 'fastfood', serve: 'counter', b: def.id, label: 'Concessions', r: 16 }, 24.5, 20.6);
    I.post('guard', 6, 18, 0); I.post('janitor', 12, 21, 1);
    for (let x = 7; x < 23; x += 1) { I.browse(x, 5); I.browse(x, 12); } for (let y = 6; y < 12; y++) { I.browse(2 + (y % 3), y); I.browse(w - 3 - (y % 3), y); } for (let x = 5; x < 26; x += 2) I.browse(x, 21 + (x % 4 === 1 ? 1 : 0));
    for (let i = 0; i < 3; i++) I.put('poster_frame', 10 + i * 2, 18, { v: i + 1 });
    const m = I.done(def.name); m.amb = 'cinema'; m.arena = { north, south, floor };
    if (HC.arena && HC.state) HC.arena.dress(m);
    return m;
  };
  TPL.sportsbook = function (def) {
    const w = 16, h = 12, I = new Interior(w, h, { floor: 'carpet', floorC: '#1f3a2c', wall: 'dark', wallC: '#16241c', trim: def.c2 || '#b6ff3d' }); I.door(w >> 1); I.env('#b8c8b0', 0.55);
    I.put('odds_board', 1, null, {}); I.put('odds_board', 6, null, {}); I.put('tv_wall_display', 11, null, {});
    I.put('teller_counter', 1, 5, { w: 4 }); I.post('clerk', 2, 4, 0); I.post('clerk', 4, 4, 0); I.spot({ t: 'svc', svc: 'sportsbook', b: def.id, label: 'Betting window', r: 18 }, 3, 6.8);
    I.put('bar_counter', 10, 6, { w: 4 }); I.post('bartender', 11, 5, 0); I.spot({ t: 'order', menu: 'bar', serve: 'bar', b: def.id, label: 'Order at the bar', r: 16 }, 11.5, 7.6);
    for (const [x, y] of [[2, 8], [5, 8], [8, 9]]) { I.put('table_cafe', x, y, {}); I.seat(x, y + 1, 3); I.browse(x + 1, y); }
    I.put('atm', w - 2, h - 3); I.spot({ t: 'svc', svc: 'atm', b: def.id, label: 'ATM' }, w - 2, h - 1.8);
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 13.5, 7.6); I.put('time_clock', 14, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 14, 3.4);
    const m = I.done(def.name); m.amb = 'bar';
    return m;
  };
  TPL.venue = function (def) {
    const w = 20, h = 15, I = new Interior(w, h, { floor: 'wood', floorC: '#3a2a2a', wall: 'brick', wallC: '#3a2a30', trim: '#ff4fa3' }); I.door(w >> 1); I.env('#7a5a8a', 0.9);
    I.put('stage', 5, 3, { w: 10, d: 3 }); I.put('drum_kit', 9, 3, {}); I.put('mic_stand', 7, 5); I.put('mic_stand', 12, 5); I.put('speaker_stack', 5, 4); I.put('speaker_stack', 14, 4); I.post('musician', 8, 5, 0); I.post('musician', 11, 5, 0);
    I.spot({ t: 'svc', svc: 'gig', b: def.id, fee: def.fee, label: 'Watch the show', r: 34 }, 10, 8.5);
    I.put('bar_counter', 14, 11, { w: 4 }); I.post('bartender', 15, 10, 0); I.spot({ t: 'order', menu: 'bar', serve: 'bar', b: def.id, label: 'Order at the bar', r: 16 }, 15.5, 12.6);
    for (let x = 4; x < 16; x += 2) for (const y of [7, 9]) I.browse(x, y);
    I.post('bouncer', (w >> 1) + 2, h - 3, 0); for (let i = 0; i < 3; i++) I.put('poster_frame', 1 + i * 2, 10 > h ? null : null, { v: 4 });
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 13, 12.6); I.put('time_clock', w - 2, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, w - 2, 3.4);
    I.m.music = 'rock';
    return I.done(def.name);
  };
  TPL.gym = function (def) {
    const posh = def.tier >= 3, w = 20, h = 13, I = new Interior(w, h, baseStyle(def, posh ? 'wood' : 'concrete', posh ? '#b89a6a' : '#6a6870', { wall: posh ? 'panel' : 'brick', wallC: posh ? '#3a3f4f' : '#7a3a30', trim: def.c2 })); I.door(w >> 1);
    I.put('reception_desk', 1, h - 5, { c: def.c2 }); I.post('trainer', 2, h - 6, 0); I.spot({ t: 'svc', svc: 'gymdesk', b: def.id, fee: def.fee, label: 'Front desk', r: 16 }, 2.5, h - 3.4);
    const eq = [['gym_rack', 2, 4, 'weights'], ['squat_rack', 5, 4, 'weights'], ['weight_bench', 8, 4, 'weights'], ['treadmill', 10, 4, 'cardio'], ['treadmill', 12, 4, 'cardio'], ['bike_machine', 14, 4, 'cardio'], ['rowing_machine', 16, 4, 'cardio'], ['punching_bag', 18, 5, 'boxing']];
    for (const [k, x, y, kind] of eq) { const o = I.put(k, x, y, { tier: posh ? 4 : 2 }); const d = HC.art.furnDefs[k]; if (o && d) I.spot({ t: 'svc', svc: 'workout', kind, b: def.id, fee: def.fee, label: 'Work out — ' + kind, r: 14 }, x + (d.w - 1) / 2, y + d.d + 0.3); }
    if (!posh) { I.put('boxing_ring', 9, 8, {}); I.spot({ t: 'svc', svc: 'spar', b: def.id, fee: def.fee, label: 'Spar in the ring', r: 26 }, 11, 11.6); I.post('trainer', 8, 9, 2); }
    else { I.put('gym_mat', 9, 8, {}); I.put('gym_mat', 12, 8, {}); I.spot({ t: 'svc', svc: 'workout', kind: 'yoga', b: def.id, fee: def.fee, label: 'Yoga class', r: 20 }, 11, 9.5); I.put('water_cooler', w - 2, h - 3); }
    for (let x = 14; x < w - 1; x++) I.put('locker', x, h - 3, { v: 0, c: def.c2 }); I.spot({ t: 'svc', svc: 'shower', b: def.id, fee: def.fee, label: 'Showers', r: 14 }, 16, h - 4);
    for (let x = 3; x < 16; x += 4) I.put('salon_mirror', x, null, {});
    return I.done(def.name);
  };
  TPL.barber = function (def) {
    const w = 12, h = 10, I = new Interior(w, h, baseStyle(def, 'check', '#2a2a34', { wallC: '#e3d9c6', trim: '#8f2b3a' })); I.door(w >> 1);
    for (let i = 0; i < 3; i++) { I.put('salon_mirror', 2 + i * 3, null, {}); I.put('barber_chair', 2 + i * 3, 4, { rot: 3 }); I.post('barber', 3 + i * 3, 4, 1); }
    I.spot({ t: 'svc', svc: 'barber', b: def.id, fee: def.fee, label: 'Get a haircut', r: 20 }, 5, 5.6);
    I.put('waiting_chairs', 1, h - 3, {}); I.seat(1, h - 3, 0); I.seat(3, h - 3, 0); I.put('wash_basin', w - 2, 4); I.put('plant_small', w - 2, h - 3, { v: 2 }); I.put('poster', 10, null, { v: 0 });
    return I.done(def.name);
  };
  TPL.tattoo = function (def) {
    const w = 12, h = 10, I = new Interior(w, h, { floor: 'check', floorC: '#16121f', wall: 'dark', wallC: '#2a2433', trim: '#3ff0ff' }); I.door(w >> 1); I.env('#c8c0d8', 0.4);
    I.put('flash_wall', 1, null, {}); I.put('flash_wall', 4, null, {}); I.put('neon_sign', 7, null, { v: 0, tier: 3 }); I.put('tattoo_chair', 3, 4, {}); I.post('artist', 4, 5, 1); I.put('tattoo_chair', 7, 4, {});
    I.spot({ t: 'svc', svc: 'tattoo', b: def.id, fee: def.fee, label: 'Get inked', r: 20 }, 5, 6.6); I.put('counter', 1, h - 4, { w: 2 }); I.put('sofa', w - 4, h - 3, { tier: 2, c: '#3a1a3a' }); I.seat(w - 4, h - 3, 0);
    return I.done(def.name);
  };
  TPL.spa = function (def) {
    const w = 16, h = 12, I = new Interior(w, h, { floor: 'wood', floorC: '#c9b08a', wall: 'paint', wallC: '#e6ded0', trim: '#8ed6b8' }); I.door(w >> 1); I.env('#f4ead8', 0.3);
    I.put('reception_desk', 1, h - 5, { c: '#8ed6b8' }); I.post('receptionist', 2, h - 6, 0); I.spot({ t: 'svc', svc: 'spa', b: def.id, fee: def.fee, label: 'Book a treatment', r: 16 }, 2.5, h - 3.4);
    I.put('hot_tub', 3, 4, { tier: 5 }); I.put('hot_tub', 7, 4, { tier: 5 }); I.spot({ t: 'svc', svc: 'spa', b: def.id, fee: def.fee, label: 'Soak', r: 18 }, 6, 6.6);
    I.put('exam_table', 11, 4, {}); I.put('exam_table', 13, 4, {}); I.post('masseur', 12, 5, 1); I.put('plant_tall', w - 2, 8, { tier: 5, v: 1 }); I.put('plant_tall', 1, 4, { tier: 5 }); I.put('fountain_indoor', 11, 8, { tier: 4 }); I.put('lamp_floor', 9, 4, { tier: 4 });
    return I.done(def.name);
  };
  TPL.hospital = function (def) {
    const w = 24, h = 15, I = new Interior(w, h, { floor: 'lino', floorC: '#dfe6ea', wall: 'paint', wallC: '#eef2f4', trim: '#5fa8b8', floor2: 'tile', floor2C: '#cfe0e6' }); I.door(w >> 1);
    I.put('reception_desk', 9, 5, { c: '#d1423f' }); I.post('receptionist', 10, 4, 0); I.spot({ t: 'svc', svc: 'clinic', b: def.id, label: 'Reception — see a doctor', r: 18 }, 10.5, 6.4);
    for (const y of [9, 11]) { I.put('waiting_chairs', 8, y, {}); I.put('waiting_chairs', 12, y, {}); for (const x of [8, 9, 10, 12, 13, 14]) I.seat(x, y, 0); }
    I.vwall(6, 3, 9, [[7, 2]]); I.floor(1, 3, 5, 7, IT.FLOOR2); I.put('hospital_bed', 1, 4, {}); I.put('hospital_bed', 3, 4, {}); I.put('iv_stand', 2, 4); I.put('med_cabinet', 5, 4); I.post('nurse', 4, 7, 0); I.m.wardBed = { x: 1 * T + 8, y: 6 * T };
    I.vwall(17, 3, 9, [[7, 2]]); I.floor(18, 3, 5, 7, IT.FLOOR2); I.put('exam_table', 19, 4, {}); I.put('xray_viewer', 20, null, {}); I.put('desk', 21, 6, { tier: 3 }); I.post('doctor', 21, 5, 0);
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work (HR)' }, 12.5, 6.4); I.put('time_clock', 15, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 15, 3.4);
    I.put('pharmacy_counter', 19, h - 4, {}); I.post('pharmacist', 19, h - 5, 0); I.spot({ t: 'shelf', shop: def.id + ':rx', shopType: 'pharmacy', tier: 3, shelf: 'all', b: def.id, label: 'Pharmacy', r: 16 }, 19.5, h - 2.6); I.spot({ t: 'register', shop: def.id + ':rx', shopType: 'pharmacy', tier: 3, b: def.id, label: 'Pay at pharmacy', r: 12 }, 21, h - 2.6);
    I.put('wheelchair', 1, h - 3); I.put('vending', w - 2, h - 3, { v: 'snack' }); I.put('vending_coffee', 2, h - 3);
    return I.done(def.name);
  };
  TPL.college = function (def) {
    const w = 22, h = 14, I = new Interior(w, h, baseStyle(def, 'lino', '#b8a888', { wall: 'paint', wallC: '#d8ceb8', trim: '#6b4a34', dado: true })); I.door(w >> 1);
    I.put('reception_desk', 2, h - 5, { c: '#8f5a44' }); I.post('registrar', 3, h - 6, 0); I.spot({ t: 'svc', svc: 'enroll', b: def.id, label: 'Registrar — courses', r: 18 }, 3.5, h - 3.4);
    I.put('blackboard', 9, null, { v: 1 }); I.put('lectern', 10, 4); I.post('teacher', 11, 4, 0);
    for (const y of [6, 8, 10]) for (let x = 7; x < 15; x += 2) { I.put('school_desk', x, y, { v: (x + y) % 3 }); I.seat(x, y, 3); }
    I.spot({ t: 'svc', svc: 'class', b: def.id, label: 'Attend class', r: 30 }, 10.5, 8.5);
    I.put('library_shelf', 17, 4); I.put('library_shelf', 19, 4); I.put('study_carrel', 17, 8); I.put('study_carrel', 19, 8); I.put('notice_board', 3, null, {}); I.put('flag', 1, 4, {}); I.put('vending_coffee', w - 2, h - 3); I.put('locker', 16, h - 3, {}); I.put('locker', 17, h - 3, {});
    return I.done(def.name);
  };
  TPL.library = function (def) {
    const w = 18, h = 13, I = new Interior(w, h, baseStyle(def, 'wood', '#8a6a48', { wall: 'panel', wallC: '#bcb09a', trim: '#5d6b4a', dado: true, windows: 5 })); I.door(w >> 1);
    for (const y of [4, 7]) for (let x = 2; x + 2 <= w - 6; x += 3) { I.put('library_shelf', x, y); I.browse(x, y + 1); }
    for (let i = 0; i < 3; i++) { I.put('study_carrel', w - 4 + (i % 2) * 2, 4 + (i >> 1) * 3); }
    I.put('table_long', w - 6, 9, { tier: 3 }); I.seat(w - 6, 11, 3); I.seat(w - 4, 11, 3);
    I.spot({ t: 'svc', svc: 'study', b: def.id, label: 'Study', r: 22 }, w - 4.5, 8.5);
    I.put('reception_desk', 1, h - 5, { c: '#5d6b4a' }); I.post('librarian', 2, h - 6, 0); I.spot({ t: 'svc', svc: 'librarian', b: def.id, label: 'Librarian', r: 16 }, 2.5, h - 3.4); I.put('pc_desk', 6, h - 3, { tier: 2, rot: 3 }); I.spot({ t: 'svc', svc: 'publicpc', b: def.id, label: 'Public computer', r: 14 }, 6.5, h - 3.6);
    return I.done(def.name);
  };
  TPL.police = function (def) {
    const w = 22, h = 14, I = new Interior(w, h, { floor: 'lino', floorC: '#a8adb8', wall: 'paint', wallC: '#c9cfd8', trim: '#22305a', dado: true }); I.door(w >> 1);
    I.put('reception_desk', 8, 6, { c: '#22305a' }); I.post('police', 9, 5, 0); I.spot({ t: 'svc', svc: 'police', b: def.id, label: 'Desk sergeant', r: 18 }, 9.5, 7.4);
    I.put('holding_cell', 1, null, {}); I.put('holding_cell', 4, null, {}); I.put('jail_bunk', 1, 4); I.m.cell = { x: 2 * T + 8, y: 5 * T + 8 };
    for (const [x, y] of [[14, 5], [17, 5], [14, 8], [17, 8]]) { I.put('police_desk', x, y, { v: (x + y) % 3 }); I.post('police', x, y + 1, 3); }
    I.put('evidence_shelf', 19, 4); I.put('mugshot_wall', 8, null, {}); I.put('flag', w - 2, 4, { v: 1 }); I.put('notice_board', 11, null, {}); I.put('waiting_chairs', 2, h - 3, {}); I.seat(3, h - 3, 0); I.put('vending_coffee', w - 2, h - 3); I.put('filing_cabinet', 20, 8, {});
    return I.done(def.name);
  };
  TPL.cityhall = function (def) {
    const w = 22, h = 14, I = new Interior(w, h, { floor: 'marble', floorC: '#ddd6c6', wall: 'panel', wallC: '#d6cfbf', trim: '#4f7f6f', dado: true }); I.door(w >> 1);
    I.put('teller_counter', 2, 5, { w: 7, c: '#4f7f6f' }); const desks = [['permits', 'Licences & permits'], ['records', 'Property records'], ['fines', 'Fines & court']];
    desks.forEach((d, i) => { I.post('clerk', 3 + i * 2.5 | 0, 4, 0); I.spot({ t: 'svc', svc: 'city_' + d[0], b: def.id, label: d[1], r: 14 }, 3 + i * 2.5, 6.4); });
    I.put('judge_bench', 15, 5, {}); I.post('judge', 16, 4, 0); I.put('flag', 14, 4, {}); I.put('flag', 19, 4, { v: 1 }); I.put('waiting_chairs', 14, 9, {}); I.put('waiting_chairs', 14, 11, {}); for (const x of [14, 15, 16]) I.seat(x, 9, 3);
    I.put('statue', 10, 9, { tier: 5 }); I.put('notice_board', 10, null, {}); I.put('painting_large', 5, null, { v: 3, tier: 5 }); I.put('rope_post', 4, 8); I.put('rope_post', 7, 8); I.post('guard', (w >> 1) + 2, h - 3, 0);
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 19, 9.4);
    return I.done(def.name);
  };
  TPL.laundromat = function (def) {
    const w = 12, h = 10, I = new Interior(w, h, { floor: 'check', floorC: '#6f8fa8', wall: 'tile', wallC: '#e9eef2', trim: '#3f74c9' }); I.door(w >> 1);
    for (let x = 1; x < w - 1; x++) I.put('washer', x, 4, { tier: 2 }); I.spot({ t: 'svc', svc: 'laundry', b: def.id, fee: def.fee, label: 'Do laundry', r: 20 }, 5, 5.6);
    I.put('bench', 4, 7, { tier: 2 }); I.seat(4, 7, 0); I.put('vending', w - 2, h - 3, { v: 'snack' }); I.put('table_small', 1, h - 3, {}); I.put('notice_board', 5, null, {});
    return I.done(def.name);
  };
  TPL.storage = function (def) {
    const w = 18, h = 12, I = new Interior(w, h, { floor: 'concrete', floorC: '#7a7880', wall: 'metal', wallC: '#e2803a', trim: '#3b3a45' }); I.door(3);
    I.put('reception_desk', 1, 6, { c: '#e2803a' }); I.post('clerk', 2, 5, 0); I.spot({ t: 'svc', svc: 'storage', b: def.id, fee: def.fee, label: 'Rent / open a unit', r: 18 }, 2.5, 7.4);
    for (let x = 6; x < w - 1; x += 2) { I.put('door_inner', x, null, { v: 'steel' }); } I.spot({ t: 'svc', svc: 'storage', b: def.id, fee: def.fee, label: 'Your unit', r: 14 }, 8, 3.4);
    I.put('hand_truck', 6, 7, {}); I.put('pallet', 12, 8, { v: 0 }); I.put('crate', 14, 8, {}); I.put('box_pile', 15, 5, {}); I.m.floorSfx = 'step_concrete';
    return I.done(def.name);
  };
  TPL.warehouse = function (def) {
    const w = 28, h = 17, I = new Interior(w, h, { floor: 'concrete', floorC: '#77767c', wall: 'metal', wallC: '#6d7a8c', trim: '#f0b443' }); I.door(4);
    for (const y of [4, 8, 12]) for (let x = 8; x + 2 <= w - 9; x += 3) I.put('rack_industrial', x, y, { v: (x + y) % 4 });
    I.put('conveyor', w - 8, 5, { w: 6 }); I.put('conveyor', w - 8, 9, { w: 6 }); I.put('control_panel', w - 2, 4);
    for (const [x, y, v] of [[2, 8, 0], [3, 8, 2], [2, 10, 1], [5, 11, 0], [w - 8, 12, 2], [w - 6, 12, 0], [w - 4, 13, 1]]) I.put('pallet', x, y, { v });
    I.put('forklift', 5, 6, { rot: 0 }); I.put('hand_truck', 6, 13, {}); I.put('crate', w - 3, 12, { v: 3 }); I.put('crate', w - 3, 13, { v: 3 });
    I.put('exec_desk', 1, 4, {}); I.post('foreman', 2, 3 + 0, 0); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Foreman — ask about work', r: 18 }, 2, 5.6);
    I.put('time_clock', 5, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 5, 3.4); for (let x = 1; x < 4; x++) I.put('locker', x, h - 3, { c: '#3f74c9' });
    I.post('worker', 10, 7, 0); I.post('worker', 16, 11, 0); I.post('worker', w - 6, 7, 3);
    I.m.pallets = [{ x: 2.5 * T, y: 9.6 * T }, { x: 3.5 * T, y: 9.6 * T }, { x: 5.5 * T, y: 12.6 * T }]; I.m.drops = [{ x: (w - 7) * T, y: 6.6 * T }, { x: (w - 5) * T, y: 10.6 * T }, { x: 12 * T, y: 9.6 * T }, { x: 18 * T, y: 5.6 * T }];
    I.spot({ t: 'svc', svc: 'depot', b: def.id, label: 'Dispatch board', r: 14 }, 7, 3.4); I.put('notice_board', 7, null, {});
    I.m.floorSfx = 'step_concrete'; I.m.amb = 'industrial'; I.env('#e0e0e8', 0.3);
    return I.done(def.name);
  };
  TPL.factory = function (def) {
    const w = 26, h = 16, I = new Interior(w, h, { floor: 'metal', floorC: '#5a5862', wall: 'brick', wallC: '#6a4a40', trim: '#3b3a45' }); I.door(4);
    for (let x = 7; x + 2 <= w - 3; x += 4) { I.put('machine_press', x, 4, {}); I.post('worker', x, 6, 3); }
    I.put('conveyor', 7, 8, { w: 14 }); for (let x = 8; x < 20; x += 4) I.post('worker', x, 9, 3);
    I.put('lathe', 7, 11, {}); I.put('welding_station', 11, 11, {}); I.put('workbench', 14, 11, { v: 1 }); I.put('generator', w - 4, 11, {}); I.put('pipe_stack', w - 4, 13, {}); I.put('cable_spool', w - 5, 8); I.put('barrel', w - 2, 4, { v: 3 }); I.put('barrel', w - 2, 5, {});
    I.put('control_panel', 5, 4); I.put('exec_desk', 1, 4, {}); I.post('foreman', 2, 3, 0); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Foreman — ask about work', r: 18 }, 2, 5.6);
    I.put('time_clock', 4, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 4, 3.4); for (let x = 1; x < 5; x++) I.put('locker', x, h - 3, { c: '#8a8478' });
    I.m.panels = [{ x: 5.5 * T, y: 5.6 * T }]; I.m.floorSfx = 'step_concrete'; I.m.amb = 'industrial'; I.env('#d8c8b8', 0.45);
    return I.done(def.name);
  };
  TPL.salvage = function (def) {
    const w = 14, h = 11, I = new Interior(w, h, { floor: 'concrete', floorC: '#6a6258', wall: 'metal', wallC: '#7a6a5a', trim: '#a8781e' }); I.door(w >> 1);
    I.put('counter', 1, 5, { w: 3 }); I.post('clerk', 2, 4, 0); I.spot({ t: 'svc', svc: 'salvage', b: def.id, label: 'Scrap counter', r: 16 }, 2, 6.4);
    I.put('tire_stack', w - 2, 4, { v: 1 }); I.put('engine_block', w - 3, 4); I.put('parts_shelf', 6, 4); I.put('oil_drum', w - 2, 7); I.put('tool_chest', 9, 4); I.put('door_inner', w - 4, null, { v: 'steel' });
    if (def.back) I.spot({ t: 'back', b: def.id, back: def.back, label: 'Steel door', r: 12 }, w - 4, 3.4);
    I.env('#d8c8a8', 0.4);
    return I.done(def.name);
  };
  TPL.construction = function (def) {
    const w = 12, h = 10, I = new Interior(w, h, { floor: 'wood', floorC: '#9a8058', wall: 'panel', wallC: '#d8c89a', trim: '#f0b443' }); I.door(w >> 1);
    I.put('exec_desk', 2, 5, {}); I.post('foreman', 3, 4, 0); I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Site office — ask about work', r: 18 }, 3, 6.4);
    I.put('whiteboard', 6, null, { v: 0 }); I.put('filing_cabinet', w - 2, 4, {}); I.put('time_clock', 1, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 1, 3.4); I.put('locker', w - 2, h - 3, { c: '#f0b443' }); I.put('scaffold', 7, 7, {}); I.put('cable_spool', 1, h - 3);
    return I.done(def.name);
  };
  TPL.hall = function (def) {
    const w = 14, h = 11, I = new Interior(w, h, { floor: 'wood', floorC: '#7a5a3a', wall: 'panel', wallC: '#5a4a44', trim: '#f0b443', dado: true }); I.door(w >> 1); I.env('#d8c0a0', 0.4);
    I.put('table_long', 4, 5, { tier: 2 }); for (let x = 4; x < 7; x++) { I.put('chair', x, 4, { tier: 2, rot: 0 }); I.seat(x, 4, 0); I.put('chair', x, 7, { tier: 2, rot: 3 }); I.seat(x, 7, 3); }
    I.put('notice_board', 3, null, {}); I.put('flag', 1, 4, { v: 2 }); I.put('bar_cart', w - 2, 4, { tier: 2 }); I.put('pool_table', 9, 5, { tier: 2 }); I.put('door_inner', w - 3, null, { v: 'steel' });
    if (def.back) I.spot({ t: 'back', b: def.id, back: def.back, label: 'Back office', r: 12 }, w - 3, 3.4);
    I.post('unionrep', 2, 8, 2);
    return I.done(def.name);
  };
  TPL.auction = function (def) {
    const w = 18, h = 13, I = new Interior(w, h, { floor: 'carpet', floorC: '#5a2a3a', wall: 'panel', wallC: '#a89a80', trim: '#7a2e3a', dado: true }); I.door(w >> 1);
    I.put('lectern', 8, 4); I.post('auctioneer', 9, 4, 0); for (let i = 0; i < 4; i++) I.put('pedestal', 3 + i * 3, 4, { tier: 5 });
    for (const y of [7, 9]) { I.put('cinema_seats', 4, y, { w: 10, v: 'back' }); for (let x = 4; x < 14; x += 2) I.seat(x, y, 3); }
    I.spot({ t: 'svc', svc: 'auction', b: def.id, label: 'Join the auction', r: 30 }, 9, 10.6); I.put('reception_desk', 1, h - 5, { c: '#7a2e3a' }); I.post('clerk', 2, h - 6, 0); I.spot({ t: 'svc', svc: 'consign', b: def.id, label: 'Consign an item', r: 16 }, 2.5, h - 3.4);
    for (let x = 1; x < w - 3; x += 4) I.put('painting_large', x, null, { v: (x * 3) % 8, tier: 5 });
    return I.done(def.name);
  };
  TPL.countryclub = function (def) {
    const w = 24, h = 15, I = new Interior(w, h, { floor: 'wood', floorC: '#8a6a48', wall: 'panel', wallC: '#f3efe6', trim: '#2f6b47', dado: true, windows: 5 }); I.door(w >> 1); I.env('#fff4e0', 0.2);
    I.put('reception_desk', 10, 10, { c: '#2f6b47' }); I.post('concierge', 11, 9, 0); I.spot({ t: 'svc', svc: 'clubdesk', b: def.id, label: 'Membership desk', r: 18 }, 11.5, 11.4);
    I.put('bar_counter', 1, 5, { w: 5 }); I.put('bar_back', 1, null, {}); I.put('bar_back', 3, null, {}); I.post('bartender', 3, 4, 0); I.spot({ t: 'order', menu: 'countryclub', serve: 'bar', b: def.id, label: 'The Nineteenth — order', r: 16 }, 3, 6.6);
    let ti = 0; for (const [x, y] of [[15, 5], [19, 5], [15, 9], [19, 9]]) { const id = 't' + ti++; I.put('table_fine', x, y, {}); I.seat(x, y - 1, 0, id); I.seat(x + 1, y + 2, 3, id); I.spot({ t: 'table', menu: 'countryclub', b: def.id, tbl: id, label: 'Take a table', r: 16 }, x + 0.5, y + 2.4); }
    I.put('fireplace', 8, 4, { tier: 5 }); I.put('armchair', 7, 6, { tier: 5, rot: 2, c: '#2f6b47' }); I.put('armchair', 10, 6, { tier: 5, rot: 1, c: '#2f6b47' }); I.seat(7, 6, 2); I.seat(10, 6, 1); I.put('trophy_shelf', 12, null, { tier: 5 }); I.put('piano', 2, 10, { tier: 5 }); I.put('plant_tall', w - 2, 12, { tier: 5 });
    I.spot({ t: 'svc', svc: 'golf', b: def.id, label: 'Tee time (door to the course)', r: 14 }, 22, 3.4); I.put('door_inner', 22, null, { v: 'glass' });
    I.spot({ t: 'hire', b: def.id, jobs: def.jobs || [], label: 'Ask about work' }, 13.5, 11.4); I.put('time_clock', 6, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 6, 3.4);
    return I.done(def.name);
  };
  function desk(def, svc, label, name, jobs, role) {
    const w = 16, h = 12, I = new Interior(w, h, baseStyle(def, 'carpet', '#4a5a6a', { wall: 'panel', wallC: '#d9d6cf', trim: '#5d6470', windows: 4 })); I.door(w >> 1);
    I.put('reception_desk', 2, 5, { c: def.c2 }); I.post(role || 'agent', 3, 4, 0); I.spot({ t: 'svc', svc, b: def.id, label, r: 18 }, 3.5, 6.4);
    I.put('cubicle', 8, 4, { v: 1 }); I.post('worker', 8, 6, 3); I.put('cubicle', 11, 4, { v: 2 }); I.put('notice_board', 6, null, {}); I.put('whiteboard', 10, null, { v: 1 }); I.put('office_plant', w - 2, h - 3, {}); I.put('waiting_chairs', 2, h - 3, {}); I.seat(2, h - 3, 0); I.seat(4, h - 3, 0); I.put('water_cooler', w - 2, 4);
    if (jobs && jobs.length) { I.spot({ t: 'hire', b: def.id, jobs, label: 'Ask about work' }, 5.5, 6.4); I.put('time_clock', 14, null, {}); I.spot({ t: 'clock', b: def.id, label: 'Time clock', r: 12 }, 14, 3.4); }
    return I.done(name);
  }

  /* home shells: bare rooms with fixed plumbing; furniture comes from the property system */
  const SHELLS = {
    motel: { w: 9, h: 9, floor: 'carpet', floorC: '#6a5a4a', wallC: '#d8c9a0', trim: '#8a6a48', bath: [6, 3, 2, 3] },
    studio: { w: 10, h: 9, floor: 'wood', floorC: '#8a6a48', wallC: '#cfc4ad', trim: '#6b4a34', bath: [7, 3, 2, 3], kitchen: [1, 2] },
    share: { w: 10, h: 9, floor: 'lino', floorC: '#a8a08c', wallC: '#b8b09a', trim: '#5a5448', bath: [7, 3, 2, 3], kitchen: [1, 2] },
    '1br': { w: 13, h: 10, floor: 'wood', floorC: '#a67c52', wallC: '#d8ceb8', trim: '#6b4a34', bath: [10, 3, 2, 3], kitchen: [1, 3], windows: 5 },
    '2br': { w: 16, h: 11, floor: 'wood', floorC: '#a67c52', wallC: '#dcd4c2', trim: '#5d6470', bath: [13, 3, 2, 3], kitchen: [1, 3], windows: 5 },
    loft: { w: 17, h: 12, floor: 'wood', floorC: '#7a5a3a', wall: 'brick', wallC: '#8a4f3c', trim: '#2a2440', bath: [14, 3, 2, 3], kitchen: [1, 4], windows: 4 },
    lux: { w: 18, h: 12, floor: 'wood', floorC: '#c9a878', wallC: '#ece6da', trim: '#3a4a5a', bath: [15, 3, 2, 4], kitchen: [1, 4], windows: 3 },
    penthouse: { w: 24, h: 14, floor: 'marble', floorC: '#e6e0d6', wall: 'panel', wallC: '#ece6da', trim: '#c9a45a', bath: [20, 3, 3, 4], kitchen: [1, 5], windows: 3, dado: true },
    townhouse: { w: 18, h: 12, floor: 'wood', floorC: '#a67c52', wallC: '#e3d9c6', trim: '#3d4a3a', bath: [15, 3, 2, 3], kitchen: [1, 4], windows: 5 },
    house: { w: 18, h: 12, floor: 'wood', floorC: '#b08a5a', wallC: '#e8dcc0', trim: '#3f74c9', bath: [15, 3, 2, 3], kitchen: [1, 4], windows: 4 },
    mansion: { w: 30, h: 17, floor: 'marble', floorC: '#e8e2d6', wall: 'panel', wallC: '#efe9df', trim: '#c9a45a', bath: [26, 3, 3, 4], kitchen: [1, 6], windows: 4, dado: true }
  };
  world.SHELLS = SHELLS;
  world.homeShell = function (layout, name, o) {
    const s = SHELLS[layout] || SHELLS.studio; o = o || {};
    const I = new Interior(s.w, s.h, { floor: o.floor || s.floor, floorC: o.floorC || s.floorC, wall: o.wall || s.wall || 'paint', wallC: o.wallC || s.wallC, trim: o.trim || s.trim, windows: s.windows || 0, dado: s.dado, floor2: 'tile', floor2C: '#d8dde0' });
    I.door(Math.max(2, (s.w >> 1) - 1));
    const tier = { motel: 1, studio: 1, share: 1, '1br': 2, '2br': 3, loft: 3, lux: 4, penthouse: 5, townhouse: 3, house: 3, mansion: 5 }[layout] || 2;
    if (s.bath) { const [bx, by, bw, bh] = s.bath; I.vwall(bx - 1, by, by + bh - 1, [[by + bh - 1, 1]]); I.hwall(by + bh + 1, bx - 1, bx + bw, []); I.floor(bx, by, bw + 1, bh, IT.FLOOR2); I.put('toilet', bx, by, { tier }, { fixed: true }); I.put(tier >= 4 ? 'bathtub' : 'shower', bx + 1, by, { tier }, { fixed: true, func: 'wash' }); I.put('sink', bx + (tier >= 4 ? 1 : 1), by + bh - 1 > by + 1 ? by + 2 : by + 1, { tier }, { fixed: true }); I.m.bath = { x: (bx + 1) * T + 8, y: (by + 1) * T + 12 }; }
    if (s.kitchen) { const [kx, kw] = s.kitchen; I.put('kitchen_counter', kx, 3, { w: kw, tier }, { fixed: true }); I.put('sink', kx + kw, 3, { tier }, { fixed: true }); }
    I.m.home = { layout, tier }; I.m.build = { x0: 1, y0: 3, x1: s.w - 2, y1: s.h - 2 };
    return I.done(name || 'Home');
  };

  /* ---------- resolve a building (and floor) to a map ---------- */
  world.interior = function (bid, floor) {
    const def = D.buildings[bid]; if (!def) return null;
    const id = 'in:' + bid + (floor ? ':' + floor : '');
    if (world.maps[id]) return world.maps[id];
    let m = null;
    if (floor && world.floorBuilders[floor.split(':')[0]]) m = world.floorBuilders[floor.split(':')[0]](def, floor);
    else if (floor && def.floors) { const fl = def.floors.find((f) => f.id === floor); if (fl) m = fl.kind === 'realtor' ? desk(def, 'realtor', 'Listings desk', fl.name, fl.jobs, 'realtor') : fl.kind === 'jobcenter' ? desk(def, 'jobs', 'Job counsellor', fl.name, null, 'counsellor') : office(def, fl.name, fl); }
    if (!m) {
      const k = def.kind;
      const fn = TPL[k] || (k === 'gas' ? TPL.shop : k === 'mansion' || k === 'house' ? null : TPL.office);
      if (k === 'mansion' || k === 'house') m = world.homeShell(k === 'mansion' ? 'mansion' : 'house', def.name);
      else m = fn(def);
    }
    m.id = id; m.b = bid; m.floor = floor || null; m.district = def.district; m.def = def;
    if (!m.amb) m.amb = { shop: 'shop', food: def.serve === 'bar' ? 'bar' : 'restaurant', bank: 'bank', broker: 'office', office: 'office', tower: 'lobby', apt: 'lobby', hotel: 'lobby', motel: 'lobby', gym: 'gym', cinema: 'cinema', hospital: 'lobby', garage: 'industrial', mansion: 'home', house: 'home' }[def.kind] || 'shop';
    world.maps[id] = m; return m;
  };
  /* other systems add builders for special floors: world.floorBuilders.unit = (def, 'unit:<propId>') => map */
  world.floorBuilders = {};
  world.forget = function (bid, floor) { delete world.maps['in:' + bid + (floor ? ':' + floor : '')]; };

  /* ---------- transitions ---------- */
  let fade = null;
  function transition(fn) {
    if (!fade) { fade = HC.h('div', { style: { position: 'fixed', inset: '0', background: '#0d0b16', opacity: '0', transition: 'opacity .16s', pointerEvents: 'none', zIndex: 20 } }); document.body.appendChild(fade); }
    HC.player.frozen = true; fade.style.opacity = '1';
    setTimeout(() => { try { fn(); } finally { HC.render.snap = true; fade.style.opacity = '0'; HC.player.frozen = false; } }, 170);
  }
  world.enter = function (bid, floor, o) {
    const b = world.city.bById[bid]; o = o || {};
    const m = world.interior(bid, floor); if (!m) return false;
    if (b && !floor) b.openT = 0.6;
    HC.audio && HC.audio.sfx(m.def && (m.def.kind === 'shop' || m.def.kind === 'food') ? 'door_shop' : 'door');
    const go = () => {
      const sp = HC.state.player; sp.inside = { b: bid, f: floor || null }; sp.map = m.id; world.cur = m;
      sp.x = o.x != null ? o.x : m.entry.x; sp.y = o.y != null ? o.y : m.entry.y; sp.dir = 3;
      HC.bus.emit('enter', m, bid, floor);
    };
    if (o.instant) go(); else transition(go);
    return true;
  };
  world.exit = function (o) {
    const sp = HC.state.player, ins = sp.inside; if (!ins) return;
    o = o || {};
    HC.audio && HC.audio.sfx('door');
    const prev = world.cur;
    const go = () => {
      if (ins.f && !o.street) { world.enter(ins.b, null, { instant: true }); return; }      // upper floor / unit -> lobby
      const b = world.city.bById[ins.b]; sp.inside = null; sp.map = 'city'; world.cur = world.city;
      sp.x = b.door.tx * T + 8; sp.y = b.door.ty * T + 9; sp.dir = 0; b.openT = 0.6;
      HC.bus.emit('exit', prev, ins.b);
    };
    if (o.instant) go(); else transition(go);
  };
  HC.bus.on('enterMap', (ins) => { if (ins && ins.b) { const m = world.interior(ins.b, ins.f); if (m) { world.cur = m; return; } } world.cur = world.city; if (HC.state) { HC.state.player.inside = null; HC.state.player.map = 'city'; } });

  /* doors */
  HC.act = HC.act || {};
  HC.act.exit = function () { world.exit(); };
  /* may the player walk in right now? other systems can veto or reroute: world.doorRules.push(fn(def, b) -> true | false | 'handled') */
  world.doorRules = [];
  HC.act.door = function (s) {
    const b = world.city.bById[s.b], def = b.def;
    for (const r of world.doorRules) { const v = r(def, b); if (v === 'handled') return; if (v === false) return; if (v === true) { world.enter(s.b); return; } }
    if (!world.isOpen(def)) { HC.ui.toast(def.name + ' is closed. Hours: ' + fmtH(def.hours[0]) + ' – ' + fmtH(def.hours[1]), 'bad'); HC.audio && HC.audio.sfx('lock_fail'); HC.bus.emit('doorClosed', def, b); return; }
    world.enter(s.b);
  };
  function fmtH(h) { h = h % 24; const ap = h >= 12 ? 'PM' : 'AM'; let x = h % 12; if (x === 0) x = 12; return x + ' ' + ap; }
  world.fmtHour = fmtH;

  /* service desks: each gameplay module registers HC.svc.<name> = fn(spot) */
  HC.svc = HC.svc || {};
  HC.act.svc = function (s) { const f = HC.svc[s.svc]; if (f) f(s); else HC.ui.toast('Nobody is serving here right now.'); };
  HC.svc.teller = HC.svc.banker = (s) => HC.bank.branchUI(s.bank || 'fvn');
  HC.svc.atm = (s) => HC.bank.atmUI(s.bank || 'fvn');
  HC.act.atm = (s) => HC.bank.atmUI(s.bank || 'fvn');
  HC.svc.broker = () => HC.market.deskUI();
  HC.svc.dealer = (s) => { if (!(HC.traffic && HC.traffic.dealerUI)) return HC.ui.toast('The sales floor is closed today.'); const b = world.city.bById[s.b]; HC.traffic.dealerUI(s.dealer, b ? { x: b.door.tx * T + 8, y: b.door.ty * T + 24 } : undefined); };
  HC.svc.garage = () => (HC.traffic && HC.traffic.garageUI ? HC.traffic.garageUI() : HC.ui.toast('The shop is backed up today.'));

  /* walk out through the doorway + door animation timers */
  function showroom(R, map) {
    if (!map.showcars || !HC.art.vehicle) return;
    let list = []; try { list = (HC.data.vehiclesFor ? HC.data.vehiclesFor(map.showcars[0].dealer) : []) || []; } catch (e) { list = []; }
    if (!list.length) return;
    for (const c of map.showcars) {
      const m = list[(c.i * 3 + 1) % list.length], md = typeof m === 'string' ? HC.data.vehicles[m] : m; if (!md) continue;
      const s = HC.art.vehicle(md.id, (md.colors || [])[c.i % ((md.colors || [1]).length)], 2, {});
      R.add(c.y + 6, s.img, c.x - s.img.width / 2, c.y + s.fh / 2 - s.img.height, { glow: map.env.nf > 0.2 ? s.glow : null });
    }
  }
  HC.reg({
    id: 'interiors',
    draw(R, map) { showroom(R, map); },
    update(dt) {
      const map = world.cur, sp = HC.state.player;
      if (map && map.buildings) for (const b of map.buildings) if (b.openT > 0) b.openT -= dt;
      if (map && map.interior && !HC.player.frozen && !sp.veh) { const ty = sp.y >> 4, tx = sp.x >> 4; if (ty === map.H - 1 && map.tile[ty * map.W + tx] === IT.DOOR && sp.y > (map.H - 1) * T + 9 && HC.input.down('down')) world.exit(); }
    }
  });
})();
