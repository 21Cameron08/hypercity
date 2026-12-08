/* HYPERCITY — housing: hotel stays, renting, buying, letting out, home interiors, living at home, and build mode.
   state.re = { hotel:{b, until(day)}, rented:{id:{late, since}}, owned:{id:{paid, day, let?:{ask, tenant, manager, late, total}}},
                home:id|null, layouts:{id:[{uid, pid, tx, ty, rot, landlord?, show?:[{id, cond}]}]},
                style:{id:{wallC, floor, floorC}}, fridge:{id:[{id, q}]}, safe:{id:cash} } */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, world = HC.world, D = HC.data, T = 16;
  const RE = (HC.realestate = {});
  /* id: [building, unit, name, layout, weekly rent, price] */
  const P = { saltarms_2b: ['saltarms', '2B', 'Saltgate Arms 2B', 'studio', 165, 39000], saltarms_4d: ['saltarms', '4D', 'Saltgate Arms 4D', 'studio', 185, 44000], saltarms_5a: ['saltarms', '5A', 'Saltgate Arms 5A', '1br', 300, 96000],
    harrow_share: ['harrow', '2R', 'Harrow St shared room', 'share', 95, 0], harrow_3f: ['harrow', '3F', 'Harrow St 3F', 'studio', 210, 52000], pilchard_1b: ['pilchard', '1B', 'Pilchard Court 1B', '1br', 340, 118000], pilchard_2b: ['pilchard', '2B', 'Pilchard Court 2B', '2br', 580, 215000],
    cannery_loft2: ['cannery', 'L2', 'Cannery Loft 2', 'loft', 760, 340000], cannery_loft5: ['cannery', 'L5', 'Cannery Loft 5', 'loft', 980, 470000], glow_studio: ['glowapts', '6C', 'Glow Apartments 6C', 'studio', 240, 64000], glow_1b: ['glowapts', '3A', 'Glow Apartments 3A', '1br', 420, 150000],
    lantern_studio: ['lanterncourt', '1D', 'Lantern Court 1D', 'studio', 190, 47000], lantern_2b: ['lanterncourt', '4A', 'Lantern Court 4A', '2br', 610, 230000], monsoon_1b: ['monsoon', '2C', 'Monsoon 2C', '1br', 360, 125000], monsoon_share: ['monsoon', '5F', 'Monsoon shared room', 'share', 110, 0],
    terrace_2b: ['terrace', '3B', 'Tradewinds Terrace 3B', '2br', 720, 290000], rust_studio: ['rustflats', '1A', 'Rustwater Flats 1A', 'studio', 160, 38000], rust_share: ['rustflats', '4C', 'Rustwater shared room', 'share', 95, 0],
    marina_1b: ['marinavista', '5B', 'Marina Vista 5B', 'lux', 1450, 680000], marina_2b: ['marinavista', '6A', 'Marina Vista 6A', 'lux', 2100, 1050000], tideline_2b: ['tideline', '4D', 'Tideline Condo 4D', '2br', 900, 420000],
    break_2b: ['breakwater', '9C', 'The Breakwater 9C', 'lux', 2600, 1400000], break_ph: ['breakwater', 'PH', 'Breakwater Penthouse', 'penthouse', 6200, 4200000], spire_12a: ['spireres', '12A', 'Spire Residences 12A', 'lux', 1900, 920000], spire_19c: ['spireres', '19C', 'Spire Residences 19C', 'lux', 2500, 1300000], spire_ph: ['spireres', 'PH', 'Spire Penthouse', 'penthouse', 9000, 7500000],
    seabright12: ['cottage1', '', '12 Seabright Lane', 'house', 680, 390000], seabright14: ['cottage2', '', '14 Seabright Lane', 'house', 760, 450000], seabright16: ['cottage3', '', '16 Seabright Lane', 'house', 880, 540000],
    /* The Yards */
    foundry_studio: ['foundrylofts', '2A', 'Foundry Lofts 2A', 'studio', 150, 36000], foundry_1b: ['foundrylofts', '3D', 'Foundry Lofts 3D', '1br', 285, 96000], foundry_loft: ['foundrylofts', '5B', 'Foundry Lofts 5B', 'loft', 470, 172000],
    /* the east side */
    lotus_studio: ['lotus', '2B', 'Lotus Garden 2B', 'studio', 200, 49000], lotus_2b: ['lotus', '4C', 'Lotus Garden 4C', '2br', 590, 222000], orchardct_1b: ['orchardct', '1A', 'Orchard Court 1A', '1br', 390, 138000], orchardct_2b: ['orchardct', '3B', 'Orchard Court 3B', '2br', 640, 248000],
    orchard2: ['orchard2', '', '2 Orchard Row', 'house', 520, 268000], orchard4: ['orchard4', '', '4 Orchard Row', 'house', 540, 282000], orchard6: ['orchard6', '', '6 Orchard Row', 'house', 575, 305000],
    maple1: ['maple1', '', '1 Maple Court', 'house', 640, 352000], maple3: ['maple3', '', '3 Maple Court', 'house', 620, 338000], maple5: ['maple5', '', '5 Maple Court', 'house', 690, 384000], maple7: ['maple7', '', '7 Maple Court', 'house', 600, 322000], maple9: ['maple9', '', '9 Maple Court', 'house', 610, 329000],
    wren2: ['wren2', '', '2 Wren Close', 'house', 760, 448000], wren4: ['wren4', '', '4 Wren Close', 'house', 840, 505000], wren6: ['wren6', '', '6 Wren Close', 'house', 1150, 720000],
    seabright18: ['cottage4', '', '18 Seabright Lane', 'house', 950, 590000], seabright20: ['cottage5', '', '20 Seabright Lane', 'house', 1020, 655000],
    tern1: ['tern1', '', '1 Tern Point', 'house', 1500, 920000], tern3: ['tern3', '', '3 Tern Point', 'house', 1800, 1150000], tern5: ['tern5', '', '5 Tern Point', 'house', 2400, 1650000],
    faro: ['faro', '', 'Casa del Faro', 'mansion', 0, 9500000], obsidian: ['obsidian', '', 'The Obsidian', 'mansion', 0, 32000000], solenne: ['solenne', '', 'Villa Solenne', 'mansion', 0, 18000000], hawthorne: ['hawthorne', '', 'Hawthorne Manor', 'mansion', 0, 4800000], sterling: ['sterling', '', 'Sterling Estate', 'mansion', 0, 65000000] };
  D.properties = {};
  for (const id in P) { const a = P[id]; D.properties[id] = { id, b: a[0], unit: a[1], name: a[2], layout: a[3], baseRent: a[4], basePrice: a[5] }; }
  const S = () => HC.state.re, prop = (id) => D.properties[id], prod = (id) => HC.inv.product(id);
  const cpi = () => (HC.econ && HC.econ.cpi) || 1;
  const idx = (p) => (HC.econ && HC.econ.prop && HC.econ.prop[D.buildings[p.b].district]) || 1;
  const KIND = { share: 'Shared room', studio: 'Studio', '1br': 'One bedroom', '2br': 'Two bedroom', loft: 'Loft', lux: 'Luxury apartment', penthouse: 'Penthouse', house: 'House', mansion: 'Mansion' };
  RE.KIND = KIND;
  RE.value = (id) => Math.round(prop(id).basePrice * idx(prop(id)) / 500) * 500;
  /* what a tenant pays you (or you pay a landlord) per week */
  RE.rentOf = (id) => { const p = prop(id); return Math.round((p.baseRent ? p.baseRent * (0.6 + 0.4 * idx(p)) * cpi() : RE.value(id) * 0.0011) / 5) * 5; };
  RE.holds = (id) => !!(S().rented[id] || S().owned[id]);
  RE.owned = () => Object.keys(S().owned); RE.rented = () => Object.keys(S().rented);
  RE.letTo = (id) => { const o = S().owned[id]; return o && o.let && o.let.tenant ? o.let.tenant : null; };
  RE.hotelOk = (b) => { const ht = S().hotel; return !!ht && ht.b === b && HC.time.day < ht.until; };
  RE.homeless = () => !RE.home();
  /* where the player lives: the place marked as home, else any place they can sleep */
  RE.home = function () {
    const s = S(); let id = s.home && RE.holds(s.home) && !RE.letTo(s.home) ? s.home : null;
    if (!id) id = RE.rented().concat(RE.owned()).find((x) => !RE.letTo(x)) || null;
    if (id) return { id, b: prop(id).b, floor: 'unit:' + id, name: prop(id).name };
    if (s.hotel && HC.time.day < s.hotel.until) return { id: null, b: s.hotel.b, floor: 'room', name: D.buildings[s.hotel.b].name };
    return null;
  };
  RE.curUnit = function () { const ins = HC.state.player.inside; return ins && ins.f && ins.f.indexOf('unit:') === 0 && RE.holds(ins.f.slice(5)) ? ins.f.slice(5) : null; };
  RE.atHome = function () { const ins = HC.state.player.inside; if (!ins || !ins.f) return false; if (ins.f === 'room') return RE.hotelOk(ins.b); return !!RE.curUnit(); };
  RE.listings = () => Object.keys(D.properties).filter((id) => !RE.holds(id) && !(HC.npc && HC.npc.homeOwner && HC.npc.homeOwner(prop(id).b)) && !['hawthorne', 'solenne', 'sterling'].includes(id));

  HC.reg({
    id: 'realestate',
    newGame(st) { st.re = { hotel: { b: 'starlite', until: 3 }, rented: {}, owned: {}, home: null, layouts: {}, style: {}, fridge: {}, safe: {} }; },
    onLoad(st) {
      if (!st.re) st.re = { hotel: null, rented: {}, owned: {}, home: null, layouts: {} };
      for (const k of ['style', 'fridge', 'safe']) if (!st.re[k]) st.re[k] = {};
      if (HC.finance) {
        HC.finance.assets.push({ id: 'property', label: 'Property', value: () => RE.owned().reduce((n, id) => n + RE.value(id), 0) });
        HC.finance.recurring.push({ id: 'rent', label: 'Rent', sub: 'weekly', amount: () => RE.rented().reduce((n, id) => n + RE.rentOf(id), 0), nextDay: () => (HC.time.week + 1) * 7 });
      }
      if (HC.calendar && HC.calendar.providers) HC.calendar.providers.push((d0, d1) => { const out = [], mon = (Math.floor(d0 / 7) + 1) * 7; if (mon <= d1) { const due = RE.rented().reduce((n, id) => n + RE.rentOf(id), 0), inc = RE.owned().reduce((n, id) => n + (RE.letTo(id) ? letRent(id) : 0), 0); if (due) out.push({ day: mon, title: 'Rent due', sub: HC.money(due), kind: 'bill', app: 'homes' }); if (inc) out.push({ day: mon, title: 'Rent received', sub: HC.money(inc), kind: 'income', app: 'homes' }); } return out; });
    },
    draw(R, map) { drawBuild(R, map); drawShown(R, map); }
  });

  /* ---------- weekly + daily cycle: rent out, rent in, tax, tenants ---------- */
  const letRent = (id) => { const l = S().owned[id].let; return Math.round(RE.rentOf(id) * l.ask * (RE.homeScore(id) >= 45 ? 1.1 : 1)); };
  const note = (title, body, kind) => HC.notify({ app: 'homes', title, body, kind: kind || 'info' });
  HC.bus.on('week', () => {
    const s = S();
    for (const id of RE.rented()) {
      const r = HC.bank.bill(RE.rentOf(id), { desc: 'Rent — ' + prop(id).name, cat: 'housing' });
      if (r && (r.ok === false || r.shortfall > 0)) { s.rented[id].late = (s.rented[id].late || 0) + 1; note('Rent overdue', prop(id).name + ': ' + s.rented[id].late + ' week(s) late. Three and you are out.', 'bad'); if (s.rented[id].late >= 3) evict(id); } else s.rented[id].late = 0;
    }
    for (const id of RE.owned()) {
      const o = s.owned[id], p = prop(id);
      HC.bank.bill(Math.round(RE.value(id) * 0.0006), { desc: 'Property tax + upkeep — ' + p.name, cat: 'tax' });
      const l = o.let; if (!l || !l.tenant) continue;
      const mgr = l.manager, rent = letRent(id);
      if (Math.random() < (mgr ? 0.02 : 0.08)) { l.late = (l.late || 0) + 1; note('Rent not received', l.tenant + ' at ' + p.name + ' is late this week.' + (l.late >= 2 ? ' That is twice running.' : ''), 'bad'); }
      else { const net = Math.round(rent * (mgr ? 0.9 : 1)); HC.bank.earn(net, { desc: 'Rent — ' + p.name + ' (' + l.tenant + ')', cat: 'rent_income', to: 'bank' }); l.late = 0; l.total = (l.total || 0) + net; }
      if (Math.random() < 0.1) { const cost = Math.round(RE.value(id) * (0.0004 + Math.random() * 0.0011) / 5) * 5, what = ['a burst pipe', 'the boiler', 'a broken window', 'faulty wiring', 'a leaking roof', 'the lift levy', 'pest control'][(Math.random() * 7) | 0]; HC.bank.bill(cost, { desc: 'Repairs — ' + p.name, cat: 'housing' }); note('Repair bill: ' + HC.money(cost), (mgr ? 'Your manager dealt with ' : l.tenant + ' reported ') + what + ' at ' + p.name + '.', 'bad'); }
      if (Math.random() < 0.04 || l.late >= 3) { note('Tenant moved out', l.tenant + ' has left ' + p.name + '. It is back on the market.'); l.tenant = null; l.late = 0; }
    }
  });
  HC.bus.on('day', (d) => {
    const s = S(), ht = s.hotel; if (ht && d === ht.until) note(D.buildings[ht.b].name, 'Your room is paid through this morning. Extend at the front desk or find a place.', 'bad');
    for (const id of RE.owned()) { const l = s.owned[id].let; if (!l || l.tenant) continue; if (Math.random() < (l.ask <= 0.9 ? 0.8 : l.ask >= 1.15 ? 0.2 : 0.5)) { const r = HC.npc && HC.npc.sample ? HC.npc.sample(1)[0] : null; l.tenant = (r && r.name) || (HC.text && HC.text.name ? HC.text.name() : 'A new tenant'); l.since = d; l.late = 0; note('Tenant found', l.tenant + ' has signed for ' + prop(id).name + ' at ' + HC.money(letRent(id)) + ' a week.', 'good'); } }
  });
  HC.bus.on('repo', (r) => { if (r && r.type === 'property' && S().owned[r.id]) { clearOut(r.id); delete S().owned[r.id]; HC.ui.toast('The bank has foreclosed on ' + prop(r.id).name + '.', 'bad'); } });
  /* empty a unit back into storage (furniture and anything on display) */
  function clearOut(id) {
    const s = S(), st = HC.state.player.storage;
    for (const it of s.layouts[id] || []) { if (!it.landlord) st.push({ uid: HC.uid('i'), id: it.pid, q: 1, cond: 90 }); for (const sh of it.show || []) HC.inv.add(sh.id, 1, { cond: sh.cond, silent: true, toStorage: true }); }
    for (const f of s.fridge[id] || []) HC.inv.add(f.id, f.q, { silent: true });
    if (s.safe[id]) { HC.state.player.cash += s.safe[id]; }
    delete s.layouts[id]; delete s.fridge[id]; delete s.safe[id]; delete s.style[id]; world.forget(prop(id).b, 'unit:' + id);
  }
  function evict(id) { clearOut(id); delete S().rented[id]; HC.ui.toast('You have been evicted from ' + prop(id).name + '.', 'bad'); HC.bus.emit('evicted', id); if (RE.curUnit() === id) world.exit({ street: true }); }

  /* ---------- placing things automatically: landlord starter pieces and staged viewings ---------- */
  const cheapest = {};
  function productFor(kind) { if (cheapest[kind] === undefined) { let best = null; for (const k in D.products) { const pr = D.products[k]; if (pr.furn && pr.furn.kind === kind && (!best || pr.price < best.price)) best = pr; } cheapest[kind] = best; } return cheapest[kind]; }
  function fp(kind, rot) { const fd = HC.art.furnDefs[kind]; if (!fd) return null; let w = fd.w || 1, d = fd.d || 1; if (fd.rot && (rot === 1 || rot === 2)) { const t = w; w = d; d = t; } return { w, d, fd }; }
  /* list: [kind, fx, fy, opts] with fx/fy 0..1 hints inside the buildable area -> [{kind, tx, ty, o}] without overlaps */
  function arrange(layout, list) {
    const m = world.homeShell(layout, 'x'), b = m.build, occ = [], out = [], walls = [];
    const free = (tx, ty, w, d, flat) => { if (tx < b.x0 || ty < b.y0 || tx + w - 1 > b.x1 || ty + d - 1 > b.y1) return false; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (m.solid[(ty + j) * m.W + tx + i]) return false; if (flat) return true; if (Math.abs(tx + w / 2 - m.entry.x / T) < 1.6 && ty + d - 1 >= m.H - 4) return false; if (world.blocked(m, tx * T + 2, ty * T + 3, w * T - 4, d * T - 5)) return false; for (const o of occ) if (tx < o[0] + o[2] && tx + w > o[0] && ty < o[1] + o[3] && ty + d > o[1]) return false; return true; };
    for (const [kind, fx, fy, o] of list) {
      const f = fp(kind, (o && o.rot) || 0); if (!f) continue;
      if (f.fd.wall) { let tx = Math.round(b.x0 + fx * (b.x1 - b.x0 - f.w + 1)); for (let k = 0; k < 8; k++) { const x = tx + (k % 2 ? -1 : 1) * Math.ceil(k / 2); if (x >= b.x0 && x + f.w - 1 <= b.x1 && m.tile[2 * m.W + x] === world.IT.WALL && !walls.some((q) => x < q[0] + q[1] && x + f.w > q[0]) && !m.objs.some((q) => q.wall && q.tx < x + f.w && q.tx + (HC.art.furnDefs[q.k].w || 1) > x)) { walls.push([x, f.w]); out.push({ kind, tx: x, ty: 3, o: o || {} }); break; } } continue; }
      const cx = Math.round(b.x0 + fx * (b.x1 - b.x0 - f.w + 1)), cy = Math.round(b.y0 + fy * (b.y1 - b.y0 - f.d + 1)); let done = false;
      for (let r = 0; r < 8 && !done; r++) for (let dy = -r; dy <= r && !done; dy++) for (let dx = -r; dx <= r && !done; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const tx = cx + dx, ty = cy + dy; if (free(tx, ty, f.w, f.d, f.fd.flat)) { if (!f.fd.flat) occ.push([tx, ty, f.w, f.d]); out.push({ kind, tx, ty, o: o || {} }); done = true; } }
    }
    return out;
  }
  const STARTER = {
    share: [['mattress', 0, 0.1], ['crate_table', 0.3, 0.1], ['box_pile', 0.9, 0.9]],
    studio: [['mattress', 0, 0.15], ['crate_table', 0.3, 0.15], ['chair', 0.55, 0.6]],
    '1br': [['bed_single', 0, 0.15], ['table_small', 0.5, 0.6], ['chair', 0.38, 0.6], ['lamp_floor', 0.3, 0.1]],
    '2br': [['bed_double', 0, 0.15], ['table_dining', 0.55, 0.6], ['chair', 0.42, 0.6], ['lamp_floor', 0.3, 0.1]],
    loft: [['bed_double', 0, 0.2], ['sofa', 0.5, 0.55], ['lamp_floor', 0.35, 0.1]]
  };
  function stage(layout) {
    const small = layout === 'share' || layout === 'studio', lux = layout === 'lux' || layout === 'penthouse' || layout === 'mansion', big = layout === 'penthouse' || layout === 'mansion';
    const t = small ? 2 : lux ? 5 : 3, c1 = small ? '#6f8fa8' : lux ? '#3a4a5a' : '#8a6a58';
    let L;
    if (small) L = [['bed_single', 0, 0.15, { tier: t }], ['nightstand', 0.22, 0.1, { tier: t }], ['rug', 0.35, 0.6, { v: 3 }], ['table_small', 0.5, 0.6, { tier: t }], ['chair', 0.38, 0.6, { tier: t, rot: 2 }], ['lamp_floor', 0.4, 0.05, { tier: t }], ['tv_small', 0.55, 0.05, { tier: 2 }], ['plant_small', 0, 0.95, { v: 1 }], ['poster', 0.3, 0, { v: 3 }], ['bookshelf', 0.75, 0.95, { tier: t }]];
    else if (!lux) L = [['bed_double', 0, 0.2, { tier: t }], ['nightstand', 0.2, 0.1, { tier: t }], ['wardrobe', 0.28, 0, { tier: t }], ['rug', 0.5, 0.6, { v: 0, w: 3, d: 2 }], ['sofa', 0.5, 0.75, { tier: t, c: c1, rot: 3 }], ['table_coffee', 0.5, 0.55, { tier: t }], ['tv', 0.5, 0.25, { tier: t }], ['table_dining', 0.85, 0.7, { tier: t }], ['chair', 0.72, 0.7, { tier: t, rot: 2 }], ['bookshelf', 0.75, 0.05, { tier: t }], ['lamp_floor', 0.4, 0.1, { tier: t }], ['plant_tall', 0, 0.95, { tier: t }], ['painting', 0.45, 0, { v: 4, tier: t }], ['fridge', 0.33, 0, { tier: t }], ['desk', 0.05, 0.9, { tier: t }]];
    else L = [['bed_king', 0, 0.2, { tier: 5 }], ['nightstand', 0.17, 0.1, { tier: 5 }], ['wardrobe', 0.25, 0, { tier: 5 }], ['rug', 0.5, 0.55, { v: 1, w: 4, d: 3 }], ['sofa_l', 0.48, 0.72, { tier: 5, c: c1, rot: 3 }], ['armchair', 0.36, 0.6, { tier: 5, c: '#c9a45a', rot: 2 }], ['table_coffee', 0.5, 0.55, { tier: 5 }], ['home_theater', 0.48, 0.25, { tier: 5 }], ['table_long', 0.82, 0.7, { tier: 5 }], ['bookshelf', 0.7, 0.05, { tier: 5 }], ['lamp_floor', 0.36, 0.1, { tier: 5 }], ['lamp_floor', 0.62, 0.1, { tier: 5 }], ['plant_tall', 0, 0.95, { tier: 5 }], ['plant_tall', 0.97, 0.95, { tier: 5, v: 1 }], ['sculpture', 0.3, 0.9, { tier: 5, v: 2 }], ['painting_large', 0.4, 0, { v: 2, tier: 5 }], ['painting_large', 0.62, 0, { v: 5, tier: 5 }], ['fridge', 0.3, 0, { tier: 5 }], ['piano', 0.12, 0.8, { tier: 5 }], ['fireplace', 0.56, 0.02, { tier: 5 }]].concat(big ? [['pool_table', 0.7, 0.4, { tier: 5 }], ['aquarium', 0.86, 0.05, { tier: 5 }], ['statue', 0.95, 0.5, { tier: 5 }], ['display_case', 0.05, 0.55, { tier: 5, v: 1 }], ['hot_tub', 0.93, 0.25, { tier: 5 }], ['pedestal', 0.2, 0.55, { tier: 5 }]] : []);
    return arrange(layout, L);
  }
  function giveStarter(id) {
    const p = prop(id), list = STARTER[p.layout]; if (!list || (S().layouts[id] || []).length) return;
    const lay = (S().layouts[id] = []);
    for (const a of arrange(p.layout, list)) { const pr = productFor(a.kind); if (pr) lay.push({ uid: HC.uid('f'), pid: pr.id, tx: a.tx, ty: a.ty, rot: 0, landlord: true }); }
  }

  /* ---------- interiors ---------- */
  const PAINTS = [['Landlord cream', null], ['Chalk white', '#eeeae0'], ['Harbour grey', '#aab0ba'], ['Sage', '#a9b89a'], ['Dusty rose', '#d8b0b0'], ['Saltgate blue', '#8fa8c4'], ['Terracotta', '#c98a6a'], ['Midnight', '#3a3f5a'], ['Forest', '#4a6a55'], ['Butter', '#e8d48a']];
  const FLOORS = [['As built', null, null], ['Oak boards', 'wood', '#b08a5a'], ['Dark walnut', 'wood', '#6b4a34'], ['Pale ash', 'wood', '#d2b98f'], ['Stone tile', 'tile', '#c9c4b8'], ['Checkerboard', 'check', '#2a2a34'], ['Grey carpet', 'carpet', '#6a6e7a'], ['Burgundy carpet', 'carpet', '#6a2a3a'], ['Polished concrete', 'concrete', '#8a8890'], ['White marble', 'marble', '#e8e2d6']];
  function shellFor(id, name) { const p = prop(id), st = S().style[id] || {}; return world.homeShell(p.layout, name || p.name, { wallC: st.wallC, floor: st.floor, floorC: st.floorC }); }
  function finish(m) {
    m.rects = []; m.rb = m.rb.map(() => []); m.ob = m.ob.map(() => []); world.indexObjs(m);
    const hr = HC.time.hour, dark = hr >= 19 || hr < 6, lamps = m.objs.filter((o) => /lamp|tv|theater|fireplace|neon|gaming|aquarium|pc_desk/.test(o.k)).length;
    /* every room has a ceiling bulb; lamps make the evening warm instead of bare */
    m.env = { amb: dark ? (lamps >= 3 ? '#e8d8c0' : lamps ? '#cfc2c4' : '#a9a8c0') : '#ffffff', nf: dark ? (lamps ? 0.75 : 0.5) : 0, wet: 0, rain: 0, fog: 0, cloud: 0, snow: 0, wind: 0 };
    m.amb = 'home'; return m;
  }
  world.floorBuilders.unit = function (def, floor) {
    const id = floor.slice(5), p = prop(id); if (!p) return null;
    const m = shellFor(id);
    for (const it of S().layouts[id] || []) {
      const pr = prod(it.pid); if (!pr || !pr.furn) continue; const f = pr.furn, fd = HC.art.furnDefs[f.kind]; if (!fd) continue;
      m.objs.push({ src: 'furn', k: f.kind, tx: it.tx, ty: it.ty, x: it.tx * T, y: (fd.wall ? 3 : it.ty) * T, wall: !!fd.wall, o: { c: f.c, c2: f.c2, tier: f.tier, v: f.v, rot: it.rot || 0 }, uid: it.uid, pid: it.pid, func: f.func, it });
    }
    m.unit = id; return finish(m);
  };
  /* a show-home copy of a unit that is on the market */
  world.floorBuilders.view = function (def, floor) {
    const id = floor.slice(5), p = prop(id); if (!p) return null;
    const m = world.homeShell(p.layout, p.name + ' — viewing');
    for (const a of stage(p.layout)) { const fd = HC.art.furnDefs[a.kind]; m.objs.push({ src: 'furn', k: a.kind, tx: a.tx, ty: a.ty, x: a.tx * T, y: (fd.wall ? 3 : a.ty) * T, wall: !!fd.wall, o: a.o, staged: true }); }
    m.spots.push({ t: 'listing', id, x: m.entry.x + 18, y: m.entry.y - 6, r: 20, label: 'Talk terms for ' + p.name });
    m.viewing = id; return finish(m);
  };
  HC.act.listing = (s) => listingUI(s.id);
  world.floorBuilders.room = function (def) {
    const lux = def.tier >= 4, m = world.homeShell(lux ? '1br' : 'motel', def.name + ' — your room');
    const add = (k, tx, ty, o, func) => m.objs.push({ src: 'furn', k, tx, ty, x: tx * T, y: ty * T, o: Object.assign({ tier: lux ? 5 : def.tier <= 2 ? 1 : 3 }, o || {}), fixed: true, func });
    add(lux ? 'bed_king' : 'bed_single', 1, 4, {}, 'bed'); add('nightstand', lux ? 4 : 2, 4); add(lux ? 'tv' : 'tv_small', lux ? 6 : 4, 3, {}, 'tv'); if (lux) { add('sofa', 5, 7, { c: '#7a2e3a' }, 'seat'); add('lamp_floor', 8, 4); add('plant_tall', 1, 7); }
    return finish(m);
  };
  world.doorRules.push(function (def) {
    if (def.kind !== 'house' && def.kind !== 'mansion') return;
    const id = def.prop;
    if (id && RE.holds(id)) { const t = RE.letTo(id); if (t) { HC.ui.toast(t + ' rents this from you. It is their home now.'); return 'handled'; } world.enter(def.id, 'unit:' + id); return 'handled'; }
    if (id && RE.listings().includes(id)) { listingUI(id); return 'handled'; }
    HC.ui.toast('Private residence. Nobody answers the intercom.'); return 'handled';
  });
  HC.act.elevator = function (s) {
    const def = D.buildings[s.b], opts = [];
    if (def.floors) for (const f of def.floors) opts.push({ label: f.name, sub: 'Floor ' + f.n, onPick: () => world.enter(s.b, f.id) });
    if (def.kind === 'hotel' || def.kind === 'motel') opts.push(RE.hotelOk(s.b) ? { label: 'Your room', sub: 'Paid through ' + HC.time.date(S().hotel.until), onPick: () => world.enter(s.b, 'room') } : { label: 'Guest rooms', sub: 'Check in at the front desk first', disabled: true });
    for (const id of def.units || []) {
      const t = RE.letTo(id);
      if (RE.holds(id)) opts.push(t ? { label: prop(id).name, sub: 'Let to ' + t, disabled: true } : { label: prop(id).name, sub: S().owned[id] ? 'You own this' : 'Your rental', onPick: () => world.enter(s.b, 'unit:' + id) });
      else if (RE.listings().includes(id)) opts.push({ label: 'Unit ' + prop(id).unit + ' — to let', sub: 'Take a look round the show flat', onPick: () => world.enter(s.b, 'view:' + id) });
      else opts.push({ label: 'Unit ' + prop(id).unit, sub: 'Occupied', disabled: true });
    }
    if (!opts.length) { HC.ui.toast('The lift is out of order.'); return; }
    HC.ui.choose(def.name, opts); HC.audio && HC.audio.sfx('elevator_ding');
  };
  HC.svc.hoteldesk = function (s) {
    const def = D.buildings[s.b], rate = Math.round((def.rate || 60) * cpi()), ok = RE.hotelOk(s.b);
    const stay = (n) => { const cost = Math.round(rate * n * (n >= 7 ? 0.85 : 1)); const r = HC.bank.pay(cost, { desc: def.name + ' — ' + n + ' night(s)', cat: 'housing' }); if (!r.ok) { HC.ui.toast('You cannot cover ' + HC.money(cost) + '.', 'bad'); return; } const st = S(); st.hotel = { b: s.b, until: Math.max(HC.time.day, ok ? st.hotel.until : HC.time.day) + n }; HC.ui.toast('Room booked through ' + HC.time.date(st.hotel.until) + '.', 'good'); HC.bus.emit('newHome', { name: def.name, district: def.district, kind: 'hotel' }); };
    HC.ui.choose(def.name + ' — front desk', [{ label: 'One night', right: HC.money(rate), onPick: () => stay(1) }, { label: 'Three nights', right: HC.money(rate * 3), onPick: () => stay(3) }, { label: 'A week', sub: '15% off', right: HC.money(Math.round(rate * 7 * 0.85)), onPick: () => stay(7) }], { sub: ok ? 'Your room is paid through ' + HC.time.date(S().hotel.until) + '. Take the lift.' : 'No current booking.' });
  };

  /* ---------- listings, renting, buying, selling, letting ---------- */
  function listingUI(id) {
    const p = prop(id), def = D.buildings[p.b], rent = p.baseRent ? RE.rentOf(id) : 0, price = p.basePrice ? RE.value(id) : 0, dn = D.districts[def.district], sh = world.SHELLS[p.layout];
    const btn = [];
    if (!(world.cur && world.cur.viewing === id)) btn.push({ label: 'View it', onClick: () => world.enter(p.b, 'view:' + id) });
    if (rent) btn.push({ label: 'Move in — ' + HC.money(rent * 3) + ' now, then ' + HC.money(rent) + '/wk', cls: 'pri', onClick: () => RE.rent(id) });
    if (price) btn.push({ label: 'Buy — ' + HC.money(price, 'short'), cls: 'good', onClick: () => RE.buy(id) });
    HC.ui.modal({ title: p.name, sub: dn.name + ' · ' + KIND[p.layout], body: [h('div.sm.mut', dn.blurb),
      rent ? h('div.kv', [h('span', 'Weekly rent'), h('span', HC.money(rent))]) : null, rent ? h('div.kv', [h('span', 'Move-in (deposit + first week)'), h('span', HC.money(rent * 3))]) : null,
      rent && STARTER[p.layout] ? h('div.kv', [h('span', 'Comes with'), h('span', 'a few landlord pieces')]) : rent ? h('div.kv', [h('span', 'Comes'), h('span', 'unfurnished')]) : null,
      price ? h('div.kv', [h('span', 'Asking price'), h('span', HC.money(price))]) : null, price ? h('div.kv', [h('span', 'Tax + upkeep per week'), h('span', HC.money(Math.round(price * 0.0006)))]) : null, price ? h('div.kv', [h('span', 'Would let for about'), h('span', HC.money(RE.rentOf(id)) + '/wk')]) : null,
      h('div.kv', [h('span', 'Floor area'), h('span', (sh.w - 2) + ' × ' + (sh.h - 4) + ' tiles')])], buttons: btn.concat([{ label: 'Close', cls: 'ghost' }]) });
  }
  RE.listingUI = listingUI;
  function movedIn(id) { const sp = HC.state.player; if (world.cur && world.cur.viewing === id) world.enter(prop(id).b, 'unit:' + id, { instant: true }); else if (sp.inside && sp.inside.f === 'unit:' + id) { world.forget(sp.inside.b, sp.inside.f); world.enter(sp.inside.b, sp.inside.f, { instant: true, x: sp.x, y: sp.y }); } }
  RE.rent = function (id) {
    const rent = RE.rentOf(id), cost = rent * 3, r = HC.bank.pay(cost, { desc: 'Deposit + first week — ' + prop(id).name, cat: 'housing' });
    if (!r.ok) { HC.ui.toast('Move-in costs ' + HC.money(cost) + '. You are short.', 'bad'); return false; }
    S().rented[id] = { late: 0, since: HC.time.day }; S().home = id; giveStarter(id); world.forget(prop(id).b, 'unit:' + id);
    HC.ui.toast('Keys in hand: ' + prop(id).name + '.', 'good'); HC.bus.emit('newHome', { id, name: prop(id).name, district: D.buildings[prop(id).b].district, kind: prop(id).layout }); movedIn(id); return true;
  };
  RE.buy = function (id) {
    const price = RE.value(id), p = prop(id);
    HC.bank.checkoutUI({ title: 'Purchase — ' + p.name, lines: [{ name: p.name, price, q: 1 }, { name: 'Closing costs (2%)', price: Math.round(price * 0.02), q: 1 }], total: Math.round(price * 1.02), cat: 'housing', allowFinance: { kind: 'mortgage', collateral: { type: 'property', id }, minDown: 0.15 },
      onPaid: () => { const s = S(); delete s.rented[id]; s.owned[id] = { paid: price, day: HC.time.day }; if (!s.home || !RE.holds(s.home)) s.home = id; for (const it of s.layouts[id] || []) delete it.landlord; HC.ui.toast('It is yours: ' + p.name + '.', 'good'); HC.bus.emit('propertyBought', { id, price, kind: p.layout }); HC.bus.emit('newHome', { id, name: p.name, district: D.buildings[p.b].district, kind: p.layout }); movedIn(id); } });
  };
  RE.sell = function (id) { const s = S(); if (!s.owned[id]) return; const gross = Math.round(RE.value(id) * 0.94); if (HC.bank.settleSale) HC.bank.settleSale('property', id, gross); else HC.bank.earn(gross, { desc: 'Sale — ' + prop(id).name, cat: 'sale', to: 'bank' }); clearOut(id); delete s.owned[id]; HC.ui.toast('Sold ' + prop(id).name + ' for ' + HC.money(gross) + '.', 'money'); HC.bus.emit('propertySold', { id, price: gross }); };
  RE.leave = function (id) { const s = S(); if (!s.rented[id]) return; const back = RE.rentOf(id); clearOut(id); delete s.rented[id]; HC.bank.earn(back, { desc: 'Deposit returned — ' + prop(id).name, cat: 'other', to: 'bank' }); HC.ui.toast('Lease ended. Half your deposit came back.'); };
  RE.setHome = function (id) { if (RE.holds(id) && !RE.letTo(id)) { S().home = id; HC.ui.toast(prop(id).name + ' is home now.', 'good'); } };
  /* put an owned place on the rental market: ask 0.9 (fills fast), 1, or 1.15 (slow) */
  RE.letOut = function (id, ask, manager) { const o = S().owned[id]; if (!o) return; if (RE.curUnit() === id) return HC.ui.toast('Step outside first.', 'bad'); o.let = { ask: ask || 1, tenant: null, manager: !!manager, late: 0, total: (o.let && o.let.total) || 0 }; if (S().home === id) S().home = null; HC.ui.toast(prop(id).name + ' is on the rental market.', 'good'); };
  RE.endLet = function (id) { const o = S().owned[id]; if (!o || !o.let) return; if (o.let.tenant) note('Tenancy ended', o.let.tenant + ' has moved out of ' + prop(id).name + '.'); delete o.let; };
  function browse() {
    const ids = RE.listings().sort((a, b) => (prop(a).baseRent || 1e5) - (prop(b).baseRent || 1e5));
    HC.ui.modal({ title: 'Homes in Port Verity', size: 'wide', body: h('div.list', ids.map((id) => { const p = prop(id); return h('div.li.click', { onclick: () => listingUI(id) }, [h('div.grow', [h('div.t', p.name), h('div.s', D.districts[D.buildings[p.b].district].name + ' · ' + KIND[p.layout])]), h('div.num.sm.right', [p.baseRent ? h('div', HC.money(RE.rentOf(id)) + '/wk') : null, p.basePrice ? h('div.mut', HC.money(RE.value(id), 'short')) : null])]); })) });
  }
  HC.svc.realtor = browse; HC.svc.landlord = browse; HC.svc.city_records = browse;

  /* ---------- home score ---------- */
  const SHOWN = { pedestal: 1, display_case: 4, trophy_shelf: 3, sneaker_wall: 6 };
  RE.homeScore = function (id) {
    let s = 0; const funcs = {};
    for (const it of (S().layouts[id] || [])) { const pr = prod(it.pid); if (!pr || !pr.furn) continue; const f = pr.furn; s += (f.tier || 1) * 3 + (f.comfort || 0) / 12 + (f.fun || 0) / 12 + Math.min(18, (pr.prestige || 0) / 5); if (f.func) funcs[f.func] = 1; for (const sh of it.show || []) { const sp = prod(sh.id); if (sp) s += 2 + (sp.prestige || 0) / 4; } }
    for (const k of ['bed', 'seat', 'tv', 'fridge', 'stove', 'wardrobe']) if (funcs[k]) s += 5;
    const st = S().style[id]; if (st && (st.wallC || st.floor)) s += 6;
    return Math.round(s);
  };
  RE.scoreLabel = (n) => (n < 15 ? 'Bare' : n < 45 ? 'Basic' : n < 100 ? 'Comfortable' : n < 220 ? 'Stylish' : n < 500 ? 'Luxurious' : 'Palatial');

  /* ---------- living at home ---------- */
  RE.sleep = function (comfort) {
    const n = HC.state.player.needs, unit = RE.curUnit(), score = unit ? RE.homeScore(unit) : 0;
    const q = HC.clamp((comfort || 0.6) + Math.min(0.25, score / 800), 0.35, 1.3), hrs = HC.clamp(Math.ceil((100 - n.energy) / 11), 3, 10);
    HC.player.sleeping = true; HC.player.frozen = true;
    const veil = h('div', { style: { position: 'fixed', inset: '0', background: '#0d0b16', opacity: '0', transition: 'opacity .5s', zIndex: 25, display: 'grid', placeItems: 'center', font: '600 20px var(--f-disp)', color: '#efe8d8' } }, 'Sleeping…'); document.body.appendChild(veil); requestAnimationFrame(() => (veil.style.opacity = '1'));
    setTimeout(() => {
      HC.time.skip(hrs * 60); n.energy = HC.clamp(n.energy + hrs * 12.5 * q, 0, 100); n.stress = Math.max(0, n.stress - hrs * 3 * q - Math.min(15, score / 20)); n.health = Math.min(100, n.health + hrs * 1.5); n.fun = Math.min(100, n.fun + Math.min(15, score / 20));
      HC.player.sleeping = false; HC.player.frozen = false; veil.style.opacity = '0'; setTimeout(() => veil.remove(), 500);
      HC.ui.toast('You slept ' + hrs + ' hours' + (q < 0.5 ? ' — badly.' : q > 1 ? ' like royalty.' : q > 0.85 ? ' and woke up rested.' : '.'), 'good'); HC.bus.emit('slept', { hours: hrs, quality: q }); HC.game.save(true);
      const ins = HC.state.player.inside; if (ins) { const sp = HC.state.player; world.forget(ins.b, ins.f); world.enter(ins.b, ins.f, { instant: true, x: sp.x, y: sp.y }); }
    }, 700);
  };
  const LABEL = { bed: 'Sleep', wash: 'Wash up', tv: 'Watch TV', console: 'Play a game', pc: 'Use the computer', fridge: 'Open the fridge', stove: 'Cook', wardrobe: 'Change clothes', seat: 'Sit and rest', game: 'Play', music: 'Put music on', instrument: 'Play', relax: 'Soak', gym: 'Work out', books: 'Read', coffee: 'Make coffee', display: 'Arrange the display', safe: 'Open the safe' };
  HC.interactors.push(function (map, px, py) {
    if (!map.home || build.on) return null;
    const viewing = !!map.viewing; if (!viewing && !RE.atHome()) return null;
    let best = null, bd = 30;
    for (const ob of map.objs) { const f = ob.func || (viewing ? null : null); if (!f || ob.wall && f !== 'display') continue; const s = world.resolve(ob, 0), cx = ob.x + s.w * 8, cy = ob.wall ? ob.y + 6 : ob.y + s.d * 16; const d = Math.hypot(cx - px, cy - py); if (d < bd) { bd = d; best = ob; } }
    if (!best || !LABEL[best.func]) return null;
    const s = world.resolve(best, 0);
    return { x: best.x + s.w * 8, y: best.wall ? best.y + 6 : best.y + s.d * 16, r: 30, label: HC.cap((HC.art.furnDefs[best.k] || {}).label || 'this'), verb: LABEL[best.func], go: () => useFurn(best.func, best.o.tier || 1, best) };
  });
  function act(o) { if (HC.services && HC.services.activity) return HC.services.activity(Object.assign({ cat: 'fun' }, o)); HC.time.skip(o.mins || 30); HC.player.applyEffects(o.effects || {}); for (const k in o.skill || {}) HC.player.addSkill(k, o.skill[k]); HC.ui.toast(o.title, 'good'); return true; }
  function useFurn(f, tier, ob) {
    const PL = HC.player, k = ob.k, name = (HC.art.furnDefs[k] || {}).label || 'it';
    if (f === 'bed') return RE.sleep(0.4 + tier * 0.14);
    if (f === 'wash') { HC.audio && HC.audio.sfx('splash'); return act({ title: tier >= 4 ? 'A long bath' : 'A hot shower', mins: tier >= 4 ? 35 : 15, effects: { hygiene: 100, stress: tier >= 4 ? -14 : -4 }, text: 'Clean again.' }); }
    if (f === 'tv') { const n = HC.state.news[0]; return act({ title: tier >= 4 ? 'Movie night at home' : 'An hour of VNN 6', mins: 60, effects: { fun: 8 + tier * 4, stress: -(4 + tier * 2), energy: -2 }, text: n ? 'Tonight’s lead: ' + n.head : 'Nothing much on.' }); }
    if (f === 'console') return act({ title: 'A few rounds on the console', mins: 60, effects: { fun: 16 + tier * 4, stress: -8, energy: -4 }, text: 'One more level turned into six.' });
    if (f === 'game') { const what = /pool/.test(k) ? 'Racked up a few frames of pool' : /pinball/.test(k) ? 'Chased the pinball high score' : /arcade/.test(k) ? 'Fed the cabinet no coins at all' : 'Played for a while'; return act({ title: what, mins: 45, effects: { fun: 14 + tier * 4, stress: -8, energy: -3 }, text: 'Having your own is a different thing.' }); }
    if (f === 'instrument') return act({ title: /piano/.test(k) ? 'Practised the piano' : 'Practised guitar', mins: 60, effects: { fun: 10 + tier * 2, stress: -12, energy: -5 }, skill: { music: 22 }, text: 'A little less terrible than yesterday.' });
    if (f === 'music') { const styles = ['lofi', 'jazz', 'synthwave', 'classical', 'bossa', 'rock']; return HC.ui.choose('Put a record on', styles.map((st) => ({ label: HC.cap(st), onPick: () => { HC.audio && HC.audio.music && HC.audio.music(st); /* the lift from a record comes once an hour, not once per click */ const now = HC.time.day * 1440 + HC.time.min, last = HC.state.player.recordAt; if (last == null || now - last >= 60 || now < last) { HC.state.player.recordAt = now; PL.applyEffects({ fun: 4 + tier, stress: -4 }); } HC.ui.toast('Now playing: ' + st + '.'); } })).concat([{ label: 'Silence', onPick: () => HC.audio && HC.audio.music && HC.audio.music(null) }])); }
    if (f === 'seat') return act({ title: 'Put your feet up', mins: 30, effects: { energy: 4 + tier, stress: -(4 + tier * 2), fun: 2 }, text: tier >= 4 ? 'This sofa cost more than your first car.' : 'A moment to yourself.' });
    if (f === 'relax') return act({ title: 'A long soak', mins: 45, effects: { stress: -(22 + tier * 3), fun: 12, energy: 4, hygiene: 30 }, text: 'Steam, quiet, and nowhere to be.' });
    if (f === 'pc') return HC.ui.choose('Computer', [{ label: 'Go online', sub: 'Beacon search and the Port Verity web', onPick: () => HC.web.open() }, { label: 'Apps (banking, Tradewise, Parcel, Hirewire)', onPick: () => HC.phone.show(true) }].concat(HC.jobs && HC.jobs.freelanceUI ? [{ label: 'Pick up freelance work', sub: 'Paid gigs from home', onPick: () => HC.jobs.freelanceUI() }] : []));
    if (f === 'wardrobe') return HC.ui.inventory && HC.ui.inventory({ tab: 'wear' });
    if (f === 'gym') return act({ title: 'Home workout', mins: 45, effects: { energy: -18, stress: -8, hunger: -8, hygiene: -12 }, skill: { fitness: 25 }, text: 'Nobody waiting for the bench.' });
    if (f === 'books') { const book = HC.inv.list((pr) => pr && pr.cat === 'book' && pr.use && pr.use.skill)[0]; if (book) { const msg = HC.inv.use(book.uid); return HC.ui.toast(msg || 'You read for a while.', 'good'); } return act({ title: 'Read for an hour', mins: 60, effects: { fun: 4, stress: -6, energy: -4 }, skill: { intellect: 18 }, text: 'Buy skill books at Dog-Eared Books to learn something specific.' }); }
    if (f === 'coffee') return act({ title: tier >= 4 ? 'A proper espresso' : 'Fresh coffee', mins: 8, effects: { energy: 14 + tier * 2, hunger: 2 }, text: 'Cheaper than Drip Theory.' });
    if (f === 'stove') return cookUI();
    if (f === 'fridge') return fridgeUI();
    if (f === 'safe') return safeUI();
    if (f === 'display') return displayUI(ob);
  }
  function cookUI() {
    const foods = HC.inv.list((pr) => pr && (pr.cook || pr.eat)).concat((S().fridge[RE.curUnit()] || []).map((f) => ({ id: f.id, q: f.q, fridge: true })));
    if (!foods.length) return HC.ui.toast('Nothing to cook. Buy groceries.');
    HC.ui.choose('Cook', foods.map((it) => { const pr = prod(it.id); return { label: pr.name + (it.q > 1 ? ' ×' + it.q : ''), sub: (pr.cook ? 'Cook it (' + (pr.cook.mins || 20) + ' min)' : 'Eat as it is') + (it.fridge ? ' · from the fridge' : ''), onPick: () => { if (it.fridge) takeFridge(it.id, 1); else HC.inv.remove(it.uid, 1); if (pr.cook) { const lv = HC.player.level('cooking'); HC.time.skip(pr.cook.mins || 20); const e = Object.assign({ hunger: 35, fun: 4 }, pr.eat || {}); e.hunger = (e.hunger || 30) * (1.15 + lv * 0.03); e.fun = (e.fun || 0) + 3 + lv; HC.player.applyEffects(e); HC.player.addSkill('cooking', 14); HC.ui.toast('Home-cooked ' + pr.name + '.', 'good'); } else { HC.player.applyEffects(pr.eat); HC.ui.toast('You had ' + pr.name + '.'); } HC.audio && HC.audio.sfx('eat'); HC.bus.emit('ate', pr); } }; }));
  }
  function takeFridge(id, q) { const fr = S().fridge[RE.curUnit()] || [], i = fr.findIndex((f) => f.id === id); if (i < 0) return false; fr[i].q -= q; if (fr[i].q <= 0) fr.splice(i, 1); return true; }
  function fridgeUI() {
    const unit = RE.curUnit(); if (!unit) return cookUI();
    const fr = (S().fridge[unit] = S().fridge[unit] || []), cap = 24, used = fr.reduce((n, f) => n + f.q, 0);
    const inv = HC.inv.list((pr) => pr && (pr.eat || pr.cook));
    const ctl = HC.ui.modal({ title: 'Fridge', sub: used + ' / ' + cap + ' items · keeps your pockets free', size: 'wide', body: h('div.grid2', [
      h('div.col', [h('div.cap', 'In the fridge'), fr.length ? h('div.list', fr.map((f) => { const pr = prod(f.id); return h('div.li', [h('div.grow', [h('div.t', pr.name + (f.q > 1 ? ' ×' + f.q : '')), h('div.s', pr.cook ? 'Needs cooking' : 'Ready to eat')]), pr.cook ? null : h('button.btn.sm.pri', { onclick: () => { takeFridge(f.id, 1); HC.player.applyEffects(pr.eat); HC.audio && HC.audio.sfx('eat'); HC.bus.emit('ate', pr); ctl.close(); fridgeUI(); } }, 'Eat'), h('button.btn.sm', { onclick: () => { if (HC.inv.free() <= 0) return HC.ui.toast('Your pockets are full.', 'bad'); takeFridge(f.id, 1); HC.inv.add(f.id, 1, { silent: true }); ctl.close(); fridgeUI(); } }, 'Take')]); })) : h('div.empty', 'Empty. Groceries keep here.')]),
      h('div.col', [h('div.cap', 'In your pockets'), inv.length ? h('div.list', inv.map((it) => { const pr = prod(it.id); return h('div.li', [h('div.grow', [h('div.t', pr.name + (it.q > 1 ? ' ×' + it.q : ''))]), h('button.btn.sm', { onclick: () => { if (used >= cap) return HC.ui.toast('The fridge is full.', 'bad'); const ex = fr.find((f) => f.id === it.id); if (ex) ex.q++; else fr.push({ id: it.id, q: 1 }); HC.inv.remove(it.uid, 1); ctl.close(); fridgeUI(); } }, 'Put away')]); })) : h('div.empty', 'No food on you.')])]), buttons: [{ label: 'Cook something', onClick: () => cookUI() }, { label: 'Close', cls: 'pri' }] });
  }
  function safeUI() {
    const unit = RE.curUnit(); if (!unit) return; const s = S(), have = s.safe[unit] || 0, p = HC.state.player;
    HC.ui.choose('Safe', [{ label: 'Put cash in', sub: 'You are carrying ' + HC.money(p.cash), disabled: p.cash < 1, onPick: () => HC.ui.amount('Put in the safe', { max: Math.floor(p.cash) }, (n) => { p.cash -= n; s.safe[unit] = have + n; HC.ui.toast(HC.money(n) + ' locked away.', 'good'); }) }, { label: 'Take cash out', sub: HC.money(have) + ' inside', disabled: have < 1, onPick: () => HC.ui.amount('Take from the safe', { max: have }, (n) => { p.cash += n; s.safe[unit] = have - n; HC.ui.toast(HC.money(n) + ' in your pocket.', 'money'); }) }], { sub: 'Cash in a safe is out of reach of fines, pickpockets and the court.' });
  }
  /* collectibles on show */
  const showable = (pr, kind) => pr && !pr.furn && !pr.eat && (kind === 'sneaker_wall' ? pr.cat === 'shoes' : ['collectible', 'watch', 'jewelry', 'shoes', 'accessory'].includes(pr.cat));
  function displayUI(ob) {
    const it = ob.it; if (!it) return HC.ui.toast('A handsome piece. Buy one to show off your own things.');
    const cap = SHOWN[ob.k] || 1, show = (it.show = it.show || []), pl = HC.state.player;
    const pool = pl.inv.concat(pl.storage).filter((i) => showable(prod(i.id), ob.k) && !HC.inv.isWorn(i.uid));
    const again = () => { ctl.close(); const sp = pl; world.forget(sp.inside.b, sp.inside.f); world.enter(sp.inside.b, sp.inside.f, { instant: true, x: sp.x, y: sp.y }); const m = world.cur, nb = m.objs.find((o) => o.uid === ob.uid); if (nb) displayUI(nb); };
    const ctl = HC.ui.modal({ title: (HC.art.furnDefs[ob.k] || {}).label || 'Display', sub: show.length + ' of ' + cap + ' places filled' + (ob.k === 'sneaker_wall' ? ' · shoes only' : ''), size: 'wide', body: h('div.grid2', [
      h('div.col', [h('div.cap', 'On show'), show.length ? h('div.list', show.map((sh, i) => { const pr = prod(sh.id); return h('div.li', [HC.ui.itemIcon ? HC.ui.itemIcon(sh.id, 2) : null, h('div.grow', [h('div.t', pr.name), h('div.s', HC.money(HC.catalog.value ? HC.catalog.value(sh.id, sh.cond) : pr.price))]), h('button.btn.sm', { onclick: () => { show.splice(i, 1); HC.inv.add(sh.id, 1, { cond: sh.cond, silent: true }); again(); } }, 'Take down')]); })) : h('div.empty', 'Nothing on show yet.')]),
      h('div.col', [h('div.cap', 'Could go on show'), pool.length ? h('div.list', pool.slice(0, 40).map((i) => { const pr = prod(i.id); return h('div.li', [HC.ui.itemIcon ? HC.ui.itemIcon(i.id, 2) : null, h('div.grow', [h('div.t', pr.name), h('div.s', 'Prestige ' + (pr.prestige || 0))]), h('button.btn.sm.pri', { disabled: show.length >= cap, onclick: () => { show.push({ id: i.id, cond: i.cond == null ? 100 : i.cond }); HC.inv.remove(i.uid, 1); again(); } }, 'Display')]); })) : h('div.empty', ob.k === 'sneaker_wall' ? 'You own no sneakers to show.' : 'Watches, jewellery, sneakers and collectibles can go here.')])]), buttons: [{ label: 'Done', cls: 'pri' }] });
  }
  function drawShown(R, map) {
    if (!map.unit || !HC.art.itemIcon) return;
    for (const ob of map.objs) {
      const show = ob.it && ob.it.show; if (!show || !show.length) continue;
      const s = world.resolve(ob, 0), x0 = ob.x + ob.dx, y0 = ob.y + ob.dy, W = s.img.width, Hh = s.img.height, k = ob.k;
      R.addFn(ob.sy + 0.2, (g, cx, cy) => {
        show.forEach((sh, i) => {
          const ic = HC.art.itemIcon(sh.id); let x, y, sz = 8;
          if (k === 'pedestal') { x = x0 + W / 2 - 6; y = y0 + Hh - 28; sz = 12; }
          else if (k === 'sneaker_wall') { x = x0 + 3 + (i % 3) * 9; y = y0 + 6 + Math.floor(i / 3) * 10; }
          else if (k === 'trophy_shelf') { x = x0 + 3 + i * 10; y = y0 + 4; }
          else { x = x0 + 5 + (i % 2) * 13; y = y0 + 6 + Math.floor(i / 2) * 9; }
          g.drawImage(ic, Math.round(x - cx), Math.round(y - cy), sz, sz);
        });
      });
    }
  }

  /* ---------- build mode: place, move, rotate, store, paint ---------- */
  const build = { on: false, pick: null, moving: null, rot: 0, tray: null };
  RE.build = build;
  HC.bus.on('key', (k) => {
    if (k === 'build' && HC.game.started && !HC.ui.blocking()) { if (build.on) endBuild(); else if (RE.curUnit()) startBuild(); else if (HC.state.player.inside) HC.ui.toast('You can only decorate a place you rent or own.'); }
    if (build.on && k === 'reload') build.rot = (build.rot + 1) & 3;
    if (build.on && k === 'esc') { if (build.pick) cancelPick(); else endBuild(); }
  });
  window.addEventListener('keydown', (e) => { if (!build.on || HC.ui.pauseCount > 0) return; if (e.key === 'x' || e.key === 'X' || e.key === 'Delete' || e.key === 'Backspace') { storePick(); e.preventDefault(); } });
  function reenter() { const sp = HC.state.player; world.forget(sp.inside.b, sp.inside.f); world.enter(sp.inside.b, sp.inside.f, { instant: true, x: sp.x, y: sp.y }); HC.player.frozen = true; renderTray(); }
  function startBuild() { build.on = true; build.pick = null; build.moving = null; HC.player.frozen = true; renderTray(); HC.ui.toast('Decorating: pick a piece from the tray or click one in the room to move it. R rotates, X stores, B finishes.'); }
  function endBuild() { if (build.moving) cancelPick(); build.on = false; build.endedAt = performance.now(); build.pick = null; HC.player.frozen = false; if (build.tray) { build.tray.remove(); build.tray = null; } }
  function cancelPick() { if (build.moving) { (S().layouts[RE.curUnit()] = S().layouts[RE.curUnit()] || []).push(build.moving); build.moving = null; build.pick = null; reenter(); } else { build.pick = null; renderTray(); } }
  function storePick() {
    if (!build.moving) return; const it = build.moving;
    if (it.landlord) { HC.ui.toast('That belongs to the landlord. You can move it, not keep it.', 'bad'); return; }
    for (const sh of it.show || []) HC.inv.add(sh.id, 1, { cond: sh.cond, silent: true, toStorage: true });
    const st = HC.state.player.storage, ex = st.find((s2) => s2.id === it.pid && prod(it.pid).stack); if (ex) ex.q++; else st.push({ uid: HC.uid('i'), id: it.pid, q: 1, cond: 100 });
    build.moving = null; build.pick = null; HC.audio && HC.audio.sfx('click'); renderTray();
  }
  function styleUI(which) {
    const id = RE.curUnit(), st = (S().style[id] = S().style[id] || {}), tier = (world.SHELLS[prop(id).layout].w - 2) * (world.SHELLS[prop(id).layout].h - 4), fee = Math.round((which === 'wall' ? 0.9 : 2.2) * tier * cpi() / 5) * 5;
    const list = which === 'wall' ? PAINTS : FLOORS;
    HC.ui.choose(which === 'wall' ? 'Paint the walls' : 'Lay a new floor', list.map((o) => ({ label: o[0], right: o[1] ? HC.money(fee) : 'free', icon: h('span', { style: { width: '18px', height: '18px', borderRadius: '4px', background: (which === 'wall' ? o[1] : o[2]) || '#8a8478', border: '1px solid #3a3452', flex: 'none' } }), onPick: () => {
      if (o[1]) { const r = HC.bank.pay(fee, { desc: which === 'wall' ? 'Decorators — paint' : 'Flooring fitted', cat: 'housing' }); if (!r.ok) return HC.ui.toast('That costs ' + HC.money(fee) + '.', 'bad'); }
      if (which === 'wall') st.wallC = o[1]; else { st.floor = o[1]; st.floorC = o[2]; }
      reenter();
    } })), { sub: 'Priced by floor area.' });
  }
  function renderTray() {
    if (build.tray) build.tray.remove();
    const id = RE.curUnit(), items = HC.state.player.storage.filter((it) => { const pr = prod(it.id); return pr && pr.furn; }), sc = RE.homeScore(id);
    const pieces = items.length ? items.map((it) => { const pr = prod(it.id), s = HC.art.furn(pr.furn.kind, { c: pr.furn.c, c2: pr.furn.c2, tier: pr.furn.tier, v: pr.furn.v }); return h('button.btn.sm.bm-piece' + (build.pick === it ? '.pri' : ''), { title: pr.name, style: { flexDirection: 'column', height: '66px', minWidth: '0', padding: '4px' }, onclick: () => { if (build.moving) cancelPick(); build.pick = it; build.rot = 0; renderTray(); } }, [HC.icon(s.img, Math.max(1, Math.min(2, Math.floor(44 / Math.max(s.img.width, s.img.height))))), h('span.xs', { style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '68px' } }, pr.name.split(' ').slice(-2).join(' ') + (it.q > 1 ? ' ×' + it.q : ''))]); }) : [h('div.xs.mut', { style: { gridColumn: '1 / 3' } }, 'Nothing in storage. Flatpak, Nordhaus and Atelier Brume sell furniture.')];
    /* a column down the left edge so it never covers the room */
    build.tray = h('div', { style: { position: 'fixed', left: '12px', top: '92px', width: '170px', maxHeight: 'calc(100% - 200px)', display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px', background: 'rgba(21,18,31,.95)', border: '1px solid var(--line)', borderRadius: '10px', zIndex: 12 } }, [
      h('div.col', { style: { gap: '4px' } }, [h('div.cap', 'Decorating'), h('div', { style: { font: '600 15px var(--f-disp)' } }, RE.scoreLabel(sc)), h('div.xs.mut', 'home score ' + sc), h('div.row', [h('button.btn.sm.grow', { onclick: () => styleUI('wall') }, 'Walls'), h('button.btn.sm.grow', { onclick: () => styleUI('floor') }, 'Floor')])]),
      build.pick ? h('div.row.wrap', [h('button.btn.sm', { onclick: () => { build.rot = (build.rot + 1) & 3; } }, 'Rotate R'), build.moving ? h('button.btn.sm', { onclick: storePick }, 'Store X') : null, h('button.btn.sm.ghost', { onclick: cancelPick }, 'Cancel')]) : h('div.xs.mut', 'Click a piece in the room to move it.'),
      h('div.sep', { style: { margin: '0' } }),
      h('div.cap', 'In storage'),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', overflowY: 'auto', minHeight: '0' } }, pieces),
      h('button.btn.sm.pri', { onclick: endBuild }, 'Done (B)')
    ]);
    HC.ui.root().appendChild(build.tray);
  }
  function valid(map, pr, tx, ty, rot) {
    const f = fp(pr.furn.kind, rot), b = map.build, w = f.w, d = f.d;
    if (f.fd.wall) return tx >= b.x0 && tx + w - 1 <= b.x1 && map.tile[2 * map.W + tx] === world.IT.WALL && !map.objs.some((o) => o.wall && o.tx < tx + w && o.tx + (HC.art.furnDefs[o.k].w || 1) > tx);
    if (tx < b.x0 || ty < b.y0 || tx + w - 1 > b.x1 || ty + d - 1 > b.y1) return false;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (map.solid[(ty + j) * map.W + tx + i]) return false;
    if (f.fd.flat) return true;
    if (ty + d - 1 >= map.H - 2 && Math.abs(tx + w / 2 - map.entry.x / T) < 1.5) return false;
    return !world.blocked(map, tx * T + 2, ty * T + 3, w * T - 4, d * T - 5);
  }
  HC.bus.on('click', () => {
    if (!build.on) return; const map = world.cur, id = RE.curUnit(); if (!id) return endBuild();
    const I = HC.input.mouse, tx = Math.floor(I.wx / T), ty = Math.floor(I.wy / T), lay = (S().layouts[id] = S().layouts[id] || []), st = HC.state.player.storage;
    if (build.pick) {
      const pid = build.moving ? build.moving.pid : build.pick.id, pr = prod(pid); if (!valid(map, pr, tx, ty, build.rot)) { HC.audio && HC.audio.sfx('error'); return; }
      if (build.moving) { const it = build.moving; it.tx = tx; it.ty = ty; it.rot = build.rot; lay.push(it); build.moving = null; build.pick = null; }
      else { lay.push({ uid: HC.uid('f'), pid, tx, ty, rot: build.rot }); build.pick.q--; if (build.pick.q <= 0) { st.splice(st.indexOf(build.pick), 1); build.pick = null; } }
      HC.audio && HC.audio.sfx('click'); reenter();
    } else {
      /* pick a placed piece up to move it (topmost first) */
      const hits = map.objs.filter((o) => o.uid && !o.fixed && (() => { const s = world.resolve(o, 0); return I.wx >= o.x && I.wx < o.x + s.w * T && I.wy >= o.y + o.dy && I.wy < o.y + Math.max(s.d, 1) * T; })());
      const hit = hits.sort((a, b) => (HC.art.furnDefs[a.k].flat ? 1 : 0) - (HC.art.furnDefs[b.k].flat ? 1 : 0))[0]; if (!hit) return;
      const i = lay.findIndex((l) => l.uid === hit.uid); if (i < 0) return;
      build.moving = lay.splice(i, 1)[0]; build.pick = { id: build.moving.pid, q: 1 }; build.rot = build.moving.rot || 0; HC.audio && HC.audio.sfx('click'); reenter();
    }
  });
  function drawBuild(R, map) {
    if (!build.on || !map.build) return;
    const b = map.build, tx = Math.floor(HC.input.mouse.wx / T), ty = Math.floor(HC.input.mouse.wy / T);
    R.over((g, cx, cy) => {
      g.fillStyle = 'rgba(63,224,232,0.10)'; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (!map.solid[y * map.W + x]) g.fillRect(x * T - cx + 1, y * T - cy + 1, T - 1, T - 1);
      if (!build.pick) return; const pr = prod(build.pick.id), f = pr.furn, s = HC.art.furn(f.kind, { c: f.c, c2: f.c2, tier: f.tier, v: f.v, rot: build.rot }), ok = valid(map, pr, tx, ty, build.rot), wall = s.def.wall;
      g.globalAlpha = 0.75; g.drawImage(s.img, tx * T - cx, wall ? 3 * T - s.img.height - 3 - cy : ty * T + s.d * T - s.img.height - cy); g.globalAlpha = 1;
      g.fillStyle = ok ? 'rgba(98,214,140,0.35)' : 'rgba(255,100,100,0.4)'; g.fillRect(tx * T - cx, (wall ? 2 : ty) * T - cy, s.w * T, (wall ? 1 : s.d) * T);
    });
  }

  /* ---------- phone app ---------- */
  HC.phone.register({
    id: 'homes', name: 'Nestwork', icon: 'home', color: '#2f8a6a', order: 34,
    badge() { return RE.homeless() ? 1 : 0; },
    render(v, ctx) {
      const s = S(), mine = RE.owned().concat(RE.rented()), home = RE.home();
      v.appendChild(h('div.cap', 'Your places'));
      if (s.hotel && HC.time.day < s.hotel.until) v.appendChild(h('div.card', [h('div.t', D.buildings[s.hotel.b].name), h('div.s.mut.sm', 'Room paid through ' + HC.time.date(s.hotel.until))]));
      if (!home) v.appendChild(h('div.card.hl', 'You have nowhere to sleep tonight.'));
      for (const id of mine) {
        const p = prop(id), own = !!s.owned[id], o = s.owned[id], b = world.city.bById[p.b], l = own && o.let, sc = RE.homeScore(id), isHome = home && home.id === id;
        const btns = [h('button.btn.sm', { onclick: () => { HC.state.player.waypoint = { x: b.door.tx * 16 + 8, y: b.door.ty * 16, label: p.name }; HC.ui.toast('Waypoint set.'); } }, 'Locate')];
        if (!l && !isHome) btns.push(h('button.btn.sm', { onclick: () => { RE.setHome(id); ctx.refresh(); } }, 'Make home'));
        if (own && !l) btns.push(h('button.btn.sm.good', { onclick: () => HC.ui.choose('Let out ' + p.name, [[0.9, 'Below market', 'fills quickly'], [1, 'Market rate', ''], [1.15, 'Above market', 'may sit empty']].map((a) => ({ label: a[1] + ' — ' + HC.money(Math.round(RE.rentOf(id) * a[0])) + '/wk', sub: a[2], onPick: () => HC.ui.choose('Who looks after it?', [{ label: 'I will', sub: 'Keep all the rent; you field the calls', onPick: () => { RE.letOut(id, a[0], false); ctx.refresh(); } }, { label: 'Havenrow Lettings', sub: '10% of the rent; far fewer late weeks', onPick: () => { RE.letOut(id, a[0], true); ctx.refresh(); } }]) })), { sub: 'A furnished place (score 45+) lets for 10% more. You cannot use it while it is let.' }) }, 'Let out'));
        if (l) btns.push(h('button.btn.sm.ghost', { onclick: () => HC.ui.confirm('End the tenancy?', l.tenant ? l.tenant + ' will move out.' : 'It comes off the market.', () => { RE.endLet(id); ctx.refresh(); }, 'End it') }, l.tenant ? 'End tenancy' : 'Take off market'));
        btns.push(own ? h('button.btn.sm.bad', { onclick: () => HC.ui.confirm('Sell ' + p.name + '?', 'You will receive about ' + HC.money(Math.round(RE.value(id) * 0.94)) + ' after fees.', () => { RE.sell(id); ctx.refresh(); }, 'Sell') }, 'Sell') : h('button.btn.sm.ghost', { onclick: () => HC.ui.confirm('End the lease?', 'Your furniture goes to storage.', () => { RE.leave(id); ctx.refresh(); }, 'End lease') }, 'End lease'));
        v.appendChild(h('div.card', [h('div.row.sb', [h('div.t', p.name), h('div.row', [isHome ? h('span.pill.acc', 'Home') : null, h('span.pill' + (own ? '.good' : '.cy'), own ? 'Owned' : 'Rented')])]),
          h('div.sm.mut', own ? 'Value ' + HC.money(RE.value(id)) + (l ? (l.tenant ? ' · let to ' + l.tenant + ' at ' + HC.money(letRent(id)) + '/wk' : ' · looking for a tenant') : '') : HC.money(RE.rentOf(id)) + ' per week' + (s.rented[id].late ? ' · ' + s.rented[id].late + ' late' : '')),
          h('div.xs.mut', KIND[p.layout] + ' · ' + RE.scoreLabel(sc) + ' (' + sc + ')' + (l && l.total ? ' · ' + HC.money(l.total) + ' collected' : '')), h('div.row.wrap', btns)]));
      }
      v.appendChild(h('div.cap', { style: { marginTop: '6px' } }, 'On the market'));
      const ids = RE.listings().sort((a, b) => (prop(a).baseRent || 1e5) - (prop(b).baseRent || 1e5));
      v.appendChild(h('div.list', ids.map((id) => { const p = prop(id); return h('div.li.click', { onclick: () => listingUI(id) }, [h('div.grow', [h('div.t', p.name), h('div.s', D.districts[D.buildings[p.b].district].name + ' · ' + KIND[p.layout])]), h('div.num.sm.right', [p.baseRent ? h('div', HC.money(RE.rentOf(id)) + '/wk') : null, p.basePrice ? h('div.mut', HC.money(RE.value(id), 'short')) : null])]); })));
    }
  });
})();
