
  /* ===================== APARTMENT / HOTEL COMMON ===================== */
  D('elevator', { w: 2, d: 1, wall: true, rise: 30, frames: 3, fps: 2, label: 'Elevator',
    draw(g, o, W, H) {
      const c = o.c || '#8b93a3', f = o.frame | 0, gap = f === 0 ? 0 : f === 1 ? 5 : 10;
      R(g, 0, 3, W, H - 3, S(c, -0.65)); R(g, 1, 4, W - 2, H - 4, S(c, -0.2)); HL(g, 1, 4, W - 2, S(c, 0.3));
      // car interior
      R(g, 4, 7, 22, H - 7, '#3a3226'); R(g, 5, 7, 20, H - 12, '#c9b48a'); R(g, 5, 7, 20, 2, '#fff0c8'); HL(g, 5, 17, 20, '#c9982e'); R(g, 5, H - 5, 20, 5, '#5a3a2a'); px.dither(g, 5, H - 5, 20, 5, '#7a4f38', 0.5); VL(g, 15, 9, H - 14, '#b09a70');
      // doors
      const dw = 11 - gap; if (dw > 0) { R(g, 4, 7, dw, H - 7, c); VL(g, 4 + dw - 1, 7, H - 7, S(c, -0.4)); VL(g, 5, 8, H - 9, S(c, 0.35)); R(g, 26 - dw, 7, dw, H - 7, c); VL(g, 26 - dw, 7, H - 7, S(c, -0.4)); VL(g, 26 - dw + 1, 8, H - 9, S(c, 0.35)); px.dither(g, 4, 20, dw, H - 20, S(c, -0.12), 0.25); px.dither(g, 26 - dw, 20, dw, H - 20, S(c, -0.12), 0.25); }
      R(g, 3, 6, 1, H - 6, S(c, -0.65)); R(g, 26, 6, 1, H - 6, S(c, -0.65)); HL(g, 3, 6, 24, S(c, -0.65));
      // floor indicator
      R(g, 10, 0, 12, 5, '#15161d'); this.ind(g, o); R(g, 28, 14, 3, 6, '#2a2a34'); PX(g, 29, 15, '#ffb52e'); PX(g, 29, 18, '#6a7084');
    },
    ind(g, o) { const f = o.frame | 0; px.text(g, f === 2 ? 'L' : f === 1 ? '1' : '2', 14, 0, '#ffb52e'); PX(g, 19, f ? 3 : 1, '#ffb52e'); PX(g, 18, 2, '#ffb52e'); PX(g, 20, 2, '#ffb52e'); },
    glow(g, o, W, H) { this.ind(g, o); PX(g, 29, 15, '#ffb52e'); const f = o.frame | 0, gap = f === 0 ? 0 : f === 1 ? 5 : 10; if (gap) { R(g, 15 - gap, 7, gap * 2, H - 12, 'rgba(255,236,190,0.55)'); R(g, 15 - gap, 7, gap * 2, 2, '#fff0c8'); } },
    light(o) { return { x: 16, y: 20, r: 16, c: '#ffe8b8' }; } });

  D('stairs', { w: 2, d: 2, rise: 14, label: 'Stairs',
    draw(g, o, W, H) {
      const c = o.c || '#8a8478', rail = o.c2 || '#5a3524';
      R(g, 0, 0, W, H, S(c, -0.65));
      R(g, 3, 1, W - 6, 10, '#0e0d14'); px.dither(g, 3, 6, W - 6, 5, '#221f2e', 0.5);
      const n = 9; for (let i = 0; i < n; i++) { const y = H - 4 - i * 4, t = i / (n - 1); R(g, 3, y, W - 6, 2, S(c, 0.3 - t * 0.35)); R(g, 3, y + 2, W - 6, 2, S(c, -0.2 - t * 0.3)); HL(g, 3, y, W - 6, S(c, 0.5 - t * 0.4)); }
      // carpet runner
      for (let i = 0; i < n; i++) { const y = H - 4 - i * 4, t = i / (n - 1), rc = o.c3 || '#8f2b3a'; R(g, 9, y, W - 18, 2, S(rc, 0.12 - t * 0.3)); R(g, 9, y + 2, W - 18, 2, S(rc, -0.3 - t * 0.25)); }
      // stringers + handrails
      R(g, 0, 0, 3, H, S(rail, -0.6)); R(g, W - 3, 0, 3, H, S(rail, -0.6)); VL(g, 1, 1, H - 2, rail); VL(g, W - 2, 1, H - 2, S(rail, -0.15)); 
      for (let y = 6; y < H - 2; y += 6) { PX(g, 1, y, '#e8b830'); PX(g, W - 2, y, '#e8b830'); }
      R(g, 0, H - 6, 3, 6, S(rail, -0.6)); R(g, 1, H - 5, 1, 4, S(rail, 0.3)); R(g, W - 3, H - 6, 3, 6, S(rail, -0.6)); R(g, W - 2, H - 5, 1, 4, S(rail, 0.3));
    } });

  D('mailboxes', { w: 2, d: 1, wall: true, rise: 18, label: 'Mailboxes',
    draw(g, o, W, H) {
      const c = o.c || '#b8922e'; R(g, 0, 1, W, H - 2, S(c, -0.65)); R(g, 1, 2, W - 2, H - 4, S(c, -0.3));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = 1 + i * 5, y = 2 + r * 5; R(g, x, y, 4, 4, c); HL(g, x, y, 4, S(c, 0.45)); HL(g, x + 1, y + 1, 2, '#2a2218'); PX(g, x + 3, y + 3, '#2a2218'); if (rnd(r, i, 4) < 0.22) { R(g, x + 1, y, 2, 2, '#efe8d8'); } }
      R(g, 8, 0, 16, 2, S(c, -0.5)); HL(g, 9, 0, 14, c);
    } });

  const DOORV = ['wood', 'steel', 'apt', 'restroom', 'staff', 'glass'];
  D('door_inner', { w: 1, d: 1, wall: true, rise: 28, frames: 2, fps: 1, label: 'Door',
    draw(g, o, W, H) {
      const v = vi(o, DOORV), open = (o.frame | 0) === 1;
      const c = o.c || ['#8a5a36', '#7d8494', '#2f5f4a', '#e6e2da', '#6d7a8c', '#5a3524'][v], fr = v === 1 || v === 4 ? '#4a5060' : S(c, -0.45);
      R(g, 1, 0, 14, H, S(fr, -0.4)); R(g, 2, 1, 12, H - 1, fr);
      if (open) { R(g, 3, 2, 10, H - 2, '#0e0d14'); px.dither(g, 3, H - 8, 10, 8, '#2a2636', 0.5); R(g, 3, 2, 3, H - 2, S(c, -0.3)); VL(g, 3, 2, H - 2, S(c, 0.2)); PX(g, 5, 15, '#e8b830'); return; }
      R(g, 3, 2, 10, H - 2, c); VL(g, 3, 2, H - 2, S(c, 0.25)); VL(g, 12, 2, H - 2, S(c, -0.25)); HL(g, 3, 2, 10, S(c, 0.3));
      if (v === 0) { R(g, 5, 4, 6, 8, S(c, -0.2)); R(g, 6, 5, 4, 6, S(c, 0.1)); R(g, 5, 15, 6, 10, S(c, -0.2)); R(g, 6, 16, 4, 8, S(c, 0.1)); }
      else if (v === 1) { R(g, 3, H - 6, 10, 5, S(c, 0.25)); px.dither(g, 3, H - 6, 10, 5, S(c, -0.1), 0.5); R(g, 5, 5, 6, 4, '#22344a'); HL(g, 5, 5, 6, '#5d86a8'); px.line(g, 6, 8, 9, 5, '#4a6e90'); }
      else if (v === 2) { R(g, 5, 4, 6, 9, S(c, -0.2)); R(g, 5, 16, 6, 9, S(c, -0.2)); const t = String(o.item || '1A').slice(0, 2); R(g, 4, 5, 8, 7, '#c9982e'); R(g, 5, 6, 6, 5, '#2a2218'); px.text(g, t, 8 - (t.length * 4 - 1) / 2 + 0.5, 6, '#f4d47a'); PX(g, 8, 14, '#c9d0d8'); }
      else if (v === 3) { R(g, 5, 5, 6, 8, '#3f74c9'); px.circle(g, 7.5, 7, 1, '#f4efe6'); R(g, 7, 8, 2, 4, '#f4efe6'); R(g, 6, 9, 4, 1, '#f4efe6'); R(g, 3, H - 5, 10, 4, '#b9b6b0'); }
      else if (v === 4) { R(g, 3, 7, 10, 7, '#f6d960'); px.text(g, 'NO', 5, 8, '#16121f'); R(g, 3, H - 6, 10, 5, S(c, 0.2)); px.dither(g, 3, H - 6, 10, 5, S(c, -0.12), 0.5); R(g, 4, 3, 8, 3, '#d1423f'); HL(g, 5, 4, 6, '#f4efe6'); }
      else { R(g, 4, 3, 8, H - 6, '#8fb8d0'); R(g, 4, 3, 8, H - 6, 'rgba(255,255,255,0.18)'); px.line(g, 5, 12, 10, 5, '#d4ecf8'); px.line(g, 6, 20, 11, 13, '#bfe0f0'); HL(g, 4, 14, 8, c); px.dither(g, 4, 15, 8, 9, '#e8f4fa', 0.35); }
      // handle
      R(g, 11, 14, 1, 3, v === 1 || v === 4 || v === 3 ? '#c9d0d8' : '#e8b830'); PX(g, 10, 15, v === 1 || v === 4 || v === 3 ? '#c9d0d8' : '#e8b830');
    },
    glow(g, o, W, H) { const v = vi(o, DOORV); if (v === 5 && (o.frame | 0) === 0) R(g, 4, 3, 8, H - 6, 'rgba(255,235,190,0.35)'); } });

  D('hotel_desk', { w: 3, d: 1, rise: 20, label: 'Front desk',
    draw(g, o, W, H) {
      const c = o.c || '#6b3a2a', br = '#c9982e';
      box(g, 0, H, W, 11, 14, c, S(c, 0.18));
      HL(g, 1, H - 14, W - 2, br); for (const x of [2, 17, 32]) { R(g, x, H - 11, 14, 8, S(c, -0.28)); R(g, x + 1, H - 10, 12, 6, S(c, 0.06)); HL(g, x + 1, H - 10, 12, S(c, 0.26)); }
      R(g, 20, H - 9, 8, 4, br); HL(g, 20, H - 9, 8, '#fff0a0'); px.text(g, 'H', 23, H - 9, '#3a2412', { sp: 0 });
      // key rack unit on the left end of the counter
      R(g, 1, 0, 13, 15, S(c, -0.65)); R(g, 2, 1, 11, 13, S(c, -0.3));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = 2 + i * 3, y = 1 + r * 4; R(g, x, y, 2, 3, '#2a1a14'); if (rnd(r, i, 2) < 0.7) { PX(g, x, y + 1, br); PX(g, x, y + 2, rnd(r, i, 5) < 0.4 ? '#d1423f' : '#f4d47a'); } }
      // bell, register book, lamp
      px.ellipse(g, 20, 13, 2.5, 1.6, '#8a6418'); px.ellipse(g, 20, 12, 2, 1.5, br); PX(g, 20, 10, '#fff0a0'); PX(g, 19, 11, '#fff0a0');
      R(g, 26, 9, 9, 6, '#efe8d8'); VL(g, 30, 9, 6, '#b9b0a0'); HL(g, 27, 11, 2, '#a9a4b8'); HL(g, 32, 11, 2, '#a9a4b8'); HL(g, 27, 13, 2, '#a9a4b8'); px.line(g, 33, 13, 36, 10, '#2a2a34');
      VL(g, 43, 7, 6, br); R(g, 40, 4, 7, 4, '#f3e3b3'); HL(g, 40, 4, 7, '#fff8dc'); HL(g, 41, 13, 5, '#8a6418');
    },
    glow(g) { R(g, 40, 4, 7, 4, '#fff0c0'); R(g, 39, 8, 9, 5, 'rgba(255,225,150,0.3)'); },
    light: { x: 43, y: 8, r: 22, c: '#ffdc98' } });

  D('intercom', { w: 1, d: 1, wall: true, rise: 14, label: 'Intercom',
    draw(g, o, W, H) { metal(g, 4, 1, 8, 12, '#8b93a3', false); R(g, 5, 2, 6, 4, '#15161d'); R(g, 6, 3, 4, 2, '#2f6f50'); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) PX(g, 5 + i * 2 + 1, 7 + r * 2, '#2a2a34'); PX(g, 10, 11, '#5cf29a'); },
    glow(g) { R(g, 6, 3, 4, 2, '#8cffc0'); PX(g, 10, 11, '#5cf29a'); } });

  D('fire_extinguisher', { w: 1, d: 1, wall: true, rise: 18, label: 'Fire extinguisher',
    draw(g, o, W, H) {
      R(g, 4, 0, 8, 5, '#d1423f'); R(g, 5, 1, 6, 3, '#f4efe6'); R(g, 7, 1, 2, 3, '#d1423f'); PX(g, 6, 2, '#d1423f'); PX(g, 9, 2, '#d1423f');
      R(g, 5, 9, 6, 9, '#6e1c22'); R(g, 6, 9, 4, 8, '#d1423f'); VL(g, 6, 10, 6, '#ff8a80'); VL(g, 9, 10, 7, '#8f2b3a'); R(g, 6, 12, 4, 2, '#f4efe6'); R(g, 7, 7, 2, 2, '#2a2a34'); HL(g, 6, 6, 5, '#2a2a34'); PX(g, 11, 7, '#2a2a34'); px.line(g, 5, 8, 4, 12, '#15161d');
    } });

  D('notice_board', { w: 2, d: 1, wall: true, rise: 18, label: 'Notice board',
    draw(g, o, W, H) {
      const c = '#b88a55'; R(g, 1, 1, W - 2, H - 2, '#5a3524'); R(g, 2, 2, W - 4, H - 4, c); px.speckle(g, 2, 2, W - 4, H - 4, S(c, -0.2), 0.25, 3 + (o.v | 0));
      const cs = ['#efe8d8', '#f6d960', '#ff9ad0', '#8ed6b8', '#cfe3f2', '#efe8d8'];
      for (let i = 0; i < 7; i++) { const x = 3 + Math.floor(rnd(i, o.v | 0, 1) * 21), y = 3 + Math.floor(rnd(i, o.v | 0, 2) * 8), w = 4 + (i % 3), hh = 4 + ((i + 1) % 3); R(g, x, y, w, hh, cs[i % 6]); HL(g, x + 1, y + 2, w - 2, '#8b8794'); if (hh > 4) HL(g, x + 1, y + 4, w - 3, '#8b8794'); PX(g, x + (w >> 1), y, ['#d1423f', '#3f74c9', '#4f9a52'][i % 3]); }
    } });

  D('radiator', { w: 1, d: 1, wall: true, rise: 12, label: 'Radiator',
    draw(g, o, W, H) {
      const c = o.c || '#e0dcd2'; R(g, 1, 2, 14, 9, S(c, -0.6)); for (let i = 0; i < 6; i++) { R(g, 2 + i * 2, 3, 2, 7, c); VL(g, 2 + i * 2, 3, 7, S(c, 0.3)); VL(g, 3 + i * 2, 4, 6, S(c, -0.22)); }
      HL(g, 2, 2, 12, S(c, 0.2)); R(g, 0, 8, 2, 2, '#c9982e'); PX(g, 14, 11, S(c, -0.5)); PX(g, 2, 11, S(c, -0.5)); VL(g, 15, 5, 7, '#a8781e');
    } });

  /* =========================== INDUSTRIAL =========================== */
  const RACKV = ['boxes', 'mixed', 'sparse', 'wrapped'];
  D('rack_industrial', { w: 2, d: 1, rise: 28, label: 'Pallet racking',
    draw(g, o, W, H) {
      const v = vi(o, RACKV), up = o.c || '#2f5f9c', bm = o.c2 || '#e2803a', sd = (o.v | 0) + v * 13;
      R(g, 2, 1, W - 4, H - 2, 'rgba(12,8,24,0.45)');
      for (let l = 0; l < 3; l++) {
        const yb = H - 2 - l * 14; // shelf level bottom
        if (l > 0 || true) {
          let x = 3;
          for (let k = 0; k < 4 && x < W - 6; k++) {
            const r = rnd(l, k, sd); const bw = 5 + Math.floor(r * 4), bh = 5 + Math.floor(rnd(k, l, sd + 3) * 6);
            if (v === 2 && r < 0.55) { x += bw + 1; continue; }
            if (x + bw > W - 3) break;
            if (v === 3) { carton(g, x, yb - 1, bw, 2, bh, '#b88a55'); R(g, x, yb - bh - 3, bw, bh + 2, 'rgba(225,240,250,0.45)'); VL(g, x + 1, yb - bh - 2, bh, 'rgba(255,255,255,0.5)'); }
            else if (v === 1 && r > 0.6) { drum(g, x, yb - 1, 6, 6, ['#3f74c9', '#d1423f', '#4f9a52'][k % 3]); }
            else carton(g, x, yb - 1, bw, 2, bh, MIX('#b88a55', '#d6b07a', r));
            x += bw + 1;
          }
        }
        R(g, 1, yb - 1, W - 2, 3, S(bm, -0.55)); HL(g, 1, yb - 1, W - 2, bm); HL(g, 1, yb, W - 2, S(bm, -0.2));
      }
      for (const x of [0, W - 3]) { R(g, x, 0, 3, H, S(up, -0.6)); VL(g, x + 1, 1, H - 2, up); for (let y = 3; y < H - 2; y += 3) PX(g, x + 1, y, S(up, -0.45)); }
      R(g, 1, 1, W - 2, 1, S(up, -0.2));
    } });

  const PALV = ['boxes', 'sacks', 'wrapped', 'empty'];
  function palletBase(g, W, H) { const c = '#a67444'; R(g, 0, H - 4, W, 4, S(c, -0.6)); HL(g, 0, H - 4, W, S(c, 0.25)); R(g, 1, H - 3, 3, 2, '#2a1c12'); R(g, 6, H - 3, 4, 2, '#2a1c12'); R(g, 12, H - 3, 3, 2, '#2a1c12'); HL(g, 1, H - 1, W - 2, c); }
  D('pallet', { w: 1, d: 1, rise: 12, label: 'Pallet',
    draw(g, o, W, H) {
      const v = vi(o, PALV), c = '#a67444';
      if (v === 3) { R(g, 0, 12, W, 12, S(c, -0.6)); for (let i = 0; i < 5; i++) { R(g, 1, 13 + i * 2 + (i > 2 ? 1 : 0), W - 2, 2, i & 1 ? S(c, 0.08) : c); HL(g, 1, 13 + i * 2 + (i > 2 ? 1 : 0), W - 2, S(c, 0.25)); } R(g, 0, H - 4, W, 4, S(c, -0.6)); palletBase(g, W, H); return; }
      palletBase(g, W, H);
      if (v === 0) { carton(g, 1, H - 4, 7, 12, 6, '#b88a55'); carton(g, 8, H - 4, 7, 12, 6, '#c69a62'); carton(g, 2, H - 10, 8, 9, 6, '#c69a62'); carton(g, 10, H - 10, 5, 8, 5, '#a87c4a'); }
      else if (v === 1) { for (let r = 0; r < 3; r++) { const y = H - 5 - r * 5, s = '#d6c59a'; px.rrect(g, 1 + (r & 1), y - 11, 13, 16, S(s, -0.55), 2); px.rrect(g, 2 + (r & 1), y - 10, 11, 9, S(s, 0.12), 1); R(g, 2 + (r & 1), y - 1, 11, 4, s); HL(g, 2 + (r & 1), y + 2, 11, S(s, -0.25)); if (r === 2) { R(g, 6, y - 7, 5, 3, '#a2513d'); } } }
      else { carton(g, 1, H - 4, 14, 11, 14, '#b88a55'); R(g, 1, 1, 14, H - 5, 'rgba(225,240,250,0.48)'); VL(g, 3, 2, H - 8, 'rgba(255,255,255,0.6)'); VL(g, 6, 5, 8, 'rgba(255,255,255,0.3)'); px.line(g, 2, 15, 13, 12, 'rgba(255,255,255,0.4)'); R(g, 9, 17, 4, 3, '#efe8d8'); HL(g, 10, 18, 2, '#16121f'); }
    } });

  const CRV = ['plain', 'lhal', 'fragile', 'open'];
  D('crate', { w: 1, d: 1, rise: 10, label: 'Crate',
    draw(g, o, W, H) {
      const v = vi(o, CRV), c = o.c || '#a67444';
      box(g, 1, H, 14, 13, 12, c, S(c, 0.2));
      for (let i = 1; i < 4; i++) HL(g, 2, 1 + i * 3, 12, S(c, -0.12)); R(g, 2, 2, 2, 11, S(c, 0.32)); R(g, 12, 2, 2, 11, S(c, 0.1));
      R(g, 2, H - 11, 2, 10, S(c, 0.12)); R(g, 12, H - 11, 2, 10, S(c, -0.2)); HL(g, 2, H - 3, 12, S(c, -0.25)); HL(g, 2, H - 7, 12, S(c, -0.2));
      if (v === 0) { px.line(g, 4, H - 3, 11, H - 10, S(c, -0.32)); px.line(g, 4, H - 10, 11, H - 3, S(c, -0.32)); }
      else if (v === 1) { R(g, 4, H - 9, 8, 6, S(c, 0.05)); px.text(g, 'LH', 4, H - 9, '#3a2412', { sp: 1 }); HL(g, 4, H - 3, 8, '#3a2412'); }
      else if (v === 2) { R(g, 4, H - 10, 8, 7, '#d1423f'); px.text(g, '!', 7, H - 9, '#f4efe6'); PX(g, 5, H - 5, '#f4efe6'); PX(g, 10, H - 5, '#f4efe6'); }
      else { R(g, 3, 3, 10, 9, '#2a1c12'); px.speckle(g, 3, 3, 10, 9, '#e6cf82', 0.7, 4); px.speckle(g, 3, 3, 10, 9, '#b89a4a', 0.25, 9); R(g, 6, 5, 4, 4, '#6d7a8c'); HL(g, 6, 5, 4, '#b8c4d0'); }
    } });

  const BARV = ['plain', 'hazard', 'rusty', 'open'];
  D('barrel', { w: 1, d: 1, rise: 12, label: 'Steel drum',
    draw(g, o, W, H) {
      const v = vi(o, BARV), c = o.c || ['#3f74c9', '#3a3d4a', '#8a5a3a', '#4f9a52'][v]; shadow(g, 2, H - 1, 12);
      drum(g, 2, H - 1, 12, 15, c, v === 3 ? '#16121f' : S(c, 0.22));
      const y0 = H - 1 - 15 - 2.5; for (const yy of [5, 10]) { HL(g, 3, Math.round(y0 + yy + 2), 10, S(c, -0.3)); HL(g, 3, Math.round(y0 + yy + 1), 10, S(c, 0.22)); }
      if (v === 1) { for (let i = 0; i < 12; i++) { const yy = H - 12; R(g, 2 + i, yy, 1, 4, ((i + 0) >> 1) & 1 ? '#f6d960' : '#16121f'); } PX(g, 2, H - 12, S(c, -0.6)); PX(g, 13, H - 12, S(c, -0.6)); }
      if (v === 2) { px.speckle(g, 3, 8, 10, 16, '#5a2e1c', 0.3, 7); px.speckle(g, 3, 8, 10, 16, '#c4703a', 0.12, 2); }
      if (v === 3) { px.ellipse(g, 7.5, 6, 4, 1.5, '#2b5f8e'); PX(g, 6, 6, '#8fd0ff'); } else { PX(g, 10, 5, '#15161d'); PX(g, 5, 6, S(c, 0.5)); }
    } });

  D('conveyor', { w: 2, d: 1, rise: 8, scalable: true, frames: 4, fps: 6, label: 'Conveyor',
    draw(g, o, W, H) {
      const f = o.frame | 0, c = '#6d7a8c';
      // legs
      for (let x = 2; x < W; x += 14) { R(g, x, H - 9, 2, 9, S(c, -0.5)); R(g, x, H - 2, 4, 2, S(c, -0.5)); }
      R(g, 0, H - 6, W, 1, S(c, -0.4));
      // side rails + belt
      R(g, 0, 3, W, 15, S(c, -0.65)); R(g, 0, 4, W, 2, c); HL(g, 0, 4, W, S(c, 0.35)); R(g, 0, 15, W, 3, c); HL(g, 0, 15, W, S(c, 0.35)); HL(g, 0, 17, W, S(c, -0.3));
      R(g, 0, 6, W, 9, '#23232c'); for (let x = -32; x < W + 32; x += 8) { const xx = x + f * 2; VL(g, xx, 6, 9, '#34343f'); }
      for (let x = 0; x < W; x += 4) PX(g, x, 16, '#ffcf5a' ); for (let x = 2; x < W; x += 8) PX(g, x, 5, S(c, -0.4));
      // parcels (period 32px, 8px per frame)
      for (let x = -32, n = 0; x < W + 32; x += 32, n++) {
        const xx = x + f * 8 + 4, k = ((n % 3) + 3) % 3;
        g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
        if (k === 0) carton(g, xx, 14, 9, 6, 6, '#b88a55'); else if (k === 1) { carton(g, xx + 1, 14, 7, 5, 4, '#c69a62'); R(g, xx + 3, 6, 3, 2, '#efe8d8'); } else { box(g, xx, 14, 10, 6, 3, '#3f74c9'); HL(g, xx + 2, 7, 5, '#efe8d8'); }
        const x2 = xx + 16; if (k !== 1) { box(g, x2, 13, 6, 4, 3, '#efe8d8'); PX(g, x2 + 2, 8, '#d1423f'); }
        g.restore();
      }
    } });

  D('machine_press', { w: 2, d: 2, rise: 22, frames: 3, fps: 3, label: 'Hydraulic press',
    draw(g, o, W, H) {
      const f = o.frame | 0, c = o.c || '#3f7a6a', st = '#8b93a3';
      // base block
      box(g, 1, H, W - 2, 16, 14, c); for (let i = 2; i < W - 3; i += 4) { R(g, i, H - 4, 2, 3, '#f6d960'); R(g, i + 2, H - 4, 2, 3, '#16121f'); }
      R(g, 6, H - 11, 20, 5, S(c, -0.3)); HL(g, 7, H - 9, 18, S(c, -0.5));
      // bed plate + workpiece
      R(g, 6, 27, 20, 9, S(st, -0.55)); R(g, 7, 28, 18, 7, S(st, 0.1)); HL(g, 7, 28, 18, S(st, 0.4)); R(g, 12, 30, 8, 3, f === 2 ? '#ffb060' : '#c9d0d8'); HL(g, 12, 30, 8, f === 2 ? '#ffe9a0' : '#f4f6fa');
      // columns
      for (const x of [3, W - 7]) { R(g, x, 6, 4, 26, S(st, -0.6)); R(g, x + 1, 6, 2, 25, st); VL(g, x + 1, 6, 25, S(st, 0.4)); }
      // crosshead
      box(g, 1, 14, W - 2, 6, 8, c); R(g, 12, 8, 8, 4, '#f6d960'); px.text(g, '!', 15, 8, '#16121f');
      // ram
      const ry = [0, 6, 12][f]; R(g, 12, 14, 8, 3 + ry, S(st, -0.55)); R(g, 13, 14, 6, 2 + ry, S(st, 0.2)); VL(g, 14, 14, 2 + ry, S(st, 0.5)); R(g, 10, 16 + ry, 12, 4, S(st, -0.6)); R(g, 11, 17 + ry, 10, 2, st);
      // control box
      R(g, W - 6, 34, 5, 8, '#2a2a34'); PX(g, W - 5, 36, '#5cf29a'); PX(g, W - 3, 36, '#ff6464'); PX(g, W - 4, 39, '#ffb52e');
    },
    glow(g, o, W, H) { const f = o.frame | 0; PX(g, W - 5, 36, '#5cf29a'); PX(g, W - 3, 36, '#ff6464'); if (f === 2) { R(g, 12, 30, 8, 3, '#ffd080'); for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, r = 5 + (k % 3) * 2; PX(g, Math.round(16 + Math.cos(a) * r), Math.round(31 - Math.abs(Math.sin(a)) * r * 0.6), k & 1 ? '#fff6c0' : '#ffb040'); } } },
    light(o) { return { x: 16, y: 31, r: 14, c: '#ffb060' }; } });

  D('lathe', { w: 2, d: 1, rise: 12, label: 'Lathe',
    draw(g, o, W, H) {
      const c = o.c || '#4f8a6a', st = '#8b93a3';
      R(g, 2, H - 9, 6, 9, S(c, -0.6)); R(g, 3, H - 8, 4, 7, S(c, -0.15)); R(g, W - 8, H - 9, 6, 9, S(c, -0.6)); R(g, W - 7, H - 8, 4, 7, S(c, -0.15)); R(g, 8, H - 5, W - 16, 3, 'rgba(12,8,24,0.35)');
      box(g, 0, H - 8, W, 9, 5, c); R(g, 9, 11, 20, 2, S(st, -0.4)); HL(g, 9, 11, 20, S(st, 0.3)); R(g, 9, 14, 20, 1, S(st, -0.2));
      box(g, 0, H - 9, 9, 8, 9, S(c, 0.05)); px.circle(g, 2.5, H - 14, 1.5, '#15161d'); PX(g, 6, H - 15, '#ff6464'); PX(g, 6, H - 13, '#5cf29a');
      R(g, 9, 5, 3, 7, S(st, -0.6)); R(g, 10, 6, 2, 5, st); PX(g, 10, 6, '#f4f6fa');
      R(g, 12, 7, 12, 3, '#b8c4d0'); HL(g, 12, 7, 12, '#f4f6fa'); HL(g, 12, 9, 12, '#6d7a8c'); px.speckle(g, 14, 12, 8, 2, '#e8b830', 0.3, 3);
      box(g, 24, H - 10, 6, 5, 7, S(c, -0.05)); HL(g, 22, 8, 3, st); px.circle(g, 29.5, H - 6.5, 1.5, '#15161d'); PX(g, 29, H - 7, '#c9d0d8');
      box(g, 15, H - 10, 5, 4, 3, '#3a3d4a'); VL(g, 17, 9, 3, '#c9d0d8');
    } });

  D('control_panel', { w: 1, d: 1, rise: 14, label: 'Control panel',
    btn(g) { const cs = ['#ff5c5c', '#5cf29a', '#ffcf5a', '#5cf29a', '#3ff0ff', '#ff5c5c']; for (let i = 0; i < 6; i++) PX(g, 3 + (i % 3) * 2, 8 + Math.floor(i / 3) * 2, cs[i]); R(g, 10, 7, 3, 2, '#5cf29a'); },
    draw(g, o, W, H) {
      const c = o.c || '#6d7a8c';
      box(g, 1, H, 14, 3, 14, c); // pedestal
      // slanted console top
      R(g, 0, 4, 16, 10, S(c, -0.62)); R(g, 1, 5, 14, 8, '#2a2a34'); HL(g, 1, 5, 14, '#565b6e'); R(g, 1, 13, 14, 1, S(c, 0.3));
      R(g, 9, 6, 5, 4, '#15161d'); R(g, 10, 7, 3, 2, '#2f6f50'); px.circle(g, 11, 11, 1, '#c9d0d8'); PX(g, 11, 11, '#d1423f');
      this.btn(g); R(g, 3, H - 10, 10, 7, S(c, -0.25)); for (let i = 0; i < 3; i++) HL(g, 4, H - 9 + i * 2, 8, S(c, -0.5));
      R(g, 4, 1, 2, 4, '#3a3d4a'); px.circle(g, 4.5, 1, 1.5, '#ff5c5c');
    },
    glow(g) { this.btn(g); px.circle(g, 4.5, 1, 1.5, '#ff7a7a'); },
    light: { x: 6, y: 9, r: 9, c: '#8cffc0' } });

  D('forklift', { w: 2, d: 1, rise: 16, rot: true, label: 'Forklift',
    draw(g, o, W, H) {
      const c = o.c || '#f0b443', dk = '#2a2a34', st = '#565b6e', rot = o.rot | 0;
      if (rot === 0 || rot === 3) {
        const cv = px.sprite(W, H, (q) => {
          shadow(q, 2, H - 1, 26);
          // mast + forks (east)
          R(q, 23, 2, 3, H - 5, S(st, -0.5)); VL(q, 24, 3, H - 7, '#8b93a3'); R(q, 26, H - 6, 6, 2, st); HL(q, 26, H - 6, 6, '#b8c4d0'); R(q, 26, H - 12, 1, 6, st); R(q, 22, 2, 5, 1, dk);
          // body
          R(q, 2, H - 15, 20, 11, S(c, -0.62)); R(q, 3, H - 14, 18, 9, c); HL(q, 3, H - 14, 18, S(c, 0.4)); R(q, 3, H - 8, 18, 3, S(c, -0.22));
          R(q, 2, H - 16, 7, 6, S(c, -0.62)); R(q, 3, H - 15, 5, 5, S(c, -0.1)); // counterweight
          for (let i = 0; i < 3; i++) R(q, 4 + i * 2, H - 13, 1, 3, dk);
          // overhead guard
          R(q, 8, 3, 14, 2, dk); HL(q, 8, 3, 14, st); VL(q, 9, 5, 9, dk); VL(q, 20, 5, 8, dk); VL(q, 21, 5, 8, st);
          // seat + wheel
          R(q, 11, H - 18, 5, 5, '#15161d'); R(q, 11, H - 21, 2, 4, '#15161d'); px.line(q, 18, H - 15, 19, H - 19, st); PX(q, 18, H - 20, dk);
          // wheels
          px.circle(q, 6.5, H - 4, 3.5, '#15161d'); px.circle(q, 6.5, H - 4, 1.5, st); px.circle(q, 18.5, H - 4.5, 4, '#15161d'); px.circle(q, 18.5, H - 4.5, 1.8, st);
          R(q, 12, H - 11, 6, 3, '#16121f'); px.text(q, 'LH', 11, H - 12, '#16121f', { sp: 0 });
          PX(q, 9, 2, '#ffb52e'); PX(q, 10, 2, '#ffb52e');
        });
        g.drawImage(rot === 0 ? cv : px.flipX(cv), 0, 0);
      } else {
        const south = rot === 1;
        shadow(g, 1, H - 1, 14);
        if (!south) { // facing north: mast at the far end, we see the counterweight
          R(g, 3, 1, 2, 22, S(st, -0.5)); R(g, 11, 1, 2, 22, S(st, -0.5)); VL(g, 3, 2, 20, '#8b93a3'); VL(g, 11, 2, 20, '#8b93a3'); HL(g, 3, 1, 10, dk); HL(g, 3, 9, 10, st); R(g, 2, 17, 2, 10, st); R(g, 12, 17, 2, 10, st);
          R(g, 2, 14, 12, 3, dk); R(g, 3, 14, 10, 2, st);
          VL(g, 3, 16, 14, dk); VL(g, 12, 16, 14, dk);
          R(g, 1, 24, 14, 20, S(c, -0.62)); R(g, 2, 25, 12, 12, S(c, 0.18)); HL(g, 2, 25, 12, S(c, 0.45)); R(g, 5, 26, 6, 6, '#15161d'); R(g, 5, 31, 6, 2, '#2a2a34');
          R(g, 2, 37, 12, 6, c); HL(g, 2, 37, 12, S(c, 0.3)); HL(g, 2, 42, 12, S(c, -0.25)); for (let i = 0; i < 4; i++) R(g, 4 + i * 2, 39, 1, 3, dk); PX(g, 2, 38, '#ff5c5c'); PX(g, 13, 38, '#ff5c5c');
          R(g, 0, 40, 2, 6, '#15161d'); R(g, 14, 40, 2, 6, '#15161d');
        } else { // facing south: mast + forks toward the camera
          R(g, 1, 6, 14, 22, S(c, -0.62)); R(g, 2, 7, 12, 14, S(c, 0.18)); HL(g, 2, 7, 12, S(c, 0.45)); R(g, 4, 9, 8, 3, S(c, -0.15)); R(g, 5, 13, 6, 6, '#15161d'); R(g, 5, 13, 6, 2, '#2a2a34');
          R(g, 2, 21, 12, 7, c); R(g, 2, 2, 12, 2, dk); HL(g, 2, 2, 12, st); VL(g, 2, 4, 6, dk); VL(g, 13, 4, 6, dk);
          R(g, 3, 8, 2, 30, S(st, -0.5)); R(g, 11, 8, 2, 30, S(st, -0.5)); VL(g, 3, 9, 28, '#8b93a3'); VL(g, 11, 9, 28, '#8b93a3'); HL(g, 3, 8, 10, dk); HL(g, 3, 20, 10, st); HL(g, 3, 30, 10, st);
          R(g, 0, 26, 3, 8, '#15161d'); R(g, 13, 26, 3, 8, '#15161d'); VL(g, 1, 27, 6, st); VL(g, 14, 27, 6, st);
          R(g, 3, 36, 3, 11, st); R(g, 10, 36, 3, 11, st); VL(g, 3, 36, 11, '#b8c4d0'); VL(g, 10, 36, 11, '#b8c4d0'); HL(g, 3, 36, 10, dk);
          PX(g, 2, 22, '#fff6c0'); PX(g, 13, 22, '#fff6c0');
        }
      }
    } });

  D('hand_truck', { w: 1, d: 1, rise: 14, label: 'Hand truck',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f'; shadow(g, 2, H - 1, 12);
      VL(g, 4, 2, H - 6, c); VL(g, 11, 2, H - 6, c); VL(g, 5, 2, H - 6, S(c, -0.4)); VL(g, 12, 2, H - 6, S(c, -0.4)); HL(g, 4, 2, 9, c); HL(g, 4, 1, 9, '#15161d'); HL(g, 5, 9, 7, c); HL(g, 5, 15, 7, c);
      if (o.v !== 'empty' && o.v !== 1) { carton(g, 3, H - 3, 10, 4, 8, '#b88a55'); carton(g, 4, H - 14, 8, 3, 5, '#c69a62'); }
      R(g, 2, H - 4, 12, 2, '#8b93a3'); HL(g, 2, H - 4, 12, '#c9d0d8'); px.circle(g, 3, H - 3.5, 2.5, '#15161d'); px.circle(g, 12, H - 3.5, 2.5, '#15161d'); PX(g, 3, H - 4, '#8b93a3'); PX(g, 12, H - 4, '#8b93a3');
    } });

  D('time_clock', { w: 1, d: 1, wall: true, rise: 16, label: 'Time clock',
    draw(g, o, W, H) {
      metal(g, 1, 1, 8, 11, '#6d7a8c', false); R(g, 2, 3, 6, 3, '#15161d'); px.text(g, '9', 3, 3, '#5cf29a', { sp: 0 }); PX(g, 6, 4, '#5cf29a'); PX(g, 7, 4, '#5cf29a'); R(g, 3, 8, 4, 1, '#15161d'); PX(g, 7, 10, '#ff6464');
      R(g, 10, 2, 6, 13, '#4a3226'); for (let i = 0; i < 4; i++) { R(g, 11, 3 + i * 3, 4, 2, i === 2 ? '#2a1c12' : '#efe8d8'); if (i !== 2) PX(g, 12, 3 + i * 3, ['#d1423f', '#3f74c9', '#4f9a52', '#f0b443'][i]); }
    },
    glow(g) { px.text(g, '9', 3, 3, '#8cffc0', { sp: 0 }); PX(g, 6, 4, '#8cffc0'); PX(g, 7, 4, '#8cffc0'); PX(g, 7, 10, '#ff6464'); } });

  const LOCV = ['closed', 'open', 'dented'];
  D('locker', { w: 1, d: 1, rise: 22, label: 'Lockers',
    draw(g, o, W, H) {
      const v = vi(o, LOCV), c = o.c || '#5a7896';
      box(g, 0, H, 16, 8, 29, c, S(c, 0.2));
      for (let k = 0; k < 2; k++) {
        const x = 1 + k * 7, y = H - 28;
        R(g, x, y, 7, 27, S(c, -0.4)); R(g, x + 1, y, 5, 26, k ? S(c, -0.06) : c); VL(g, x + 1, y, 26, S(c, 0.25));
        for (let i = 0; i < 3; i++) HL(g, x + 2, y + 2 + i * 2, 3, S(c, -0.5)); for (let i = 0; i < 2; i++) HL(g, x + 2, y + 21 + i * 2, 3, S(c, -0.5));
        PX(g, x + 5, y + 13, '#c9d0d8'); PX(g, x + 5, y + 14, '#2a2a34'); R(g, x + 2, y + 9, 3, 2, '#efe8d8');
      }
      if (o.item) px.text(g, String(o.item).slice(0, 1), 3, H - 19, '#16121f', { sp: 0 });
      if (v === 1) { R(g, 2, H - 28, 5, 26, '#0e0d14'); R(g, 3, H - 25, 3, 9, o.c2 || '#e2803a'); HL(g, 2, H - 26, 5, '#565b6e'); R(g, 2, H - 8, 5, 3, '#6b4a34'); R(g, 0, H - 28, 2, 27, S(c, 0.3)); VL(g, 0, H - 28, 27, S(c, -0.5)); }
      if (v === 2) { px.line(g, 10, H - 18, 13, H - 9, S(c, -0.45)); px.line(g, 11, H - 18, 14, H - 10, S(c, 0.3)); R(g, 9, H - 7, 4, 3, '#f6d960'); PX(g, 10, H - 6, '#16121f'); PX(g, 3, H - 6, S(c, -0.5)); px.line(g, 2, H - 14, 5, H - 12, S(c, -0.4)); }
    } });

  D('tool_chest', { w: 1, d: 1, rise: 12, label: 'Tool chest',
    draw(g, o, W, H) {
      const c = o.c || '#c2302e'; shadow(g, 1, H - 1, 14);
      PX(g, 2, H - 1, '#15161d'); PX(g, 3, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d');
      box(g, 1, H - 1, 14, 9, 17, c);
      for (let i = 0; i < 5; i++) { const y = H - 17 + i * 3; R(g, 2, y, 12, 3, S(c, -0.35)); R(g, 2, y, 12, 2, i === 4 ? S(c, -0.1) : c); HL(g, 4, y + 1, 8, '#c9d0d8'); }
      R(g, 3, 3, 10, 6, '#2a2a34'); px.line(g, 4, 7, 9, 4, '#c9d0d8'); PX(g, 4, 7, '#8b93a3'); R(g, 10, 5, 2, 3, '#f0b443'); HL(g, 5, 5, 3, '#3f74c9');
    } });

  const WBNV = ['tools', 'parts', 'solder'];
  D('workbench', { w: 2, d: 1, rise: 12, label: 'Workbench',
    draw(g, o, W, H) {
      const v = vi(o, WBNV), c = o.c || '#b08050', st = '#565b6e';
      R(g, 2, H - 9, W - 4, 4, 'rgba(12,8,24,0.42)'); R(g, 3, H - 6, W - 6, 2, st); HL(g, 3, H - 6, W - 6, '#8b93a3');
      R(g, 5, H - 5, 5, 3, '#c2302e'); R(g, 14, H - 5, 6, 3, '#3a3d4a'); R(g, 23, H - 4, 4, 2, '#b88a55');
      table(g, 0, H, W, 13, 12, c, st, 4);
      // vice
      R(g, 2, 6, 6, 5, S('#3f74c9', -0.55)); R(g, 3, 6, 4, 4, '#3f74c9'); HL(g, 3, 6, 4, '#8fb8ff'); R(g, 1, 4, 8, 2, '#8b93a3'); HL(g, 1, 4, 8, '#d4dae4'); HL(g, 0, 9, 3, '#c9d0d8');
      if (v === 0) { px.line(g, 12, 10, 18, 5, '#8a5a36'); R(g, 17, 3, 4, 3, '#6d7a8c'); HL(g, 17, 3, 4, '#c9d0d8'); px.line(g, 22, 5, 27, 10, '#c9d0d8'); PX(g, 21, 4, '#c9d0d8'); PX(g, 23, 4, '#c9d0d8'); R(g, 25, 3, 4, 2, '#f0b443'); HL(g, 12, 13, 5, '#d1423f'); }
      else if (v === 1) { R(g, 12, 4, 9, 7, '#565b6e'); R(g, 13, 5, 7, 5, '#8b93a3'); px.circle(g, 16, 7, 2, '#3a3d4a'); PX(g, 16, 7, '#c9d0d8'); px.circle(g, 25.5, 8, 2.5, '#c9982e'); px.circle(g, 25.5, 8, 1, '#3a2412'); PX(g, 22, 12, '#c9d0d8'); PX(g, 28, 12, '#c9d0d8'); px.speckle(g, 10, 11, 12, 3, '#2a2a34', 0.2, 4); }
      else { R(g, 12, 5, 10, 7, '#2f6b47'); px.speckle(g, 12, 5, 10, 7, '#c9982e', 0.2, 6); R(g, 14, 7, 3, 2, '#15161d'); px.line(g, 28, 3, 23, 9, '#3f74c9'); PX(g, 23, 9, '#ffe9a0'); R(g, 26, 9, 4, 3, '#2a2a34'); PX(g, 27, 10, '#ff6464'); mug(g, 10, 3, '#efe8d8'); }
    },
    glow(g, o) { if (vi(o, WBNV) === 2) { PX(g, 23, 9, '#fff6c0'); PX(g, 22, 9, 'rgba(255,220,140,0.6)'); PX(g, 27, 10, '#ff6464'); } } });

  D('welding_station', { w: 1, d: 1, rise: 14, frames: 2, fps: 6, label: 'Welding station',
    draw(g, o, W, H) {
      shadow(g, 1, H - 1, 14);
      // gas cylinder
      R(g, 11, 4, 4, H - 5, '#1f3a2c'); R(g, 12, 4, 2, H - 6, '#3f7a52'); VL(g, 12, 5, H - 8, '#7cc48e'); R(g, 12, 2, 2, 2, '#c9982e'); PX(g, 12, 1, '#c9d0d8');
      // welder box
      box(g, 0, H - 1, 11, 7, 12, o.c || '#d1423f'); R(g, 2, H - 11, 7, 4, '#2a2a34'); px.circle(g, 3.5, H - 9, 1, '#c9d0d8'); px.circle(g, 7.5, H - 9, 1, '#c9d0d8'); HL(g, 2, H - 5, 7, '#f6d960'); PX(g, 1, H - 2, '#15161d'); PX(g, 9, H - 2, '#15161d');
      // cable + torch
      px.line(g, 5, 10, 3, 6, '#15161d'); px.line(g, 3, 6, 6, 3, '#15161d'); R(g, 6, 2, 3, 2, '#8b93a3'); PX(g, 9, 3, '#c9982e');
      if ((o.frame | 0) === 0) { PX(g, 10, 3, '#bfe4ff'); }
    },
    glow(g, o) { if ((o.frame | 0) === 0) { PX(g, 10, 3, '#ffffff'); PX(g, 11, 2, '#9fd8ff'); PX(g, 10, 1, '#9fd8ff'); PX(g, 9, 5, '#9fd8ff'); PX(g, 12, 4, '#ffe9a0'); PX(g, 8, 0, '#ffe9a0'); } else PX(g, 10, 3, '#ffb060'); },
    light(o) { return { x: 10, y: 3, r: 16, c: '#a8d8ff' }; } });

  D('dumpster_indoor', { w: 2, d: 1, rise: 12, label: 'Rolling bin',
    draw(g, o, W, H) {
      const c = o.c || '#2f6b8a'; shadow(g, 2, H - 1, 28);
      for (const x of [3, 26]) { R(g, x, H - 3, 3, 3, '#15161d'); PX(g, x + 1, H - 2, '#8b93a3'); }
      box(g, 1, H - 2, 30, 12, 13, c);
      R(g, 2, 2, 28, 10, '#16121f'); px.speckle(g, 3, 3, 26, 8, '#b88a55', 0.3, 5); px.speckle(g, 3, 3, 26, 8, '#efe8d8', 0.14, 8); px.speckle(g, 3, 3, 26, 8, '#3a3d4a', 0.3, 2); R(g, 8, 4, 7, 4, '#b88a55'); HL(g, 8, 4, 7, '#d6b07a'); R(g, 19, 6, 5, 4, '#2a2a34');
      for (let i = 0; i < 4; i++) VL(g, 4 + i * 8, H - 14, 11, S(c, -0.25)); HL(g, 1, H - 15, 30, S(c, 0.45)); R(g, 13, H - 10, 6, 4, '#efe8d8'); px.text(g, 'R', 15, H - 10, c, { sp: 0 });
      R(g, 0, H - 13, 1, 3, '#15161d'); R(g, 31, H - 13, 1, 3, '#15161d');
    } });

  D('generator', { w: 2, d: 1, rise: 14, label: 'Generator',
    lamps(g, H) { PX(g, 4, H - 14, '#5cf29a'); PX(g, 6, H - 14, '#ffb52e'); PX(g, 8, H - 14, '#ff5c5c'); R(g, 4, H - 11, 5, 2, '#5cf29a'); },
    draw(g, o, W, H) {
      const c = o.c || '#e8b830'; shadow(g, 1, H - 1, 30);
      R(g, 1, H - 3, 30, 3, '#2a2a34'); HL(g, 1, H - 3, 30, '#565b6e');
      box(g, 0, H - 2, W, 11, 16, c);
      R(g, 2, H - 16, 9, 10, '#2a2a34'); R(g, 3, H - 12, 7, 4, '#15161d'); R(g, 4, H - 11, 5, 2, '#2f6f50'); this.lamps(g, H);
      for (let i = 0; i < 5; i++) HL(g, 13, H - 15 + i * 2, 12, S(c, -0.45)); R(g, 26, H - 15, 4, 8, S(c, -0.2)); px.text(g, 'B', 27, H - 14, '#16121f', { sp: 0 });
      for (let i = 2; i < W - 3; i += 4) { R(g, i, H - 5, 2, 2, '#16121f'); }
      R(g, 22, 0, 4, 6, '#3a3d4a'); R(g, 23, 0, 2, 5, '#6d7a8c'); R(g, 21, 0, 6, 1, '#15161d'); R(g, 5, 4, 12, 5, S(c, -0.2)); HL(g, 5, 4, 12, S(c, 0.4));
    },
    glow(g, o, W, H) { this.lamps(g, H); },
    light: { x: 6, y: 16, r: 9, c: '#8cffc0' } });

  D('pipe_stack', { w: 2, d: 1, rise: 8, label: 'Pipe stack',
    draw(g, o, W, H) {
      const c = o.c || '#8b93a3'; shadow(g, 1, H - 1, 30);
      R(g, 3, H - 3, 3, 3, '#6b4a34'); R(g, 26, H - 3, 3, 3, '#6b4a34');
      const row = (y, x0, n) => { for (let i = 0; i < n; i++) { const yy = y - i * 0; } };
      const pipe = (x, y, len) => { R(g, x, y, len, 5, S(c, -0.62)); R(g, x, y + 1, len - 1, 3, c); HL(g, x, y + 1, len - 1, S(c, 0.45)); HL(g, x, y + 3, len - 1, S(c, -0.25)); px.circle(g, x + len - 1.5, y + 2, 2.5, S(c, -0.62)); px.circle(g, x + len - 1.5, y + 2, 1.5, '#16121f'); PX(g, x + len - 3, y + 1, S(c, 0.3)); };
      for (let i = 0; i < 4; i++) pipe(1, H - 7 - i * 4, 29 - (i & 1));
      for (let i = 0; i < 3; i++) pipe(0, H - 9 - i * 4 - 6, 27 + (i & 1));
      void row;
    } });

  D('cable_spool', { w: 1, d: 1, rise: 12, label: 'Cable spool',
    draw(g, o, W, H) {
      const c = '#a67444', cab = o.c || '#e2803a'; shadow(g, 2, H - 1, 12);
      // rear flange + cable + front flange (axis runs north-south)
      px.ellipse(g, 7.5, 9, 7.5, 8.5, S(c, -0.62)); px.ellipse(g, 7.5, 9, 6.5, 7.5, S(c, -0.15));
      R(g, 2, 6, 12, 14, S(cab, -0.5)); for (let x = 3; x < 13; x += 2) VL(g, x, 6, 14, cab); HL(g, 2, 6, 12, S(cab, 0.3));
      px.ellipse(g, 7.5, 18.5, 7.5, 8.5, S(c, -0.62)); px.ellipse(g, 7.5, 18.5, 6.5, 7.5, c);
      for (let x = 3; x < 13; x += 3) VL(g, x, 12, 13, S(c, -0.18)); px.ellipse(g, 7.5, 18.5, 2.5, 3, S(c, -0.5)); px.ellipse(g, 7.5, 18.5, 1.2, 1.5, '#16121f');
      for (const [x, y] of [[4, 14], [11, 14], [4, 23], [11, 23]]) PX(g, x, y, '#3a3d4a'); HL(g, 4, 12, 6, S(c, 0.3));
    } });

  D('scaffold', { w: 2, d: 1, rise: 30, label: 'Scaffold',
    draw(g, o, W, H) {
      const c = o.c || '#8b93a3', d = S(c, -0.5), pl = '#b08050';
      shadow(g, 1, H - 1, 30);
      // rear frame
      for (const x of [3, W - 4]) VL(g, x, 2, H - 14, d);
      HL(g, 3, 14, W - 6, d);
      // decks (plank tops)
      for (const y of [1, 24]) { R(g, 0, y, W, 9, S(pl, -0.6)); for (let i = 0; i < 3; i++) { R(g, 1, y + 1 + i * 2 + (i === 2 ? 1 : 0), W - 2, 2, i & 1 ? S(pl, 0.05) : S(pl, 0.2)); } R(g, 1, y + 7, W - 2, 1, S(pl, -0.25)); }
      // front frame + braces
      for (const x of [0, W - 2]) { R(g, x, 6, 2, H - 6, d); VL(g, x, 6, H - 6, c); }
      px.line(g, 2, 10, W - 3, 23, c); px.line(g, W - 3, 10, 2, 23, d); px.line(g, 2, 33, W - 3, H - 3, c); px.line(g, W - 3, 33, 2, H - 3, d);
      HL(g, 0, H - 1, 4, '#15161d'); HL(g, W - 4, H - 1, 4, '#15161d');
      R(g, 20, 0, 5, 4, '#d1423f'); HL(g, 20, 0, 5, '#ff8a80'); R(g, 6, 22, 4, 3, '#f0b443');
    } });
