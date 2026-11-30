/* HYPERCITY — housing: hotel stays, renting, buying, home interiors, sleeping, furniture placement (build mode).
   state.re = { hotel:{b, until(day)}, rented:{id:{late}}, owned:{id:{paid, day}}, home:id|null, layouts:{id:[{uid, pid, tx, ty, rot}]} } */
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
    faro: ['faro', '', 'Casa del Faro', 'mansion', 0, 9500000], obsidian: ['obsidian', '', 'The Obsidian', 'mansion', 0, 32000000], solenne: ['solenne', '', 'Villa Solenne', 'mansion', 0, 18000000], hawthorne: ['hawthorne', '', 'Hawthorne Manor', 'mansion', 0, 4800000], sterling: ['sterling', '', 'Sterling Estate', 'mansion', 0, 65000000] };
  D.properties = {};
  for (const id in P) { const a = P[id]; D.properties[id] = { id, b: a[0], unit: a[1], name: a[2], layout: a[3], baseRent: a[4], basePrice: a[5] }; }
  const S = () => HC.state.re, prop = (id) => D.properties[id];
  const idx = (p) => (HC.econ && HC.econ.prop && HC.econ.prop[D.buildings[p.b].district]) || 1;
  RE.rentOf = (id) => Math.round(prop(id).baseRent * (0.6 + 0.4 * idx(prop(id))) * ((HC.econ && HC.econ.cpi) || 1) / 5) * 5;
  RE.value = (id) => Math.round(prop(id).basePrice * idx(prop(id)) / 500) * 500;
  RE.holds = (id) => !!(S().rented[id] || S().owned[id]);
  RE.owned = () => Object.keys(S().owned); RE.rented = () => Object.keys(S().rented);
  RE.hotelOk = (b) => { const ht = S().hotel; return !!ht && ht.b === b && HC.time.day < ht.until; };
  RE.homeless = () => !RE.owned().length && !RE.rented().length && !(S().hotel && HC.time.day < S().hotel.until);
  RE.atHome = function () { const ins = HC.state.player.inside; if (!ins || !ins.f) return false; if (ins.f === 'room') return RE.hotelOk(ins.b); const id = ins.f.split(':')[1]; return RE.holds(id); };
  RE.curUnit = function () { const ins = HC.state.player.inside; return ins && ins.f && ins.f.indexOf('unit:') === 0 && RE.holds(ins.f.slice(5)) ? ins.f.slice(5) : null; };
  RE.listings = () => Object.keys(D.properties).filter((id) => !RE.holds(id) && !(HC.npc && HC.npc.homeOwner && HC.npc.homeOwner(prop(id).b)) && !['hawthorne', 'solenne', 'sterling'].includes(id));

  HC.reg({
    id: 'realestate',
    newGame(st) { st.re = { hotel: { b: 'starlite', until: 3 }, rented: {}, owned: {}, home: null, layouts: {} }; },
    onLoad(st) {
      if (!st.re) st.re = { hotel: null, rented: {}, owned: {}, home: null, layouts: {} };
      if (HC.finance) { HC.finance.assets.push({ id: 'property', label: 'Property', value: () => RE.owned().reduce((n, id) => n + RE.value(id), 0) }); HC.finance.recurring.push({ id: 'rent', label: 'Rent', sub: 'weekly', amount: () => RE.rented().reduce((n, id) => n + RE.rentOf(id), 0), nextDay: () => (HC.time.week + 1) * 7 }); }
    },
    draw(R, map) { drawBuild(R, map); }
  });
  HC.bus.on('week', () => {
    const s = S();
    for (const id of RE.rented()) {
      const r = HC.bank.bill(RE.rentOf(id), { desc: 'Rent — ' + prop(id).name, cat: 'housing' });
      if (r && r.ok === false || r && r.shortfall > 0) { s.rented[id].late = (s.rented[id].late || 0) + 1; HC.notify({ app: 'homes', title: 'Rent overdue', body: prop(id).name + ': ' + s.rented[id].late + ' week(s) late. Three and you are out.', kind: 'bad' }); if (s.rented[id].late >= 3) evict(id); } else s.rented[id].late = 0;
    }
    for (const id of RE.owned()) HC.bank.bill(Math.round(RE.value(id) * 0.0006), { desc: 'Property tax + upkeep — ' + prop(id).name, cat: 'tax' });
  });
  HC.bus.on('day', (d) => { const ht = S().hotel; if (ht && d === ht.until) HC.notify({ app: 'homes', title: D.buildings[ht.b].name, body: 'Your room is paid through this morning. Extend at the front desk or find a place.', kind: 'bad' }); });
  HC.bus.on('repo', (r) => { if (r && r.type === 'property' && S().owned[r.id]) { delete S().owned[r.id]; HC.ui.toast('The bank has foreclosed on ' + prop(r.id).name + '.', 'bad'); } });
  function evict(id) { const s = S(); delete s.rented[id]; const p = HC.state.player; for (const it of s.layouts[id] || []) p.storage.push({ uid: it.uid, id: it.pid, q: 1, cond: 90 }); delete s.layouts[id]; world.forget(prop(id).b, 'unit:' + id); HC.ui.toast('You have been evicted from ' + prop(id).name + '.', 'bad'); HC.bus.emit('evicted', id); if (RE.curUnit() === id) world.exit({ street: true }); }

  /* ---------- interiors ---------- */
  world.floorBuilders.unit = function (def, floor) {
    const id = floor.slice(5), p = prop(id); if (!p) return null;
    const m = world.homeShell(p.layout, p.name);
    for (const it of S().layouts[id] || []) {
      const pr = HC.inv.product(it.pid); if (!pr || !pr.furn) continue; const f = pr.furn, fd = HC.art.furnDefs[f.kind]; if (!fd) continue;
      m.objs.push({ src: 'furn', k: f.kind, tx: it.tx, ty: it.ty, x: it.tx * T, y: (fd.wall ? 3 : it.ty) * T, wall: !!fd.wall, o: { c: f.c, c2: f.c2, tier: f.tier, v: f.v, rot: it.rot || 0 }, uid: it.uid, pid: it.pid, func: f.func });
    }
    m.rects = []; m.rb = m.rb.map(() => []); m.ob = m.ob.map(() => []); world.indexObjs(m);
    const hr = HC.time.hour, dark = hr >= 19 || hr < 6, lamps = m.objs.filter((o) => /lamp|tv|fireplace|neon|gaming|aquarium/.test(o.k)).length;
    m.env = { amb: dark ? (lamps ? '#b8a8c8' : '#6a6a98') : '#ffffff', nf: dark ? 0.8 : 0, wet: 0, rain: 0, fog: 0, cloud: 0, snow: 0, wind: 0 };
    m.unit = id; m.amb = 'home'; return m;
  };
  world.floorBuilders.room = function (def) {
    const lux = def.tier >= 4, m = world.homeShell(lux ? '1br' : 'motel', def.name + ' — your room');
    const add = (k, tx, ty, o, func) => m.objs.push({ src: 'furn', k, tx, ty, x: tx * T, y: ty * T, o: Object.assign({ tier: lux ? 5 : def.tier <= 2 ? 1 : 3 }, o || {}), fixed: true, func });
    add(lux ? 'bed_king' : 'bed_single', 1, 4, {}, 'bed'); add('nightstand', lux ? 4 : 2, 4); add(lux ? 'tv' : 'tv_small', lux ? 6 : 4, 3, {}, 'tv'); if (lux) { add('sofa', 5, 7, { c: '#7a2e3a' }, 'seat'); add('lamp_floor', 8, 4); add('plant_tall', 1, 7); }
    m.rects = []; m.rb = m.rb.map(() => []); m.ob = m.ob.map(() => []); world.indexObjs(m); m.amb = 'home';
    const hr = HC.time.hour; if (hr >= 19 || hr < 6) m.env = Object.assign({}, m.env, { amb: '#a898b8', nf: 0.7 });
    return m;
  };
  world.doorRules.push(function (def, b) {
    if (def.kind !== 'house' && def.kind !== 'mansion') return;
    const id = def.prop;
    if (id && RE.holds(id)) { world.enter(def.id, 'unit:' + id); return 'handled'; }
    if (id && RE.listings().includes(id)) { listingUI(id); return 'handled'; }
    HC.ui.toast('Private residence. Nobody answers the intercom.'); return 'handled';
  });
  HC.act.elevator = function (s) {
    const def = D.buildings[s.b], opts = [];
    if (def.floors) for (const f of def.floors) opts.push({ label: f.name, sub: 'Floor ' + f.n, onPick: () => world.enter(s.b, f.id) });
    if (def.kind === 'hotel' || def.kind === 'motel') opts.push(RE.hotelOk(s.b) ? { label: 'Your room', sub: 'Paid through ' + HC.time.date(S().hotel.until), onPick: () => world.enter(s.b, 'room') } : { label: 'Guest rooms', sub: 'Check in at the front desk first', disabled: true });
    for (const id of def.units || []) opts.push(RE.holds(id) ? { label: prop(id).name, sub: S().owned[id] ? 'You own this' : 'Your rental', onPick: () => world.enter(s.b, 'unit:' + id) } : { label: 'Unit ' + prop(id).unit, sub: RE.listings().includes(id) ? 'Vacant — ask the landlord board or Nestwork' : 'Occupied', disabled: true });
    if (!opts.length) { HC.ui.toast('The lift is out of order.'); return; }
    HC.ui.choose(def.name, opts); HC.audio && HC.audio.sfx('elevator_ding');
  };
  HC.svc.hoteldesk = function (s) {
    const def = D.buildings[s.b], rate = Math.round((def.rate || 60) * ((HC.econ && HC.econ.cpi) || 1)), ok = RE.hotelOk(s.b);
    const stay = (n) => { const cost = Math.round(rate * n * (n >= 7 ? 0.85 : 1)); const r = HC.bank.pay(cost, { desc: def.name + ' — ' + n + ' night(s)', cat: 'housing' }); if (!r.ok) { HC.ui.toast('You cannot cover ' + HC.money(cost) + '.', 'bad'); return; } const st = S(); st.hotel = { b: s.b, until: Math.max(HC.time.day, ok ? st.hotel.until : HC.time.day) + n }; HC.ui.toast('Room booked through ' + HC.time.date(st.hotel.until) + '.', 'good'); HC.bus.emit('newHome', { name: def.name, district: def.district, kind: 'hotel' }); };
    HC.ui.choose(def.name + ' — front desk', [{ label: 'One night', right: HC.money(rate), onPick: () => stay(1) }, { label: 'Three nights', right: HC.money(rate * 3), onPick: () => stay(3) }, { label: 'A week', sub: '15% off', right: HC.money(Math.round(rate * 7 * 0.85)), onPick: () => stay(7) }], { sub: ok ? 'Your room is paid through ' + HC.time.date(S().hotel.until) + '. Take the lift.' : 'No current booking.' });
  };

  /* ---------- listings ---------- */
  function listingUI(id) {
    const p = prop(id), def = D.buildings[p.b], rent = p.baseRent ? RE.rentOf(id) : 0, price = p.basePrice ? RE.value(id) : 0, dn = D.districts[def.district];
    const btn = [];
    if (rent) btn.push({ label: 'Rent — ' + HC.money(rent) + '/wk', cls: 'pri', onClick: () => RE.rent(id) });
    if (price) btn.push({ label: 'Buy — ' + HC.money(price, 'short'), cls: 'good', onClick: () => RE.buy(id) });
    HC.ui.modal({ title: p.name, sub: dn.name + ' · ' + ({ share: 'Shared room', studio: 'Studio', '1br': 'One bedroom', '2br': 'Two bedroom', loft: 'Loft', lux: 'Luxury apartment', penthouse: 'Penthouse', house: 'Cottage', mansion: 'Mansion' }[p.layout]), body: [h('div.sm.mut', dn.blurb), rent ? h('div.kv', [h('span', 'Weekly rent'), h('span', HC.money(rent))]) : null, rent ? h('div.kv', [h('span', 'Move-in (deposit + first week)'), h('span', HC.money(rent * 3))]) : null, price ? h('div.kv', [h('span', 'Asking price'), h('span', HC.money(price))]) : null, price ? h('div.kv', [h('span', 'Tax + upkeep per week'), h('span', HC.money(Math.round(price * 0.0006)))]) : null, h('div.kv', [h('span', 'Rooms'), h('span', world.SHELLS[p.layout].w - 2 + ' × ' + (world.SHELLS[p.layout].h - 4) + ' tiles')])], buttons: btn.concat([{ label: 'Close', cls: 'ghost' }]) });
  }
  RE.listingUI = listingUI;
  RE.rent = function (id) {
    const rent = RE.rentOf(id), cost = rent * 3, r = HC.bank.pay(cost, { desc: 'Deposit + first week — ' + prop(id).name, cat: 'housing' });
    if (!r.ok) { HC.ui.toast('Move-in costs ' + HC.money(cost) + '. You are short.', 'bad'); return false; }
    S().rented[id] = { late: 0, since: HC.time.day }; S().home = id; HC.ui.toast('Keys in hand: ' + prop(id).name + '.', 'good'); HC.bus.emit('newHome', { id, name: prop(id).name, district: D.buildings[prop(id).b].district, kind: prop(id).layout }); return true;
  };
  RE.buy = function (id) {
    const price = RE.value(id), p = prop(id);
    HC.bank.checkoutUI({ title: 'Purchase — ' + p.name, lines: [{ name: p.name, price, q: 1 }, { name: 'Closing costs (2%)', price: Math.round(price * 0.02), q: 1 }], total: Math.round(price * 1.02), cat: 'housing', allowFinance: { kind: 'mortgage', collateral: { type: 'property', id }, minDown: 0.15 },
      onPaid: () => { const s = S(); delete s.rented[id]; s.owned[id] = { paid: price, day: HC.time.day }; s.home = id; HC.ui.toast('It is yours: ' + p.name + '.', 'good'); HC.bus.emit('propertyBought', { id, price, kind: p.layout }); HC.bus.emit('newHome', { id, name: p.name, district: D.buildings[p.b].district, kind: p.layout }); } });
  };
  RE.sell = function (id) { const s = S(); if (!s.owned[id]) return; const gross = Math.round(RE.value(id) * 0.94); if (HC.bank.settleSale) HC.bank.settleSale('property', id, gross); else HC.bank.earn(gross, { desc: 'Sale — ' + prop(id).name, cat: 'sale', to: 'bank' }); evictOwned(id); HC.ui.toast('Sold ' + prop(id).name + ' for ' + HC.money(gross) + '.', 'money'); HC.bus.emit('propertySold', { id, price: gross }); };
  function evictOwned(id) { const s = S(); delete s.owned[id]; for (const it of s.layouts[id] || []) HC.state.player.storage.push({ uid: it.uid, id: it.pid, q: 1, cond: 90 }); delete s.layouts[id]; world.forget(prop(id).b, 'unit:' + id); }
  RE.leave = function (id) { const s = S(); if (!s.rented[id]) return; delete s.rented[id]; for (const it of s.layouts[id] || []) HC.state.player.storage.push({ uid: it.uid, id: it.pid, q: 1, cond: 90 }); delete s.layouts[id]; world.forget(prop(id).b, 'unit:' + id); HC.bank.earn(RE.rentOf(id), { desc: 'Deposit returned — ' + prop(id).name, cat: 'other', to: 'bank' }); HC.ui.toast('Lease ended. Half your deposit came back.'); };
  function browse() {
    const ids = RE.listings().sort((a, b) => (prop(a).baseRent || 1e5) - (prop(b).baseRent || 1e5));
    HC.ui.modal({ title: 'Homes in Port Verity', size: 'wide', body: h('div.list', ids.map((id) => { const p = prop(id); return h('div.li.click', { onclick: () => listingUI(id) }, [h('div.grow', [h('div.t', p.name), h('div.s', D.districts[D.buildings[p.b].district].name + ' · ' + p.layout)]), h('div.num.sm.right', [p.baseRent ? h('div', HC.money(RE.rentOf(id)) + '/wk') : null, p.basePrice ? h('div.mut', HC.money(RE.value(id), 'short')) : null])]); })) });
  }
  HC.svc.realtor = browse; HC.svc.landlord = browse; HC.svc.city_records = browse;

  /* ---------- living at home ---------- */
  RE.sleep = function (comfort) {
    const n = HC.state.player.needs, q = HC.clamp(comfort || 0.6, 0.35, 1.2), hrs = HC.clamp(Math.ceil((100 - n.energy) / 11), 3, 10);
    HC.player.sleeping = true; HC.player.frozen = true;
    const veil = h('div', { style: { position: 'fixed', inset: '0', background: '#0d0b16', opacity: '0', transition: 'opacity .5s', zIndex: 25, display: 'grid', placeItems: 'center', font: '600 20px var(--f-disp)', color: '#efe8d8' } }, 'Sleeping…'); document.body.appendChild(veil); requestAnimationFrame(() => (veil.style.opacity = '1'));
    setTimeout(() => {
      HC.time.skip(hrs * 60); n.energy = HC.clamp(n.energy + hrs * 12.5 * q, 0, 100); n.stress = Math.max(0, n.stress - hrs * 3 * q); n.health = Math.min(100, n.health + hrs * 1.5);
      HC.player.sleeping = false; HC.player.frozen = false; veil.style.opacity = '0'; setTimeout(() => veil.remove(), 500);
      HC.ui.toast('You slept ' + hrs + ' hours' + (q < 0.5 ? ' — badly.' : q > 0.95 ? ' like royalty.' : '.'), 'good'); HC.bus.emit('slept', { hours: hrs, quality: q }); HC.game.save(true);
      const ins = HC.state.player.inside; if (ins) { const sp = HC.state.player; world.forget(ins.b, ins.f); world.enter(ins.b, ins.f, { instant: true, x: sp.x, y: sp.y }); }
    }, 700);
  };
  HC.interactors.push(function (map, px, py) {
    if (!map.home || build.on || !RE.atHome()) return null;
    let best = null, bd = 30;
    for (const ob of map.objs) { if (!ob.func) continue; const s = world.resolve(ob, 0), cx = ob.x + s.w * 8, cy = ob.y + s.d * 16; const d = Math.hypot(cx - px, cy - py); if (d < bd) { bd = d; best = ob; } }
    if (!best) return null;
    const s = world.resolve(best, 0), f = best.func, tier = best.o.tier || 1;
    const lab = { bed: 'Sleep', wash: 'Wash up', tv: 'Watch TV', console: 'Play', pc: 'Use computer', fridge: 'Open fridge', stove: 'Cook', wardrobe: 'Change clothes', seat: 'Sit and rest', game: 'Play', music: 'Listen', instrument: 'Play', relax: 'Soak', gym: 'Work out', books: 'Read', coffee: 'Make coffee', display: 'Admire', safe: 'Safe' }[f];
    if (!lab) return null;
    return { x: best.x + s.w * 8, y: best.y + s.d * 16, r: 30, label: lab, verb: lab, go: () => useFurn(f, tier, best) };
  });
  function act(title, mins, eff) { HC.time.skip(mins); HC.player.applyEffects(eff); HC.ui.toast(title, 'good'); }
  function useFurn(f, tier, ob) {
    const P = HC.player;
    if (f === 'bed') return RE.sleep(0.4 + tier * 0.14);
    if (f === 'wash') { HC.audio && HC.audio.sfx('splash'); return act('Clean again.', 20, { hygiene: 100, stress: -4 }); }
    if (f === 'tv' || f === 'console' || f === 'game' || f === 'music' || f === 'instrument') return act(f === 'tv' ? 'You watched an hour of VNN 6.' : 'An hour well spent.', 60, { fun: 10 + tier * 5, stress: -(4 + tier * 2), energy: -3 });
    if (f === 'seat' || f === 'relax') return act('You put your feet up.', 30, { energy: 4 + tier, stress: -(4 + tier * 2), fun: f === 'relax' ? 12 : 2 });
    if (f === 'pc') return HC.phone.show(true);
    if (f === 'wardrobe') return HC.ui.inventory && HC.ui.inventory({ tab: 'wear' });
    if (f === 'gym') { P.addSkill('fitness', 25); return act('Home workout done.', 45, { energy: -18, stress: -8, hunger: -8, hygiene: -12 }); }
    if (f === 'books') { P.addSkill('intellect', 18); return act('You read for an hour.', 60, { fun: 4, stress: -5, energy: -4 }); }
    if (f === 'coffee') return act('Fresh coffee.', 10, { energy: 14 + tier * 2, hunger: 2 });
    if (f === 'fridge' || f === 'stove') { const foods = HC.inv.list((pr) => pr && (pr.eat || pr.cook)); if (!foods.length) return HC.ui.toast('Nothing to eat. Buy groceries.'); return HC.ui.choose(f === 'stove' ? 'Cook' : 'Eat', foods.map((it) => { const pr = HC.inv.product(it.id); return { label: pr.name + (it.q > 1 ? ' ×' + it.q : ''), sub: pr.cook ? 'Cook it (' + (pr.cook.mins || 20) + ' min)' : 'Eat', onPick: () => { if (pr.cook) { HC.time.skip(pr.cook.mins || 20); P.applyEffects(pr.eat || { hunger: 35, fun: 4 }); P.addSkill('cooking', 12); HC.inv.remove(it.uid, 1); HC.ui.toast('Home-cooked ' + pr.name + '.', 'good'); HC.bus.emit('ate', pr); } else HC.ui.toast(HC.inv.use(it.uid) || ''); } }; })); }
    if (f === 'display' || f === 'safe') return act('You take a moment to admire what you own.', 5, { fun: 3 + tier, stress: -2 });
  }

  /* ---------- build mode ---------- */
  const build = { on: false, pick: null, rot: 0, tray: null };
  RE.build = build;
  HC.bus.on('key', (k) => { if (k === 'build' && HC.game.started && !HC.ui.blocking()) { if (build.on) endBuild(); else if (RE.curUnit()) startBuild(); else if (HC.state.player.inside) HC.ui.toast('You can only decorate a place you rent or own.'); } if (build.on && k === 'reload') build.rot = (build.rot + 1) & 3; if (build.on && k === 'esc') { if (build.pick) build.pick = null; else endBuild(); } });
  function startBuild() { build.on = true; build.pick = null; HC.player.frozen = true; renderTray(); HC.ui.toast('Decorating: pick a piece below, click to place, R to rotate, click a placed piece to store it, B to finish.'); }
  function endBuild() { build.on = false; build.pick = null; HC.player.frozen = false; if (build.tray) { build.tray.remove(); build.tray = null; } }
  function renderTray() {
    if (build.tray) build.tray.remove();
    const items = HC.state.player.storage.filter((it) => { const pr = HC.inv.product(it.id); return pr && pr.furn; });
    build.tray = h('div', { style: { position: 'fixed', left: '50%', bottom: '64px', transform: 'translateX(-50%)', maxWidth: '86vw', display: 'flex', gap: '6px', padding: '8px', background: 'rgba(21,18,31,.94)', border: '1px solid var(--line)', borderRadius: '10px', overflowX: 'auto', zIndex: 12 } },
      items.length ? items.map((it) => { const pr = HC.inv.product(it.id), s = HC.art.furn(pr.furn.kind, { c: pr.furn.c, c2: pr.furn.c2, tier: pr.furn.tier, v: pr.furn.v }); return h('button.btn.sm' + (build.pick && build.pick.uid === it.uid ? '.pri' : ''), { title: pr.name, style: { flexDirection: 'column', height: '70px', minWidth: '70px' }, onclick: () => { build.pick = it; build.rot = 0; renderTray(); } }, [HC.icon(s.img, Math.max(1, Math.min(2, Math.floor(44 / Math.max(s.img.width, s.img.height))))), h('span.xs', pr.name.slice(0, 12) + (it.q > 1 ? ' ×' + it.q : ''))]); }) : h('div.sm.mut', { style: { padding: '8px 14px' } }, 'No furniture in storage. Buy some at Flatpak, Nordhaus or Atelier Brume.'));
    HC.ui.root().appendChild(build.tray);
  }
  function footprint(pr, rot) { const fd = HC.art.furnDefs[pr.furn.kind]; let w = fd.w || 1, d = fd.d || 1; if (fd.rot && (rot === 1 || rot === 2)) { const t = w; w = d; d = t; } return { w, d, fd }; }
  function valid(map, pr, tx, ty, rot) {
    const { w, d, fd } = footprint(pr, rot), b = map.build;
    if (fd.wall) return tx >= b.x0 && tx + w - 1 <= b.x1 && !map.objs.some((o) => o.wall && o.tx < tx + w && o.tx + (HC.art.furnDefs[o.k].w || 1) > tx);
    if (tx < b.x0 || ty < b.y0 || tx + w - 1 > b.x1 || ty + d - 1 > b.y1) return false;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (map.solid[(ty + j) * map.W + tx + i]) return false;
    if (fd.flat) return true;
    if (ty + d - 1 >= map.H - 2 && Math.abs(tx + w / 2 - map.entry.x / T) < 1.5) return false;
    return !world.blocked(map, tx * T + 2, ty * T + 3, w * T - 4, d * T - 5);
  }
  HC.bus.on('click', (e) => {
    if (!build.on) return; const map = world.cur, id = RE.curUnit(); if (!id) return endBuild();
    const tx = Math.floor(HC.input.mouse.wx / T), ty = Math.floor(HC.input.mouse.wy / T), lay = (S().layouts[id] = S().layouts[id] || []), st = HC.state.player.storage, sp = HC.state.player;
    if (build.pick) {
      const pr = HC.inv.product(build.pick.id); if (!valid(map, pr, tx, ty, build.rot)) { HC.audio && HC.audio.sfx('error'); return; }
      lay.push({ uid: HC.uid('f'), pid: build.pick.id, tx, ty, rot: build.rot }); build.pick.q--; if (build.pick.q <= 0) { st.splice(st.indexOf(build.pick), 1); build.pick = null; }
      HC.audio && HC.audio.sfx('click');
    } else {
      const hit = map.objs.find((o) => o.uid && !o.fixed && (() => { const s = world.resolve(o, 0); return HC.input.mouse.wx >= o.x && HC.input.mouse.wx < o.x + s.w * T && HC.input.mouse.wy >= o.y + o.dy && HC.input.mouse.wy < o.y + Math.max(s.d, 1) * T; })());
      if (!hit) return; const i = lay.findIndex((l) => l.uid === hit.uid); if (i < 0) return; lay.splice(i, 1);
      const ex = st.find((s2) => s2.id === hit.pid && HC.inv.product(hit.pid).stack); if (ex) ex.q++; else st.push({ uid: HC.uid('i'), id: hit.pid, q: 1, cond: 100 });
      HC.audio && HC.audio.sfx('click');
    }
    world.forget(sp.inside.b, sp.inside.f); world.enter(sp.inside.b, sp.inside.f, { instant: true, x: sp.x, y: sp.y }); HC.player.frozen = true; renderTray();
  });
  function drawBuild(R, map) {
    if (!build.on || !map.build) return;
    const b = map.build, tx = Math.floor(HC.input.mouse.wx / T), ty = Math.floor(HC.input.mouse.wy / T);
    R.over((g, cx, cy) => {
      g.fillStyle = 'rgba(63,224,232,0.10)'; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (!map.solid[y * map.W + x]) g.fillRect(x * T - cx + 1, y * T - cy + 1, T - 1, T - 1);
      if (!build.pick) return; const pr = HC.inv.product(build.pick.id), f = pr.furn, s = HC.art.furn(f.kind, { c: f.c, c2: f.c2, tier: f.tier, v: f.v, rot: build.rot }), ok = valid(map, pr, tx, ty, build.rot), wall = s.def.wall;
      g.globalAlpha = 0.75; g.drawImage(s.img, tx * T - cx, wall ? 3 * T - s.img.height - 3 - cy : ty * T + s.d * T - s.img.height - cy); g.globalAlpha = 1;
      g.fillStyle = ok ? 'rgba(98,214,140,0.35)' : 'rgba(255,100,100,0.4)'; g.fillRect(tx * T - cx, (wall ? 2 : ty) * T - cy, s.w * T, (wall ? 1 : s.d) * T);
    });
  }

  /* ---------- phone app ---------- */
  HC.phone.register({
    id: 'homes', name: 'Nestwork', icon: 'home', color: '#2f8a6a', order: 34,
    render(v, ctx) {
      const s = S(), mine = RE.owned().concat(RE.rented());
      v.appendChild(h('div.cap', 'Your places'));
      if (s.hotel && HC.time.day < s.hotel.until) v.appendChild(h('div.card', [h('div.t', D.buildings[s.hotel.b].name), h('div.s.mut.sm', 'Room paid through ' + HC.time.date(s.hotel.until))]));
      if (!mine.length && RE.homeless()) v.appendChild(h('div.card.hl', 'You have nowhere to sleep tonight.'));
      for (const id of mine) { const p = prop(id), own = !!s.owned[id], b = world.city.bById[p.b]; v.appendChild(h('div.card', [h('div.row.sb', [h('div.t', p.name), h('span.pill' + (own ? '.good' : '.cy'), own ? 'Owned' : 'Rented')]), h('div.sm.mut', own ? 'Value ' + HC.money(RE.value(id)) : HC.money(RE.rentOf(id)) + ' per week' + (s.rented[id].late ? ' · ' + s.rented[id].late + ' late' : '')), h('div.row', [h('button.btn.sm', { onclick: () => { HC.state.player.waypoint = { x: b.door.tx * 16 + 8, y: b.door.ty * 16, label: p.name }; HC.ui.toast('Waypoint set.'); } }, 'Locate'), own ? h('button.btn.sm.bad', { onclick: () => HC.ui.confirm('Sell ' + p.name + '?', 'You will receive about ' + HC.money(Math.round(RE.value(id) * 0.94)) + ' after fees.', () => { RE.sell(id); ctx.refresh(); }, 'Sell') }, 'Sell') : h('button.btn.sm.ghost', { onclick: () => HC.ui.confirm('End the lease?', 'Furniture goes to storage.', () => { RE.leave(id); ctx.refresh(); }, 'End lease') }, 'End lease')])])); }
      v.appendChild(h('div.cap', { style: { marginTop: '6px' } }, 'On the market'));
      const ids = RE.listings().sort((a, b) => (prop(a).baseRent || 1e5) - (prop(b).baseRent || 1e5));
      v.appendChild(h('div.list', ids.map((id) => { const p = prop(id); return h('div.li.click', { onclick: () => listingUI(id) }, [h('div.grow', [h('div.t', p.name), h('div.s', D.districts[D.buildings[p.b].district].name)]), h('div.num.sm.right', [p.baseRent ? h('div', HC.money(RE.rentOf(id)) + '/wk') : null, p.basePrice ? h('div.mut', HC.money(RE.value(id), 'short')) : null])]); })));
    }
  });
})();
