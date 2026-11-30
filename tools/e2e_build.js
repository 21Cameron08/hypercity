// Dev check: build mode with real mouse/keyboard input.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  await p.evaluate(() => { HC.state.player.cash = 5000; HC.realestate.rent('pilchard_1b'); const ps = Object.values(HC.data.products).filter((x) => x.furn); for (const k of ['bed_double', 'sofa', 'lamp_floor']) HC.inv.add(ps.find((x) => x.furn.kind === k).id, 1); HC.world.enter('pilchard', 'unit:pilchard_1b', { instant: true }); });
  await p.waitForTimeout(600); await p.keyboard.press('b'); await p.waitForTimeout(300);
  const n0 = await p.evaluate(() => HC.state.player.storage.length);
  await p.click('#ui .btn.sm >> nth=0'); await p.waitForTimeout(200);
  const pos = await p.evaluate(() => { const s = HC.render.toScreen(3 * 16 + 8, 6 * 16 + 8); return s; });
  await p.mouse.move(pos.x, pos.y); await p.waitForTimeout(150); await p.mouse.click(pos.x, pos.y); await p.waitForTimeout(500);
  const r1 = await p.evaluate(() => ({ placed: (HC.state.re.layouts.pilchard_1b || []).length, storage: HC.state.player.storage.length, on: HC.realestate.build.on }));
  await p.screenshot({ path: process.argv[2] || 'build.png' });
  await p.keyboard.press('b'); await p.waitForTimeout(200);
  const saved = await p.evaluate(() => { HC.game.save(true); const ok = HC.game.load(); return { ok, placed: (HC.state.re.layouts.pilchard_1b || []).length, map: HC.world.cur.id, objs: HC.world.cur.objs.filter((o) => o.uid).length }; });
  console.log(JSON.stringify({ n0, r1, saved })); console.log(errs.length ? errs.slice(0, 6).join('\n') : 'ok'); await b.close();
})();
