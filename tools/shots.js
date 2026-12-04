// Dev helper: screenshot the street in front of each named building. usage: node tools/shots.js outDir id1,id2,... [hour] [weather]
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const out = process.argv[2], ids = process.argv[3].split(','), hour = +(process.argv[4] || 13), wx = process.argv[5] || 'clear';
  for (const id of ids) { const r = await p.evaluate(([id, hour, wx]) => { HC.debug.time(hour); HC.debug.weather(wx); const bb = HC.world.city.bById[id]; if (!bb) return 'no building ' + id; HC.player.teleport(bb.door.tx * 16 + 8, bb.door.ty * 16 + 30); HC.render.snap = true; return HC.world.city.districtAt(bb.x, bb.y) + ' ' + bb.def.name; }, [id, hour, wx]); await p.waitForTimeout(900); await p.screenshot({ path: out + '/shot_' + id + '.png' }); console.log(id, '->', r); }
  console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n') : 'no console errors'); await b.close(); })();
