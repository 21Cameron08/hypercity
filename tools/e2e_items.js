// Dev check: item functions (js/sim/items.js). Each step gives the player an item, presses Use through HC.inv.use
// (the same call the Belongings screen makes) and reports what changed.  usage: node tools/e2e_items.js [shotDir]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), SD = process.argv[2], R = {};
  const shot = (n) => (SD ? p.screenshot({ path: SD + '/' + n }) : null);
  await ev(() => {
    HC.debug.time(13); HC.debug.weather('clear'); HC.debug.cash(500);
    const sp = HC.state.player;
    window.T = {
      give(id) { HC.inv.add(id, 1, { silent: true }); const L = sp.inv.filter((i) => i.id === id); return L[L.length - 1]; },
      use(id) { const it = T.give(id); return { r: HC.inv.use(it.uid), kept: !!HC.inv.byUid(it.uid), cond: (HC.inv.byUid(it.uid) || {}).cond }; },
      again(id) { const it = sp.inv.find((i) => i.id === id); return it ? { r: HC.inv.use(it.uid), kept: !!HC.inv.byUid(it.uid), cond: (HC.inv.byUid(it.uid) || {}).cond } : null; },
      modal() { const m = HC.ui.topModal(); if (!m) return null; const t = m.el.textContent.slice(0, 260); m.close(); return t; },
      n: () => Object.assign({}, sp.needs), find: (fn) => Object.values(HC.data.products).find(fn).id
    };
  });
  await wait(300);

  R.earbuds = await ev(() => { const a = T.n(), r = T.use('boomr_boomr_buds_black'), c = T.n(), r2 = T.again('boomr_boomr_buds_black'); return { r, fun: +(c.fun - a.fun).toFixed(1), second: r2.r }; });
  R.vinylAway = await ev(() => T.use(T.find((q) => q.use && q.use.needs === 'music')));
  R.pack = await ev(() => { const n0 = HC.state.player.inv.length + (HC.state.player.storage || []).length, r = T.use('monstrum_booster_pack_tidecallers'); return { r, added: HC.state.player.inv.length + HC.state.player.storage.length - n0, modal: T.modal() }; });
  R.capacity = await ev(() => { const a = HC.inv.capacity(); T.give('packrat_duffel_bag'); return [a, HC.inv.capacity()]; });

  // cars: an owned car parked beside the player
  R.car = await ev(() => {
    const sp = HC.state.player, id = Object.keys(HC.data.vehicles).find((k) => HC.data.vehicles[k].cls === 'used'), pt = HC.traffic.nearestRoadPoint(sp.x, sp.y);
    HC.player.teleport(pt.x, pt.y + 26); const e = HC.traffic.addOwned(id, null, pt.x, pt.y, 1, { cond: 40, fuel: 2 }); window.CAR = e;
    const v = () => HC.traffic.byUid(e.uid), out = { model: id };
    out.fuel = [T.use('gripwell_fuel_can_5l_full').r, v().fuel, e.fuel];
    out.kit = [T.use('torq_vehicle_repair_kit').r, v().cond];
    out.tape = [T.use('gripwell_duct_tape').r, v().cond];
    const def0 = HC.minigames.defs.repair; HC.minigames.defs.repair = undefined;   /* a missing minigame reports a 0.6 score */
    out.toolkit = [T.use('gripwell_toolkit_42_piece').r, v().cond, e.cond]; out.toolkitAgain = T.again('gripwell_toolkit_42_piece').r; HC.minigames.defs.repair = def0;
    return out;
  });
  // tools that ease the minigames: read the level the hotwire / lockpick game is started with
  R.easier = await ev(() => {
    const out = {}, probe = (type) => { const d0 = HC.minigames.defs[type]; let lv = null; HC.minigames.defs[type] = { name: 'probe', setup(ctx) { lv = [ctx.level, ctx.secs]; } }; HC.minigames.start(type, { level: 4, secs: 20 }, () => {}); const m = HC.ui.topModal(); HC.minigames.defs[type] = d0; if (m) m.close(); return lv; };
    out.hotwireBare = probe('hotwire'); T.give('nolabel_slim_jim'); out.hotwireSlimJim = probe('hotwire');
    out.pickBare = probe('lockpick'); T.give('nolabel_electric_pick_gun'); out.pickGun = probe('lockpick'); return out;
  });
  await wait(400); await ev(() => { while (HC.ui.topModal()) HC.ui.topModal().close(); HC.minigames.active = null; });

  R.scanner = await ev(() => { const r = T.use('nolabel_police_scanner').r; const mk = HC.hud.markers[HC.hud.markers.length - 1](HC.world.cur); return { r, on: HC.state.items.scanner, markers: Array.isArray(mk) }; });
  R.flashlight = await ev(() => ({ r: T.use('gripwell_flashlight').r, on: HC.state.items.light }));
  R.camera = await ev(() => { const so = HC.state.social, f0 = so.followers, n0 = so.posts.length, r = T.use(T.find((q) => q.sub === 'cameras')); return { r, posts: so.posts.length - n0, followers: so.followers - f0, text: so.posts[0].text }; });
  R.binoculars = await ev(() => { const C = HC.world.city, sp = HC.state.player, bd = C.buildings.find((x) => x.def.kind === 'shop' && x.def.tier); HC.player.teleport(bd.door.tx * 16 + 8, bd.door.ty * 16 + 60); const r = T.use('okto_binoculars').r; return { r, cased: HC.items.cased(bd.id), shop: bd.def.name }; });
  R.spray = await ev(() => {
    const C = HC.world.city, bd = C.buildings.find((x) => x.def.kind === 'shop' && x.pw > 80); HC.player.teleport(bd.x + 20, bd.base + 6); window.WALL = bd;
    HC.state.player.wanted = 0; const it = T.give('gripwell_spray_paint_hot_pink'), out = []; let x = bd.x + 20;
    for (let i = 0; i < 4; i++) { HC.player.teleport(x, bd.base + 6); x += 14; out.push(HC.inv.use(it.uid)); }
    HC.player.teleport(bd.x + 30, bd.base + 40); const it2 = T.give('gripwell_spray_paint_cobalt'); out.push(HC.inv.use(it2.uid));
    const tg = HC.state.items.tags; HC.state.player.wanted = 0; HC.state.crime.pending = []; HC.police.clear();
    return { msgs: out, canGone: !HC.inv.byUid(it.uid), tags: tg.length, wall: tg.filter((t) => t.w).length, ground: tg.filter((t) => !t.w).length };
  });
  await wait(500); await shot('items_tags.png');
  R.burner = await ev(() => { const sp = HC.state.player; const none = T.use('kwik_kwikcell_flip').r; sp.wanted = 2; const r = T.again('kwik_kwikcell_flip'); const w = sp.wanted; sp.wanted = 0; HC.state.crime.pending = []; HC.police.clear(); return { none, r, wantedAfter: w }; });
  R.paper = await ev(() => { const r = T.use('ledgerpress_the_verity_ledger'); return { r, modal: T.modal() }; });
  R.atlas = await ev(() => { const r = T.use('ledgerpress_port_verity_street_atlas'); const m = HC.ui.topModal(), n = m ? m.el.querySelectorAll('.li').length : 0; const first = m && m.el.querySelector('.li.click'); if (first) first.click(); else if (m) m.close(); return { r, options: n, waypoint: HC.state.player.waypoint }; });
  await ev(() => { while (HC.ui.topModal()) HC.ui.topModal().close(); });
  R.sleepAid = await ev(() => ({ r: T.use('meridia_sleep_aid'), flag: HC.state.items.sleepAid === HC.time.day }));
  R.perfume = await ev(() => { const r = T.use('baie_eau_de_baie_salt_air'); return { r, charm: HC.items.charm() }; });
  R.novel = await ev(() => { HC.state.player.needs.fun = 40; HC.state.player.needs.stress = 40; const t0 = HC.time.min, a = T.n(), r = T.use('lanternbooks_the_cannery_girls'); const m1 = T.modal(), c = T.n(), r2 = T.again('lanternbooks_the_cannery_girls'); return { r, mins: HC.time.min - t0, fun: +(c.fun - a.fun).toFixed(1), modal: m1, sameDay: r2.r }; });
  R.laptop = await ev(() => { const r = T.use('tandem_tandem_book_14'); return { r, modal: T.modal() }; });

  // worn / carried effects
  R.mask = await ev(() => {
    const sp = HC.state.player, C = HC.crime, run = () => { let seen = 0; const sk = JSON.stringify(sp.skills); for (let i = 0; i < 300; i++) { sp.skills = JSON.parse(sk); if (C.commit('test', { sev: 0, x: 400, y: 400 })) seen++; } sp.skills = JSON.parse(sk); sp.wanted = 0; HC.state.crime.pending = []; return seen; };
    const toast0 = HC.ui.toast, sfx0 = HC.audio.sfx; HC.ui.toast = () => {}; HC.audio.sfx = () => {};
    const bare = run(), it = T.give('nolabel_ski_mask'); HC.inv.use(it.uid); const masked = HC.items.masked(), withMask = run(); HC.inv.use(it.uid);
    HC.ui.toast = toast0; HC.audio.sfx = sfx0; HC.police.clear(); return { bareSeenOf300: bare, masked, maskSeenOf300: withMask, off: !HC.items.masked() };
  });
  R.stun = await ev(() => {
    const sp = HC.state.player, a = HC.npc.spawn({ name: 'Test', x: sp.x + 14, y: sp.y, dir: 1, map: HC.world.cur.id }); const hp = a.hp;
    HC.npc.hurt(a, 1, 'player'); const bare = { hp: a.hp, down: a.down };
    const it = T.give('aegis_stun_baton'); HC.inv.equip(it.uid); if (!HC.combat.isDrawn()) HC.combat.draw ? HC.combat.draw() : HC.combat.toggle && HC.combat.toggle();
    const drawn = HC.combat.isDrawn(); HC.npc.hurt(a, 1, 'player'); const out = { hp, bare, drawn, down: a.down }; HC.combat.holster(); HC.npc.despawn(a); sp.wanted = 0; HC.state.crime.pending = []; return out;
  });
  R.wallet = await ev(() => { const a = HC.items.walletMul(); T.give('basix_nylon_wallet'); return [a, HC.items.walletMul()]; });
  R.weather = await ev(() => {
    const sys = HC.systems.find((s) => s.id === 'items'), e = HC.env, sp = HC.state.player, keep = { rain: e.rain, temp: e.temp }, out = {};
    sp.needs.stress = 20; e.rain = 0.8; e.temp = 12; for (let i = 0; i < 60; i++) sys.tick(); out.hourInRain = +(sp.needs.stress - 20).toFixed(2); out.dry0 = HC.items.dry();
    T.give('basix_compact_umbrella'); sp.needs.stress = 20; for (let i = 0; i < 60; i++) sys.tick(); out.hourWithUmbrella = +(sp.needs.stress - 20).toFixed(2);
    e.rain = 0; e.temp = -2; sp.needs.energy = 80; for (let i = 0; i < 60; i++) sys.tick(); out.hourCold = +(sp.needs.energy - 80).toFixed(2);
    const coat = T.give(T.find((q) => q.tags && q.tags.includes('winter') && q.wear)); HC.inv.use(coat.uid); sp.needs.energy = 80; for (let i = 0; i < 60; i++) sys.tick(); out.hourColdWithCoat = +(sp.needs.energy - 80).toFixed(2);
    e.rain = keep.rain; e.temp = keep.temp; return out;
  });
  await ev(() => { HC.debug.weather('rain'); HC.debug.time(21); HC.state.items.light = true; HC.player.teleport(WALL.x + 78, WALL.base + 34); }); await wait(2500); await shot('items_rain_night.png');
  await ev(() => { HC.debug.weather('clear'); HC.debug.time(13); });

  // the Belongings screen: the button and the note for a tool that had neither before
  R.ui = await ev(() => {
    HC.ui.inventory({}); const m = HC.ui.topModal(), cell = [...m.el.querySelectorAll('.inv-grid > *')]; const names = [];
    const want = ['okto_binoculars', 'nolabel_slim_jim', 'packrat_duffel_bag', 'gripwell_flashlight'];
    for (const c of cell) { c.click(); const det = m.el.querySelector('.inv-det'); const nm = det.querySelector('.t'); if (!nm) continue; const pills = [...det.querySelectorAll('.pill')].map((x) => x.textContent), btn = [...det.querySelectorAll('button')].map((x) => x.textContent); names.push(nm.textContent + ' | ' + pills.join(',') + ' | ' + btn.join(',')); }
    return names.filter((s) => /Binocular|Slim|Duffel|Flashlight|Buds|Umbrella|Wallet|Scanner/.test(s));
  });
  await wait(300); await shot('items_ui.png'); await ev(() => { while (HC.ui.topModal()) HC.ui.topModal().close(); });

  // at home: records, console games and bath bombs need the furniture
  R.home = await ev(() => {
    const sp = HC.state.player; sp.cash += 900; const ok = HC.realestate.rent('rust_studio'); HC.world.enter('rustflats', 'unit:rust_studio', { instant: true });
    const funcs = [...new Set(HC.world.cur.objs.map((o) => o.func).filter(Boolean))], out = { ok, atHome: HC.realestate.atHome(), funcs };
    const a = T.n(); out.bath = T.use('baie_bath_bomb_set'); out.bathModal = T.modal(); out.hygiene = sp.needs.hygiene; out.vinyl = T.again(T.find((q) => q.use && q.use.needs === 'music')); T.modal();
    return out;
  });
  await wait(300);
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no console errors');
  await b.close();
})();
