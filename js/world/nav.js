/* HYPERCITY — pathfinding. A* over a map's tile cost grid (map.cost: 0 = blocked, higher = less pleasant).
   HC.nav.path(map, x0, y0, x1, y1, opts)      -> [[x, y], ...] waypoints in px, or null       (synchronous)
   HC.nav.request(map, x0, y0, x1, y1, opts, cb) queue a search; cb(path | null) within a few frames (budgeted)
   HC.nav.reachable(map, x0, y0, x1, y1)       -> bool
   HC.nav.nearestWalkable(map, x, y, maxR)     -> {x, y} px centre of the closest walkable tile, or null
   HC.nav.grid(map)                            -> Float32Array costs used for this map (interiors: furniture blocked)
   opts: { maxNodes, noCache, smooth:false }
   Routes are cached per map by start/goal tile (LRU), so door-to-door commutes are found once. */
(function () {
  'use strict';
  const HC = window.HC, T = 16;
  const nav = (HC.nav = { searches: 0, hits: 0 });
  const S = new Map();                          // per-map scratch: {g, f, par, stamp, heap, n, cost}
  const SQ2 = 1.41421356;

  /* cost grid: the city uses map.cost directly; interiors also block tiles covered by solid furniture */
  nav.grid = function (map) {
    if (map._navGrid && map._navRects === (map.rects ? map.rects.length : 0)) return map._navGrid;
    let c = map.cost;
    if (map.interior && map.rects) {
      c = new Float32Array(map.cost); const W = map.W;
      for (const r of map.rects) {
        if (r.off) continue;
        const x0 = Math.max(0, Math.floor((r.x + 5) / T)), x1 = Math.min(W - 1, Math.floor((r.x + r.w - 6) / T)), y0 = Math.max(0, Math.floor((r.y + 5) / T)), y1 = Math.min(map.H - 1, Math.floor((r.y + r.h - 5) / T));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c[y * W + x] = 0;
      }
      /* keep the doorway open */
      if (map.entry) { const ex = map.entry.x >> 4, ey = map.entry.y >> 4; if (map.cost[ey * W + ex] > 0) c[ey * W + ex] = map.cost[ey * W + ex]; }
    }
    map._navGrid = c; map._navRects = map.rects ? map.rects.length : 0;
    return c;
  };
  nav.invalidate = function (map) { if (map) { map._navGrid = null; map._navCache = null; } };

  function scratch(map) {
    let s = S.get(map.id);
    const n = map.W * map.H;
    if (!s || s.n !== n) { s = { n, g: new Float32Array(n), f: new Float32Array(n), par: new Int32Array(n), stamp: new Uint32Array(n), closed: new Uint32Array(n), heap: new Int32Array(n + 8), cur: 0 }; S.set(map.id, s); }
    return s;
  }

  nav.nearestWalkable = function (map, x, y, maxR) {
    const c = nav.grid(map), W = map.W, H = map.H, tx = HC.clamp(Math.floor(x / T), 0, W - 1), ty = HC.clamp(Math.floor(y / T), 0, H - 1);
    if (c[ty * W + tx] > 0) return { x: tx * T + 8, y: ty * T + 8, tx, ty };
    maxR = maxR || 8;
    for (let r = 1; r <= maxR; r++) {
      let best = null, bd = 1e9;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const xx = tx + i, yy = ty + j; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        if (c[yy * W + xx] > 0) { const d = i * i + j * j + c[yy * W + xx] * 0.3; if (d < bd) { bd = d; best = { x: xx * T + 8, y: yy * T + 8, tx: xx, ty: yy }; } }
      }
      if (best) return best;
    }
    return null;
  };

  function astar(map, sx, sy, gx, gy, maxNodes) {
    const c = nav.grid(map), W = map.W, H = map.H, s = scratch(map);
    const g = s.g, f = s.f, par = s.par, stamp = s.stamp, closed = s.closed, heap = s.heap;
    const cur = ++s.cur; if (cur > 4e9) { s.stamp.fill(0); s.closed.fill(0); s.cur = 1; }
    let hn = 0;
    const push = (i) => { let k = hn++; heap[k] = i; const fi = f[i]; while (k > 0) { const p = (k - 1) >> 1; if (f[heap[p]] <= fi) break; heap[k] = heap[p]; k = p; } heap[k] = i; };
    const pop = () => { const top = heap[0]; const last = heap[--hn]; if (hn > 0) { let k = 0; const fl = f[last]; for (;;) { let ch = k * 2 + 1; if (ch >= hn) break; if (ch + 1 < hn && f[heap[ch + 1]] < f[heap[ch]]) ch++; if (f[heap[ch]] >= fl) break; heap[k] = heap[ch]; k = ch; } heap[k] = last; } return top; };
    const start = sy * W + sx, goal = gy * W + gx;
    g[start] = 0; f[start] = 0; par[start] = -1; stamp[start] = cur; push(start);
    let nodes = 0;
    while (hn > 0) {
      const i = pop(); if (closed[i] === cur) continue; closed[i] = cur;
      if (i === goal) return true;
      if (++nodes > maxNodes) return false;
      const x = i % W, y = (i / W) | 0, gi = g[i];
      for (let d = 0; d < 8; d++) {
        const dx = d === 0 || d === 4 || d === 5 ? 1 : d === 1 || d === 6 || d === 7 ? -1 : 0;
        const dy = d === 2 || d === 4 || d === 6 ? 1 : d === 3 || d === 5 || d === 7 ? -1 : 0;
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx, cj = c[j]; if (!(cj > 0) || closed[j] === cur) continue;
        let step = cj;
        if (d >= 4) { if (!(c[y * W + xx] > 0) || !(c[yy * W + x] > 0)) continue; step = cj * SQ2; }   // no corner cutting
        const ng = gi + step;
        if (stamp[j] !== cur || ng < g[j]) {
          g[j] = ng; par[j] = i; stamp[j] = cur;
          const ax = Math.abs(xx - gx), ay = Math.abs(yy - gy);
          f[j] = ng + (ax > ay ? ax + ay * 0.4142 : ay + ax * 0.4142) * 1.02;
          push(j);
        }
      }
    }
    return false;
  }

  /* line of sight on the cost grid that never crosses a tile worse than `lim` */
  function clear(c, W, x0, y0, x1, y1, lim) {
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, x = x0, y = y0;
    for (;;) {
      const v = c[y * W + x]; if (!(v > 0) || v > lim) return false;
      if (x === x1 && y === y1) return true;
      const e2 = e * 2;
      if (e2 > -dy && e2 < dx) { /* diagonal step: both orthogonal neighbours must be open */ if (!(c[y * W + x + sx] > 0) || !(c[(y + sy) * W + x] > 0)) return false; }
      if (e2 > -dy) { e -= dy; x += sx; }
      if (e2 < dx) { e += dx; y += sy; }
    }
  }

  nav.path = function (map, x0, y0, x1, y1, opts) {
    opts = opts || {};
    const a = nav.nearestWalkable(map, x0, y0, 6), b = nav.nearestWalkable(map, x1, y1, 6);
    if (!a || !b) return null;
    const W = map.W, key = a.tx + ',' + a.ty + '>' + b.tx + ',' + b.ty;
    let cache = map._navCache; if (!cache) cache = map._navCache = new Map();
    let tiles = opts.noCache ? null : cache.get(key);
    if (tiles !== undefined && tiles !== null) { cache.delete(key); cache.set(key, tiles); nav.hits++; }
    else if (tiles === undefined || opts.noCache) {
      nav.searches++;
      const ok = a.tx === b.tx && a.ty === b.ty ? true : astar(map, a.tx, a.ty, b.tx, b.ty, opts.maxNodes || 90000);
      tiles = null;
      if (ok) {
        const s = scratch(map), raw = []; let i = b.ty * W + b.tx; const st = a.ty * W + a.tx;
        if (a.tx === b.tx && a.ty === b.ty) raw.push(i); else { while (i !== -1) { raw.push(i); if (i === st) break; i = s.par[i]; } raw.reverse(); }
        /* string-pull: drop intermediate tiles while the straight line stays on ground no worse than the stretch it replaces */
        const c = nav.grid(map), out = [raw[0]];
        if (opts.smooth === false) { for (let k = 1; k < raw.length; k++) out.push(raw[k]); }
        else {
          let k = 0;
          while (k < raw.length - 1) {
            let far = k + 1, lim = Math.max(c[raw[k]], c[raw[k + 1]]);
            const ax = raw[k] % W, ay = (raw[k] / W) | 0;
            for (let j = k + 2; j < raw.length && j < k + 60; j++) {
              if (c[raw[j]] > lim) lim = c[raw[j]];
              if (clear(c, W, ax, ay, raw[j] % W, (raw[j] / W) | 0, lim + 0.01)) far = j;
            }
            out.push(raw[far]); k = far;
          }
        }
        tiles = new Int32Array(out);
      }
      if (!opts.noCache) { cache.set(key, tiles); if (cache.size > 900) { const it = cache.keys(); for (let n = 0; n < 150; n++) cache.delete(it.next().value); } }
    }
    if (!tiles) return null;
    const pts = [];
    for (let k = 0; k < tiles.length; k++) pts.push([(tiles[k] % W) * T + 8, ((tiles[k] / W) | 0) * T + 8]);
    /* exact end points when they are themselves walkable */
    const c = nav.grid(map);
    const ok = (x, y) => x >= 0 && y >= 0 && x < map.pw && y < map.ph && c[(y >> 4) * W + (x >> 4)] > 0;
    if (ok(x1 | 0, y1 | 0)) { if (pts.length > 1 || tiles.length === 1) pts[pts.length - 1] = [x1, y1]; }
    if (ok(x0 | 0, y0 | 0) && pts.length > 1) pts[0] = [x0, y0];
    return pts;
  };
  nav.reachable = function (map, x0, y0, x1, y1) { return !!nav.path(map, x0, y0, x1, y1); };
  nav.length = function (pts) { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return d; };

  /* ---------- budgeted queue ---------- */
  const queue = [];
  nav.request = function (map, x0, y0, x1, y1, opts, cb) {
    if (typeof opts === 'function') { cb = opts; opts = null; }
    const r = { map, x0, y0, x1, y1, opts, cb, dead: false }; queue.push(r); return r;
  };
  nav.cancel = function (r) { if (r) r.dead = true; };
  nav.pending = () => queue.length;
  nav.pump = function (budgetMs, maxN) {
    const t0 = performance.now(); let n = 0;
    while (queue.length && n < (maxN || 6)) {
      const r = queue.shift(); if (r.dead) continue;
      let p = null; try { p = nav.path(r.map, r.x0, r.y0, r.x1, r.y1, r.opts); } catch (e) { console.error('[nav]', e); }
      n++; try { r.cb(p); } catch (e) { console.error('[nav cb]', e); }
      if (performance.now() - t0 > (budgetMs || 3)) break;
    }
  };
  HC.reg({ id: 'nav', update() { nav.pump(3, 8); } });
})();
