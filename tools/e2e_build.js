// Dev check: housing with real mouse/keyboard input — starter furniture, place / move / store, paint, display,
// fridge, letting out an owned property, and save/load.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const R = {}; const ev = (f, a) => p.evaluate(f, a); const wait = (ms) => p.waitForTimeout(ms);
  const at = async (tx, ty) => { const s = await ev(([x, y]) => HC.render.toScreen(x * 16 + 8, y * 16 + 8), [tx, ty]); await p.mouse.move(s.x, s.y); await wait(120); await p.mouse.click(s.x, s.y); await wait(450); };
  R.rent = await ev(() => { HC.debug.time(13); HC.state.player.cash = 20000; HC.realestate.rent('pilchard_1b'); const ps = Object.values(HC.data.products); const f = (k) => ps.filter((x) => x.furn && x.furn.kind === k).sort((a, b) => a.price - b.price)[0]; for (const k of ['sofa', 'display_case', 'fridge']) HC.inv.add(f(k).id, 1); const w = ps.filter((x) => x.cat === 'watch').sort((a, b) => b.price - a.price)[0]; HC.inv.add(w.id, 1); HC.inv.add(ps.find((x) => x.eat && !x.cook && x.cat === 'food').id, 2); HC.world.enter('pilchard', 'unit:pilchard_1b', { instant: true }); return { starter: HC.state.re.layouts.pilchard_1b.length, landlord: HC.state.re.layouts.pilchard_1b.every((i) => i.landlord), score: HC.realestate.homeScore('pilchard_1b'), watch: w.name }; });
  await wait(500); R.modalBefore = await ev(() => { const t = HC.ui.topModal(); const n = t ? t.el.querySelector('.h2').textContent : null; while (HC.ui.closeTop()) { /* */ } return n; });
  await p.keyboard.press('b'); await wait(300);
  // place the three pieces from the tray
  const spots = [[6, 7], [1, 8], [7, 4]];
  for (let i = 0; i < 3; i++) { await p.click('.bm-piece >> nth=0'); await wait(200); await at(spots[i][0], spots[i][1]); }
  R.placed = await ev(() => ({ n: HC.state.re.layouts.pilchard_1b.length, storage: HC.state.player.storage.length, kinds: HC.state.re.layouts.pilchard_1b.filter((i) => !i.landlord).map((i) => HC.data.products[i.pid].furn.kind + '@' + i.tx + ',' + i.ty) }));
  // move the first non-landlord piece two tiles right
  const mv = await ev(() => { const i = HC.state.re.layouts.pilchard_1b.find((q) => !q.landlord); return [i.tx, i.ty, i.uid]; });
  await at(mv[0], mv[1]); await at(mv[0] + 1, mv[1] + 1);
  R.moved = await ev((uid) => { const i = HC.state.re.layouts.pilchard_1b.find((q) => q.uid === uid); return i ? [i.tx, i.ty] : null; }, mv[2]);
  // landlord pieces cannot be stored
  const ll = await ev(() => { const i = HC.state.re.layouts.pilchard_1b.find((q) => q.landlord); return [i.tx, i.ty]; });
  await at(ll[0], ll[1]); await p.keyboard.press('x'); await wait(200); await p.keyboard.press('Escape'); await wait(400);
  R.landlordKept = await ev(() => HC.state.re.layouts.pilchard_1b.filter((q) => q.landlord).length);
  // paint
  const cash0 = await ev(() => HC.state.player.cash);
  await p.click('text=Walls'); await wait(300); await p.click('.modal .li >> nth=5'); await wait(500);
  R.paint = await ev((c0) => ({ style: HC.state.re.style.pilchard_1b, paid: Math.round(c0 - HC.state.player.cash) }), cash0);
  await p.keyboard.press('b'); await wait(300);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  // display a watch, use the fridge and safe
  R.display = await ev(() => { const m = HC.world.cur, sp = HC.state.player, ob = m.objs.find((o) => o.k === 'display_case'); if (!ob) return 'no case'; const s = HC.world.resolve(ob, 0); sp.x = ob.x + s.w * 8; sp.y = ob.y + s.d * 16 + 6; return true; });
  await wait(400); await p.keyboard.press('e'); await wait(400); await p.click('.modal .btn.sm.pri >> nth=0'); await wait(600);
  R.display2 = await ev(() => { const it = HC.state.re.layouts.pilchard_1b.find((q) => q.show && q.show.length); return { shown: it ? it.show.length : 0, score: HC.realestate.homeScore('pilchard_1b'), label: HC.realestate.scoreLabel(HC.realestate.homeScore('pilchard_1b')) }; });
  await ev(() => { while (HC.ui.closeTop()) { /* */ } });
  if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
  // own and let out a second place; two weeks of rent
  R.let = await ev(() => { const s = HC.state.re; s.owned.rust_studio = { paid: 38000, day: HC.time.day }; HC.realestate.letOut('rust_studio', 0.9, true); const b0 = HC.bank.liquid(); for (let i = 0; i < 16; i++) HC.time.skip(1440); const l = s.owned.rust_studio.let; return { tenant: !!l.tenant, total: l.total || 0, gained: Math.round(HC.bank.liquid() - b0), rentDueWeekly: HC.realestate.rentOf('pilchard_1b') }; });
  R.save = await ev(() => { HC.game.save(true); const a = JSON.stringify(HC.state.re); const ok = HC.game.load(); return { ok, same: JSON.stringify(HC.state.re) === a, map: HC.world.cur.id, objs: HC.world.cur.objs.filter((o) => o.uid).length }; });
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? [...new Set(errs)].slice(0, 6).join('\n') : 'ok'); await b.close();
})();
