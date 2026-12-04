// Dev check: every basic crime pays what its screen says. Fence, stacks, pocketing in an open shop, walking out with a
// basket, pickpocketing, selling a stolen car whole, a legit pawn sale, and the arrest fine.  usage: node tools/e2e_crimepay.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms); const R = [];
  const check = (name, ok, info) => { R.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + '  ' + JSON.stringify(info)); };
  await ev(() => {
    window.T = { li: (re) => { const m = HC.ui.topModal(); return m ? [...m.el.querySelectorAll('.li, button')].find((e) => re.test(e.textContent) && !e.disabled) : null; },
      closeAll() { let n = 0; while (HC.ui.topModal() && n++ < 8) HC.ui.topModal().close(); }, num: (s) => +String(s).replace(/[^0-9.]/g, '') };
    HC.debug.weather('clear'); HC.debug.time(13); HC.police.clear(); Math.random = () => 0.99;   // nobody notices
  });
  // fence: single item, then a stack of three
  let r = await ev(() => { const sp = HC.state.player; HC.inv.add('delacroix_pearl_drops', 1, { stolen: true, silent: true }); HC.act.back({ back: 'fence' }); const e = T.li(/Pearl Drops/), shown = T.num(e.textContent.match(/\$[\d,.]+/)[0]), c0 = sp.cash; e.click(); const out = { shown, got: sp.cash - c0, left: sp.inv.filter((i) => i.stolen).length }; T.closeAll(); return out; });
  check('fence pays the listed price', r.shown > 0 && r.got === r.shown && r.left === 0, r);
  r = await ev(() => { const sp = HC.state.player, id = 'nolabel_bay_moonshine_jar', leg = Object.values(HC.data.products).find((x) => x.stack && !x.contraband && x.price > 20); HC.inv.add(leg.id, 3, { stolen: true, silent: true }); HC.act.back({ back: 'fence' }); const e = T.li(new RegExp(leg.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), shown = T.num(e.textContent.match(/\$[\d,.]+/)[0]), c0 = sp.cash; e.click(); const out = { item: leg.name, shown, got: Math.round((sp.cash - c0) * 100) / 100, left: sp.inv.filter((i) => i.stolen).length }; T.closeAll(); return out; });
  check('fence pays for the whole stack', r.shown > 0 && r.got === r.shown && r.left === 0, r);
  // pocket one item in an open shop, unseen
  r = await ev(() => { const sp = HC.state.player, B = HC.world.city.buildings.find((x) => x.def.shop === 'convenience').def.id; HC.world.enter(B, null, { instant: true }); const m = HC.world.cur, sh = m.spots.find((s) => s.t === 'shelf'); HC.act.shelf(sh); const first = HC.ui.topModal().el.querySelector('.li, button:not(.x)'); const all = [...HC.ui.topModal().el.querySelectorAll('button')].filter((e) => /\$/.test(e.textContent)); all[0].click(); const n0 = sp.inv.length, c0 = sp.cash; const pk = T.li(/Pocket it/); if (!pk) return { noPocket: true }; pk.click(); return { added: sp.inv.length - n0, stolen: sp.inv.filter((i) => i.stolen).length, paid: c0 - sp.cash, wanted: sp.wanted }; });
  check('pocketing in an open shop gives the item, unpaid', r.added === 1 && r.stolen === 1 && r.paid === 0 && r.wanted === 0, r);
  // walk out with an unpaid basket, unseen
  r = await ev(() => { const sp = HC.state.player, m = HC.world.cur, sh = m.spots.find((s) => s.t === 'shelf'); HC.act.shelf(sh); const all = [...HC.ui.topModal().el.querySelectorAll('button')].filter((e) => /\$/.test(e.textContent)); all[1].click(); T.li(/Add to basket/).click(); const bk = HC.shop.basket().length, n0 = sp.inv.filter((i) => i.stolen).reduce((n, i) => n + i.q, 0), c0 = sp.cash; T.closeAll(); HC.world.exit({ instant: true }); return { bk, n0, c0 }; });
  await wait(500);
  const r2 = await ev((r) => { const sp = HC.state.player; return { basketWas: r.bk, stolenAdded: sp.inv.filter((i) => i.stolen).reduce((n, i) => n + i.q, 0) - r.n0, paid: r.c0 - sp.cash, basketNow: HC.shop.basket().length, wanted: sp.wanted }; }, r);
  check('walking out with a basket gives the goods, unpaid', r2.basketWas === 1 && r2.stolenAdded === 1 && r2.paid === 0 && r2.basketNow === 0, r2);
  // then fence everything that is left
  r = await ev(() => { const sp = HC.state.player; let tot = 0, shown = 0, n = 0; const c0 = sp.cash; while (sp.inv.some((i) => i.stolen) && n++ < 10) { if (!HC.ui.topModal()) HC.act.back({ back: 'fence' }); const e = T.li(/No questions asked/); if (!e) break; shown += T.num(e.textContent.match(/\$[\d,.]+/)[0]); e.click(); } T.closeAll(); return { shown: Math.round(shown * 100) / 100, got: Math.round((sp.cash - c0) * 100) / 100, left: sp.inv.filter((i) => i.stolen).length }; });
  check('fencing shoplifted goods pays', r.got > 0 && r.got === r.shown && r.left === 0, r);
  // pickpocket (minigame stubbed to a clean lift)
  r = await ev(() => { const sp = HC.state.player, c0 = sp.cash, real = HC.minigames.start; let hook = null; HC.minigames.start = (t, c, cb) => cb({ score: 0.9, stats: {} }); const res = HC.npc.residents[5]; const opts = HC.npc.dialogHooks.map((f) => f({}, res)).flat(); const o = opts.find((x) => /pocket/i.test(x.label)); o.onPick(); HC.minigames.start = real; return { got: Math.round((sp.cash - c0) * 100) / 100, wanted: sp.wanted }; });
  check('a clean pickpocket pays cash', r.got > 0 && r.wanted === 0, r);
  // stolen car sold whole at the salvage counter
  r = await ev(() => { const sp = HC.state.player; HC.debug.tp('salvage'); const v = HC.traffic.vehicles().find((v) => !v.owned && !v.ai && !v.moving && !v.job && v.kind !== 'own' && v.kind !== 'job'); if (!v) return { nocar: true }; HC.traffic.take(v); const n0 = HC.state.vehicles.filter((x) => x.stolen).length; HC.svc.salvage(); const e = T.li(/Stripped for parts/); const shown = T.num(e.textContent.match(/\$[\d,.]+/)[0]), c0 = sp.cash; e.click(); const out = { shown, got: sp.cash - c0, n0, left: HC.state.vehicles.filter((x) => x.stolen).length }; T.closeAll(); return out; });
  check('salvage pays the listed price for a stolen car', r.shown > 0 && r.got === r.shown && r.left === r.n0 - 1, r);
  // arrest: fine comes off, stolen goods go
  r = await ev(() => { const sp = HC.state.player; HC.inv.add('delacroix_pearl_drops', 1, { stolen: true, silent: true }); sp.wanted = 2; HC.state.crime.pending = [{ kind: 'theft', value: 100 }]; const w0 = sp.cash + (HC.bank.total ? 0 : 0), c0 = sp.cash, f0 = HC.state.crime.fines; HC.crime.arrest(); const txt = HC.ui.topModal() ? HC.ui.topModal().el.textContent : ''; T.closeAll(); return { expected: 120 * 2 + 150, text: (txt.match(/\$[\d,.]+/) || [''])[0], stolenLeft: sp.inv.filter((i) => i.stolen).length, wanted: sp.wanted, record: HC.state.crime.record.length }; });
  check('arrest charges $120 a star plus 1.5x what was seen, and takes stolen goods', T2(r.text) === r.expected && r.stolenLeft === 0 && r.wanted === 0 && r.record > 0, r);
  function T2(s) { return +String(s).replace(/[^0-9.]/g, ''); }
  console.log(errs.length ? 'console errors:\n' + [...new Set(errs)].slice(0, 8).join('\n') : 'no console errors');
  console.log(R.every(Boolean) ? 'ALL PASS (' + R.length + ')' : 'FAILED ' + R.filter((x) => !x).length + ' of ' + R.length);
  await b.close();
})();
