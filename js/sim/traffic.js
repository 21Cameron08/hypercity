/* HYPERCITY — traffic + vehicles.
   Road graph from the street grid, signal phases, pooled ambient traffic, parked cars, and the player's own vehicles
   (driving physics, fuel, damage). Services and UI live in js/ui/vehicles_ui.js.

   state.vehicles = [{uid, model, color, cond, fuel, x, y, dir, map:'city', mods:{}, insured, stolen, plate, bought, paid}]

   HC.traffic
     signal(i, j) -> {ns, ew}  (0 red, 1 yellow, 2 green)       canCross(x, y, axis) -> bool   (axis = the walker's axis)
     vehicles() -> every vehicle in the world                    nearest(x, y, r, filter) -> vehicle | null
     take(veh) -> owned (stolen) vehicle                         enter(veh) / exit()            playerVeh() -> vehicle | null
     spawn(model, x, y, {color, dir, job}) -> veh                remove(veh)
     addOwned(model, color, x, y, dir, extra) -> veh             owned() -> runtime vehicles     byUid(uid)
     police(x, y, targetFn) -> pursuing cruiser (set veh.done = true to call it off)
     nearestRoadPoint(x, y) -> {x, y, dir}                       freeSpotNear(x, y) -> {x, y, dir}
     value(veh|entry) -> resale $                                sell(uid, o) -> net $          lose(uid, reason)
     hud() -> {speed, fuel, cond, name, radio, electric} | null
   Bus: 'vehEnter'(veh) 'vehExit'(veh) 'crash'(speed, veh) 'hitPed'(npc, speed) 'horn'(x, y) 'policeArrive'(veh)         */
