const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1 });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + __dirname + '/sheet.html');
  const args = JSON.parse(process.argv[2] || '{}');
  const ids = await p.evaluate((a) => Object.values(HC.data.vehicles).filter(m => !a.cls || a.cls.includes(m.cls)).map(m => m.id), args);
  const n = args.per || 12;
  for (let i = 0, k = 0; i < ids.length; i += n, k++) {
    const [w, h] = await p.evaluate(([ids, o]) => renderSheet(ids, o), [ids.slice(i, i + n), args.opt || {}]);
    await p.setViewportSize({ width: w, height: h });
    await p.screenshot({ path: __dirname + '/' + (args.name || 'sheet') + k + '.png' });
  }
  console.log('models', ids.length, 'errors', errs.length); errs.slice(0, 8).forEach(e => console.log(e));
  await b.close();
})();
