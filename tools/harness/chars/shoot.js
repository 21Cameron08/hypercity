const { chromium } = require('playwright');
(async () => {
  const which = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1, viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/harness.html');
  for (const w of which) {
    if (w === 'perf') { console.log(JSON.stringify(await p.evaluate(() => R.perf()))); continue; }
    const [name, arg, arg2] = w.split(':');
    await p.evaluate(([n, a, a2]) => R[n](a ? +a : undefined, a2 ? +a2 : undefined), [name, arg, arg2]);
    await (await p.$('#out')).screenshot({ path: __dirname + '/' + w.replace(/:/g, '_') + '.png' });
  }
  await b.close();
  if (errs.length) { console.log('ERRORS:\n' + errs.join('\n')); process.exit(1); } else console.log('ok');
})();