(function () {
  'use strict';
  const HC = window.HC, world = HC.world, D = HC.data, T = 16;
  const TR = (HC.traffic = { cap: 36 });
  const V = D.vehicles, TT = HC.TT;
  const DX = [0, -1, 1, 0], DY = [1, 0, 0, -1], OPP = [3, 2, 1, 0], LEFT = [2, 0, 3, 1];
  const DIRKEY = { down: 0, left: 1, right: 2, up: 3 };
  TR.DX = DX; TR.DY = DY;

  let city = null, G, VX, HY, NA, NS, nodes = null, busStops = [];
  const dyn = [];            // moving things: ambient AI, job vehicles, pursuit cruisers
  const statics = [];        // parked, for-sale, wrecks, fleet trucks, estate cars
  const owned = [];          // runtime wrappers around state.vehicles
  let sb = null, sbW = 0, sbH = 0;      // spatial buckets (64px) for statics
  let nextId = 1, lastHit = null, spawnT = 0, lastCam = null, phase = -1, clock = 0, sirenNear = 0;
  const stamp = { down: 0, left: 0, right: 0, up: 0 }; let seq = 0;
  const two = (v) => v.m.cls === 'bicycle' || v.m.cls === 'scooter' || v.m.cls === 'motorcycle';

  /* ---------- vehicle objects ---------- */
  function mk(model, color, x, y, dir, kind) {
    const m = V[model] || V.k_merlin;
    const v = { id: nextId++, model: m.id, m, color: color || m.colors[0], x, y, dir: dir & 3, vx: 0, vy: 0, sp: 0, cond: 100, fuel: m.fuelCap, mods: null, art: null,
      kind, locked: true, owner: 'npc', stolen: false, fw: 0, fh: 0, frame: 0, _spr: null, _sk: -1, siren: false, livery: 0, lit: false };
    size(v); return v;
  }
  function size(v) { const s = HC.art.vehicleSize(v.model, v.dir); v.fw = s.fw; v.fh = s.fh; }
  function sprite(v) {
    const cb = v.cond >= 70 ? 3 : v.cond >= 45 ? 2 : v.cond >= 20 ? 1 : 0, k = v.dir * 16 + cb * 2 + (v.frame & 1);
    if (v._sk !== k || !v._spr) { v._spr = HC.art.vehicle(v.model, v.color, v.dir, { cond: [10, 30, 55, 100][cb], mods: v.art, frame: v.frame & 1, livery: v.livery }); v._sk = k; }
    return v._spr;
  }
  function setMods(v, mods) {
    v.mods = mods || {}; const m = v.mods;
    v.art = m.tint || m.spoiler || m.rims || m.stripe || m.underglow ? { tint: !!m.tint, spoiler: !!m.spoiler, rims: typeof m.rims === 'string' ? m.rims : m.rims ? '#d8dee6' : null, stripe: typeof m.stripe === 'string' ? m.stripe : m.stripe ? '#e9e6dc' : null, underglow: typeof m.underglow === 'string' ? m.underglow : m.underglow ? '#3ff0ff' : null } : null;
    v._sk = -1; v._st = null;
  }
  TR.refresh = function (v) { setMods(v, v.e ? v.e.mods : v.mods); if (v.e) { v.color = v.e.color; v.cond = v.e.cond; v.fuel = v.e.fuel; } size(v); };
  function stats(v) {
    const cb = Math.round(v.cond / 10);
    if (!v._st || v._stc !== cb) { v._st = D.vehicleStats(v.model, { mods: v.mods || {}, cond: v.cond }); v._stc = cb; }
    return v._st;
  }
  const overlap = (v, x, y, w, h) => x < v.x + v.fw / 2 && x + w > v.x - v.fw / 2 && y < v.y + v.fh / 2 && y + h > v.y - v.fh / 2;

  /* ---------- road graph ---------- */
  function ensure() {
    if (city) return true;
    city = world.city || (world.maps && world.maps.city); if (!city) return false;
    G = D.grid; VX = G.VX; HY = G.HY; NA = VX.length; NS = HY.length;
    nodes = []; for (let i = 0; i < NA; i++) nodes.push([]);
    for (const n of city.lightsTL) { n.off = (HC.hash(n.i, n.j, 91) % 2400) / 100; n.cross = n.n || n.s; nodes[n.i][n.j] = n; }
    busStops = city.spots.filter((s) => s.t === 'bus');
    sbW = Math.ceil(city.pw / 64); sbH = Math.ceil(city.ph / 64);
    world.blockers.push(blocker);
    buildStatics();
    return true;
  }
  const CYCLE = 24, GREEN = 8.5, YEL = 2.5;       // per axis: green, yellow, 1s all-red
  function sigOf(n) {
    if (!n.signal) return SIG_FREE;
    const t = (clock + n.off) % CYCLE; let ns = 0, ew = 0;
    if (t < GREEN) ns = 2; else if (t < GREEN + YEL) ns = 1;
    else if (t >= 12 && t < 12 + GREEN) ew = 2; else if (t >= 12 + GREEN && t < 12 + GREEN + YEL) ew = 1;
    n._s.ns = ns; n._s.ew = ew; return n._s;
  }
  const SIG_FREE = { ns: 2, ew: 2 };
  TR.signal = function (i, j) { if (!ensure()) return SIG_FREE; const n = nodes[i] && nodes[i][j]; if (!n) return SIG_FREE; if (!n._s) n._s = { ns: 0, ew: 0 }; const s = sigOf(n); return { ns: s.ns, ew: s.ew }; };
  function nodeNear(x, y, r) {
    let best = null, bd = r * r;
    for (let i = 0; i < NA; i++) { const nx = VX[i] * T + 32; if (Math.abs(nx - x) > r) continue; for (let j = 0; j < NS; j++) { const ny = HY[j] * T + 56, d = (nx - x) * (nx - x) + (ny - y) * (ny - y); if (d < bd) { bd = d; best = nodes[i][j]; } } }
    return best;
  }
  /* may a pedestrian walking along `axis` ('ns' = crossing a street, 'ew' = crossing an avenue) step off the kerb here? */
  TR.canCross = function (x, y, axis) {
    if (!ensure()) return true; const n = nodeNear(x, y, 80); if (!n || !n.signal) return true;
    if (!n._s) n._s = { ns: 0, ew: 0 }; const s = sigOf(n); return axis === 'ns' ? s.ns === 2 : s.ew === 2;
  };
  const cutV = (i, r) => G.cutV.some((c) => c[0] === i && c[1] === r);
  TR.nearestRoadPoint = function (x, y) {
    if (!ensure()) return { x, y, dir: 2 };
    let best = null, bd = 1e12;
    const cx0 = VX[0] * T + 70, cx1 = VX[NA - 1] * T - 8;
    for (let j = 0; j < NS; j++) for (const d of [1, 2]) { const ly = HY[j] * T + (d === 1 ? 56 : 72), px_ = HC.clamp(x, cx0, cx1), dd = (px_ - x) * (px_ - x) + (ly - y) * (ly - y); if (dd < bd) { bd = dd; best = { x: px_, y: ly, dir: d }; } }
    for (let i = 0; i < NA; i++) for (let r = 0; r < NS - 1; r++) { if (cutV(i, r)) continue; for (const d of [0, 3]) { const lx = VX[i] * T + (d === 0 ? 24 : 40), py_ = HC.clamp(y, HY[r] * T + 100, HY[r + 1] * T - 4), dd = (lx - x) * (lx - x) + (py_ - y) * (py_ - y); if (dd < bd) { bd = dd; best = { x: lx, y: py_, dir: d }; } } }
    return best;
  };

  /* ---------- parked + static cars ---------- */
  const PARK_P = { day: { downtown: 0.72, ent: 0.5, intl: 0.66, oldtown: 0.5, industrial: 0.45, waterfront: 0.5, hills: 0.22, suburb: 0.3, yards: 0.3 }, night: { downtown: 0.28, ent: 0.76, intl: 0.6, oldtown: 0.7, industrial: 0.22, waterfront: 0.55, hills: 0.3, suburb: 0.62, yards: 0.35 } };
  const FIT = [[30000, [1.5, 1.5, 1.5, 1.2, 0.8]], [70000, [0.4, 0.8, 1.2, 1.6, 1.8]], [200000, [0.05, 0.15, 0.5, 1.5, 3]], [1e12, [0, 0.02, 0.1, 0.6, 2.5]]];
  const civ = []; let civTab = null;
  function civTable() {
    if (civTab) return civTab; civTab = [];
    for (const id in V) { const m = V[id]; if (!m.service && m.traffic > 0) civ.push(m); }
    for (let w = 1; w <= 5; w++) {
      const ws = civ.map((m) => { let f; if (m.price < 8000) f = [3, 2, 1, 0.5, 0.15][w - 1]; else { f = 1; for (const t of FIT) if (m.price < t[0]) { f = t[1][w - 1]; break; } } const tw = m.cls === 'bicycle' ? 0.25 : m.cls === 'scooter' || m.cls === 'motorcycle' ? 0.4 : 1; return m.traffic * f * tw; });
      let tot = 0; for (const x of ws) tot += x; civTab.push({ ws, tot });
    }
    return civTab;
  }
  function pickCiv(r01, wealth, maxLen) {
    const tab = civTable()[HC.clamp(wealth, 1, 5) - 1]; let r = r01 * tab.tot;
    for (let i = 0; i < civ.length; i++) { r -= tab.ws[i]; if (r <= 0) { const m = civ[i]; if (maxLen && m.body.L > maxLen) return V.k_finch; return m; } }
    return V.k_merlin;
  }
  function plate(seed) { const L = 'ABCDEFGHJKLMNPRSTUVWXYZ'; return L[seed % 23] + L[(seed >> 5) % 23] + L[(seed >> 10) % 23] + '-' + (100 + ((seed >> 15) % 900)); }
  function buildStatics() {
    statics.length = 0; const seed = 7711;
    const dayNow = HC.time.between(7, 19); phase = dayNow ? 1 : 0;
    const tab = dayNow ? PARK_P.day : PARK_P.night;
    city.parkSpots.forEach((s, k) => {
      const dn = city.districtAt(s.x, s.y), r = HC.rand01(k, 77, seed);
      let p = tab[dn] == null ? 0.5 : tab[dn]; if (s.lot) p = Math.min(0.92, p + 0.12);
      if (r >= p) return;
      const wealth = D.districts[dn].wealth, h = HC.hash(k, 5, seed);
      const m = pickCiv(HC.rand01(k, 9, seed), wealth, s.lot ? 0 : 32);
      if (m.cls === 'bicycle') return;
      const v = mk(m.id, m.colors[h % m.colors.length], s.x, s.y, s.dir, 'parked');
      if (two(v) && !s.lot) { v.y -= 3; }
      v.cond = wealth <= 2 ? 38 + (h >> 4) % 62 : 70 + (h >> 4) % 31; v.spot = s; v.plate = plate(h); v.fuel = m.fuelCap * (0.2 + ((h >> 9) % 70) / 100);
      v.alarm = wealth >= 4 || (h >> 12) % 4 === 0;
      statics.push(v);
    });
    const week = HC.time.week;
    city.vehSpots.forEach((s, k) => {
      let v;
      if (s.k === 'sale') {
        const pool = D.vehiclesFor('used'), h = HC.hash(k, week, 313), m = pool[h % pool.length];
        v = mk(m.id, m.colors[(h >> 6) % m.colors.length], s.x, s.y, s.dir, 'sale'); v.cond = 34 + (h >> 9) % 48;
        v.sale = { price: Math.round(m.price * (0.55 + v.cond / 130) / 50) * 50, key: k + ':' + week }; v.plate = plate(h); v.fuel = m.fuelCap * 0.3;
      } else if (s.k === 'wreck') {
        const pool = D.vehiclesFor('used'), h = HC.hash(k, 3, 99), m = pool[h % pool.length];
        v = mk(m.id, m.colors[(h >> 6) % m.colors.length], s.x, s.y, s.dir, 'wreck'); v.cond = 6 + (h >> 9) % 8; v.fuel = 0;
      } else if (s.k === 'truck') {
        const h = HC.hash(k, 3, 41); v = mk(h % 3 ? 's_truck' : 's_van', null, s.x, s.y, s.dir, 'parked'); v.owner = 'lhal'; v.fleet = true;
      } else if (s.k === 'estate') {
        const pool = D.vehiclesFor('exotic'), h = HC.strHash(s.b || 'x'), m = pool[h % pool.length];
        v = mk(m.id, m.colors[(h >> 6) % m.colors.length], s.x, s.y, s.dir, 'parked'); v.owner = s.b; v.alarm = true; v.plate = plate(h);
      }
      if (v) { v.spot = s; statics.push(v); }
    });
    const st = HC.state; if (st && st.vehSold) for (let i = statics.length - 1; i >= 0; i--) if (statics[i].sale && st.vehSold[statics[i].sale.key]) statics.splice(i, 1);
    rebucket();
  }
  function rebucket() {
    sb = new Array(sbW * sbH);
    for (const v of statics) bucketAdd(v);
  }
  function bucketAdd(v) {
    const x0 = Math.max(0, (v.x - v.fw / 2) >> 6), x1 = Math.min(sbW - 1, (v.x + v.fw / 2) >> 6), y0 = Math.max(0, (v.y - v.fh / 2) >> 6), y1 = Math.min(sbH - 1, (v.y + v.fh / 2) >> 6);
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) { const k = by * sbW + bx; (sb[k] || (sb[k] = [])).push(v); }
  }
  function staticRemove(v) { const i = statics.indexOf(v); if (i >= 0) { statics.splice(i, 1); rebucket(); } }
  /* refresh which kerb spots are occupied when day turns to night (only out of sight) */
  function rephase() {
    const dayNow = HC.time.between(7, 19) ? 1 : 0; if (dayNow === phase || !city) return;
    const keepAll = statics.filter((v) => HC.render.visible(v.x, v.y, 80) || v.kind !== 'parked' || v.fleet || typeof v.owner === 'string' && v.owner !== 'npc');
    const keepSpots = new Set(keepAll.map((v) => v.spot));
    buildStatics();
    for (let i = statics.length - 1; i >= 0; i--) { const v = statics[i]; if (v.kind === 'parked' && !v.fleet && v.owner === 'npc' && HC.render.visible(v.x, v.y, 80)) statics.splice(i, 1); else if (keepSpots.has(v.spot)) statics.splice(i, 1); }
    for (const v of keepAll) statics.push(v);
    rebucket();
  }

  /* dynamic obstacle test for world.blocked: parked cars always, moving traffic only when slow (or when a vehicle asks) */
  function blocker(map, x, y, w, h, ignore) {
    if (map !== city) return false;
    const isVeh = ignore && ignore.m;
    const x0 = Math.max(0, x >> 6), x1 = Math.min(sbW - 1, (x + w) >> 6), y0 = Math.max(0, y >> 6), y1 = Math.min(sbH - 1, (y + h) >> 6);
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) { const l = sb[by * sbW + bx]; if (!l) continue; for (let i = 0; i < l.length; i++) { const v = l[i]; if (v !== ignore && overlap(v, x, y, w, h)) { lastHit = v; return true; } } }
    for (let i = 0; i < owned.length; i++) { const v = owned[i]; if (v !== ignore && overlap(v, x, y, w, h)) { lastHit = v; return true; } }
    for (let i = 0; i < dyn.length; i++) { const v = dyn[i]; if (v === ignore) continue; if (!isVeh && v.sp > 14) continue; if (overlap(v, x, y, w, h)) { lastHit = v; return true; } }
    return false;
  }
  const blockedAt = (v, x, y) => { lastHit = null; return world.blocked(city, Math.floor(x - v.fw / 2), Math.floor(y - v.fh / 2), v.fw, v.fh, v); };

  TR.vehicles = function () { return statics.concat(owned, dyn); };
  TR.owned = () => owned;
  TR.byUid = (uid) => owned.find((v) => v.uid === uid) || null;
  TR.nearest = function (x, y, r, filter) {
    if (!ensure()) return null; let best = null, bd = r == null ? 40 : r;
    const test = (v) => { if (filter && !filter(v)) return; const dx = Math.max(0, Math.abs(x - v.x) - v.fw / 2), dy = Math.max(0, Math.abs(y - v.y) - v.fh / 2), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = v; } };
    const x0 = Math.max(0, (x - bd - 24) >> 6), x1 = Math.min(sbW - 1, (x + bd + 24) >> 6), y0 = Math.max(0, (y - bd - 24) >> 6), y1 = Math.min(sbH - 1, (y + bd + 24) >> 6);
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) { const l = sb[by * sbW + bx]; if (l) for (let i = 0; i < l.length; i++) test(l[i]); }
    for (let i = 0; i < owned.length; i++) test(owned[i]);
    for (let i = 0; i < dyn.length; i++) test(dyn[i]);
    return best;
  };
  TR.freeSpotNear = function (x, y) {
    if (!ensure()) return { x, y, dir: 1 };
    let best = null, bd = 1e12;
    for (const s of city.parkSpots) {
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y); if (d >= bd) continue;
      const w = s.lot ? 15 : 34, h = s.lot ? 30 : 14;
      lastHit = null; if (blocker(city, s.x - w / 2, s.y - h / 2, w, h, null)) continue;
      bd = d; best = s;
    }
    if (best) return { x: best.x, y: best.y, dir: best.dir };
    const p = TR.nearestRoadPoint(x, y); return p;
  };

  /* ---------- owned vehicles ---------- */
  function wrap(e) {
    const v = mk(e.model, e.color, e.x, e.y, e.dir, 'own'); v.e = e; v.uid = e.uid; v.cond = e.cond; v.fuel = e.fuel; v.locked = false; v.owner = 'player'; v.stolen = !!e.stolen; v.plate = e.plate; v.job = false;
    setMods(v, e.mods); return v;
  }
  function sync(v) { const e = v.e; if (!e) return; e.x = Math.round(v.x * 10) / 10; e.y = Math.round(v.y * 10) / 10; e.dir = v.dir; e.cond = Math.round(v.cond * 10) / 10; e.fuel = Math.round(v.fuel * 100) / 100; e.color = v.color; }
  TR.addOwned = function (model, color, x, y, dir, extra) {
    ensure(); const m = V[model]; if (!m) return null;
    const e = Object.assign({ uid: HC.uid('v'), model, color: color || m.colors[0], cond: 100, fuel: m.fuelCap, x, y, dir: dir == null ? 1 : dir, map: 'city', mods: {}, insured: false, stolen: false, plate: plate((Math.random() * 1e9) | 0), bought: HC.time.day, paid: m.price }, extra || {});
    HC.state.vehicles.push(e); const v = wrap(e); owned.push(v); HC.bus.emit('vehicles'); return v;
  };
  function dropOwned(v) {
    if (HC.state.player.veh === v.uid) TR.exit(true);
    const i = owned.indexOf(v); if (i >= 0) owned.splice(i, 1);
    const st = HC.state.vehicles, k = st.indexOf(v.e); if (k >= 0) st.splice(k, 1);
    HC.bus.emit('vehicles');
  }
  /* turn any world car into a player-drivable (stolen) one */
  TR.take = function (v) {
    if (!v || v.kind === 'own') return v;
    let i = dyn.indexOf(v); if (i >= 0) dyn.splice(i, 1); else staticRemove(v);
    const o = TR.addOwned(v.model, v.color, v.x, v.y, v.dir, { cond: v.cond, fuel: Math.max(v.fuel, v.m.fuelCap * 0.25), stolen: true, plate: v.plate || plate(v.id * 7919), paid: 0 });
    o.livery = v.livery; return o;
  };
  TR.spawn = function (model, x, y, o) {
    ensure(); o = o || {}; const v = mk(model, o.color, x, y, o.dir == null ? 1 : o.dir, 'job'); v.locked = false; v.owner = 'job'; v.job = o.job !== false; v.livery = o.livery | 0; v.fuel = v.m.fuelCap; v.label = o.label || null;
    dyn.push(v); return v;
  };
  TR.remove = function (v) {
    if (!v) return; if (drv === v) TR.exit(true);
    let i = dyn.indexOf(v); if (i >= 0) { dyn.splice(i, 1); return; }
    if (v.kind === 'own') { dropOwned(v); return; }
    staticRemove(v);
  };
  /* ---------- value / sale / loss ---------- */
  TR.value = function (x) {
    const e = x.e || x, m = V[e.model]; if (!m) return 0;
    const cpi = HC.econ && HC.econ.cpi ? HC.econ.cpi : 1, weeks = Math.max(0, (HC.time.day - (e.bought == null ? HC.time.day : e.bought)) / 7);
    const dep = m.cls === 'classic' ? 0.96 : Math.max(0.45, 0.84 - weeks * 0.004), cond = e.cond == null ? 100 : e.cond;
    let val = m.price * cpi * dep * (0.3 + 0.7 * Math.pow(cond / 100, 1.2));
    if (e.mods) for (const id in e.mods) { const md = D.vehicleMods.find((q) => q.id === id); if (md && id !== 'respray') val += D.vehicleModPrice(md, m) * 0.35; }
    return Math.round(val);
  };
  TR.sell = function (uid, o) {
    const v = TR.byUid(uid); if (!v) return 0; o = o || {};
    if (v.e.stolen) { HC.ui.toast('No dealer will touch a car without papers.', 'bad'); return 0; }
    const gross = Math.round(TR.value(v) * (o.rate || 0.92));
    const net = HC.bank.settleSale ? HC.bank.settleSale('vehicle', uid, gross, { desc: 'Sold ' + v.m.name, cat: 'sale' }) : (HC.bank.earn(gross, { desc: 'Sold ' + v.m.name, cat: 'sale', to: 'bank' }), gross);
    dropOwned(v); if (!o.silent) HC.ui.toast('Sold ' + v.m.name + ' for ' + HC.money(gross) + (net < gross ? ' (' + HC.money(net) + ' after the lien)' : ''), 'money');
    return net;
  };
  /* the car is gone (stolen from you, wrecked beyond repair, impounded): insurance pays out if it was covered */
  TR.lose = function (uid, reason) {
    const v = TR.byUid(uid); if (!v) return; const val = TR.value(v), name = v.m.name, ins = v.e.insured && !v.e.stolen;
    dropOwned(v);
    if (ins) { const pay = Math.round(val * 0.9); if (HC.bank.settleSale) HC.bank.settleSale('vehicle', uid, pay, { desc: 'Insurance payout — ' + name, cat: 'other' }); else HC.bank.earn(pay, { desc: 'Insurance payout — ' + name, cat: 'other', to: 'bank' }); HC.notify({ app: 'vehicles', title: name + ' — claim paid', body: 'Harbour Mutual paid ' + HC.money(pay) + ' after your ' + (reason || 'loss') + '.', kind: 'money' }); }
    else HC.notify({ app: 'vehicles', title: name + ' is gone', body: (reason ? HC.cap(reason) + '. ' : '') + 'It was not insured.', kind: 'bad' });
  };
  TR.salePrice = (v) => Math.round(v.sale.price * (HC.econ && HC.econ.cpi ? HC.econ.cpi : 1) / 50) * 50;
  TR.premium = function (e) { const m = V[e.model], c = D.vehicleClasses[m.cls] || {}; return Math.round(TR.value(e) * (c.insure || 0) * 100) / 100; };

  /* ---------- driving ---------- */
  let drv = null, radio = 0, crashT = 0, emptyWarn = 0, turnT = 0;
  const RADIO = [null, 'lofi', 'synthwave', 'jazz', 'rock', 'house', 'classical', 'bossa', 'chiptune', 'radio_talk'];
  const RADIO_NAME = { lofi: 'Low Tide FM', synthwave: 'Glow 98.7', jazz: 'Saltgate Jazz', rock: 'Rustwater Rock', house: 'VOLT Radio', classical: 'Aurelia Classical', bossa: 'Strand Bossa', chiptune: 'Arcadia 8-Bit', radio_talk: 'VNN Talk' };
  TR.playerVeh = () => drv;
  TR.hud = function () {
    if (!drv) return null; const m = drv.m;
    return { speed: Math.round(Math.hypot(drv.vx, drv.vy) * 0.28), fuel: m.fuelCap ? drv.fuel / m.fuelCap : null, cond: drv.cond, name: m.name, radio: RADIO[radio] ? RADIO_NAME[RADIO[radio]] : null, electric: !!m.electric, cls: m.cls };
  };
  TR.enter = function (v) {
    if (!ensure() || drv || !v) return false; const sp = HC.state.player;
    if (v.cond <= 4) { HC.ui.toast('This one is not going anywhere.', 'bad'); return false; }
    if (v.kind !== 'own' && v.kind !== 'job') return false;
    drv = v; v.vx = v.vy = 0; v.driven = true; sp.veh = v.uid || ('job' + v.id); HC.game.focus = v; emptyWarn = 0;
    if (HC.audio) { HC.audio.sfx('car_door'); if (!two(v)) HC.audio.sfx('engine_start'); }
    if (HC.player) HC.player.moving = false;
    HC.bus.emit('vehEnter', v); return true;
  };
  TR.exit = function (force) {
    if (!drv) return false; const v = drv, sp = HC.state.player;
    if (!force && Math.hypot(v.vx, v.vy) > 45) { HC.ui.toast('Slow down first.', 'bad'); return false; }
    /* find free ground beside the car: driver's side first */
    const lx = -DY[v.dir], ly = DX[v.dir], hw = (v.dir === 1 || v.dir === 2 ? v.fh : v.fw) / 2 + 7, hl = (v.dir === 1 || v.dir === 2 ? v.fw : v.fh) / 2 + 8;
    const cand = [[lx * hw, ly * hw], [-lx * hw, -ly * hw], [-DX[v.dir] * hl, -DY[v.dir] * hl], [DX[v.dir] * hl, DY[v.dir] * hl], [lx * (hw + 10), ly * (hw + 10)], [-lx * (hw + 10), -ly * (hw + 10)]];
    v.vx = v.vy = 0; v.sp = 0; v.driven = false; drv = null;
    let px_ = v.x, py_ = v.y + v.fh / 2 + 8, ok = false;
    for (const c of cand) { const x = v.x + c[0], y = v.y + c[1] + 2; if (!world.blocked(city, Math.floor(x - 4), Math.floor(y - 4), 8, 5)) { px_ = x; py_ = y; ok = true; break; } }
    if (!ok && !force) { drv = v; v.driven = true; HC.ui.toast('No room to get out here.', 'bad'); return false; }
    sp.veh = null; sp.x = px_; sp.y = py_; sp.dir = 0; HC.game.focus = null; sync(v);
    if (HC.audio) { HC.audio.engine(0, null); HC.audio.sfx('car_door'); if (radio) HC.audio.music(null); }
    radio = 0; HC.bus.emit('vehExit', v); return true;
  };
  function impact(v, speed) {
    if (speed < 45 || crashT > 0) return; crashT = 0.35;
    const armor = v.mods && v.mods.armor ? 0.5 : 1; v.cond = Math.max(0, v.cond - (speed - 45) * 0.034 * armor);
    HC.render.shake = Math.min(7, speed / 45); if (HC.audio) HC.audio.sfx(speed > 150 ? 'crash' : 'hit', { vol: Math.min(1, 0.4 + speed / 300) });
    const h = lastHit; if (h && h.kind === 'ai') { h.hold = Math.max(h.hold || 0, 1.6); h.honk = 0.2; } else if (h && h.kind === 'parked' && h.alarm && speed > 80 && HC.audio) HC.audio.sfx('alarm', { vol: 0.5 });
    if (speed > 120 && HC.player) HC.player.need('health', -(speed - 120) * 0.03 * (two(v) ? 3 : 1));
    HC.bus.emit('crash', speed, v, h);
    if (v.cond <= 4) { HC.ui.toast(v.m.name + ' is wrecked.', 'bad'); v.vx = v.vy = 0; }
  }
  const TURN_TRY = [[0, 0], [4, 0], [8, 0], [0, 4], [0, -4], [12, 0], [-4, 0], [4, 4], [4, -4], [0, 8], [0, -8], [-8, 0]];
  function tryTurn(v, nd) {
    const od = v.dir, ox = v.x, oy = v.y; v.dir = nd; size(v);
    /* prefer easing forward into the new heading, then sideways, then back */
    const fx = DX[nd], fy = DY[nd], sx = -fy, sy = fx;
    for (let k = 0; k < TURN_TRY.length; k++) { const t = TURN_TRY[k], x = ox + fx * t[0] + sx * t[1], y = oy + fy * t[0] + sy * t[1]; if (!blockedAt(v, x, y)) { v.x = x; v.y = y; v._sk = -1; return true; } }
    v.dir = od; size(v); return false;
  }
  function drive(v, dt) {
    const I = HC.input, st = stats(v), m = v.m, bike = m.cls === 'bicycle', tw = two(v), sp = HC.state.player;
    let want = -1, best = -1;
    if (!HC.ui.blocking()) for (const k in DIRKEY) if (I.down(k) && stamp[k] >= best) { best = stamp[k]; want = DIRKEY[k]; }
    if (crashT > 0) crashT -= dt; if (turnT > 0) turnT -= dt;
    let fx = DX[v.dir], fy = DY[v.dir];
    let fwd = v.vx * fx + v.vy * fy, lat = v.vx * -fy + v.vy * fx;
    let throttle = 0, brake = 0;
    const dead = v.cond <= 4 || (m.fuelCap > 0 && v.fuel <= 0) || (bike && sp.needs.energy <= 1);
    if (want >= 0) {
      if (want === v.dir) throttle = 1;
      else if (want === OPP[v.dir]) {
        if (fwd > 14) brake = 1;
        else if (tw) { if (turnT <= 0 && tryTurn(v, want)) { turnT = 0.15; fx = DX[v.dir]; fy = DY[v.dir]; fwd = 0; lat = 0; } throttle = 1; }
        else throttle = -1;
      } else if (turnT <= 0) {
        const s = Math.abs(fwd), k = 0.38 + 0.5 * st.handling, sign = fwd < -4 ? -0.4 : 1;
        const ovx = fx, ovy = fy;
        if (tryTurn(v, want)) {
          turnT = 0.11; fx = DX[v.dir]; fy = DY[v.dir];
          v.vx = fx * s * k * sign + ovx * fwd * (1 - k) * 0.85; v.vy = fy * s * k * sign + ovy * fwd * (1 - k) * 0.85;
          fwd = v.vx * fx + v.vy * fy; lat = v.vx * -fy + v.vy * fx;
          if (s > 150 && st.handling < 0.8 && HC.audio) HC.audio.sfx('skid', { vol: 0.35 });
        }
        throttle = 1;
      } else throttle = 1;
    }
    /* terrain */
    const tt = city.tile[(HC.clamp(v.y >> 4, 0, city.H - 1)) * city.W + HC.clamp(v.x >> 4, 0, city.W - 1)];
    const rough = tt === TT.GRASS || tt === TT.LAWN || tt === TT.SAND || tt === TT.DIRT || tt === TT.GREEN;
    const hand = I.down('run') && !HC.ui.blocking();
    let top = st.top * (rough ? (tw ? 0.72 : 0.55) : 1) * (HC.env && HC.env.wet > 0.5 ? 0.94 : 1);
    if (bike && hand) top *= 1.22;
    if (dead) throttle = 0;
    if (throttle > 0) { if (fwd < top) fwd = Math.min(top, fwd + st.accel * (bike && hand ? 1.3 : 1) * dt * (1 - 0.55 * Math.pow(Math.max(0, fwd) / top, 2))); }
    else if (throttle < 0) fwd = Math.max(-top * 0.3, fwd - st.accel * 0.6 * dt);
    else if (!brake) { fwd *= Math.exp(-0.7 * dt); fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 14 * dt); }
    if (brake) fwd = Math.max(0, fwd - st.brake * dt);
    if (hand && !bike) { fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), st.brake * 1.2 * dt); }
    if (fwd > top) fwd = Math.max(top, fwd - st.brake * 0.6 * dt);
    const wetGrip = HC.env && HC.env.wet > 0.5 ? 0.75 : 1;
    lat *= Math.exp(-(2.5 + st.handling * 10) * wetGrip * (hand && !bike ? 0.22 : 1) * dt);
    v.vx = fx * fwd + -fy * lat; v.vy = fy * fwd + fx * lat;
    /* integrate with collision */
    const mx = v.vx * dt, my = v.vy * dt, steps = Math.max(1, Math.ceil(Math.max(Math.abs(mx), Math.abs(my)) / 3)), sx = mx / steps, sy = my / steps;
    for (let i = 0; i < steps; i++) {
      if (sx) { if (!blockedAt(v, v.x + sx, v.y)) v.x += sx; else { impact(v, Math.abs(v.vx)); v.vx = -v.vx * 0.22; break; } }
      if (sy) { if (!blockedAt(v, v.x, v.y + sy)) v.y += sy; else { impact(v, Math.abs(v.vy)); v.vy = -v.vy * 0.22; break; } }
    }
    const spd = Math.hypot(v.vx, v.vy), dist = spd * dt;
    v.sp = spd;
    /* pedestrians */
    if (spd > 28 && HC.npc && HC.npc.near) {
      const l = HC.npc.near(v.x, v.y, Math.max(v.fw, v.fh) / 2 + 6);
      if (l && l.length) for (let i = 0; i < l.length; i++) { const n = l[i]; if (!n || n._hitT > clock) continue; if (overlap(v, n.x - 4, n.y - 5, 8, 6)) { n._hitT = clock + 1.2; HC.bus.emit('hitPed', n, spd, v); v.vx *= 0.5; v.vy *= 0.5; if (HC.audio) HC.audio.sfx('hit'); HC.render.shake = Math.min(5, spd / 60); } }
    }
    /* fuel / stamina */
    if (m.fuelCap > 0) {
      v.fuel = Math.max(0, v.fuel - m.econ * dist / 1000 * (v.mods && v.mods.turbo ? 1.15 : 1));
      if (v.fuel <= 0 && emptyWarn !== 2) { emptyWarn = 2; HC.ui.toast(m.electric ? 'Battery flat. Push it to a charger — or walk.' : 'Out of fuel. Solvane is on Foundry St.', 'bad'); }
      else if (v.fuel < m.fuelCap * 0.12 && !emptyWarn) { emptyWarn = 1; HC.ui.toast(m.electric ? 'Battery low.' : 'Fuel light is on.', 'bad'); }
    } else if (bike && HC.player) HC.player.need('energy', -dist * (hand ? 0.0022 : 0.001));
    if (tw && spd > 5) v.frame = Math.floor(clock * (4 + spd / 30)) & 1;
    sp.x = v.x; sp.y = v.y;
    if (HC.audio) HC.audio.engine(Math.min(1, spd / Math.max(60, st.top)), dead ? null : m.electric ? 'electric' : m.cls);
    sync(v);
  }

  /* ---------- ambient AI ---------- */
  const entryDist = (v, X, Y, half) => v.dir === 2 ? X - 2 - (v.x + half) : v.dir === 1 ? v.x - half - (X + 66) : v.dir === 0 ? Y + 14 - (v.y + half) : v.y - half - (Y + 98);
  function plan(v) {
    const n = nodes[v.ni] && nodes[v.ni][v.nj]; if (!n) { v.dead = true; return; }
    const h = v.dir; let s = 0, a = -1, b = -1;
    if (h === 2 && n.e || h === 1 && n.w || h === 0 && n.s || h === 3 && n.n) s = 1;
    if (h === 1 || h === 2) { if (n.n) a = 3; if (n.s) b = 0; } else { if (n.e) a = 2; if (n.w) b = 1; }
    const big = v.m.cls === 'bus' || v.m.cls === 'truck' || v.m.cls === 'garbage';
    const ws = s ? (big ? 6 : 3) : 0, wa = a >= 0 ? 1.1 : 0, wb = b >= 0 ? 1.1 : 0, tot = ws + wa + wb;
    if (!tot) { v.dead = true; return; }
    const r = Math.random() * tot; v.turn = r < ws ? h : r < ws + wa ? a : b; v.stopped = false; v.stopT = 0; v.waitT = 0;
  }
  function nextNode(v) {
    const h = v.dir;
    if (h === 2) { v.ni = -1; for (let i = 0; i < NA; i++) if (VX[i] * T + 8 > v.x) { v.ni = i; break; } }
    else if (h === 1) { v.ni = -1; for (let i = NA - 1; i >= 0; i--) if (VX[i] * T + 56 < v.x) { v.ni = i; break; } }
    else if (h === 0) { v.nj = -1; for (let j = 0; j < NS; j++) if (HY[j] * T + 24 > v.y) { v.nj = j; break; } }
    else { v.nj = -1; for (let j = NS - 1; j >= 0; j--) if (HY[j] * T + 88 < v.y) { v.nj = j; break; } }
    if (v.ni < 0 || v.nj < 0) { v.dead = true; return; }
    plan(v);
  }
  /* is the target lane just past the junction free of stopped traffic? */
  function exitClear(n, d, self) {
    const X = VX[n.i] * T, Y = HY[n.j] * T; let x, y, w, h;
    if (d === 2) { x = X + 64; y = Y + 66; w = 40; h = 12; } else if (d === 1) { x = X - 40; y = Y + 50; w = 40; h = 12; } else if (d === 0) { x = X + 18; y = Y + 96; w = 12; h = 40; } else { x = X + 34; y = Y - 24; w = 12; h = 40; }
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (o !== self && o.sp < 14 && overlap(o, x, y, w, h)) return false; }
    for (let i = 0; i < owned.length; i++) { const o = owned[i]; if (Math.hypot(o.vx, o.vy) < 14 && overlap(o, x, y, w, h)) return false; }
    return true;
  }
  function boxBusy(n, self) {
    const X = VX[n.i] * T, Y = HY[n.j] * T;
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (o === self) continue; if (overlap(o, X + 10, Y + 30, 44, 52)) return true; if ((o.dir === 1 || o.dir === 2) && o.sp > 20 && Math.abs(o.y - (Y + 64)) < 14 && (o.dir === 2 ? o.x < X + 16 && o.x > X - 70 : o.x > X + 48 && o.x < X + 134)) return true; }
    if (drv && overlap(drv, X - 40, Y + 30, 144, 52)) return true;
    return false;
  }
  function mayEnter(v, n, dE, dt) {
    if (dE > 60) return true;
    if (!n.cross) return true;
    const ew = v.dir === 1 || v.dir === 2;
    if (n.signal) {
      if (!n._s) n._s = { ns: 0, ew: 0 }; const s = sigOf(n), c = ew ? s.ew : s.ns;
      if (!v.siren) { if (c === 0) return false; if (c === 1 && dE > 12) return false; }
    } else if (!ew && !v.siren) {
      if (!v.stopped) { if (dE < 3 && v.sp < 5) { v.stopT += dt; if (v.stopT > 0.7) v.stopped = true; } return false; }
      if (boxBusy(n, v)) return false;
    }
    if (dE < 26 && (!exitClear(n, v.turn, v) || boxHeld(n, v))) return false;
    return true;
  }
  /* someone ahead of us is standing inside the junction (waiting to turn): don't follow them in */
  function boxHeld(n, self) {
    const X = VX[n.i] * T, Y = HY[n.j] * T;
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (o !== self && o.inBox && o.sp < 10 && o.ni === n.i && o.nj === n.j && (o.dir === self.dir || overlap(o, X + 16, Y + 32, 32, 48)) && lane(o, self)) return true; }
    return false;
  }
  function lane(o, v) { return v.dir === 1 || v.dir === 2 ? Math.abs(o.y - v.y) < 12 || o.dir !== v.dir : Math.abs(o.x - v.x) < 12 || o.dir !== v.dir; }
  /* oncoming traffic check before a left turn across the opposite lane */
  function gapClear(v, n) {
    const X = VX[n.i] * T, Y = HY[n.j] * T, h = v.dir; let x, y, w, hh, od;
    if (h === 2) { x = X + 34; y = Y + 50; w = 80; hh = 12; od = 1; } else if (h === 1) { x = X - 50; y = Y + 66; w = 80; hh = 12; od = 2; }
    else if (h === 0) { x = X + 34; y = Y + 66; w = 12; hh = 80; od = 3; } else { x = X + 18; y = Y - 20; w = 12; hh = 80; od = 0; }
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (o !== v && o.dir === od && o.sp > 6 && overlap(o, x, y, w, hh)) return false; }
    if (drv && overlap(drv, x, y, w, hh)) return false;
    return true;
  }
  /* would the car fit in its new orientation at the turn point without landing on someone? */
  function turnRoom(v, nd, x, y) {
    const sz = HC.art.vehicleSize(v.model, nd), w = sz.fw - 10, h = sz.fh - 10, x0 = x - w / 2, y0 = y - h / 2;   /* corners may kiss: opposing left-turners pass nose to nose */
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (o !== v && overlap(o, x0, y0, w, h)) return false; }
    for (let i = 0; i < owned.length; i++) if (overlap(owned[i], x0, y0, w, h)) return false;
    return true;
  }
  function gapAhead(v, look, half, lw) {
    /* nearest thing in a box projecting from the front bumper; returns gap in px (Infinity = clear) */
    const h = v.dir, fx = v.x + DX[h] * half, fy = v.y + DY[h] * half; let x, y, w, hh;
    if (h === 2) { x = fx; y = v.y - lw; w = look; hh = lw * 2; } else if (h === 1) { x = fx - look; y = v.y - lw; w = look; hh = lw * 2; }
    else if (h === 0) { x = v.x - lw; y = fy; w = lw * 2; hh = look; } else { x = v.x - lw; y = fy - look; w = lw * 2; hh = look; }
    let gap = Infinity;
    const test = (o) => { if (!overlap(o, x, y, w, hh)) return; const g = h === 2 ? o.x - o.fw / 2 - fx : h === 1 ? fx - (o.x + o.fw / 2) : h === 0 ? o.y - o.fh / 2 - fy : fy - (o.y + o.fh / 2); if (g < gap) { gap = Math.max(0, g); v.lead = o; } };
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (o !== v) test(o); }
    for (let i = 0; i < owned.length; i++) test(owned[i]);
    /* walkers */
    const sp = HC.state.player;
    if (!sp.veh && sp.x > x - 5 && sp.x < x + w + 5 && sp.y > y - 3 && sp.y < y + hh + 5) { const g = h === 2 ? sp.x - 5 - fx : h === 1 ? fx - sp.x - 5 : h === 0 ? sp.y - 6 - fy : fy - sp.y - 2; if (g < gap) { gap = Math.max(0, g); v.lead = null; } }
    if (HC.npc && HC.npc.near) {
      v.pedT -= 1; if (v.pedT <= 0) { v.pedT = 5; v.pedGap = Infinity; const l = HC.npc.near(x + w / 2, y + hh / 2, Math.max(w, hh) / 2 + 4); if (l && l.length) for (let i = 0; i < l.length; i++) { const p = l[i]; if (p && p.x > x - 4 && p.x < x + w + 4 && p.y > y - 2 && p.y < y + hh + 5) { const g = h === 2 ? p.x - 5 - fx : h === 1 ? fx - p.x - 5 : h === 0 ? p.y - 6 - fy : fy - p.y - 2; if (g < v.pedGap) v.pedGap = Math.max(0, g); } } }
      if (v.pedGap < gap) { gap = v.pedGap; v.lead = null; }
    }
    return gap;
  }
  function aiStep(v, dt) {
    const h = v.dir, ew = h === 1 || h === 2, half = (ew ? v.fw : v.fh) / 2;
    const n = nodes[v.ni][v.nj], X = VX[v.ni] * T, Y = HY[v.nj] * T;
    let limit = v.cruise, dStop = Infinity;
    if (v.hold > 0) { v.hold -= dt; limit = 0; }
    if (v.honk > 0) { v.honk -= dt; if (v.honk <= 0 && HC.audio && HC.render.visible(v.x, v.y, 20)) HC.audio.sfx(v.m.cls === 'truck' || v.m.cls === 'bus' ? 'horn_truck' : 'horn', { vol: 0.35 }); }
    if (!v.inBox) {
      const dE = entryDist(v, X, Y, half);
      if (mayEnter(v, n, dE, dt)) { if (dE <= 1) { v.inBox = true; v.boxT = 0; } }
      else dStop = Math.max(0, dE);
      if (v.turn !== h && dE < 50) limit = Math.min(limit, 44);
      /* buses pause at shelters on the westbound side */
      if (v.m.cls === 'bus' && h === 1 && v.busT <= 0) for (let i = 0; i < busStops.length; i++) { const b = busStops[i]; if (Math.abs(b.x - v.x) < 3 && Math.abs(b.y - (v.y - 30)) < 30) { v.hold = 3.8; v.busT = 12; break; } }
      if (v.busT > 0) v.busT -= dt;
    } else {
      v.boxT += dt;
      if (v.turn === h) {
        if (h === 2 ? v.x - half > X + 64 : h === 1 ? v.x + half < X : h === 0 ? v.y - half > Y + 96 : v.y + half < Y + 16) leaveBox(v);
      } else {
        limit = Math.min(limit, 40);
        const tc = ew ? (v.turn === 3 ? X + 40 : X + 24) : (v.turn === 2 ? Y + 72 : Y + 56);
        const dT = h === 2 ? tc - v.x : h === 1 ? v.x - tc : h === 0 ? tc - v.y : v.y - tc;
        const left = v.turn === LEFT[h];
        if (dT <= 0.6) {
          if (left && v.waitT < 5 && !gapClear(v, n)) { v.waitT += dt; dStop = 0; }
          else if (v.waitT < 14 && !turnRoom(v, v.turn, ew ? tc : v.x, ew ? v.y : tc)) { v.waitT += dt; dStop = 0; }
          else { if (ew) v.x = tc; else v.y = tc; v.dir = v.turn; size(v); v._sk = -1; v.sp = Math.min(v.sp, 38); }
        } else if (left && v.waitT < 5 && dT < 30 && !gapClear(v, n)) dStop = dT;
        else dStop = Infinity;
      }
    }
    /* obstacles */
    let gap = Infinity; v.lead = null;
    if (v.ghost > 0) v.ghost -= dt; else gap = gapAhead(v, Math.max(16, v.sp * 0.75 + 14), half, (ew ? v.fh : v.fw) / 2 - 1.5);
    /* two cars each waiting on the other inside a junction: the older one goes */
    if (gap < 14 && v.lead && v.lead.kind === 'ai' && v.lead.lead === v && v.id < v.lead.id && v.lead.dir !== v.dir) gap = Infinity;
    const B = 150;
    let allow = limit;
    if (dStop < Infinity) allow = Math.min(allow, Math.sqrt(2 * B * dStop));
    if (gap < Infinity) allow = Math.min(allow, gap < 5 ? 0 : Math.sqrt(2 * B * (gap - 5)) * 0.8);
    if (v.sp < allow) v.sp = Math.min(allow, v.sp + v.acc * dt); else v.sp = Math.max(allow, v.sp - B * 1.8 * dt);
    if (v.sp < 0.5 && allow < 0.5) v.sp = 0;
    let mv = v.sp * dt; if (dStop < Infinity) mv = Math.min(mv, dStop); if (gap < Infinity) mv = Math.min(mv, Math.max(0, gap - 3));
    v.x += DX[v.dir] * mv; v.y += DY[v.dir] * mv;
    /* stuck handling */
    if (v.sp < 2) {
      v.stuck += dt;
      if (v.inBox && gap < 12 && dStop > 0) { v.jam = (v.jam || 0) + dt; if (v.jam > 9) { v.ghost = 2.5; v.jam = 0; } }
      else if (gap < 12 && v.stuck > 5 && v.honkCd <= 0) { v.honk = 0.01; v.honkCd = 6 + Math.random() * 6; }
    } else { v.stuck = 0; v.jam = 0; }
    if (v.honkCd > 0) v.honkCd -= dt;
    if (v.siren) v.frame = Math.floor(clock * 6) & 1; else if (two(v)) v.frame = Math.floor(clock * 6) & 1;
  }
  function leaveBox(v) {
    v.inBox = false; const h = v.dir;
    if (h === 2) v.ni++; else if (h === 1) v.ni--; else if (h === 0) v.nj++; else v.nj--;
    if (v.ni < 0 || v.nj < 0 || v.ni >= NA || v.nj >= NS) { v.dead = true; return; }
    if (h === 0 || h === 3) v.x = VX[v.ni] * T + (h === 0 ? 24 : 40); else v.y = HY[v.nj] * T + (h === 1 ? 56 : 72);
    plan(v);
  }
  const SERVICE = [['s_taxi', 5], ['s_bus', 1.4], ['s_van', 2], ['s_truck', 1], ['s_police', 0.7], ['s_police_suv', 0.25], ['s_ambulance', 0.25], ['s_garbage', 0.3]];
  function pickAmbient(dn, hour, ew) {
    const dd = D.districts[dn] || D.districts.downtown;
    if (Math.random() < 0.17) {
      let tot = 0; const ws = SERVICE.map((s) => { let w = s[1]; if (s[0] === 's_taxi' && (dn === 'downtown' || dn === 'ent')) w *= 2; if ((s[0] === 's_van' || s[0] === 's_truck') && dn === 'industrial') w *= 4; if (s[0] === 's_truck' && dn === 'hills') w = 0; if (s[0] === 's_bus' && !ew) w = 0; if (s[0] === 's_garbage' && !(hour >= 4 && hour < 9)) w = 0; tot += w; return w; });
      let r = Math.random() * tot; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return V[SERVICE[i][0]]; }
    }
    return pickCiv(Math.random(), dd.wealth, 0);
  }
  function laneFree(x, y, r) {
    for (let i = 0; i < dyn.length; i++) { const o = dyn[i]; if (Math.abs(o.x - x) < r && Math.abs(o.y - y) < r) return false; }
    for (let i = 0; i < owned.length; i++) { const o = owned[i]; if (Math.abs(o.x - x) < r && Math.abs(o.y - y) < r) return false; }
    return true;
  }
  function trySpawn(prefill) {
    const view = HC.render.view(), Rr = 360, M = 40;
    const ew = Math.random() < 0.62; let x, y, dir;
    if (ew) {
      const c = []; for (let j = 0; j < NS; j++) { const ly = HY[j] * T + 64; if (ly > view.y - Rr && ly < view.y + view.h + Rr) c.push(j); }
      if (!c.length) return false; const j = c[(Math.random() * c.length) | 0]; dir = Math.random() < 0.5 ? 1 : 2; y = HY[j] * T + (dir === 1 ? 56 : 72);
      const inView = y > view.y - 20 && y < view.y + view.h + 20;
      if (prefill || !inView) x = view.x - Rr + Math.random() * (view.w + 2 * Rr); else x = Math.random() < 0.5 ? view.x - M - Math.random() * (Rr - M) : view.x + view.w + M + Math.random() * (Rr - M);
      if (x < VX[0] * T + 80 || x > VX[NA - 1] * T - 16) return false;
      for (let i = 0; i < NA; i++) if (x > VX[i] * T - 44 && x < VX[i] * T + 108) return false;
    } else {
      const c = []; for (let i = 0; i < NA; i++) { const lx = VX[i] * T + 32; if (lx > view.x - Rr && lx < view.x + view.w + Rr) c.push(i); }
      if (!c.length) return false; const i = c[(Math.random() * c.length) | 0]; dir = Math.random() < 0.5 ? 0 : 3; x = VX[i] * T + (dir === 0 ? 24 : 40);
      const inView = x > view.x - 20 && x < view.x + view.w + 20;
      if (prefill || !inView) y = view.y - Rr + Math.random() * (view.h + 2 * Rr); else y = Math.random() < 0.5 ? view.y - M - Math.random() * (Rr - M) : view.y + view.h + M + Math.random() * (Rr - M);
      let seg = -1; for (let r = 0; r < NS - 1; r++) if (y > HY[r] * T + 140 && y < HY[r + 1] * T - 44) seg = r;
      if (seg < 0 || cutV(i, seg)) return false;
    }
    if (!laneFree(x, y, 46)) return false;
    const dn = city.districtAt(x, y), hour = HC.time.hour, m = pickAmbient(dn, hour, ew);
    const v = mk(m.id, m.colors[(Math.random() * m.colors.length) | 0], x, y, dir, 'ai');
    const wealth = (D.districts[dn] || {}).wealth || 3;
    v.cond = m.service ? 92 : wealth <= 2 ? 40 + Math.random() * 60 : 72 + Math.random() * 28;
    v.cruise = m.cls === 'bicycle' ? 52 : m.cls === 'bus' || m.cls === 'truck' || m.cls === 'garbage' ? 58 : Math.min(98, m.top * 0.36) * (0.86 + Math.random() * 0.24);
    v.acc = HC.clamp(m.accel * 0.6, 40, 110); v.sp = prefill ? v.cruise * 0.8 : v.cruise;
    v.inBox = false; v.hold = 0; v.honk = 0; v.honkCd = 3; v.stuck = 0; v.ghost = 0; v.busT = 0; v.pedT = (Math.random() * 5) | 0; v.pedGap = Infinity; v.boxT = 0; v.waitT = 0;
    if (m.body && m.body.livery) v.livery = (Math.random() * m.body.livery.length) | 0;
    if (m.cls === 'police' && Math.random() < 0.14 || m.cls === 'ambulance' && Math.random() < 0.55) { v.siren = true; v.cruise = 135; v.acc = 150; }
    v.plate = plate((Math.random() * 1e9) | 0); v.fuel = m.fuelCap * (0.3 + Math.random() * 0.6);
    v.ni = v.nj = 0;
    if (ew) { for (let j = 0; j < NS; j++) if (Math.abs(HY[j] * T + 64 - y) < 12) v.nj = j; } else { for (let i = 0; i < NA; i++) if (Math.abs(VX[i] * T + 32 - x) < 12) v.ni = i; }
    nextNode(v); if (v.dead) return false;
    dyn.push(v); return true;
  }
  function density() {
    const view = HC.render.view(), dn = city.districtAt(view.x + view.w / 2, view.y + view.h / 2), dd = D.districts[dn] || { traffic: 0.5 };
    const h = HC.time.hour;
    let tc = h < 1 ? 0.3 : h < 5 ? 0.14 : h < 7 ? 0.45 : h < 9.2 ? 1 : h < 16.5 ? 0.72 : h < 18.7 ? 1 : h < 22 ? 0.55 : 0.38;
    if (dn === 'ent' && (h >= 20 || h < 2)) tc = Math.max(tc, 0.85);
    if (HC.time.weekend && h > 6 && h < 10) tc *= 0.6;
    const wx = HC.env ? 1 - HC.env.rain * 0.25 - HC.env.snow * 0.4 - HC.env.fog * 0.15 : 1;
    return HC.clamp(Math.round(TR.cap * (0.25 + dd.traffic * 0.85) * tc * wx), 2, TR.cap);
  }
  /* ---------- pursuit cruisers (crime system) ---------- */
  TR.police = function (x, y, targetFn, o) {
    ensure(); o = o || {}; const p = TR.nearestRoadPoint(x, y);
    const v = mk(o.model || 's_police', null, p.x, p.y, p.dir, 'pursuit'); v.siren = o.siren !== false; v.target = targetFn || (() => HC.state.player); v.owner = 'vpd'; v.blk = 0; v.alt = 0; v.arrived = false; v.cond = 100;
    dyn.push(v); return v;
  };
  function pursue(v, dt) {
    const t = v.done ? null : v.target(); v.frame = v.siren ? Math.floor(clock * 6) & 1 : 0;
    if (!t) { v.sp = Math.max(0, v.sp - 200 * dt); if (!HC.render.visible(v.x, v.y, 60) || (v.gone = (v.gone || 0) + dt) > 20) v.dead = true; v.siren = false; return; }
    const dx = t.x - v.x, dy = t.y - v.y, dist = Math.hypot(dx, dy), top = v.m.top * 0.82;
    if (dist < 38) { v.sp = Math.max(0, v.sp - 320 * dt); if (v.sp < 4 && !v.arrived) { v.arrived = true; HC.bus.emit('policeArrive', v); } }
    else {
      v.arrived = false; if (v.blk > 0) v.blk -= dt;
      let want; const ax = Math.abs(dx) > Math.abs(dy);
      const preferX = v.blk > 0 ? !v.blkX : ax;
      if (preferX && Math.abs(dx) > 6) want = dx < 0 ? 1 : 2; else if (Math.abs(dy) > 6) want = dy < 0 ? 3 : 0; else want = dx < 0 ? 1 : 2;
      if (want !== v.dir) { if (v.sp > 70) v.sp = Math.max(60, v.sp - 300 * dt); else if (!tryTurn(v, want)) { /* keep going */ } }
      const lim = dist < 120 ? Math.max(60, top * dist / 240) : top;
      v.sp = v.sp < lim ? Math.min(lim, v.sp + v.m.accel * 0.8 * dt) : Math.max(lim, v.sp - 260 * dt);
    }
    const mv = v.sp * dt, steps = Math.max(1, Math.ceil(mv / 3)), s = mv / steps;
    for (let i = 0; i < steps; i++) { const nx = v.x + DX[v.dir] * s, ny = v.y + DY[v.dir] * s; if (!blockedAt(v, nx, ny)) { v.x = nx; v.y = ny; } else { v.sp = 0; v.blk = 1.1; v.blkX = v.dir === 1 || v.dir === 2; break; } }
  }

  /* ---------- system ---------- */
  function resetAmbient() { for (let i = dyn.length - 1; i >= 0; i--) if (dyn[i].kind === 'ai') dyn.splice(i, 1); lastCam = null; }
  function update(dt) {
    if (!ensure()) return;
    clock += dt;
    const sp = HC.state.player;
    if (world.cur !== city) { if (lastCam) resetAmbient(); if (HC.audio && sirenNear) { HC.audio.siren(false, 0); sirenNear = 0; } return; }
    /* signals -> lamp frames */
    for (let i = 0; i < city.lightsTL.length; i++) { const n = city.lightsTL[i]; if (!n.signal) continue; if (!n._s) n._s = { ns: 0, ew: 0 }; const s = sigOf(n); for (let k = 0; k < n.tl.length; k++) { const ob = n.tl[k]; if (ob) ob.frame = ob.tl === 'ns' ? s.ns : s.ew; } }
    if (drv) drive(drv, dt);
    /* ambient population */
    const view = HC.render.view(), cxm = view.x + view.w / 2, cym = view.y + view.h / 2;
    const jumped = !lastCam || Math.abs(lastCam.x - cxm) + Math.abs(lastCam.y - cym) > 300;
    if (!lastCam) lastCam = { x: cxm, y: cym }; lastCam.x = cxm; lastCam.y = cym;
    let nAi = 0; for (let i = 0; i < dyn.length; i++) if (dyn[i].kind === 'ai') nAi++;
    const want = density();
    if (jumped) { resetAmbient(); lastCam = { x: cxm, y: cym }; nAi = 0; for (let k = 0; k < 140 && nAi < want; k++) if (trySpawn(true)) nAi++; }
    spawnT -= dt; if (spawnT <= 0 && nAi < want) { spawnT = 0.22; for (let k = 0; k < 4; k++) if (trySpawn(false)) break; }
    let sir = 0;
    for (let i = dyn.length - 1; i >= 0; i--) {
      const v = dyn[i];
      if (v.kind === 'ai') {
        aiStep(v, dt);
        const far = v.x < view.x - 470 || v.x > view.x + view.w + 470 || v.y < view.y - 470 || v.y > view.y + view.h + 470;
        if (v.dead || far || (v.stuck > 28 && !HC.render.visible(v.x, v.y, 30))) { dyn.splice(i, 1); continue; }
      } else if (v.kind === 'pursuit') { pursue(v, dt); if (v.dead) { dyn.splice(i, 1); continue; } }
      else if (v !== drv && v.sp) { v.sp = 0; v.vx = v.vy = 0; }
      if (v.siren) { const d = Math.hypot(v.x - sp.x, v.y - sp.y); sir = Math.max(sir, 1 - d / 520); }
    }
    if (HC.audio && (sir > 0.02 || sirenNear)) { HC.audio.siren(sir > 0.02, Math.max(0, sir)); sirenNear = sir > 0.02 ? 1 : 0; }
  }
  const lightCol = '#ffeec4';
  function drawVeh(R, v, moving, night) {
    const s = sprite(v), ix = v.x - s.img.width / 2, iy = v.y + s.fh / 2 - s.img.height, sy = v.y + v.fh / 2;
    const lit = moving && (night || v.siren || v.m.cls === 'taxi' || v.m.cls === 'bus');
    const it = R.add(sy, s.img, ix, iy, null); if (lit || (night && v.art && v.art.underglow)) it.glow = s.glow;
    if (night && moving) {
      const d = v.dir, hl = (d === 1 || d === 2 ? v.fw : v.fh) / 2;
      R.light(v.x + DX[d] * (hl + 20), v.y + DY[d] * (hl + 16) - 2, 30, lightCol, 0.8);
      R.light(v.x - DX[d] * (hl + 2), v.y - DY[d] * (hl + 2), 10, '#ff5040', 0.6);
    }
    if (v.siren) R.light(v.x, v.y - 8, 44, v.frame & 1 ? '#ff4040' : '#4070ff', 0.9);
    if (night && v.art && v.art.underglow) R.light(v.x, v.y + 2, 22, v.art.underglow, 0.8);
    if (two(v) && (moving || v === drv)) {
      let look = null; if (v === drv) look = HC.player.look(); else if (v.kind === 'ai') look = v.rider || (v.rider = HC.art.randomLook(HC.rng, { wealth: 2 + (v.id % 3) }));
      if (look) { if (v._rl !== look) { v._rl = look; v._rs = HC.art.charSheet(look); } const sh = v._rs, img = sh.ride ? sh.ride[v.dir] : sh.idle[v.dir][0]; if (img) R.add(sy + 0.2, img, ix + s.seat.x - (img.width >> 1), iy + s.seat.y - img.height + 1); }
    }
    if (v.sale) { const sp_ = TR.salePrice(v), txt = '$' + (sp_ >= 1000 ? (sp_ / 1000).toFixed(1) + 'K' : sp_); R.addFn(sy + 0.3, (g, cx, cy) => { const w = HC.px.textW(txt) + 4, x = Math.round(v.x - w / 2 - cx), y = Math.round(iy - 8 - (v.id & 1) * 9 - cy); g.fillStyle = '#16121f'; g.fillRect(x - 1, y - 1, w + 2, 9); g.fillStyle = '#f6d960'; g.fillRect(x, y, w, 7); HC.px.text(g, txt, x + 2, y + 1, '#16121f'); }); }
  }
  function draw(R, map) {
    if (map !== city || !city) return;
    const view = R.view(), night = HC.env && HC.env.nf > 0.12, m = 50;
    const x0 = Math.max(0, (view.x - m) >> 6), x1 = Math.min(sbW - 1, (view.x + view.w + m) >> 6), y0 = Math.max(0, (view.y - m) >> 6), y1 = Math.min(sbH - 1, (view.y + view.h + m) >> 6);
    const stampId = ++drawStamp;
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) { const l = sb[by * sbW + bx]; if (!l) continue; for (let i = 0; i < l.length; i++) { const v = l[i]; if (v._ds === stampId) continue; v._ds = stampId; drawVeh(R, v, false, night); } }
    for (let i = 0; i < owned.length; i++) { const v = owned[i]; if (R.visible(v.x, v.y, 60)) drawVeh(R, v, v === drv, night); }
    for (let i = 0; i < dyn.length; i++) { const v = dyn[i]; if (R.visible(v.x, v.y, 60)) drawVeh(R, v, v.kind !== 'job' || v === drv, night); }
  }
  let drawStamp = 0;

  /* ---------- keys + interaction ---------- */
  function reach(v, x, y) { return Math.hypot(Math.max(0, Math.abs(x - v.x) - v.fw / 2), Math.max(0, Math.abs(y - v.y) - v.fh / 2)); }
  function label(v) {
    if (v.kind === 'own') return (v.stolen ? 'Drive stolen ' : 'Drive ') + v.m.name;
    if (v.kind === 'job') return 'Drive ' + (v.label || v.m.name);
    if (v.kind === 'sale') return v.m.name + ' — ' + HC.money(TR.salePrice(v));
    if (v.kind === 'wreck') return 'Wrecked ' + v.m.name;
    return v.m.name + ' (locked)';
  }
  function tryEnter() {
    const sp = HC.state.player; if (world.cur !== city) return;
    let v = TR.nearest(sp.x, sp.y - 2, 15, (q) => q.kind === 'own' || q.kind === 'job');
    if (!v) v = TR.nearest(sp.x, sp.y - 2, 13);
    if (!v) return;
    if (v.kind === 'own' || v.kind === 'job') { TR.enter(v); return; }
    if (v.kind === 'sale') { if (TR.dealerUI) TR.dealerUI('used', { focus: v }); return; }
    if (v.kind === 'wreck') { HC.ui.toast('Nothing left to drive.', 'bad'); return; }
    if (v.kind === 'pursuit' || v.m.cls === 'police') { if (HC.crime && HC.crime.tryStealCar) HC.crime.tryStealCar(v); else HC.ui.toast('That is a police car.', 'bad'); return; }
    if (HC.crime && HC.crime.tryStealCar) HC.crime.tryStealCar(v); else HC.ui.toast('Locked. Not yours.', 'bad');
  }
  HC.bus.on('key', (k) => {
    if (DIRKEY[k] != null) stamp[k] = ++seq;
    if (!HC.game.started || HC.game.paused || HC.ui.blocking()) return;
    if (k === 'veh') { if (drv) TR.exit(); else tryEnter(); }
    else if (drv && k === 'horn') { if (HC.audio) HC.audio.sfx(drv.m.cls === 'bicycle' ? 'bike_bell' : drv.m.cls === 'truck' || drv.m.cls === 'bus' ? 'horn_truck' : 'horn'); HC.bus.emit('horn', drv.x, drv.y); for (const o of dyn) if (o.kind === 'ai' && Math.hypot(o.x - drv.x, o.y - drv.y) < 60 && o.hold > 0) o.hold = 0; }
    else if (drv && k === 'reload' && !two(drv)) { radio = (radio + 1) % RADIO.length; if (HC.audio) HC.audio.music(RADIO[radio], { vol: 0.5 }); HC.ui.toast(RADIO[radio] ? 'Radio: ' + RADIO_NAME[RADIO[radio]] : 'Radio off'); }
  });
  HC.interactors = HC.interactors || [];
  HC.interactors.push(function (map, x, y) {
    if (map !== city || !city) return null;
    if (drv) {
      for (const s of city.spots) if (s.t === 'fuel' && Math.hypot(s.x - x, s.y - y) < 46) return { x, y, r: 60, label: drv.m.electric ? 'Charge at Solvane' : 'Refuel at Solvane', key: 'use', go: () => TR.fuelUI && TR.fuelUI() };
      return null;
    }
    const v = TR.nearest(x, y - 2, 13); if (!v) return null;
    if (v.kind === 'sale') return { x, y, r: 30, prio: -6, label: 'Look at ' + label(v), key: 'use', go: () => TR.dealerUI && TR.dealerUI('used', { focus: v }) };
    return { x, y, r: 30, prio: -8, label: label(v), key: 'veh', veh: v };
  });
  HC.act = HC.act || {};
  HC.act.fuel = function () { if (TR.fuelUI) TR.fuelUI(); };

  /* ---------- weekly: insurance, wear ---------- */
  HC.bus.on('week', () => {
    const st = HC.state; if (!st || !st.vehicles) return; let prem = 0, n = 0;
    for (const e of st.vehicles) { if (e.insured && !e.stolen) { prem += TR.premium(e); n++; } const m = V[e.model]; if (m) e.cond = Math.max(5, e.cond - (m.cls === 'used' ? 1.2 : 0.4)); }
    for (const v of owned) v.cond = v.e.cond;
    if (prem > 0) { const r = HC.bank.bill(Math.round(prem * 100) / 100, { desc: 'Harbour Mutual — vehicle insurance (' + n + ')', cat: 'vehicle' }); if (r && r.shortfall > 0) HC.notify({ app: 'vehicles', title: 'Insurance premium unpaid', body: 'Your policy stays active, but ' + HC.money(r.shortfall) + ' went to arrears.', kind: 'bad' }); }
  });
  HC.bus.on('hour', (h) => { if (h === 7 || h === 19) rephase(); });
  HC.bus.on('repo', (e) => {
    if (!e || e.type !== 'vehicle') return; const v = TR.byUid(e.id); if (!v) return; const name = v.m.name;
    dropOwned(v); HC.notify({ app: 'vehicles', title: 'Repossessed: ' + name, body: 'The lender sent a tow truck. The ' + name + ' is gone.', kind: 'bad' });
  });
  HC.bus.on('skip', () => { if (city) resetAmbient(); });

  HC.reg({
    id: 'traffic',
    newGame(st) { st.vehicles = []; st.vehSold = {}; },
    migrate(st) { if (!st.vehicles) st.vehicles = []; if (!st.vehSold) st.vehSold = {}; },
    onLoad(st) {
      drv = null; owned.length = 0; dyn.length = 0; lastCam = null; radio = 0;
      if (!st.vehicles) st.vehicles = []; if (!st.vehSold) st.vehSold = {};
      for (const e of st.vehicles) owned.push(wrap(e));
      if (city) buildStatics();
      if (st.player.veh) { const v = TR.byUid(st.player.veh); st.player.veh = null; if (v && ensure()) TR.enter(v); }
      if (HC.finance) {
        if (!HC.finance.assets.some((a) => a.id === 'vehicles')) HC.finance.assets.push({ id: 'vehicles', label: 'Vehicles', value: () => (HC.state.vehicles || []).reduce((s, e) => s + (e.stolen ? 0 : TR.value(e)), 0) });
        if (!HC.finance.recurring.some((a) => a.id === 'veh-ins')) HC.finance.recurring.push({ id: 'veh-ins', label: 'Vehicle insurance', sub: 'Harbour Mutual', amount: () => (HC.state.vehicles || []).reduce((s, e) => s + (e.insured && !e.stolen ? TR.premium(e) : 0), 0) });
      }
    },
    update, draw
  });
  TR._dbg = { dyn, statics, owned, get clock() { return clock; }, resetAmbient };
})();
