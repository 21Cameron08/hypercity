// Dev check: the in-game internet (js/ui/web.js), driven by real typing in the Beacon box and the address bar.
// usage: node tools/e2e_web.js [shotDir]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), SD = process.argv[2], R = {};
  const shot = (n) => (SD ? p.screenshot({ path: SD + '/' + n }) : null);
  const typeIn = async (sel, text) => { await p.click(sel, { clickCount: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type(text, { delay: 8 }); await p.keyboard.press('Enter'); await wait(250); };
  const state = () => ev(() => ({ url: HC.web.cur(), tab: document.querySelector('.wb-tab').textContent, text: HC.web.page().textContent.slice(0, 220), top: (HC.ui.topModal() || {}).tag }));

  await ev(() => { HC.debug.cash(3000); HC.time.skip(1440 * 2); HC.debug.time(13); HC.debug.weather('clear'); const c = HC.state.crime; c.fines = 240; c.record.push({ t: HC.time.min - 300, kind: 'shoplifting', value: 35 }); });
  await wait(300);
  // open the way the player does: a laptop from the Belongings screen, then "Go online"
  R.viaLaptop = await ev(() => { HC.inv.add('tandem_tandem_book_14', 1, { silent: true }); const it = HC.state.player.inv.find((i) => i.id === 'tandem_tandem_book_14'); HC.inv.use(it.uid); const m = HC.ui.topModal(), opts = [...m.el.querySelectorAll('.li .t')].map((x) => x.textContent); m.el.querySelector('.li.click').click(); return { opts, top: HC.ui.topModal().tag }; });
  await wait(300); await shot('web_1_beacon.png');

  await typeIn('.bc-in', 'news'); R.searchNews = await ev(() => ({ url: HC.web.cur(), hits: [...document.querySelectorAll('.bc-hit')].map((x) => x.querySelector('.bc-url').textContent) })); await shot('web_2_results.png');
  await p.click('.bc-hit .bc-ttl'); await wait(250); R.ledger = await state(); await shot('web_3_ledger.png');
  await typeIn('.wb-addr', 'verityledger.com/markets'); R.markets = await state();
  await typeIn('.wb-addr', 'verityledger.com/blotter'); R.blotter = await state();

  await typeIn('.wb-addr', 'portverity.gov'); R.gov = await state(); await shot('web_4_gov.png');
  await typeIn('.wb-addr', 'https://www.portverity.gov/fines'); await shot('web_5_fines.png');
  R.fines = await ev(() => { const c = HC.state.crime, before = c.fines, cash0 = HC.state.player.cash, bank0 = JSON.stringify(HC.state.bank || {}).length; const btn = [...HC.web.page().querySelectorAll('button')].find((x) => /Pay/.test(x.textContent)); const label = btn && btn.textContent; if (btn) btn.click(); return { url: HC.web.cur(), before, label, after: c.fines, cashSpent: cash0 - HC.state.player.cash, rows: HC.web.page().querySelectorAll('.gv-table tr').length, stillButton: !![...HC.web.page().querySelectorAll('button')].find((x) => /Pay/.test(x.textContent)) }; });
  await typeIn('.wb-addr', 'portverity.gov/districts'); R.districts = await ev(() => ({ url: HC.web.cur(), rows: HC.web.page().querySelectorAll('.gv-table tr').length }));
  await typeIn('.wb-addr', 'portverity.gov/forecast'); R.forecast = await ev(() => ({ days: HC.web.page().querySelectorAll('.gv-day').length, first: HC.web.page().querySelector('.gv-day').textContent }));

  // searching in plain words from the address bar, then following a result
  await typeIn('.wb-addr', 'cheap rooms to rent'); R.searchRooms = await ev(() => ({ url: HC.web.cur(), hits: [...document.querySelectorAll('.bc-hit .bc-url')].map((x) => x.textContent) }));
  await typeIn('.wb-addr', 'harborlist.pv'); await shot('web_6_harborlist.png');
  R.wanted = await ev(() => {
    const pg = HC.web.page(), ads = [...pg.querySelectorAll('.hl-ad')], first = ads[0], title = first.querySelector('.hl-t').textContent.replace('WANTED: ', ''), pays = first.querySelector('.hl-p').textContent, status0 = first.querySelector('.right .sm').textContent;
    const pr = Object.values(HC.data.products).find((q) => q.name === title); HC.inv.add(pr.id, 1, { silent: true }); window.WANT = pr.id; return { n: ads.length, title, pays, status0, shop: HC.catalog.listPrice(pr.id), pawn: HC.catalog.value(pr.id, 100) };
  });
  await typeIn('.wb-addr', 'harborlist.pv/wanted');
  R.sell = await ev(() => { const cash0 = HC.state.player.cash, pg = HC.web.page(), btn = pg.querySelector('.hl-ad button'); const label = btn && btn.textContent; if (btn) btn.click(); return { label, got: HC.state.player.cash - cash0, stillHave: HC.inv.has(WANT), firstNow: HC.web.page().querySelector('.hl-ad').textContent.slice(-12) }; });
  await typeIn('.wb-addr', 'harborlist.pv/forsale'); await shot('web_7_forsale.png');
  R.buy = await ev(() => { const sp = HC.state.player, pg = HC.web.page(), ads = [...pg.querySelectorAll('.hl-ad')], n0 = sp.inv.length + (sp.storage || []).length, money0 = sp.cash + (HC.bank.balance ? HC.bank.balance() : 0); const ad = ads.find((x) => x.querySelector('button')), title = ad.querySelector('.hl-t').textContent, meta = ad.querySelector('.sm').textContent, btn = ad.querySelector('button'), label = btn.textContent; btn.click();
    const pr = Object.values(HC.data.products).find((q) => q.name === title), it = sp.inv.concat(sp.storage || []).filter((i) => i.id === pr.id).pop(); return { n: ads.length, title, meta, label, added: sp.inv.length + sp.storage.length - n0, cond: it && it.cond, cashNow: sp.cash, sold: [...HC.web.page().querySelectorAll('.hl-ad .pill')].length }; });
  await typeIn('.wb-addr', 'harborlist.pv/wheels'); R.wheels = await ev(() => ({ n: HC.web.page().querySelectorAll('.hl-ad').length, first: (HC.web.page().querySelector('.hl-ad') || {}).textContent }));
  await typeIn('.wb-addr', 'harborlist.pv/rooms'); R.rooms = await ev(() => { const pg = HC.web.page(), n = pg.querySelectorAll('.hl-ad').length, first = pg.querySelector('.hl-ad').textContent; pg.querySelector('.hl-ad button').click(); return { n, first, waypoint: HC.state.player.waypoint }; });

  await typeIn('.wb-addr', 'pingo.com'); R.unknownSite = await state(); await shot('web_8_unknown.png');
  await typeIn('.wb-addr', 'zzz qqq'); R.noResults = await state();
  await p.click('.wb-btn'); await wait(200); R.back = await state();
  // letters typed in the box must not reach the game (I = bag, M = map, E = use, Tab = phone)
  await p.click('.wb-btn[title="Home"]'); await wait(200); await p.click('.bc-in'); await p.keyboard.type('time me in'); await wait(200);
  R.typing = await ev(() => ({ value: document.querySelector('.bc-in').value, top: HC.ui.topModal().tag, modals: document.querySelectorAll('.modal').length }));
  R.history = await ev(() => HC.state.web.hist.slice(0, 6));
  await ev(() => { while (HC.ui.topModal()) HC.ui.topModal().close(); });
  R.library = await ev(() => { HC.svc.librarian({}); const m = HC.ui.topModal(), o = [...m.el.querySelectorAll('.li .t')].map((x) => x.textContent); m.el.querySelectorAll('.li')[1].click(); const t = HC.ui.topModal().tag; HC.ui.topModal().close(); return { o, opened: t }; });
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no console errors');
  await b.close();
})();
