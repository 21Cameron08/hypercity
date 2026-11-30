const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/h.html');
  const out = await p.evaluate(() => {
    const res = {};
    const t0 = performance.now();
    const q0 = {}; HC.market.tickers.forEach(t => q0[t] = HC.market.price(t));
    res.start = { idx: HC.market.price('VSE'), hist: HC.market.history('PNGO').length };
    res.startRel = HC.market.tickers.map(t => t + ':' + (HC.market.price(t) / HC.data.companies[t].p0).toFixed(2)).join(' ');
    const phases = [];
    HC.bus.on('econPhase', (ph) => phases.push(HC.time.day + ':' + ph));
    const regs = []; HC.bus.on('marketRegime', (r) => regs.push(HC.time.day + ':' + r));
    for (let d = 0; d < 224; d++) HC.time.skip(1440);
    res.ms = Math.round(performance.now() - t0);
    res.phases = phases; res.regs = regs.join(' ');
    res.econ = HC.econ.summary();
    res.endRel = HC.market.tickers.map(t => t + ':' + (HC.market.price(t) / q0[t]).toFixed(2)).join(' ');
    res.idx = HC.market.price('VSE');
    res.news = HC.state.news.length; res.newsSample = HC.state.news.slice(0, 8).map(n => n.cat + '| ' + n.head);
    res.jsonKB = Math.round(JSON.stringify(HC.state).length / 1024);
    return res;
  });
  console.log(JSON.stringify(out, null, 1)); console.log('ERRORS', errs);
  await b.close();
})();
