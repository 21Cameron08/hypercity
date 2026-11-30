// Dev check: real keyboard play of the first minute — walk, enter a door, use a desk, leave.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const out = {};
  const pos = () => p.evaluate(() => ({ x: Math.round(HC.state.player.x), y: Math.round(HC.state.player.y), map: HC.world.cur.id, target: HC.player.target && HC.player.target.label }));
  out.start = await pos();
  await p.keyboard.down('d'); await p.waitForTimeout(900); await p.keyboard.up('d'); out.walked = await pos();
  await p.keyboard.down('a'); await p.waitForTimeout(900); await p.keyboard.up('a');
  await p.keyboard.down('w'); await p.waitForTimeout(250); await p.keyboard.up('w'); out.atDoor = await pos();
  await p.keyboard.press('e'); await p.waitForTimeout(700); out.inside = await pos();
  await p.keyboard.down('w'); await p.waitForTimeout(700); await p.keyboard.up('w'); out.atDesk = await pos();
  await p.keyboard.press('e'); await p.waitForTimeout(500); out.modal = await p.evaluate(() => { const m = document.querySelector('.modal .h2'); return m && m.textContent; });
  if (out.modal) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  await p.keyboard.down('s'); await p.waitForTimeout(1600); await p.keyboard.up('s'); await p.waitForTimeout(500); out.left = await pos();
  await p.keyboard.press('Tab'); await p.waitForTimeout(500); out.phone = await p.evaluate(() => HC.phone.isOpen);
  await p.screenshot({ path: process.argv[2] || 'walk.png' });
  console.log(JSON.stringify(out, null, 1)); console.log(errs.length ? [...new Set(errs)].slice(0, 6).join('\n') : 'ok'); await b.close();
})();
