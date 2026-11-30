const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + __dirname + '/sheet.html');
  const r = await p.evaluate(() => {
    const out = { n: 0, byCls: {}, bad: [], buyable: 0 };
    for (const m of Object.values(HC.data.vehicles)) {
      out.n++; out.byCls[m.cls] = (out.byCls[m.cls] || 0) + 1; if (!m.service) out.buyable++;
      for (let d = 0; d < 4; d++) for (const cond of [100, 30, 10]) {
        const v = HC.art.vehicle(m.id, m.colors[0], d, { cond, mods: cond === 100 ? { tint: 1, spoiler: 1, rims: '#c9a13a', stripe: '#fff', underglow: '#3ff0ff' } : null, frame: 1 });
        if (!v || !v.img || !v.glow || !(v.fw > 0) || !(v.fh > 0) || !v.lights.head.length || !v.lights.tail.length) out.bad.push(m.id + ':' + d);
        if (v.img.height < v.fh) out.bad.push(m.id + ':' + d + ' img shorter than footprint');
      }
    }
    return out;
  });
  console.log(JSON.stringify(r)); console.log('errors', errs.length, errs.slice(0, 5));
  await b.close();
})();
