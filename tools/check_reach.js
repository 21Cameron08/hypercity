// Dev check: flood-fill every interior from its entrance and report interaction spots the player cannot reach.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const bad = await p.evaluate(() => {
    const out = [], W = HC.world;
    const maps = [];
    for (const id in HC.data.buildings) { const d = HC.data.buildings[id]; maps.push([id, null]); for (const f of d.floors || []) maps.push([id, f.id]); }
    for (const [id, f] of maps) {
      let m; try { m = W.interior(id, f); } catch (e) { out.push(id + ' ERR ' + e.message); continue; }
      const G = 4, gw = Math.ceil(m.pw / G), gh = Math.ceil(m.ph / G), seen = new Uint8Array(gw * gh), q = [];
      const ok = (gx, gy) => !W.blocked(m, gx * G - 4, gy * G - 4, 8, 5);
      const sx = Math.round(m.entry.x / G), sy = Math.round(m.entry.y / G); q.push(sx, sy); seen[sy * gw + sx] = 1;
      while (q.length) { const y = q.pop(), x = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || seen[ny * gw + nx]) continue; if (!ok(nx, ny)) continue; seen[ny * gw + nx] = 1; q.push(nx, ny); } }
      for (const s of m.spots) { const r = (s.r || 14) - 1; let hit = false; for (let gy = Math.floor((s.y - r) / G); gy <= (s.y + r) / G && !hit; gy++) for (let gx = Math.floor((s.x - r) / G); gx <= (s.x + r) / G; gx++) { if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue; if (seen[gy * gw + gx] && Math.hypot(gx * G - s.x, gy * G - s.y) < r) { hit = true; break; } } if (!hit) out.push(id + (f ? ':' + f : '') + ' -> ' + s.t + (s.svc ? ':' + s.svc : '') + ' "' + s.label + '"'); }
    }
    return out;
  });
  console.log(bad.length ? bad.join('\n') : 'all spots reachable'); if (errs.length) console.log(errs.join('\n')); await b.close();
})();
