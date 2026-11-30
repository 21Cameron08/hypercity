
  /* =========================== GARAGE =========================== */
  D('car_lift', { w: 3, d: 2, rise: 20, label: 'Two-post lift',
    draw(g, o, W, H) {
      const c = o.c || '#2f5f9c', y0 = 20, st = '#6d7a8c';
      // floor plate + hazard box
      R(g, 6, y0 + 13, W - 12, 3, S(st, -0.5)); HL(g, 6, y0 + 13, W - 12, st);
      for (let x = 4; x < W - 4; x += 4) { PX(g, x, y0 + 1, '#f6d960'); PX(g, x + 1, y0 + 1, '#f6d960'); PX(g, x, H - 2, '#f6d960'); PX(g, x + 1, H - 2, '#f6d960'); }
      // swing arms (lowered)
      for (const s of [0, 1]) {
        const bx = s ? W - 6 : 5, dir = s ? -1 : 1;
        px.line(g, bx, y0 + 14, bx + dir * 12, y0 + 6, S(st, -0.55)); px.line(g, bx, y0 + 15, bx + dir * 12, y0 + 7, st); px.line(g, bx, y0 + 15, bx + dir * 12, y0 + 24, S(st, -0.55)); px.line(g, bx, y0 + 14, bx + dir * 12, y0 + 23, st);
        px.circle(g, bx + dir * 12, y0 + 6.5, 1.8, '#15161d'); px.circle(g, bx + dir * 12, y0 + 23.5, 1.8, '#15161d');
      }
      // posts
      for (const x of [0, W - 6]) {
        R(g, x, 4, 6, 34, S(c, -0.62)); R(g, x + 1, 5, 4, 32, c); VL(g, x + 1, 5, 32, S(c, 0.4)); VL(g, x + 4, 6, 31, S(c, -0.25)); R(g, x, 3, 6, 3, S(c, -0.62)); R(g, x + 1, 3, 4, 2, S(c, 0.25));
        R(g, x + 2, 9, 2, 22, '#15161d'); R(g, x + 1, 26, 4, 5, st); HL(g, x + 1, 26, 4, '#c9d0d8');
        R(g, x - (x ? 0 : 0), 36, 6, 3, S(c, -0.62)); HL(g, x + 1, 36, 4, S(c, 0.1));
      }
      // power unit on the right post + release lever
      R(g, W - 9, 12, 4, 8, '#15161d'); R(g, W - 8, 13, 2, 6, '#f0b443'); PX(g, W - 8, 13, '#fff0a0'); px.line(g, W - 9, 21, W - 11, 24, '#d1423f');
      R(g, 1, 0, 4, 4, '#f6d960'); px.text(g, '!', 2, 0, '#16121f', { sp: 0 });
    } });

  D('tire_stack', { w: 1, d: 1, rise: 10, label: 'Tyre stack',
    draw(g, o, W, H) {
      const n = o.v === 'low' || o.v === 1 ? 2 : 4; shadow(g, 1, H - 1, 14);
      for (let i = 0; i < n; i++) { const y = H - 5 - i * 5; px.ellipse(g, 7.5, y, 7, 4.2, '#0e0d14'); px.ellipse(g, 7.5, y - 1, 6.5, 3.6, '#2a2a34'); for (let x = 2; x < 14; x += 2) PX(g, x, y + 2 + (x > 3 && x < 12 ? 1 : 0), '#15161d'); HL(g, 3, y - 3, 5, '#474b5c'); }
      const ty = H - 5 - (n - 1) * 5 - 1; px.ellipse(g, 7.5, ty, 3.5, 1.8, '#0e0d14'); px.ellipse(g, 7.5, ty + 0.3, 2.2, 1, '#565b6e');
    } });

  D('engine_hoist', { w: 1, d: 1, rise: 20, label: 'Engine hoist',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f', d = S(c, -0.55); shadow(g, 1, H - 1, 14);
      // legs
      px.line(g, 2, H - 2, 12, H - 2, d); px.line(g, 3, H - 6, 13, H - 6, d); HL(g, 2, H - 3, 11, c); PX(g, 2, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 13, H - 5, '#15161d');
      // mast
      R(g, 2, 6, 3, H - 8, d); VL(g, 3, 6, H - 9, c); VL(g, 2, 7, H - 10, S(c, 0.35));
      // boom
      px.line(g, 3, 6, 14, 2, d); px.line(g, 3, 5, 14, 1, c); px.line(g, 3, 4, 13, 1, S(c, 0.3));
      // ram
      px.line(g, 5, H - 9, 9, 5, '#c9d0d8'); px.line(g, 6, H - 9, 10, 5, '#6d7a8c');
      // chain + hook
      for (let y = 3; y < 13; y += 2) PX(g, 13, y, '#c9d0d8'); for (let y = 4; y < 13; y += 2) PX(g, 13, y, '#565b6e'); PX(g, 13, 13, '#c9982e'); PX(g, 12, 14, '#c9982e'); PX(g, 13, 15, '#c9982e'); PX(g, 14, 14, '#c9982e');
    } });

  D('engine_block', { w: 1, d: 1, rise: 10, label: 'Engine on stand',
    draw(g, o, W, H) {
      const st = '#8b93a3'; shadow(g, 1, H - 1, 14);
      // stand
      R(g, 2, H - 2, 12, 2, '#8f2b3a'); HL(g, 2, H - 2, 12, '#d1423f'); VL(g, 3, H - 9, 7, '#d1423f'); VL(g, 12, H - 9, 7, '#8f2b3a'); PX(g, 2, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d');
      // block
      box(g, 3, H - 4, 10, 7, 9, st); R(g, 4, 6, 8, 5, '#3a3d4a'); for (let i = 0; i < 4; i++) { R(g, 4 + i * 2, 6, 2, 2, o.c || '#d1423f'); PX(g, 4 + i * 2, 6, '#ff8a80'); } HL(g, 4, 9, 8, '#c9982e');
      px.circle(g, 6, H - 8, 2, '#15161d'); PX(g, 6, H - 8, '#c9d0d8'); px.circle(g, 10.5, H - 7.5, 1.5, '#15161d'); px.line(g, 6, H - 10, 11, H - 9, '#15161d');
      // headers
      for (let i = 0; i < 3; i++) px.line(g, 12, 8 + i * 2, 14, 10 + i * 2, '#a8781e');
    } });

  D('oil_drum', { w: 1, d: 1, rise: 14, label: 'Oil drum & pump',
    draw(g, o, W, H) {
      const c = o.c || '#2f6b47'; px.ellipse(g, 7.5, H - 3, 8, 3, '#15161d'); px.ellipse(g, 7.5, H - 3.5, 7, 2.2, '#2a2a34'); PX(g, 3, H - 3, '#5a3a22'); PX(g, 11, H - 2, '#5a3a22');
      drum(g, 3, H - 3, 10, 13, c); R(g, 4, H - 13, 8, 5, '#f6d960'); px.text(g, 'OIL', 3, H - 13, '#16121f', { sp: 0 }); HL(g, 4, H - 7, 8, S(c, -0.3));
      // hand pump
      VL(g, 8, 2, 8, '#c9d0d8'); VL(g, 9, 3, 7, '#6d7a8c'); HL(g, 8, 2, 5, '#c9d0d8'); VL(g, 12, 2, 4, '#6d7a8c'); px.line(g, 6, 1, 3, 4, '#d1423f');
    } });

  D('diag_computer', { w: 1, d: 1, rise: 16, frames: 2, fps: 2, label: 'Diagnostic cart',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f'; shadow(g, 1, H - 1, 14);
      PX(g, 2, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d');
      box(g, 1, H - 1, 14, 6, 13, c); R(g, 3, H - 11, 10, 3, S(c, -0.35)); HL(g, 5, H - 10, 6, '#c9d0d8'); R(g, 3, H - 7, 10, 4, S(c, -0.35)); HL(g, 5, H - 6, 6, '#c9d0d8');
      R(g, 3, 13, 9, 3, '#2a2a34'); px.dither(g, 3, 14, 9, 2, '#8b93a3', 0.5);
      mon(g, 2, 1, 12, 10); scr(g, 3, 2, 10, 8, 'chart', 5, o.frame | 0); R(g, 7, 11, 2, 2, '#15161d');
      px.line(g, 14, 12, 15, 20, '#f0b443'); PX(g, 15, 21, '#15161d');
    },
    glow(g, o) { scr(g, 3, 2, 10, 8, 'chart', 5, o.frame | 0); },
    light: { x: 8, y: 6, r: 12, c: '#7fe0c0' } });

  D('air_compressor', { w: 1, d: 1, rise: 12, label: 'Air compressor',
    draw(g, o, W, H) {
      const c = o.c || '#d1423f'; shadow(g, 1, H - 1, 14);
      // tank (horizontal)
      px.rrect(g, 1, H - 11, 14, 9, S(c, -0.62), 2); px.rrect(g, 2, H - 10, 12, 7, c, 2); HL(g, 3, H - 10, 10, S(c, 0.45)); HL(g, 3, H - 5, 10, S(c, -0.3)); VL(g, 12, H - 9, 5, S(c, -0.2));
      px.circle(g, 3.5, H - 2.5, 2, '#15161d'); PX(g, 3, H - 3, '#8b93a3'); R(g, 11, H - 3, 2, 3, '#2a2a34');
      // motor + pump head
      box(g, 3, H - 10, 7, 4, 5, '#3a3d4a'); for (let i = 0; i < 3; i++) VL(g, 4 + i * 2, H - 14, 3, '#15161d'); box(g, 10, H - 10, 4, 3, 4, '#6d7a8c');
      px.circle(g, 12, 5, 1.5, '#efe8d8'); PX(g, 12, 5, '#d1423f');
      // hose
      px.circle(g, 13, H - 6, 2, '#f0b443'); PX(g, 13, H - 6, c);
    } });

  D('fuel_pump', { w: 1, d: 2, rise: 18, label: 'Fuel pump',
    disp(g, glow) { R(g, 4, 13, 8, 5, glow ? '#c8ffd8' : '#cfe8d4'); px.text(g, '48', 5, 13, glow ? '#0c3a1c' : '#1f3a2c', { sp: 0 }); R(g, 4, 19, 8, 2, glow ? '#ffd080' : '#f6d960'); },
    draw(g, o, W, H) {
      const c = o.c || '#1f8a8a', a2 = o.c2 || '#f0803a';
      // concrete island
      px.rrect(g, 0, 18, W, H - 18, '#55535c', 2); px.rrect(g, 1, 19, W - 2, H - 23, '#b5b1a8', 2); HL(g, 2, 19, W - 4, '#d6d2c8'); R(g, 1, H - 4, W - 2, 3, '#8a8780'); for (let x = 1; x < W - 1; x += 4) R(g, x, H - 4, 2, 3, '#f6d960');
      R(g, 2, H - 16, 12, 9, 'rgba(12,8,24,0.25)');
      // pump body
      box(g, 2, H - 9, 12, 5, 27, '#e6e2da'); R(g, 3, 10, 10, 2, c); R(g, 3, 23, 10, 6, c); HL(g, 3, 23, 10, S(c, 0.35)); R(g, 3, 29, 10, 2, a2);
      R(g, 3, 12, 10, 10, '#2a2a34'); this.disp(g, false);
      px.circle(g, 8, 26, 2, '#f4efe6'); PX(g, 8, 26, a2); // Solvane sun mark
      // top sign
      R(g, 1, 0, 14, 6, S(c, -0.6)); R(g, 2, 1, 12, 4, c); px.text(g, 'SOL', 2, 1, '#f4efe6', { sp: 1 }); R(g, 7, 6, 2, 2, '#8b93a3');
      // hose + nozzle
      px.line(g, 14, 16, 15, 26, '#15161d'); px.line(g, 15, 26, 13, 33, '#15161d'); R(g, 12, 31, 3, 4, '#2a2a34'); PX(g, 12, 31, a2); R(g, 13, 14, 2, 3, '#2a2a34');
    },
    glow(g, o, W, H) { this.disp(g, true); R(g, 2, 1, 12, 4, px.rgba(o.c || '#1f8a8a', 0.5)); px.text(g, 'SOL', 2, 1, '#ffffff', { sp: 1 }); },
    light: { x: 8, y: 14, r: 16, c: '#d8fff0' } });

  D('car_wash_brush', { w: 1, d: 2, rise: 22, frames: 2, fps: 6, label: 'Car wash brush',
    draw(g, o, W, H) {
      const f = o.frame | 0, a = o.c || '#3f74c9', b = o.c2 || '#d1423f', st = '#8b93a3';
      // floor rail + drain
      R(g, 6, 24, 4, H - 26, '#3a3d4a'); VL(g, 7, 24, H - 26, '#6d7a8c'); px.ellipse(g, 7.5, H - 4, 7.5, 3, 'rgba(12,8,24,0.3)');
      // gantry arm
      R(g, 0, 0, W, 4, S(st, -0.6)); R(g, 0, 1, W, 2, st); HL(g, 0, 1, W, '#d4dae4'); R(g, 7, 3, 2, 4, '#565b6e');
      // brush drum
      for (let y = 6; y < H - 5; y++) {
        const t = (y - 6) / (H - 11), hw = 5 + Math.round(Math.sin(t * 3.14) * 2.4), band = ((y + f * 2) >> 2) & 1;
        const col = band ? a : b;
        HL(g, 8 - hw, y, hw * 2, S(col, -0.15)); HL(g, 8 - hw + 1, y, hw, col); PX(g, 8 - hw + 1 + ((y * 7 + f * 3) % Math.max(1, hw)), y, S(col, 0.45)); PX(g, 8 - hw, y, S(col, -0.55)); PX(g, 7 + hw, y, S(col, -0.55));
        if ((y + f) % 3 === 0) { PX(g, 8 - hw - 1, y, col); PX(g, 8 + hw, y, S(col, -0.3)); }
      }
      PX(g, 3, H - 3, '#bfe4ff'); PX(g, 11, H - 2, '#bfe4ff'); PX(g, 7, H - 1, '#bfe4ff');
    } });

  /* =========================== MEDICAL =========================== */
  D('hospital_bed', { w: 1, d: 2, rise: 10, rot: true, label: 'Hospital bed',
    draw(g, o, W, H) {
      const rot = o.rot | 0, fr = '#b8c4d0', sh = '#f4f2ee', bl = o.c || '#7fb4d6';
      if (rot === 0 || rot === 3) {
        const hn = rot === 0; // head north
        shadow(g, 1, H - 1, 14); PX(g, 2, H - 1, '#15161d'); PX(g, 13, H - 1, '#15161d'); VL(g, 2, H - 6, 5, '#6d7a8c'); VL(g, 13, H - 6, 5, '#6d7a8c');
        R(g, 1, 4, 14, H - 9, S(fr, -0.6)); R(g, 2, 5, 12, H - 13, sh); R(g, 1, H - 8, 14, 3, S(fr, -0.2)); HL(g, 1, H - 8, 14, '#f4f6fa');
        if (hn) { R(g, 1, 0, 14, 6, S(fr, -0.6)); R(g, 2, 1, 12, 4, fr); HL(g, 2, 1, 12, '#f4f6fa'); px.rrect(g, 4, 6, 8, 5, '#d9d6cf', 1); px.rrect(g, 4, 6, 8, 4, '#ffffff', 1); R(g, 2, 15, 12, H - 23, bl); HL(g, 2, 15, 12, S(bl, 0.4)); R(g, 2, 13, 12, 2, sh); VL(g, 13, 16, H - 25, S(bl, -0.25)); R(g, 1, H - 11, 14, 4, S(fr, -0.6)); R(g, 2, H - 10, 12, 2, fr); }
        else { R(g, 2, 5, 12, H - 24, bl); HL(g, 2, 5, 12, S(bl, 0.4)); R(g, 2, H - 20, 12, 2, sh); px.rrect(g, 4, H - 17, 8, 5, '#d9d6cf', 1); px.rrect(g, 4, H - 17, 8, 4, '#ffffff', 1); R(g, 1, 2, 14, 3, S(fr, -0.6)); HL(g, 2, 3, 12, fr); R(g, 1, H - 14, 14, 9, S(fr, -0.6)); R(g, 2, H - 13, 12, 7, fr); HL(g, 2, H - 13, 12, '#f4f6fa'); for (let i = 0; i < 3; i++) VL(g, 4 + i * 4, H - 11, 4, S(fr, -0.3)); }
        // side rails
        VL(g, 0, 14, 12, '#8b93a3'); VL(g, 15, 14, 12, '#8b93a3'); PX(g, 0, 13, '#c9d0d8'); PX(g, 15, 13, '#c9d0d8');
        R(g, 14, hn ? 3 : H - 16, 2, 3, '#d1423f');
      } else {
        const hw = rot === 1; // head west
        const cv = px.sprite(W, H, (q) => {
          shadow(q, 1, H - 1, 30); for (const x of [3, 27]) { PX(q, x, H - 1, '#15161d'); VL(q, x, H - 6, 5, '#6d7a8c'); }
          R(q, 1, 6, 30, 16, S(fr, -0.6)); R(q, 2, 7, 28, 10, sh); R(q, 2, 17, 28, 4, S(fr, -0.15)); HL(q, 2, 17, 28, '#f4f6fa');
          R(q, 0, 2, 3, 20, S(fr, -0.6)); R(q, 1, 3, 1, 18, fr);            // headboard
          px.rrect(q, 4, 8, 6, 8, '#d9d6cf', 1); px.rrect(q, 4, 8, 5, 7, '#ffffff', 1);
          R(q, 13, 7, 17, 10, bl); HL(q, 13, 7, 17, S(bl, 0.4)); R(q, 11, 7, 2, 10, sh); HL(q, 13, 16, 17, S(bl, -0.25));
          R(q, 30, 5, 2, 17, S(fr, -0.6)); VL(q, 30, 6, 15, fr);
          HL(q, 12, 19, 12, '#8b93a3'); R(q, 1, 0, 2, 3, '#d1423f');
        });
        g.drawImage(hw ? cv : px.flipX(cv), 0, 0);
      }
    } });

  D('exam_table', { w: 1, d: 2, rise: 9, label: 'Exam table',
    draw(g, o, W, H) {
      const c = o.c || '#2f9c95', b = '#e6e2da'; shadow(g, 1, H - 1, 14);
      box(g, 2, H - 1, 12, 4, 6, b); R(g, 4, H - 6, 8, 3, S(b, -0.25)); HL(g, 6, H - 5, 4, '#8b93a3');
      px.rrect(g, 1, 1, 14, H - 8, S(c, -0.62), 2); px.rrect(g, 2, 2, 12, H - 13, c, 1); HL(g, 3, 2, 10, S(c, 0.4)); R(g, 2, H - 11, 12, 3, S(c, -0.25));
      R(g, 4, 3, 8, H - 15, '#f4f2ee'); R(g, 4, 3, 8, 1, '#ffffff'); HL(g, 4, 9, 8, '#d9d6cf'); R(g, 3, 1, 10, 2, '#d9d6cf'); // paper roll
      px.rrect(g, 5, 4, 6, 4, '#ffffff', 1);
      R(g, 0, H - 5, 5, 4, '#565b6e'); HL(g, 0, H - 5, 5, '#8b93a3');
    } });

  D('med_cabinet', { w: 1, d: 1, rise: 20, label: 'Medicine cabinet',
    draw(g, o, W, H) {
      const c = '#e9e6df'; box(g, 1, H, 14, 7, 28, c);
      R(g, 2, H - 27, 12, 17, S(c, -0.35)); R(g, 3, H - 26, 10, 15, '#b9d8e4');
      for (let r = 0; r < 3; r++) { const y = H - 22 + r * 5; HL(g, 3, y, 10, '#8fa6b0'); for (let i = 0; i < 5; i++) { const cc = ['#d1423f', '#3f74c9', '#f0b443', '#f4f2ee', '#4f9a52', '#a073e0'][(i + r * 2) % 6], hh = 2 + ((i + r) % 2); R(g, 3 + i * 2, y - hh, 2, hh, cc); PX(g, 3 + i * 2, y - hh, '#f4f2ee'); } }
      VL(g, 8, H - 26, 15, S(c, -0.35)); VL(g, 4, H - 25, 8, 'rgba(255,255,255,0.6)'); VL(g, 10, H - 25, 5, 'rgba(255,255,255,0.45)');
      R(g, 2, H - 9, 12, 7, S(c, -0.12)); VL(g, 8, H - 9, 7, S(c, -0.4)); PX(g, 7, H - 6, '#8b93a3'); PX(g, 9, H - 6, '#8b93a3');
      R(g, 6, 1, 4, 5, '#f4f2ee'); R(g, 7, 1, 2, 5, '#d1423f'); R(g, 6, 3, 4, 1, '#d1423f');
    } });

  D('iv_stand', { w: 1, d: 1, rise: 22, label: 'IV stand',
    draw(g, o, W, H) {
      shadow(g, 3, H - 1, 10); HL(g, 3, H - 2, 10, '#6d7a8c'); px.line(g, 5, H - 4, 10, H - 4, '#8b93a3'); PX(g, 3, H - 1, '#15161d'); PX(g, 12, H - 1, '#15161d'); PX(g, 8, H - 1, '#15161d');
      VL(g, 8, 2, H - 4, '#b8c4d0'); VL(g, 7, 3, H - 6, '#f4f6fa'); HL(g, 5, 2, 7, '#b8c4d0'); PX(g, 5, 3, '#b8c4d0'); PX(g, 11, 3, '#b8c4d0');
      px.rrect(g, 9, 4, 5, 9, '#8fa6b0', 1); R(g, 10, 5, 3, 7, '#dff2f8'); R(g, 10, 8, 3, 4, o.c || '#a8e0f0'); VL(g, 10, 5, 6, '#ffffff'); px.line(g, 11, 13, 10, 22, '#dff2f8'); PX(g, 11, 15, '#8fa6b0');
      R(g, 3, 4, 3, 5, '#d1423f'); PX(g, 4, 5, '#ff8a80');
    } });

  D('xray_viewer', { w: 2, d: 1, wall: true, rise: 18, label: 'X-ray viewer',
    films(g, glow) {
      for (const x of [3, 17]) { R(g, x, 3, 12, 12, glow ? '#1c2c40' : '#16202e'); }
      const b = glow ? '#e8f6ff' : '#b8d0e0', m = glow ? '#9cc4dc' : '#6f8ea6';
      // ribcage
      VL(g, 9, 4, 10, b); for (let i = 0; i < 4; i++) { HL(g, 5, 5 + i * 2, 4, m); HL(g, 10, 5 + i * 2, 4, m); PX(g, 4, 6 + i * 2, m); PX(g, 14, 6 + i * 2, m); } px.ellipse(g, 9, 4, 2, 1, m);
      // hand
      R(g, 21, 10, 5, 4, m); for (let i = 0; i < 4; i++) { VL(g, 20 + i * 2, 4 + (i === 0 || i === 3 ? 1 : 0), 6, b); PX(g, 20 + i * 2, 7, m); } px.line(g, 26, 11, 28, 9, b); VL(g, 23, 14, 1, m);
    },
    draw(g, o, W, H) { R(g, 1, 1, W - 2, H - 2, '#8b93a3'); R(g, 2, 2, W - 4, H - 4, '#dfeaf2'); this.films(g, false); R(g, 14, H - 2, 4, 1, '#15161d'); PX(g, 28, H - 2, '#5cf29a'); },
    glow(g, o, W, H) { R(g, 2, 2, W - 4, H - 4, 'rgba(210,235,255,0.75)'); this.films(g, true); },
    light: { x: 16, y: 9, r: 20, c: '#cfe8ff' } });

  D('waiting_chairs', { w: 3, d: 1, rise: 10, rot: true, label: 'Waiting chairs',
    draw(g, o, W, H) {
      const c = o.c || '#3f74c9', rot = o.rot | 0, st = '#6d7a8c', d = S(c, -0.62);
      if (rot === 0 || rot === 3) {
        shadow(g, 2, H - 1, W - 4); R(g, 2, H - 5, W - 4, 2, S(st, -0.4)); HL(g, 2, H - 5, W - 4, st); for (const x of [4, W - 6]) { VL(g, x, H - 4, 3, st); HL(g, x - 1, H - 1, 4, '#15161d'); }
        for (let i = 0; i < 3; i++) {
          const x = 2 + i * 15 - (i ? i : 0);
          if (rot === 0) { px.rrect(g, x, 1, 13, 12, d, 2); px.rrect(g, x + 1, 2, 11, 9, c, 1); HL(g, x + 2, 2, 9, S(c, 0.4)); HL(g, x + 4, 6, 5, S(c, -0.3)); px.rrect(g, x, 12, 13, 9, d, 2); px.rrect(g, x + 1, 12, 11, 6, S(c, 0.15), 1); R(g, x + 1, 18, 11, 2, S(c, -0.2)); }
          else { px.rrect(g, x, 8, 13, 9, d, 2); px.rrect(g, x + 1, 9, 11, 6, S(c, 0.15), 1); px.rrect(g, x, 8, 13, 13, d, 2); px.rrect(g, x + 1, 9, 11, 11, S(c, -0.08), 1); HL(g, x + 2, 9, 9, S(c, 0.3)); HL(g, x + 4, 13, 5, S(c, -0.35)); R(g, x + 1, 5, 11, 3, S(c, 0.2)); HL(g, x + 1, 4, 11, d); }
        }
      } else {
        const cv = px.sprite(W, H, (q) => {     // row runs north-south, chairs face west
          shadow(q, 2, H - 1, 12); R(q, 8, 12, 3, H - 16, S(st, -0.4)); VL(q, 8, 12, H - 16, st);
          for (let i = 0; i < 3; i++) { const y = 2 + i * 15; px.rrect(q, 10, y, 6, 15, d, 1); R(q, 11, y + 1, 4, 9, c); VL(q, 11, y + 1, 9, S(c, 0.35)); R(q, 11, y + 10, 4, 4, S(c, -0.2)); px.rrect(q, 1, y + 5, 11, 12, d, 1); R(q, 2, y + 6, 9, 7, S(c, 0.15)); HL(q, 2, y + 6, 9, S(c, 0.4)); R(q, 2, y + 13, 9, 3, S(c, -0.2)); }
          VL(q, 9, H - 4, 3, st); HL(q, 7, H - 1, 5, '#15161d');
        });
        g.drawImage(rot === 1 ? cv : px.flipX(cv), 0, 0);
      }
    } });

  D('wheelchair', { w: 1, d: 1, rise: 12, label: 'Wheelchair',
    draw(g, o, W, H) {
      const c = o.c || '#2b4a86', st = '#b8c4d0'; shadow(g, 1, H - 1, 14);
      px.circle(g, 6.5, H - 6.5, 6, '#15161d'); px.circle(g, 6.5, H - 6.5, 5, st); px.circle(g, 6.5, H - 6.5, 4, 'rgba(0,0,0,0)'); g.clearRect(3, H - 10, 7, 7); px.line(g, 3, H - 7, 10, H - 7, st); px.line(g, 6, H - 10, 6, H - 3, st); px.line(g, 4, H - 9, 9, H - 4, st); px.line(g, 9, H - 9, 4, H - 4, st); px.circle(g, 6.5, H - 6.5, 1, '#15161d');
      R(g, 2, 5, 3, 11, S(c, -0.6)); R(g, 3, 5, 1, 10, c); HL(g, 1, 4, 4, '#15161d');            // back + handle
      R(g, 4, 14, 9, 3, S(c, -0.6)); HL(g, 4, 14, 9, c); HL(g, 4, 11, 7, st);                    // seat + arm
      px.line(g, 12, 16, 14, 23, st); HL(g, 12, 24, 4, '#6d7a8c'); px.circle(g, 13, H - 2.5, 1.5, '#15161d');
    } });

  D('pharmacy_counter', { w: 2, d: 1, rise: 16, label: 'Pharmacy counter',
    draw(g, o, W, H) {
      const c = '#eeeae2', gr = o.c || '#2f9a5f';
      box(g, 0, H, W, 10, 13, c); R(g, 1, H - 12, W - 2, 2, gr); HL(g, 1, H - 2, W - 2, S(c, -0.3));
      R(g, 11, H - 9, 10, 7, gr); R(g, 15, H - 8, 2, 5, '#f4f2ee'); R(g, 13, H - 6, 6, 1, '#f4f2ee'); R(g, 14, H - 7, 4, 3, '#f4f2ee'); R(g, 15, H - 8, 2, 5, '#f4f2ee');
      // sneeze guard
      R(g, 1, 6, 14, 11, 'rgba(160,215,235,0.30)'); VL(g, 3, 7, 9, 'rgba(255,255,255,0.55)'); HL(g, 1, 6, 14, '#b8c4d0'); VL(g, 1, 6, 12, '#b8c4d0'); VL(g, 14, 6, 12, '#b8c4d0'); R(g, 5, 15, 6, 2, 'rgba(20,24,40,0.45)');
      // register + pill bottles + bag
      box(g, 18, 16, 8, 4, 5, '#3a3d4a'); R(g, 19, 8, 5, 2, '#8cffc0'); for (let i = 0; i < 3; i++) { R(g, 27 + (i % 2) * 2, 9 + i * 2, 2, 3, ['#f0803a', '#f4f2ee', '#3f74c9'][i]); PX(g, 27 + (i % 2) * 2, 9 + i * 2, '#f4f2ee'); }
      R(g, 16, 13, 4, 4, '#f4f2ee'); PX(g, 17, 14, gr); PX(g, 18, 15, gr);
    },
    glow(g) { R(g, 19, 8, 5, 2, '#8cffc0'); } });

  /* =========================== GYM / GROOMING =========================== */
  D('gym_rack', { w: 2, d: 1, rise: 12, label: 'Dumbbell rack',
    draw(g, o, W, H) {
      const st = '#3a3d4a'; shadow(g, 1, H - 1, 30);
      for (const x of [1, W - 4]) { R(g, x, 6, 3, H - 6, '#15161d'); VL(g, x + 1, 7, H - 8, st); HL(g, x - 1 < 0 ? 0 : x - 1, H - 1, 5, '#15161d'); }
      for (let t = 0; t < 2; t++) {
        const y = 8 + t * 10; R(g, 2, y + 5, W - 4, 3, '#15161d'); HL(g, 2, y + 5, W - 4, '#6d7a8c');
        for (let i = 0; i < 4; i++) { const s = t === 0 ? 2 + (i >> 1) : 3 + (i >> 1), x = 4 + i * 7, col = t ? '#2a2a34' : ['#d1423f', '#f0b443', '#3f74c9', '#4f9a52'][i]; R(g, x, y + 5 - s, 2, s, S(col, -0.3)); R(g, x + 4, y + 5 - s, 2, s, S(col, -0.3)); R(g, x, y + 5 - s, 2, 1, S(col, 0.3)); R(g, x + 4, y + 5 - s, 2, 1, S(col, 0.3)); VL(g, x, y + 5 - s, s, col); VL(g, x + 4, y + 5 - s, s, col); HL(g, x + 2, y + 4 - (s >> 1), 2, '#c9d0d8'); }
      }
    } });

  D('squat_rack', { w: 2, d: 2, rise: 26, label: 'Power rack',
    draw(g, o, W, H) {
      const c = o.c || '#c2302e', d = S(c, -0.6), y0 = 26;
      // platform
      R(g, 0, y0, W, 32, '#15161d'); R(g, 1, y0 + 1, W - 2, 28, '#2a2a34'); R(g, 7, y0 + 1, W - 14, 28, '#b08050'); for (let y = y0 + 4; y < y0 + 28; y += 5) HL(g, 7, y, W - 14, '#8a5f38'); R(g, 1, H - 3, W - 2, 2, '#1c1c24');
      px.dither(g, 1, y0 + 1, 6, 28, '#3a3d4a', 0.25); px.dither(g, W - 7, y0 + 1, 6, 28, '#3a3d4a', 0.25);
      // rear uprights + top
      for (const x of [3, W - 6]) { R(g, x, 2, 3, 30, d); VL(g, x + 1, 3, 28, S(c, -0.2)); }
      R(g, 3, 1, W - 6, 3, d); HL(g, 4, 2, W - 8, S(c, -0.1));
      // side top bars
      R(g, 3, 4, 3, 22, d); VL(g, 4, 4, 22, S(c, 0.1)); R(g, W - 6, 4, 3, 22, d); VL(g, W - 5, 4, 22, S(c, 0.1));
      // barbell on hooks
      R(g, 0, 32, W, 2, '#8b93a3'); HL(g, 0, 32, W, '#f4f6fa'); for (const x of [0, W - 3]) { R(g, x, 28, 3, 10, '#15161d'); R(g, x + (x ? 0 : 1), 29, 2, 8, '#2a2a34'); VL(g, x + 1, 30, 6, '#d1423f'); }
      // front uprights + top
      for (const x of [3, W - 6]) { R(g, x, 24, 3, H - 26, d); VL(g, x + 1, 25, H - 28, c); VL(g, x, 25, H - 28, S(c, 0.3)); for (let y = 28; y < H - 6; y += 3) PX(g, x + 1, y, d); HL(g, x - 1, H - 2, 5, d); }
      R(g, 3, 23, W - 6, 3, d); HL(g, 4, 24, W - 8, c); HL(g, 4, 23, W - 8, S(c, 0.3));
      R(g, 6, 31, 2, 3, '#f0b443'); R(g, W - 8, 31, 2, 3, '#f0b443');
    } });

  D('bike_machine', { w: 1, d: 2, rise: 14, frames: 2, fps: 5, label: 'Spin bike',
    draw(g, o, W, H) {
      const c = o.c || '#2a2a34', a = o.c2 || '#d1423f', st = '#8b93a3', f = o.frame | 0;
      px.ellipse(g, 7.5, H - 3, 7, 2.5, 'rgba(12,8,24,0.3)');
      R(g, 2, H - 4, 12, 2, '#15161d'); HL(g, 2, H - 4, 12, st); R(g, 3, 20, 10, 2, '#15161d'); HL(g, 3, 20, 10, st);
      // flywheel (front/north)
      px.ellipse(g, 7.5, 16, 5, 6, '#15161d'); px.ellipse(g, 7.5, 16, 4, 5, a); px.ellipse(g, 7.5, 16, 2, 3, S(a, -0.4)); PX(g, 6 + f, 13 + f * 2, S(a, 0.5)); PX(g, 9 - f, 19 - f * 2, S(a, 0.5));
      // frame
      R(g, 7, 12, 2, H - 18, c); VL(g, 7, 12, H - 18, '#565b6e');
      // handlebars + console
      R(g, 7, 3, 2, 10, c); HL(g, 3, 4, 10, c); HL(g, 3, 3, 10, '#565b6e'); PX(g, 3, 5, c); PX(g, 12, 5, c); R(g, 6, 1, 4, 3, '#15161d'); R(g, 7, 1, 2, 2, '#5cf29a');
      // pedals
      HL(g, 3, 28 + f * 2, 3, st); HL(g, 10, 30 - f * 2, 3, st);
      // saddle
      px.rrect(g, 5, H - 15, 6, 6, '#15161d', 1); R(g, 6, H - 14, 4, 3, '#3a3d4a'); HL(g, 6, H - 14, 4, '#6a7084'); VL(g, 8, H - 9, 5, st);
    },
    glow(g) { R(g, 7, 1, 2, 2, '#8cffc0'); } });

  D('rowing_machine', { w: 1, d: 2, rise: 8, label: 'Rowing machine',
    draw(g, o, W, H) {
      const st = '#b8c4d0', c = '#2a2a34';
      px.ellipse(g, 7.5, H - 2.5, 6, 2, 'rgba(12,8,24,0.3)');
      // fan housing (north)
      px.circle(g, 7.5, 7, 6.5, '#15161d'); px.circle(g, 7.5, 7, 5.5, c); px.circle(g, 7.5, 7, 3.5, '#474b5c'); for (let k = 0; k < 6; k++) px.line(g, 7, 7, Math.round(7.5 + Math.cos(k * 1.05) * 4), Math.round(7 + Math.sin(k * 1.05) * 4), '#15161d'); PX(g, 7, 7, st);
      R(g, 5, 0, 5, 3, '#15161d'); R(g, 6, 0, 3, 2, '#5cf29a');
      // rail
      R(g, 6, 13, 4, H - 16, S(st, -0.5)); R(g, 7, 13, 2, H - 17, st); VL(g, 7, 13, H - 17, '#f4f6fa'); R(g, 3, H - 4, 10, 3, '#15161d'); HL(g, 3, H - 4, 10, '#565b6e');
      // foot plates, handle, seat
      R(g, 2, 14, 4, 5, c); R(g, 10, 14, 4, 5, c); HL(g, 2, 14, 4, '#565b6e'); HL(g, 10, 14, 4, '#565b6e'); HL(g, 3, 17, 2, o.c || '#d1423f'); HL(g, 11, 17, 2, o.c || '#d1423f');
      HL(g, 3, 12, 10, c); PX(g, 8, 11, st); PX(g, 8, 10, st);
      px.rrect(g, 4, 26, 8, 6, '#15161d', 1); R(g, 5, 27, 6, 3, '#3a3d4a'); HL(g, 5, 27, 6, '#6a7084');
    },
    glow(g) { R(g, 6, 0, 3, 2, '#8cffc0'); } });

  D('gym_mat', { w: 2, d: 2, flat: true, scalable: true, label: 'Gym mat',
    draw(g, o, W, H) {
      const c = o.c || '#3f74c9'; px.rrect(g, 0, 0, W, H, S(c, -0.55), 1); R(g, 1, 1, W - 2, H - 3, c); R(g, 1, H - 2, W - 2, 1, S(c, -0.3));
      for (let x = 16; x < W; x += 16) { VL(g, x, 1, H - 3, S(c, -0.3)); VL(g, x - 1, 1, H - 3, S(c, 0.2)); } for (let y = 16; y < H; y += 16) { HL(g, 1, y, W - 2, S(c, -0.3)); HL(g, 1, y - 1, W - 2, S(c, 0.2)); }
      HL(g, 1, 1, W - 2, S(c, 0.3)); px.dither(g, 1, 1, W - 2, H - 3, S(c, 0.12), 0.12);
    } });

  D('boxing_ring', { w: 4, d: 3, rise: 12, flat: true, label: 'Boxing ring',
    draw(g, o, W, H) {
      const c = o.c || '#c9d6e4', ap = o.c2 || '#8f2b3a', y0 = 12, rope = ['#d1423f', '#f4efe6', '#3f74c9'];
      // apron + canvas
      R(g, 0, y0 - 2, W, H - y0 + 2, S(ap, -0.6)); R(g, 1, y0 - 1, W - 2, 38, c); HL(g, 1, y0 - 1, W - 2, S(c, 0.4)); px.dither(g, 1, y0 - 1, W - 2, 38, S(c, -0.1), 0.2);
      px.circle(g, W / 2, y0 + 18, 8, S(c, -0.14)); px.circle(g, W / 2, y0 + 18, 6, c); px.text(g, 'PV', W / 2 - 3, y0 + 16, S(c, -0.3), { sp: 1 });
      R(g, 1, H - 11, W - 2, 10, ap); HL(g, 1, H - 11, W - 2, S(ap, 0.35)); HL(g, 1, H - 2, W - 2, S(ap, -0.3)); for (let x = 8; x < W; x += 12) VL(g, x, H - 10, 8, S(ap, -0.25)); px.textC(g, 'VERITY BOXING', W / 2, H - 8, '#f4efe6');
      // back ropes
      for (let i = 0; i < 3; i++) HL(g, 3, y0 - 9 + i * 3, W - 6, rope[i]);
      // side ropes (run north-south)
      for (let i = 0; i < 3; i++) { VL(g, 2, y0 - 9 + i * 3, 37, S(rope[i], -0.25)); VL(g, W - 3, y0 - 9 + i * 3, 37, S(rope[i], -0.25)); }
      // front ropes
      for (let i = 0; i < 3; i++) HL(g, 3, y0 + 28 + i * 3, W - 6, rope[i]);
      // corner posts
      const post = (x, yb, col) => { R(g, x, yb - 13, 4, 13, S(col, -0.6)); R(g, x + 1, yb - 12, 2, 11, col); VL(g, x + 1, yb - 12, 11, S(col, 0.4)); R(g, x, yb - 14, 4, 2, '#f4efe6'); };
      post(0, y0 + 1, '#d1423f'); post(W - 4, y0 + 1, '#3f74c9'); post(0, y0 + 38, '#f4efe6'); post(W - 4, y0 + 38, '#f4efe6');
    } });

  D('barber_chair', { w: 1, d: 1, rise: 14, rot: true, label: 'Barber chair',
    draw(g, o, W, H) {
      const c = o.c || '#a8263a', ch = '#c9d0d8', d = S(c, -0.62), rot = o.rot | 0;
      px.ellipse(g, 7.5, H - 2.5, 6, 2.5, '#3a3d4a'); px.ellipse(g, 7.5, H - 3, 5, 1.8, ch); R(g, 6, H - 9, 4, 6, '#6d7a8c'); VL(g, 6, H - 9, 6, '#f4f6fa');
      if (rot === 0) {
        px.rrect(g, 2, 3, 12, 14, d, 2); px.rrect(g, 3, 4, 10, 11, c, 1); HL(g, 4, 4, 8, S(c, 0.4)); for (let y = 7; y < 14; y += 3) HL(g, 4, y, 8, S(c, -0.25)); px.rrect(g, 5, 0, 6, 4, d, 1); R(g, 6, 1, 4, 2, S(c, 0.15));
        px.rrect(g, 2, 15, 12, 7, d, 1); R(g, 3, 15, 10, 4, S(c, 0.2)); R(g, 3, 19, 10, 2, S(c, -0.2));
        R(g, 0, 11, 3, 8, '#6d7a8c'); VL(g, 0, 11, 8, ch); R(g, 13, 11, 3, 8, '#6d7a8c'); VL(g, 14, 11, 8, ch); R(g, 4, H - 6, 8, 2, '#6d7a8c'); HL(g, 4, H - 6, 8, ch);
      } else if (rot === 3) {
        px.rrect(g, 5, 0, 6, 4, d, 1); R(g, 6, 1, 4, 2, S(c, -0.05));
        px.rrect(g, 2, 3, 12, 18, d, 2); px.rrect(g, 3, 4, 10, 16, S(c, -0.1), 1); HL(g, 4, 4, 8, S(c, 0.3)); VL(g, 12, 6, 13, S(c, -0.3)); R(g, 6, 8, 4, 8, S(c, -0.22)); HL(g, 4, 19, 8, ch);
        R(g, 0, 11, 3, 8, '#6d7a8c'); VL(g, 0, 11, 8, ch); R(g, 13, 11, 3, 8, '#6d7a8c'); VL(g, 14, 11, 8, ch);
      } else {
        const cv = px.sprite(W, H, (q) => { // faces west
          px.rrect(q, 9, 1, 5, 17, d, 1); R(q, 10, 2, 3, 15, S(c, -0.1)); VL(q, 10, 2, 15, S(c, 0.3)); px.rrect(q, 9, 0, 5, 4, d, 1); R(q, 10, 1, 3, 2, c);
          px.rrect(q, 2, 13, 12, 7, d, 1); R(q, 3, 14, 10, 3, S(c, 0.2)); R(q, 3, 17, 10, 2, S(c, -0.2)); HL(q, 4, 11, 8, ch); VL(q, 4, 11, 3, '#6d7a8c');
          px.line(q, 3, 20, 0, 23, '#6d7a8c'); HL(q, 0, 24, 4, ch);
        });
        g.globalCompositeOperation = 'source-over'; g.drawImage(rot === 1 ? cv : px.flipX(cv), 0, 0);
      }
    } });

  D('salon_mirror', { w: 1, d: 1, wall: true, rise: 24, label: 'Salon mirror',
    bulbs(g, col) { for (let x = 2; x < 15; x += 3) { PX(g, x, 1, col); } for (let y = 4; y < 15; y += 3) { PX(g, 1, y, col); PX(g, 14, y, col); } },
    draw(g, o, W, H) {
      const fr = o.c || '#2a2a34'; R(g, 0, 0, 16, 17, fr); R(g, 3, 3, 10, 12, '#9cc4dc'); R(g, 3, 3, 10, 12, 'rgba(255,255,255,0.15)'); px.line(g, 4, 10, 9, 4, '#d4ecf8'); px.line(g, 7, 13, 12, 7, '#bfe0f0'); HL(g, 3, 14, 10, '#6f96b0');
      this.bulbs(g, '#fff0c0');
      R(g, 1, 19, 14, 3, '#6b4a34'); HL(g, 1, 19, 14, '#a67444'); R(g, 3, 16, 2, 3, '#e56aa8'); R(g, 6, 15, 2, 4, '#3f9c95'); PX(g, 6, 15, '#f4efe6'); R(g, 9, 17, 3, 2, '#f0b443'); VL(g, 13, 15, 4, '#c9d0d8');
    },
    glow(g) { this.bulbs(g, '#fff8dc'); R(g, 3, 3, 10, 12, 'rgba(255,240,200,0.18)'); },
    light: { x: 8, y: 8, r: 18, c: '#fff0c8' } });

  D('tattoo_chair', { w: 1, d: 2, rise: 9, label: 'Tattoo chair',
    draw(g, o, W, H) {
      const c = o.c || '#23232c', d = '#0e0d14', ch = '#c9d0d8'; shadow(g, 1, H - 1, 12);
      R(g, 4, H - 8, 6, 7, '#6d7a8c'); VL(g, 4, H - 8, 7, ch); R(g, 2, H - 3, 10, 2, '#3a3d4a'); HL(g, 2, H - 3, 10, ch);
      px.rrect(g, 1, 0, 12, H - 8, d, 2); px.rrect(g, 2, 1, 10, 11, S(c, 0.25), 1); px.rrect(g, 2, 13, 10, 12, S(c, 0.15), 1); R(g, 2, 25, 10, 5, S(c, 0.05)); HL(g, 2, 12, 10, d); HL(g, 2, 25, 10, d); HL(g, 3, 1, 8, '#565b6e'); HL(g, 3, 13, 8, '#474b5c');
      R(g, 2, H - 11, 10, 2, S(c, -0.2)); px.rrect(g, 4, 2, 6, 4, '#3a3d4a', 1);
      R(g, 0, 15, 2, 8, d); VL(g, 0, 15, 8, '#474b5c');
      // ink tray on a stand
      R(g, 12, 16, 4, 6, '#8b93a3'); HL(g, 12, 16, 4, '#f4f6fa'); PX(g, 13, 17, '#d1423f'); PX(g, 14, 18, '#3f74c9'); PX(g, 13, 19, '#16121f'); PX(g, 14, 20, '#4f9a52'); VL(g, 14, 22, H - 23, '#6d7a8c'); HL(g, 12, H - 1, 4, '#3a3d4a');
    } });

  D('wash_basin', { w: 1, d: 1, rise: 12, label: 'Wash basin',
    draw(g, o, W, H) {
      const c = o.c || '#eeeae2'; shadow(g, 3, H - 1, 10);
      R(g, 5, H - 12, 6, 12, S(c, -0.55)); R(g, 6, H - 12, 4, 11, S(c, -0.08)); VL(g, 6, H - 12, 11, c);
      px.rrect(g, 1, 4, 14, 13, S(c, -0.55), 2); px.rrect(g, 2, 5, 12, 8, c, 2); R(g, 2, 13, 12, 3, S(c, -0.15));
      px.ellipse(g, 7.5, 9.5, 4.5, 3, S(c, -0.3)); px.ellipse(g, 7.5, 10, 3.5, 2.2, '#a8d8ec'); PX(g, 7, 10, '#3a3d4a'); PX(g, 6, 9, '#ffffff');
      R(g, 7, 2, 2, 5, '#c9d0d8'); HL(g, 6, 2, 4, '#f4f6fa'); PX(g, 5, 5, '#3f74c9'); PX(g, 10, 5, '#d1423f');
    } });

  /* ===================== SCHOOL / CIVIC / POLICE ===================== */
  D('school_desk', { w: 1, d: 1, rise: 9, label: 'School desk',
    draw(g, o, W, H) {
      const c = o.c || '#c99a5e', st = '#6d7a8c', v = (o.v | 0) % 3;
      table(g, 1, 17, 14, 9, 9, c, st, 3);
      if (v === 0) { R(g, 4, 3, 6, 5, '#efe8d8'); VL(g, 7, 3, 5, '#b9b0a0'); HL(g, 11, 5, 3, '#f0b443'); } else if (v === 1) { R(g, 3, 2, 5, 6, '#3f74c9'); HL(g, 3, 2, 5, '#8fb8ff'); R(g, 10, 4, 3, 3, '#d1423f'); } 
      // chair behind (south)
      R(g, 4, H - 9, 8, 6, S(c, -0.62)); R(g, 5, H - 8, 6, 4, S(c, -0.05)); HL(g, 5, H - 8, 6, S(c, 0.3)); VL(g, 4, H - 3, 3, st); VL(g, 11, H - 3, 3, st);
    } });

  D('lectern', { w: 1, d: 1, rise: 14, label: 'Lectern',
    draw(g, o, W, H) {
      const c = o.c || '#6b4a34'; shadow(g, 2, H - 1, 12);
      box(g, 3, H - 1, 10, 3, 17, c); R(g, 5, H - 15, 6, 10, S(c, -0.25)); R(g, 6, H - 14, 4, 8, S(c, 0.06)); px.circle(g, 7.5, H - 10, 1.5, '#c9982e');
      R(g, 1, 4, 14, 9, S(c, -0.62)); R(g, 2, 5, 12, 6, S(c, 0.25)); HL(g, 2, 5, 12, S(c, 0.45)); R(g, 2, 11, 12, 1, c);
      R(g, 4, 6, 7, 4, '#efe8d8'); HL(g, 5, 7, 5, '#a9a4b8'); HL(g, 5, 9, 4, '#a9a4b8');
      px.line(g, 12, 6, 13, 2, '#2a2a34'); R(g, 12, 0, 3, 3, '#2a2a34'); PX(g, 13, 1, '#6a7084');
    } });

  const BBV = ['math', 'econ', 'notes', 'circuit', 'blank'];
  D('blackboard', { w: 3, d: 1, wall: true, rise: 20, label: 'Blackboard',
    draw(g, o, W, H) {
      const v = vi(o, BBV), c = o.c || '#2f5a48', ch = '#eef2e6', fr = '#8a5a36';
      R(g, 0, 0, W, H - 2, S(fr, -0.5)); R(g, 1, 1, W - 2, H - 4, fr); R(g, 2, 2, W - 4, H - 6, c); px.speckle(g, 2, 2, W - 4, H - 6, S(c, 0.2), 0.08, 3); px.dither(g, 20, 6, 14, 6, S(c, 0.12), 0.25);
      if (v === 0) { px.text(g, 'X', 5, 4, ch); PX(g, 9, 4, ch); px.text(g, '+3X=10', 12, 4, ch); px.text(g, 'X=2', 5, 10, '#f6d960'); HL(g, 4, 16, 14, '#f6d960'); px.text(g, 'A=', 30, 9, ch); px.circle(g, 41, 11, 3, ch); px.circle(g, 41, 11, 2, c); }
      else if (v === 1) { VL(g, 6, 3, 12, ch); HL(g, 6, 14, 18, ch); px.line(g, 8, 4, 21, 13, '#ff9ad0'); px.line(g, 8, 13, 21, 4, '#8fd0ff'); PX(g, 14, 8, '#f6d960'); PX(g, 15, 8, '#f6d960'); px.text(g, 'P', 3, 3, ch); px.text(g, 'Q', 25, 11, ch); px.text(g, 'S=D', 30, 4, '#f6d960'); HL(g, 30, 10, 12, ch); HL(g, 30, 12, 9, ch); }
      else if (v === 2) { px.text(g, 'TODAY:', 4, 3, '#f6d960'); for (let i = 0; i < 3; i++) { PX(g, 5, 10 + i * 2, ch); HL(g, 7, 10 + i * 2, 14 - i * 3, ch); } px.text(g, 'QUIZ', 28, 4, '#ff9ad0'); px.text(g, 'FRI', 30, 10, ch); }
      else if (v === 3) { R(g, 6, 5, 16, 9, ch); R(g, 7, 6, 14, 7, c); R(g, 12, 4, 4, 3, c); HL(g, 12, 4, 1, ch); VL(g, 12, 4, 3, ch); VL(g, 15, 3, 5, ch); px.circle(g, 22, 10, 2, '#f6d960'); px.text(g, 'V=IR', 28, 6, ch); }
      R(g, 2, H - 4, W - 4, 2, S(fr, 0.2)); HL(g, 2, H - 4, W - 4, S(fr, 0.45)); R(g, 8, H - 5, 3, 1, '#f4f2ee'); R(g, 14, H - 5, 2, 1, '#f6d960'); R(g, 36, H - 6, 6, 2, '#6b6570'); HL(g, 36, H - 6, 6, '#3a3d4a');
    } });

  D('library_shelf', { w: 2, d: 1, rise: 28, label: 'Library shelf',
    draw(g, o, W, H) {
      const c = o.c || '#6b4a34', sd = o.v | 0;
      box(g, 0, H, W, 7, 37, c, S(c, 0.2));
      const bc = ['#a2513d', '#3f74c9', '#4f9a52', '#e8b830', '#7a4fb8', '#d2b48a', '#2f9c95', '#8f2b3a', '#22305a', '#e2803a'];
      for (let r = 0; r < 5; r++) {
        const y = H - 36 + r * 7; R(g, 1, y, W - 2, 6, '#1e1410');
        let x = 2; while (x < W - 3) { const k = rnd(x, r, sd), bw = k < 0.2 ? 1 : 2, bh = 4 + (rnd(r, x, sd + 1) < 0.4 ? 1 : 0), col = bc[Math.floor(rnd(x, r * 7, sd + 2) * bc.length)]; if (k > 0.93) { x += 2; continue; } R(g, x, y + 6 - bh, bw, bh, col); PX(g, x, y + 6 - bh, S(col, 0.4)); if (bw === 2) PX(g, x + 1, y + 8 - bh, '#f3e3b3'); x += bw + (rnd(x, r, 5) < 0.12 ? 1 : 0); }
        HL(g, 1, y + 6, W - 2, S(c, 0.25));
      }
      // rolling ladder
      px.line(g, 24, H - 1, 27, 5, '#c99a5e'); px.line(g, 28, H - 1, 31, 5, '#a67444'); for (let i = 0; i < 6; i++) { const y = H - 5 - i * 6; HL(g, 24 + Math.round(i * 0.6), y, 5, '#c99a5e'); }
      PX(g, 24, H - 1, '#15161d'); PX(g, 28, H - 1, '#15161d');
    } });

  D('study_carrel', { w: 1, d: 1, rise: 14, label: 'Study carrel',
    draw(g, o, W, H) {
      const c = o.c || '#b08050';
      R(g, 0, 0, 16, 16, S(c, -0.62)); R(g, 1, 1, 14, 2, S(c, 0.3)); R(g, 1, 3, 14, 12, S(c, -0.12)); R(g, 0, 0, 2, 22, S(c, -0.62)); R(g, 14, 0, 2, 22, S(c, -0.62)); VL(g, 0, 1, 20, S(c, 0.2)); VL(g, 15, 1, 20, S(c, -0.2));
      box(g, 2, H - 2, 12, 9, 6, c, S(c, 0.25)); R(g, 3, H - 7, 10, 4, 'rgba(12,8,24,0.4)');
      R(g, 3, 3, 10, 2, '#fff0c0'); HL(g, 3, 5, 10, 'rgba(255,240,190,0.5)');
      R(g, 4, 16, 8, 5, '#efe8d8'); VL(g, 8, 16, 5, '#b9b0a0'); HL(g, 5, 18, 2, '#a9a4b8'); HL(g, 9, 18, 2, '#a9a4b8'); R(g, 11, 13, 2, 3, '#3f74c9'); R(g, 3, 13, 3, 2, '#d1423f');
    },
    glow(g) { R(g, 3, 3, 10, 2, '#fff6d8'); R(g, 3, 5, 10, 9, 'rgba(255,236,180,0.28)'); },
    light: { x: 8, y: 10, r: 14, c: '#ffe8b0' } });

  D('judge_bench', { w: 3, d: 1, rise: 20, label: "Judge's bench",
    draw(g, o, W, H) {
      const c = o.c || '#5a3524', gd = '#c9982e';
      box(g, 0, H, W, 10, 25, c, S(c, 0.16)); HL(g, 1, H - 25, W - 2, gd);
      for (const x of [2, 33]) { R(g, x, H - 22, 13, 18, S(c, -0.3)); R(g, x + 1, H - 21, 11, 16, S(c, 0.06)); HL(g, x + 1, H - 21, 11, S(c, 0.26)); R(g, x + 3, H - 18, 7, 10, S(c, -0.14)); }
      R(g, 16, H - 23, 16, 21, S(c, -0.3)); R(g, 17, H - 22, 14, 19, S(c, 0.1));
      px.circle(g, 24, H - 13, 6, S(gd, -0.4)); px.circle(g, 24, H - 13, 5, gd); px.circle(g, 24, H - 13, 3.5, S(gd, -0.25)); VL(g, 24, H - 16, 7, '#fff0a0'); HL(g, 21, H - 15, 7, '#fff0a0'); PX(g, 21, H - 14, '#fff0a0'); PX(g, 27, H - 14, '#fff0a0'); PX(g, 21, H - 13, '#fff0a0'); PX(g, 27, H - 13, '#fff0a0');
      R(g, 1, H - 3, W - 2, 2, S(c, -0.35));
      // gavel + block, nameplate, lamp, papers
      px.ellipse(g, 9, 7, 3, 1.6, '#3a2018'); R(g, 6, 4, 6, 2, '#8a5a36'); HL(g, 6, 4, 6, '#c99a5e'); px.line(g, 9, 5, 13, 2, '#c99a5e');
      R(g, 19, 6, 10, 3, gd); HL(g, 19, 6, 10, '#fff0a0'); HL(g, 21, 7, 6, '#3a2412');
      papers(g, 33, 4, 6, 5); VL(g, 43, 2, 6, gd); R(g, 40, 1, 6, 3, '#1f6b47'); HL(g, 41, 4, 4, '#ffe9a0');
    },
    glow(g) { HL(g, 41, 4, 4, '#ffe9a0'); R(g, 40, 5, 6, 3, 'rgba(255,220,130,0.3)'); },
    light: { x: 43, y: 5, r: 16, c: '#ffd890' } });

  D('police_desk', { w: 2, d: 1, rise: 12, label: 'Police desk',
    draw(g, o, W, H) {
      const c = o.c || '#5d6b84', v = (o.v | 0) % 3;
      box(g, 0, H, W, 14, 13, c, '#8d97aa'); R(g, 2, H - 11, 8, 9, S(c, -0.3)); for (let i = 0; i < 3; i++) { R(g, 3, H - 10 + i * 3, 6, 2, S(c, 0.1)); PX(g, 6, H - 9 + i * 3, '#c9d0d8'); } R(g, 12, H - 10, 18, 8, 'rgba(12,8,24,0.4)');
      // monitor turned side-on (officer sits north)
      R(g, 3, 1, 4, 9, '#15161d'); R(g, 4, 2, 2, 7, '#2b2e3a'); VL(g, 6, 2, 7, '#8fd0ff'); R(g, 4, 10, 2, 2, '#15161d'); R(g, 9, 8, 7, 3, '#22242e'); px.dither(g, 9, 9, 7, 2, '#8b93a3', 0.5);
      // paper stacks, phone, mug, donut box
      for (let i = 0; i < 3; i++) { R(g, 18, 6 - i, 6, 4, '#efe8d8'); HL(g, 18, 9 - i, 6, '#b9b0a0'); } R(g, 18, 3, 6, 1, '#d2b48a');
      if (v !== 1) { R(g, 25, 9, 6, 4, '#f0a0b4'); R(g, 26, 10, 2, 2, '#d2a05a'); PX(g, 29, 11, '#6b4a34'); HL(g, 25, 9, 6, '#f4efe6'); }
      if (v === 1) { R(g, 25, 8, 5, 5, '#d2b48a'); HL(g, 25, 8, 5, '#d1423f'); px.text(g, 'X', 26, 8, '#8f2b3a', { sp: 0 }); }
      mug(g, 26, 3, '#22305a'); R(g, 10, 3, 5, 3, '#15161d'); PX(g, 11, 4, '#ff5c5c'); HL(g, 10, 2, 5, '#2a2a34');
      px.circle(g, 21, H - 6, 2.5, '#c9982e'); PX(g, 21, H - 6, '#22305a');
    },
    glow(g) { VL(g, 6, 2, 7, '#bfe4ff'); R(g, 7, 3, 2, 6, 'rgba(160,210,255,0.3)'); PX(g, 11, 4, '#ff5c5c'); },
    light: { x: 7, y: 6, r: 12, c: '#a8d4ff' } });

  D('holding_cell', { w: 3, d: 1, wall: true, rise: 30, frames: 2, fps: 1, label: 'Holding cell',
    draw(g, o, W, H) {
      const st = '#8b93a3', open = (o.frame | 0) === 1;
      R(g, 0, 0, W, H, '#3a3d4a'); R(g, 1, 2, W - 2, H - 2, '#12111a'); px.dither(g, 1, H - 8, W - 2, 8, '#262432', 0.5);
      // bench + toilet silhouettes inside
      R(g, 3, 18, 18, 3, '#3a3d4a'); HL(g, 3, 18, 18, '#565b6e'); VL(g, 4, 21, 5, '#2a2a34'); VL(g, 19, 21, 5, '#2a2a34'); R(g, 38, 17, 5, 8, '#474b5c'); HL(g, 38, 17, 5, '#6d7a8c');
      R(g, 30, 4, 6, 4, '#1e2a3a'); VL(g, 32, 4, 4, '#3a3d4a'); VL(g, 34, 4, 4, '#3a3d4a');
      // bars
      for (let x = 2; x < W - 1; x += 3) { if (open && x > 17 && x < 31) continue; VL(g, x, 2, H - 2, st); if (x % 2) PX(g, x, 3, '#f4f6fa'); }
      HL(g, 1, 2, W - 2, st); HL(g, 1, 13, W - 2, st); HL(g, 1, H - 2, W - 2, st); HL(g, 1, 1, W - 2, '#c9d0d8');
      // door frame + lock plate
      R(g, 17, 2, 2, H - 2, '#565b6e'); R(g, 30, 2, 2, H - 2, '#565b6e');
      if (!open) { R(g, 28, 12, 4, 6, '#565b6e'); R(g, 29, 13, 2, 4, '#c9982e'); PX(g, 29, 15, '#15161d'); }
      else { R(g, 32, 2, 3, H - 2, '#565b6e'); VL(g, 33, 3, H - 4, st); }
    } });

  D('evidence_shelf', { w: 2, d: 1, rise: 24, label: 'Evidence shelf',
    draw(g, o, W, H) {
      const st = '#6d7a8c', sd = o.v | 0;
      R(g, 1, 1, W - 2, H - 2, 'rgba(12,8,24,0.5)');
      for (let l = 0; l < 3; l++) {
        const yb = H - 2 - l * 11; let x = 3;
        for (let k = 0; k < 4 && x < W - 8; k++) {
          const r = rnd(l, k, sd + 4);
          if (r < 0.55) { const bw = 7; carton(g, x, yb, bw, 2, 7, '#c9b48a'); R(g, x + 1, yb - 5, 5, 2, '#efe8d8'); HL(g, x + 2, yb - 4, 3, '#d1423f'); x += bw + 1; }
          else if (r < 0.85) { R(g, x, yb - 6, 5, 6, 'rgba(210,230,240,0.55)'); HL(g, x, yb - 6, 5, '#d1423f'); R(g, x + 1, yb - 3, 3, 2, ['#2a2a34', '#c9982e', '#3f74c9'][k % 3]); PX(g, x + 4, yb - 5, '#f6d960'); x += 6; }
          else { R(g, x, yb - 3, 8, 3, '#2a2a34'); HL(g, x, yb - 3, 8, '#565b6e'); PX(g, x + 6, yb - 4, '#f6d960'); x += 9; }
        }
        R(g, 1, yb, W - 2, 2, S(st, -0.5)); HL(g, 1, yb, W - 2, '#b8c4d0');
      }
      for (const x of [0, W - 2]) { R(g, x, 0, 2, H, S(st, -0.55)); VL(g, x, 0, H, st); }
      HL(g, 0, 0, W, '#b8c4d0'); px.line(g, 2, 2, W - 3, 2, st);
      R(g, 10, 1, 12, 5, '#f6d960'); px.text(g, 'EV', 12, 1, '#16121f', { sp: 1 });
    } });

  D('jail_bunk', { w: 1, d: 2, rise: 16, label: 'Bunk bed',
    draw(g, o, W, H) {
      const st = '#565b6e', m = o.c || '#8d97aa';
      shadow(g, 0, H - 1, 16);
      // lower bunk (only its south end shows under the upper)
      R(g, 1, 30, 14, 14, 'rgba(12,8,24,0.55)'); R(g, 1, H - 9, 14, 5, S(m, -0.5)); R(g, 2, H - 9, 12, 3, S(m, -0.05)); HL(g, 2, H - 9, 12, S(m, 0.3)); R(g, 1, H - 5, 14, 2, st);
      // upper bunk top surface
      R(g, 0, 0, 16, 32, S(st, -0.6)); R(g, 1, 1, 14, 28, m); HL(g, 1, 1, 14, S(m, 0.35)); for (let y = 8; y < 28; y += 6) HL(g, 2, y, 12, S(m, -0.18)); VL(g, 14, 2, 26, S(m, -0.2));
      px.rrect(g, 3, 2, 10, 5, '#d9d6cf', 1); px.rrect(g, 3, 2, 10, 4, '#f4f2ee', 1);
      R(g, 1, 16, 14, 13, o.c2 || '#5a6a4a'); HL(g, 1, 16, 14, S(o.c2 || '#5a6a4a', 0.35)); HL(g, 1, 20, 14, S(o.c2 || '#5a6a4a', -0.2));
      R(g, 1, 29, 14, 3, st); HL(g, 1, 29, 14, '#8b93a3');
      // posts + ladder
      R(g, 0, 28, 2, H - 28, S(st, -0.6)); VL(g, 0, 29, H - 30, st); R(g, 14, 28, 2, H - 28, S(st, -0.6)); VL(g, 14, 29, H - 30, st);
      VL(g, 9, 32, H - 33, '#8b93a3'); VL(g, 12, 32, H - 33, '#8b93a3'); for (let y = 34; y < H - 2; y += 4) HL(g, 9, y, 4, '#8b93a3');
    } });

  D('mugshot_wall', { w: 1, d: 1, wall: true, rise: 28, label: 'Height chart',
    draw(g, o, W, H) {
      R(g, 0, 0, 16, H, '#8b8794'); R(g, 1, 1, 14, H - 2, '#e9e6df');
      for (let i = 0; i < 6; i++) { const y = 3 + i * 4; HL(g, 1, y, 14, i % 2 ? '#8b8794' : '#2a2a34'); if (i % 2 === 0) px.text(g, String(6 - i / 2), 2, y + 1, '#2a2a34', { sp: 0 }); HL(g, 10, y + 2, 5, '#b9b4c4'); }
      R(g, 5, H - 5, 7, 4, '#2a2a34'); HL(g, 6, H - 4, 5, '#efe8d8'); HL(g, 6, H - 3, 3, '#efe8d8');
    } });

  D('flag', { w: 1, d: 1, rise: 26, frames: 2, fps: 2, label: 'Flag',
    draw(g, o, W, H) {
      const v = vi(o, ['city', 'state', 'police']), f = o.frame | 0, gd = '#c9982e';
      const a = o.c || ['#22305a', '#8f2b3a', '#1c1c24'][v], b = o.c2 || ['#ffb52e', '#f4efe6', '#3f74c9'][v];
      shadow(g, 4, H - 1, 8); px.ellipse(g, 7.5, H - 2.5, 4, 2, S(gd, -0.5)); px.ellipse(g, 7.5, H - 3, 3, 1.3, gd);
      R(g, 7, 3, 2, H - 6, S(gd, -0.4)); VL(g, 7, 3, H - 6, '#f4d47a'); px.circle(g, 7.5, 1.5, 1.5, gd); PX(g, 7, 1, '#fff0a0');
      // drape
      for (let y = 0; y < 19; y++) {
        const w = 7 - Math.floor(y / 5) + ((y + f) % 4 === 0 ? 1 : 0), x0 = 9;
        for (let x = 0; x < w; x++) { const fold = ((x + f) % 3 === 2); let col = v === 0 ? (y < 9 ? a : b) : v === 1 ? ((x + (y >> 1)) % 4 < 2 ? a : b) : (y > 7 && y < 10 ? b : a); if (fold) col = S(col, -0.25); PX(g, x0 + x, 4 + y, col); }
      }
      if (v === 0) { PX(g, 11, 8, '#f4efe6'); PX(g, 12, 7, '#f4efe6'); PX(g, 12, 9, '#f4efe6'); PX(g, 13, 8, '#f4efe6'); PX(g, 12, 8, '#f4efe6'); }
      VL(g, 9, 4, 19, S(a, -0.4));
    } });
})();
