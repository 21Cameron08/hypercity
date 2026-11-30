/* HYPERCITY — renderer. One low-resolution canvas, scaled up with nearest-neighbour by CSS.
   Per frame:  ground chunks -> water/wet/cloud FX -> y-sorted sprites -> light map (multiply) ->
               emissive layer with occlusion + bloom -> weather particles -> overlays.
   Systems add their sprites between begin() and end() with R.add / R.light / R.over.                         */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, world = HC.world, TT = HC.TT;
  const R = (HC.render = { scale: 3, vw: 480, vh: 270, cam: { x: 0, y: 0 }, t: 0, shake: 0, zoomBias: 0 });
  const pool = [], act = [], lights = [], overs = [];
  let nPool = 0, nL = 0, g, cv, Lc, Ec, Bc, map, env, cx = 0, cy = 0, focus = null, flash = 0;

  R.init = function (canvas) {
    cv = R.cv = canvas; g = R.g = canvas.getContext('2d', { alpha: false });
    Lc = px.mk(8, 8); Ec = px.mk(8, 8); Bc = px.mk(8, 8);
    R.resize(); window.addEventListener('resize', R.resize);
  };
  R.resize = function () {
    const w = window.innerWidth, h = window.innerHeight;
    let s = Math.floor(Math.min(w / 400, h / 232)) + R.zoomBias + (R.mapZoom || 0); s = HC.clamp(s, 2, 8);
    R.scale = s; R.vw = Math.ceil(w / s); R.vh = Math.ceil(h / s);
    cv.width = R.vw; cv.height = R.vh; cv.style.width = R.vw * s + 'px'; cv.style.height = R.vh * s + 'px';
    g.imageSmoothingEnabled = false;
    for (const c of [Lc, Ec]) { c.width = R.vw; c.height = R.vh; c.g.imageSmoothingEnabled = false; }
    Bc.width = Math.ceil(R.vw / 4); Bc.height = Math.ceil(R.vh / 4);
  };
  R.toWorld = (clientX, clientY) => ({ x: clientX / R.scale + cx, y: clientY / R.scale + cy });
  R.toScreen = (wx, wy) => ({ x: (wx - cx) * R.scale, y: (wy - cy) * R.scale });
  R.flash = (a) => { flash = Math.max(flash, a); };
  R.visible = (x, y, m) => x > cx - (m || 0) && y > cy - (m || 0) && x < cx + R.vw + (m || 0) && y < cy + R.vh + (m || 0);
  R.view = () => ({ x: cx, y: cy, w: R.vw, h: R.vh });

  /* ---------- draw-list API (world coordinates) ---------- */
  function item() { const it = pool[nPool] || (pool[nPool] = {}); nPool++; it.img = it.glow = it.glow2 = it.fn = null; it.a = 1; it.ga = 1; it.occ = true; act.push(it); return it; }
  /* R.add(sortY, img, x, y, {a, glow, ga, flip, occ}) */
  R.add = function (sy, img, x, y, o) {
    const it = item(); it.sy = sy; it.img = img; it.x = Math.round(x); it.y = Math.round(y);
    if (o) { if (o.a != null) it.a = o.a; it.glow = o.glow || null; if (o.ga != null) it.ga = o.ga; it.flip = !!o.flip; if (o.occ === false) it.occ = false; } else it.flip = false;
    return it;
  };
  /* custom draw at a depth: fn(g, camX, camY) */
  R.addFn = function (sy, fn) { const it = item(); it.sy = sy; it.fn = fn; it.occ = false; return it; };
  R.light = function (x, y, r, c, a) { const l = lights[nL] || (lights[nL] = {}); nL++; l.x = x; l.y = y; l.r = r; l.c = c; l.a = a == null ? 1 : a; };
  /* unlit overlay drawn after lighting: fn(g, camX, camY) */
  R.over = function (fn) { overs.push(fn); };

  /* ---------- ground chunks ---------- */
  const CH = 256;
  function chunk(ci, cj, season) {
    const key = ci + ',' + cj;
    if (!map.chunks || map.chunkSeason !== season) { map.chunks = {}; map.chunkSeason = season; }
    let c = map.chunks[key]; if (c) return c;
    c = px.mk(CH, CH); const cg = c.g, ox = ci * CH, oy = cj * CH;
    const tx0 = ci * 16, ty0 = cj * 16;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const tx = tx0 + i, ty = ty0 + j; if (tx < map.W && ty < map.H) map.paint(map, cg, tx, ty, i * 16, j * 16, season); else px.rect(cg, i * 16, j * 16, 16, 16, map.voidCol || '#0d0b16'); }
    /* building shadows fall east */
    if (map.buildings) for (const b of map.buildings) {
      const sw = Math.min(22, 5 + b.def.f * 2);
      if (b.x + b.pw + sw < ox || b.x > ox + CH || b.y + b.ph + 4 < oy || b.y > oy + CH) continue;
      cg.fillStyle = 'rgba(14,10,26,0.26)'; cg.fillRect(b.x + b.pw - ox, b.y + 5 - oy, sw, b.ph - 1);
      cg.fillStyle = 'rgba(14,10,26,0.3)'; cg.fillRect(b.x - ox, b.base - oy, b.pw, 2);
    }
    /* prop shadows and flat decals */
    if (map.ob) {
      const bx0 = Math.max(0, (ox >> 6) - 1), by0 = Math.max(0, (oy >> 6) - 1), bx1 = Math.min(map.bw - 1, ((ox + CH) >> 6) + 1), by1 = Math.min(map.bh - 1, ((oy + CH) >> 6) + 1);
      for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) for (const ob of map.ob[by * map.bw + bx]) {
        const s = world.resolve(ob, season), d = s.def;
        if (d.shadow && !ob.noShadow) { cg.fillStyle = 'rgba(14,10,26,0.24)'; ell(cg, ob.x + d.shadow.x - ox, ob.y + d.shadow.y - oy, d.shadow.rx, d.shadow.ry); }
        else if (ob.src === 'furn' && !d.flat && !d.wall) { cg.fillStyle = 'rgba(14,10,26,0.22)'; cg.fillRect(ob.x + 2 - ox, ob.y + s.d * 16 - 3 - oy, s.w * 16 - 1, 4); }
        if (ob.flat && !(d.frames > 1 && d.fps > 0)) cg.drawImage(s.img, ob.x + ob.dx - ox, ob.y + ob.dy - oy);
      }
    }
    if (map.decorate) map.decorate(map, cg, ox, oy, season);
    map.chunks[key] = c; return c;
  }
  function ell(cg, x, y, rx, ry) { for (let yy = Math.ceil(y - ry); yy <= Math.floor(y + ry); yy++) { const t = (yy - y) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - t * t)); cg.fillRect(Math.round(x - hw), yy, Math.round(hw * 2), 1); } }
  R.invalidate = function (m) { if (m) m.chunks = null; };

  /* ---------- frame ---------- */
  R.begin = function (m, f, e, dt) {
    const mz = m.interior && m.pw < 420 ? 1 : 0; if (mz !== R.mapZoom) { R.mapZoom = mz; R.resize(); R.snap = true; }
    map = m; env = e; focus = f; R.t += dt; nPool = 0; nL = 0; act.length = 0; overs.length = 0;
    const vw = R.vw, vh = R.vh;
    let tx = f.x - vw / 2, ty = f.y - vh / 2 - 8;
    if (map.pw <= vw) tx = (map.pw - vw) / 2; else tx = HC.clamp(tx, 0, map.pw - vw);
    if (map.ph <= vh) ty = (map.ph - vh) / 2; else ty = HC.clamp(ty, 0, map.ph - vh);
    if (R.snap) { R.cam.x = tx; R.cam.y = ty; R.snap = false; } else { R.cam.x += (tx - R.cam.x) * Math.min(1, dt * 9); R.cam.y += (ty - R.cam.y) * Math.min(1, dt * 9); }
    cx = Math.round(R.cam.x); cy = Math.round(R.cam.y);
    if (R.shake > 0) { cx += Math.round((Math.random() - 0.5) * R.shake); cy += Math.round((Math.random() - 0.5) * R.shake); R.shake = Math.max(0, R.shake - dt * 20); }
    collectStatics();
  };

  function collectStatics() {
    const vw = R.vw, vh = R.vh, season = map.outdoor ? HC.time.season : 0, t = R.t;
    const hour = HC.time.hour;
    const evening = hour >= 16.5 && hour < 23.2, night = env.nf > 0.02;
    /* buildings */
    if (map.buildings) for (const b of map.buildings) {
      if (b.x > cx + vw + 4 || b.x + b.pw < cx - 4) continue;
      const fh = b.fh || (b.fh = b.def.f * 12 + b.def.d * 16 + 70);
      if (b.base < cy - 4 || b.base - fh > cy + vh) continue;
      const s = b.spr || (b.spr = HC.art.building(b.def)); b.fh = s.H;
      const top = b.base - s.H;
      /* fade when it hides the player (or whatever the camera follows) */
      const hide = focus && focus.y < b.base - 2 && focus.x > b.x - 6 && focus.x < b.x + b.pw + 6 && focus.y > top + s.head - 10 - (focus.h || 0);
      b.alpha = b.alpha == null ? 1 : b.alpha + ((hide ? 0.22 : 1) - b.alpha) * 0.2;
      const it = R.add(b.base, s.img, b.x, top, b.alpha < 0.98 ? { a: b.alpha } : null);
      const open = world.isOpen(b.def);
      if (night) {
        it.glow = evening ? s.glowA : s.glowB; it.ga = b.alpha;
        const res = b.def.kind === 'apt' || b.def.kind === 'hotel' || b.def.kind === 'motel' || b.def.kind === 'mansion' || b.def.kind === 'house';
        if (open || res || b.def.neon) { const fl = b.def.neon && ((HC.hash(b.tx, Math.floor(t * 7), 3) & 31) === 0) ? 1 : (Math.floor(t * 2.5) & 1 && b.def.style === 'casino' || b.def.style === 'marquee' && Math.floor(t * 2.5) & 1 ? 1 : 0); it.glow2 = s.glowS[fl]; }
        for (const l of s.lights) { if (l.open && !open) continue; R.light(b.x + l.x, top + l.y, l.r, l.c, 0.85 * b.alpha); }
      }
      if (b.openT > 0) { const dw = s.doorW, dh = s.doorH, dx = b.x + s.doorX - dw / 2; R.addFn(b.base + 0.1, (gg, ox, oy) => { gg.fillStyle = '#1d1622'; gg.fillRect(dx - ox, b.base - dh - oy, dw, dh); gg.fillStyle = open ? '#f2c57a' : '#3a3046'; gg.fillRect(dx + 1 - ox, b.base - dh + 1 - oy, dw - 2, dh - 1); gg.fillStyle = '#2a2233'; gg.fillRect(dx - ox, b.base - dh - oy, 2, dh); }); }
    }
    /* props + furniture via buckets */
    if (map.ob) {
      const M = 100, bx0 = Math.max(0, (cx - M) >> 6), by0 = Math.max(0, (cy - 40) >> 6), bx1 = Math.min(map.bw - 1, (cx + vw + M) >> 6), by1 = Math.min(map.bh - 1, (cy + vh + M) >> 6);
      for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
        const l = map.ob[by * map.bw + bx];
        for (let i = 0; i < l.length; i++) {
          const ob = l[i]; if (ob.hidden) continue;
          const s = world.resolve(ob, season), d = s.def;
          let fr = 0; const nf = s.frames ? s.frames.length : 1;
          if (ob.frame != null) fr = ob.frame % nf; else if (nf > 1 && (s.fps || d.fps) > 0) fr = Math.floor(t * (s.fps || d.fps) + (ob.x & 7)) % nf;
          const anim = nf > 1 && ((s.fps || d.fps) > 0 || ob.frame != null);
          if (ob.flat && !anim) { if (night && s.glow) { const it = R.add(-1e9, null, 0, 0); it.img = null; it.glow = s.glows ? s.glows[0] : s.glow; it.x = ob.x + ob.dx; it.y = ob.y + ob.dy; it.occ = false; } continue; }
          const img = s.frames ? s.frames[fr] : s.img, x = ob.x + ob.dx, y = ob.y + ob.dy;
          if (x > cx + vw || x + img.width < cx || y > cy + vh || y + img.height < cy) { if (!night || !s.light) continue; }
          let a = 1;
          if (d.tall && focus && focus.y < ob.sy && focus.y > y + 6 && focus.x > x + 4 && focus.x < x + img.width - 4 && img.width > 22) a = 0.45;
          const it = R.add(ob.flat ? -1e8 : ob.sy, img, x, y, a < 1 ? { a } : null);
          if (night) {
            const gl = s.glows && s.glows.length ? s.glows[Math.min(fr, s.glows.length - 1)] : s.glow;
            if (gl) it.glow = gl;
            if (s.light) { const L = s.light; if (ob.src === 'prop') R.light(ob.x + L.x, ob.y + L.y, L.r, L.c, 0.9); else R.light(x + L.x, y + L.y, L.r, L.c, 0.9); }
            if (s.halo) R.light(ob.x + s.halo.x, ob.y + s.halo.y, s.halo.r, s.halo.c, 0.9);
          }
        }
      }
    }
  }
  world.isOpen = function (def, hour) {
    const h = def.hours; if (!h) return true; if (h[0] === 0 && h[1] >= 24) return true;
    hour = hour == null ? HC.time.hour : hour;
    return h[1] > 24 ? hour >= h[0] || hour < h[1] - 24 : hour >= h[0] && hour < h[1];
  };

  R.end = function () {
    const vw = R.vw, vh = R.vh, t = R.t, season = map.outdoor ? HC.time.season : 0;
    /* 1. ground */
    const c0 = Math.floor(cx / CH), c1 = Math.floor((cx + vw) / CH), r0 = Math.floor(cy / CH), r1 = Math.floor((cy + vh) / CH);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (map.pw < vw || map.ph < vh) { g.fillStyle = map.voidCol || '#0d0b16'; g.fillRect(0, 0, vw, vh); }
    for (let cj = r0; cj <= r1; cj++) for (let ci = c0; ci <= c1; ci++) {
      if (ci < 0 || cj < 0 || ci * CH >= map.pw || cj * CH >= map.ph) { g.fillStyle = map.voidCol || '#0d0b16'; g.fillRect(ci * CH - cx, cj * CH - cy, CH, CH); continue; }
      g.drawImage(chunk(ci, cj, season), ci * CH - cx, cj * CH - cy);
    }
    /* animated water */
    if (map.outdoor) {
      const tx0 = Math.max(0, cx >> 4), ty0 = Math.max(0, cy >> 4), tx1 = Math.min(map.W - 1, (cx + vw) >> 4), ty1 = Math.min(map.H - 1, (cy + vh) >> 4);
      const f = Math.floor(t * 3);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const tt = map.tile[ty * map.W + tx]; if (tt === TT.WATER || tt === TT.POOL) g.drawImage(world.waterFx((f + tx * 3 + ty) & 3), tx * 16 - cx, ty * 16 - cy); }
      /* wet sheen + drifting cloud shadows */
      if (env.wet > 0.02) { g.fillStyle = 'rgba(18,22,48,' + (0.3 * env.wet).toFixed(3) + ')'; g.fillRect(0, 0, vw, vh); }
      if (env.cloud > 0.15 && env.nf < 0.8) {
        g.fillStyle = 'rgba(20,20,40,' + (0.12 * env.cloud * (1 - env.nf)).toFixed(3) + ')';
        for (let k = 0; k < 5; k++) { const sx = ((k * 733 + t * 9) % (map.pw + 600)) - 300 - cx, sy = ((k * 517) % map.ph) + Math.sin(t * 0.05 + k) * 40 - cy; if (sx > -260 && sx < vw + 260 && sy > -160 && sy < vh + 160) { ell(g, sx, sy, 190 + k * 20, 70 + k * 9); } }
      }
    }
    /* 2. sprites */
    act.sort((a, b) => a.sy - b.sy);
    for (let i = 0; i < act.length; i++) {
      const it = act[i];
      if (it.fn) { it.fn(g, cx, cy); continue; }
      if (!it.img) continue;
      if (it.a < 1) g.globalAlpha = it.a;
      if (it.flip) { g.save(); g.translate(it.x - cx + it.img.width, it.y - cy); g.scale(-1, 1); g.drawImage(it.img, 0, 0); g.restore(); }
      else g.drawImage(it.img, it.x - cx, it.y - cy);
      if (it.a < 1) g.globalAlpha = 1;
    }
    /* 3. light + emissive */
    const nf = env.nf;
    if (nf > 0.02 || env.amb !== '#ffffff') {
      const lg = Lc.g; lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.fillStyle = env.amb; lg.fillRect(0, 0, vw, vh);
      if (nf > 0.02) {
        lg.globalCompositeOperation = 'lighter';
        for (let i = 0; i < nL; i++) { const l = lights[i], r = Math.max(8, Math.round(l.r / 4) * 4); const sx = l.x - cx - r, sy = l.y - cy - r; if (sx > vw || sy > vh || sx + r * 2 < 0 || sy + r * 2 < 0) continue; lg.globalAlpha = Math.min(1, l.a * nf); lg.drawImage(px.light(r, l.c), sx, sy); }
        lg.globalAlpha = 1; lg.globalCompositeOperation = 'source-over';
      }
      g.globalCompositeOperation = 'multiply'; g.drawImage(Lc, 0, 0); g.globalCompositeOperation = 'source-over';
    }
    if (nf > 0.02) {
      const eg = Ec.g; eg.globalCompositeOperation = 'source-over'; eg.globalAlpha = 1; eg.clearRect(0, 0, vw, vh);
      /* wet-pavement reflections first so everything drawn later occludes them */
      if (env.wet > 0.15 && map.outdoor) {
        const ra = Math.min(0.5, 0.42 * env.wet);
        for (let i = 0; i < act.length; i++) {
          const it = act[i]; if (!it.img || !(it.glow || it.glow2)) continue;
          const h = Math.min(46, it.img.height), by = it.y + it.img.height - cy; if (by < -2 || by > vh + 50) continue;
          eg.globalAlpha = ra * it.ga;
          eg.save(); eg.translate(0, by * 2); eg.scale(1, -1);
          if (it.glow) eg.drawImage(it.glow, 0, it.img.height - h, it.img.width, h, it.x - cx, by - h, it.img.width, h);
          if (it.glow2) eg.drawImage(it.glow2, 0, it.img.height - h, it.img.width, h, it.x - cx, by - h, it.img.width, h);
          eg.restore();
        }
        eg.globalAlpha = ra;
        for (let i = 0; i < nL; i++) { const l = lights[i]; if (l.r > 40 || l.noRef) continue; const s = px.light(8, l.c); eg.drawImage(s, l.x - cx - 4, l.y - cy + 2, 8, 30); }
        eg.globalAlpha = 1;
      }
      for (let i = 0; i < act.length; i++) {
        const it = act[i];
        if (it.img && it.occ) { eg.globalCompositeOperation = 'destination-out'; eg.globalAlpha = it.a; if (it.flip) { eg.save(); eg.translate(it.x - cx + it.img.width, it.y - cy); eg.scale(-1, 1); eg.drawImage(it.img, 0, 0); eg.restore(); } else eg.drawImage(it.img, it.x - cx, it.y - cy); eg.globalCompositeOperation = 'source-over'; }
        if (it.glow) { eg.globalAlpha = it.ga; eg.drawImage(it.glow, it.x - cx, it.y - cy); }
        if (it.glow2) { eg.globalAlpha = it.ga; eg.drawImage(it.glow2, it.x - cx, it.y - cy); }
        if (it.glowFn) { eg.globalAlpha = 1; it.glowFn(eg, cx, cy); }
        eg.globalAlpha = 1;
      }
      g.globalAlpha = Math.min(1, nf * 1.25); g.drawImage(Ec, 0, 0);
      /* bloom */
      const bg = Bc.g; bg.imageSmoothingEnabled = true; bg.clearRect(0, 0, Bc.width, Bc.height); bg.drawImage(Ec, 0, 0, Bc.width, Bc.height);
      g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * nf; g.drawImage(Bc, 0, 0, vw, vh);
      g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    /* 4. weather */
    if (map.outdoor) weatherFx(vw, vh, t);
    /* 5. overlays */
    for (let i = 0; i < overs.length; i++) overs[i](g, cx, cy);
    if (flash > 0) { g.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, flash).toFixed(3) + ')'; g.fillRect(0, 0, vw, vh); flash = Math.max(0, flash - 0.06); }
  };

  function weatherFx(vw, vh, t) {
    if (env.fog > 0.02) {
      const a = env.fog * 0.5; const gr = g.createLinearGradient(0, 0, 0, vh);
      const col = env.nf > 0.5 ? '70,78,110' : '196,204,214';
      gr.addColorStop(0, 'rgba(' + col + ',' + (a * 1.2).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',' + (a * 0.6).toFixed(3) + ')');
      g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
      g.fillStyle = 'rgba(' + col + ',' + (a * 0.35).toFixed(3) + ')';
      for (let k = 0; k < 6; k++) { const fx = ((k * 211 + t * (6 + k)) % (vw + 300)) - 150, fy = (k * 97) % vh; ell(g, fx, fy, 120, 26); }
    }
    if (env.rain > 0.02) {
      const n = Math.floor(env.rain * 260), sp = 420 + env.rain * 260, wind = 60 + env.wind * 160;
      g.fillStyle = env.nf > 0.5 ? 'rgba(170,190,235,0.5)' : 'rgba(205,220,240,0.55)';
      for (let i = 0; i < n; i++) {
        const x = ((HC.hash(i, 1, 7) % (vw + 80)) - 40 + ((t * wind + cx * -0.6) % (vw + 80)) + vw + 80) % (vw + 80) - 40;
        const y = ((HC.hash(i, 2, 7) % vh) + t * (sp + (i % 7) * 30) - cy * 0.6) % vh;
        const yy = (y + vh * 8) % vh; g.fillRect(x, yy, 1, 3); g.fillRect(x + 1, yy + 3, 1, 3);
      }
      /* splashes on the ground */
      g.fillStyle = 'rgba(210,225,245,0.5)';
      for (let i = 0; i < n / 4; i++) { const ph = (t * 3 + i * 0.37) % 1, k = Math.floor(t * 3 + i * 0.37); const x = HC.hash(i, k, 11) % vw, y = HC.hash(i, k, 13) % vh; if (ph < 0.5) { g.fillRect(x - 1, y, 3, 1); } else { g.fillRect(x - 2, y, 1, 1); g.fillRect(x + 2, y, 1, 1); } }
    }
    if (env.snow > 0.02) {
      const n = Math.floor(env.snow * 150); g.fillStyle = 'rgba(244,248,252,0.85)';
      for (let i = 0; i < n; i++) { const x = ((HC.hash(i, 3, 7) % vw) + Math.sin(t * 0.9 + i) * 10 + t * 12 - cx * 0.5) % vw, y = ((HC.hash(i, 4, 7) % vh) + t * (22 + (i % 5) * 7) - cy * 0.5) % vh; g.fillRect((x + vw * 8) % vw, (y + vh * 8) % vh, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    }
  }
})();
