// Dev check: The Yards and The Anvil. An old save loads untouched, the district is built and reachable, tickets cost
// what the screen says, seats need a ticket, the tout is cash only, slips pay stake x odds (and nothing when they
// lose), arena jobs clock in on event nights only, Foundry Lofts rents.   usage: node tools/e2e_yards.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms); const R = [];
  const check = (name, ok, info) => { R.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + '  ' + JSON.stringify(info)); };
  const YARDS = ['anvil', 'tidehq', 'ironside', 'tideshop', 'longshot', 'finalbell', 'coyles', 'marlowe', 'foundryfranks', 'yardmart', 'foundrylofts', 'baseline', 'gantry', 'slagheap'];
  await ev(() => {
    window.T = {
      li: (re) => { const m = HC.ui.topModal(); return m ? [...m.el.querySelectorAll('.li, button')].find((e) => re.test(e.textContent)) : null; },
      closeAll() { let n = 0; while (HC.ui.topModal() && n++ < 8) HC.ui.topModal().close(); }, num: (s) => +String(s).replace(/[^0-9.]/g, ''),
      at(day, hr) { HC.state.time.min = day * 1440 + Math.round(hr * 60); HC.arena.sync(); },
      toasts: [], money: () => Math.round(HC.state.player.cash * 100) / 100
    };
    const t0 = HC.ui.toast; HC.ui.toast = (t, k) => { T.toasts.push(String(t)); return t0(t, k); };
    HC.debug.weather('clear');
  });

  // 1. an old save, made before the east side existed, still loads where it was
  let r = await ev((raw) => { const ok = HC.game.load(raw), sp = HC.state.player; return { ok, x: sp.x, y: sp.y, cash: sp.cash, arena: !!HC.state.arena && !!HC.state.arena.res, solid: HC.world.city.solid[(sp.y >> 4) * HC.world.city.W + (sp.x >> 4)], res: HC.npc.residents.length }; }, fs.readFileSync(path.join(__dirname, 'fixtures/save_before_east.json'), 'utf8'));
  check('old save loads in place with arena state added', r.ok && r.x === 3112 && r.y === 1572 && r.cash === 9520 && r.arena && !r.solid, r);

  // 2. the district is built: every building placed, every door reachable on foot from Millbrook Rd, interiors build
  r = await ev((ids) => {
    const C = HC.world.city, G = HC.data.grid, W = C.W, H = C.H, sx = G.yardsX - 6, sy = G.HY[3] + 1, seen = new Uint8Array(W * H), q = [sy * W + sx]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (seen[j] || C.solid[j]) continue; seen[j] = 1; q.push(j); } }
    const out = { missing: [], unreachable: [], bad: [], district: [] };
    for (const id of ids) {
      const B = C.bById[id]; if (!B) { out.missing.push(id); continue; }
      if (!seen[(B.door.ty + 1) * W + B.door.tx]) out.unreachable.push(id);
      if (C.districtAt(B.door.tx * 16, (B.door.ty + 1) * 16) !== 'yards') out.district.push(id);
      try { HC.world.enter(id, null, { instant: true }); const m = HC.world.cur, def = HC.data.buildings[id]; if (!m.spots.some((s) => s.t === 'exit')) out.bad.push(id + ':no exit'); if (def.jobs && def.jobs.length && !(m.spots.some((s) => s.t === 'hire') && m.spots.some((s) => s.t === 'clock'))) out.bad.push(id + ':no hire/clock'); HC.world.exit({ street: true, instant: true }); } catch (e) { out.bad.push(id + ':' + e.message); }
    }
    out.metro = C.spots.filter((s) => s.t === 'metro').map((s) => s.name).includes('The Anvil'); out.bus = C.spots.filter((s) => s.t === 'bus' && s.x > G.yardsX * 16).length;
    out.carts = C.spots.filter((s) => s.t === 'vendor' && s.x > G.yardsX * 16).map((s) => s.menu + ':' + HC.catalog.menu(s.menu).length); out.W = W;
    return out;
  }, YARDS);
  check('all 14 buildings placed, reachable, in The Yards, with working interiors', !r.missing.length && !r.unreachable.length && !r.bad.length && !r.district.length, r);
  check('metro stop "The Anvil", bus stops and both food carts exist', r.metro && r.bus >= 4 && r.carts.length === 2 && r.carts.every((c) => +c.split(':')[1] > 0), { metro: r.metro, bus: r.bus, carts: r.carts });

  // fresh game from here on (the quick start: $1,000 cash, no bank account)
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await wait(1500);
  await ev(() => {
    window.T = {
      li: (re) => { const m = HC.ui.topModal(); return m ? [...m.el.querySelectorAll('.li, button')].find((e) => re.test(e.textContent)) : null; },
      closeAll() { let n = 0; while (HC.ui.topModal() && n++ < 8) HC.ui.topModal().close(); }, num: (s) => +String(s).replace(/[^0-9.]/g, ''),
      at(day, hr) { HC.state.time.min = day * 1440 + Math.round(hr * 60); HC.arena.sync(); },
      toasts: [], money: () => Math.round(HC.state.player.cash * 100) / 100
    };
    const t0 = HC.ui.toast; HC.ui.toast = (t, k) => { T.toasts.push(String(t)); return t0(t, k); };
    HC.debug.weather('clear'); HC.debug.cash(9000);
  });

  // 3. the week: dark Monday and Wednesday, three games, a concert, a fight
  r = await ev(() => [0, 1, 2, 3, 4, 5, 6, 8].map((d) => (HC.arena.eventOn(d) || { kind: '-' }).kind).join(','));
  check('calendar is Tue/Fri/Sun games, Thu concert, Sat fight, dark Mon and Wed', r === '-,game,-,concert,game,fight,game,game', r);

  // 4. box office: the price on the button is the money that moves; one ticket per event
  r = await ev(() => {
    T.at(1, 13); const ev0 = HC.arena.eventOn(1); ev0.sellout = false; const c0 = T.money();
    HC.svc.boxoffice(); T.li(/Tonight/).click(); const e = T.li(/Lower bowl/), shown = T.num(e.textContent.match(/\$[\d,.]+/)[0]); e.click();
    const paid = Math.round((c0 - T.money()) * 100) / 100, held = HC.arena.ticket(1); T.closeAll();
    HC.svc.boxoffice(); const again = T.li(/Tonight/), dis = again.disabled || /disabled|off/.test(again.className) || /Ticket held/.test(again.textContent); T.closeAll();
    return { shown, paid, held, heldShown: dis };
  });
  check('box office charges the listed price and records the ticket', r.shown > 0 && r.paid === r.shown && r.held === 'lower' && r.heldShown, r);

  // 5. the seat: not before doors, then the evening passes and the ticket is used up
  r = await ev(() => {
    const n = HC.state.player.needs, out = {}; T.toasts.length = 0; HC.svc.seat(); out.early = T.toasts.join(' | '); out.tEarly = HC.time.hour;
    T.at(1, 18.5); const fun0 = n.fun; n.fun = 20; HC.svc.seat(); out.end = HC.time.hour; out.day = HC.time.day; out.fun = n.fun - 20; out.ticket = HC.arena.ticket(1); out.result = HC.arena.result(1) && HC.arena.result(1).head; out.modal = !!HC.ui.topModal(); T.closeAll();
    out.news = (HC.state.news && JSON.stringify(HC.state.news).includes(out.result)); out.rec = HC.arena.record(); return out;
  });
  check('seat refuses before 6 PM, then runs to 10 PM, lifts fun and uses the ticket', /Doors open/.test(r.early) && r.tEarly === 13 && r.end === 22 && r.day === 1 && r.fun >= 20 && !r.ticket && !!r.result && r.rec.w + r.rec.l === 1, r);

  // 6. no ticket, no seat; a sold-out night sells only the floor after noon
  r = await ev(() => {
    const out = {}; T.at(4, 18.5); T.toasts.length = 0; const t = HC.time.min; HC.svc.seat(); out.noTicket = T.toasts.join(' | '); out.moved = HC.time.min - t;
    T.at(4, 13); HC.arena.eventOn(4).sellout = true; HC.svc.boxoffice(); T.li(/Tonight/).click(); const up = T.li(/Upper bowl/), fl = T.li(/Courtside/), c0 = T.money(); up.click(); out.upperOff = up.disabled || /Sold out/.test(up.textContent); out.upperCharged = c0 - T.money();
    out.floorOpen = !fl.disabled && !/Sold out/.test(fl.textContent); out.held = HC.arena.ticket(4); T.closeAll(); return out;
  });
  check('seat needs a ticket; sold-out night keeps only the floor on sale', /need a ticket/.test(r.noTicket) && r.moved === 0 && r.upperOff && r.upperCharged === 0 && r.floorOpen && !r.held, r);

  // 7. the tout: outside on event afternoons, 2.2x face, cash only
  r = await ev(() => {
    const out = {}, sp = HC.state.player; T.at(4, 16); const tout = HC.npc.customs.find((a) => a.name === 'Ticket tout'); out.there = !!tout; if (!tout) return out;
    const B = HC.world.city.bById.anvil; out.near = Math.abs(tout.x - B.tx * 16) < 64; out.blocked = HC.world.city.solid[(tout.y >> 4) * HC.world.city.W + (tout.x >> 4)];
    const c0 = T.money(); sp.cash = 5; T.toasts.length = 0; tout.onInteract(tout); let e = T.li(/Upper bowl/); const shown = T.num(e.textContent.match(/\$[\d,.]+/)[0]); e.click(); out.broke = T.toasts.join(' | '); out.heldBroke = HC.arena.ticket(4); T.closeAll();
    sp.cash = c0; tout.onInteract(tout); e = T.li(/Upper bowl/); e.click(); out.shown = shown; out.paid = Math.round((c0 - T.money()) * 100) / 100; out.held = HC.arena.ticket(4); T.closeAll();
    T.at(2, 16); out.darkDay = !!HC.npc.customs.find((a) => a.name === 'Ticket tout' && !a.gone); return out;
  });
  check('tout appears on event afternoons, charges his price in cash, gone on dark days', r.there && r.near && !r.blocked && /in cash/.test(r.broke) && !r.heldBroke && r.paid === r.shown && r.shown > 0 && r.held === 'upper' && !r.darkDay, r);

  // 8. Longshot: a winning slip pays stake x odds in cash, a losing one pays nothing, and the window shuts at 7 PM
  const bet = async (day, stake, forceWin) => {
    await ev(([day]) => { T.at(day, 13); T.closeAll(); HC.svc.sportsbook(); T.c0 = T.money(); const card = [...HC.ui.topModal().el.querySelectorAll('.card')].find((c) => /Tonight/.test(c.textContent)); T.odds = +card.querySelector('.num').textContent.replace('×', ''); card.querySelector('button').click(); }, [day]);
    await wait(80);
    return ev(([day, stake, forceWin]) => {
      const m = HC.ui.topModal(), inp = m.el.querySelector('input'); inp.value = stake; [...m.el.querySelectorAll('button')].find((e) => /Place the bet/.test(e.textContent)).click();
      const out = { odds: T.odds, staked: Math.round((T.c0 - T.money()) * 100) / 100 }; const b0 = HC.state.arena.bets[HC.state.arena.bets.length - 1]; out.open = b0 && b0.state;
      const evd = HC.arena.eventOn(day); HC.state.arena.res[day] = [forceWin ? 0 : 0.9999, 0.5, 0.5, 0.5]; out.early = HC.arena.result(day);
      T.closeAll(); T.at(day, 19.5); HC.svc.sportsbook(); out.closed = ![...HC.ui.topModal().el.querySelectorAll('.card')].some((c) => /Tonight/.test(c.textContent) && c.querySelector('button')); T.closeAll();
      T.at(day, 22.1); out.state = HC.state.arena.bets[HC.state.arena.bets.length - 1].state; const c1 = T.money(); HC.svc.sportsbook(); const col = T.li(/^Collect/); out.collect = col ? T.num(col.textContent) : 0; if (col) col.click(); out.got = Math.round((T.money() - c1) * 100) / 100;
      out.twice = !!T.li(/^Collect/); T.closeAll(); return out;
    }, [day, stake, forceWin]);
  };
  r = await bet(6, 40, true);
  check('winning slip: stake leaves, result hidden until 10 PM, window pays stake x odds once', r.staked === 40 && r.open === 'open' && r.early === null && r.closed && r.state === 'won' && r.got === Math.round(40 * r.odds * 100) / 100 && r.collect === r.got && !r.twice, r);
  r = await bet(8, 25, false);
  check('losing slip: stake is gone and nothing is paid', r.staked === 25 && r.state === 'lost' && r.got === 0 && r.collect === 0, r);
  r = await ev(() => { T.at(11, 13); HC.debug.cash(20000); HC.svc.sportsbook(); const st = HC.state.arena; const card = () => [...HC.ui.topModal().el.querySelectorAll('.card')].find((c) => /Tonight/.test(c.textContent)); st.bets.push({ id: 'x', day: 11, pick: 0, side: 'x', stake: 4998, odds: 2, state: 'open', paid: false }); T.closeAll(); HC.svc.sportsbook(); const dis = [...card().querySelectorAll('button')].every((e) => e.disabled); st.bets.pop(); T.closeAll(); return { dis }; });
  check('house limit: no more slips once an event is at $5,000', r.dis, r);

  // 9. arena work: hired at the desk, shifts only on event nights inside the window, and it pays
  r = await ev(async () => {
    const out = {}, J = HC.jobs; HC.minigames.start = (t, c, cb) => { out.game = t; setTimeout(() => cb && cb({ score: 0.95, done: true, stats: {} }), 0); };
    T.closeAll(); HC.world.enter('anvil', null, { instant: true }); const m = HC.world.cur, hireSpot = m.spots.find((s) => s.t === 'hire'), clock = m.spots.find((s) => s.t === 'clock');
    out.openings = J.openings('anvil').map((o) => o.job).join(','); J.debug.hire('anvil', 'concessions'); out.hired = (J.current() || {}).id;
    T.toasts.length = 0; T.at(14, 17); HC.act.clock(clock); out.darkDay = T.toasts.join(' | ');
    T.toasts.length = 0; T.at(15, 12); HC.act.clock(clock); out.tooEarly = T.toasts.join(' | ');
    T.at(15, 17); const c0 = T.money(), bank0 = JSON.stringify(HC.state.bank || {}).length; HC.act.clock(clock); await new Promise((res) => setTimeout(res, 400));
    out.endHour = HC.time.hour; out.modal = HC.ui.topModal() ? HC.ui.topModal().el.textContent.replace(/\s+/g, ' ').slice(0, 260) : null; out.cashUp = Math.round((T.money() - c0) * 100) / 100; out.shifts = (J.current() || {}).shifts; T.closeAll();
    HC.world.exit({ street: true, instant: true }); return out;
  });
  check('concessions: no shift on a dark day or before 4 PM, then a paid five-hour shift on the orders game', /No shifts today/.test(r.darkDay) && /Shifts start between/.test(r.tooEarly) && r.hired === 'concessions' && r.game === 'orders' && r.endHour === 22 && /\$\d/.test(r.modal || ''), r);

  // 10. Foundry Lofts: three units listed, renting one takes three weeks' rent and gives you the keys
  r = await ev(() => { const RE = HC.realestate, c0 = T.money(), rent = RE.rentOf('foundry_studio'); const ok = RE.rent('foundry_studio'); const out = { rent, paid: Math.round((c0 - T.money()) * 100) / 100, ok, holds: RE.holds('foundry_studio'), home: (RE.home() || {}).id }; HC.world.enter('foundrylofts', 'unit:foundry_studio', { instant: true }); out.inside = HC.world.cur.name; out.atHome = RE.atHome(); HC.world.exit({ street: true, instant: true }); out.all = ['foundry_1b', 'foundry_loft'].map((id) => RE.rentOf(id)); T.closeAll(); return out; });
  check('Foundry Lofts studio rents for three weeks up front and is home', r.ok && r.holds && r.paid === r.rent * 3 && r.home === 'foundry_studio' && r.atHome && r.all.every((n) => n > r.rent), r);

  // 11. event night: residents head for The Anvil and the district is told to fill up; the clinic uses its own name
  r = await ev(() => {
    const out = {}; T.at(22, 18.6); out.buzz = HC.arena.buzz(); T.at(21, 18.6); out.buzzDark = HC.arena.buzz();
    HC.world.enter('ironside', null, { instant: true }); const s = HC.world.cur.spots.find((x) => x.svc === 'clinic'); out.clinicSpot = !!s; if (s) { HC.act.svc(s); out.clinic = HC.ui.topModal() ? HC.ui.topModal().el.textContent.slice(0, 60) : null; T.closeAll(); } HC.world.exit({ street: true, instant: true }); return out;
  });
  check('district buzzes on event nights only; Ironside clinic is named Ironside', r.buzz && !r.buzzDark && (!r.clinicSpot || /Ironside/.test(r.clinic || '')), r);

  console.log(errs.length ? 'CONSOLE ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n') : 'no console errors');
  console.log(R.every(Boolean) && !errs.length ? 'ALL ' + R.length + ' PASS' : 'SOME FAILED');
  await b.close(); process.exit(R.every(Boolean) && !errs.length ? 0 : 1);
})();
