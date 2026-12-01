// Dev check: police respond in person — foot officers, cruisers, arrest by hand, and losing the heat by hiding.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const R = {}; const ev = (f, a) => p.evaluate(f, a); const wait = (ms) => p.waitForTimeout(ms);
  const snap = () => ev(() => { const sp = HC.state.player, U = HC.police.units.filter((a) => !a.down); return { wanted: sp.wanted, officers: U.length, nearest: U.length ? Math.round(Math.min(...U.map((a) => Math.hypot(a.x - sp.x, a.y - sp.y)))) : null, cars: HC.police.cars.length, carDist: HC.police.cars.length ? Math.round(Math.min(...HC.police.cars.map((v) => Math.hypot(v.x - sp.x, v.y - sp.y)))) : null, modal: (document.querySelector('.modal .h2') || {}).textContent || null, record: HC.state.crime.record.length }; });
  await ev(() => { HC.debug.time(13); HC.debug.weather('clear'); HC.debug.tp('okafor'); });
  await wait(9000); R.patrol = await snap();
  // 1 star: stand still and get arrested by an officer who walks up
  await ev(() => { HC.crime.commit('theft', { value: 30, seen: true }); });
  for (let i = 0; i < 30; i++) { await wait(1000); const s = await snap(); if (s.modal) { R.arrest1 = Object.assign({ secs: i + 1 }, s); break; } if (i === 29) R.arrest1 = Object.assign({ timeout: true }, s); }
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await ev(() => { const t = HC.ui.topModal(); if (t) t.close(); });
  // 2 stars: a cruiser should come and unload
  await ev(() => { HC.debug.tp('drip1'); HC.state.player.wanted = 2; HC.state.crime.pending = [{ kind: 'theft', value: 100 }]; });
  let best = null; for (let i = 0; i < 26; i++) { await wait(1000); const s = await snap(); if (s.cars && (best == null || s.carDist < best.carDist)) best = Object.assign({ secs: i + 1 }, s); if (s.modal) { R.arrest2 = Object.assign({ secs: i + 1 }, s); break; } }
  R.cruiser = best; if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
  await ev(() => { const t = HC.ui.topModal(); if (t) t.close(); });
  // hiding: wanted, unseen, indoors -> heat fades without an arrest
  R.hide = await ev(() => { HC.police.clear(); HC.debug.tp('thrift'); HC.state.player.wanted = 1; HC.state.crime.heatT = 0; HC.world.enter('thrift', null, { instant: true }); return true; });
  await wait(1000); await ev(() => { HC.time.skip(35); }); await wait(500); R.hidden = await snap();
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? [...new Set(errs)].slice(0, 6).join('\n') : 'ok'); await b.close();
})();
