
  /* ======================================================================
     3. SERVE — restaurant floor (canvas). stats.tips = dollars earned in tips.
     ====================================================================== */
  MG.def('serve', {
    name: 'Floor', help: 'Walk to raised hands to take orders, run plates from the pass, collect the bill. Two plates max.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 716, H = 372;
      const cv = h('canvas.mgs-cv', { width: W, height: H }); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.xs.mut', [kbd('WASD'), ' / ', kbd('←↑→↓'), ' walk · or click a table / the pass · service is automatic when you arrive']));
      const xs = [110, 275, 440, 605], ys = [158, 288], n = 3 + L, tables = [];
      for (let i = 0; i < n; i++) tables.push({ id: i + 1, x: xs[i % 4], y: ys[(i / 4) | 0], st: 'empty', t: r.fr(0, 3), pat: 0, max: 1, sat: 0, guests: [] });
      const w = { x: 358, y: 90, tx: null, ty: null, carry: [], face: 1, step: 0 }, held = {}, pass = [];
      let pts = 0, lost = 0, tips = 0, seatT = 0.5, flashT = [];
      ctx.stats.tips = 0;
      const score = () => ctx.setScore(pts / Math.max(6, pts + 3 * lost));
      const say = (t, text, col) => flashT.push({ x: t.x, y: t.y - 44, text, col, a: 1.2 });
      function seat() {
        const free = tables.filter((t) => t.st === 'empty' && t.t <= 0); if (!free.length) return;
        const t = pick(r, free); t.st = 'order'; t.max = t.pat = 16 - L; t.sat = 0;
        t.guests = []; const k = r.r(2, 4); for (let i = 0; i < k; i++) t.guests.push(pick(r, [P.red, P.blue, P.green, P.purple, P.orange, P.teal, P.pink, P.amber]));
        ctx.sfx('tick');
      }
      function leave(t) { lost++; t.st = 'empty'; t.t = 3; say(t, 'LEFT!', P.neonRed); ctx.flash('bad'); ctx.sfx('error'); let i = pass.indexOf(t.id); if (i >= 0) pass.splice(i, 1); i = w.carry.indexOf(t.id); if (i >= 0) w.carry.splice(i, 1); score(); }
      function good(t, text) { pts++; t.sat += t.pat / t.max; say(t, text, P.neonLime); ctx.sfx('good'); score(); }
      function interact() {
        if (w.y < 84 && Math.abs(w.x - 358) < 130) while (w.carry.length < 2 && pass.length) { w.carry.push(pass.shift()); ctx.sfx('click'); }
        for (const t of tables) {
          if (Math.hypot(w.x - t.x, w.y - (t.y + 30)) > 30) continue;
          if (t.st === 'order') { good(t, 'ORDER IN'); t.st = 'cook'; t.t = r.fr(3.2, 5.2); t.max = t.pat = 21 - L * 1.2; }
          else if (t.st === 'food' && w.carry.includes(t.id)) { w.carry.splice(w.carry.indexOf(t.id), 1); good(t, 'ENJOY'); t.st = 'eat'; t.t = r.fr(3, 4.5); }
          else if (t.st === 'pay') {
            const tip = Math.round((2 + L * 0.7) * t.guests.length * 0.5 * clamp((t.sat + t.pat / t.max) / 3 + 0.15, 0.1, 1) * 100) / 100;
            tips += tip; ctx.stats.tips = Math.round(tips * 100) / 100; pts++; say(t, '+$' + tip.toFixed(2), P.neonAmber); ctx.sfx('cash'); ctx.flash('good');
            t.st = 'empty'; t.t = r.fr(2, 4); ctx.stats.tables = (ctx.stats.tables || 0) + 1; score();
          }
        }
      }
      const keymap = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' };
      ctx.onKey((k) => { if (keymap[k]) { held[keymap[k]] = true; w.tx = null; } });
      const ku = (e) => { const m = keymap[e.key.toLowerCase()]; if (m) held[m] = false; };
      window.addEventListener('keyup', ku, true); ctx.onEnd(() => window.removeEventListener('keyup', ku, true));
      cv.addEventListener('mousedown', (e) => {
        const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height;
        const t = tables.find((q) => Math.hypot(q.x - x, q.y - y) < 52);
        if (t) { w.tx = t.x; w.ty = t.y + 32; } else if (y < 70) { w.tx = clamp(x, 250, 466); w.ty = 74; } else { w.tx = x; w.ty = y; }
      });
      ctx.onTick((dt) => {
        seatT -= dt; if (seatT <= 0) { seat(); seatT = (6.8 - L * 0.75) * r.fr(0.7, 1.25); }
        let dx = (held.r ? 1 : 0) - (held.l ? 1 : 0), dy = (held.d ? 1 : 0) - (held.u ? 1 : 0);
        if (!dx && !dy && w.tx != null) { const ex = w.tx - w.x, ey = w.ty - w.y, d = Math.hypot(ex, ey); if (d < 4) w.tx = null; else { dx = ex / d; dy = ey / d; } }
        if (dx || dy) { const m = Math.hypot(dx, dy), sp = 215; w.x = clamp(w.x + dx / m * sp * dt, 14, W - 14); w.y = clamp(w.y + dy / m * sp * dt, 66, H - 10); w.step += dt * 9; if (dx) w.face = dx > 0 ? 1 : -1; }
        for (const t of tables) {
          if (t.st === 'empty') { t.t -= dt; continue; }
          if (t.st === 'eat') { t.t -= dt; if (t.t <= 0) { t.st = 'pay'; t.max = t.pat = 13 - L * 0.9; } continue; }
          if (t.st === 'cook') { t.t -= dt; if (t.t <= 0) { t.st = 'food'; pass.push(t.id); ctx.sfx('tick'); } }
          t.pat -= dt; if (t.pat <= 0) leave(t);
        }
        interact(); draw(dt);
      });
      function draw(dt) {
        for (let y = 0; y < H; y += 24) for (let x = 0; x < W; x += 48) px.rect(g, x + ((y / 24) % 2) * 24 - 24, y, 48, 24, ((x / 48 + y / 24) & 1) ? '#4a3226' : '#523a2c');
        px.rect(g, 0, 0, W, 58, '#2a2440'); px.rect(g, 228, 18, 260, 40, '#6d7a8c'); px.rect(g, 228, 52, 260, 6, '#465063'); px.rect(g, 228, 18, 260, 3, '#b8c4d0');
        px.text(g, 'KITCHEN PASS', 312, 6, P.neonAmber, { scale: 2 });
        pass.forEach((id, i) => { const x = 262 + i * 40; px.ellipse(g, x, 38, 14, 8, '#f4efe6'); px.ellipse(g, x, 37, 8, 4, P.orange); px.text(g, String(id), x - 3, 24, '#16121f', { scale: 2, bold: true }); });
        const ents = tables.map((t) => ({ y: t.y, t })).concat([{ y: w.y - 30, w: 1 }]).sort((a, b) => a.y - b.y);
        for (const e of ents) {
          if (e.w) { drawWaiter(); continue; }
          const t = e.t;
          px.ellipse(g, t.x, t.y + 22, 30, 9, 'rgba(0,0,0,.3)');
          t.guests.forEach((c, i) => { if (t.st === 'empty') return; const a = (i / t.guests.length) * 6.283 + 0.6, gx = t.x + Math.cos(a) * 32, gy = t.y + Math.sin(a) * 16 - 4; px.rect(g, gx - 6, gy, 12, 12, c); px.circle(g, gx, gy - 4, 6, pick(HC.RNG(t.id * 7 + i), P.skin)); });
          px.ellipse(g, t.x, t.y, 28, 18, '#cfc4ad'); px.ellipse(g, t.x, t.y - 3, 28, 18, '#f4efe6');
          px.text(g, String(t.id), t.x - 3, t.y - 8, '#9a968f', { scale: 2, bold: true });
          if (t.st === 'eat' || t.st === 'pay') { px.ellipse(g, t.x - 10, t.y - 2, 7, 4, '#e3d9c6'); px.ellipse(g, t.x + 10, t.y - 4, 7, 4, '#e3d9c6'); if (t.st === 'eat') { px.ellipse(g, t.x - 10, t.y - 3, 4, 2, P.orange); px.ellipse(g, t.x + 10, t.y - 5, 4, 2, P.green); } }
          if (t.st !== 'empty' && t.st !== 'eat') {
            const b = t.st === 'order' ? ['!', P.neonAmber] : t.st === 'cook' ? ['...', '#9c95b3'] : t.st === 'food' ? ['#' + t.id, P.neonCyan] : ['$', P.neonLime];
            const bw = px.textW(b[0], { scale: 2 }) + 10, bob = t.st === 'cook' ? 0 : Math.round(Math.sin(performance.now() / 160 + t.id) * 2);
            px.rect(g, t.x - bw / 2, t.y - 50 + bob, bw, 18, '#16121f'); px.rect(g, t.x - bw / 2 + 1, t.y - 49 + bob, bw - 2, 16, b[1]); px.text(g, b[0], Math.round(t.x - bw / 2 + 5), t.y - 46 + bob, '#16121f', { scale: 2 });
            const f = clamp(t.pat / t.max, 0, 1); px.rect(g, t.x - 20, t.y + 24, 40, 4, '#16121f'); px.rect(g, t.x - 20, t.y + 24, Math.round(40 * f), 4, f > 0.5 ? P.green : f > 0.25 ? P.amber : P.red);
          }
        }
        for (const f of flashT) { f.a -= dt; f.y -= dt * 22; px.text(g, f.text, Math.round(f.x - px.textW(f.text, { scale: 2 }) / 2), Math.round(f.y), f.col, { scale: 2, shadow: '#16121f' }); }
        flashT = flashT.filter((f) => f.a > 0);
      }
      function drawWaiter() {
        const x = Math.round(w.x), y = Math.round(w.y), bob = (Math.floor(w.step) & 1);
        px.ellipse(g, x, y, 10, 4, 'rgba(0,0,0,.35)');
        px.rect(g, x - 6, y - 12 + bob, 5, 12 - bob, '#16121f'); px.rect(g, x + 1, y - 12 - bob + 1, 5, 11 + bob, '#16121f');
        px.rect(g, x - 8, y - 28, 16, 17, '#f4efe6'); px.rect(g, x - 8, y - 28, 5, 17, '#2a2440'); px.rect(g, x + 3, y - 28, 5, 17, '#2a2440'); px.rect(g, x - 1, y - 27, 2, 3, P.red);
        px.circle(g, x, y - 34, 7, P.skin[2]); px.rect(g, x - 7, y - 42, 14, 5, P.hair[1]);
        w.carry.forEach((id, i) => { const cx = x + (i ? 16 : -16), cy = y - 40; px.rect(g, cx - 1, cy, 2, 12, P.skin[2]); px.ellipse(g, cx, cy, 11, 5, '#f4efe6'); px.ellipse(g, cx, cy - 1, 6, 3, P.orange); px.text(g, String(id), cx - 3, cy - 14, P.neonCyan, { scale: 2, shadow: '#16121f' }); });
      }
      ctx.dbg = { tables, w, pass, get lost() { return lost; }, W, H, cv };
    }
  });

  /* ======================================================================
     4. SORT — parcel belt (Longhaul Logistics)
     ====================================================================== */
  const DIST = [['CX', 'Crown Exchange', '#5d86c9'], ['OS', 'Old Saltgate', '#b0603f'], ['GL', 'The Glow', '#e0509c'], ['RW', 'Rustwater', '#8a8478'], ['TW', 'Tradewinds', '#e2a03a'], ['ST', 'The Strand', '#3fb6c2'], ['AH', 'Aurelia Heights', '#e8c95a']];
  MG.def('sort', {
    name: 'Sort line', help: 'Route the lead parcel into its district chute before it runs off the belt.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, BW = 716;
      const chutes = DIST.slice(0, lv(ctx, [3, 4, 5, 6, 7])).map((d, i) => ({ key: String(i + 1), code: d[0], name: d[1], col: d[2] }));
      if (L >= 3) chutes.push({ key: 'f', code: 'FR', name: 'Fragile', col: '#ff6464' });
      if (L >= 4) chutes.push({ key: 'o', code: 'OV', name: 'Oversize', col: '#b78cff' });
      let parcels = [], hits = 0, wrong = 0, missed = 0, gap = 0, nid = 0;
      ctx.status('Longhaul Logistics, Rustwater hub — number keys pick the chute' + (L >= 3 ? '; fragile and oversize parcels have their own lanes.' : '.'));
      const belt = h('div.mgs-conv', h('div.mgs-convend'));
      const row = h('div.mgs-chutes', chutes.map((c) => { c.el = h('button.mg-tile.mgs-chute', { 'data-key': c.key, style: { borderBottomColor: c.col }, onclick: () => route(c.key) }, [kbd(c.key.toUpperCase()), h('b', { style: { color: c.col } }, c.code), h('div.xs.mut', c.name)]); return c.el; }));
      ctx.el.appendChild(belt); ctx.el.appendChild(row);
      const score = () => ctx.setScore((hits - 0.5 * wrong) / Math.max(4, hits + wrong + missed));
      function spawn() {
        const d = r.i(chutes.filter((c) => c.key >= '1' && c.key <= '9').length), frag = L >= 3 && r.chance(0.16), over = !frag && L >= 4 && r.chance(0.14);
        const D = DIST[d], want = frag ? 'f' : over ? 'o' : String(d + 1);
        const p = { id: nid++, x: -70, want, w: over ? 86 : 58 };
        p.el = h('div.mgs-parcel' + (over ? '.over' : ''), { 'data-want': want, style: { width: p.w + 'px' } }, [L <= 3 ? h('i.stripe', { style: { background: D[2] } }) : null, h('b.num', L <= 2 ? D[0] : D[0] + '-' + r.r(100, 999)), L <= 2 ? h('span.xs', D[1]) : null, frag ? h('em', 'FRAGILE') : null, over ? h('em.ov', 'OVERSIZE') : null]);
        belt.appendChild(p.el); parcels.push(p); gap = (150 - L * 9) * r.fr(0.85, 1.35) + (over ? 30 : 0);
      }
      function route(key) {
        const p = parcels[0]; if (!p) return;
        const c = chutes.find((q) => q.key === key); if (!c) return;
        parcels.shift(); const ok = p.want === key;
        if (ok) { hits++; ctx.flash('good'); ctx.sfx('good'); } else { wrong++; ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, 'Mis-sort!', 'bad'); }
        c.el.classList.remove('ok', 'no'); void c.el.offsetWidth; c.el.classList.add(ok ? 'ok' : 'no'); setTimeout(() => c.el.classList.remove('ok', 'no'), 300);
        p.el.classList.add('drop'); setTimeout(() => p.el.remove(), 260); score(); mark();
      }
      const mark = () => parcels.forEach((p, i) => p.el.classList.toggle('lead', i === 0));
      ctx.onKey((k) => route(k));
      ctx.onTick((dt) => {
        const sp = (60 + 13 * L) * (1 + 0.35 * (1 - ctx.timeLeft / ctx.secs)), mv = sp * dt;
        gap -= mv; if (gap <= 0) { spawn(); mark(); }
        for (const p of parcels) { p.x += mv; p.el.style.transform = 'translateX(' + Math.round(p.x) + 'px)'; }
        while (parcels.length && parcels[0].x > BW - 96) { const p = parcels.shift(); missed++; p.el.classList.add('fall'); setTimeout(() => p.el.remove(), 300); ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, 'Off the belt!', 'bad'); score(); mark(); }
      });
      ctx.dbg = { get parcels() { return parcels; }, chutes };
    }
  });

  /* ======================================================================
     5. STOCK — shelf planogram
     ====================================================================== */
  MG.def('stock', {
    name: 'Stocking', help: 'Put each box from the cart into its facing. Fix messy facings. Wrong shelf costs time.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, seen = {};
      const pool = GOODS.grocery.concat(GOODS.discount).filter((g) => (seen[g[0]] ? false : (seen[g[0]] = true)));
      const dims = lv(ctx, [[2, 4], [2, 5], [3, 5], [3, 6], [4, 6]]), S = scorer(ctx, ctx.secs * lv(ctx, [1.15, 1.1, 1.05, 1.0, 0.95]));
      let bay = [], cart = [], cur = { r: 0, c: 0 }, lock = 0, aisle = r.r(3, 9), bays = 0;
      const shelf = h('div.mgs-shelf', { style: { gridTemplateColumns: 'repeat(' + dims[1] + ', 1fr)' } }), hand = h('div.mgs-hand'), title = h('span.cap', '');
      const bin = h('button.btn.sm', { 'data-act': 'toss', onclick: toss }, ['Back stock ', kbd('B')]);
      ctx.el.appendChild(h('div.row.top.grow', [h('div.col.grow', [title, shelf]), h('div.col', { style: { width: '150px' } }, [h('span.cap', 'Cart'), hand, L >= 3 ? bin : null, h('div.xs.mut', [kbd('←↑→↓'), ' move ', kbd('Space'), ' place'])])]));
      function newBay() {
        const ps = r.shuffle(pool.slice()); bay = []; cart = [];
        for (let i = 0; i < dims[0] * dims[1]; i++) { const f = { p: ps[i], need: r.r(1, L >= 3 ? 3 : 2), have: 0, messy: false }; bay.push(f); for (let k = 0; k < f.need; k++) cart.push(f.p); }
        if (L >= 3) for (let k = 0; k < 1 + L; k++) cart.push(Object.assign(ps[dims[0] * dims[1] + k].slice(), { decoy: true }));
        r.shuffle(cart); aisle++; title.textContent = 'Aisle ' + aisle + ' — bay ' + (bays + 1); draw();
      }
      function draw() {
        shelf.textContent = '';
        bay.forEach((f, i) => {
          const slots = []; for (let k = 0; k < f.need; k++) slots.push(h('span' + (k < f.have ? '' : '.ghost'), ic(f.p[1], f.p[2], null, 2)));
          shelf.appendChild(h('button.mgs-face2' + (i === cur.r * dims[1] + cur.c ? '.cur' : '') + (f.messy ? '.messy' : '') + (f.have >= f.need ? '.full' : ''), { 'data-i': i, 'data-name': f.p[0], onclick: () => { cur = { r: (i / dims[1]) | 0, c: i % dims[1] }; place(); } }, [h('div.row', { style: { gap: '2px', justifyContent: 'center' } }, slots), h('div.xs', f.p[0])]));
        });
        hand.textContent = '';
        if (cart[0]) hand.appendChild(h('div.mgs-inhand', { 'data-name': cart[0][0], 'data-decoy': cart[0].decoy ? '1' : '' }, [ic(cart[0][1], cart[0][2], null, 4), h('b.sm', cart[0][0])]));
        hand.appendChild(h('div.row.wrap', { style: { gap: '3px' } }, cart.slice(1, 7).map((p) => ic(p[1], p[2], null, 2))));
        hand.appendChild(h('div.xs.mut', cart.length + ' left'));
      }
      function check() { if (!cart.length && bay.every((f) => f.have >= f.need && !f.messy)) { bays++; ctx.stats.bays = bays; S.hit(1); pop(ctx.el, 'Bay faced up!', 'good'); newBay(); } }
      function wrongMove(msg) { S.miss(0.5); lock = 0.7; pop(ctx.el, msg, 'bad'); }
      function place() {
        if (lock > 0) return; const f = bay[cur.r * dims[1] + cur.c];
        if (f.messy) { f.messy = false; S.add(0.5); ctx.sfx('click'); draw(); check(); return; }
        const p = cart[0]; if (!p) { draw(); return; }
        if (p.decoy || p[0] !== f.p[0] || f.have >= f.need) { wrongMove('Wrong facing!'); draw(); return; }
        f.have++; cart.shift(); S.hit(1, true); ctx.sfx('click');
        if (L >= 2 && r.chance(0.1 + 0.03 * L)) { const o = bay.filter((q) => q.have > 0 && !q.messy && q !== f); if (o.length) pick(r, o).messy = true; }
        draw(); check();
      }
      function toss() { if (lock > 0 || !cart[0]) return; if (cart[0].decoy) { cart.shift(); S.hit(1, true); ctx.sfx('click'); draw(); check(); } else wrongMove('That belongs here!'); }
      ctx.onKey((k) => {
        if (k === 'arrowleft') cur.c = (cur.c + dims[1] - 1) % dims[1]; else if (k === 'arrowright') cur.c = (cur.c + 1) % dims[1];
        else if (k === 'arrowup') cur.r = (cur.r + dims[0] - 1) % dims[0]; else if (k === 'arrowdown') cur.r = (cur.r + 1) % dims[0];
        else if (k === ' ' || k === 'enter') { place(); return; } else if (k === 'b') { toss(); return; } else return;
        draw();
      });
      ctx.onTick((dt) => { if (lock > 0) { lock -= dt; shelf.classList.toggle('locked', lock > 0); } });
      ctx.dbg = { get bay() { return bay; }, get cart() { return cart; }, dims, get lock() { return lock; } };
      newBay();
    }
  });

  /* ======================================================================
     6. CLEAN — janitor rounds
     ====================================================================== */
  Object.assign(SH, {
    puddle(g, c) { px.ellipse(g, 6, 7, 5.5, 3.2, c); px.ellipse(g, 4, 6, 2, 1, px.shade(c, 0.5)); px.pix(g, 9, 4, c); },
    trash(g) { px.circle(g, 4, 7, 3, '#e3d9c6'); px.pix(g, 3, 6, '#9a968f'); px.pix(g, 5, 8, '#9a968f'); px.rrect(g, 7, 4, 4, 6, '#d1423f', 1); px.rect(g, 7, 6, 4, 1, '#f4efe6'); },
    grime(g, c) { px.speckle(g, 1, 2, 10, 9, c, 0.5, 7); px.speckle(g, 3, 4, 6, 5, px.shade(c, -0.4), 0.5, 3); },
    mop(g) { px.line(g, 10, 1, 5, 8, '#a67444'); px.rect(g, 1, 8, 8, 3, '#e3d9c6'); px.rect(g, 2, 9, 1, 2, '#9a968f'); px.rect(g, 5, 9, 1, 2, '#9a968f'); },
    spray(g, c) { px.rect(g, 4, 5, 5, 6, c); px.rect(g, 5, 2, 3, 3, '#2a2440'); px.rect(g, 8, 2, 2, 1, '#2a2440'); px.rect(g, 5, 7, 3, 2, '#f4efe6'); },
    sack(g) { px.rrect(g, 2, 4, 8, 7, '#2a2440', 2); px.rect(g, 5, 2, 2, 2, '#2a2440'); px.pix(g, 4, 6, '#57507a'); }
  });
  const TOOLS = [['Mop', 'mop', '#e3d9c6', 'spills'], ['Bag', 'sack', '#2a2440', 'litter'], ['Spray', 'spray', '#3fb6c2', 'grime']];
  const MESS = [['puddle', '#4a94bf'], ['trash', '#e3d9c6'], ['grime', '#6b4a34']];
  MG.def('clean', {
    name: 'Rounds', help: 'Walk the floor and clear every mess with the right tool before someone complains.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, GW = 14, GH = 7, CS = 48;
      const desk = (x, y) => x % 3 === 1 && y % 2 === 1 && HC.rand01(x, y, seed) < 0.75;
      const seed = r.i(9999), messes = new Map();
      let pos = { x: 0, y: 0 }, tool = 0, busy = 0, path = [], stepT = 0, cleaned = 0, complaints = 0, smears = 0, spawnT = 0;
      const floor = h('div.mgs-floor', { style: { width: GW * CS + 'px', height: GH * CS + 'px' } });
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) floor.appendChild(h('div.mgs-cell' + (desk(x, y) ? '.desk' : ''), { 'data-x': x, 'data-y': y, style: { left: x * CS + 'px', top: y * CS + 'px' }, onclick: () => goTo(x, y) }));
      const jan = h('div.mgs-jan', [HC.icon(px.cache('mgs:jan', () => px.sprite(12, 16, (g) => { px.ellipse(g, 6, 15, 4, 1, 'rgba(0,0,0,.4)'); px.rect(g, 3, 6, 6, 6, '#3f74c9'); px.rect(g, 3, 12, 2, 3, '#2b4a86'); px.rect(g, 7, 12, 2, 3, '#2b4a86'); px.rect(g, 4, 2, 4, 4, P.skin[3]); px.rect(g, 3, 1, 6, 2, '#2b4a86'); px.rect(g, 5, 7, 2, 2, '#f6d960'); })), 3), h('span.tool')]);
      floor.appendChild(jan);
      const toolBtns = TOOLS.map((t, i) => h('button.mg-tile.mgs-tool', { 'data-tool': i, onclick: () => setTool(i) }, [ic(t[1], t[2], null, 2), ' ' + t[0] + ' ', kbd(String(i + 1)), h('span.xs.mut', ' ' + t[3])]));
      ctx.el.appendChild(h('div.row', toolBtns.concat([h('span.xs.mut.grow.right', [kbd('WASD'), ' / click to walk'])])));
      ctx.el.appendChild(floor);
      const score = () => ctx.setScore((cleaned - 0.5 * complaints - 0.25 * smears) / Math.max(5, cleaned + complaints));
      const key = (x, y) => x + ',' + y, ok = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && !desk(x, y);
      function place() { jan.style.transform = 'translate(' + (pos.x * CS + 6) + 'px,' + (pos.y * CS - 6) + 'px)'; }
      function setTool(i) { tool = i; toolBtns.forEach((b, j) => b.classList.toggle('on', j === i)); jan.lastChild.textContent = ''; jan.lastChild.appendChild(ic(TOOLS[i][1], TOOLS[i][2], null, 2)); tryClean(); }
      function addMess(x, y, type) {
        if (!ok(x, y) || messes.has(key(x, y)) || (x === pos.x && y === pos.y)) return;
        const m = { x, y, type, age: 0, late: false, smeared: false }; m.el = h('div.mgs-mess', { 'data-type': type, style: { left: x * CS + 'px', top: y * CS + 'px' } }, ic(MESS[type][0], MESS[type][1], null, 3));
        floor.insertBefore(m.el, jan); messes.set(key(x, y), m);
      }
      function spawn() {
        if (messes.size >= 5 + L) return; const x = r.i(GW), y = r.i(GH), type = r.i(3);
        if (L >= 4 && r.chance(0.35)) { const dx = r.chance(0.5) ? 1 : 0; for (let i = 0; i < 3; i++) addMess(x + dx * i, y + (1 - dx) * i, 2); } else addMess(x, y, type);
      }
      function tryClean() {
        const m = messes.get(key(pos.x, pos.y)); if (!m || busy > 0) return;
        if (m.type === tool) { busy = 0.26; jan.classList.add('scrub'); ctx.sfx(tool === 2 ? 'pour' : 'click'); m.cleaning = true; }
        else if (!m.smeared) { m.smeared = true; smears++; m.el.classList.add('smear'); ctx.flash('bad'); ctx.sfx('error'); pop(floor, 'Wrong tool!', 'bad', pos.x * CS, pos.y * CS - 10); score(); }
      }
      function move(dx, dy) { if (busy > 0) return false; const x = pos.x + dx, y = pos.y + dy; if (!ok(x, y)) return false; pos = { x, y }; place(); tryClean(); return true; }
      function goTo(tx, ty) {
        if (!ok(tx, ty)) return; const prev = new Map([[key(pos.x, pos.y), null]]), q = [[pos.x, pos.y]];
        while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (ok(nx, ny) && !prev.has(key(nx, ny))) { prev.set(key(nx, ny), [x, y]); q.push([nx, ny]); } } }
        path = []; let c = [tx, ty]; if (!prev.has(key(tx, ty))) return; while (prev.get(key(c[0], c[1]))) { path.unshift(c); c = prev.get(key(c[0], c[1])); }
      }
      ctx.onKey((k) => {
        const d = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k];
        if (d) { path = []; move(d[0], d[1]); } else if (k === '1' || k === '2' || k === '3') setTool(+k - 1); else if (k === ' ') tryClean();
      });
      ctx.onTick((dt) => {
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = (2.7 - 0.3 * L) * r.fr(0.7, 1.3); }
        if (busy > 0) { busy -= dt; if (busy <= 0) { jan.classList.remove('scrub'); const m = messes.get(key(pos.x, pos.y)); if (m && m.cleaning) { m.el.remove(); messes.delete(key(pos.x, pos.y)); cleaned++; ctx.stats.cleaned = cleaned; ctx.flash('good'); ctx.sfx('good'); score(); } } }
        else if (path.length) { stepT -= dt; if (stepT <= 0) { const c = path.shift(); stepT = 0.085; if (!move(c[0] - pos.x, c[1] - pos.y)) path = []; } }
        for (const m of messes.values()) { m.age += dt; if (!m.late && m.age > 15 - L) { m.late = true; complaints++; m.el.classList.add('late'); ctx.flash('bad'); ctx.sfx('error'); pop(floor, 'Complaint!', 'bad', m.x * CS, m.y * CS - 10); score(); } }
      });
      ctx.dbg = { messes, get pos() { return pos; }, get tool() { return tool; }, get busy() { return busy; }, ok, GW, GH };
      for (let i = 0; i < 3; i++) spawn(); place(); setTool(0);
    }
  });
