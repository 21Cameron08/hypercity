// Dev check: enter every interior (and tower floor) and draw a frame; report any that throw while rendering.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const bad = await p.evaluate(() => {
    const out = [], maps = []; HC.debug.time(12);
    for (const id in HC.data.buildings) { maps.push([id, null]); for (const f of HC.data.buildings[id].floors || []) maps.push([id, f.id]); }
    for (const pid in HC.data.properties || {}) { maps.push([HC.data.properties[pid].b, 'unit:' + pid]); maps.push([HC.data.properties[pid].b, 'view:' + pid]); }
    for (const id of ['starlite', 'halcyon', 'lumen', 'resort']) maps.push([id, 'room']);
    for (const [id, f] of maps) {
      try { const m = HC.world.interior(id, f); if (!m) { out.push(id + (f ? ':' + f : '') + ' -> no map'); continue; } HC.world.cur = m; HC.state.player.x = m.entry.x; HC.state.player.y = m.entry.y; HC.render.snap = true; const R = HC.render; R.begin(m, { x: m.entry.x, y: m.entry.y }, m.env, 0.016); R.end(); R.begin(m, { x: m.pw / 2, y: 40 }, m.env, 0.016); R.end(); }
      catch (e) { out.push(id + (f ? ':' + f : '') + ' -> ' + e.message); }
    }
    return { n: maps.length, out };
  });
  console.log(bad.out.length ? bad.out.join('\n') : 'all ' + bad.n + ' interiors render'); await b.close();
})();
