const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 700 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + __dirname + '/harness.html');
  await p.evaluate(() => {
    document.body.innerHTML = ''; const S = 5;
    const list = [['door_inner', { v: 2 }], ['door_inner', { v: 2, item: '7' }], ['door_inner', { v: 2, item: '3B' }], ['wheelchair', {}], ['crate', { v: 0 }], ['crate', { v: 1 }], ['crate', { v: 3 }], ['gym_rack', {}], ['cable_spool', {}], ['mugshot_wall', {}], ['ticker_board', { v: 1 }], ['locker', { item: '4', v: 0 }], ['bike_machine', {}], ['forklift', { rot: 0 }], ['rope_post', {}], ['barrel', { v: 'hazard', c: '#d1423f' }], ['teller_counter', { w: 3 }], ['stairs', {}], ['elevator', {}]];
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 620; cv.id = 'c'; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#8f8a7e'; g.fillRect(0, 0, 1200, 620);
    let x = 6, y = 6, rh = 0; for (const [k, o] of list) { const f = HC.art.furn(k, o); const w = f.img.width * S, h = f.img.height * S; if (x + w > 1190) { x = 6; y += rh + 8; rh = 0; } g.drawImage(f.img, x, y, w, h); x += w + 8; rh = Math.max(rh, h); }
    document.body.appendChild(cv);
  });
  await (await p.$('#c')).screenshot({ path: __dirname + '/crop.png' });
  if (errs.length) { console.log('ERR', errs.join('\n')); process.exitCode = 1; }
  await b.close();
})();
