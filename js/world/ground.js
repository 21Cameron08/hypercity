/* HYPERCITY — ground tile painter for the city map (roads, sidewalks by district, grass by season, water, sand...).
   HC.world.paintCityTile(map, g, tx, ty, x, y, season) paints one 16x16 tile at pixel (x,y) of a chunk canvas. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, world = HC.world, TT = HC.TT, R = px.rect, sh = px.shade;
  const r01 = HC.rand01;
  const WALKS = {
    downtown: ['#9c9ba3', '#85848d', '#adacb4', 8, 8], oldtown: ['#9a897b', '#837264', '#a99a8c', 8, 4], ent: ['#827f8f', '#6d6a7a', '#918e9e', 8, 8],
    industrial: ['#8a8882', '#74726c', '#98968f', 16, 16], intl: ['#b0977c', '#987f66', '#bfa88e', 8, 8], waterfront: ['#c2b9a4', '#a9a08b', '#d0c8b4', 16, 8], suburb: ['#c4c2ba', '#aba9a1', '#d2d0c8', 16, 16], yards: ['#93908a', '#7c7972', '#a19e97', 16, 16], hills: ['#bdb9b0', '#a4a097', '#cbc7be', 8, 8]
  };
  const GRASS = [['#63a852', '#4f8f45', '#7dbf5e'], ['#4f9647', '#3f7d3d', '#66ad53'], ['#8a9a48', '#74843c', '#a3ad56'], ['#8fa38a', '#7a8f78', '#dfe8e6']];
  const isRoad = (t) => t === TT.ROAD || t === TT.PARK || t === TT.CROSS;

  world.paintCityTile = function (map, g, tx, ty, x, y, season) {
    const W = map.W, t = map.tile[ty * W + tx], mk = map.mark[ty * W + tx];
    const at = (dx, dy) => { const xx = tx + dx, yy = ty + dy; return xx < 0 || yy < 0 || xx >= W || yy >= map.H ? TT.VOID : map.tile[yy * W + xx]; };
    const seed = tx * 73856093 ^ ty * 19349663;
    const sp = (col, p, s) => px.speckle(g, x, y, 16, 16, col, p, seed + (s || 0));
    switch (t) {
      case TT.ROAD: case TT.PARK: case TT.CROSS: {
        R(g, x, y, 16, 16, '#3d3c47'); sp('#484752', 0.1, 1); sp('#33323c', 0.08, 2);
        if (r01(tx, ty, 5) < 0.05) { const cx = x + 3 + (seed & 7), cy = y + 3 + ((seed >> 3) & 7); px.line(g, cx, cy, cx + 4, cy + 3, '#2c2b34'); px.line(g, cx + 4, cy + 3, cx + 6, cy + 2, '#2c2b34'); }
        if (r01(tx, ty, 6) < 0.012 && t === TT.ROAD) { px.ellipse(g, x + 8, y + 8, 4, 3, '#33323c'); px.ellipse(g, x + 8, y + 8, 3, 2, '#4a4954'); R(g, x + 6, y + 8, 5, 1, '#33323c'); }
        if (r01(tx, ty, 7) < 0.03) { g.globalAlpha = 0.25; px.ellipse(g, x + 7, y + 9, 5, 3, '#1c1b24'); g.globalAlpha = 1; }
        if (t === TT.CROSS) {
          if (mk === 8) for (let k = 1; k < 16; k += 5) R(g, x + 1, y + k, 14, 3, '#d6d3cc');       /* across a street: bars run E-W */
          else for (let k = 1; k < 16; k += 5) R(g, x + k, y + 1, 3, 14, '#d6d3cc');
          sp('#3d3c47', 0.1, 9);
        } else if (mk === 1) { for (let k = 0; k < 16; k++) if (((tx * 16 + k) >> 3) % 2 === 0) px.pix(g, x + k, y + 15, '#d9b23a'); }  /* centre line */
        else if (mk === 3) { for (let k = 0; k < 16; k++) if (((ty * 16 + k) >> 3) % 2 === 0) px.pix(g, x + 15, y + k, '#d9b23a'); }
        else if (mk === 7) { R(g, x, y + 15, 16, 1, '#55545e'); if (tx % 2 === 0) { R(g, x, y, 1, 9, '#bdbab3'); R(g, x, y, 4, 1, '#bdbab3'); } }  /* parking ticks */
        /* stop lines where a lane meets a crosswalk */
        if (t === TT.ROAD) {
          if (mk === 2 && at(1, 0) === TT.CROSS) R(g, x + 13, y, 2, 16, '#d6d3cc');
          if (mk === 1 && at(-1, 0) === TT.CROSS) R(g, x + 1, y, 2, 16, '#d6d3cc');
          if (mk === 3 && at(0, 1) === TT.CROSS) R(g, x, y + 13, 16, 2, '#d6d3cc');
          if (mk === 4 && at(0, -1) === TT.CROSS) R(g, x, y + 1, 16, 2, '#d6d3cc');
        }
        break;
      }
      case TT.WALK: {
        const dn = world.DIST[map.dist[ty * W + tx]], c = WALKS[dn] || WALKS.downtown;
        R(g, x, y, 16, 16, c[0]); sp(c[2], 0.07, 1); sp(c[1], 0.05, 2);
        const pw = c[3], ph = c[4];
        for (let j = 0; j < 16; j += ph) { R(g, x, y + j, 16, 1, c[1]); const off = dn === 'oldtown' && ((j / ph) & 1) ? pw / 2 : 0; for (let i = off; i < 16; i += pw) R(g, x + i, y + j, 1, ph, c[1]); }
        if (dn === 'intl' && (tx + ty) % 2 === 0) { px.pix(g, x + 4, y + 4, c[2]); px.pix(g, x + 12, y + 12, c[2]); px.pix(g, x + 12, y + 4, '#c9785a'); px.pix(g, x + 4, y + 12, '#c9785a'); }
        if (dn === 'industrial' && r01(tx, ty, 3) < 0.25) { const cx = x + (seed & 7) + 2; px.line(g, cx, y + 2, cx + 3, y + 9, '#5f5d58'); px.line(g, cx + 3, y + 9, cx + 1, y + 14, '#5f5d58'); if (r01(tx, ty, 4) < 0.4) { px.pix(g, cx + 3, y + 8, '#5a8f45'); px.pix(g, cx + 4, y + 9, '#6fb84f'); } }
        if ((dn === 'ent' || dn === 'oldtown') && r01(tx, ty, 8) < 0.2) px.pix(g, x + (seed & 15), y + ((seed >> 4) & 15), dn === 'ent' ? '#c9a0b8' : '#5f5348');
        /* curbs */
        const cl = '#d2cec5', cd = '#55535d';
        if (isRoad(at(0, 1))) { R(g, x, y + 13, 16, 2, cl); R(g, x, y + 15, 16, 1, cd); }
        if (isRoad(at(0, -1))) { R(g, x, y, 16, 2, cl); R(g, x, y + 2, 16, 1, sh(c[0], -0.2)); }
        if (isRoad(at(1, 0))) { R(g, x + 13, y, 2, 16, cl); R(g, x + 15, y, 1, 16, cd); }
        if (isRoad(at(-1, 0))) { R(g, x, y, 2, 16, cl); R(g, x + 2, y, 1, 16, sh(c[0], -0.2)); }
        break;
      }
      case TT.PLAZA: {
        const dn = world.DIST[map.dist[ty * W + tx]], warm = dn === 'intl' || dn === 'oldtown';
        const b = warm ? '#b5a288' : '#a9a8ae', l = warm ? '#9b8870' : '#8f8e96', h = warm ? '#c6b49a' : '#bcbbc2';
        R(g, x, y, 16, 16, b); sp(h, 0.08, 1); sp(l, 0.05, 2);
        R(g, x, y, 16, 1, l); R(g, x, y, 1, 16, l);
        if ((tx + ty) % 2 === 0) { R(g, x + 6, y + 6, 5, 5, h); R(g, x + 7, y + 7, 3, 3, warm ? '#c9785a' : '#8a94a8'); }
        break;
      }
      case TT.ALLEY: {
        R(g, x, y, 16, 16, '#4b4954'); sp('#585661', 0.14, 1); sp('#3d3b46', 0.12, 2);
        for (let j = 0; j < 16; j += 4) for (let i = ((j >> 2) & 1) * 3; i < 16; i += 6) if (r01(tx * 16 + i, ty * 16 + j, 4) < 0.5) { R(g, x + i, y + j, 5, 3, '#54525d'); R(g, x + i, y + j + 3, 5, 1, '#3d3b46'); }
        if (r01(tx, ty, 9) < 0.1) R(g, x + 3, y + 5, 9, 6, '#403e49');
        break;
      }
      case TT.LOT: {
        R(g, x, y, 16, 16, '#45444e'); sp('#504f59', 0.1, 1); sp('#3a3943', 0.08, 2);
        R(g, x, y, 1, 16, '#c9c6bf'); if (tx % 4 === 0) { px.pix(g, x + 7, y + 13, '#c9c6bf'); }
        break;
      }
      case TT.CONC: case TT.DOCK: {
        const b = t === TT.DOCK ? '#8b8a8c' : '#84837f';
        R(g, x, y, 16, 16, b); sp(sh(b, 0.12), 0.08, 1); sp(sh(b, -0.18), 0.06, 2);
        if (tx % 2 === 0) R(g, x, y, 1, 16, sh(b, -0.25)); if (ty % 2 === 0) R(g, x, y, 16, 1, sh(b, -0.25));
        if (r01(tx, ty, 3) < 0.12) { g.globalAlpha = 0.2; px.ellipse(g, x + 8, y + 8, 6, 4, '#2a2630'); g.globalAlpha = 1; }
        if (t === TT.DOCK && at(0, 1) === TT.WATER) { for (let i = 0; i < 16; i += 4) { R(g, x + i, y + 12, 2, 3, '#e8b830'); R(g, x + i + 2, y + 12, 2, 3, '#2a2630'); } R(g, x, y + 15, 16, 1, '#3a3640'); }
        if (t === TT.DOCK && at(1, 0) === TT.WATER) R(g, x + 14, y, 2, 16, '#e8b830');
        if (t === TT.DOCK && at(-1, 0) === TT.WATER) R(g, x, y, 2, 16, '#e8b830');
        break;
      }
      case TT.GRASS: case TT.LAWN: case TT.GREEN: case TT.FOREST: {
        const c = GRASS[season]; let b = c[0], d = c[1], l = c[2];
        if (t === TT.FOREST) { b = sh(c[1], -0.18); d = sh(c[1], -0.35); l = c[1]; }
        if (t === TT.GREEN) { b = sh(c[2], 0.08); d = c[0]; l = sh(c[2], 0.2); }
        R(g, x, y, 16, 16, b);
        if (t === TT.LAWN) { if ((tx >> 0) % 2 === 0) R(g, x, y, 16, 16, sh(b, 0.06)); sp(d, 0.05, 1); sp(l, 0.05, 2); }
        else { sp(d, 0.14, 1); sp(l, 0.1, 2); for (let k = 0; k < 3; k++) { const gx = x + (HC.hash(tx, ty, k) & 15), gy = y + ((HC.hash(tx, ty, k + 9) & 15)); if (gy > y + 1) { px.pix(g, gx, gy, d); px.pix(g, gx, gy - 1, l); } } }
        if (season === 0 && t === TT.GRASS && r01(tx, ty, 4) < 0.3) px.pix(g, x + (seed & 15), y + ((seed >> 4) & 15), ['#f6d960', '#f4efe6', '#e56aa8'][seed & 3] || '#f6d960');
        if (season === 2 && r01(tx, ty, 4) < 0.35) px.pix(g, x + (seed & 15), y + ((seed >> 4) & 15), ['#c9682e', '#d9a84e', '#a2513d'][(seed >> 2) % 3]);
        if (season === 3) { sp('#eef3f6', t === TT.FOREST ? 0.18 : 0.42, 5); }
        /* soft edge against paving */
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const n = at(dx, dy); if (n === TT.WALK || n === TT.PATH || n === TT.PLAZA || n === TT.CONC) { if (dy === 1) R(g, x, y + 15, 16, 1, d); if (dy === -1) R(g, x, y, 16, 1, d); if (dx === 1) R(g, x + 15, y, 1, 16, d); if (dx === -1) R(g, x, y, 1, 16, d); } }
        break;
      }
      case TT.DIRT: R(g, x, y, 16, 16, '#8a6f52'); sp('#9c8262', 0.15, 1); sp('#6f573f', 0.12, 2); if (r01(tx, ty, 3) < 0.2) R(g, x + (seed & 7) + 2, y + ((seed >> 3) & 7) + 3, 3, 2, '#5f4a36'); break;
      case TT.SAND: {
        R(g, x, y, 16, 16, '#dcc591'); sp('#e8d5a6', 0.16, 1); sp('#c4ac78', 0.1, 2);
        if (r01(tx, ty, 3) < 0.08) { px.pix(g, x + 5, y + 7, '#f4efe6'); px.pix(g, x + 6, y + 7, '#e0a0a0'); }
        if (at(0, 1) === TT.WATER) { R(g, x, y + 11, 16, 5, '#c9b17c'); R(g, x, y + 14, 16, 2, '#b8c8b8'); }
        if (at(0, -1) === TT.BOARD) R(g, x, y, 16, 2, '#b89c68');
        break;
      }
      case TT.WATER: {
        const deep = at(0, -1) === TT.WATER && at(0, -2) === TT.WATER;
        R(g, x, y, 16, 16, deep ? '#23608f' : '#2a6f9e'); sp('#2f7aa8', 0.1, 1); sp('#1f5580', 0.08, 2);
        const n = at(0, -1); if (n !== TT.WATER && n !== TT.VOID) { R(g, x, y, 16, 2, '#cfe9ee'); R(g, x, y + 2, 16, 1, '#7fc0d8'); for (let i = 0; i < 16; i += 3) px.pix(g, x + i + (seed & 1), y + 3, '#cfe9ee'); }
        break;
      }
      case TT.BOARD: {
        R(g, x, y, 16, 16, '#a9814f'); for (let j = 0; j < 16; j += 4) { R(g, x, y + j + 3, 16, 1, '#7d5c36'); R(g, x, y + j, 16, 1, '#bb9360'); const off = ((ty * 4 + (j >> 2)) % 3) * 5; R(g, x + off, y + j, 1, 3, '#7d5c36'); px.pix(g, x + off + 1, y + j + 1, '#5f4426'); }
        sp('#8f6c40', 0.04, 1);
        if (at(0, 1) === TT.SAND || at(0, 1) === TT.WATER) { R(g, x, y + 14, 16, 2, '#5f4426'); }
        break;
      }
      case TT.PATH: R(g, x, y, 16, 16, '#c9bfa6'); sp('#d8cfb8', 0.14, 1); sp('#b0a68c', 0.12, 2); for (let k = 0; k < 2; k++) px.pix(g, x + (HC.hash(tx, ty, k) & 15), y + (HC.hash(tx, ty, k + 4) & 15), '#9a9078'); break;
      case TT.POOL: {
        R(g, x, y, 16, 16, '#4ab8d8'); sp('#7fd8ec', 0.1, 1); sp('#38a0c4', 0.08, 2);
        for (let k = 0; k < 2; k++) { const cx = x + (HC.hash(tx, ty, k) & 11), cy = y + 2 + (HC.hash(tx, ty, k + 3) & 11); px.line(g, cx, cy, cx + 3, cy + 1, '#b8f0f8'); }
        const cp = '#f4efe6', cs = '#2f8fb0';
        if (at(0, -1) !== TT.POOL) { R(g, x, y, 16, 2, cp); R(g, x, y + 2, 16, 2, cs); } if (at(0, 1) !== TT.POOL) R(g, x, y + 14, 16, 2, cp);
        if (at(-1, 0) !== TT.POOL) R(g, x, y, 2, 16, cp); if (at(1, 0) !== TT.POOL) R(g, x + 14, y, 2, 16, cp);
        break;
      }
      case TT.COURT: {
        R(g, x, y, 16, 16, '#3f8f6a'); sp('#4a9c76', 0.08, 1);
        const wl = '#e8ece6';
        if (at(0, -1) !== TT.COURT) R(g, x, y + 1, 16, 1, wl); if (at(0, 1) !== TT.COURT) R(g, x, y + 14, 16, 1, wl);
        if (at(-1, 0) !== TT.COURT) R(g, x + 1, y, 1, 16, wl); if (at(1, 0) !== TT.COURT) R(g, x + 14, y, 1, 16, wl);
        break;
      }
      case TT.FLOOR: R(g, x, y, 16, 16, '#2a2733'); break;
      default: R(g, x, y, 16, 16, '#1a1722');
    }
  };

  /* animated water glints (4 frames, 16x16, transparent) */
  world.waterFx = function (f) {
    return px.cache('waterfx' + f, () => px.sprite(16, 16, (g) => {
      const pts = [[2, 3], [9, 6], [5, 11], [13, 13], [12, 2]];
      pts.forEach((p, i) => { const k = (i + f) % 4; if (k === 0) { R(g, p[0], p[1], 3, 1, '#9fd6ea'); } else if (k === 1) { R(g, p[0] - 1, p[1], 5, 1, '#6fb8d8'); px.pix(g, p[0] + 1, p[1], '#dff6fb'); } else if (k === 2) R(g, p[0] + 1, p[1], 2, 1, '#5aa8cc'); });
    }));
  };
})();
