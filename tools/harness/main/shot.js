const { chromium } = require('playwright');
(async () => {
  const [url, out, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w || 1600, height: +h || 900 }, deviceScaleFactor: 1 });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(1200);
  await p.screenshot({ path: out, fullPage: true });
  if (errs.length) console.log('ERRORS:\n' + errs.slice(0, 15).join('\n')); else console.log('ok');
  await b.close();
})();
