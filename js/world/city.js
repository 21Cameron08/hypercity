/* HYPERCITY — city builder. Turns data/city.js into a playable map:
   ground tiles, solids, buildings with doors, street furniture, lots/parks/estates, interaction spots.
   HC.world.buildCity() -> map   (deterministic; the city is authored, not random)                         */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, T = 16;
  const world = (HC.world = HC.world || { maps: {}, cur: null });
  const TT = (HC.TT = { VOID: 0, ROAD: 1, WALK: 2, CROSS: 3, PARK: 4, GRASS: 5, DIRT: 6, SAND: 7, WATER: 8, BOARD: 9, PLAZA: 10, ALLEY: 11, LOT: 12, CONC: 13, LAWN: 14, PATH: 15, POOL: 16, COURT: 17, FLOOR: 18, DOCK: 19, FOREST: 20, GREEN: 21 });
  const DIST = (world.DIST = ['downtown', 'oldtown', 'ent', 'industrial', 'intl', 'waterfront', 'hills', 'suburb', 'yards']);   // append only: map.dist stores the index
  /* walking cost per tile type for pathfinding (0 = impassable) */
  const COST = []; COST[TT.ROAD] = 7; COST[TT.WALK] = 1; COST[TT.CROSS] = 1.3; COST[TT.PARK] = 7; COST[TT.GRASS] = 1.7; COST[TT.DIRT] = 2; COST[TT.SAND] = 1.9; COST[TT.WATER] = 0;
  COST[TT.BOARD] = 1; COST[TT.PLAZA] = 1; COST[TT.ALLEY] = 1.5; COST[TT.LOT] = 1.6; COST[TT.CONC] = 1.6; COST[TT.LAWN] = 5; COST[TT.PATH] = 1.1; COST[TT.POOL] = 0; COST[TT.COURT] = 3; COST[TT.FLOOR] = 0; COST[TT.DOCK] = 1.5; COST[TT.FOREST] = 0; COST[TT.GREEN] = 4; COST[TT.VOID] = 0;

  world.buildCity = function () {
    const G = D.grid, W = G.W, H = G.H, VX = G.VX, HY = G.HY;
    const rnd = HC.RNG(20311871);
    const map = {
      id: 'city', outdoor: true, W, H, pw: W * T, ph: H * T,
      tile: new Uint8Array(W * H), dist: new Uint8Array(W * H), mark: new Uint8Array(W * H),
      solid: new Uint8Array(W * H), cost: new Float32Array(W * H),
      buildings: [], objs: [], spots: [], areas: [], vehSpots: [], parkSpots: [], lightsTL: [], bById: {}
    };
    const idx = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const set = (x, y, t) => { if (inb(x, y)) map.tile[idx(x, y)] = t; };
    const get = (x, y) => (inb(x, y) ? map.tile[idx(x, y)] : TT.VOID);
    const fill = (x, y, w, h, t) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, t); };
    const cutV = (i, r) => G.cutV.some((c) => c[0] === i && c[1] === r);
    const NS = HY.length, NA = VX.length, NR = G.rowH.length;

    /* ---------- districts ---------- */
    const colOf = (x) => { let c = 0; for (let i = 0; i < NA; i++) if (VX[i] <= x) c = i; return Math.min(c, NA - 2); };
    const rowOf = (y) => { let j = -1; for (let k = 0; k < NS; k++) if (HY[k] <= y) j = k; if (j < 0) return 0; const inCorr = y < HY[j] + 6; return HC.clamp(inCorr ? j - 1 : j, 0, NR - 1); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) map.dist[idx(x, y)] = DIST.indexOf(G.districts[rowOf(y)][colOf(x)]);
    map.districtAt = (px_, py_) => DIST[map.dist[idx(HC.clamp(px_ >> 4, 0, W - 1), HC.clamp(py_ >> 4, 0, H - 1))]];
    const distT = (x, y) => DIST[map.dist[idx(HC.clamp(x, 0, W - 1), HC.clamp(y, 0, H - 1))]];

    /* ---------- base ground ---------- */
    const X0 = VX[0], X1 = VX[NA - 1] + 4, YS = HY[NS - 1] + 6;        // city extents; YS = first row south of Strand Dr
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(x, y, y < HY[0] || x < X0 || x >= X1 ? TT.FOREST : TT.GRASS);

    /* ---------- shore: boardwalk / beach / water, docks under the industrial blocks ---------- */
    const dockX1 = VX[3];                                              // docks from the west edge to Mercer Ave
    for (let x = 0; x < W; x++) {
      const dock = x < dockX1;
      for (let y = YS; y < H; y++) {
        const k = y - YS;
        if (dock) set(x, y, k < 6 ? TT.DOCK : TT.WATER);
        else set(x, y, k < 4 ? TT.BOARD : k < 8 ? TT.SAND : TT.WATER);
      }
    }
    /* ragged shoreline */
    for (let x = dockX1; x < W; x++) { const n = Math.round(Math.sin(x * 0.31) * 1.2 + Math.sin(x * 0.11 + 2) * 1.1); for (let k = 0; k < Math.abs(n); k++) set(x, YS + 8 + (n > 0 ? k : -1 - k), n > 0 ? TT.SAND : TT.WATER); }
    /* piers */
    const piers = [VX[4] - 6, VX[5] + 9, VX[6] + 14]; if (NA > 8) piers.push(VX[7] + 13);
    for (const pxm of piers) { fill(pxm, YS + 4, 2, 12, TT.BOARD); fill(pxm - 2, YS + 14, 6, 2, TT.BOARD); map.areas.push({ k: 'pier', x: pxm - 2, y: YS + 4, w: 6, h: 12 }); }
    /* dock fingers */
    for (const dx of [VX[0] + 8, VX[1] + 6, VX[2] + 4]) fill(dx, YS + 6, 3, 7, TT.DOCK);

    /* ---------- streets + avenues ---------- */
    for (let j = 0; j < NS; j++) {
      const y = HY[j];
      for (let x = X0; x < X1; x++) { set(x, y, TT.WALK); set(x, y + 1, TT.WALK); set(x, y + 2, TT.PARK); set(x, y + 3, TT.ROAD); set(x, y + 4, TT.ROAD); set(x, y + 5, TT.WALK); map.mark[idx(x, y + 3)] = 1; map.mark[idx(x, y + 4)] = 2; map.mark[idx(x, y + 2)] = 7; }
    }
    const armN = (i, j) => j > 0 && !cutV(i, j - 1), armS = (i, j) => j < NS - 1 && !cutV(i, j);
    for (let i = 0; i < NA; i++) for (let r = 0; r < NS - 1; r++) {
      if (cutV(i, r)) continue;
      for (let y = HY[r] + 6; y < HY[r + 1]; y++) { set(VX[i], y, TT.WALK); set(VX[i] + 1, y, TT.ROAD); set(VX[i] + 2, y, TT.ROAD); set(VX[i] + 3, y, TT.WALK); map.mark[idx(VX[i] + 1, y)] = 3; map.mark[idx(VX[i] + 2, y)] = 4; }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NS; j++) {
      const x = VX[i], y = HY[j], n = armN(i, j), s = armS(i, j);
      for (let k = 2; k <= 4; k++) for (let q = 0; q < 4; q++) { set(x + q, y + k, TT.ROAD); map.mark[idx(x + q, y + k)] = 5; }
      for (let q = -2; q < 6; q++) if (get(x + q, y + 2) === TT.PARK) { set(x + q, y + 2, TT.ROAD); map.mark[idx(x + q, y + 2)] = 5; }
      for (let q = 1; q <= 2; q++) {
        if (n) { set(x + q, y, TT.ROAD); set(x + q, y + 1, TT.CROSS); map.mark[idx(x + q, y)] = 2 + q; map.mark[idx(x + q, y + 1)] = 9; }
        if (s) { set(x + q, y + 5, TT.CROSS); map.mark[idx(x + q, y + 5)] = 9; }
      }
      /* crosswalks over the street, on both sides of the avenue */
      for (let k = 2; k <= 4; k++) { set(x, y + k, TT.CROSS); set(x + 3, y + k, TT.CROSS); map.mark[idx(x, y + k)] = 8; map.mark[idx(x + 3, y + k)] = 8; }
    }

    /* ---------- helpers for dressing ---------- */
    const PD = HC.art.propDefs || {};
    function prop(kind, x, y, o, extra) {
      if (!PD[kind]) return null;
      const ob = Object.assign({ src: 'prop', k: kind, x: Math.round(x), y: Math.round(y), o: o || {} }, extra || {});
      if (!ob.o.district) ob.o.district = map.districtAt(ob.x, ob.y);
      map.objs.push(ob); return ob;
    }
    function furn(kind, tx, ty, o, extra) {
      const ob = Object.assign({ src: 'furn', k: kind, tx, ty, x: tx * T, y: ty * T, o: o || {} }, extra || {});
      map.objs.push(ob); return ob;
    }
    const spot = (s) => { map.spots.push(s); return s; };
    const tc = (t) => t * T + 8;                                         // tile centre in px

    /* ---------- blocks ---------- */
    const baseGround = { downtown: TT.PLAZA, oldtown: TT.ALLEY, ent: TT.ALLEY, industrial: TT.CONC, intl: TT.ALLEY, waterfront: TT.GRASS, hills: TT.LAWN, suburb: TT.GRASS, yards: TT.CONC };
    for (const blk of D.blocks) {
      const span = blk.span || 1, c = blk.c, r = blk.r;
      const bx = VX[c] + 4, bw = VX[c + span] - bx, by = HY[r] + 6, bh = G.rowH[r], yb = by + bh - 1;
      const dn = G.districts[r][c], base = baseGround[dn];
      fill(bx, by, bw, bh, base);
      /* measure */
      let total = 0;
      for (const L of blk.lots) total += typeof L === 'number' ? L : typeof L === 'string' ? D.buildings[L].w : L.lot || L.w;
      if (total > bw) console.warn('[city] block', c, r, 'lots', total, 'exceed width', bw);
      let cur = bx + Math.max(0, Math.floor((bw - total) / 2));
      const fronts = [];                                                 // [x0, x1] spans that have a facade on the sidewalk
      for (const L of blk.lots) {
        if (typeof L === 'number') { alley(cur, by, L, bh, dn); cur += L; continue; }
        if (typeof L === 'string' || L.b) {
          const def = D.buildings[typeof L === 'string' ? L : L.b];
          const lotW = L.lot || def.w, back = L.back || 0;
          const tx = cur + Math.floor((lotW - def.w) / 2), ty = yb - back - def.d + 1;
          placeBuilding(def, tx, ty, dn, back, yb);
          if (L.lot) estate(def, cur, by, lotW, bh, tx, ty, back, L.deco || [], dn);
          else { fronts.push([tx, tx + def.w - 1, def]); rear(tx, by, def.w, ty - by, dn, def); }
          cur += lotW; continue;
        }
        feature(L, cur, by, L.w, bh, dn); cur += L.w;
      }
      blk._rect = [bx, by, bw, bh]; blk._fronts = fronts;
    }

    function placeBuilding(def, tx, ty, dn, back, yb) {
      def.district = dn;
      const dt = HC.art.buildingDoorTile(def);
      fill(tx, ty, def.w, def.d, TT.FLOOR);
      for (let j = 0; j < def.d; j++) for (let i = 0; i < def.w; i++) map.solid[idx(tx + i, ty + j)] = 1;
      const b = { id: def.id, def, tx, ty, w: def.w, d: def.d, x: tx * T, y: ty * T, pw: def.w * T, ph: def.d * T, base: (ty + def.d) * T, door: { tx: tx + dt, ty: ty + def.d }, back, district: dn, openT: 0 };
      map.buildings.push(b); map.bById[def.id] = b;
      spot({ t: 'door', b: def.id, x: tc(b.door.tx), y: b.door.ty * T + 3, r: 14, label: def.name });
      if (back) for (let y = b.door.ty; y <= yb; y++) set(b.door.tx, y, TT.PATH);
    }
    function alley(x, y, w, h, dn) {
      fill(x, y, w, h, dn === 'hills' ? TT.LAWN : dn === 'waterfront' || dn === 'suburb' ? TT.PATH : dn === 'downtown' ? TT.PLAZA : TT.ALLEY);
      const yb = y + h - 1;
      if (dn === 'hills' || dn === 'waterfront' || dn === 'suburb') { prop('bush', tc(x), (yb - 1) * T, { v: rnd.i(3) }); return; }
      if (dn === 'downtown') { prop('planter', tc(x), (yb - 1) * T + 8, { v: 1 }); return; }
      const junk = ['trash_bags', 'dumpster', 'cardboard_pile', 'pallet_stack', 'crate_pile', 'tire_pile'];
      prop(junk[rnd.i(junk.length)], tc(x), (yb - 2) * T + 6, { v: rnd.i(3) }, { act: 'dumpster' });
      if (rnd.chance(0.6)) prop('puddle', tc(x), yb * T + 6, { v: rnd.i(2) });
      if (rnd.chance(0.5)) prop('graffiti', tc(x), (yb - 1) * T, { v: rnd.i(8) });
      if (w > 1 && rnd.chance(0.5)) prop('shopping_cart', tc(x + 1), (yb - 3) * T, {});
    }
    /* the strip behind a row building: mostly hidden by the roof, but its top rows show from the street above */
    function rear(x, y, w, h, dn, def) {
      if (h <= 0) return;
      if (dn === 'hills') return;
      const yy = y * T + 12;
      if (dn === 'waterfront' || dn === 'suburb') { for (let i = 0; i < w; i += 3) prop(rnd.chance(0.5) ? 'bush' : 'tree_street', tc(x + i) + rnd.r(-3, 3), yy + rnd.r(0, 8), { v: rnd.i(5) }); return; }
      if (dn === 'downtown') { for (let i = 1; i < w; i += 4) prop(rnd.chance(0.5) ? 'planter' : 'ac_ground_unit', tc(x + i), yy + 6, { v: 1 }); if (w > 6) prop('utility_box', tc(x + w - 1), yy + 4, { v: rnd.i(3) }); return; }
      const junk = dn === 'industrial' ? ['pallet_stack', 'crate_pile', 'tire_pile', 'dumpster', 'cardboard_pile', 'barrel_fire'] : ['dumpster', 'trash_bags', 'cardboard_pile', 'ac_ground_unit', 'gas_meter', 'pallet_stack'];
      for (let i = 0; i < w; i += 2 + rnd.i(2)) {
        const k = junk[rnd.i(junk.length)];
        prop(k, tc(x + i) + rnd.r(-2, 2), yy + rnd.r(2, 12), { v: rnd.i(4) }, k === 'dumpster' || k === 'trash_bags' ? { act: 'dumpster' } : null);
      }
      if (w >= 5) prop('power_pole', tc(x + (w >> 1)), yy - 2, { v: rnd.i(2) });
      if (rnd.chance(0.5)) prop('puddle', tc(x + rnd.i(w)), yy + 14, { v: rnd.i(2) });
      for (let i = 0; i < w; i++) if (rnd.chance(0.25)) prop('graffiti', tc(x + i), yy + 22, { v: rnd.i(8) });
      if (h >= 4) prop('back_door_light', tc(x + 1), (y + h) * T - 2, {});
    }

    /* estate: a private lot with the house set back, hedged, gated, and dressed */
    function estate(def, x, y, w, h, tx, ty, back, deco, dn) {
      const yb = y + h - 1, small = def.kind === 'house', club = def.kind === 'countryclub';
      fill(x, y, w, h, small ? TT.GRASS : TT.LAWN);
      const b = map.bById[def.id], doorX = b.door.tx;
      if (def.kind === 'gas') {
        fill(x, y, w, h, TT.CONC);
        for (let i = 0; i < 2; i++) { const fx = x + 1 + i * 3; furn('fuel_pump', fx, yb - 2, { c: def.c2 }, { act: 'fuel' }); spot({ t: 'fuel', x: tc(fx) + 12, y: (yb - 1) * T, r: 22, label: 'Solvane pump' }); }
        prop('billboard_small', tc(x + w - 1), (yb - 3) * T, { text: 'SOLVANE|FUEL', c: def.c2, c2: '#f4efe6' });
        prop('lamp_street', tc(x), yb * T + 8, { district: 'industrial' }); prop('vending_street', tc(tx + def.w - 1), b.door.ty * T + 6, {}, { act: 'vend' });
        prop('trash_can', tc(tx), b.door.ty * T + 8, { v: 1 });
        return;
      }
      /* perimeter along the sidewalk with a gate at the path */
      const fence = small ? 'wood_fence' : 'hedge_tall', fpitch = T;
      for (let i = 0; i < w; i++) {
        const gx = x + i;
        if (gx === doorX) continue;
        if (!small && Math.abs(gx - doorX) === 1 && !club) continue;       // room for the double gate
        prop(fence, tc(gx), yb * T + 14, { v: 0 });
      }
      if (!small && !club) { prop('gate_estate', tc(doorX), yb * T + 15, {}, { gate: def.id }); set(doorX - 1, yb, TT.PATH); set(doorX + 1, yb, TT.PATH); prop('mailbox_estate', tc(doorX + 2), yb * T + 10, {}); prop('security_camera_pole', tc(doorX - 2), yb * T + 10, {}); }
      /* side + rear planting */
      for (let j = 0; j < h - 1; j += 2) { prop(small ? 'bush' : 'tree_topiary', tc(x), (y + j) * T + 12, { v: rnd.i(3) }); if (!small) prop('tree_topiary', tc(x + w - 1), (y + j) * T + 12, { v: rnd.i(3) }); }
      for (let i = 2; i < w - 2; i += 3) prop(rnd.chance(0.5) ? 'tree_pine' : 'tree_big', tc(x + i) + rnd.r(-4, 4), y * T + 10 + rnd.r(0, 6), {});
      const left = tx - x, right = x + w - (tx + def.w);
      const fy = ty + def.d;                                              // first row in front of the house
      for (const dk of deco) {
        if (dk === 'fountain') { const fx = doorX + (club ? 5 : 3); if (fx + 1 < x + w) prop(PD.fountain_grand ? 'fountain_grand' : 'fountain', tc(fx), (fy + 1) * T + 10, {}); }
        else if (dk === 'garden') { for (let i = x + 1; i < x + w - 1; i++) { if (Math.abs(i - doorX) < 1) continue; if (i >= tx && i < tx + def.w && !small) { if (rnd.chance(0.5)) prop('flowerbed', tc(i), (yb - 1) * T + 6, { v: rnd.i(3) }); } else prop(rnd.chance(0.5) ? 'flowerbed' : 'bush', tc(i), (fy + rnd.i(Math.max(1, back))) * T + 8, { v: rnd.i(3) }); } if (small) prop('garden_gnome', tc(doorX + 1), fy * T + 12, {}); }
        else if (dk === 'pool') {
          const side = right >= left ? 1 : -1, room = side > 0 ? right : left;
          let pw = Math.min(5, room - 1), ph = 3, px0 = side > 0 ? tx + def.w + 1 : tx - 1 - pw, py0 = ty + 1;
          if (pw < 2) { pw = Math.min(6, def.w - 6); px0 = tx + 1; py0 = fy + 1; ph = Math.max(1, back - 2); }
          if (pw >= 2 && ph >= 1) { fill(px0 - 1, py0 - 1, pw + 2, ph + 2, TT.PATH); fill(px0, py0, pw, ph, TT.POOL); for (let i = 0; i < pw; i += 2) prop('pool_lounger', tc(px0 + i), (py0 + ph + 1) * T, {}); prop('pool_umbrella', tc(px0 + pw), (py0 + ph + 1) * T + 2, { c: def.c2 }); prop('pool_ladder', tc(px0), (py0 + 1) * T, {}); map.areas.push({ k: 'pool', b: def.id, x: px0, y: py0, w: pw, h: ph }); }
        } else if (dk === 'garage' && b) {
          const gx = tx + def.w - 2;                                      // driveway from the garage doors to the street
          for (let yy = fy; yy <= yb; yy++) { set(gx, yy, TT.CONC); set(gx - 1, yy, TT.CONC); }
          map.vehSpots.push({ k: 'estate', b: def.id, x: (gx) * T, y: (fy + 1) * T + 4, dir: 0 });
        } else if (dk === 'tennis') { const cx = x + 1, cy = fy; const cw = Math.min(6, left - 1), ch = Math.min(3, back); if (cw >= 4) { fill(cx, cy, cw, ch, TT.COURT); prop('tennis_net', tc(cx + (cw >> 1)) - 8, (cy + ch) * T - 8, {}); map.areas.push({ k: 'court', x: cx, y: cy, w: cw, h: ch }); } }
        else if (dk === 'green') { const gx = tx + def.w + 1, gw = x + w - gx - 1; if (gw >= 3) { fill(gx, fy - 2, gw, Math.min(4, back + 1), TT.GREEN); prop('golf_flag', tc(gx + gw - 2), (fy) * T, {}); prop('golf_cart', tc(gx), (fy + 1) * T + 8, {}); } }
        else if (dk === 'helipad') { /* drawn on the roof */ }
      }
      if (club) { for (let i = -1; i <= 1; i++) set(doorX + i, yb, TT.PATH); for (let yy = fy; yy <= yb; yy++) { set(doorX - 1, yy, TT.PATH); set(doorX + 1, yy, TT.PATH); } prop('lamp_garden', tc(doorX - 2), (fy + 1) * T, {}); prop('lamp_garden', tc(doorX + 2), (fy + 1) * T, {}); prop('marble_urn', tc(doorX - 2), yb * T + 6, {}); prop('marble_urn', tc(doorX + 2), yb * T + 6, {}); }
      else if (!small) { prop('lamp_garden', tc(doorX - 1), (fy + 1) * T + 4, {}); prop('lamp_garden', tc(doorX + 1), (fy + 1) * T + 4, {}); prop('marble_urn', tc(doorX - 1), fy * T + 6, {}); prop('marble_urn', tc(doorX + 1), fy * T + 6, {}); }
      map.areas.push({ k: 'estate', b: def.id, x, y, w, h });
    }

    function feature(L, x, y, w, h, dn) {
      const yb = y + h - 1, deco = L.deco || [], k = L.k;
      const metro = () => {
        const mx = x + Math.min(w - 2, 1), my = yb - 1;
        const name = D.metroNames[dn] || 'Metro';
        if (PD.metro_stairs) prop('metro_stairs', tc(mx) + 8, (my + 1) * T + 10, {}, { flat: true });
        prop('metro_entrance', tc(mx) + 8, (my + 1) * T + 10, { text: 'M' });
        spot({ t: 'metro', name, district: dn, x: tc(mx) + 8, y: (my + 1) * T + 14, r: 18, label: name + ' station' });
      };
      if (k === 'plaza') {
        fill(x, y, w, h, TT.PLAZA);
        if (deco.includes('metro')) metro();
        if (deco.includes('statue')) prop('statue_founder', tc(x + (w >> 1)) + (w % 2 ? 0 : -8), (yb - 3) * T, {});
        if (deco.includes('fountain')) { prop('fountain', tc(x + (w >> 1)) + 8, (yb - 2) * T, {}); map.areas.push({ k: 'plaza', name: L.name, x, y: yb - 5, w, h: 6 }); }
        if (deco.includes('sculpture')) prop('sculpture_modern', tc(x + (w >> 1)), (yb - 1) * T, {});
        if (deco.includes('carts')) [['hotdog', 'hotdog_cart', 'Hot dog cart'], ['pretzel', 'pretzel_cart', 'Pretzel cart']].forEach((c, n) => { const cy = yb - 7 - n * 3; furn('food_cart', x, cy, { v: c[0] }, { act: 'vendor' }); spot({ t: 'vendor', menu: c[1], x: tc(x + 1), y: (cy + 1) * T + 8, r: 18, label: c[2] }); });
        if (w >= 3) { prop('bench', tc(x) + 2, (yb - 4) * T, { v: 0 }, { act: 'bench' }); prop('tree_street', tc(x + w - 1), (yb - 5) * T, { v: rnd.i(5) }); prop('planter', tc(x + w - 1), yb * T + 4, { v: dn === 'downtown' ? 1 : 0 }); }
        else if (w === 2) prop('planter', tc(x), (yb - 2) * T, { v: 1 });
        else prop('tree_street', tc(x), (yb - 1) * T, { v: rnd.i(5) });
        if (L.name) map.areas.push({ k: 'plaza', name: L.name, x, y, w, h });
      } else if (k === 'lot' || k === 'carlot') {
        /* parking: two rows of bays with an aisle */
        fill(x, y, w, h, TT.ALLEY);
        for (let i = 0; i < w; i++) { set(x + i, yb - 1, TT.LOT); set(x + i, yb - 4, TT.LOT); }
        for (let i = 0; i < w; i++) for (const yy of [yb - 1, yb - 4]) {
          if (k === 'carlot') { if (yy === yb - 1) map.vehSpots.push({ k: 'sale', dealer: 'used', x: tc(x + i), y: yy * T + 6, dir: 0 }); }
          else map.parkSpots.push({ x: tc(x + i), y: yy * T + 6, dir: 0, lot: true });
        }
        prop('lamp_street', tc(x), (yb - 2) * T, { district: dn }); prop('lamp_street', tc(x + w - 1), (yb - 5) * T, { district: dn });
        if (k === 'carlot') { for (let i = 0; i + 1 < w; i += 2) prop('string_lights', tc(x + i) + 8, (yb - 2) * T, {}); prop('sandwich_board', tc(x), yb * T + 10, { text: 'DEALS' }); }
        else { prop('parking_sign', tc(x + w - 1), yb * T + 10, {}); if (PD.barrier_arm) prop('barrier_arm', tc(x) + 8, yb * T + 12, {}); }
        for (let i = 0; i < w; i++) prop('chainlink_fence', tc(x + i), y * T + 10, {});
        if (deco.includes('metro')) metro();
        map.areas.push({ k, name: L.name, x, y, w, h });
      } else if (k === 'park') {
        fill(x, y, w, h, TT.GRASS);
        const cy = y + (h >> 1);
        for (let i = 0; i < w; i++) set(x + i, cy, TT.PATH);
        for (const fx of [x + 5, x + (w >> 1), x + w - 6]) for (let j = 0; j < h; j++) set(fx, y + j, TT.PATH);
        fill(x + (w >> 1) - 2, cy - 1, 5, 3, TT.PLAZA);
        prop('fountain', tc(x + (w >> 1)), (cy + 1) * T + 4, {});
        prop('bandstand', tc(x + 9), (cy - 1) * T, {});
        fill(x + w - 5, y + 1, 4, 3, TT.COURT); prop('basketball_hoop', tc(x + w - 3), (y + 1) * T + 4, {});
        prop('playground_swing', tc(x + 2), (cy - 2) * T, {}); prop('playground_slide', tc(x + 2), (cy + 3) * T, {});
        prop('picnic_table', tc(x + w - 9), (cy + 3) * T, {}); prop('picnic_table', tc(x + w - 11), (cy - 2) * T, {}); prop('bbq_grill', tc(x + w - 9), (cy - 2) * T, {});
        prop('park_sign', tc(x + (w >> 1)) + 20, yb * T + 10, { text: 'STRAND|PARK' });
        for (let i = 0; i < 22; i++) { const txx = x + 1 + rnd.i(w - 2), tyy = y + rnd.i(h); if (get(txx, tyy) !== TT.GRASS) continue; prop(i % 4 === 0 ? 'tree_big' : i % 4 === 1 ? 'tree_street' : i % 4 === 2 ? 'bush' : 'flowerbed', tc(txx), tyy * T + 12, { v: rnd.i(5) }); }
        for (const bx of [x + 4, x + (w >> 1) - 4, x + (w >> 1) + 4]) prop('bench', tc(bx), cy * T - 2, { v: 0 }, { act: 'bench' });
        { /* half court: seven tiles by six, hoop centred on the north edge */
          const qx = x + w - 8, qy = y + 1, qw = 7, qh = 6, hoop = map.objs.find((o) => o.k === 'basketball_hoop' && o.x > x * T && o.x < (x + w) * T);
          fill(qx, qy, qw, qh, TT.COURT);
          /* clear what stood on the asphalt, and any tree whose canopy would hang over it; everything beside the court stays */
          for (let i = map.objs.length - 1; i >= 0; i--) { const o = map.objs[i], tr = /^tree/.test(o.k), mx = tr ? 16 : 2; if (o.src === 'prop' && o !== hoop && o.x > qx * T - mx && o.x < (qx + qw) * T + mx && o.y > qy * T - 4 && o.y < (qy + qh) * T + (tr ? 44 : 4)) map.objs.splice(i, 1); }
          /* a cage fence behind the hoop with a gap where the path comes in, a courtside bench, planting along the south line */
          for (let i = 0; i < qw; i++) if (i !== 2) prop('chainlink_fence', tc(qx + i), qy * T + 2, {});
          prop('bench', tc(qx + 4), (qy + qh) * T + 13, { v: 0 }, { act: 'bench' });
          prop('flowerbed', tc(qx + 1), (qy + qh) * T + 12, { v: 1 }); prop('bush', tc(qx + 6), (qy + qh) * T + 14, { v: 0 }); prop('bush', qx * T - 8, (qy + qh) * T + 26, { v: 2 });
          prop('tree_street', (qx + qw) * T + 8, (qy + qh) * T + 30, { v: 3 }); prop('tree_street', (qx + qw) * T + 8, qy * T - 2, { v: 1 });
          if (hoop) { hoop.x = qx * T + (qw * T >> 1); hoop.y = qy * T + 6; map.areas.push({ k: 'court', sport: 'bball', name: L.name + ' court', x: qx, y: qy, w: qw, h: qh, hoop: { x: hoop.x, y: hoop.y } }); }
        }
        for (const lx of [x + 6, x + (w >> 1) + 3]) prop('lamp_street', tc(lx), (cy + 1) * T + 2, { district: 'waterfront' });
        prop('lamp_street', (x + w - 1) * T + 6, (y + 3) * T, { district: 'waterfront' });
        furn('food_cart', x + (w >> 1) + 3, cy + 1, { v: 'icecream' }, { act: 'vendor' }); spot({ t: 'vendor', menu: 'icecream', x: tc(x + (w >> 1) + 4), y: (cy + 2) * T + 8, r: 18, label: 'Ice cream cart' });
        furn('food_cart', x + 6, cy + 1, { v: 'pretzel' }, { act: 'vendor' }); spot({ t: 'vendor', menu: 'pretzel_cart', x: tc(x + 7), y: (cy + 2) * T + 8, r: 18, label: 'Pretzel cart' });
        if (deco.includes('metro')) {
          const sx = x, sw = w; x = sx + w - 16; metro(); const mpx = tc(x + 1) + 8, mpy = yb * T + 10; x = sx; w = sw;
          for (let i = map.objs.length - 1; i >= 0; i--) { const o = map.objs[i]; if (o.src === 'prop' && /^(tree|bush|flowerbed)/.test(o.k) && Math.abs(o.x - mpx) < 30 && o.y > mpy - 44 && o.y < mpy + 16) map.objs.splice(i, 1); }
        }
        map.areas.push({ k: 'park', name: L.name, x, y, w, h });
      } else if (k === 'green') {
        /* a neighbourhood green: lawn, a cross path, benches, shade trees, and swings where deco lists 'play' */
        fill(x, y, w, h, TT.GRASS);
        const cy = y + (h >> 1), mid = x + (w >> 1);
        for (let i = 0; i < w; i++) set(x + i, cy, TT.PATH);
        for (let j = cy; j <= yb; j++) set(mid, j, TT.PATH);
        if (deco.includes('play')) { prop('playground_swing', tc(x + w - 3), (cy - 2) * T, {}); prop('playground_slide', tc(x + w - 5), (cy + 3) * T, {}); prop('picnic_table', tc(x + 3), (cy + 3) * T, {}); }
        else { prop('picnic_table', tc(x + w - 3), (cy + 3) * T, {}); prop('flowerbed', tc(mid - 2), (cy - 1) * T + 8, { v: 1 }); prop('flowerbed', tc(mid + 2), (cy - 1) * T + 8, { v: 2 }); }
        for (const bx of [x + 2, x + w - 3]) prop('bench', tc(bx), cy * T - 2, { v: 0 }, { act: 'bench' });
        for (let i = 0; i < 9; i++) { const txx = x + 1 + rnd.i(w - 2), tyy = y + rnd.i(h); if (get(txx, tyy) !== TT.GRASS || Math.abs(txx - mid) < 2) continue; prop(i % 3 === 0 ? 'tree_big' : i % 3 === 1 ? 'tree_street' : 'bush', tc(txx), tyy * T + 12, { v: rnd.i(5) }); }
        prop('lamp_street', tc(mid + 1), (cy + 1) * T + 2, { district: dn });
        prop('park_sign', tc(mid) + 20, yb * T + 10, { text: L.sign || 'THE|GREEN' });   /* two lines, eight letters each at most */
        if (deco.includes('metro')) { metro(); const mpx = tc(x + 1) + 8, mpy = yb * T + 10; for (let i = map.objs.length - 1; i >= 0; i--) { const o = map.objs[i]; if (o.src === 'prop' && /^(tree|bush|flowerbed|picnic)/.test(o.k) && Math.abs(o.x - mpx) < 30 && o.y > mpy - 44 && o.y < mpy + 16) map.objs.splice(i, 1); } }
        map.areas.push({ k: 'park', name: L.name, x, y, w, h });
      } else if (k === 'market') {
        fill(x, y, w, h, TT.PLAZA);
        const kinds = [['produce', 'intlgrocery', 'Produce stall'], ['streetfood', 'kebab_cart', 'Street food'], ['spices', 'intlgrocery', 'Spice stall'], ['textiles', 'clothing_import', 'Textile stall'], ['fish', 'intlgrocery', 'Fishmonger'], ['trinkets', 'collectibles', 'Trinket stall'], ['flowers', 'florist', 'Flower stall'], ['electronics', 'electronics_vintage', 'Gadget stall']];
        const cols = ['#d1423f', '#2f9c95', '#e8b830', '#7a4fb8', '#3f74c9', '#e2803a', '#e56aa8', '#4f9a52'];
        let n = 0;
        for (const row of [yb - 6, yb - 2]) for (let i = 0; i + 3 <= w - 1; i += 4) {
          const kd = kinds[n % kinds.length]; furn('market_stall', x + 1 + i, row, { v: kd[0], c: cols[n % cols.length] }, { act: 'stall' });
          const food = kd[0] === 'streetfood';
          spot({ t: food ? 'vendor' : 'stall', shop: food ? null : kd[1], menu: food ? kd[1] : null, key: 'mkt' + n, x: tc(x + 2 + i), y: (row + 2) * T + 8, r: 20, label: kd[2] });
          n++;
        }
        for (let i = 0; i + 1 < w; i += 2) { prop('lantern_string', tc(x + i) + 8, (yb - 3) * T, {}); prop('lantern_string', tc(x + i) + 8, (yb - 7) * T, {}); }
        furn('food_cart', x + w - 3, yb, { v: 'boba' }, { act: 'vendor' }); spot({ t: 'vendor', menu: 'boba_cart', x: tc(x + w - 2), y: (yb + 1) * T + 6, r: 18, label: 'Boba cart' });
        prop('crate_pile', tc(x), (yb - 4) * T, {}); prop('barrel_fire', tc(x + w - 1), (yb - 4) * T, {});
        map.areas.push({ k: 'market', name: L.name, x, y, w, h });
      } else if (k === 'cage') {
        /* a fenced street court: asphalt behind chain link, one hoop, benches along the south line */
        fill(x, y, w, h, TT.ALLEY);
        const qx = x + 1, qy = y + 2, qw = w - 2, qh = h - 4;
        fill(qx, qy, qw, qh, TT.COURT);
        for (let i = 0; i < w; i++) { prop('chainlink_fence', tc(x + i), (y + 1) * T + 2, {}); if (Math.abs(i - (w >> 1)) > 0) prop('chainlink_fence', tc(x + i), yb * T + 14, {}); }
        prop('basketball_hoop', qx * T + (qw * T >> 1), qy * T + 6, {});
        prop('bench', tc(x + 1), (yb - 1) * T + 10, { v: 0 }, { act: 'bench' }); prop('bench', tc(x + w - 2), (yb - 1) * T + 10, { v: 0 }, { act: 'bench' });
        prop('lamp_street', tc(x), (yb - 1) * T, { district: dn }); prop('lamp_street', tc(x + w - 1), (y + 2) * T, { district: dn });
        prop('graffiti', tc(x + 2), (y + 1) * T - 6, { v: 3 }); prop('trash_can', tc(x + w - 1), yb * T + 4, { v: 3 }, { act: 'trash' });
        map.areas.push({ k: 'court', name: L.name, x: qx, y: qy, w: qw, h: qh });
      } else if (k === 'site') {
        fill(x, y, w, h, TT.DIRT);
        for (let i = 0; i < w; i++) prop('site_fence', tc(x + i), yb * T + 14, { text: i % 2 ? 'SPIRE' : 'HAVENROW' });
        prop('steel_frame', tc(x + 1) + 8, (yb - 2) * T, {}); if (w > 3) prop('scaffolding', tc(x + 3), (yb - 2) * T, {});
        prop('crane_base', tc(x + w - 1), (yb - 4) * T, { v: 1 }); prop('cement_mixer', tc(x), (yb - 1) * T + 8, {}); prop('dirt_mound', tc(x + 2), (yb - 5) * T, {}); prop('lumber_stack', tc(x + 1), (yb - 6) * T, {}); prop('portable_toilet', tc(x + w - 1), (yb - 1) * T + 6, {});
        map.areas.push({ k: 'site', x, y, w, h });
      } else if (k === 'yard' || k === 'trucks' || k === 'scrap') {
        fill(x, y, w, h, k === 'scrap' ? TT.DIRT : TT.CONC);
        for (let i = 0; i < w; i++) { if (i === (w >> 1)) continue; prop('chainlink_fence', tc(x + i), yb * T + 14, {}); }
        if (k === 'trucks') { for (let i = 0; i + 1 < w; i += 3) map.vehSpots.push({ k: 'truck', x: tc(x + i) + 8, y: (yb - 3) * T, dir: 0 }); prop('shipping_container', tc(x + 1) + 8, (yb - 5) * T, { c: '#3f74c9', v: 1 }); prop('shipping_container', tc(x + 4) + 8, (yb - 5) * T, { c: '#d1423f' }); if (PD.guard_booth) prop('guard_booth', tc(x + (w >> 1) + 1), yb * T + 4, {}); }
        else if (k === 'scrap') { for (let i = 0; i + 1 < w; i += 2) { map.vehSpots.push({ k: 'wreck', x: tc(x + i) + 8, y: (yb - 2 - (i % 4 ? 3 : 0)) * T, dir: i % 4 ? 2 : 0 }); prop('tire_pile', tc(x + i), (yb - 5) * T + rnd.r(0, 8), {}); } prop('crate_pile', tc(x + w - 1), (yb - 1) * T, {}); prop('barrel_fire', tc(x + 1), (yb - 4) * T, {}); }
        else { prop('pallet_stack', tc(x), (yb - 1) * T, {}); prop('crate_pile', tc(x + w - 1), (yb - 2) * T, {}); prop('shipping_container', tc(x + 1), (yb - 4) * T, { c: '#e2803a' }); }
        if (deco.includes('metro')) metro();
        map.areas.push({ k, x, y, w, h });
      }
    }

    /* ---------- street furniture ---------- */
    const doorCols = new Set(); for (const b of map.buildings) if (!b.back) doorCols.add(b.door.tx + ',' + b.door.ty);
    const frontOf = {}; for (const b of map.buildings) if (!b.back) for (let i = 0; i < b.w; i++) frontOf[(b.tx + i) + ',' + (b.ty + b.d)] = b;
    for (let j = 0; j < NS; j++) {
      const y = HY[j], curb = y + 1;
      let lampN = 0;
      for (let x = X0; x < X1; x++) {
        if (get(x, curb) !== TT.WALK) continue;
        let inAve = false; for (let i = 0; i < NA; i++) if (x >= VX[i] - 1 && x < VX[i] + 5) inAve = true;
        if (inAve) continue;
        const dn = distT(x, curb), fb = frontOf[x + ',' + y], door = fb && fb.door.tx === x;
        const cx = tc(x), cy = curb * T + 12, h7 = (x * 7 + j * 13) % 10;
        if (x % 7 === 2) { prop('lamp_street', cx, cy, { district: dn }); lampN++; if (lampN % 3 === 0) prop('district_banner', cx, cy - 1, { c: D.districts[dn].color }); continue; }
        if (door) continue;
        if (x % 7 === 5 && dn !== 'industrial') { prop(dn === 'waterfront' ? 'tree_palm' : dn === 'hills' ? 'tree_topiary' : 'tree_street', cx, cy, { v: (x + j) % 5 }); continue; }
        if (get(x, y + 2) === TT.PARK && x % 2 === 0 && dn !== 'hills' && dn !== 'industrial' && dn !== 'suburb') { prop('parking_meter', cx + 7, cy + 1, {}); }
        if (fb) {
          const d = fb.def;
          if (d.kind === 'food' && (d.serve === 'table' || d.menu === 'cafe') && h7 < 5 && j > 0) { prop('cafe_table', cx, cy - 2, { v: h7 % 3, c: d.aw || d.c2 }); continue; }
          if (d.kind === 'bank' && x === fb.tx + fb.w - 1) { prop('atm_kiosk', cx, y * T + 6, {}, { act: 'atm' }); spot({ t: 'atm', bank: d.bank, x: cx, y: y * T + 12, r: 14, label: 'ATM' }); continue; }
          if ((d.kind === 'club' || d.kind === 'casino' || d.kind === 'venue') && Math.abs(x - fb.door.tx) === 2) { prop('velvet_stanchion', cx, y * T + 12, {}); continue; }
          if (d.shop === 'grocery' && h7 < 3) { prop('crate_pile', cx, y * T + 5, {}); continue; }
          if (d.shop === 'florist') { prop('flowerbed', cx, y * T + 6, { v: h7 % 3 }); continue; }
          if (d.shop === 'bookstore' && h7 < 4) { prop('sandwich_board', cx, cy - 4, { text: 'BOOKS' }); continue; }
        }
        if (h7 === 0) prop('trash_can', cx, cy, { v: dn === 'hills' || dn === 'downtown' ? 2 : dn === 'industrial' ? 3 : 0 }, { act: 'trash' });
        else if (h7 === 1 && dn !== 'hills') prop('hydrant', cx + 4, cy + 1, { v: (x >> 3) % 4 });
        else if (h7 === 2 && (dn === 'downtown' || dn === 'oldtown' || dn === 'intl')) { prop('newspaper_box', cx, cy, {}, { act: 'news' }); spot({ t: 'news', x: cx, y: cy, r: 12, label: 'The Verity Ledger' }); }
        else if (h7 === 3 && dn !== 'industrial') { prop('bench', cx, cy - 1, { v: dn === 'downtown' ? 1 : 0 }, { act: 'bench' }); spot({ t: 'bench', x: cx, y: cy + 2, r: 10, label: 'Bench' }); }
        else if (h7 === 4 && (dn === 'downtown' || dn === 'ent' || dn === 'waterfront')) prop('bike_rack', cx, cy, { v: (x >> 2) % 2 });
        else if (h7 === 6 && (dn === 'ent' || dn === 'oldtown') && !fb) prop('poster_wall', cx, y * T + 2, {});
        else if (h7 === 7 && dn === 'oldtown' && x % 3 === 0) { prop('phone_booth', cx, cy, {}); }
        else if (h7 === 8 && (dn === 'ent' || dn === 'intl')) { prop('vending_street', cx, y * T + 8, {}, { act: 'vend' }); spot({ t: 'vend', x: cx, y: y * T + 14, r: 12, label: 'Vending machine' }); }
        else if (h7 === 9 && (dn === 'industrial' || dn === 'oldtown')) prop('utility_box', cx, cy, { v: x % 3 });
        else if (h7 === 5 && dn === 'ent') prop('manhole_steam', cx, (y + 3) * T + 8, {}, { flat: false });
      }
      /* bus shelters: one per street in the middle of selected blocks */
      for (const c of [1, 3, 5, 8, 9]) { if (c >= NA - 1) continue; const sx = VX[c] + 4 + 12 + (j % 2) * 3; if (get(sx, curb) === TT.WALK && !frontOf[sx + ',' + y]?.door?.tx !== sx) { prop('bus_shelter', tc(sx) + 8, curb * T + 13, {}, { act: 'bus' }); spot({ t: 'bus', x: tc(sx) + 8, y: curb * T + 14, r: 16, label: 'Bus stop — ' + G.streets[j] }); } }
      /* south sidewalk: sparse lamps */
      for (let x = X0 + 4; x < X1; x += 9) if (get(x, y + 5) === TT.WALK) prop('lamp_street', tc(x), (y + 5) * T + 14, { district: distT(x, y + 6) });
      /* parking spots in the parking lane */
      for (let x = X0; x < X1 - 1; x++) if (get(x, y + 2) === TT.PARK && get(x + 1, y + 2) === TT.PARK && (x - X0) % 2 === 0) map.parkSpots.push({ x: (x + 1) * T, y: (y + 2) * T + 9, dir: 1, tx: x, ty: y + 2 });
    }
    /* avenue sidewalks: lamps, trees; corners: traffic lights + street signs */
    for (let i = 0; i < NA; i++) for (let r = 0; r < NS - 1; r++) {
      if (cutV(i, r)) continue;
      for (let y = HY[r] + 7; y < HY[r + 1] - 1; y += 4) {
        const dn = distT(VX[i] + 4, y);
        if (((y + i) & 7) < 4) prop('lamp_street', tc(VX[i] + 3) + 5, y * T + 12, { district: dn });
        else if (dn !== 'industrial') prop(dn === 'hills' ? 'tree_pine' : 'tree_street', tc(VX[i]) - 4, y * T + 12, { v: (y + i) % 5 });
      }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NS; j++) {
      const x = VX[i], y = HY[j];
      const node = { i, j, x: (x + 2) * T, y: (y + 3) * T + 8, n: armN(i, j), s: armS(i, j), w: i > 0, e: i < NA - 1, tl: [] };
      const signal = (node.n || node.s) && ((i + j) % 2 === 0 || distT(x + 4, y) === 'downtown' || distT(x + 4, y) === 'ent');
      node.signal = signal;
      if (signal) {
        /* one head per approach, on the far-right corner */
        node.tl.push(prop('traffic_light', tc(x + 3) + 4, (y + 1) * T + 12, { v: 'south' }, { tl: 'ns', dyn: true }));
        node.tl.push(prop('traffic_light', tc(x) - 4, (y + 5) * T + 12, { v: 'south' }, { tl: 'ns', dyn: true }));
        node.tl.push(prop('traffic_light', tc(x) - 4, (y + 1) * T + 6, { v: 'side' }, { tl: 'ew', dyn: true }));
        node.tl.push(prop('traffic_light', tc(x + 3) + 4, (y + 5) * T + 6, { v: 'side' }, { tl: 'ew', dyn: true }));
      } else if (node.n || node.s) prop('stop_sign', tc(x + 3) + 4, (y + 5) * T + 10, {});
      prop('street_sign', tc(x + 3) + 5, (y + 1) * T + 2, { text: G.streets[j].split(' ')[0].toUpperCase().slice(0, 9) + '|' + G.avenues[i].split(' ')[0].toUpperCase().slice(0, 9) });
      map.lightsTL.push(node);
    }

    /* ---------- waterfront + docks dressing ---------- */
    for (let x = dockX1 + 1; x < X1; x++) {
      const by = YS * T;
      if (x % 6 === 0) prop('lamp_street', tc(x), by + 3 * T + 8, { district: 'waterfront' });
      if (x % 6 === 3) prop('tree_palm', tc(x), by + 10, {});
      if (x % 9 === 4) { prop('bench', tc(x), by + 2 * T + 6, { v: 0 }, { act: 'bench' }); spot({ t: 'bench', x: tc(x), y: by + 2 * T + 10, r: 10, label: 'Bench' }); }
      if (x % 14 === 7) prop('telescope_viewer', tc(x), by + 3 * T + 12, {});
      if (x % 11 === 2) prop('life_ring_post', tc(x), by + 3 * T + 12, {});
      if (x % 5 === 1 && get(x, YS + 5) === TT.SAND) { prop('beach_umbrella', tc(x), by + 5 * T + 8 + (x % 3) * 6, { c: ['#d1423f', '#3f74c9', '#f6d960', '#2f9c95', '#e56aa8'][x % 5] }); prop('beach_chair', tc(x) + 10, by + 5 * T + 12 + (x % 3) * 6, {}); }
      if (x % 37 === 20) prop('lifeguard_tower', tc(x), by + 7 * T, {});
    }
    const carts = [['hotdog', 'hotdog_cart', 'Hot dog cart'], ['icecream', 'icecream', 'Ice cream cart'], ['taco', 'taqueria', 'Taco cart'], ['pretzel', 'pretzel_cart', 'Pretzel cart']];
    carts.forEach((c, n) => { const cx = dockX1 + 12 + n * 26; furn('food_cart', cx, YS + 1, { v: c[0] }, { act: 'vendor' }); spot({ t: 'vendor', menu: c[1], x: tc(cx + 1), y: (YS + 2) * T + 8, r: 18, label: c[2] }); });
    for (const pxm of piers) { for (let k = 0; k < 12; k += 3) { prop('pier_post', pxm * T - 2, (YS + 5 + k) * T, {}); prop('pier_post', (pxm + 2) * T + 2, (YS + 5 + k) * T, {}); } prop('lamp_street', tc(pxm) + 8, (YS + 15) * T, { district: 'waterfront' }); prop('boat_small', (pxm + 4) * T, (YS + 12) * T, {}); prop('boat_sail', (pxm - 4) * T, (YS + 13) * T, {}); }
    prop('yacht', (VX[5] + 20) * T, (YS + 14) * T, {}); prop('yacht', (VX[4] + 4) * T, (YS + 15) * T, {});
    for (const bx of [dockX1 + 20, dockX1 + 60, dockX1 + 100]) prop('buoy', bx * T, (YS + 16) * T, {});
    prop('monument_anchor', tc(VX[5] - 2), (YS + 2) * T, {});
    /* docks */
    const ccols = ['#d1423f', '#3f74c9', '#e2803a', '#2f9c95', '#f6d960', '#8a8478', '#4f9a52'];
    for (let x = X0 + 2; x < dockX1 - 4; x += 3) { if ((x % 12) < 2) continue; const n = 1 + ((x * 5) % 3); for (let k = 0; k < n; k++) prop('shipping_container', tc(x), (YS + 2 + k) * T + 8, { c: ccols[(x + k) % ccols.length], v: (x + k) % 3 }); }
    for (const dx of [VX[0] + 9, VX[1] + 7, VX[2] + 5]) prop('dock_crane', tc(dx), (YS + 6) * T + 4, {});
    for (let x = X0 + 1; x < dockX1; x += 5) prop('mooring_bollard', tc(x), (YS + 5) * T + 12, {});
    spot({ t: 'dock', x: tc(VX[1] + 12), y: (YS + 3) * T, r: 22, label: 'Green-door container' });
    /* forest fringe */
    for (let x = 1; x < W - 1; x += 2) { if (HY[0] > 1) prop('tree_pine', tc(x) + ((x * 7) % 5) - 2, (HY[0] - 1) * T + 14 - ((x * 3) % 12), {}); if (x % 3 === 0) prop('tree_big', tc(x), 10 + ((x * 5) % 8), {}); }
    for (let y = HY[0]; y < YS; y += 2) { prop('tree_pine', tc(1), y * T + 12, {}); prop('tree_pine', tc(X1 + 1), y * T + 12, {}); }

    /* ---------- finalize: solids + nav cost ---------- */
    for (let i = 0; i < W * H; i++) {
      const t = map.tile[i]; let c = COST[t] || 0;
      if (map.solid[i] || t === TT.WATER || t === TT.FOREST || t === TT.POOL || t === TT.VOID) { map.solid[i] = 1; c = 0; }
      map.cost[i] = c;
    }
    /* obstacle rectangles from props/furniture, bucketed on a 64px grid */
    map.BK = 64; map.bw = Math.ceil(map.pw / 64); map.bh = Math.ceil(map.ph / 64); map.rects = []; map.rb = Array.from({ length: map.bw * map.bh }, () => []); map.ob = Array.from({ length: map.bw * map.bh }, () => []);
    world.indexObjs(map);
    map.get = get; map.idx = idx; map.paint = world.paintCityTile;
    world.maps.city = map;
    return map;
  };

  /* resolve sprites lazily and index objects + their solid boxes into spatial buckets */
  world.resolve = function (ob, season) {
    if (ob.s && ob.season === season) return ob.s;
    if (ob.src === 'prop') {
      const o = Object.assign({}, ob.o, { season }); ob.s = HC.art.prop(ob.k, o); const d = ob.s.def;
      ob.dx = -d.ax; ob.dy = -d.ay; ob.sy = ob.y; ob.flat = ob.flat != null ? ob.flat : !!d.flat;
    } else {
      ob.s = HC.art.furn(ob.k, ob.o); const d = ob.s.def;
      if (d.wall) { ob.dx = 0; ob.dy = -ob.s.img.height - 3; ob.sy = ob.y - 0.5; ob.flat = false; }
      else { ob.dx = 0; ob.dy = ob.s.d * 16 - ob.s.img.height; ob.sy = ob.y + ob.s.d * 16 - 2; ob.flat = !!d.flat; }
    }
    ob.season = season; return ob.s;
  };
  world.indexObjs = function (map) {
    const BK = map.BK;
    const addRect = (x, y, w, h, ob) => {
      const r = { x, y, w, h, ob }; map.rects.push(r);
      for (let by = Math.max(0, y >> 6); by <= Math.min(map.bh - 1, (y + h) >> 6); by++) for (let bx = Math.max(0, x >> 6); bx <= Math.min(map.bw - 1, (x + w) >> 6); bx++) map.rb[by * map.bw + bx].push(r);
      /* nav penalty so walkers route around */
      const tx = (x + w / 2) >> 4, ty = (y + h / 2) >> 4; if (tx >= 0 && ty >= 0 && tx < map.W && ty < map.H && map.cost[ty * map.W + tx] > 0 && w * h > 20) map.cost[ty * map.W + tx] += 2.5;
    };
    for (const ob of map.objs) {
      if (ob.src === 'prop') {
        const d = HC.art.propDefs[ob.k]; if (!d) continue;
        if (d.solid) addRect(ob.x + d.solid.x, ob.y + d.solid.y, d.solid.w, d.solid.h, ob);
        if (d.solids) for (const s of d.solids) addRect(ob.x + s.x, ob.y + s.y, s.w, s.h, ob);
      } else {
        const d = HC.art.furnDefs[ob.k]; if (!d) continue;
        if (d.solid !== false && !d.flat && !d.wall) { const w = (d.scalable && ob.o.w) || d.w || 1, dd = (d.scalable && ob.o.d) || d.d || 1; addRect(ob.x + 1, ob.y + 2, w * 16 - 2, dd * 16 - 3, ob); }
      }
      const bx = HC.clamp(ob.x >> 6, 0, map.bw - 1), by = HC.clamp(ob.y >> 6, 0, map.bh - 1);
      map.ob[by * map.bw + bx].push(ob);
    }
  };

  /* dynamic obstacles (vehicles, NPCs that block...) register a test here: fn(map, x, y, w, h, ignore) -> bool */
  world.blockers = [];
  /* ---------- collision queries ---------- */
  /* is the axis-aligned box (x,y,w,h in px) blocked on this map? */
  world.blocked = function (map, x, y, w, h, ignore) {
    if (x < 0 || y < 0 || x + w > map.pw || y + h > map.ph) return true;
    const x0 = x >> 4, y0 = y >> 4, x1 = (x + w - 1) >> 4, y1 = (y + h - 1) >> 4;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (map.solid[ty * map.W + tx]) return true;
    for (let i = 0; i < world.blockers.length; i++) if (world.blockers[i](map, x, y, w, h, ignore)) return true;
    if (map.rb) {
      const bx0 = Math.max(0, x >> 6), by0 = Math.max(0, y >> 6), bx1 = Math.min(map.bw - 1, (x + w) >> 6), by1 = Math.min(map.bh - 1, (y + h) >> 6);
      for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
        const l = map.rb[by * map.bw + bx];
        for (let i = 0; i < l.length; i++) { const r = l[i]; if (r.ob === ignore || r.off) continue; if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) return true; }
      }
    }
    return false;
  };
})();
