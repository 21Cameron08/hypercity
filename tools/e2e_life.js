// Dev check: one pass through the core life loop using the real systems. Prints a JSON report.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const R = {}; const ev = (fn, a) => p.evaluate(fn, a); const wait = (ms) => p.waitForTimeout(ms);
  const closeModals = async () => { for (let i = 0; i < 6; i++) { const n = await ev(() => { const t = HC.ui.topModal(); if (!t) return 0; if (HC.minigames.active) { HC.minigames.active.ctx.setScore(0.85); HC.minigames.active.end(true); return 1; } const btn = t.el.querySelector('.mf .btn.pri, .mf .btn.good') || t.el.querySelector('.mf .btn'); if (btn) btn.click(); else t.close(); return 1; }); if (!n) break; await wait(350); } };
  // 1 bank
  R.bank = await ev(() => { HC.debug.time(10); const a = HC.bank.openAccount('tcu', 'checking', 600, 'cash'); return { ok: !!a && a.ok !== false, cash: HC.state.player.cash, liquid: HC.bank.liquid(), accts: HC.state.bank.accounts.length }; });
  // 2 job + shift + wages
  R.hired = await ev(() => { HC.jobs.debug.hire('bun1', 'fastfood'); return HC.jobs.current() && HC.jobs.title(); });
  await closeModals();
  const before = await ev(() => HC.bank.liquid());
  await ev(() => { HC.world.enter('bun1', null, { instant: true }); const s = HC.world.cur.spots.find((q) => q.t === 'clock'); HC.jobs.clockIn(s); });
  await wait(800); R.shiftGame = await ev(() => !!HC.minigames.active);
  await closeModals(); await wait(600); await closeModals();
  R.wages = await ev((b0) => ({ gained: Math.round((HC.bank.liquid() - b0) * 100) / 100, shifts: HC.state.jobs.cur && HC.state.jobs.cur.shifts, hour: Math.round(HC.time.hour * 10) / 10 }), before);
  // 3 shopping + eating
  R.shop = await ev(() => { HC.world.exit({ street: true, instant: true }); HC.debug.time(12); HC.world.enter('okafor', null, { instant: true }); const m = HC.world.cur, sh = m.spots.find((q) => q.t === 'shelf'), rows = HC.catalog.stock(sh.shop, sh.shopType, sh.tier).filter((r) => { const pr = HC.catalog.get(r.id); return pr.eat && !pr.cook && r.qty > 0; }).slice(0, 2); for (const r of rows) HC.state.player.basket.push({ shop: sh.shop, shopType: sh.shopType, tier: sh.tier, b: sh.b, id: r.id, q: 1, price: r.price }); const n0 = HC.state.player.inv.length; HC.act.register(m.spots.find((q) => q.t === 'register')); return { rows: rows.length, n0, total: rows.reduce((n, r) => n + r.price, 0) }; });
  await wait(500); await closeModals(); await wait(300);
  R.shop2 = await ev(() => ({ inv: HC.state.player.inv.length, basket: HC.state.player.basket.length }));
  R.eat = await ev(() => { const it = HC.state.player.inv.find((i) => HC.catalog.get(i.id).eat); if (!it) return null; HC.state.player.needs.hunger = 30; const msg = HC.inv.use(it.uid); return { msg, hunger: Math.round(HC.state.player.needs.hunger) }; });
  // 4 stocks
  R.stocks = await ev(() => { HC.world.exit({ street: true, instant: true }); HC.market.openAccount(); const d = HC.market.deposit(300); const o = HC.market.order({ tk: 'KSTL', side: 'buy', qty: 2, type: 'market' }); HC.time.skip(60 * 24); return { dep: d && d.ok !== false, order: o && (o.ok !== false), pos: HC.market.positions().length, open: HC.market.isOpen(), px: HC.market.price('KSTL') }; });
  R.sell = await ev(() => { const o = HC.market.order({ tk: 'KSTL', side: 'sell', qty: 1, type: 'market' }); HC.time.skip(60 * 24 * 3); return { ok: o && o.ok !== false, pos: HC.market.positions().map((x) => x.qty || x.q || x.shares) }; });
  // 5 housing
  R.rent = await ev(() => { HC.state.player.cash += 600; const ok = HC.realestate.rent('rust_studio'); HC.world.enter('rustflats', 'unit:rust_studio', { instant: true }); return { ok, home: HC.realestate.atHome(), map: HC.world.cur.name }; });
  // 6 vehicle
  R.drive = await ev(() => { HC.world.exit({ street: true, instant: true }); const id = Object.keys(HC.data.vehicles).find((k) => HC.data.vehicles[k].cls === 'used'); const sp = HC.state.player, pt = HC.traffic.freeSpotNear(sp.x, sp.y) || HC.traffic.nearestRoadPoint(sp.x, sp.y); const v = HC.traffic.addOwned(id, null, pt.x, pt.y, pt.dir || 1); const ok = HC.traffic.enter(HC.traffic.vehicles().find((q) => q.uid === (v.uid || v)) || v); return { id, ok, veh: sp.veh, x: Math.round(sp.x) }; });
  await p.keyboard.down('d'); await wait(1500); await p.keyboard.up('d');
  R.drive2 = await ev(() => { const h = HC.traffic.hud(), v = HC.traffic.playerVeh(); const r = { hud: h && h.name, x: v && Math.round(v.x) }; HC.traffic.exit(true); r.out = !HC.state.player.veh; return r; });
  // 7 people
  R.npc = await ev(() => { if (!HC.npc || !HC.npc.residents) return 'not loaded'; const a = HC.npc.actors(); return { residents: HC.npc.residents.length, visible: a.length }; });
  // 8 crime
  R.crime = await ev(() => { HC.crime.commit('theft', { value: 40, seen: true }); const w = HC.state.player.wanted; HC.crime.policeStop(); return { wanted: w }; });
  await wait(300); await ev(() => { const t = HC.ui.topModal(); t.el.querySelector('.mf .btn.pri').click(); }); await wait(400); await closeModals();
  R.crime2 = await ev(() => ({ wanted: HC.state.player.wanted, record: HC.state.crime.record.length }));
  // 9 save / load
  R.save = await ev(() => { const st = HC.state, snap = { cash: st.player.cash, liquid: HC.bank.liquid(), job: st.jobs.cur && st.jobs.cur.id, rented: Object.keys(st.re.rented), veh: st.vehicles.length, rec: st.crime.record.length, min: st.time.min, inv: st.player.inv.length }; const ok = HC.game.save(true); const ok2 = HC.game.load(); const s2 = HC.state; return { ok, ok2, same: JSON.stringify(snap) === JSON.stringify({ cash: s2.player.cash, liquid: HC.bank.liquid(), job: s2.jobs.cur && s2.jobs.cur.id, rented: Object.keys(s2.re.rented), veh: s2.vehicles.length, rec: s2.crime.record.length, min: s2.time.min, inv: s2.player.inv.length }), snap }; });
  await wait(600); R.after = await ev(() => ({ fps: HC.game.fps, day: HC.time.day, worth: Math.round(HC.bank.netWorth().total) }));
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].slice(0, 10).join('\n') : 'no console errors'); await b.close();
})();
