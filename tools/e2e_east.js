// Dev check: the east side (Tradewinds / Strand extension and Millbrook). Loads a save made BEFORE the city grew
// (tools/fixtures/save_before_east.json) and confirms nothing in it moved or changed, then exercises the new blocks.
// usage: node tools/e2e_east.js [shotDir]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), SD = process.argv[2], R = {};
  const raw = fs.readFileSync(path.resolve(__dirname, 'fixtures', 'save_before_east.json'), 'utf8'), old = JSON.parse(raw);
  R.oldSave = await ev(([raw, n]) => { const ok = HC.game.load(raw), sp = HC.state.player, C = HC.world.city;
    const core = HC.npc.residents.filter((r) => +r.id.slice(1) < n).map((r) => [r.id, r.name, r.work ? r.work.b + ':' + r.work.role + ':' + r.work.wage : '-', r.home.b + ':' + r.home.unit, r.wealth, r.traits.join('.')].join('|'));
    return { ok, coreResidents: core.length, coreHash: HC.strHash(core.join('\n')), expectHash: 1800692288, allResidents: HC.npc.residents.length, x: sp.x, y: sp.y, district: C.districtAt(sp.x, sp.y), home: (HC.realestate.home() || {}).id, cash: sp.cash, car: HC.state.vehicles.map((v) => [Math.round(v.x), Math.round(v.y)])[0], carOnRoad: (() => { const v = HC.state.vehicles[0], t = C.tile[(v.y >> 4) * C.W + (v.x >> 4)]; return t === HC.TT.ROAD || t === HC.TT.PARK || t === HC.TT.CROSS; })(), econ: Object.keys(HC.state.econ.prop).join(','), solidUnderPlayer: C.solid[(sp.y >> 4) * C.W + (sp.x >> 4)] }; }, [raw, 430]);
  R.oldSave.expectXY = [old.player.x, old.player.y]; R.oldSave.expectCar = [Math.round(old.vehicles[0].x), Math.round(old.vehicles[0].y)]; R.oldSave.expectCash = old.player.cash;
  await wait(600);
  R.city = await ev(() => { const C = HC.world.city, G = HC.data.grid, B = Object.values(HC.data.buildings), east = B.filter((d) => d.x);
    const by = {}; for (const d of east) by[d.district] = (by[d.district] || 0) + 1;
    const roadsEast = HC.traffic.vehicles().filter((v) => v.kind === 'ai' && v.x > G.coreW * 16).length, peopleHomeEast = HC.npc.residents.filter((r) => HC.data.buildings[r.home.b].x).length;
    return { W: G.W, coreW: G.coreW, buildings: C.buildings.length, east: east.length, byDistrict: by, unplaced: east.filter((d) => !C.bById[d.id]).map((d) => d.id), avenues: G.avenues.slice(-3), metro: C.spots.filter((s) => s.t === 'metro').map((s) => s.name), busStopsEast: C.spots.filter((s) => s.t === 'bus' && s.x > G.coreW * 16).length, aiCarsEast: roadsEast, livingEast: peopleHomeEast, workingEast: HC.npc.residents.filter((r) => r.work && r.work.b && HC.data.buildings[r.work.b].x).length, owners: HC.npc.residents.filter((r) => r.owner && HC.data.buildings[r.owner].x).map((r) => r.name + ' @ ' + r.owner) }; });
  // homes: which are for sale, which are lived in, the door of each kind, rent one and walk in
  R.homes = await ev(() => { const RE = HC.realestate, P = HC.data.properties, east = Object.keys(P).filter((id) => HC.data.buildings[P[id].b].x), L = RE.listings();
    const rows = east.map((id) => [P[id].name, RE.rentOf(id), RE.value(id), L.includes(id) ? 'listed' : 'lived in by ' + ((HC.npc.homeOwner(P[id].b) || {}).name || '?')]);
    HC.debug.cash(60000); const before = HC.state.player.cash + HC.bank.balance?.() || HC.state.player.cash; RE.rent('orchard2'); const held = RE.holds('orchard2'); HC.world.enter('orchard2', 'unit:orchard2', { instant: true }); const inside = HC.world.cur.name, atHome = RE.atHome(); HC.world.exit({ street: true, instant: true });
    return { n: east.length, listed: east.filter((id) => L.includes(id)).length, rows, rented: held, inside, atHome, kindLabel: RE.KIND.house }; });
  R.doors = await ev(() => { const out = {}; for (const id of ['maple1', 'maple3']) { const def = HC.data.buildings[id]; let toast = null; const t0 = HC.ui.toast; HC.ui.toast = (t) => { toast = t; }; for (const fn of HC.world.doorRules) { if (fn(def) === 'handled') break; } HC.ui.toast = t0; const m = HC.ui.topModal(); out[id] = m ? 'listing: ' + (m.el.querySelector('.modal-title, h2, .title') || m.el).textContent.slice(0, 40) : toast; while (HC.ui.topModal()) HC.ui.topModal().close(); } return out; });
  // shops and food on the new blocks open, stock and sell
  R.shops = await ev(() => { const out = {}; HC.debug.time(13); for (const id of ['spicegate', 'anatolia', 'bayviewrx', 'fathom', 'lowtide', 'freshway2', 'millhard', 'solvane2']) { HC.world.enter(id, null, { instant: true }); const m = HC.world.cur; out[id] = { name: m.name, spots: m.spots.length, amb: m.amb, music: (HC.soundscape.venueMusic(m) || {}).style || null }; HC.world.exit({ street: true, instant: true }); } for (const id of ['baobab', 'tandoor', 'empanada', 'crabshack', 'doughbros', 'griddle']) out[id] = { menu: HC.catalog.menu(HC.data.buildings[id].menu).length, open: HC.world.isOpen(HC.data.buildings[id]) }; return out; });
  R.jobs = await ev(() => HC.jobs.employers().filter((e) => HC.data.buildings[e.b] && HC.data.buildings[e.b].x).map((e) => e.name + ': ' + (HC.jobs.openings(e.b, e.floor) || []).map((o) => o.job || o.id || o).join('/')));
  R.business = await ev(() => { try { const B = HC.business; return ['doughbros', 'washwell', 'griddle'].map((id) => { const m = B.model(id); return m ? m.name + ' (' + m.sector + ')' : id + ': none'; }); } catch (e) { return 'err ' + e.message; } });
  // walk the pavement by real key presses from Bayview Ave east into Millbrook: the district label changes on the way
  R.walk = await (async () => { await ev(() => { HC.debug.time(13); HC.debug.weather('clear'); const G = HC.data.grid; HC.player.teleport((G.VX[7] - 3) * 16, (G.HY[3] + 1) * 16 + 8); }); const seen = []; await p.keyboard.down('Shift'); await p.keyboard.down('d');
    let lastX = 0, flip = 0;
    for (let i = 0; i < 34; i++) { await wait(600); const d = await ev(() => { const sp = HC.state.player; return [HC.data.districts[HC.world.city.districtAt(sp.x, sp.y)].name, Math.round(sp.x)]; });
      if (d[1] - lastX < 6) { const k = flip++ % 2 ? 'w' : 's'; await p.keyboard.down(k); await wait(260); await p.keyboard.up(k); }       /* step round a lamp post or a bench */
      lastX = d[1]; if (!seen.length || seen[seen.length - 1][0] !== d[0]) seen.push([d[0], d[1], d[1]]); else seen[seen.length - 1][2] = d[1]; }
    await p.keyboard.up('d'); await p.keyboard.up('Shift'); return seen; })();
  if (SD) await p.screenshot({ path: SD + '/east_walk.png' });
  R.sound = await ev(() => { const b = HC.world.city.bById.maple3; HC.player.teleport(b.door.tx * 16 + 8, b.door.ty * 16 + 30); HC.debug.time(23); return null; }); await wait(1300);
  R.sound = await ev(() => { const q = HC.soundscape.last || {}; return { district: q.district, traffic: +(q.traffic || 0).toFixed(2), night: +(q.night || 0).toFixed(2) }; });
  if (SD) await p.screenshot({ path: SD + '/east_night.png' });
  // a save made now reloads with the same east-side people
  R.resave = await ev(() => { const fp = () => HC.strHash(HC.npc.residents.map((r) => r.id + r.name + (r.work ? r.work.b : '') + r.home.b).join('|')); const a = fp(), n = HC.npc.residents.length, raw = HC.game.exportSave(); const ok = HC.game.load(raw); return { ok, same: fp() === a, residents: n, home: (HC.realestate.home() || {}).id }; });
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no console errors'); await b.close();
})();
