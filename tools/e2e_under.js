// Dev check: the underworld — gates, contraband, burglary, hold-ups, heists, night runs, the card game, racing, chop shop.
// Minigames are stubbed to a fixed good result so the flows can run unattended.  usage: node tools/e2e_under.js [shot.png]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const R = {}; const ev = (f, a) => p.evaluate(f, a); const wait = (ms) => p.waitForTimeout(ms);
  await ev(() => {
    window.T = {
      click(text) { const m = HC.ui.topModal(); if (!m) return 'no modal'; const els = [...m.el.querySelectorAll('.li, button')].filter((e) => e.textContent.includes(text) && !e.disabled); if (!els.length) return 'no "' + text + '" in: ' + m.el.textContent.slice(0, 160); els[0].click(); return 'ok'; },
      closeAll() { let n = 0; while (HC.ui.topModal() && n++ < 8) HC.ui.topModal().close(); },
      title() { const m = HC.ui.topModal(); return m ? m.el.querySelector('.h2').textContent : null; },
      contra() { return HC.state.player.inv.filter((i) => HC.inv.product(i.id).cat === 'contraband').reduce((n, i) => n + i.q, 0); },
      toasts() { return [...document.querySelectorAll('.toast')].map((t) => t.textContent).slice(-3); }
    };
    HC.minigames.start = (t, c, cb) => cb({ score: 0.9, done: true, stats: { opened: true, noise: 0.2, started: true } });
    HC.debug.weather('clear'); HC.debug.cash(20000); HC.police.clear();
  });
  // 1 gates
  R.gates = await ev(() => { const before = ['chopshop', 'cardgame', 'dock', 'crew_velvet', 'race'].map((k) => HC.under.knows(k)); HC.act.back({ back: 'crew_velvet' }); const lockedModal = T.title(); for (const f of ['rumor_velvet', 'rumor_dock', 'rumor_cardgame', 'rumor_chopshop', 'rumor_race']) { HC.state.flags[f] = true; HC.bus.emit('rumor', f, 'x'); } return { before, lockedModal, after: ['chopshop', 'cardgame', 'dock', 'crew_velvet', 'race'].map((k) => HC.under.knows(k)), known: Object.keys(HC.state.under.known) }; });
  // 2 dock wholesale + resale
  R.dock = await ev(() => { HC.debug.time(13); HC.act.dock(); const day = T.title(); HC.debug.time(22); HC.act.dock(); const t = T.title(), c0 = HC.state.player.cash; const r = [T.click('Buy'), T.click('Buy')]; const out = { day, t, r, spent: c0 - HC.state.player.cash, carrying: T.contra() }; T.closeAll(); return out; });
  R.trade = await ev(() => { HC.act.back({ back: 'crew_dock' }); const t = T.title(), a = T.click('Move contraband'), c0 = HC.state.player.cash, n0 = T.contra(), s = T.click('Sell'); const out = { t, a, s, got: HC.state.player.cash - c0, left: T.contra(), was: n0, wanted: HC.state.player.wanted }; T.closeAll(); HC.state.player.wanted = 0; HC.state.crime.pending = []; return out; });
  // 3 burglary
  R.burg = await ev(() => { HC.inv.add('gripwell_crowbar', 1, { silent: true }); HC.debug.time(23); HC.debug.tp('mirza'); const B = HC.world.city.bById.mirza; HC.bus.emit('doorClosed', B.def, B); return { t: T.title(), c: T.click('Force it') }; });
  await wait(1200);
  R.burg2 = await ev(() => { const sp = HC.state.player, m = HC.world.cur, c0 = sp.cash; const reg = m.spots.find((s) => s.t === 'register'); HC.act.register(reg); const shelf = m.spots.find((s) => s.t === 'shelf'); HC.act.shelf(shelf); return { inside: sp.inside && sp.inside.b, obj: HC.under.objective(), till: sp.cash - c0, shelfTitle: T.title(), body: HC.ui.topModal() ? HC.ui.topModal().el.textContent.slice(0, 200) : null }; });
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  R.burg3 = await ev(() => { const a = T.click('Pearl Drops'); const m = HC.ui.topModal(); const btns = [...m.el.querySelectorAll('button')].map((e) => e.textContent).filter((t) => /basket|take|add/i.test(t)); return { a, btns }; });
  R.burg4 = await ev(() => { const a = T.click('basket') === 'ok' ? 'ok' : T.click('Add'); const bk = HC.shop.basket().length; T.closeAll(); HC.world.exit({ instant: true }); return { a, bk }; });
  await wait(900);
  R.burg5 = await ev(() => { const sp = HC.state.player; const out = { inside: sp.inside, stolen: sp.inv.filter((i) => i.stolen).map((i) => i.id), wanted: sp.wanted, burg: HC.under.burg, pending: HC.state.crime.pending.map((c) => c.kind), toasts: T.toasts() }; sp.wanted = 0; HC.state.crime.pending = []; HC.police.clear(); return out; });
  // 4 hold-up
  R.hold = await ev(() => { HC.debug.time(13); const shopB = HC.world.city.buildings.find((x) => x.def.shop === 'convenience').def.id; HC.world.enter(shopB, null, { instant: true }); const sp = HC.state.player, m = HC.world.cur, reg = m.spots.find((s) => s.t === 'register'); const guns = Object.values(HC.data.products).filter((p) => p.weapon && p.weapon.type !== 'melee'); HC.inv.add(guns[0].id, 1, { silent: true }); const it = sp.inv.find((i) => i.id === guns[0].id); HC.inv.equip(it.uid); HC.combat.draw(); const c0 = sp.cash; if (!reg) return { noReg: m.spots.map((s) => s.t) }; HC.act.register(reg); const t = T.title(), c = T.click('Empty the register'); const out = { gun: guns[0].id, drawn: HC.combat.isDrawn(), t, c, got: sp.cash - c0, wanted: sp.wanted, banned: HC.state.crime.banned[shopB], shopB }; HC.act.register(reg); out.again = T.toasts().pop(); T.closeAll(); HC.combat.holster(); HC.world.exit({ instant: true }); sp.wanted = 0; HC.state.crime.pending = []; HC.police.clear(); return out; });
  await wait(600);
  // 5 heist
  R.heist = await ev(() => { HC.state.under.rep.velvet = 12; HC.act.back({ back: 'crew_velvet' }); const t = T.title(), a = [T.click('Pingo stockroom'), T.click('Dov Halloran'), T.click('Benji Okoro'), T.click('Pip'), T.click('Take the job')]; return { t, a, heist: HC.state.under.heist, wp: HC.state.player.waypoint }; });
  R.heist2 = await ev(() => { HC.debug.time(23); HC.debug.tp('pingo'); const sp = HC.state.player, m = HC.world.cur; let c = null; for (const f of HC.interactors) { const x = f(m, sp.x, sp.y); if (x && x.verb === 'Start the job') c = x; } if (!c) return { none: [sp.x, sp.y, m.outdoor] }; const c0 = sp.cash; c.go(); return { label: c.label, haul: HC.state.under.haul, wanted: sp.wanted, rep: HC.state.under.rep.velvet, obj: HC.under.objective(), getaway: HC.traffic.vehicles().filter((v) => v.label === 'Getaway').length, loot: T.contra(), cash: sp.cash - c0, toasts: T.toasts() }; });
  await wait(500);
  R.heist3 = await ev(() => { const sp = HC.state.player, c0 = sp.cash; sp.wanted = 0; HC.state.crime.pending = []; HC.police.clear(); HC.time.skip(2); return { paid: sp.cash - c0, haul: HC.state.under.haul, cool: HC.state.under.cool.pingo }; });
  // 6 night run
  R.run = await ev(() => { HC.debug.time(22); HC.world.enter('local0', null, { instant: true }); HC.act.back({ back: 'crew_dock' }); const a = T.click('Take a night run'); HC.world.exit({ instant: true }); const s = HC.state.under, v = HC.under.runVeh; if (!v) return { a, none: true, toasts: T.toasts() }; s.run.hot = false; const ok = HC.traffic.enter(v); v.x = s.run.x; v.y = s.run.y; v.vx = v.vy = 0; return { a, ok, run: Object.assign({}, s.run), obj: HC.under.objective() }; });
  await wait(700);
  R.run2 = await ev(() => ({ run: HC.state.under.run, veh: HC.state.player.veh, rep: HC.state.under.rep.dock, toasts: T.toasts() }));
  // 7 card game
  R.cards = await ev(() => { const sp = HC.state.player, c0 = sp.cash; HC.act.back({ back: 'cardgame' }); const t = T.title(), log = []; let a = T.click('Ante $50'); for (let i = 0; i < 12; i++) { if (!HC.ui.topModal() || T.title() !== t) { log.push('raid'); break; } const b = T.click(i % 3 === 2 ? 'Raise' : i % 3 === 1 ? 'Fold' : 'Call'); const txt = (HC.ui.topModal().el.querySelector('.mb').textContent.match(/(You fold|Your [a-z ]+ beats|Everyone folds|[A-Z][a-z]+ [A-Za-z]+ shows)[^$]*\$[\d,]+/) || ['?'])[0]; log.push(b + ':' + txt.slice(0, 70)); T.click('Deal again'); } const cardsShown = HC.ui.topModal() ? HC.ui.topModal().el.querySelectorAll('.lz-card').length : -1; T.closeAll(); return { t, a, log, net: Math.round(sp.cash - c0), cardsShown, cashOk: isFinite(sp.cash) }; });
  await ev(() => { const sp = HC.state.player; sp.wanted = 0; HC.state.crime.pending = []; HC.police.clear(); });
  // 8 race
  R.race = await ev(() => { HC.debug.time(22); HC.player.teleport(2160, 1262); const sp = HC.state.player, m = HC.world.cur; let c = null; for (const f of HC.interactors) { const x = f(m, sp.x, sp.y); if (x && x.verb === 'Race') c = x; } if (!c) return { none: true }; c.go(); const t = T.title(), a = T.click('Arcadia Sprint'); const v = HC.traffic.spawn('h_kaze', 2160, 82 * 16 + 56, { dir: 1 }); window.RV = v; const ok = HC.traffic.enter(v); return { t, a, ok, race: HC.under.race && HC.under.race.stage, pts: HC.under.race && HC.under.race.pts, total: HC.under.race && HC.under.race.cum.slice(-1)[0], rivals: HC.under.race && HC.under.race.rivals.map((r) => Math.round(r.pace)) }; });
  await wait(1500); R.race2 = await ev(() => ({ stage: HC.under.race && HC.under.race.stage, obj: HC.under.objective() }));
  await wait(2600); R.race3 = await ev(() => ({ stage: HC.under.race && HC.under.race.stage, obj: HC.under.objective() }));
  if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
  for (let i = 0; i < 5; i++) { await ev((i) => { const r = HC.under.race; if (!r) return; const g = r.pts[r.cp]; RV.x = g.x; RV.y = g.y; RV.vx = RV.vy = 0; }, i); await wait(900); }
  R.race4 = await ev(() => { const sp = HC.state.player; const out = { race: HC.under.race && [HC.under.race.stage, HC.under.race.cp], rep: HC.state.under.rep.herons, toasts: T.toasts(), wanted: sp.wanted }; try { HC.traffic.exit(true); HC.traffic.remove(RV); } catch (e) { out.err = e.message; } sp.wanted = 0; HC.state.crime.pending = []; HC.police.clear(); return out; });
  // 9 chop shop
  R.chop = await ev(() => { HC.debug.time(13); HC.debug.tp('salvage'); const sp = HC.state.player; const cars = HC.traffic.vehicles().filter((v) => !v.owned && !v.ai && !v.moving && !v.job && v.kind !== 'own' && v.kind !== 'job'); const v = cars[0]; if (!v) return { nocar: true }; HC.traffic.take(v); const hot = HC.state.vehicles.filter((x) => x.stolen).map((x) => x.model); HC.act.back({ back: 'chopshop' }); const t = T.title(), body = HC.ui.topModal().el.textContent.slice(0, 400), c0 = sp.cash, a = T.click('Strip it yourself'); return { hot, t, body, a, got: sp.cash - c0, left: HC.state.vehicles.filter((x) => x.stolen).length, toasts: T.toasts() }; });
  // 10 arrest strips contraband; save/load keeps standing
  R.arrest = await ev(() => { const sp = HC.state.player; HC.inv.add('nolabel_bay_moonshine_jar', 2, { silent: true }); HC.state.under.haul = 500; const f0 = HC.state.crime.fines, n0 = T.contra(); sp.wanted = 1; HC.crime.arrest(); T.closeAll(); return { n0, n1: T.contra(), fines: HC.state.crime.fines - f0, haul: HC.state.under.haul }; });
  await wait(1200);
  R.save = await ev(() => { T.closeAll(); const rep = JSON.stringify(HC.state.under.rep); const ok = HC.game.save(); const raw = localStorage.getItem('hypercity.save.v1'); return { ok, rep, inSave: raw && JSON.stringify(JSON.parse(raw).under ? JSON.parse(raw).under.rep : (JSON.parse(raw).state || {}).under && JSON.parse(raw).state.under.rep) }; });
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? [...new Set(errs)].slice(0, 8).join('\n') : 'ok'); await b.close();
})();
