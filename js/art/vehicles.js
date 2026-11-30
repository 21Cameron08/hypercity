/* HYPERCITY — procedural vehicle sprites.
   HC.art.vehicle(modelId, colour, dir, o) -> { img, glow, fw, fh, lights:{head:[[x,y]], tail:[[x,y]]}, seat:{x,y}, w, h }
     dir 0 south (front faces camera) · 1 west · 2 east · 3 north (rear faces camera)
     o = { cond 0..100, mods:{tint, spoiler, rims:'#hex', stripe:'#hex', underglow:'#hex'}, frame 0|1 (siren flash / pedal),
           livery: index into body.livery (service vehicles), open }
     fw x fh is the ground footprint (collision box). Draw the image with its bottom edge on the footprint's bottom edge,
     horizontally centred:  drawImage(img, x - img.width/2, y + fh/2 - img.height)  for a vehicle centred at (x, y).
     lights / seat are in image pixels. seat = where a rider sprite's feet-centre goes (two-wheelers).
   Cars are built from one height profile per model (nose -> tail) extruded in oblique projection, so the side-on and
   end-on sprites always agree with each other. */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, PAL = px.PAL, art = HC.art;
  const cache = new Map();
  const TYRE = '#1a1822', TYRE_L = '#3a3746', LAMP = '#fff3c4', TAIL = '#d1423f', DARK = '#1c1a24', UNDER = '#14111b';
  const INTERP = { g: 1, w: 1, n: 1, e: 1 };
  const clamp = HC.clamp;

  /* ------------------------------------------------------------------ profile */
  function profile(b) {
    if (b._p) return b._p;
    const L = b.L, N = [], hood = b.hood, roof = b.roof, belt = b.belt != null ? b.belt : hood, t = b.t;
    const bm = b.chrome ? 'c' : 'k';
    const A = (s, z, m) => N.push({ s, z, m });
    let rs = 0, re = L, cabEnd = L;
    const hl = b.hl, ws = b.boxy ? Math.min(b.ws, 2) : b.ws, rl = b.rl;
    if (t === 'bus') { A(0, roof, 'r'); rs = 0; re = L; }
    else if (t === 'truck') {
      A(0, hood - 1, bm); A(1, hood, 'p'); A(hl, hood, 'g'); A(hl + ws, roof, 'r'); rs = hl + ws; re = rs + rl; cabEnd = re;
      A(re, belt - 3, 'k'); A(re + 1, b.box, 'x');
      if (b.hopper) { A(L - 7, b.box - 2, 'x'); A(L - 3, b.box - 6, 'x'); }
    } else if (t === 'van') {
      A(0, hood - 1, bm); A(1, hood, 'p'); A(hl, hood, 'g'); rs = hl + ws;
      if (b.boxed) { A(rs, roof - 1, 'r'); cabEnd = rs + 6; A(cabEnd, roof + 1, 'x'); re = cabEnd; }
      else { A(rs, roof, 'r'); re = L; cabEnd = rs + 6; }
    } else if (t === 'pickup') {
      A(0, hood - 1, bm); A(1, hood, 'p'); A(hl, hood, 'g'); A(hl + ws, roof, 'r'); rs = hl + ws; re = rs + rl; cabEnd = re + 1;
      A(re, roof, 'w'); A(re + 1, belt, 'b'); A(L - 1, belt, 'p');
    } else if (t === 'wedge') {
      A(0, 2, b.chrome ? 'c' : 'k'); A(1, 2, 'n'); A(hl, hood, 'g'); rs = hl + ws; re = rs + rl; cabEnd = re;
      if (b.open) { A(rs, belt, 'o'); A(re, belt + 1, 'e'); }
      else { A(rs, roof, 'r'); A(re, roof - 1, 'e'); }
      A(L - 3, belt, 'p'); A(L - 1, belt - 1, b.chrome ? 'c' : 'k');
    } else {
      const rw = b.boxy ? 1 : b.rw, trunk = b.trunk != null ? b.trunk : hood;
      A(0, hood - 1, bm); A(1, hood, 'p'); A(hl, hood, 'g'); rs = hl + ws; re = rs + rl; cabEnd = re + rw;
      if (b.open) {
        A(rs, hood + 3, 'g2'); A(rs + 1, belt, 'o'); A(re, trunk, 'p'); cabEnd = re;
        if (b.fins) A(L - 5, trunk + b.fins, 'p');
        A(L - 1, trunk - 1, bm);
      } else {
        A(rs, roof, b.soft ? 's' : 'r'); A(re, roof, 'w');
        if (cabEnd <= L - 3) {
          A(cabEnd, trunk, 'p');
          if (b.fins) A(L - 5, trunk + b.fins, 'p');
          A(L - 1, trunk - 1, bm);
        } else { cabEnd = L - 1; A(L - 1, belt - 1, bm); }
      }
    }
    let zmax = 0; for (const n of N) zmax = Math.max(zmax, n.z);
    const ext = (b.bar || b.sign || b.rack || b.scoop === 2 ? 2 : 0) + (b.spoiler === 2 ? 1 : 0);
    const big = !!b.big;
    const wf = b.wf != null ? b.wf : Math.round(L * 0.19) + (t === 'classic' ? 1 : 0), wr = b.wr != null ? b.wr : L - Math.round(L * 0.2) - (t === 'bus' ? 3 : 0);
    const lenN = Math.max(t === 'bus' || t === 'truck' ? 30 : 22, Math.round(L * 0.82));
    return (b._p = { N, zmax, ext, belt, rs, re, cabEnd, wf, wr, lenN, tum: b.tum == null ? 1 : b.tum, big });
  }
  function sample(P, s) {
    const N = P.N; let j = 0; while (j < N.length - 1 && N[j + 1].s <= s) j++;
    const a = N[j], c = N[j + 1];
    if (c && INTERP[a.m]) { const t = clamp((s - a.s) / (c.s - a.s), 0, 1); return { z: a.z + (c.z - a.z) * t, m: a.m }; }
    return { z: a.z, m: a.m };
  }

  /* ------------------------------------------------------------------ materials */
  function mats(colour, b, o) {
    const gloss = b.gloss == null ? 1 : b.gloss, R = px.ramp(colour), mods = o.mods || {};
    const C = {
      out: px.mix(px.shade(colour, -0.78), '#0c0a14', 0.35), d2: R[0], d: R[1], m: R[2],
      l: gloss ? R[3] : px.shade(colour, 0.1), h: gloss >= 2 ? R[4] : gloss ? px.shade(colour, 0.34) : px.shade(colour, 0.16), gloss
    };
    const tint = mods.tint || b.tint;
    C.g = tint ? '#232a3c' : PAL.glass; C.gd = tint ? '#151a28' : PAL.glassD; C.gl = tint ? '#42506c' : PAL.glassL;
    C.rim = mods.rims || b.rim || (gloss >= 2 ? '#dfe5ec' : gloss ? '#aab2be' : '#8d939e'); C.rimD = px.shade(C.rim, -0.4);
    C.bump = b.bodyBump ? R[1] : '#2c2a35'; C.bumpL = b.bodyBump ? R[2] : '#454352';
    C.chrome = '#d3dbe4'; C.chromeD = '#8b95a3'; C.chromeH = '#f6f9fc';
    C.roof = b.roofC ? px.ramp(b.roofC) : R; C.roofL = b.roofC ? C.roof[3] : C.l; C.roofH = b.roofC ? C.roof[4] : C.h;
    C.box = px.ramp(b.boxC || '#e6e2d6');
    C.two = b.twoTone ? px.ramp(b.twoTone) : null;
    C.stripe = mods.stripe || b.stripe || null;
    C.soft = ['#201d28', '#2e2a38', '#3d3849'];
    C.seat = b.t === 'classic' ? '#b2352f' : '#c9a36a';
    return C;
  }

  function wheel(g, cx, yb, big, C, white, dead) {
    const rim = dead ? '#4a4651' : C.rim, rimD = dead ? '#2d2a35' : C.rimD;
    if (big) {
      px.rect(g, cx - 1, yb - 3, 4, 5, TYRE); px.rect(g, cx - 2, yb - 2, 6, 3, TYRE);
      px.rect(g, cx, yb - 2, 2, 3, rim); px.rect(g, cx - 1, yb - 1, 4, 1, rim); px.rect(g, cx, yb - 1, 2, 1, rimD);
      px.pix(g, cx - 2, yb - 2, TYRE_L);
    } else {
      px.rect(g, cx - 1, yb - 2, 3, 4, TYRE); px.rect(g, cx - 2, yb - 1, 5, 2, TYRE);
      px.rect(g, cx - 1, yb - 1, 3, 2, white ? '#f2efe9' : rim); px.pix(g, cx, yb - 1, white ? C.chrome : rimD); px.pix(g, cx, yb, white ? C.chromeD : rim);
      px.pix(g, cx - 2, yb - 1, TYRE_L);
    }
  }

  /* seeded damage overlay drawn only on opaque pixels */
  function damage(cv, id, dl, y0, panel) {
    if (dl <= 0) return;
    const g = cv.g, R = HC.RNG(HC.strHash(id) + cv.width * 7 + cv.height), W = cv.width, H = cv.height;
    g.save(); g.globalCompositeOperation = 'source-atop';
    if (dl >= 2 && panel) { g.globalAlpha = 0.9; px.rect(g, panel[0], panel[1], panel[2], panel[3], dl >= 3 ? '#7f7a74' : '#96938c'); g.globalAlpha = 1; }
    const n = dl === 1 ? 5 : dl === 2 ? 18 : 40, cols = ['#7a4a2a', '#5e3a22', '#93603a', '#4a2f20'];
    for (let i = 0; i < n; i++) {
      const x = R.i(W), y = y0 + R.i(Math.max(1, H - y0 - 1));
      px.pix(g, x, y, R.pick(cols)); if (dl >= 2 && R.chance(0.5)) px.pix(g, x + 1, y, R.pick(cols)); if (dl >= 3 && R.chance(0.4)) px.pix(g, x, y - 1, R.pick(cols));
    }
    if (dl >= 2) { const dx = 3 + R.i(W - 8), dy = y0 + R.i(Math.max(1, H - y0 - 4)); g.globalAlpha = 0.45; px.rect(g, dx, dy, 3, 2, '#0c0a14'); g.globalAlpha = 1; }
    g.restore();
  }

  /* ------------------------------------------------------------------ side-on (drawn facing WEST: nose at x=0) */
  function drawSide(model, colour, o, dl, east) {
    const b = model.body, P = profile(b), C = mats(colour, b, o), mods = o.mods || {};
    const L = b.L, T = b.T || Math.max(5, b.W - 8), ext = P.ext, belt = P.belt, tum = P.tum;
    const Wd = L + 2, H = P.zmax + T + 3 + ext, yb = H - 3;
    const row = (z) => yb - z;
    const img = px.mk(Wd, H), g = img.g, glow = px.mk(Wd, H), gg = glow.g;
    const R = HC.RNG(HC.strHash(model.id) + 11);
    const roofLen = Math.min(P.re, L) - P.rs, noB = b.t === 'coupe' || b.t === 'wedge' || roofLen < 8;
    const bp = Math.round(P.rs + roofLen * (noB ? 0.99 : 0.48));   // B-pillar column
    const pillars = new Set(noB ? [] : [bp]);
    const texts = [];
    let paneX = 0;
    if (b.t === 'wagon' || b.t === 'suv') pillars.add(Math.round(P.rs + (P.re - P.rs) * 0.8));
    if (b.limo) { pillars.add(Math.round(P.rs + (P.re - P.rs) * 0.3)); pillars.add(Math.round(P.rs + (P.re - P.rs) * 0.66)); }
    if (b.t === 'bus') { pillars.clear(); for (let x = 7; x < L - 2; x += 5) pillars.add(x); }
    const liv = b.livery ? b.livery[(o.livery | 0) % b.livery.length] : null;
    const sideCol = (x, i, z) => {      // i = row index from the top of the side face, z = face height
      const two = C.two && (x < P.rs - 1 || x > P.cabEnd) ? C.two : null;
      const m = two ? two[2] : C.m, d = two ? two[1] : C.d, d2 = two ? two[0] : C.d2;
      if (i >= z - 1) return d2; if (i >= z - 2 && z > 3) return d;
      if (i === 0) return b.chromeBelt ? C.chrome : (C.gloss >= 2 ? (two ? two[3] : C.l) : m);
      return m;
    };
    for (let x = 0; x < L; x++) {
      const sm = sample(P, x + 0.5), m = sm.m, X = x + 1; let z = Math.round(sm.z);
      const ci = x === 0 || x === L - 1 ? 1 : 0;
      const two = C.two && (x < P.rs - 1 || x > P.cabEnd) ? C.two : null;
      if (m === 'p' || m === 'n' || m === 'k' || m === 'c' || m === 'b' || m === 'e' || m === 'o') {
        const y0 = row(z) - T + 1 + ci, y1 = row(z) - ci, mid = (y0 + y1) >> 1;
        for (let y = y0; y <= y1; y++) {
          let c;
          if (m === 'k') c = y === y0 ? C.bump : C.bumpL;
          else if (m === 'c') c = y === y1 ? C.chromeH : y === y0 ? C.chromeD : C.chrome;
          else if (m === 'b') c = y === y0 ? C.m : y === y1 ? C.l : y === y0 + 1 ? '#17151e' : (x + y) % 3 === 0 ? '#34313d' : '#292631';
          else if (m === 'o') c = y === y0 ? C.m : y === y1 ? C.l : y === y0 + 1 ? '#17151e' : '#2a2230';
          else if (m === 'e') { const k = x - P.re; c = y === y0 ? C.m : C.l; if (y > y0 && y < y1) { if (b.louvres ? k % 2 === 0 : k < 4 && !b.open) c = b.louvres ? C.d2 : (k === 1 && y === y0 + 1 ? C.gl : C.gd); else if (!b.louvres && (k === 5 || k === 7)) c = C.d2; } if (C.stripe && (y === mid - 1 || y === mid + 1) && c !== C.gd && c !== C.gl) c = C.stripe; }
          else {
            c = y === y0 ? (two ? two[2] : C.m) : (two ? two[3] : C.l);
            if (C.gloss >= 2 && y === y0 + 2 && !two) c = C.h;
            if (C.stripe && (y === mid - 1 || y === mid + 1)) c = C.stripe;
          }
          px.pix(g, X, y, c);
        }
        for (let i = 0; i < z; i++) {
          let c = sideCol(x, i, z);
          if (m === 'k') c = i >= z - 1 ? UNDER : i === 0 ? C.bumpL : C.bump;
          if (m === 'c') c = i >= z - 1 ? UNDER : i === 0 ? C.chromeH : i === z - 2 ? C.chromeD : C.chrome;
          px.pix(g, X, row(z) + 1 + i, c);
        }
      } else {
        const frac = clamp((sm.z - belt) / Math.max(1, b.roof - belt), 0, 1);
        const slant = m === 'g' || m === 'w' || m === 'g2';
        const tm = m === 'x' ? 0 : slant ? Math.round(tum * frac) : tum;
        const y0 = row(z) - T + 1 + tm + ci, y1 = row(z) - tm - ci, mid = (y0 + y1) >> 1;
        for (let y = y0; y <= y1; y++) {
          let c;
          if (m === 'x') c = y === y0 ? C.box[2] : (b.hopper && x % 4 === 0 ? C.box[2] : C.box[3]);
          else if (slant) c = y === y0 ? C.gd : (x + y) % 4 === 0 ? C.gl : C.g;
          else if (m === 's') c = y === y0 ? C.soft[0] : (y - y0) % 3 === 1 ? C.soft[2] : C.soft[1];
          else {
            c = y === y0 ? C.roof[2] : C.roofL;
            if (C.gloss >= 2 && y === y0 + 1) c = C.roofH;
            if (b.glassRoof && y > y0 + 1 && y < y1 - 1 && x > P.rs && x < P.re - 1) c = (x + y) % 6 === 0 ? C.gl : C.gd;
            if (C.stripe && !b.glassRoof && (y === mid - 1 || y === mid + 1)) c = C.stripe;
            if (b.t === 'bus' && ((x > 8 && x < 15) || (x > 26 && x < 34)) && y > y0 + 2 && y < y1 - 2) c = y === y0 + 3 ? C.roof[1] : C.roof[2];
          }
          px.pix(g, X, y, c);
        }
        /* greenhouse near side: glass above the beltline */
        const bz = Math.min(z, belt);
        for (let y = y1 + 1; y <= row(bz); y++) {
          let c;
          if (m === 'x') c = y === row(bz) ? C.box[1] : (b.hopper && x % 4 === 0 ? C.box[1] : C.box[2]);
          else if (slant) c = y === y1 + 1 ? C.d : C.gd;
          else {
            const panel = (b.t === 'van' && x >= P.cabEnd) || (b.t === 'van' && b.boxed);
            if (y === y1 + 1) c = m === 's' ? C.soft[0] : (b.roofC ? C.roof[1] : C.d);
            else if (panel && !(b.win && x < P.cabEnd + 1 + b.win * 6 && (x - P.cabEnd) % 6 !== 0)) c = (y === y1 + 2 && C.gloss) ? C.l : C.m;
            else if (pillars.has(x) || (x >= P.re - 1 && b.t !== 'bus')) c = m === 's' ? C.soft[1] : (b.roofC ? C.roof[2] : C.m);
            else if (m === 's') c = (y > row(bz) - 2) ? C.gd : C.soft[1];
            else { const gy = y - (y1 + 2); c = paneX + gy === 1 ? C.gl : gy === 0 ? C.g : C.gd; }
          }
          px.pix(g, X, y, c);
        }
        if (m === 'r' || m === 's') paneX = pillars.has(x) ? 0 : paneX + 1;
        for (let i = 0; i < bz; i++) px.pix(g, X, row(bz) + 1 + i, m === 'x' && b.t === 'truck' ? (i >= bz - 3 ? DARK : C.box[1]) : sideCol(x, i, bz));
      }
    }
    /* --- details --- */
    const zf = Math.round(sample(P, 0.5).z), zr = Math.round(sample(P, L - 0.5).z);
    const deadLamp = dl >= 2 && R.chance(0.6);
    // door seams + handles
    if (b.t !== 'bus' && b.t !== 'wedge') {
      const s1 = P.rs + 1, s2 = bp;
      for (let y = row(belt) + 2; y <= yb - 2; y++) { px.pix(g, s1 + 1, y, C.d); if (b.t !== 'coupe' && s2 < P.cabEnd) px.pix(g, s2 + 1, y, C.d); }
      px.pix(g, s1 + 3, row(belt) + 2, C.gloss >= 2 || b.chrome ? C.chrome : C.d2);
      if (b.t !== 'coupe' && b.t !== 'pickup' && s2 + 3 < P.cabEnd) px.pix(g, s2 + 3, row(belt) + 2, C.gloss >= 2 || b.chrome ? C.chrome : C.d2);
    } else if (b.t === 'wedge') {
      for (let y = row(belt) + 2; y <= yb - 2; y++) px.pix(g, P.rs + 3, y, C.d);
      if (b.vents) { px.rect(g, P.wr - 5, row(belt) + 2, 2, 2, C.d2); px.pix(g, P.wr - 6, row(belt) + 3, C.d2); }
    }
    if (b.t === 'bus') {   // doors + band + route board
      for (const dx of [4, 22]) { px.rect(g, dx, row(b.roof) + 3, 4, b.roof - 4, C.gd); px.vline(g, dx + 2, row(b.roof) + 3, b.roof - 4, C.d); px.frame(g, dx - 1, row(b.roof) + 2, 6, b.roof - 2, C.d); }
      px.rect(g, 1, row(belt) + 1, L, 1, b.band || C.l); px.rect(g, 2, row(belt) + 2, L - 2, 1, b.band || C.l);
      px.rect(g, 10, row(b.roof) + 2, 9, 1, DARK); px.rect(g, 11, row(b.roof) + 2, 7, 1, '#ffb52e'); px.rect(gg, 11, row(b.roof) + 2, 7, 1, '#ffb52e');
      px.rect(g, 12, row(belt) + 4, 12, 1, C.l);
    }
    // livery on panels / doors
    if (liv) {
      const tw = px.textW(liv.t);
      if (b.t === 'truck') {
        const x0 = P.cabEnd + 2, wB = L - x0 - (b.hopper ? 6 : 0), ty = row(b.box) + 4;
        if (liv.bg) px.rect(g, x0 + 1, ty - 1, wB - 1, 7, liv.bg);
        texts.push([liv.t, x0 + 1 + Math.max(0, ((wB - tw) >> 1)), ty, liv.c]);
      } else if (b.t === 'van') {
        const x0 = P.cabEnd + 2, wB = L - x0, ty = row(b.roof) + 3;
        if (liv.bg) px.rect(g, x0, ty - 1, wB, 7, liv.bg);
        texts.push([liv.t, x0 + Math.max(0, (wB - tw) >> 1), ty, liv.c]);
      } else {
        const x0 = P.wf + 4, wB = P.wr - 3 - x0;
        texts.push([liv.t, x0 + Math.max(0, (wB - tw) >> 1) + 1, yb - 5, C.two ? C.two[2] : liv.c]);
      }
    }
    if (b.checker) for (let x = 2; x < L; x++) px.pix(g, x, row(belt) + 3, x % 2 ? '#24232d' : '#f2efe9');
    if (b.band && b.t === 'van') { px.rect(g, 1, row(belt) + 1, L, 2, b.band); px.rect(g, 1, row(belt) + 1, L, 1, px.shade(b.band, 0.25)); }
    if (b.cross) { const cx = P.cabEnd + ((L - P.cabEnd) >> 1), cy = row(b.roof + 1) + 2; px.rect(g, cx, cy, 2, 6, '#d1423f'); px.rect(g, cx - 2, cy + 2, 6, 2, '#d1423f'); }
    // mirror
    if (b.t !== 'bus') px.pix(g, P.rs - (b.t === 'wedge' ? 2 : 1), row(belt), C.d2);
    // hood furniture
    if (b.scoop) { const hy = row(b.hood) - (T >> 1); px.rect(g, b.hl - 5, hy - 1, 3, 2, C.d2); px.pix(g, b.hl - 5, hy - 1, DARK); }
    if (b.hoodOrn) { px.pix(g, 2, row(b.hood) - (T >> 1), C.chromeH); px.pix(g, 2, row(b.hood) - (T >> 1) - 1, C.chrome); }
    if (b.pontoon) { for (const wx of [P.wf, P.wr]) { px.rect(g, wx - 2, yb - 4, 7, 1, C.l); px.pix(g, wx - 3, yb - 3, C.l); px.pix(g, wx + 5, yb - 3, C.l); } px.rect(g, P.wf + 5, yb - 1, P.wr - P.wf - 7, 1, C.chromeD); }
    // open cockpit: seat backs stand proud of the door tops
    if (b.open) {
      const sy = row(belt) - T + 1, last = Math.min(P.re, L) - 2;
      for (let sx = P.rs + 1; sx <= last; sx += 5) { px.rect(g, sx + 1, sy, 2, T - 2, C.seat); px.rect(g, sx + 1, sy, 2, 1, px.shade(C.seat, 0.3)); px.rect(g, sx + 3, sy + 1, 1, T - 3, px.shade(C.seat, -0.35)); px.rect(g, sx + 1, sy + ((T - 2) >> 1), 2, 1, px.shade(C.seat, -0.3)); }
      px.pix(g, P.rs + 2, sy + 2, '#16121f'); px.pix(g, P.rs + 2, sy + 3, '#55525f');
    }
    if (b.prewar) {
      for (let x = 5; x < b.hl - 2; x += 2) px.rect(g, x + 1, row(b.hood) + 2, 1, 3, C.d);
      px.rect(g, 1, row(b.hood) + 1, 2, b.hood - 2, C.chrome); px.rect(g, 1, row(b.hood) + 1, 1, b.hood - 2, C.chromeH); px.rect(g, 3, row(b.hood) - 1, 2, 2, C.chromeH); px.pix(g, 3, row(b.hood) - 1, LAMP);
    }
    // roof furniture
    const roofY = row(b.roof) - T + 1 + tum, rmid = (P.rs + Math.min(P.re, L)) >> 1;
    if (b.rack && b.t !== 'pickup') { for (const rx of [P.rs + 2, Math.min(P.re, L - 2) - 2]) px.rect(g, rx + 1, roofY - 1, 1, T - tum * 2 + 1, '#2a2832'); px.rect(g, P.rs + 2, roofY - 1, Math.min(P.re, L - 2) - P.rs - 3, 1, '#454352'); if (b.t === 'van') px.rect(g, P.rs + 4, roofY - 2, L - P.rs - 9, 1, '#b08a4a'); }
    if (b.sign === 'taxi') { px.rect(g, rmid, roofY + 1, 3, T - tum * 2 - 3, '#f6d960'); px.rect(g, rmid, roofY + T - tum * 2 - 2, 3, 1, '#a8781e'); px.rect(gg, rmid, roofY + 1, 3, T - tum * 2 - 3, '#ffd24a'); }
    if (b.bar) {
      const by0 = roofY, bh = T - tum * 2, hf = bh >> 1, f = (o.frame | 0) & 1, bx = b.boxed ? P.rs + 1 : rmid;
      const A = b.bar === 'police' ? '#ff3b3b' : '#ff3b3b', Bc = b.bar === 'police' ? '#3b7bff' : '#f4f4ff';
      px.rect(g, bx, by0 - 1, 2, bh, '#22202a'); px.rect(g, bx, by0 - 1, 2, hf, f ? A : Bc); px.rect(g, bx, by0 - 1 + hf, 2, bh - hf, f ? Bc : A);
      px.rect(gg, bx, by0 - 1, 2, hf, f ? A : Bc); px.rect(gg, bx, by0 - 1 + hf, 2, bh - hf, f ? '#182040' : A);
    }
    if (b.spare) { px.rect(g, L - 1, row(belt) - 1, 2, 5, TYRE); px.pix(g, L, row(belt) + 1, C.rim); }
    // spoiler
    const sp = mods.spoiler ? Math.max(1, b.spoiler || 0) : b.spoiler;
    if (sp) {
      const zt = Math.round(sample(P, L - 2.5).z) + (sp >= 2 ? 3 : 2), wy0 = row(zt) - T + 2, wc = sp >= 2 || b.t === 'wedge' ? '#24222c' : C.d;
      px.rect(g, L - 3, wy0, 2, T - 2, wc); px.rect(g, L - 3, wy0, 2, 1, '#3a3746'); px.pix(g, L - 3, wy0 + T - 2, wc); px.pix(g, L - 3, wy0 + T - 1, DARK); px.pix(g, L - 2, wy0 + T - 2, DARK);
    }
    // wheels
    const white = b.white;
    for (const wx of [P.wf, P.wr].concat(b.dually ? [P.wr - 5] : [], b.t === 'truck' ? [P.wr - 6] : [])) {
      const cx = wx + 1; g.fillStyle = C.d2;
      if (P.big) { px.rect(g, cx - 2, yb - 4, 6, 1, C.d2); px.rect(g, cx - 3, yb - 3, 1, 3, C.d2); px.rect(g, cx + 4, yb - 3, 1, 3, C.d2); }
      else { px.rect(g, cx - 2, yb - 3, 5, 1, C.d2); px.rect(g, cx - 3, yb - 2, 1, 2, C.d2); px.rect(g, cx + 3, yb - 2, 1, 2, C.d2); }
      wheel(g, cx, yb, P.big, C, white, dl >= 2 && wx === P.wr && R.chance(0.5));
    }
    // ground shadow between the wheels
    g.fillStyle = 'rgba(10,8,16,0.55)'; g.fillRect(P.wf + 4 + (P.big ? 1 : 0), yb + 1, P.wr - P.wf - 6 - (P.big ? 1 : 0), 1);
    // lamps
    const hy = row(Math.min(zf, belt)) + 1 + (zf > belt + 3 ? 0 : 0), ty = row(Math.min(zr, belt)) + 1;
    const hY = b.t === 'bus' ? yb - 3 : b.t === 'wedge' ? row(3) : hy;
    const tY = b.t === 'bus' || (b.t === 'van') || (b.t === 'truck') ? yb - 3 : ty;
    const hx = b.t === 'wedge' ? 2 : 1;
    if (!deadLamp) { px.rect(g, hx, hY, 2, b.ev || b.t === 'wedge' || zf < 4 ? 1 : 2, LAMP); px.rect(gg, hx, hY, 2, 1, '#fff6d0'); if (b.ev) { px.rect(g, hx, hY, 3, 1, '#dff6ff'); px.rect(gg, hx, hY, 3, 1, '#dff6ff'); } }
    else px.rect(g, 1, hY, 2, 1, '#3a3640');
    px.rect(g, L - (b.fins ? 0 : 0), tY, 1, 2, TAIL); px.pix(g, L - 1, tY, b.t === 'wedge' || b.ev ? TAIL : px.shade(TAIL, -0.2));
    px.rect(gg, L, tY, 1, 2, '#ff3b30'); if (b.t === 'wedge' || b.ev) { px.rect(g, L - 2, tY, 2, 1, TAIL); px.rect(gg, L - 2, tY, 3, 1, '#ff3b30'); }
    if (b.fins) { const fz = Math.round(sample(P, L - 1.5).z); px.pix(g, L, row(fz) + 1, TAIL); px.pix(gg, L, row(fz) + 1, '#ff3b30'); px.rect(g, L - 4, row(fz) - T + 1, 4, 1, C.h); }
    if (b.push) { px.rect(g, 0, yb - 4, 1, 4, '#22202a'); }
    if (!b.ev && b.t !== 'bus' && model.cls !== 'bicycle') px.pix(g, L - 1, yb, b.chrome || C.gloss >= 2 ? C.chrome : '#55525f');
    // underglow
    if (mods.underglow) { px.rect(g, P.wf + 4, yb + 1, P.wr - P.wf - 6, 1, mods.underglow); px.rect(gg, P.wf + 3, yb + 1, P.wr - P.wf - 4, 1, mods.underglow); px.rect(gg, 2, yb + 2, L - 2, 1, px.rgba(mods.underglow, 0.6)); }
    damage(img, model.id + 's', dl, row(belt) - 2, dl >= 2 ? [P.rs + 3, row(belt) + 1, Math.min(6, Math.max(3, bp - P.rs - 2)), Math.max(1, belt - 2)] : null);
    if (dl >= 3) { px.line(g, b.hl + 1, row(belt) - 2, b.hl + 3, row(b.roof) - T + 3, '#e8f0f8'); px.line(g, b.hl + 2, row(belt) - 3, b.hl + 4, row(belt) - 5, '#e8f0f8'); }
    /* text is drawn after the optional mirror so liveries always read left-to-right */
    let fin = img, fglow = glow;
    if (east) { fin = px.flipX(img); fglow = px.flipX(glow); fin.g.setTransform(1, 0, 0, 1, 0, 0); }
    for (const t of texts) px.text(fin.g, t[0], east ? Wd - t[1] - px.textW(t[0]) : t[1], t[2], t[3]);
    const out = px.outline(fin, C.out, false);
    const mx = (x) => (east ? Wd - 1 - x : x);
    return { img: out, glow: fglow, fw: L, fh: b.W, lights: { head: [[mx(hx), hY]], tail: [[mx(L), tY]] }, seat: { x: (Wd >> 1), y: H - 3 } };
  }

  /* ------------------------------------------------------------------ end-on (dir 0 front / dir 3 rear toward camera) */
  function drawEnd(model, colour, o, dir, dl) {
    const b = model.body, P = profile(b), C = mats(colour, b, o), mods = o.mods || {};
    const BW = b.W, LN = P.lenN, k = LN / b.L, ext = P.ext, belt = P.belt, tum = P.tum + (b.t === 'wedge' ? 1 : 0);
    const Wd = BW + 2, H = LN + P.zmax + 2 + ext, oy = 1 + ext + P.zmax;
    const Y = (i, z) => oy + i - z;
    const img = px.mk(Wd, H), g = img.g, glow = px.mk(Wd, H), gg = glow.g;
    const R = HC.RNG(HC.strHash(model.id) + 29 + dir);
    const cx = 1 + (BW >> 1), front = dir === 0;
    const sOf = (i) => (front ? (LN - 1 - i + 0.5) / k : (i + 0.5) / k);
    const iOf = (s) => clamp(Math.round(front ? LN - 1 - s * k : s * k), 0, LN - 1);
    const span = (y, x0, x1, c) => { if (x1 >= x0) px.rect(g, x0, y, x1 - x0 + 1, 1, c); };
    const paintRow = (y, x0, x1, ramp, hi) => { span(y, x0, x1, ramp[3]); px.pix(g, x0, y, ramp[2]); px.pix(g, x1, y, ramp[1]); if (hi) px.pix(g, x0 + 2, y, ramp[4]); };
    const bodyR = [C.d2, C.d, C.m, C.l, C.h];
    const waist = b.t === 'wedge' || b.t === 'coupe' ? 1 : 0;
    const iwf = iOf(P.wf), iwr = iOf(P.wr);
    let prevY = null, prevM = null, prevZ = 0, prevIns = 0;
    for (let i = 0; i < LN; i++) {
      const s = sOf(i), sm = sample(P, s), m = sm.m, z = Math.round(sm.z);
      const ci = i === 0 || i === LN - 1 ? 1 : 0, y = Y(i, z);
      const nearAxle = Math.abs(i - iwf) <= 2 || Math.abs(i - iwr) <= 2;
      const wi = waist && !nearAxle && m !== 'k' ? 1 : 0;
      const slant = m === 'g' || m === 'w' || m === 'g2';
      const cabin = (m === 'r' || m === 's' || slant) && z > belt;
      const frac = clamp((sm.z - belt) / Math.max(1, b.roof - belt), 0, 1);
      const tm = m === 'x' ? 0 : slant ? Math.round(tum * frac) : tum;
      const ins = cabin ? tm + (b.t === 'bus' || b.t === 'van' || b.t === 'truck' ? 0 : 1) : m === 'x' ? 0 : ci + wi;
      const two = C.two && (s < P.rs - 1 || s > P.cabEnd) ? C.two : null;
      const ramp = two || bodyR;
      /* shoulder + side-glass ring under the greenhouse */
      if (cabin && m !== 'x') {
        const yr = Y(i, belt);
        span(yr, 1 + wi, BW - wi, C.gd); px.pix(g, 1 + wi, yr, C.m); px.pix(g, BW - wi, yr, C.d);
        if (b.t === 'bus' || b.t === 'van') span(yr, 1, BW, C.m);
      }
      /* vertical faces revealed where the profile drops toward the camera */
      if (prevY != null && y > prevY + 1) {
        for (let yy = prevY + 1; yy < y; yy++) {
          const hh = prevZ - (yy - prevY);
          const gi = Math.max(prevIns, 0);
          if (m === 'x' || prevM === 'x') { span(yy, 1, BW, C.box[2]); px.pix(g, BW, yy, C.box[1]); }
          else if (slant || prevM === 'g' || prevM === 'w' || prevM === 'g2' || (hh > belt && (prevM === 'r' || prevM === 's'))) {
            span(yy, 1 + gi, BW - gi, C.g); px.pix(g, 1 + gi + 1 + ((yy) % 3), yy, C.gl); px.pix(g, 1 + gi, yy, C.gd); px.pix(g, BW - gi, yy, C.gd);
            if (gi > 0) { px.pix(g, gi, yy, C.d); px.pix(g, BW - gi + 1, yy, C.d); }
          } else { span(yy, 1 + ci, BW - ci, ramp[2]); px.pix(g, BW - ci, yy, ramp[1]); }
        }
      }
      const x0 = 1 + ins, x1 = BW - ins;
      if (m === 'k') { span(y, 1 + ci, BW - ci, C.bumpL); }
      else if (m === 'c') { span(y, 1 + ci, BW - ci, C.chrome); px.pix(g, 3, y, C.chromeH); px.pix(g, BW - ci, y, C.chromeD); }
      else if (m === 'p' || m === 'n') {
        paintRow(y, x0, x1, ramp, C.gloss >= 2 && !two);
        if (C.stripe) { px.pix(g, cx - 1, y, C.stripe); px.pix(g, cx + 1, y, C.stripe); }
      } else if (m === 'e') {
        paintRow(y, x0, x1, bodyR, false);
        if (b.louvres ? i % 2 === 0 : i % 3 !== 0) span(y, cx - 3, cx + 3, i % 3 === 1 && !b.louvres ? C.gd : C.d2);
        if (C.stripe && b.louvres) { px.pix(g, cx - 1, y, C.stripe); px.pix(g, cx + 1, y, C.stripe); }
      } else if (m === 'b') {
        span(y, x0, x1, (i % 3 === 0) ? '#34313d' : '#292631'); px.pix(g, x0, y, C.m); px.pix(g, x0 + 1, y, C.l); px.pix(g, x1 - 1, y, C.l); px.pix(g, x1, y, C.d); px.pix(g, x0 + 2, y, '#17151e');
      } else if (m === 'o') {
        span(y, x0, x1, '#2a2230'); px.pix(g, x0, y, C.m); px.pix(g, x0 + 1, y, C.l); px.pix(g, x1 - 1, y, C.l); px.pix(g, x1, y, C.d);
        const q = Math.round((s - P.rs)) % 5;
        if (q >= 1 && q <= 3) { span(y, x0 + 3, cx - 1, C.seat); span(y, cx + 1, x1 - 3, C.seat); }
      } else if (m === 'x') {
        span(y, 1, BW, C.box[3]); px.pix(g, 1, y, C.box[2]); px.pix(g, BW, y, C.box[1]); if (b.hopper && i % 4 === 0) span(y, 2, BW - 1, C.box[2]);
      } else if (slant) {
        span(y, x0, x1, C.g); px.pix(g, x0 + 1 + (i % 3), y, C.gl); px.pix(g, x0, y, C.gd); px.pix(g, x1, y, C.gd);
      } else if (m === 's') {
        span(y, x0, x1, i % 3 === 1 ? C.soft[2] : C.soft[1]); px.pix(g, x0, y, C.soft[0]); px.pix(g, x1, y, C.soft[0]);
      } else { /* roof */
        paintRow(y, x0, x1, b.roofC ? C.roof : bodyR, C.gloss >= 2);
        if (b.glassRoof && s > P.rs + 1 && s < P.re - 1) { span(y, x0 + 2, x1 - 2, C.gd); px.pix(g, x0 + 3 + (i % 2), y, C.gl); }
        else if (C.stripe) { px.pix(g, cx - 1, y, C.stripe); px.pix(g, cx + 1, y, C.stripe); }
        if (b.t === 'bus' && ((i > 5 && i < 11) || (i > 20 && i < 27))) span(y, cx - 3, cx + 3, i === 6 || i === 21 ? C.roof[1] : C.roof[2]);
      }
      prevY = Math.max(y, prevY == null ? -99 : (y > prevY ? y : y)); prevY = y; prevM = m; prevZ = z; prevIns = ins;
    }
    /* near-end fascia */
    const smL = sample(P, sOf(LN - 1)), zl = Math.round(smL.z), mL = smL.m;
    const tall = zl > belt + 2, isBox = mL === 'x';
    const lightH = Math.min(zl - 1, tall ? 3 : Math.max(2, zl - 1));
    const deadLamp = dl >= 2 && R.chance(0.6);
    const lampC = front ? LAMP : TAIL, lampG = front ? '#fff6d0' : '#ff3b30';
    let lampY = H - 2 - lightH;
    const fr = C.two || bodyR;
    for (let hh = zl - 1; hh >= 0; hh--) {
      const y = H - 2 - hh;
      if (hh === 0) { span(y, 2, BW - 1, UNDER); px.rect(g, 1, y - 1, 2, 2, TYRE); px.rect(g, BW - 1, y - 1, 2, 2, TYRE); if (b.dually && !front) { px.rect(g, 3, y, 1, 1, TYRE); px.rect(g, BW - 2, y, 1, 1, TYRE); } }
      else if (hh === 1) {
        const c = mL === 'c' || b.chrome ? C.chrome : C.bump;
        span(y, 1, BW, c); if (b.chrome) px.pix(g, 3, y, C.chromeH);
        if (!(front && (b.t === 'wedge'))) span(y, cx - 1, cx + 1, '#ece8dc');
        if (!front && !b.ev) { px.pix(g, cx + 3, y + 1, C.chromeD); if (C.gloss >= 2) px.pix(g, cx - 3, y + 1, C.chromeD); }
        if (front && b.push) { px.rect(g, cx - 3, y - 2, 1, 3, '#22202a'); px.rect(g, cx + 3, y - 2, 1, 3, '#22202a'); span(y - 1, cx - 3, cx + 3, '#22202a'); }
      } else if (isBox) {
        span(y, 1, BW, C.box[2]); px.pix(g, 1, y, C.box[1]); px.pix(g, BW, y, C.box[1]); px.pix(g, cx, y, C.box[1]);
        if (hh === zl - 1) span(y, 1, BW, C.box[3]);
        if (b.cross && hh === zl - 4) { px.rect(g, cx - 3, y - 1, 3, 1, '#d1423f'); px.rect(g, cx - 2, y - 2, 1, 3, '#d1423f'); }
        if (hh <= 3 && hh >= 2) { px.pix(g, 1, y, lampC); px.pix(g, BW, y, lampC); px.pix(gg, 1, y, lampG); px.pix(gg, BW, y, lampG); lampY = y; }
      } else if (tall) {
        if (hh === zl - 1) { span(y, 1, BW, fr[3]); px.pix(g, BW, y, fr[1]); }
        else if (hh > belt && (front || b.win !== 0)) {
          span(y, 1, BW, fr[2]); span(y, 2, BW - 1, C.g); px.pix(g, 3 + (hh % 3), y, C.gl); if (!front) px.pix(g, cx, y, fr[2]);
          if (b.t === 'bus' && front && hh >= zl - 3) { span(y, 3, BW - 2, DARK); if (hh === zl - 3) { span(y, 4, BW - 3, '#ffb52e'); px.rect(gg, 4, y, BW - 6, 1, '#ffb52e'); } }
        } else {
          span(y, 1, BW, fr[2]); px.pix(g, BW, y, fr[1]); if (!front) px.pix(g, cx, y, fr[1]);
          if (b.band && hh === belt) span(y, 1, BW, b.band);
          if (hh <= lightH && hh >= lightH - 1) { if (!(deadLamp && front)) { px.rect(g, 1, y, 2, 1, lampC); px.rect(gg, 1, y, 2, 1, lampG); } px.rect(g, BW - 1, y, 2, 1, lampC); px.rect(gg, BW - 1, y, 2, 1, lampG); lampY = y; if (front && !b.ev) span(y, 4, BW - 3, DARK); }
        }
      } else {
        span(y, 1, BW, fr[2]); px.pix(g, BW, y, fr[1]); if (hh === zl - 1) { span(y, 1, BW, fr[2]); }
        if (hh === lightH || (hh === lightH - 1 && hh >= 2 && !front)) {
          const lw = b.t === 'wedge' ? 3 : 2;
          if (!(deadLamp && front)) { px.rect(g, 1, y, lw, 1, lampC); px.rect(gg, 1, y, lw, 1, lampG); } else px.rect(g, 1, y, lw, 1, '#3a3640');
          px.rect(g, BW - lw + 1, y, lw, 1, lampC); px.rect(gg, BW - lw + 1, y, lw, 1, lampG); lampY = y;
          if (b.ev && !front) { span(y, 1, BW, TAIL); px.rect(gg, 1, y, BW, 1, lampG); }
        }
        if (front && !b.ev && hh <= lightH && hh >= 2) { span(y, 4, BW - 3, DARK); if (b.chrome || b.chromeBelt) { px.pix(g, 4, y, C.chrome); px.pix(g, BW - 3, y, C.chrome); px.pix(g, cx, y, C.chrome); } }
        if (!front && b.t === 'pickup' && hh === Math.max(2, zl - 3)) px.text(g, '', 0, 0, C.d);
      }
    }
    /* --- details --- */
    if (b.t === 'wedge' && front) { const il = iOf(2.5), yl = Y(il, 3); if (!deadLamp) { px.rect(g, 2, yl, 3, 1, LAMP); px.rect(gg, 2, yl, 3, 1, '#fff6d0'); } px.rect(g, BW - 3, yl, 3, 1, LAMP); px.rect(gg, BW - 3, yl, 3, 1, '#fff6d0'); lampY = yl; }
    // mirrors
    if (b.t !== 'bus') { const im = iOf(P.rs - 1), ym = Y(im, belt); px.pix(g, 0, ym, C.d); px.pix(g, BW + 1, ym, C.d2); }
    // roof furniture
    const imid = iOf((P.rs + Math.min(P.re, b.L)) / 2), yr = Y(imid, b.roof);
    if (b.rack) { for (const s of [P.rs + 2, Math.min(P.re, b.L - 2) - 2]) { const yy = Y(iOf(s), b.roof) - 1; span(yy, 1 + tum, BW - tum, '#2a2832'); } px.rect(g, 2 + tum, Y(iOf(front ? Math.min(P.re, b.L - 2) - 2 : P.rs + 2), b.roof) - 1, 1, Math.abs(iOf(P.rs + 2) - iOf(Math.min(P.re, b.L - 2) - 2)) + 1, '#454352'); px.rect(g, BW - 1 - tum, Y(iOf(front ? Math.min(P.re, b.L - 2) - 2 : P.rs + 2), b.roof) - 1, 1, Math.abs(iOf(P.rs + 2) - iOf(Math.min(P.re, b.L - 2) - 2)) + 1, '#454352'); }
    if (b.sign === 'taxi') { px.rect(g, cx - 2, yr - 1, 5, 2, '#f6d960'); px.rect(g, cx - 2, yr + 1, 5, 1, '#a8781e'); px.pix(g, cx, yr - 1, '#24232d'); px.rect(gg, cx - 2, yr - 1, 5, 2, '#ffd24a'); }
    if (b.bar) {
      const f = (o.frame | 0) & 1, yb2 = b.boxed ? Y(iOf(P.rs + 1), b.roof - 1) - 1 : yr - 1, hw = (BW - 4) >> 1;
      const A = '#ff3b3b', Bc = b.bar === 'police' ? '#3b7bff' : '#f4f4ff';
      px.rect(g, 3, yb2, BW - 4, 2, '#22202a'); px.rect(g, 3, yb2, hw, 1, f ? A : Bc); px.rect(g, 3 + BW - 4 - hw, yb2, hw, 1, f ? Bc : A);
      px.rect(gg, 3, yb2, hw, 1, f ? A : Bc); px.rect(gg, 3 + BW - 4 - hw, yb2, hw, 1, f ? '#182040' : A);
    }
    if (b.scoop) { const is = iOf(b.hl - 4), ys = Y(is, b.hood); px.rect(g, cx - 1, ys - 1, 3, 3, C.d2); px.rect(g, cx - 1, front ? ys + 1 : ys - 1, 3, 1, DARK); }
    if (b.hoodOrn) { const io = iOf(2), yo = Y(io, b.hood); px.pix(g, cx, yo, C.chromeH); px.pix(g, cx, yo - 1, C.chrome); }
    if (b.spare && !front) { px.rect(g, cx - 2, H - 2 - zl + 2, 5, 4, TYRE); px.rect(g, cx - 1, H - 2 - zl + 3, 3, 2, C.rim); }
    if (b.fins) { const i0 = iOf(b.L - 5), i1 = iOf(b.L - 1), ya = Math.min(Y(i0, b.hood + b.fins), Y(i1, b.hood + b.fins)), yz = Math.max(Y(i0, b.hood + b.fins), Y(i1, b.hood + b.fins)); px.rect(g, 1, ya, 1, yz - ya + 1, C.h); px.rect(g, BW, ya, 1, yz - ya + 1, C.l); if (!front) { px.pix(g, 1, yz + 1, TAIL); px.pix(g, BW, yz + 1, TAIL); px.pix(gg, 1, yz + 1, '#ff3b30'); px.pix(gg, BW, yz + 1, '#ff3b30'); } }
    const sp = mods.spoiler ? Math.max(1, b.spoiler || 0) : b.spoiler;
    if (sp) {
      const is = iOf(b.L - 2), zt = Math.round(sample(P, b.L - 2.5).z) + (sp >= 2 ? 3 : 2), ys = Y(is, zt), wc = sp >= 2 || b.t === 'wedge' ? '#24222c' : C.d;
      px.rect(g, 1, ys, BW, 2, wc); span(ys, 1, BW, '#3a3746'); px.pix(g, 3, ys + 2, DARK); px.pix(g, BW - 2, ys + 2, DARK);
      if (sp >= 2) { px.rect(g, 1, ys - 1, 1, 3, wc); px.rect(g, BW, ys - 1, 1, 3, wc); }
    }
    if (mods.underglow) { px.rect(g, 3, H - 2, BW - 4, 1, mods.underglow); px.rect(gg, 2, H - 2, BW - 2, 1, mods.underglow); px.rect(gg, 0, oy + 2, 1, LN - 4, px.rgba(mods.underglow, 0.55)); px.rect(gg, BW + 1, oy + 2, 1, LN - 4, px.rgba(mods.underglow, 0.55)); }
    if (b.checker) { const yc = H - 2 - Math.max(2, zl - 2); for (let x = 1; x <= BW; x++) if (x < 3 || x > BW - 2) px.pix(g, x, yc + 1, x % 2 ? '#24232d' : '#f2efe9'); }
    const ih0 = iOf(front ? 1 : b.hl - 1), hy0 = Y(ih0, b.hood);
    damage(img, model.id + 'e' + dir, dl, oy - 2, dl >= 2 && front && b.t !== 'bus' ? [2, Y(iOf(b.hl - 1), b.hood), BW - 2, Math.max(2, Math.round((b.hl - 2) * k))] : null);
    if (dl >= 3 && front) { const iw = iOf(b.hl + 1), yw = Y(iw, b.hood + 2); px.line(g, 4, yw, 7, yw - 2, '#e8f0f8'); px.line(g, 6, yw - 1, 9, yw + 1, '#e8f0f8'); }
    const out = px.outline(img, C.out, false);
    const farY = Y(0, Math.round(sample(P, sOf(0)).z));
    const near = [[2, lampY], [BW - 1, lampY]], far = [[2, farY], [BW - 1, farY]];
    return { img: out, glow, fw: BW, fh: LN, lights: front ? { head: near, tail: far } : { head: far, tail: near }, seat: { x: cx, y: H - 4 } };
  }

  /* ------------------------------------------------------------------ two-wheelers */
  function ring(g, cx, cy, r, col) {
    g.fillStyle = col;
    for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) { const d = Math.hypot(dx, dy); if (d >= r - 0.6 && d < r + 0.5) g.fillRect(cx + dx, cy + dy, 1, 1); }
  }
  function drawBikeSide(model, colour, o, dl) {
    const b = model.body, t = b.t, L = b.L, R = px.ramp(colour), frame = (o.frame | 0) & 1;
    const C = { d: R[1], m: R[2], l: R[3], h: R[4], out: px.mix(px.shade(colour, -0.78), '#0c0a14', 0.35) };
    const chrome = '#d3dbe4', chromeD = '#8b95a3', seatC = '#221f2a';
    let img, glow, H, seat, head, tail;
    if (t === 'bicycle') {
      const r = b.v === 'bmx' ? 2 : 3; H = 14; img = px.mk(L + 2, H); glow = px.mk(L + 2, H); const g = img.g, wy = H - 2 - r;
      const fx = 1 + r, rx = L - r, bbx = (fx + rx + 1) >> 1, top = wy - (b.v === 'bmx' ? 3 : 4);
      ring(g, fx, wy, r, TYRE); ring(g, rx, wy, r, TYRE); px.pix(g, fx, wy, chromeD); px.pix(g, rx, wy, chromeD);
      if (b.v !== 'road') { px.pix(g, fx - 1, wy - 1, '#4a4756'); px.pix(g, rx + 1, wy + 1, '#4a4756'); }
      const fc = b.worn ? px.mix(colour, '#7a4a2a', 0.35) : C.m;
      px.line(g, fx, wy, fx + 1, top, chromeD);                       // fork
      px.line(g, fx + 1, top + 1, bbx, wy, fc);                       // down tube
      px.line(g, fx + 1, top, rx - 3, top, b.aero ? C.l : fc);        // top tube
      px.line(g, rx - 3, top - 1, bbx, wy, fc);                       // seat tube
      px.line(g, rx - 3, top, rx, wy, fc); px.line(g, bbx, wy, rx, wy, C.d);
      px.rect(g, rx - 5, top - 2, 4, 1, seatC);                       // saddle
      if (b.v === 'road') { px.rect(g, fx, top - 1, 2, 1, seatC); px.pix(g, fx - 1, top, seatC); px.pix(g, fx - 1, top + 1, seatC); }
      else { px.rect(g, fx, top - 2, 3, 1, seatC); px.pix(g, fx + 1, top - 1, chromeD); }
      px.pix(g, bbx, wy, chrome); px.pix(g, bbx + (frame ? 1 : -1), wy + (frame ? 1 : -1), seatC); px.pix(g, bbx + (frame ? -1 : 1), wy + (frame ? -1 : 1), seatC);
      if (b.rack) { px.rect(g, rx - 2, top + 1, 4, 1, '#4a4756'); px.pix(g, rx + 1, top + 2, '#4a4756'); }
      if (b.worn) { px.pix(g, fx + 3, top, '#7a4a2a'); px.pix(g, rx - 2, top + 2, '#5e3a22'); }
      seat = { x: rx - 3, y: wy + 1 }; head = [[fx - 1, top]]; tail = [[rx + 1, top + 1]];
      if (b.v !== 'bmx' && !b.worn) { px.pix(img.g, fx - 1, top + 1 > top ? top : top, b.v === 'road' ? seatC : LAMP); }
      return { img, glow, fw: L, fh: b.W, lights: { head, tail }, seat };
    }
    if (t === 'scooter') {
      H = 16; img = px.mk(L + 2, H); glow = px.mk(L + 2, H); const g = img.g, gg = glow.g, wy = H - 4, maxi = b.v === 'maxi';
      const fx = 4, rx = L - 3;
      // body
      px.rect(g, rx - 5, wy - 5, 8, 4, C.m); px.rect(g, rx - 5, wy - 5, 8, 1, C.l); px.rect(g, rx - 4, wy - 1, 6, 1, C.d);          // rear body
      px.rect(g, fx + 2, wy - 1, rx - fx - 4, 2, C.d); px.rect(g, fx + 2, wy - 1, rx - fx - 4, 1, '#3a3746');                         // floorboard
      px.rect(g, fx + 1, wy - 8, 2, 8, C.m); px.rect(g, fx + 1, wy - 8, 1, 8, C.l); px.pix(g, fx + 3, wy - 2, C.m);                    // leg shield
      px.rect(g, fx - 1, wy - 3, 4, 2, C.m); px.rect(g, fx - 1, wy - 3, 4, 1, C.l);                                                   // front fender
      px.rect(g, rx - 6, wy - 6, 7, 1, seatC); px.rect(g, rx - 6, wy - 7, maxi ? 7 : 5, 1, '#34303e');                                // seat
      px.rect(g, fx, wy - 10, 4, 1, seatC); px.pix(g, fx + 1, wy - 9, chromeD);                                                       // bars
      if (b.chrome) { px.pix(g, fx + 3, wy - 11, chrome); px.pix(g, fx - 1, wy - 11, chrome); px.rect(g, rx - 1, wy - 6, 3, 1, chrome); }
      if (maxi) { px.rect(g, fx + 1, wy - 12, 1, 3, PAL.glassL); px.rect(g, rx + 1, wy - 8, 2, 3, C.d); }
      px.pix(g, fx, wy - 7, LAMP); px.pix(gg, fx, wy - 7, '#fff6d0'); px.pix(g, rx + 2, wy - 4, TAIL); px.pix(gg, rx + 2, wy - 4, '#ff3b30');
      for (const cx of [fx, rx]) { px.rect(g, cx - 1, wy - 1, 3, 4, TYRE); px.rect(g, cx - 2, wy, 5, 2, TYRE); px.pix(g, cx, wy, chromeD); px.pix(g, cx, wy + 1, chrome); }
      if (!model.electric) px.rect(g, rx - 1, wy + 1, 4, 1, chromeD);
      g.fillStyle = 'rgba(10,8,16,0.5)'; g.fillRect(fx + 3, H - 2, rx - fx - 5, 1);
      damage(img, model.id, dl, 4, null);
      return { img: px.outline(img, C.out, false), glow, fw: L, fh: b.W, lights: { head: [[fx, wy - 7]], tail: [[rx + 2, wy - 4]] }, seat: { x: rx - 4, y: wy + 2 } };
    }
    /* motorcycle */
    H = 18; img = px.mk(L + 2, H); glow = px.mk(L + 2, H); const g = img.g, gg = glow.g, wy = H - 5, v = b.v;
    const fx = 4, rx = L - 3, eng = '#5d6270', engD = '#3b3f4b';
    const seatY = v === 'cruiser' ? wy - 5 : v === 'dirt' ? wy - 8 : wy - 7;
    // frame + engine
    px.rect(g, fx + 4, wy - 4, rx - fx - 8, 5, eng); px.rect(g, fx + 4, wy - 4, rx - fx - 8, 1, '#7d8391'); px.rect(g, fx + 5, wy - 1, rx - fx - 10, 2, engD);
    px.pix(g, fx + 6, wy - 2, engD); px.pix(g, fx + 8, wy - 2, engD); px.pix(g, fx + 10, wy - 2, engD);
    px.line(g, fx + 2, wy - 9, fx, wy, v === 'cruiser' ? chrome : chromeD); px.line(g, fx + 3, wy - 9, fx + 1, wy - 2, chromeD);     // forks
    px.line(g, rx, wy, rx - 5, wy - 4, engD);                                                                                           // swingarm
    // tank + seat + tail
    const tx = fx + 4, tw = v === 'cruiser' ? 6 : 6;
    px.rect(g, tx, seatY - 2, tw, 3, C.m); px.rect(g, tx, seatY - 2, tw, 1, C.l); px.pix(g, tx + 1, seatY - 2, C.h); px.pix(g, tx + tw - 1, seatY, C.d);
    px.rect(g, tx + tw, seatY - 1, rx - tx - tw - 1, 2, seatC); px.rect(g, tx + tw, seatY - 1, rx - tx - tw - 1, 1, '#37333f');
    if (v === 'sport') {
      px.rect(g, fx + 1, wy - 8, 5, 6, C.m); px.rect(g, fx + 1, wy - 8, 5, 1, C.l); px.rect(g, fx + 3, wy - 3, 6, 3, C.d); px.rect(g, fx + 2, wy - 10, 3, 2, PAL.glassD); px.pix(g, fx + 2, wy - 10, PAL.glassL);
      px.rect(g, rx - 4, seatY - 2, 6, 2, C.m); px.rect(g, rx - 4, seatY - 2, 6, 1, C.l); px.pix(g, fx + 3, wy - 6, C.h);
      if (b.wing) { px.rect(g, fx, wy - 6, 2, 1, '#22202a'); px.rect(g, rx - 1, seatY - 3, 4, 1, '#22202a'); }
    } else if (v === 'cruiser') {
      px.rect(g, rx - 4, seatY - 1, 5, 2, C.m); px.rect(g, rx - 4, seatY - 1, 5, 1, C.l); px.rect(g, rx - 5, seatY - 3, 1, 3, seatC);
      px.rect(g, fx - 1, wy - 4, 5, 1, C.m); px.rect(g, rx - 2, wy - 4, 5, 1, C.m);
    } else if (v === 'dirt') {
      px.rect(g, fx - 2, wy - 6, 6, 1, C.l); px.rect(g, rx - 3, seatY - 1, 6, 1, C.m); px.rect(g, rx - 3, seatY, 5, 1, C.d); px.rect(g, fx + 1, wy - 11, 3, 2, '#e9e6dc');
    } else { px.rect(g, rx - 3, seatY - 1, 4, 1, C.m); px.rect(g, fx - 1, wy - 4, 4, 1, C.d); }
    // bars + lamp
    const by = v === 'sport' ? wy - 9 : v === 'cruiser' ? wy - 11 : wy - 11;
    if (v !== 'sport') { px.rect(g, fx + 2, by, 4, 1, seatC); px.pix(g, fx + 3, by + 1, chromeD); px.rect(g, fx + 1, wy - 9, 2, 2, v === 'cruiser' ? chrome : '#2e2b38'); }
    const ly = v === 'sport' ? wy - 7 : wy - 8, lx = v === 'sport' ? fx + 1 : fx + 1;
    px.pix(g, lx, ly, LAMP); px.pix(gg, lx, ly, '#fff6d0'); px.pix(g, rx + (v === 'sport' ? 1 : 0), seatY - (v === 'sport' ? 1 : 0), TAIL); px.pix(gg, rx + (v === 'sport' ? 1 : 0), seatY - (v === 'sport' ? 1 : 0), '#ff3b30');
    // exhaust
    if (!model.electric) { px.rect(g, fx + 9, wy + 1, rx - fx - 7, 1, b.chrome || v === 'cruiser' ? chrome : chromeD); px.rect(g, rx - 1, wy - (v === 'sport' ? 2 : 0), 3, 1, b.chrome || v === 'cruiser' ? '#f6f9fc' : '#b3bcc8'); }
    // wheels
    for (const cx of [fx, rx]) {
      px.rect(g, cx - 2, wy - 3, 5, 7, TYRE); px.rect(g, cx - 3, wy - 2, 7, 5, TYRE);
      px.rect(g, cx - 1, wy - 1, 3, 3, v === 'dirt' ? '#55525f' : chromeD); px.pix(g, cx, wy, chrome); px.pix(g, cx - 2, wy - 2, TYRE_L);
    }
    g.fillStyle = 'rgba(10,8,16,0.5)'; g.fillRect(fx + 4, H - 2, rx - fx - 7, 1);
    damage(img, model.id, dl, 5, null);
    return { img: px.outline(img, C.out, false), glow, fw: L, fh: b.W, lights: { head: [[lx, ly]], tail: [[rx, seatY]] }, seat: { x: tx + tw + 2, y: wy + 3 } };
  }
  function drawBikeEnd(model, colour, o, dir, dl) {
    const b = model.body, t = b.t, R = px.ramp(colour), front = dir === 0;
    const C = { d: R[1], m: R[2], l: R[3], h: R[4], out: px.mix(px.shade(colour, -0.78), '#0c0a14', 0.35) };
    const chrome = '#d3dbe4', chromeD = '#8b95a3', seatC = '#221f2a';
    const BW = b.W + (t === 'bicycle' ? 1 : 2), LN = t === 'bicycle' ? 14 : t === 'scooter' ? 14 : 16, zmax = t === 'bicycle' ? 6 : 8;
    const Wd = BW + 2, H = LN + zmax + 2, img = px.mk(Wd, H), glow = px.mk(Wd, H), g = img.g, gg = glow.g, cx = 1 + (BW >> 1), yb = H - 2;
    /* near wheel stands upright facing us; far wheel peeks above the body */
    const wheelH = t === 'bicycle' ? 6 : t === 'scooter' ? 4 : 6, ww = t === 'bicycle' ? 1 : t === 'scooter' ? 2 : 3;
    const wx = cx - (ww >> 1);
    px.rect(g, wx, yb - LN + 1 - (t === 'bicycle' ? 3 : 2), ww, wheelH, TYRE);                // far wheel
    if (t === 'bicycle') {
      const fc = b.worn ? px.mix(colour, '#7a4a2a', 0.35) : C.m;
      px.rect(g, cx, yb - LN - 1, 1, LN - 3, fc);                                           // frame spine
      const barY = front ? yb - 9 : yb - LN - 1, sadY = front ? yb - LN - 2 : yb - 9;
      px.rect(g, cx - 1, sadY, 3, 2, seatC);
      px.rect(g, cx - 3, barY, 7, 1, b.v === 'road' ? seatC : chromeD); px.pix(g, cx - 3, barY, seatC); px.pix(g, cx + 3, barY, seatC);
      if (b.v === 'road') { px.pix(g, cx - 3, barY + 1, seatC); px.pix(g, cx + 3, barY + 1, seatC); }
      px.rect(g, cx - 2, yb - 6, 1, 1, seatC); px.rect(g, cx + 2, yb - 5, 1, 1, seatC);        // pedals
      px.rect(g, wx, yb - wheelH + 1, ww, wheelH, TYRE); px.pix(g, cx, yb - 3, chromeD);
      if (b.rack && !front) px.rect(g, cx - 1, yb - 7, 3, 2, '#4a4756');
      const hy = front ? yb - 9 : yb - LN - 1, ty = front ? yb - LN - 1 : yb - 6;
      return { img, glow, fw: b.W, fh: LN, lights: { head: [[cx, hy]], tail: [[cx, ty]] }, seat: { x: cx, y: yb - 2 } };
    }
    const bw = t === 'scooter' ? 5 : 4, bx = cx - (bw >> 1);
    if (t === 'scooter') {
      if (front) {
        px.rect(g, bx, yb - 13, bw, 5, C.m); px.rect(g, bx + 1, yb - 14, bw - 2, 3, seatC);                         // rear body + seat
        px.rect(g, bx - 1, yb - 9, bw + 2, 6, C.m); px.rect(g, bx - 1, yb - 9, bw + 2, 1, C.l); px.rect(g, bx - 1, yb - 4, bw + 2, 1, C.d); // leg shield face
        px.rect(g, cx - 4, yb - 12, 9, 1, seatC); px.rect(g, cx - 1, yb - 11, 3, 2, C.l);                           // bars + headset
        px.rect(g, cx - 1, yb - 8, 3, 2, LAMP); px.rect(gg, cx - 1, yb - 8, 3, 2, '#fff6d0');
        px.rect(g, cx - 1, yb - 3, 3, 4, TYRE); px.rect(g, cx - 2, yb - 5, 5, 2, C.m); px.rect(g, cx - 2, yb - 5, 5, 1, C.l);
        if (b.chrome) { px.pix(g, cx - 4, yb - 13, chrome); px.pix(g, cx + 4, yb - 13, chrome); }
        if (b.v === 'maxi') px.rect(g, cx - 2, yb - 15, 5, 3, PAL.glassD);
      } else {
        px.rect(g, cx - 4, yb - 14, 9, 1, seatC); px.rect(g, bx, yb - 13, bw, 3, C.d);
        px.rect(g, bx, yb - 11, bw, 3, seatC); px.rect(g, bx, yb - 11, bw, 1, '#37333f');
        px.rect(g, bx - 1, yb - 8, bw + 2, 5, C.m); px.rect(g, bx - 1, yb - 8, bw + 2, 1, C.l); px.rect(g, bx - 1, yb - 4, bw + 2, 1, C.d);
        px.rect(g, cx - 1, yb - 6, 3, 1, TAIL); px.rect(gg, cx - 1, yb - 6, 3, 1, '#ff3b30'); px.rect(g, cx - 1, yb - 4, 3, 1, '#ece8dc');
        px.rect(g, cx - 1, yb - 3, 3, 4, TYRE);
        if (b.v === 'maxi') px.rect(g, bx, yb - 12, bw, 2, C.d);
      }
      damage(img, model.id + dir, dl, 3, null);
      return { img: px.outline(img, C.out, false), glow, fw: b.W, fh: LN, lights: front ? { head: [[cx, yb - 8]], tail: [[cx, yb - 14]] } : { head: [[cx, yb - 15]], tail: [[cx, yb - 6]] }, seat: { x: cx, y: yb - 2 } };
    }
    /* motorcycle end-on */
    const v = b.v, eng = '#5d6270';
    if (front) {
      px.rect(g, bx, yb - 15, bw, 4, seatC); if (v === 'sport' || v === 'cruiser') px.rect(g, bx, yb - 16, bw, 2, C.m);
      px.rect(g, bx - 1, yb - 12, bw + 2, 4, C.m); px.rect(g, bx - 1, yb - 12, bw + 2, 1, C.l); px.pix(g, bx, yb - 11, C.h);              // tank
      px.rect(g, bx - 2, yb - 7, bw + 4, 3, eng); px.pix(g, bx - 2, yb - 7, '#7d8391');                                                 // engine shoulders
      px.rect(g, cx - 5, yb - 10 - (v === 'cruiser' ? 1 : 0), 11, 1, v === 'cruiser' ? chrome : seatC);                                  // bars
      if (v === 'sport') { px.rect(g, bx - 1, yb - 9, bw + 2, 6, C.m); px.rect(g, bx - 1, yb - 9, bw + 2, 1, C.l); px.rect(g, bx, yb - 11, bw, 2, PAL.glassD); px.pix(g, bx + 1, yb - 11, PAL.glassL); px.rect(g, bx - 1, yb - 4, bw + 2, 1, C.d); if (b.wing) { px.rect(g, bx - 3, yb - 6, 2, 1, '#22202a'); px.rect(g, bx + bw + 1, yb - 6, 2, 1, '#22202a'); } }
      if (v === 'dirt') { px.rect(g, cx - 1, yb - 11, 3, 2, '#e9e6dc'); px.rect(g, cx - 1, yb - 6, 3, 2, C.l); }
      px.rect(g, cx - 1, yb - 8, 2 + (bw & 1), 2, LAMP); px.rect(gg, cx - 1, yb - 8, 2 + (bw & 1), 2, '#fff6d0');
      px.rect(g, cx - 2, yb - 6, 1, 5, chromeD); px.rect(g, cx + 2, yb - 6, 1, 5, chromeD);                                                // forks
      px.rect(g, cx - 1, yb - 4, 3, 5, TYRE); px.pix(g, cx, yb - 4, TYRE_L);
    } else {
      px.rect(g, cx - 5, yb - 16, 11, 1, v === 'cruiser' ? chrome : seatC);                                                               // bars far
      px.rect(g, bx - 1, yb - 15, bw + 2, 4, C.m); px.rect(g, bx - 1, yb - 15, bw + 2, 1, C.l);                                           // tank
      px.rect(g, bx - 2, yb - 11, bw + 4, 2, eng);
      px.rect(g, bx, yb - 11, bw, 4, seatC); px.rect(g, bx, yb - 11, bw, 1, '#37333f');                                                   // seat
      px.rect(g, bx, yb - 7, bw, 2, C.m); px.rect(g, bx, yb - 7, bw, 1, C.l);                                                             // tail
      px.rect(g, cx - 1, yb - 6, 2 + (bw & 1), 1, TAIL); px.rect(gg, cx - 1, yb - 6, 2 + (bw & 1), 1, '#ff3b30');
      px.rect(g, cx - 1, yb - 5, 3, 1, '#ece8dc');
      px.rect(g, cx - 2, yb - 4, 4 + (bw & 1), 5, TYRE); px.pix(g, cx - 1, yb - 4, TYRE_L);
      if (!model.electric) { px.rect(g, cx + 2, yb - 4, 2, 2, b.chrome || v === 'cruiser' ? chrome : chromeD); if (v === 'cruiser') px.rect(g, cx - 4, yb - 4, 2, 2, chrome); }
      if (b.wing) px.rect(g, bx - 2, yb - 8, bw + 4, 1, '#22202a');
    }
    damage(img, model.id + dir, dl, 4, null);
    return { img: px.outline(img, C.out, false), glow, fw: b.W, fh: LN, lights: front ? { head: [[cx, yb - 8]], tail: [[cx, yb - 15]] } : { head: [[cx, yb - 16]], tail: [[cx, yb - 6]] }, seat: { x: cx, y: yb - 1 } };
  }

  /* ------------------------------------------------------------------ public API */
  const TWO = { bicycle: 1, scooter: 1, moto: 1 };
  function mirror(r) {
    const W = r.img.width, fx = (p) => [W - 1 - p[0], p[1]];
    return { img: px.flipX(r.img), glow: px.flipX(r.glow), fw: r.fw, fh: r.fh, lights: { head: r.lights.head.map(fx), tail: r.lights.tail.map(fx) }, seat: { x: W - 1 - r.seat.x, y: r.seat.y } };
  }
  art.vehicle = function (modelId, colour, dir, o) {
    const model = HC.data.vehicles[modelId] || HC.data.vehicles.k_merlin;
    o = o || {}; dir = (dir | 0) & 3;
    colour = colour || model.colors[0];
    const cond = o.cond == null ? 100 : o.cond, dl = cond >= 70 ? 0 : cond >= 45 ? 1 : cond >= 20 ? 2 : 3;
    const b = model.body, animated = b.bar || b.t === 'bicycle';
    const mods = o.mods || null;
    const mk = mods ? (mods.tint ? 't' : '') + (mods.spoiler ? 's' : '') + (mods.rims || '') + (mods.stripe || '') + (mods.underglow || '') : '';
    const key = model.id + '|' + colour + '|' + dir + '|' + dl + '|' + mk + '|' + (animated ? (o.frame | 0) & 1 : 0) + '|' + (o.livery | 0);
    let r = cache.get(key); if (r) return r;
    const two = TWO[b.t];
    if (dir === 1) r = two ? drawBikeSide(model, colour, o, dl) : drawSide(model, colour, o, dl, false);
    else if (dir === 2) r = two ? mirror(art.vehicle(modelId, colour, 1, o)) : drawSide(model, colour, o, dl, true);
    else r = two ? drawBikeEnd(model, colour, o, dir, dl) : drawEnd(model, colour, o, dir, dl);
    r.w = r.img.width; r.h = r.img.height; r.model = model.id; r.dir = dir;
    cache.set(key, r); return r;
  };
  /* footprint without rendering: {fw, fh} */
  art.vehicleSize = function (modelId, dir) {
    const model = HC.data.vehicles[modelId]; if (!model) return { fw: 28, fh: 13 };
    const b = model.body;
    if (dir === 1 || dir === 2) return { fw: b.L, fh: b.W };
    if (TWO[b.t]) return { fw: b.W, fh: b.t === 'moto' ? 16 : 14 };
    return { fw: b.W, fh: profile(b).lenN };
  };
  /* small side-on canvas for UI lists (nose pointing right) */
  art.vehicleIcon = function (modelId, colour, o) { return art.vehicle(modelId, colour, 2, o).img; };
})();
