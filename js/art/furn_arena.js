/* HYPERCITY — arena fixtures: the stands (with a crowd that fills up) and the event floor (court, ring or stage).
   arena_stand   o.v 0..2 = empty / filling / full, facing south (faces); 3..5 = the same seen from behind
   arena_floor   o.v 0 bare · 1 court · 2 court, game on · 3 ring · 4 ring, fight on · 5 stage · 6 stage, show on
   odds_board    wall board for the sportsbook                                                                  */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, art = HC.art, P = px.PAL;
  const S = px.shade, R = px.rect, X = px.pix, HL = px.hline, VL = px.vline;
  const D = (k, def) => art.defFurn(k, def);
  const r01 = (a, b, c) => HC.rand01(a, b, c);
  const SHIRTS = ['#3f74c9', '#ffb52e', '#f4efe6', '#3f74c9', '#2b4a86', '#d1423f', '#5d6470', '#ffb52e', '#4f9a52', '#3f74c9'];
  const HAIR = ['#2a2018', '#5a3a24', '#c9a45a', '#16121f', '#8a8794', '#a2513d'];

  D('arena_stand', {
    w: 2, d: 1, rise: 4, scalable: true, frames: 2, fps: 1.6, label: 'Stand',
    draw(g, o, W, H) {
      const v = (o.v | 0) % 6, fill = [0, 0.45, 0.93][v % 3], back = v >= 3, c = o.c || '#2b4a86', f = o.frame | 0;
      R(g, 0, 0, W, H, '#1b1a24'); R(g, 0, H - 2, W, 2, '#0f0e14');
      for (let y = 4, row = 0; y + 8 <= H; y += 8, row++) {
        R(g, 0, y - 1, W, 1, '#2a2833');
        for (let x = 0, col = 0; x + 8 <= W; x += 8, col++) {
          R(g, x + 1, y, 6, 7, S(c, -0.35)); R(g, x + 1, y, 6, 2, c); X(g, x + 1, y, S(c, 0.3));
          const h1 = r01(col, row, 71 + (o.w | 0));
          if (h1 >= fill) continue;
          const sh = SHIRTS[Math.floor(r01(col, row, 5) * SHIRTS.length)], sk = P.skin[Math.floor(r01(col, row, 9) * P.skin.length)], hr = HAIR[Math.floor(r01(col, row, 13) * HAIR.length)];
          const up = f === 1 && r01(col, row, 17) < 0.4 ? 1 : 0;
          R(g, x + 1, y + 3, 6, 4, sh); HL(g, x + 1, y + 3, 6, S(sh, 0.25)); R(g, x + 1, y + 6, 6, 1, S(sh, -0.3));
          R(g, x + 2, y - up, 4, 3, back ? hr : sk); if (!back) { HL(g, x + 2, y - up, 4, hr); X(g, x + 3, y + 1 - up, '#16121f'); X(g, x + 4, y + 1 - up, '#16121f'); }
          if (up) { X(g, x + 1, y - 1, sk); X(g, x + 6, y - 1, sk); X(g, x + 1, y, sk); X(g, x + 6, y, sk); }
        }
      }
    }
  });

  function fig(g, x, y, jersey, skin, o) {
    o = o || {};
    R(g, x, y + 2, 4, 4, jersey); HL(g, x, y + 2, 4, S(jersey, 0.3)); R(g, x + 1, y, 2, 2, skin);
    R(g, x, y + 6, 1, 2, o.legs || '#16121f'); R(g, x + 3, y + 6, 1, 2, o.legs || '#16121f');
    if (o.armsUp) { X(g, x - 1, y + 1, skin); X(g, x + 4, y + 1, skin); } else if (o.punch) { R(g, x + (o.punch > 0 ? 4 : -2), y + 3, 2, 1, o.glove || '#d1423f'); }
  }
  D('arena_floor', {
    w: 16, d: 6, flat: true, scalable: true, frames: 4, fps: 3, label: 'Event floor',
    draw(g, o, W, H) {
      const v = o.v | 0, f = o.frame | 0, live = v === 2 || v === 4 || v === 6, cx = W >> 1, cy = H >> 1;
      R(g, 0, 0, W, H, '#33353f'); px.speckle(g, 0, 0, W, H, '#3d3f4a', 0.08, 3); px.frame(g, 0, 0, W, H, '#22232b');
      if (v === 0) { for (let x = 12; x < W - 12; x += 28) { R(g, x, 10, 20, 6, '#4a4d5a'); R(g, x, 10, 20, 1, '#5d6070'); } px.textC(g, 'NO EVENT TODAY', cx, cy + 4, '#6b6e7c'); return; }
      if (v === 1 || v === 2) {
        const wood = '#c8935a', ln = '#f4efe6', key = '#3f74c9', x0 = 6, y0 = 5, w = W - 12, h = H - 10;
        R(g, x0, y0, w, h, wood); for (let y = y0 + 3; y < y0 + h; y += 4) HL(g, x0, y, w, S(wood, -0.12)); for (let y = y0, r = 0; y < y0 + h; y += 4, r++) for (let x = x0 + 5 + (r % 2) * 9; x < x0 + w; x += 18) VL(g, x, y, 3, S(wood, -0.18));
        px.frame(g, x0, y0, w, h, ln); VL(g, cx, y0, h, ln); px.circle(g, cx, cy, 9, ln); px.circle(g, cx, cy, 8, wood); px.circle(g, cx, cy, 4, key); px.textC(g, 'TIDE', cx, cy - 2, '#ffb52e');
        for (const s of [0, 1]) {
          const kx = s ? x0 + w - 30 : x0, hx = s ? x0 + w - 5 : x0 + 4;
          R(g, kx + (s ? 0 : 1), cy - 12, 29, 24, key); px.frame(g, kx, cy - 12, 30, 24, ln);
          for (let a = -1.25; a <= 1.25; a += 0.06) X(g, Math.round(hx + (s ? -1 : 1) * Math.cos(a) * 52), Math.round(cy + Math.sin(a) * 34), ln);
          VL(g, hx, cy - 6, 12, '#f4efe6'); VL(g, hx + (s ? 1 : -1), cy - 6, 12, '#8a8794'); R(g, hx + (s ? -4 : 1), cy - 1, 4, 2, '#e2803a');
        }
        if (v === 2) {
          const t = f / 4 * Math.PI * 2, side = f < 2 ? 1 : -1;
          for (let i = 0; i < 5; i++) {
            const bx = cx + side * (18 + i * 17) + Math.round(Math.cos(t + i) * 4), by = y0 + 8 + ((i * 29) % (h - 22)) + Math.round(Math.sin(t + i * 2) * 3);
            fig(g, bx, by, '#3f74c9', P.skin[i % P.skin.length], { armsUp: i === f }); fig(g, bx + side * 7, by + (i % 2 ? 5 : -4), '#f4efe6', P.skin[(i + 2) % P.skin.length], { legs: '#8f2b3a' });
            if (i === f) px.circle(g, bx + 2, by - 3, 1.6, '#e2803a');
          }
          fig(g, cx - 2, y0 + 1, '#16121f', P.skin[1], {});
        }
        return;
      }
      if (v === 3 || v === 4) {
        const rw = 72, rh = 60, rx = cx - (rw >> 1), ry = cy - (rh >> 1) + 2, cv = '#c9d6e4', ap = '#8f2b3a', rope = ['#d1423f', '#f4efe6', '#3f74c9'];
        for (let x = 10; x < W - 10; x += 10) if (x < rx - 8 || x > rx + rw + 2) { R(g, x, 8, 7, 5, '#22232b'); R(g, x, H - 14, 7, 5, '#22232b'); }
        R(g, rx - 3, ry - 3, rw + 6, rh + 8, S(ap, -0.5)); R(g, rx - 2, ry - 2, rw + 4, rh + 4, ap); R(g, rx, ry, rw, rh, cv); px.dither(g, rx, ry, rw, rh, S(cv, -0.1), 0.2);
        px.circle(g, cx, ry + (rh >> 1), 9, S(cv, -0.14)); px.textC(g, 'ANVIL', cx, ry + (rh >> 1) - 2, S(cv, -0.4));
        for (let i = 0; i < 3; i++) { px.frame(g, rx + 1 + i * 2, ry + 1 + i * 2, rw - 2 - i * 4, rh - 2 - i * 4, rope[i]); }
        R(g, rx + 3, ry + 3, 5, 5, '#d1423f'); R(g, rx + rw - 8, ry + rh - 8, 5, 5, '#3f74c9'); R(g, rx + rw - 8, ry + 3, 5, 5, '#f4efe6'); R(g, rx + 3, ry + rh - 8, 5, 5, '#f4efe6');
        if (v === 4) {
          const dx = [0, 3, 0, -3][f], my = ry + (rh >> 1) - 4;
          fig(g, cx - 9 + dx, my + (f % 2), '#d1423f', P.skin[2], { punch: f === 1 ? 1 : 0, glove: '#d1423f', legs: '#f4efe6' });
          fig(g, cx + 5 + dx, my - (f % 2), '#3f74c9', P.skin[4 % P.skin.length], { punch: f === 3 ? -1 : 0, glove: '#3f74c9', legs: '#f4efe6' });
          fig(g, cx - 2, my - 12 + (f >> 1), '#f4efe6', P.skin[0], { legs: '#16121f' });
        }
        return;
      }
      /* stage */
      const sw = W - 80, sx = cx - (sw >> 1), wd = '#5a3f2c';
      R(g, sx, 3, sw, 34, S(wd, -0.5)); R(g, sx + 1, 4, sw - 2, 28, wd); for (let y = 7; y < 32; y += 4) HL(g, sx + 1, y, sw - 2, S(wd, -0.2)); R(g, sx + 1, 32, sw - 2, 4, '#191722');
      for (const x of [sx + 3, sx + sw - 13]) { R(g, x, 6, 10, 22, '#16141d'); px.circle(g, x + 5, 12, 3, '#33303d'); px.circle(g, x + 5, 21, 4, '#33303d'); }
      R(g, cx - 9, 6, 18, 9, '#22202c'); px.circle(g, cx - 4, 10, 3, '#c9d0d8'); px.circle(g, cx + 4, 10, 3, '#c9d0d8');
      if (v === 6) {
        const cols = ['#ff4fa3', '#3ff0ff', '#b6ff3d', '#ffb52e'];
        for (let i = 0; i < 4; i++) { const lx = sx + 22 + i * ((sw - 44) / 3), c = cols[(i + f) % 4]; for (let y = 0; y < 30; y += 2) HL(g, Math.round(lx - y / 3), 4 + y, Math.round(y / 1.5) + 1, px.mix(c, wd, 0.6)); }
        fig(g, cx - 30, 16 + (f % 2), '#16121f', P.skin[1], { armsUp: f === 0 }); fig(g, cx + 26, 17 - (f % 2), '#8f2b3a', P.skin[3], {}); fig(g, cx - 2, 20, '#f4efe6', P.skin[2], { armsUp: f === 2 }); fig(g, cx - 2, 8, '#3a2a4a', P.skin[0], {});
        for (let y = 44; y < H - 8; y += 7) for (let x = 14 + ((y / 7) & 1) * 3; x < W - 14; x += 7) { if (r01(x, y, 3) < 0.12) continue; const sk = P.skin[Math.floor(r01(x, y, 5) * P.skin.length)], up = (Math.floor(r01(x, y, 7) * 4) === f) ? 1 : 0; R(g, x, y + 2, 4, 4, SHIRTS[Math.floor(r01(x, y, 9) * SHIRTS.length)]); R(g, x + 1, y - up, 2, 2, HAIR[Math.floor(r01(x, y, 11) * HAIR.length)]); if (up) { X(g, x - 1, y, sk); X(g, x + 4, y, sk); } }
      } else { for (let x = 16; x < W - 16; x += 24) R(g, x, H - 20, 18, 2, '#4a4d5a'); px.textC(g, 'FLOOR STANDING', cx, H - 30, '#6b6e7c'); }
    },
    glow(g, o, W, H) {
      const v = o.v | 0, f = o.frame | 0; if (v !== 6) return; const cx = W >> 1, sw = W - 80, sx = cx - (sw >> 1), cols = ['#ff4fa3', '#3ff0ff', '#b6ff3d', '#ffb52e'];
      for (let i = 0; i < 4; i++) { const lx = Math.round(sx + 22 + i * ((sw - 44) / 3)); R(g, lx - 1, 3, 3, 2, cols[(i + f) % 4]); }
    }
  });

  D('odds_board', {
    w: 4, wall: true, rise: 20, frames: 2, fps: 1, label: 'Odds board', light: { x: 32, y: 10, r: 30, c: '#b6ff3d' },
    draw(g, o, W, H) {
      R(g, 0, 0, W, H, '#0f0e14'); R(g, 1, 1, W - 2, H - 2, '#14201a'); px.textC(g, 'LONGSHOT', W / 2, 2, '#b6ff3d');
      for (let r = 0; r < 3; r++) { HL(g, 3, 9 + r * 4, 22, r === (o.frame | 0) ? '#f4efe6' : '#5fa88a'); HL(g, 30, 9 + r * 4, 8, '#ffb52e'); HL(g, 44, 9 + r * 4, 8, '#ffb52e'); HL(g, 56, 9 + r * 4, 5, r % 2 ? '#d1423f' : '#b6ff3d'); }
    },
    glow(g, o, W, H) { px.textC(g, 'LONGSHOT', W / 2, 2, '#b6ff3d'); for (let r = 0; r < 3; r++) { HL(g, 30, 9 + r * 4, 8, '#ffb52e'); HL(g, 44, 9 + r * 4, 8, '#ffb52e'); } }
  });
})();
