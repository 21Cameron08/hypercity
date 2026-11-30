const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/h.html');
  const r = await p.evaluate(() => { const out = []; for (const k in HC.art.furnDefs) { if (k === '_missing') continue; const d = HC.art.furnDefs[k]; const n = (d.variants && d.variants.length) || 1; for (let v = 0; v < n; v++) for (let rot = 0; rot < (d.rot ? 4 : 1); rot++) HC.art.furn(k, { v, rot }); out.push(k); } return out; });
  console.log('kinds:', r.length, '| errors:', errs.length); errs.slice(0, 12).forEach((e) => console.log(e)); await b.close();
})();
