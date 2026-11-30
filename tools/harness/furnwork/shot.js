const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/harness.html');
  const sheets = await p.evaluate(() => window.SHEETS); const kinds = await p.evaluate(() => window.KINDS);
  console.log('kinds', kinds.length);
  const only = process.argv.slice(2);
  for (const s of sheets) { if (only.length && !only.includes(s)) continue; const el = await p.$('#' + s); await el.screenshot({ path: __dirname + '/' + s + '.png' }); const bb = await el.boundingBox(); console.log(s, bb.width, bb.height); }
  if (errs.length) { console.log('ERRORS:\n' + errs.join('\n')); process.exitCode = 1; }
  await b.close();
})();
