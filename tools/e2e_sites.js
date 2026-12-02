// Dev check: the six extra websites (js/ui/web_sites.js), driven by real typing in the address bar.
// usage: node tools/e2e_sites.js <shotDir>
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), SD = process.argv[2], R = {};
  const shot = (n) => (SD ? p.screenshot({ path: SD + '/' + n }) : null);
  const typeIn = async (sel, text) => { await p.click(sel, { clickCount: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type(text, { delay: 5 }); await p.keyboard.press('Enter'); await wait(250); };
  const st = () => ev(() => ({ url: HC.web.cur(), tab: document.querySelector('.wb-tab').textContent, text: HC.web.page().textContent.slice(0, 200) }));
  await ev(() => { HC.debug.cash(500); HC.debug.time(13); HC.web.open(); }); await wait(300);
  for (const q of ['college courses', 'pingo', 'where to eat', 'monstrum cards', 'lottery', 'crown exchange', 'undertow']) { await typeIn('.wb-addr', q); R['search:' + q] = await ev(() => [...document.querySelectorAll('.bc-hit .bc-url')].map((x) => x.textContent)); }
  await typeIn('.wb-addr', 'pvcc.edu'); R.pvcc = await st(); R.pvccRows = await ev(() => HC.web.page().querySelectorAll('.cc-table tr').length); await shot('w2_pvcc.png');
  await typeIn('.wb-addr', 'pvcc.edu/enrol'); R.enrol = await ev(() => { HC.web.page().querySelector('button').click(); return { steps: HC.web.page().querySelectorAll('.cc-steps li').length, wp: HC.state.player.waypoint }; });
  await typeIn('.wb-addr', 'veritypedia.pv'); R.vp = await st(); await shot('w2_vp.png');
  await typeIn('.wb-addr', 'veritypedia.pv/wiki/downtown'); R.vpDistrict = await st(); await shot('w2_vp_d.png');
  await typeIn('.wb-addr', 'veritypedia.pv/wiki/pingo'); R.vpBrand = await st();
  await typeIn('.wb-addr', 'rateverity.pv'); R.rv = await ev(() => ({ n: HC.web.page().querySelectorAll('.rv-item').length, first: HC.web.page().querySelector('.rv-item').textContent, head: HC.web.page().querySelector('.rv-body .sm').textContent })); await shot('w2_rv.png');
  await typeIn('.wb-addr', 'rateverity.pv/shop'); R.rvShop = await ev(() => { const pg = HC.web.page(); pg.querySelector('.rv-item button').click(); return { n: pg.querySelectorAll('.rv-item').length, wp: HC.state.player.waypoint.label }; });
  await typeIn('.wb-addr', 'rateverity.pv/out'); R.rvOut = await ev(() => HC.web.page().querySelectorAll('.rv-item').length);
  await ev(() => { HC.inv.add('monstrum_mudlet', 2, { silent: true }); });
  await typeIn('.wb-addr', 'cardex.pv'); R.cx = await ev(() => ({ sum: HC.web.page().querySelector('.cx-sum').textContent, rows: HC.web.page().querySelectorAll('.cx-table tr').length, own: HC.web.page().querySelectorAll('.cx-table tr.own').length })); await shot('w2_cx.png');
  await typeIn('.wb-addr', 'cardex.pv/gloomie'); R.cxGloomie = await ev(() => HC.web.page().querySelectorAll('.cx-table tr').length);
  // lottery: buy a ticket that will hit exactly, one lucky dip, then pass midnight
  await typeIn('.wb-addr', 'veritylotto.pv');
  R.lotto = await ev(() => { const day = HC.time.day, r = HC.RNG((((HC.state.seed | 0) ^ (day * 15485863 + 3)) >>> 0)), d = [0, 0, 0].map(() => Math.floor(r.f() * 10)); const pg = HC.web.page(), sel = pg.querySelectorAll('.lt-sel'); sel.forEach((s, i) => { s.value = String(d[i]); s.dispatchEvent(new Event('change')); }); const cash0 = HC.state.player.cash; pg.querySelectorAll('button')[0].click(); HC.web.page().querySelectorAll('button')[1].click(); return { draw: d, tix: HC.state.web.lotto.tix, spent: cash0 - HC.state.player.cash }; });
  await shot('w2_lotto.png');
  R.lottoDraw = await ev(() => { const c0 = HC.state.player.cash; HC.time.skip(60 * 12); const L = HC.state.web.lotto; return { last: L.last, won: HC.state.player.cash - c0, tixLeft: L.tix.length }; });
  await typeIn('.wb-addr', 'veritylotto.pv'); R.lottoAfter = await ev(() => HC.web.page().textContent.slice(-230)); await shot('w2_lotto2.png');
  await typeIn('.wb-addr', 'undertow.pv'); R.utStranger = await st();
  await ev(() => { HC.state.rep.street = 14; HC.under.reveal('chopshop'); }); await typeIn('.wb-addr', 'undertow.pv'); R.utKnown = await ev(() => HC.web.page().textContent.slice(0, 600)); await shot('w2_ut.png');
  await typeIn('.wb-addr', 'verityledger.com/blotter'); R.hint = await ev(() => /undertow\.pv/.test(HC.web.page().textContent));
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no console errors'); await b.close();
})();
