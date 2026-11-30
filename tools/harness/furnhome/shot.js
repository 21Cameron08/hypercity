const { chromium } = require('playwright');
(async () => {
  const [name, kinds, vars, scale] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/sheet.html?k=' + encodeURIComponent(kinds) + '&var=' + encodeURIComponent(vars || '{}') + '&s=' + (scale || 4));
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 15000 }).catch(() => errs.push('never ready'));
  await p.screenshot({ path: __dirname + '/' + name + '.png', fullPage: true });
  await b.close();
  if (errs.length) { console.log('ERRORS:\n' + errs.join('\n')); process.exit(1); } else console.log('ok ' + name);
})();
