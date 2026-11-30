
  /* ======================================================================
     7. REPAIR — mechanic's bay: read the complaint, run tests, replace the part
     ====================================================================== */
  const R_TESTS = [['voff', 'Multimeter — battery at rest', '12.6 V'], ['vrun', 'Charging test — engine running', '14.2 V'], ['start', 'Starter draw', '150 A, healthy'], ['fuel', 'Fuel pressure', '45 psi'], ['scan', 'OBD scan', 'No codes stored'], ['spark', 'Spark check', 'Strong blue spark'], ['cool', 'Coolant level', 'Full'], ['temp', 'Temp probe', '88°C, both hoses hot'], ['belt', 'Belt inspection', 'Tight, no cracks'], ['brake', 'Brake inspection', 'Pads 8 mm']];
  const R_PARTS = [['battery', 'Battery'], ['alt', 'Alternator'], ['starter', 'Starter'], ['plugs', 'Spark plugs'], ['pump', 'Fuel pump'], ['inj', 'Injectors'], ['rad', 'Radiator'], ['stat', 'Thermostat'], ['belt', 'Drive belt'], ['pads', 'Brake pads']];
  const R_SIG = {
    battery: { voff: '10.4 V', start: 'No reading — supply too low' }, alt: { voff: '11.8 V', vrun: '12.0 V, not charging', scan: 'P0562 system voltage low' },
    starter: { start: '0 A — dead spot', vrun: 'Engine will not crank' }, plugs: { scan: 'P0300 random misfire', spark: 'Weak orange spark' },
    pump: { fuel: '12 psi', scan: 'P0087 rail pressure low' }, inj: { scan: 'P0172 running rich' },
    rad: { scan: 'P0217 overheat', cool: 'Low — crust on the core', temp: '118°C' }, stat: { scan: 'P0217 overheat', temp: '116°C, upper hose cold' },
    belt: { vrun: '12.9 V, flickering', scan: 'P0562 system voltage low', temp: '101°C, pump slipping', belt: 'Glazed and cracked' }, pads: { brake: 'Pads 1 mm — metal on metal' }
  };
  const R_SAY = [['Turn the key and it just clicks.', ['battery', 'starter'], 1], ['It cranks and cranks but never catches.', ['pump', 'plugs'], 1], ['Died on the Bayline with the battery light on.', ['alt', 'belt'], 1], ['Temperature needle goes straight to red.', ['rad', 'stat', 'belt'], 1], ['Idles rough and stinks of fuel.', ['inj', 'plugs'], 1], ['Gutless and drinking fuel lately.', ['inj', 'pump', 'plugs'], 1], ['Horrible screech. You’ll hear it.', ['belt', 'pads'], 1], ['Headlights go dim at every red light.', ['alt', 'battery', 'belt'], 1],
    ['Check-engine light came on. That’s all I know.', ['plugs', 'inj', 'pump', 'alt', 'rad', 'stat', 'belt'], 3], ['It’s just not right. You’re the mechanic.', ['battery', 'alt', 'starter', 'plugs', 'pump', 'inj', 'rad', 'stat', 'belt', 'pads'], 3]];
  const R_CARS = ['’14 Kestrel Finch', '’09 Hoshi Pico', '’17 Brusk Hauler', '’21 Kestrel Merlin', '’11 Hoshi Lumen', '’19 Brusk Boulder', '’06 Kestrel Sparrow', '’16 Hoshi Lumen', '’12 Brusk Hauler'];
  const R_MANUAL = ['Rest volts under 11 = battery · about 11.8 = something is not charging it', 'Running volts 12.0 flat = alternator · flickering = belt slip', 'P0562 = alternator or belt · P0217 = radiator or thermostat', 'Overheat + low coolant = radiator · cold upper hose = thermostat', 'P0300 + weak spark = plugs · P0172 = injectors · P0087 / low psi = pump', 'No codes at all? Think battery, starter or brakes'];
  const QW = 'qwertyuiop';
  MG.def('repair', {
    name: 'Service bay', help: 'Read the complaint, spend your tests wisely, then replace the faulty part.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, S = scorer(ctx, ctx.secs / lv(ctx, [10, 10, 11, 12, 12]));
      let car = null, busy = 0, busyDur = 1, after = null, cars = 0;
      const card = h('div.mgs-car'), log = h('div.mgs-log'), prog = h('i');
      const tBtns = R_TESTS.map((t, i) => h('button.mg-tile.mgs-rb', { 'data-test': t[0], onclick: () => test(i) }, [kbd(String((i + 1) % 10)), ' ' + t[1]]));
      const pBtns = R_PARTS.map((p, i) => h('button.mg-tile.mgs-rb', { 'data-part': p[0], onclick: () => replace(i) }, [kbd(QW[i].toUpperCase()), ' ' + p[1]]));
      ctx.el.appendChild(h('div.mgs-repair', [
        h('div.col', [card, h('span.cap', 'Readings'), log, h('div.bar.cy', prog)]),
        h('div.col', [h('span.cap', 'Run a test'), h('div.mgs-rgrid', tBtns)]),
        h('div.col', [h('span.cap', 'Replace a part'), h('div.mgs-rgrid', pBtns)])
      ]));
      ctx.el.appendChild(h('div.mgs-manual', [h('span.cap', 'Shop manual'), ...R_MANUAL.map((m) => h('div.xs.mut', m))]));
      function next() {
        const pool = R_SAY.filter((c) => c[2] <= L), c = pick(r, pool), f1 = pick(r, c[1]); let faults = [f1], say = c[0];
        if (L >= 4 && r.chance(0.35)) {
          const f2 = ['plugs', 'inj', 'pump'].includes(f1) && r.chance(0.5) ? pick(r, ['rad', 'stat']) : 'pads';
          if (f2 !== f1) { faults.push(f2); say += ' ' + pick(r, R_SAY.filter((x) => x[2] === 1 && x[1].includes(f2)))[0]; }
        }
        car = { name: pick(r, R_CARS), col: pick(r, [P.red, P.blue, P.silver, P.green, P.amber, P.navy]), faults, fixed: [], say, tests: lv(ctx, [4, 3, 3, 3, 3]) + (faults.length > 1 ? 2 : 0), ran: {} };
        draw(); log.textContent = ''; tBtns.forEach((b) => b.classList.remove('on')); pBtns.forEach((b) => b.classList.remove('ok', 'no'));
      }
      function draw() {
        card.textContent = '';
        card.appendChild(h('div.row', [HC.icon(px.cache('mgs:car' + car.col, () => px.sprite(28, 14, (g) => { px.rrect(g, 1, 6, 26, 6, car.col, 2); px.rrect(g, 7, 1, 13, 6, car.col, 2); px.rect(g, 9, 3, 4, 3, P.glassL); px.rect(g, 14, 3, 4, 3, P.glassL); px.circle(g, 7, 12, 2.5, P.ink); px.circle(g, 21, 12, 2.5, P.ink); px.pix(g, 26, 8, P.yellow); px.pix(g, 1, 8, P.red); })), 3), h('div.col', { style: { gap: '2px' } }, [h('b', car.name), h('span.xs.mut', 'Tests left: ' + car.tests + (car.faults.length > 1 ? ' · two faults' : ''))])]));
        card.appendChild(h('div.mgs-say', '“' + car.say + '”'));
      }
      function start(dur, fn) { busy = busyDur = dur; after = fn; ctx.el.classList.add('mgs-busy'); }
      function test(i) {
        if (busy > 0 || !car) return; const t = R_TESTS[i];
        if (car.ran[t[0]]) return;
        if (car.tests <= 0) { pop(ctx.el, 'No bay time left — make the call', 'bad'); ctx.sfx('error'); return; }
        car.tests--; car.ran[t[0]] = true; tBtns[i].classList.add('on'); ctx.sfx('drill'); draw();
        start(0.7, () => {
          const ab = car.faults.filter((f) => !car.fixed.includes(f) && R_SIG[f][t[0]]).map((f) => R_SIG[f][t[0]]);
          log.appendChild(h('div.kv.xs' + (ab.length ? '.abn' : ''), { 'data-test': t[0], 'data-abn': ab.length ? '1' : '' }, [h('span', t[1].split(' —')[0]), h('span', ab.length ? ab.join(' + ') : t[2])])); log.scrollTop = 1e4;
        });
      }
      function replace(i) {
        if (busy > 0 || !car) return; const p = R_PARTS[i][0]; ctx.sfx('drill');
        start(1.2, () => {
          if (car.faults.includes(p) && !car.fixed.includes(p)) {
            car.fixed.push(p); pBtns[i].classList.add('ok');
            if (car.fixed.length === car.faults.length) { cars++; ctx.stats.cars = cars; S.hit(1); ctx.sfx('cash'); pop(ctx.el, 'Fixed — next car!', 'good'); car = null; setTimeout(() => { if (ctx.timeLeft > 0) next(); }, 350); }
            else { S.add(0.3); ctx.flash('good'); pop(ctx.el, 'One down — still not right', 'good'); }
          } else { S.miss(0.4); pBtns[i].classList.add('no'); pop(ctx.el, 'That wasn’t it', 'bad'); }
        });
      }
      ctx.onKey((k) => { if (/^[0-9]$/.test(k)) test((+k + 9) % 10); else { const i = QW.indexOf(k); if (i >= 0 && k.length === 1) replace(i); } });
      ctx.onTick((dt) => { if (busy > 0) { busy -= dt; prog.style.width = (1 - Math.max(0, busy) / busyDur) * 100 + '%'; if (busy <= 0) { ctx.el.classList.remove('mgs-busy'); prog.style.width = '0%'; const f = after; after = null; f && f(); } } });
      ctx.dbg = { get car() { return car; }, get busy() { return busy; } };
      next();
    }
  });

  /* ======================================================================
     8. WIRING — rotate the runs so the breaker feeds every outlet, no live loose ends
     ====================================================================== */
  const DIRS = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  MG.def('wiring', {
    name: 'Panel work', help: 'Rotate the cable runs until every outlet is live and no powered end is left hanging.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, dim = lv(ctx, [[4, 3], [5, 3], [5, 4], [6, 4], [7, 5]]), C = dim[0], R = dim[1], N = C * R, CS = 64;
      const cv = h('canvas.mgs-cv', { width: C * CS, height: R * CS, style: { width: C * CS + 'px', height: R * CS + 'px', alignSelf: 'center' } }); const g = cv.getContext('2d');
      ctx.el.appendChild(h('div.xs.mut', ['Click to rotate (right-click: other way) · ', kbd('←↑→↓'), ' move · ', kbd('Space'), ' rotate · ', kbd('Q'), ' back']));
      ctx.el.appendChild(cv);
      const target = ctx.secs / (N * 0.85 + 2);
      let mask, src, leaves, powered, open, cur = 0, solved = 0, init = 0, hold = 0;
      const rot = (m) => ((m << 1) & 15) | (m >> 3);
      function gen() {
        mask = new Array(N).fill(0); src = r.i(N); const seen = new Set([src]), act = [src];
        while (act.length) {
          const i = r.chance(0.6) ? act[act.length - 1] : act[r.i(act.length)], x = i % C, y = (i / C) | 0, opts = [];
          for (const d of DIRS) { const nx = x + d[0], ny = y + d[1], j = ny * C + nx; if (nx >= 0 && ny >= 0 && nx < C && ny < R && !seen.has(j)) opts.push([j, d]); }
          if (!opts.length) { act.splice(act.indexOf(i), 1); continue; }
          const o = pick(r, opts); mask[i] |= o[1][2]; mask[o[0]] |= o[1][3]; seen.add(o[0]); act.push(o[0]);
        }
        leaves = []; for (let i = 0; i < N; i++) if (i !== src && [1, 2, 4, 8].includes(mask[i])) leaves.push(i);
        do { for (let i = 0; i < N; i++) for (let k = r.i(4); k > 0; k--) mask[i] = rot(mask[i]); trace(); } while (isSolved());
        init = leaves.filter((i) => powered[i]).length; cur = src;
      }
      function trace() {
        powered = new Array(N).fill(false); open = new Array(N).fill(0); powered[src] = true; const q = [src];
        while (q.length) {
          const i = q.shift(), x = i % C, y = (i / C) | 0;
          for (const d of DIRS) {
            if (!(mask[i] & d[2])) continue; const nx = x + d[0], ny = y + d[1], j = ny * C + nx;
            if (nx < 0 || ny < 0 || nx >= C || ny >= R || !(mask[j] & d[3])) { open[i] |= d[2]; continue; }
            if (!powered[j]) { powered[j] = true; q.push(j); }
          }
        }
      }
      const isSolved = () => leaves.every((i) => powered[i]) && !open.some((o) => o);
      function upd() {
        const now = leaves.filter((i) => powered[i]).length, prog = clamp((now - init) / Math.max(1, leaves.length - init), 0, 1);
        ctx.setScore((solved + 0.6 * (hold > 0 ? 0 : prog)) / target);
      }
      function turn(i, back) {
        if (hold > 0) return; mask[i] = rot(mask[i]); if (back) { mask[i] = rot(rot(mask[i])); }
        ctx.sfx('click'); trace();
        if (isSolved()) { solved++; ctx.stats.panels = solved; ctx.flash('good'); ctx.sfx('unlock'); pop(ctx.el, 'Panel live!', 'good'); hold = 0.6; }
        upd(); draw();
      }
      function draw() {
        px.rect(g, 0, 0, C * CS, R * CS, '#0d0b16');
        for (let i = 0; i < N; i++) {
          const x = (i % C) * CS, y = ((i / C) | 0) * CS, on = powered[i], col = on ? '#ffb52e' : '#6b5a48', cx = x + CS / 2, cy = y + CS / 2;
          px.rect(g, x + 1, y + 1, CS - 2, CS - 2, '#1e1a2c'); px.frame(g, x + 1, y + 1, CS - 2, CS - 2, i === cur ? '#3fe0e8' : '#29243b');
          if (i === cur) px.frame(g, x + 2, y + 2, CS - 4, CS - 4, '#3fe0e8');
          if (mask[i] & 1) px.rect(g, cx - 4, y + 1, 8, CS / 2, col); if (mask[i] & 4) px.rect(g, cx - 4, cy, 8, CS / 2 - 1, col);
          if (mask[i] & 2) px.rect(g, cx, cy - 4, CS / 2 - 1, 8, col); if (mask[i] & 8) px.rect(g, x + 1, cy - 4, CS / 2, 8, col);
          if (on) { if (mask[i] & 1) px.rect(g, cx - 1, y + 1, 2, CS / 2, '#fff4d6'); if (mask[i] & 4) px.rect(g, cx - 1, cy, 2, CS / 2 - 1, '#fff4d6'); if (mask[i] & 2) px.rect(g, cx, cy - 1, CS / 2 - 1, 2, '#fff4d6'); if (mask[i] & 8) px.rect(g, x + 1, cy - 1, CS / 2, 2, '#fff4d6'); }
          px.rect(g, cx - 6, cy - 6, 12, 12, col);
          for (const d of DIRS) if (open[i] & d[2]) px.rect(g, cx + d[0] * 27 - 4, cy + d[1] * 27 - 4, 8, 8, '#ff4444');
          if (i === src) { px.box(g, cx - 14, cy - 16, 28, 32, '#465063', '#16121f'); px.rect(g, cx - 9, cy - 11, 18, 8, '#16121f'); px.rect(g, cx - 3, cy + 1, 6, 10, '#ff4444'); px.text(g, 'ON', cx - 7, cy - 10, '#b6ff3d', { scale: 2 }); }
          else if (leaves.includes(i)) { px.box(g, cx - 12, cy - 12, 24, 24, on ? '#f4efe6' : '#8d8a84', '#16121f'); px.rect(g, cx - 6, cy - 6, 3, 7, '#16121f'); px.rect(g, cx + 3, cy - 6, 3, 7, '#16121f'); px.rect(g, cx - 2, cy + 4, 4, 4, on ? '#62d68c' : '#16121f'); }
        }
      }
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('mousedown', (e) => { const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * C), y = Math.floor((e.clientY - b.top) / b.height * R); if (x < 0 || y < 0 || x >= C || y >= R) return; cur = y * C + x; turn(cur, e.button === 2 || e.shiftKey); });
      ctx.onKey((k) => {
        const x = cur % C, y = (cur / C) | 0;
        if (k === 'arrowleft' || k === 'a') cur = y * C + (x + C - 1) % C; else if (k === 'arrowright' || k === 'd') cur = y * C + (x + 1) % C;
        else if (k === 'arrowup' || k === 'w') cur = ((y + R - 1) % R) * C + x; else if (k === 'arrowdown' || k === 's') cur = ((y + 1) % R) * C + x;
        else if (k === ' ' || k === 'e' || k === 'enter') { turn(cur, false); return; } else if (k === 'q') { turn(cur, true); return; } else return;
        draw();
      });
      ctx.onTick((dt) => { if (hold > 0) { hold -= dt; if (hold <= 0) { gen(); upd(); draw(); } } });
      ctx.dbg = { get mask() { return mask; }, get src() { return src; }, get cur() { return cur; }, get hold() { return hold; }, C, R, isSolved: () => isSolved(), rot, get powered() { return powered; }, get open() { return open; }, get leaves() { return leaves; } };
      gen(); upd(); draw();
    }
  });

  /* ======================================================================
     9. BUILD — set the beam, nudge it true, drive the rivets
     ====================================================================== */
  MG.def('build', {
    name: 'Steel crew', help: 'Drop the beam on the columns, nudge it true, then drive each rivet in the green.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 716, H = 336, cx = W / 2;
      const cv = h('canvas.mgs-cv', { width: W, height: H }); const g = cv.getContext('2d');
      const hint = h('div.xs.mut');
      ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.row', [h('button.btn.sm', { 'data-k': 'arrowleft', onclick: () => key('arrowleft') }, '◀'), h('button.btn.sm.pri', { 'data-k': ' ', onclick: () => key(' ') }, ['Strike ', kbd('Space')]), h('button.btn.sm', { 'data-k': 'arrowright', onclick: () => key('arrowright') }, '▶'), hint]));
      const S = scorer(ctx, ctx.secs * lv(ctx, [0.72, 0.76, 0.8, 0.84, 0.88]));
      let phase = 'drop', ph = r.fr(0, 6), floor = 0, combo = 0, best = 0, seq = [], si = 0, riv = 0, rivN = 0, m = 0, mdir = 1, zc = 0.5, off = 0, msg = null, shake = 0;
      const A = 170, zoneHW = 0.115 - 0.012 * L;
      const note = (text, col) => { msg = { text, col, a: 0.8 }; };
      function award(q) {           /* q: 1 perfect, 0.6 good, 0 miss */
        if (q <= 0) { combo = 0; S.miss(0.25); note('MISS', P.neonRed); shake = 0.2; return; }
        combo++; best = Math.max(best, combo); ctx.stats.combo = best;
        S.hit(q * (1 + Math.min(combo, 10) * 0.05), true); ctx.sfx(q >= 1 ? 'good' : 'click'); if (q >= 1) ctx.flash('good');
        note(q >= 1 ? 'PERFECT x' + combo : 'GOOD', q >= 1 ? P.neonLime : P.neonAmber);
      }
      function setPhase(p) {
        phase = p;
        if (p === 'drop') { hint.textContent = 'Drop the beam when it lines up with the columns.'; }
        if (p === 'nudge') { const n = 1 + Math.ceil(L / 2) + (floor % 2); seq = []; for (let i = 0; i < n; i++) seq.push(r.chance(0.5) ? 'arrowleft' : 'arrowright'); si = 0; hint.textContent = 'Nudge it true — follow the arrows.'; }
        if (p === 'rivet') { rivN = 2 + Math.ceil(L / 2); riv = 0; zc = r.fr(0.18, 0.82); m = 0; hint.textContent = 'Strike each rivet inside the green.'; }
      }
      function key(k) {
        if (phase === 'drop' && (k === ' ' || k === 'arrowdown')) {
          const err = Math.abs(Math.sin(ph) * A);
          if (err <= 9) { award(1); off = 0; setPhase('nudge'); } else if (err <= 26) { award(0.6); off = Math.sin(ph) * A; setPhase('nudge'); } else award(0);
        } else if (phase === 'nudge' && (k === 'arrowleft' || k === 'arrowright')) {
          if (k === seq[si]) { si++; ctx.sfx('click'); S.add(0.3); off *= 0.4; if (si >= seq.length) { off = 0; setPhase('rivet'); } } else award(0);
        } else if (phase === 'rivet' && k === ' ') {
          const e = Math.abs(m - zc);
          if (e < zoneHW * 0.38) award(1); else if (e < zoneHW) award(0.6); else { award(0); return; }
          ctx.sfx('drill'); riv++; zc = r.fr(0.18, 0.82);
          if (riv >= rivN) { floor++; ctx.stats.floors = floor; ph = r.fr(0, 6); setPhase('drop'); }
        }
      }
      ctx.onKey((k) => key(k));
      cv.addEventListener('mousedown', () => key(' '));
      ctx.onTick((dt) => {
        if (phase === 'drop') ph += dt * (1.5 + 0.32 * L + floor * 0.04);
        if (phase === 'rivet') { m += mdir * dt * (0.85 + 0.2 * L); if (m > 1) { m = 1; mdir = -1; } if (m < 0) { m = 0; mdir = 1; } }
        if (msg) { msg.a -= dt; if (msg.a <= 0) msg = null; } if (shake > 0) shake -= dt;
        draw();
      });
      function draw() {
        const sx = shake > 0 ? Math.round(Math.sin(performance.now() / 20) * 3) : 0;
        px.bands(g, 0, 0, W, H, ['#22305a', '#3b3f7a', '#7a4f8a', '#c9705a', '#e8a05a']);
        for (let i = 0; i < 14; i++) { const bh = 30 + HC.rand01(i, 3, 1) * 70; px.rect(g, i * 54 - 10, H - 46 - bh, 44, bh, '#2a2440'); for (let wy = 0; wy < bh - 8; wy += 9) for (let wx = 5; wx < 38; wx += 9) if (HC.rand01(i, wx, wy) < 0.4) px.rect(g, i * 54 - 10 + wx, H - 42 - bh + wy, 4, 4, '#f6d960'); }
        px.rect(g, 0, H - 46, W, 46, '#3b3a45'); px.rect(g, 0, H - 46, W, 3, '#6d7a8c');
        const baseY = H - 46, fh = 44, show = Math.min(floor, 4);
        for (let f = 0; f <= show; f++) {
          const y = baseY - f * fh;
          px.rect(g, cx - 96 + sx, y - fh, 10, fh, '#a2513d'); px.rect(g, cx + 86 + sx, y - fh, 10, fh, '#a2513d'); px.rect(g, cx - 96 + sx, y - fh, 3, fh, '#d1423f');
          if (f < show) { px.rect(g, cx - 104 + sx, y - fh - 8, 208, 10, '#a2513d'); px.rect(g, cx - 104 + sx, y - fh - 8, 208, 3, '#d1423f'); for (let k = 0; k < 6; k++) px.rect(g, cx - 92 + k * 36 + sx, y - fh - 5, 3, 3, '#f4efe6'); }
        }
        const top = baseY - (show + 1) * fh - 8, bx = cx + (phase === 'drop' ? Math.sin(ph) * A : off), by = phase === 'drop' ? top - 46 : top;
        px.rect(g, 0, 8, W, 6, '#f0b443'); for (let x = 0; x < W; x += 24) px.rect(g, x, 8, 12, 6, '#16121f');
        px.rect(g, Math.round(bx) - 1, 14, 2, by - 14, '#16121f'); px.rect(g, Math.round(bx) - 5, by - 6, 10, 6, '#f0b443');
        px.rect(g, Math.round(bx) - 104, by, 208, 10, '#a2513d'); px.rect(g, Math.round(bx) - 104, by, 208, 3, '#d1423f');
        if (phase === 'drop') { px.rect(g, cx - 104, top, 208, 10, 'rgba(255,255,255,.14)'); px.frame(g, cx - 104, top, 208, 10, 'rgba(255,255,255,.5)'); }
        if (phase === 'rivet') for (let k = 0; k < rivN; k++) px.rect(g, cx - 92 + k * Math.floor(180 / Math.max(1, rivN - 1)) - 1, by + 3, 5, 5, k < riv ? '#f4efe6' : k === riv ? '#3ff0ff' : '#4a3226');
        if (phase === 'nudge') seq.forEach((k, i) => { const x = cx - seq.length * 22 + i * 44, y = top - 44, col = i < si ? '#62d68c' : i === si ? '#ffb52e' : '#6c6585'; px.rect(g, x, y, 36, 30, '#16121f'); px.frame(g, x, y, 36, 30, col); px.text(g, k === 'arrowleft' ? '<' : '>', x + 13, y + 8, col, { scale: 3 }); });
        if (phase === 'rivet') {
          const gx = cx - 220, gw = 440, gy = H - 34;
          px.rect(g, gx - 3, gy - 3, gw + 6, 26, '#16121f'); px.rect(g, gx, gy, gw, 20, '#47202a');
          px.rect(g, gx + Math.round((zc - zoneHW) * gw), gy, Math.round(zoneHW * 2 * gw), 20, '#2f8a55'); px.rect(g, gx + Math.round((zc - zoneHW * 0.38) * gw), gy, Math.round(zoneHW * 0.76 * gw), 20, '#b6ff3d');
          px.rect(g, gx + Math.round(m * gw) - 2, gy - 6, 4, 32, '#f4efe6');
        }
        px.text(g, 'FLOOR ' + (floor + 1), 12, 24, '#f4efe6', { scale: 2, shadow: '#16121f' }); if (combo > 1) px.text(g, 'COMBO ' + combo, 12, 40, P.neonAmber, { scale: 2, shadow: '#16121f' });
        if (msg) px.textC(g, msg.text, cx, 60, msg.col, { scale: 3, shadow: '#16121f' });
      }
      ctx.dbg = { get phase() { return phase; }, get err() { return Math.abs(Math.sin(ph) * A); }, get seq() { return seq; }, get si() { return si; }, get m() { return m; }, get zc() { return zc; }, zoneHW };
      setPhase('drop');
    }
  });

  /* ======================================================================
     10. CCTV — spot the lift on the camera wall
     ====================================================================== */
  MG.def('cctv', {
    name: 'Camera room', help: 'Flag the feed the moment someone pockets stock or works the staff door. False alarms cost you.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 716, H = 378, n = L >= 3 ? 9 : 6, cols = 3, rows = n / 3, fw = Math.floor(W / cols), fh = Math.floor(H / rows);
      const cv = h('canvas.mgs-cv', { width: W, height: H }); const g = cv.getContext('2d'); ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.xs.mut', ['Click a feed or press ', kbd('1'), '–', kbd(String(n)), ' to flag it. Shoppers who look around and tuck stock into a jacket are lifting; a basket is fine.']));
      const D = 3.5 - 0.3 * L, GR = 0.8, AISLE = ['AISLE 2', 'AISLE 5', 'TILLS', 'ELECTRICAL', 'STOCK DOOR', 'ENTRANCE', 'AISLE 9', 'CHILLERS', 'LOADING'];
      const feeds = [];
      for (let i = 0; i < n; i++) {
        const figs = []; for (let k = 0; k < r.r(2, 3); k++) figs.push({ x: r.fr(20, fw - 50), dir: r.chance(0.5) ? 1 : -1, sp: r.fr(16, 30), col: pick(r, ['#9cc4dc', '#8ed6b8', '#c9d0d8', '#73b7e6', '#e3d9c6']), st: 'walk', t: r.fr(1, 5), staff: false });
        if (L >= 4 && r.chance(0.5)) figs.push({ x: r.fr(20, fw - 60), dir: 1, sp: 22, col: '#f0b443', st: 'walk', t: r.fr(2, 6), staff: true });
        feeds.push({ i, figs, inc: null, tag: null, tagT: 0, stat: 0, statT: r.fr(3, 10) });
      }
      let hits = 0, falseA = 0, missed = 0, incT = 2.2, decT = 3.5, lock = 0;
      const score = () => ctx.setScore((hits - 0.5 * falseA) / Math.max(3, hits + missed));
      function begin(f, type) {
        const fig = pick(r, f.figs.filter((q) => q.st === 'walk' && (type === 'staffdoor' ? q.staff : !q.staff))); if (!fig) return false;
        if (type === 'door' || type === 'staffdoor') { fig.st = 'todoor'; fig.goal = type; fig.dir = 1; } else { fig.st = type; fig.t = D; }
        if (type === 'steal') f.inc = { fig, t: 0, flagged: false };
        return true;
      }
      function flag(i) {
        if (lock > 0) return; const f = feeds[i]; if (!f) return;
        if (f.inc && !f.inc.flagged) { f.inc.flagged = true; hits++; f.tag = ['FLAGGED', '#62d68c']; f.tagT = 1.1; f.inc.fig.st = 'caught'; f.inc.fig.t = 1.4; ctx.flash('good'); ctx.sfx('good'); }
        else { falseA++; f.tag = ['FALSE ALARM', '#ff6464']; f.tagT = 0.9; lock = 0.45; ctx.flash('bad'); ctx.sfx('error'); }
        score();
      }
      cv.addEventListener('mousedown', (e) => { const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * cols), y = Math.floor((e.clientY - b.top) / b.height * rows); flag(y * cols + x); });
      ctx.onKey((k) => { if (/^[1-9]$/.test(k)) flag(+k - 1); });
      ctx.onTick((dt) => {
        if (lock > 0) lock -= dt;
        incT -= dt; if (incT <= 0) { const free = feeds.filter((f) => !f.inc); if (free.length && begin(pick(r, free), r.chance(0.3) ? 'door' : 'steal')) incT = (5.2 - 0.55 * L) * r.fr(0.7, 1.3); else incT = 0.5; }
        if (L >= 3) { decT -= dt; if (decT <= 0) { const free = feeds.filter((f) => !f.inc); if (free.length) begin(pick(r, free), L >= 4 && r.chance(0.35) ? 'staffdoor' : 'legit'); decT = (5.5 - 0.5 * L) * r.fr(0.7, 1.3); } }
        for (const f of feeds) {
          if (f.tagT > 0) f.tagT -= dt;
          if (L >= 4) { f.statT -= dt; if (f.statT <= 0) { f.stat = r.fr(0.4, 1.0); f.statT = r.fr(5, 12) / (L - 2); } if (f.stat > 0) f.stat -= dt; }
          for (const q of f.figs) {
            if (q.st === 'walk') { q.x += q.dir * q.sp * dt; if (q.x < 12) q.dir = 1; if (q.x > fw - 52) q.dir = -1; q.t -= dt; if (q.t <= 0) { q.st = 'browse'; q.t = r.fr(0.8, 1.6); } }
            else if (q.st === 'todoor') { q.x += q.sp * 1.6 * dt; if (q.x >= fw - 34) { q.x = fw - 34; q.st = q.goal; q.t = q.goal === 'door' ? D : 1.2; if (q.goal === 'door') f.inc = { fig: q, t: 0, flagged: false }; } }
            else { q.t -= dt; if (q.t <= 0) { const was = q.st; q.st = 'walk'; q.t = r.fr(2, 6); if (was === 'steal' || was === 'door' || was === 'staffdoor') { q.dir = -1; } } }
          }
          if (f.inc) { f.inc.t += dt; if (f.inc.t > D + GR) { if (!f.inc.flagged) { missed++; f.tag = ['MISSED', '#ff6464']; f.tagT = 1.1; ctx.flash('bad'); ctx.sfx('error'); score(); } f.inc = null; } else if (f.inc.flagged && f.inc.fig.st === 'walk') f.inc = null; }
        }
        draw();
      });
      function fig(q, ox, oy, t) {
        const x = Math.round(ox + q.x), y = oy, walk = q.st === 'walk' || q.st === 'todoor', leg = walk ? (Math.floor(t * 6 + q.x * 0.1) & 1) : 0;
        const caught = q.st === 'caught' && (Math.floor(t * 8) & 1), col = caught ? '#ff6464' : q.col, f = q.st === 'steal' ? 1 - q.t / D : q.st === 'legit' ? 1 - q.t / D : 0;
        const look = q.st === 'steal' && f < 0.36 ? ((Math.floor(t * 5) & 1) ? 2 : -2) : 0;
        px.rect(g, x - 3 + (leg ? 1 : 0), y - 10, 3, 10, col); px.rect(g, x + 1 - (leg ? 1 : 0), y - 10, 3, 10, col);
        px.rect(g, x - 4, y - 24, 9, 14, col); if (q.staff) px.rect(g, x - 4, y - 20, 9, 4, '#16121f');
        px.circle(g, x + look, y - 29, 4, col);
        if (!q.staff && (q.st !== 'steal')) { px.frame(g, x + 6, y - 14, 8, 7, col); px.rect(g, x + 5, y - 17, 1, 4, col); }       /* basket */
        if (q.st === 'browse' || ((q.st === 'steal' || q.st === 'legit') && f < 0.72)) px.rect(g, x + 4, y - 30, 2, 9, col);       /* arm up to shelf */
        if (q.st === 'steal' || q.st === 'legit') {
          if (f > 0.36 && f < 0.72) px.rect(g, x + 4, y - 33, 4, 4, '#f6d960');
          else if (f >= 0.72 && f < 0.95) { if (q.st === 'steal') px.rect(g, x - 1, y - 20, 4, 4, '#f6d960'); else px.rect(g, x + 8, y - 13, 4, 4, '#f6d960'); }
        }
        if (q.st === 'door' || q.st === 'staffdoor') px.rect(g, x + 5, y - 20, 7, 2, col);
      }
      function draw() {
        const t = performance.now() / 1000;
        px.rect(g, 0, 0, W, H, '#08070d');
        feeds.forEach((f) => {
          const ox = (f.i % cols) * fw + 3, oy = Math.floor(f.i / cols) * fh + 3, w = fw - 6, hh = fh - 6, fl = oy + hh - 12;
          g.save(); g.beginPath(); g.rect(ox, oy, w, hh); g.clip();
          px.rect(g, ox, oy, w, hh, '#12303a'); px.rect(g, ox, fl, w, 12, '#0e2530');
          if (f.stat > 0) { for (let k = 0; k < 260; k++) px.rect(g, ox + Math.random() * w, oy + Math.random() * hh, 3, 1, Math.random() < 0.5 ? '#9cc4dc' : '#16121f'); }
          else {
            for (let s = 0; s < 3; s++) { const sx = ox + 10 + s * Math.floor((w - 60) / 3), sw = Math.floor((w - 60) / 3) - 8, sy = fl - 62; px.rect(g, sx, sy, sw, 34, '#1b4654'); for (let k = 0; k < sw - 6; k += 7) { px.rect(g, sx + 3 + k, sy + 3, 5, 6, HC.rand01(f.i, s, k) < 0.5 ? '#3c7f8c' : '#2c6470'); px.rect(g, sx + 3 + k, sy + 14, 5, 6, '#2c6470'); px.rect(g, sx + 3 + k, sy + 25, 5, 6, HC.rand01(f.i, k, s) < 0.4 ? '#3c7f8c' : '#24525e'); } }
            const rat = f.figs.some((q) => q.st === 'door') ? Math.round(Math.sin(t * 40)) : 0, openD = f.figs.some((q) => q.st === 'staffdoor');
            px.rect(g, ox + w - 30 + rat, fl - 46, 22, 46, openD ? '#08171c' : '#1b4654'); px.frame(g, ox + w - 30 + rat, fl - 46, 22, 46, '#3c7f8c'); px.rect(g, ox + w - 27 + rat, fl - 24, 3, 3, '#9cc4dc'); px.text(g, 'STAFF', ox + w - 29, fl - 54, '#3c7f8c');
            f.figs.slice().sort((a, b) => a.x - b.x).forEach((q) => fig(q, ox, fl + 2, t));
          }
          for (let y = oy; y < oy + hh; y += 3) px.rect(g, ox, y, w, 1, 'rgba(0,0,0,.22)');
          px.text(g, 'CAM ' + (f.i + 1) + ' ' + AISLE[f.i], ox + 5, oy + 5, '#9cc4dc', { shadow: '#08070d' }); if (Math.floor(t * 1.5) & 1) px.rect(g, ox + w - 9, oy + 5, 4, 4, '#ff4444');
          if (f.tagT > 0) { px.frame(g, ox, oy, w, hh, f.tag[1]); px.frame(g, ox + 1, oy + 1, w - 2, hh - 2, f.tag[1]); px.textC(g, f.tag[0], ox + w / 2, oy + hh / 2 - 5, f.tag[1], { scale: 2, shadow: '#08070d' }); }
          g.restore();
        });
      }
      ctx.dbg = { feeds, get hits() { return hits; }, get missed() { return missed; }, cols, rows, W, H };
    }
  });
