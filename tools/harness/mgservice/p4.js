
  /* ======================================================================
     11. VALET — two-deep bays, colour zones, owners who want their car back now
     ====================================================================== */
  const ZONES = [['A', '#ffb52e'], ['B', '#3fe0e8'], ['C', '#b78cff']], ZCOL = [0, 0, 0, 1, 1, 1, 2, 2];
  const VCOL = [['red', '#d1423f'], ['blue', '#3f74c9'], ['silver', '#c9d0d8'], ['green', '#4f9a52'], ['black', '#2a2440'], ['gold', '#e8b830'], ['white', '#f4efe6'], ['teal', '#2f9c95']];
  const VMAKE = ['Kestrel', 'Hoshi', 'Brusk', 'Volta', 'Aldermoor'];
  MG.def('valet', {
    name: 'Valet stand', help: 'Park arrivals in their colour zone, long stays at the back. Bring cars back before owners lose patience.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, CW = 62, CH = 50, OX = 76, COLS = 8;
      const lot = h('div.mgs-lot', { style: { width: OX * 2 + COLS * CW + 'px', height: CH * 5 + 'px' } }), reqRow = h('div.mgs-reqs');
      ctx.el.appendChild(h('div.xs.mut', ['Click a car, then a bay or the exit · ', kbd('←↑→↓'), ' + ', kbd('Space'), ' · a back bay is only reachable while the bay in front is empty']));
      ctx.el.appendChild(reqRow); ctx.el.appendChild(lot);
      const cellEl = {};
      for (let c = 0; c < COLS; c++) for (const rr of [0, 1, 3, 4]) { const z = ZONES[ZCOL[c]]; cellEl[c + ',' + rr] = h('div.mgs-bay', { 'data-c': c, 'data-r': rr, style: { left: OX + c * CW + 'px', top: rr * CH + 'px', borderColor: px.rgba(z[1], 0.55) }, onclick: () => { cur = { c, r: rr }; clickBay(c, rr); } }, rr === 0 || rr === 4 ? h('span', { style: { color: z[1] } }, z[0]) : null); lot.appendChild(cellEl[c + ',' + rr]); }
      lot.appendChild(h('div.mgs-lane', { style: { left: OX + 'px', top: 2 * CH + 'px', width: COLS * CW + 'px', height: CH + 'px' } }));
      lot.appendChild(h('div.mgs-gate.in', { style: { top: 2 * CH + 'px' }, onclick: () => { cur = { c: -1, r: 2 }; if (queue[0]) select(queue[0]); } }, 'IN'));
      const exitEl = h('div.mgs-gate.out', { style: { top: 2 * CH + 'px', left: OX + COLS * CW + 'px' }, 'data-exit': 1, onclick: () => { cur = { c: COLS, r: 2 }; clickExit(); } }, 'EXIT'); lot.appendChild(exitEl);
      const curEl = h('div.mgs-vcur'); lot.appendChild(curEl);
      let cars = [], queue = [], sel = null, cur = { c: -1, r: 2 }, lock = 0, now = 0, arrT = 1, pts = 0, resolved = 0, nid = r.r(10, 40);
      const at = (c, rr) => cars.find((v) => v.where === 'bay' && v.c === c && v.r === rr);
      const front = (rr) => (rr === 0 ? 1 : rr === 4 ? 3 : null);
      const reach = (c, rr) => !at(c, rr) && (front(rr) == null || !at(c, front(rr)));
      const movable = (v) => v.where === 'queue' ? queue[0] === v : front(v.r) == null || !at(v.c, front(v.r));
      const score = () => ctx.setScore(pts / Math.max(4, resolved));
      function mk(where) {
        const col = pick(r, VCOL), v = { id: nid++, col, make: pick(r, VMAKE), zone: L >= 2 ? r.i(3) : null, stay: r.chance(0.5) ? 'S' : 'L', where, c: 0, r: 0, due: 0, req: null };
        v.el = h('div.mgs-vcar', { 'data-id': v.id, style: { background: col[1], color: px.lum(col[1]) > 0.55 ? '#16121f' : '#f4efe6' }, onclick: (e) => { e.stopPropagation(); clickCar(v); } }, [h('b.num', '#' + v.id), h('i', { style: { background: v.zone == null ? '#6c6585' : ZONES[v.zone][1] } }, (v.zone == null ? '' : ZONES[v.zone][0]) + (v.stay === 'S' ? ' 15m' : ' DAY'))]);
        lot.appendChild(v.el); cars.push(v); return v;
      }
      function place() {
        cars.forEach((v) => {
          let x, y; if (v.where === 'queue') { const i = queue.indexOf(v); x = 6; y = (2 + i) * CH; } else if (v.where === 'gone') { x = OX * 2 + COLS * CW + 20; y = 2 * CH; } else { x = OX + v.c * CW; y = v.r * CH; }
          v.el.style.transform = 'translate(' + (x + 6) + 'px,' + (y + 8) + 'px)'; v.el.classList.toggle('sel', v === sel); v.el.classList.toggle('req', !!v.req); v.el.classList.toggle('late', !!(v.req && v.req.late));
        });
        const cx = cur.c < 0 ? 0 : cur.c >= COLS ? OX + COLS * CW : OX + cur.c * CW, w = cur.c < 0 || cur.c >= COLS ? OX : CW;
        curEl.style.transform = 'translate(' + cx + 'px,' + cur.r * CH + 'px)'; curEl.style.width = w + 'px';
        reqRow.textContent = ''; reqRow.appendChild(h('span.cap', 'Owners waiting'));
        cars.filter((v) => v.req).forEach((v) => reqRow.appendChild(h('div.mgs-req' + (v.req.late ? '.late' : ''), { 'data-id': v.id }, [h('b.num', '#' + v.id), ' ' + v.col[0] + ' ' + v.make, h('div.bar' + (v.req.late ? '.bad' : '.cy'), h('i', { style: { width: clamp(v.req.pat / v.req.max, 0, 1) * 100 + '%' } }))])));
        if (!cars.some((v) => v.req)) reqRow.appendChild(h('span.xs.dim', 'nobody yet'));
      }
      function select(v) { if (!movable(v)) { pop(lot, 'Blocked in!', 'bad', OX + v.c * CW, v.r * CH); ctx.sfx('error'); return; } sel = v; ctx.sfx('click'); place(); }
      function clickCar(v) { if (lock > 0 || v.where === 'gone') return; if (v.where === 'bay') cur = { c: v.c, r: v.r }; select(v); }
      function clickBay(c, rr) {
        if (lock > 0) return; const o = at(c, rr); if (o) { clickCar(o); return; }
        if (!sel) return; if (!reach(c, rr)) { pop(lot, 'Can’t get in there', 'bad', OX + c * CW, rr * CH); ctx.sfx('error'); return; }
        const v = sel; sel = null; lock = 0.35;
        if (v.where === 'queue') {
          queue.shift(); v.where = 'bay'; resolved++; const okZone = v.zone == null || ZCOL[c] === v.zone;
          pts += okZone ? 1 : 0.4; if (okZone) { ctx.flash('good'); ctx.sfx('good'); } else { ctx.flash('bad'); ctx.sfx('error'); pop(lot, 'Wrong zone', 'bad', OX + c * CW, rr * CH); }
          v.due = now + (v.stay === 'S' ? r.fr(9, 17) : r.fr(28, 50)); ctx.stats.parked = (ctx.stats.parked || 0) + 1;
        } else ctx.sfx('click');
        v.c = c; v.r = rr; score(); place();
      }
      function clickExit() {
        if (lock > 0 || !sel) return; const v = sel;
        if (!v.req) { pop(lot, 'Nobody asked for #' + v.id, 'bad', OX + COLS * CW - 60, 2 * CH); ctx.sfx('error'); return; }
        sel = null; lock = 0.35; v.where = 'gone'; if (v.req.late) pts += 0.3; else { pts += 1; resolved++; } v.req = null;
        ctx.stats.returned = (ctx.stats.returned || 0) + 1; ctx.flash('good'); ctx.sfx('cash'); setTimeout(() => { v.el.remove(); cars = cars.filter((q) => q !== v); }, 400); score(); place();
      }
      ctx.onKey((k) => {
        if (k === 'arrowleft' || k === 'a') cur.c = Math.max(-1, cur.c - 1); else if (k === 'arrowright' || k === 'd') cur.c = Math.min(COLS, cur.c + 1);
        else if (k === 'arrowup' || k === 'w') cur.r = Math.max(0, cur.r - 1); else if (k === 'arrowdown' || k === 's') cur.r = Math.min(4, cur.r + 1);
        else if (k === ' ' || k === 'enter') {
          if (cur.c < 0) { if (queue[0]) select(queue[0]); } else if (cur.c >= COLS) clickExit(); else if (cur.r !== 2) clickBay(cur.c, cur.r);
          return;
        } else return;
        if (cur.c < 0 || cur.c >= COLS) cur.r = 2; place();
      });
      ctx.onTick((dt) => {
        now += dt; if (lock > 0) lock -= dt; let dirty = false;
        arrT -= dt; if (arrT <= 0) {
          arrT = (6.4 - 0.65 * L) * r.fr(0.75, 1.3);
          if (queue.length >= 3) { resolved++; ctx.flash('bad'); ctx.sfx('error'); pop(lot, 'Queue full — drove off!', 'bad', 4, CH); score(); }
          else { const v = mk('queue'); queue.push(v); if (!sel && queue[0] === v) sel = v; dirty = true; ctx.sfx('tick'); }
        }
        for (const v of cars) {
          if (v.where === 'bay' && !v.req && now >= v.due) { v.req = { max: 16 - L, pat: 16 - L, late: false }; dirty = true; ctx.sfx('tick'); }
          if (v.req) { v.req.pat -= dt; if (!v.req.late && v.req.pat <= 0) { v.req.late = true; resolved++; ctx.flash('bad'); ctx.sfx('error'); score(); } dirty = true; }
        }
        if (dirty) place();
      });
      const bays = []; for (let c = 0; c < COLS; c++) for (const rr of [0, 4, 1, 3]) bays.push([c, rr]);
      r.shuffle(bays).filter((b) => L >= 3 || b[1] === 0 || b[1] === 4).slice(0, 2 + 2 * L).forEach((b) => { const v = mk('bay'); v.c = b[0]; v.r = b[1]; v.zone = ZCOL[b[0]]; v.due = r.fr(7, 50); });
      ctx.dbg = { get cars() { return cars; }, get queue() { return queue; }, get sel() { return sel; }, get lock() { return lock; }, at, reach, movable, ZCOL, COLS };
      place();
    }
  });

  /* ======================================================================
     12. SALES — read the customer, pick the fit, land the pitch
     cfg.goods: 'cars' | 'homes' | 'electronics' | 'fashion'     stats.commission 0..1, stats.sales
     ====================================================================== */
  /* tag: [label, stated need, hinted need, product feature, pitch line] */
  const SALES = {
    cars: {
      title: 'Showroom floor', unit: '', price: [14000, 78000],
      names: ['Kestrel Finch', 'Kestrel Merlin', 'Kestrel Osprey', 'Hoshi Pico', 'Hoshi Lumen', 'Brusk Hauler', 'Brusk Boulder', 'Volta Arc', 'Aldermoor Regent', 'Kestrel Sparrow GT'],
      use: [['Family', 'It has to fit the whole family.', 'Three kids and a dog. You do the maths.', 'Seven seats, third row folds flat', 'Let me show you the crash ratings and the third row.'],
        ['Commuter', 'It’s for the daily commute.', 'Forty minutes each way on the Bayline.', 'Sips fuel, parks anywhere', 'This one costs about a coffee a day to run.'],
        ['Work', 'I need it for hauling.', 'I run a landscaping crew out of Rustwater.', 'Tows three tonnes, full-size bed', 'Hitch it up — it will pull your trailer loaded.'],
        ['Weekend', 'It’s a weekend toy.', 'Something for Sunday runs up to Aurelia Heights.', 'Two seats and a loud exhaust', 'Take the hill road with the roof down. You’ll see.']],
      style: [['Sensible', 'Nothing flashy.', 'I don’t need the neighbours talking.', 'Plain trim, five-year warranty', 'Five years of warranty and nothing to go wrong.'],
        ['Sporty', 'I want it to feel quick.', 'My last car bored me to tears.', 'Sport suspension, paddle shift', 'Put your foot down on the on-ramp. Go on.'],
        ['Plush', 'I want real comfort.', 'My back isn’t what it was.', 'Heated leather, hushed cabin', 'Sit in it. Close the door. Hear that? Nothing.'],
        ['Electric', 'I want to go electric.', 'My daughter says petrol is embarrassing.', 'Fully electric, 400 km range', 'Plug it in at home and never visit Solvane again.']]
    },
    homes: {
      title: 'Viewings', unit: '/wk', price: [240, 2600],
      names: ['Saltgate walk-up 3B', 'Strand Tower 14F', 'Tradewinds loft', 'Crown Exchange condo', 'Rustwater conversion', 'Lumen Street flat', 'Harbour Row terrace', 'Aurelia garden flat', 'Cannery Lofts 2A', 'Bayline studio'],
      use: [['Solo', 'It’s just me.', 'Me and one suitcase, honestly.', 'Studio, everything within reach', 'One room, no wasted rent on space you won’t use.'],
        ['Couple', 'It’s for two of us.', 'We keep tripping over each other where we are.', 'One bedroom, two can cook', 'Room for two without a fight over the wardrobe.'],
        ['Family', 'We need room for kids.', 'Two kids and one on the way.', 'Three bedrooms, school on the block', 'The school is a four-minute walk. I timed it.'],
        ['Home office', 'I work from home.', 'My desk is currently an ironing board.', 'Spare room with north light', 'That second room gets light all day — your office.']],
      style: [['Quiet', 'It has to be quiet.', 'I’m on nights. I sleep at noon.', 'Courtyard side, double glazing', 'Stand here a second. You can hear the clock.'],
        ['Lively', 'I want to be in the middle of it.', 'I moved here for the noise.', 'Right above Lumen Street', 'Step outside and you’re already out for the night.'],
        ['View', 'I want a view of the bay.', 'I need to see water or I go strange.', 'Bay-facing balcony', 'Come to the balcony — that’s the whole bay.'],
        ['Character', 'I want a place with history.', 'New builds feel like hotel rooms to me.', '1920s brick, original floors', 'Those are the original cannery floorboards.']]
    },
    electronics: {
      title: 'Tech counter', unit: '', price: [180, 3200],
      names: ['Arcadia Vex', 'Helixr Book 14', 'Helixr Tower X', 'Boomr Stack', 'Okto M2', 'Pingo P1 Max', 'Lumenix 55', 'Boomr Buds', 'Pingo Slate', 'Okto Pocket'],
      use: [['Gaming', 'It’s for gaming.', 'My squad says my frame rate is a crime.', 'Fast panel, big graphics chip', 'It holds 120 frames in everything Arcadia ships.'],
        ['Work', 'It’s for work.', 'Spreadsheets. So many spreadsheets.', 'All-day battery, good keyboard', 'A full shift on one charge, and the keys feel right.'],
        ['Music', 'I mostly care about sound.', 'I have four hundred records.', 'Studio-tuned audio', 'Play something you know well. You’ll hear new parts.'],
        ['Photo', 'It’s for photography.', 'I shoot the harbour at dawn.', 'Big sensor, sharp optics', 'Look at the detail it pulls out of the shadows.']],
      style: [['Budget', 'Cheapest that does the job.', 'I just need it to work, alright?', 'No frills, last year’s model', 'Same guts as the new one for a third less.'],
        ['Premium', 'I want the best one.', 'I buy once and I buy right.', 'Flagship build, metal shell', 'This is the one the reviewers keep for themselves.'],
        ['Portable', 'I need to carry it everywhere.', 'I live out of a backpack.', 'Under a kilo, fits a jacket pocket', 'Pick it up. That’s it. That’s the weight.'],
        ['Simple', 'It has to be dead simple.', 'It’s for my mother. She fears buttons.', 'One button, big text mode', 'One button. She cannot get lost in it.']]
    },
    fashion: {
      title: 'Shop floor', unit: '', price: [40, 2400],
      names: ['Basix overshirt', 'Halfpipe set', 'KRSH bomber', 'Harbor & Thread suit', 'Castellane coat', 'Maison Aurelle gown', 'Stride Aero kit', 'Nightshift two-piece', 'Orsini blazer', 'Sable & Crown tux'],
      use: [['Office', 'Something for the office.', 'New job at the Crown Exchange on Monday.', 'Sharp enough for a boardroom', 'Walk into that meeting in this and they’ll listen.'],
        ['Night out', 'Something for a night out.', 'Friday. The Glow. I need to be seen.', 'Built for low light and loud rooms', 'Under the neon on Lumen Street this is unreal.'],
        ['Training', 'Something to train in.', 'I signed up for the bay 10K, God help me.', 'Breathes, stretches, wicks', 'It moves with you and dries before you’re home.'],
        ['Wedding', 'It’s for a wedding.', 'My sister is finally doing it.', 'Formal cut, photographs well', 'You’ll be in those photos for forty years.']],
      style: [['Classic', 'Keep it classic.', 'I want to wear it in ten years.', 'Timeless cut, navy or charcoal', 'This cut hasn’t dated since your grandfather.'],
        ['Loud', 'I want to stand out.', 'Beige makes me ill.', 'Bold colour, statement print', 'Nobody forgets the person who wore this.'],
        ['Minimal', 'Clean and minimal.', 'No logos. I’m not a billboard.', 'No logos, clean lines', 'No logo anywhere. Just the line of it.'],
        ['Luxe', 'I want real luxury.', 'I want to feel the money.', 'Hand-finished, silk lined', 'Feel that lining. Finished by hand in the atelier.']]
    }
  };
  MG.def('sales', {
    name: 'Selling', help: 'Listen to what they need, show the one that fits, then lead with what matters most to them.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, G = SALES[ctx.cfg.goods] || SALES.cars, nOpt = lv(ctx, [3, 3, 4, 4, 5]);
      const target = ctx.secs / lv(ctx, [9, 10, 11, 12, 12]); let pts = 0, sales = 0, c = null, stage = 'pick';
      ctx.stats.commission = 0; ctx.stats.sales = 0;
      const face = h('div.mgs-cust'), bubble = h('div.mgs-bubble.big'), mood = h('div.mgs-mood'), opts = h('div.mgs-opts');
      ctx.status(G.title + ' — number keys pick, A/B/C pitch.');
      ctx.el.appendChild(h('div.row.top', [h('div.col', { style: { alignItems: 'center', width: '84px' } }, [face, mood]), bubble])); ctx.el.appendChild(opts);
      const money = (n) => HC.money(n) + G.unit, upd = () => { ctx.setScore(pts / target); ctx.stats.commission = clamp(pts / target, 0, 1); ctx.stats.sales = sales; };
      const price = (f) => { const p = G.price[0] * Math.pow(G.price[1] / G.price[0], f); const m = p > 5000 ? 500 : p > 500 ? 50 : 10; return Math.round(p / m) * m; };
      function next() {
        const u = r.i(4), s = r.i(4), budget = price(r.fr(0.3, 0.85)), names = r.shuffle(G.names.slice());
        const o = [{ u, s, p: budget * r.fr(0.82, 0.98), fit: true }, { u, s: (s + r.r(1, 3)) % 4, p: budget * r.fr(0.7, 0.97) }, { u: (u + r.r(1, 3)) % 4, s, p: budget * r.fr(0.7, 0.97) }, { u, s, p: budget * r.fr(1.15, 1.45) }, { u: (u + r.r(1, 3)) % 4, s: (s + r.r(1, 3)) % 4, p: budget * r.fr(0.5, 0.8) }].slice(0, nOpt);
        o.forEach((x, i) => { x.name = names[i]; const m = x.p > 5000 ? 500 : x.p > 500 ? 50 : 10; x.p = Math.max(m, Math.round(x.p / m) * m); if (!x.fit && x.p <= budget && x.u === u && x.s === s) x.p = budget + m * 3; });
        const prio = r.chance(0.5) ? 'u' : 's', hint = (L >= 3 ? 2 : 1), say = (tag) => tag[L >= 4 || (L >= 2 && r.chance(0.5)) ? hint : 1];
        const parts = [say(G.use[u]), say(G.style[s])]; if (prio === 's') parts.reverse();
        const bud = L >= 3 ? pick(r, ['I’ve got about ' + money(budget) + ' to play with.', money(budget) + ' is my ceiling.']) : 'Budget is ' + money(budget) + ', tops.';
        c = { u, s, budget, opts: r.shuffle(o), mood: 3, prio, text: parts[1] + ' ' + bud + ' ' + (L >= 4 ? '' : 'But above all: ') + parts[0], seed: r.i(1e6) };
        stage = 'pick'; draw();
      }
      function drawFace() {
        const R2 = HC.RNG(c.seed), skin = pick(R2, P.skin), hair = pick(R2, P.hair), shirt = pick(R2, [P.red, P.blue, P.teal, P.purple, P.navy, P.green, P.orange]);
        face.textContent = ''; face.appendChild(HC.icon(px.sprite(16, 16, (g) => {
          px.rect(g, 2, 12, 12, 4, shirt); px.rect(g, 6, 10, 4, 3, skin); px.rrect(g, 4, 3, 8, 8, skin, 1); px.rect(g, 3, 2, 10, 3, hair); px.rect(g, 3, 4, 1, 3, hair); px.rect(g, 12, 4, 1, 3, hair);
          px.pix(g, 6, 6, P.ink); px.pix(g, 9, 6, P.ink); const m = c.mood;
          if (m >= 3) { px.rect(g, 6, 8, 4, 1, P.ink); px.pix(g, 5, 7, P.ink); px.pix(g, 10, 7, P.ink); } else if (m === 2) px.rect(g, 6, 8, 4, 1, P.ink); else { px.rect(g, 6, 8, 4, 1, P.ink); px.pix(g, 5, 9, P.ink); px.pix(g, 10, 9, P.ink); px.pix(g, 5, 5, P.ink); px.pix(g, 10, 5, P.ink); }
        }), 5));
        mood.textContent = ''; for (let i = 0; i < 3; i++) mood.appendChild(HC.ui.icon('heart', i < c.mood ? '#ff6464' : '#3a3452', 1));
      }
      function draw() {
        drawFace(); bubble.textContent = '“' + c.text + '”'; opts.textContent = '';
        if (stage === 'pick') {
          opts.className = 'mgs-opts';
          c.opts.forEach((o, i) => opts.appendChild(h('button.mg-tile.mgs-prod' + (o.dead ? '.no' : ''), { disabled: !!o.dead, 'data-i': i, 'data-u': o.u, 'data-s': o.s, 'data-p': o.p, onclick: () => choose(i) }, [h('div.row.sb', [h('b', o.name), kbd(String(i + 1))]), h('div.num.acc', money(o.p)), L <= 2 ? h('div.row', [h('span.pill.cy', G.use[o.u][0]), h('span.pill.vi', G.style[o.s][0])]) : null, h('div.xs.mut', G.use[o.u][3]), h('div.xs.mut', G.style[o.s][3])])));
        } else {
          opts.className = 'mgs-opts pitch';
          c.pitch.forEach((p, i) => opts.appendChild(h('button.mg-tile.mgs-pitch' + (p.dead ? '.no' : ''), { disabled: !!p.dead, 'data-i': i, 'data-q': p.q, onclick: () => pitch(i) }, [kbd('ABC'[i]), ' “' + p.t + '”'])));
        }
      }
      function lose(msg) { c.mood--; ctx.flash('bad'); ctx.sfx('error'); if (c.mood <= 0) { pop(ctx.el, 'Walked out', 'bad'); c = null; setTimeout(() => ctx.timeLeft > 0 && next(), 350); return true; } pop(ctx.el, msg, 'bad'); return false; }
      function choose(i) {
        if (!c || stage !== 'pick') return; const o = c.opts[i]; if (!o || o.dead) return;
        if (o.fit) {
          stage = 'pitch'; const u = c.u, s = c.s, wu = (u + r.r(1, 3)) % 4;
          c.pitch = r.shuffle([{ t: (c.prio === 'u' ? G.use[u] : G.style[s])[4], q: 1 }, { t: (c.prio === 'u' ? G.style[s] : G.use[u])[4], q: 0.6 }, { t: G.use[wu][4], q: 0 }]);
          ctx.sfx('click'); draw();
        } else { o.dead = true; if (!lose(o.p > c.budget ? 'Too dear for me.' : 'That’s not what I asked for.')) draw(); }
      }
      function pitch(i) {
        if (!c || stage !== 'pitch') return; const p = c.pitch[i]; if (!p || p.dead) return;
        if (p.q > 0) { sales++; pts += p.q * (0.7 + 0.1 * c.mood); ctx.flash('good'); ctx.sfx('cash'); pop(ctx.el, p.q >= 1 ? 'Sold — full commission!' : 'Sold', 'good'); upd(); c = null; setTimeout(() => ctx.timeLeft > 0 && next(), 350); }
        else { p.dead = true; if (!lose('…that’s not really my thing.')) draw(); }
      }
      ctx.onKey((k) => { if (/^[1-5]$/.test(k)) choose(+k - 1); else if (k === 'a' || k === 'b' || k === 'c') pitch('abc'.indexOf(k)); });
      ctx.dbg = { get c() { return c; }, get stage() { return stage; } };
      next();
    }
  });

  /* ======================================================================
     13. LOCKPICK — abstract pin-setting. cfg.locks (default 1). stats: noise 0..1, opened, broken
     ====================================================================== */
  MG.def('lockpick', {
    name: 'Lock', help: 'Find the pin that binds, then set it while the pick is in the bright band. Wrong pin drops the lot.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, N = lv(ctx, [3, 4, 5, 5, 6]), locks = ctx.cfg.locks || 1, maxDmg = lv(ctx, [6, 5, 5, 4, 4]), hw = 0.125 - 0.013 * L;
      let pins, order, step, sel = 0, t = 0, noise = 0, dmg = 0, done = 0, over = false;
      ctx.stats.noise = 0; ctx.stats.opened = false; ctx.stats.broken = false;
      const row = h('div.mgs-pins'), info = h('div.row.sb'), nb = h('i'), db = h('div.row', { style: { gap: '3px' } });
      ctx.el.appendChild(h('div.xs.mut', [kbd('←'), kbd('→'), ' choose pin · ', kbd('Space'), ' set · the binding pin trembles under tension']));
      ctx.el.appendChild(row); ctx.el.appendChild(h('div.row', [h('span.cap', 'Noise'), h('div.bar.bad.grow', nb), h('span.cap', 'Pick'), db, h('button.btn.pri', { 'data-act': 'set', onclick: () => set() }, ['Set ', kbd('Space')])])); ctx.el.appendChild(info);
      function fresh() {
        pins = []; order = r.shuffle([...Array(N).keys()]); step = 0; row.textContent = '';
        for (let i = 0; i < N; i++) { const p = { z: r.fr(0.2, 0.8), sp: r.fr(0.9, 1.5) + L * 0.14, ph: r.fr(0, 6), set: false }; p.mark = h('b'); p.el = h('div.mgs-pin', { 'data-i': i, onclick: () => { if (sel === i) set(); else { sel = i; draw(); } } }, [h('i.zone', { style: { top: (p.z - hw) * 100 + '%', height: hw * 200 + '%' } }), p.mark, h('span.num', String(i + 1))]); pins.push(p); row.appendChild(p.el); }
        draw();
      }
      const posOf = (p) => 0.5 + 0.5 * Math.sin(p.ph + t * p.sp * 2.2);
      function draw() {
        pins.forEach((p, i) => { p.el.classList.toggle('sel', i === sel); p.el.classList.toggle('set', p.set); p.el.classList.toggle('bind', i === sel && !p.set && order[step] === i); });
        nb.style.width = noise * 100 + '%'; db.textContent = ''; for (let i = 0; i < maxDmg; i++) db.appendChild(h('span.mgs-dmg' + (i < maxDmg - dmg ? '' : '.gone')));
        info.textContent = ''; info.appendChild(h('span.xs.mut', 'Lock ' + Math.min(done + 1, locks) + ' of ' + locks + ' · ' + step + '/' + N + ' pins set'));
        if (!over) ctx.setScore(((done + step / N) / locks) * 0.5);
      }
      function hurt(n) { noise = clamp(noise + n, 0, 1); dmg++; ctx.stats.noise = noise; ctx.flash('bad'); ctx.sfx('error'); if (dmg >= maxDmg) { over = true; ctx.stats.broken = true; pop(ctx.el, 'Pick snapped!', 'bad'); const sc = ((done + step / N) / locks) * 0.15; setTimeout(() => ctx.finish(sc), 500); } }
      function set() {
        if (over) return; const p = pins[sel]; if (p.set) return;
        if (order[step] !== sel) { pins.forEach((q) => { q.set = false; }); step = 0; hurt(0.16); pop(ctx.el, 'Pins dropped', 'bad'); draw(); return; }
        if (Math.abs(posOf(p) - p.z) > hw) { hurt(0.1); pop(ctx.el, 'Slipped', 'bad'); draw(); return; }
        p.set = true; step++; ctx.sfx('click'); ctx.flash('good');
        if (step >= N) { done++; ctx.sfx('unlock'); if (done >= locks) { over = true; ctx.stats.opened = true; pop(ctx.el, 'Open', 'good'); const sc = clamp(1 - 0.45 * noise, 0.3, 1); draw(); setTimeout(() => ctx.finish(sc), 500); return; } fresh(); }
        draw();
      }
      ctx.onKey((k) => { if (k === 'arrowleft' || k === 'a') { sel = (sel + N - 1) % N; draw(); } else if (k === 'arrowright' || k === 'd') { sel = (sel + 1) % N; draw(); } else if (/^[1-9]$/.test(k) && +k <= N) { sel = +k - 1; draw(); } else if (k === ' ' || k === 'arrowup' || k === 'enter') set(); });
      ctx.onTick((dt) => { t += dt; pins.forEach((p, i) => { if (p.set) p.mark.style.top = p.z * 100 + '%'; else if (i === sel) p.mark.style.top = posOf(p) * 100 + '%'; else p.mark.style.top = '96%'; }); });
      ctx.dbg = { get pins() { return pins; }, get order() { return order; }, get step() { return step; }, get sel() { return sel; }, posOf, hw, get over() { return over; } };
      fresh();
    }
  });

  /* ======================================================================
     14. SAFECRACK — feel for the numbers. stats: noise 0..1, opened
     ====================================================================== */
  MG.def('safecrack', {
    name: 'Safe', help: 'Turn the dial the way the plate says and watch the contact meter. Lock each number in when it peaks.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, M = 60, n = L >= 4 ? 4 : 3, range = lv(ctx, [12, 10, 9, 8, 7]);
      const tg = []; for (let i = 0; i < n; i++) { let v; do { v = r.i(M); } while (tg.some((q) => Math.abs(q - v) < 6)); tg.push(v); }
      let v = r.i(M), idx = 0, lastDir = 0, noise = 0, over = false, scr = 0, clicked = false;
      ctx.stats.noise = 0; ctx.stats.opened = false;
      const cv = h('canvas.mgs-cv', { width: 300, height: 300, style: { width: '300px', height: '300px' } }), g = cv.getContext('2d');
      const meter = h('div.mgs-meter'), bars = []; for (let i = 0; i < 14; i++) { const b = h('i'); bars.push(b); meter.appendChild(b); }
      const plate = h('div.mgs-plate'), slots = h('div.row'), nb = h('i');
      ctx.el.appendChild(h('div.row.top', [cv, h('div.col.grow', [plate, h('span.cap', 'Contact'), meter, h('span.cap', 'Combination'), slots, h('div.row', [h('span.cap', 'Noise'), h('div.bar.bad.grow', nb)]),
        h('div.row', [h('button.btn', { 'data-k': 'arrowleft', onclick: () => turn(-1) }, ['⟲ ', kbd('←')]), h('button.btn', { 'data-k': 'arrowright', onclick: () => turn(1) }, [kbd('→'), ' ⟳']), h('button.btn.pri', { 'data-act': 'try', onclick: () => tryIt() }, ['Lock in ', kbd('Space')])]),
        h('div.xs.mut', ['Hold ', kbd('Shift'), ' to spin five at a time. The meter only reads while you turn the right way.'])])]));
      const want = () => (idx % 2 === 0 ? 1 : -1), dist = () => { const d = Math.abs(v - tg[idx]) % M; return Math.min(d, M - d); };
      function draw() {
        g.clearRect(0, 0, 300, 300); g.fillStyle = '#29243b'; g.beginPath(); g.arc(150, 150, 146, 0, 6.3); g.fill(); g.fillStyle = '#6d7a8c'; g.beginPath(); g.arc(150, 150, 132, 0, 6.3); g.fill(); g.fillStyle = '#16121f'; g.beginPath(); g.arc(150, 150, 120, 0, 6.3); g.fill();
        g.save(); g.translate(150, 150); g.rotate(-v / M * 6.2832); g.font = '600 13px ui-monospace, monospace'; g.textAlign = 'center';
        for (let i = 0; i < M; i++) { g.save(); g.rotate(i / M * 6.2832); g.fillStyle = i % 5 ? '#6c6585' : '#efe8d8'; g.fillRect(-1, -118, 2, i % 5 ? 8 : 14); if (i % 5 === 0) g.fillText(String(i), 0, -90); g.restore(); }
        g.restore(); g.fillStyle = '#465063'; g.beginPath(); g.arc(150, 150, 54, 0, 6.3); g.fill(); g.fillStyle = '#b8c4d0'; g.beginPath(); g.arc(150, 150, 40, 0, 6.3); g.fill();
        g.fillStyle = '#ffb52e'; g.beginPath(); g.moveTo(150, 34); g.lineTo(142, 12); g.lineTo(158, 12); g.fill();
        g.fillStyle = '#16121f'; g.font = '700 22px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(String(v), 150, 158);
        plate.textContent = over ? 'OPEN' : 'Number ' + (idx + 1) + ' of ' + n + ' — turn ' + (want() > 0 ? 'RIGHT ⟳' : 'LEFT ⟲'); plate.dataset.want = want();
        const live = lastDir === want() && scr <= 0, s = live ? clamp(1 - dist() / range, 0, 1) : 0, jit = L >= 4 ? (Math.random() - 0.5) * 0.16 : 0, lit = Math.round(clamp(s + (s > 0 && s < 1 ? jit : 0), 0, 1) * 14);
        bars.forEach((b, i) => { b.className = i < lit ? (lit >= 14 ? 'pk' : 'on') : ''; }); meter.dataset.s = s.toFixed(2);
        slots.textContent = ''; for (let i = 0; i < n; i++) slots.appendChild(h('span.mgs-slot.num' + (i < idx ? '.ok' : i === idx ? '.cur' : ''), i < idx ? String(tg[i]) : '••'));
        nb.style.width = noise * 100 + '%';
      }
      function turn(d, big) {
        if (over) return; v = ((v + d * (big ? 5 : 1)) % M + M) % M; lastDir = d; ctx.sfx('tick');
        if (dist() === 0 && d === want()) { if (!clicked) { clicked = true; ctx.sfx('click'); } } else clicked = false;
        draw();
      }
      function tryIt() {
        if (over) return;
        if (dist() === 0 && lastDir === want()) {
          idx++; ctx.flash('good'); ctx.sfx('unlock'); lastDir = 0;
          if (idx >= n) { over = true; ctx.stats.opened = true; pop(ctx.el, 'Bolt thrown', 'good'); draw(); const sc = clamp(1 - 0.45 * noise, 0.3, 1); setTimeout(() => ctx.finish(sc), 500); return; }
          ctx.setScore(idx / n * 0.5);
        } else { noise = clamp(noise + 0.2, 0, 1); ctx.stats.noise = noise; scr = 0.6; ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, 'Clunk', 'bad'); }
        draw();
      }
      ctx.onKey((k, ev) => { if (k === 'arrowleft' || k === 'a') turn(-1, ev.shiftKey); else if (k === 'arrowright' || k === 'd') turn(1, ev.shiftKey); else if (k === ' ' || k === 'enter') tryIt(); });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); turn(e.deltaY > 0 ? 1 : -1); }, { passive: false });
      cv.addEventListener('mousedown', (e) => { const b = cv.getBoundingClientRect(); turn(e.clientX - b.left > b.width / 2 ? 1 : -1, e.shiftKey); });
      ctx.onTick((dt) => { if (scr > 0) { scr -= dt; if (scr <= 0) draw(); } else if (L >= 4) draw(); });
      ctx.dbg = { tg, get v() { return v; }, get idx() { return idx; }, want, dist, get over() { return over; }, M };
      draw();
    }
  });

  /* ======================================================================
     15. HOTWIRE — copy the spark order, bridge the matching pair. stats: alarm, started
     ====================================================================== */
  const WIRES = [['red', '#ff4444'], ['amber', '#ffb52e'], ['lime', '#b6ff3d'], ['cyan', '#3ff0ff'], ['violet', '#b05cff'], ['pink', '#ff4fa3'], ['white', '#f4efe6']];
  MG.def('hotwire', {
    name: 'Ignition', help: 'Watch the order the leads spark, repeat it, then bridge the two leads that match the tag.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 4 + Math.ceil(L / 2), stages = L >= 3 ? 3 : 2, strikesMax = L >= 4 ? 1 : 2;
      let stage = 0, kind = 'seq', seq = [], inp = 0, showing = true, showT = 0.7, showI = -1, strikes = 0, over = false, pair = null, picked = [];
      ctx.stats.alarm = false; ctx.stats.started = false;
      const title = h('div.h2'), loom = h('div.mgs-loom'), tagEl = h('div.row'), st = h('div.row');
      ctx.el.appendChild(h('div.row.sb', [title, st])); ctx.el.appendChild(tagEl); ctx.el.appendChild(loom);
      ctx.el.appendChild(h('div.xs.mut', ['Number keys ', kbd('1'), '–', kbd(String(W)), ' touch a lead · ', kbd('R'), ' replays the order']));
      let leads = [];
      function build() {
        loom.textContent = ''; leads = [];
        for (let i = 0; i < W; i++) { const w = { col: WIRES[i], stripes: kind === 'pair' ? pair.leads[i] : 0 }; w.el = h('button.mgs-wire', { 'data-i': i, 'data-stripes': w.stripes, style: { '--wc': w.col[1] }, onclick: () => touch(i) }, [h('i', Array.from({ length: w.stripes }, () => h('em'))), kbd(String(i + 1))]); leads.push(w); loom.appendChild(w.el); }
      }
      function begin() {
        kind = stage === 1 ? 'pair' : 'seq'; inp = 0; picked = [];
        if (kind === 'seq') { const len = 3 + Math.ceil(L / 2) + (stage === 2 ? 1 : 0); seq = []; for (let i = 0; i < len; i++) { let w; do { w = r.i(W); } while (w === seq[i - 1]); seq.push(w); } showing = true; showI = -1; showT = 0.6; title.textContent = 'Stage ' + (stage + 1) + '/' + stages + ' — watch the spark order'; tagEl.textContent = ''; }
        else { const leadsS = []; for (let i = 0; i < W; i++) leadsS.push(r.r(1, 3)); const a = r.i(W); let b; do { b = r.i(W); } while (b === a); const s = r.r(1, 3); leadsS[a] = s; leadsS[b] = s; for (let i = 0; i < W; i++) if (i !== a && i !== b && leadsS[i] === s) leadsS[i] = (s % 3) + 1;
          /* guarantee uniqueness of the pair: only a and b carry s stripes */
          pair = { a, b, s, leads: leadsS }; title.textContent = 'Stage ' + (stage + 1) + '/' + stages + ' — bridge the matching pair'; tagEl.textContent = ''; tagEl.appendChild(h('span.cap', 'Tag says')); tagEl.appendChild(h('span.mgs-tag', { 'data-s': s }, [h('i', Array.from({ length: s }, () => h('em'))), ' two leads with ' + s + (s === 1 ? ' band' : ' bands')])); showing = false; }
        build(); drawSt();
      }
      function drawSt() { st.textContent = ''; for (let i = 0; i < strikesMax; i++) st.appendChild(h('span.mgs-dmg' + (i < strikesMax - strikes ? '' : '.gone'))); ctx.setScore(over ? ctx.score : stage / stages * 0.4); }
      function fail() {
        strikes++; ctx.flash('bad'); ctx.sfx('error'); drawSt();
        if (strikes >= strikesMax) { over = true; ctx.stats.alarm = true; pop(ctx.el, 'ALARM!', 'bad'); const sc = stage / stages * 0.15; setTimeout(() => ctx.finish(sc), 500); return; }
        pop(ctx.el, 'Spark! Careful…', 'bad'); inp = 0; picked = []; leads.forEach((w) => w.el.classList.remove('on')); if (kind === 'seq') { showing = true; showI = -1; showT = 0.5; }
      }
      function nextStage() {
        stage++; ctx.flash('good'); ctx.sfx('good');
        if (stage >= stages) { over = true; ctx.stats.started = true; pop(ctx.el, 'Engine turns over', 'good'); ctx.sfx('unlock'); const sc = clamp(0.6 + 0.4 * (ctx.timeLeft / ctx.secs) - 0.15 * strikes, 0.3, 1); setTimeout(() => ctx.finish(sc), 500); return; }
        begin();
      }
      function touch(i) {
        if (over || showing || i >= W) return; const w = leads[i]; ctx.sfx('click');
        w.el.classList.remove('zap'); void w.el.offsetWidth; w.el.classList.add('zap');
        if (kind === 'seq') { if (seq[inp] === i) { inp++; if (inp >= seq.length) nextStage(); } else fail(); }
        else { if (picked.includes(i)) return; picked.push(i); w.el.classList.add('on'); if (picked.length === 2) { if (picked.includes(pair.a) && picked.includes(pair.b)) nextStage(); else fail(); } }
      }
      ctx.onKey((k) => { if (/^[1-9]$/.test(k)) touch(+k - 1); else if (k === 'r' && kind === 'seq' && !showing && !over) { showing = true; showI = -1; showT = 0.3; inp = 0; } });
      ctx.onTick((dt) => {
        if (!showing || over) return; showT -= dt; if (showT > 0) return;
        leads.forEach((w) => w.el.classList.remove('lit')); showI++;
        if (showI >= seq.length) { showing = false; title.textContent = 'Stage ' + (stage + 1) + '/' + stages + ' — your turn'; return; }
        const w = leads[seq[showI]]; void w.el.offsetWidth; w.el.classList.add('lit'); ctx.sfx('tick'); showT = Math.max(0.24, 0.62 - L * 0.07);
      });
      ctx.dbg = { get kind() { return kind; }, get seq() { return seq; }, get inp() { return inp; }, get showing() { return showing; }, get pair() { return pair; }, get over() { return over; }, W };
      begin();
    }
  });

  /* ======================================================================
     16. PICKPOCKET — work only while they look away. stats: caught, grabs, loot 0..1
     ====================================================================== */
  MG.def('pickpocket', {
    name: 'Light fingers', help: 'Hold to work the pocket only while their attention is elsewhere. Let go the moment it swings back.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, N = 2 + Math.ceil(L / 2), aw = 0.3 + 0.03 * L, need = 0.75 + 0.1 * L, ITEMS = ['coat button', 'wallet', 'phone', 'watch clasp', 'keys'];
      let a = 0.1, goal = 0.8, pause = 0, pk = 0.5, prog = 0, grabs = 0, susp = 0, peak = 0, holding = false, over = false, sp = 0.3;
      ctx.stats.caught = false; ctx.stats.grabs = 0; ctx.stats.loot = 0;
      const eye = h('div.mgs-eye'), mark = h('div.mgs-pk'), bar = h('div.mgs-att', [eye, mark]), pb = h('i'), sb = h('i'), what = h('b'), fig = h('div.mgs-mark');
      const btn = h('button.btn.pri.big', { 'data-act': 'lift' }, ['Hold to lift ', kbd('Space')]);
      ctx.el.appendChild(h('div.row.top', [fig, h('div.col.grow', [h('div.row.sb', [h('span', ['Working the ', what]), h('span.xs.mut', 'red = where they are looking · the notch is your hand')]), bar, h('div.row', [h('span.cap', 'Lift'), h('div.bar.good.grow', pb)]), h('div.row', [h('span.cap', 'Suspicion'), h('div.bar.bad.grow', sb)]), btn])]));
      fig.appendChild(HC.icon(px.sprite(16, 24, (g) => { px.ellipse(g, 8, 23, 6, 1, 'rgba(0,0,0,.4)'); px.rect(g, 4, 9, 8, 9, P.navy); px.rect(g, 5, 18, 2, 5, P.ink); px.rect(g, 9, 18, 2, 5, P.ink); px.rrect(g, 5, 2, 6, 7, P.skin[1], 1); px.rect(g, 5, 1, 6, 3, P.hair[2]); px.rect(g, 10, 12, 3, 3, P.brown); })), 6); const head = h('i.look'); fig.appendChild(head);
      function target() { pk = r.fr(0.15, 0.85); mark.style.left = pk * 100 + '%'; what.textContent = ITEMS[grabs % ITEMS.length]; prog = 0; }
      const covered = () => Math.abs(a - pk) < aw / 2, near = () => Math.abs(a - pk) < aw / 2 + 0.07;
      function setHold(v) { if (over) return; holding = v; btn.classList.toggle('on', v); }
      const kd = (k) => { if (k === ' ') setHold(true); }, ku = (e) => { if (e.key === ' ') setHold(false); }, mu = () => setHold(false);
      ctx.onKey(kd); window.addEventListener('keyup', ku, true); window.addEventListener('mouseup', mu, true); btn.addEventListener('mousedown', () => setHold(true));
      ctx.onEnd(() => { window.removeEventListener('keyup', ku, true); window.removeEventListener('mouseup', mu, true); });
      ctx.onTick((dt) => {
        if (over) return;
        if (pause > 0) pause -= dt; else { const d = goal - a, stp = sp * dt; if (Math.abs(d) <= stp) { a = goal; goal = r.fr(aw / 2, 1 - aw / 2); if (L >= 2 && r.chance(0.3 + 0.08 * L)) goal = clamp(pk + r.fr(-0.1, 0.1), aw / 2, 1 - aw / 2); pause = r.fr(0.15, 0.9) / (1 + L * 0.12); sp = r.fr(0.26, 0.42) + 0.07 * L; } else a += Math.sign(d) * stp; }
        if (holding) { if (covered()) susp += dt * 2.4; else if (near()) { susp += dt * 0.45; prog += dt / need; } else prog += dt / need; } else susp = Math.max(0, susp - dt * 0.07);
        peak = Math.max(peak, susp);
        if (susp >= 1) { over = true; ctx.stats.caught = true; ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, '“Hey! Thief!”', 'bad'); const sc = grabs / N * 0.25; setTimeout(() => ctx.finish(sc), 500); return; }
        if (prog >= 1) { grabs++; ctx.stats.grabs = grabs; ctx.stats.loot = grabs / N; ctx.flash('good'); ctx.sfx('good'); pop(ctx.el, 'Got the ' + ITEMS[(grabs - 1) % ITEMS.length], 'good'); if (grabs >= N) { over = true; const sc = clamp(1 - 0.4 * peak, 0.4, 1); setTimeout(() => ctx.finish(sc), 500); return; } target(); }
        ctx.setScore((grabs + Math.min(prog, 1) * 0.5) / N * clamp(1 - 0.4 * peak, 0.4, 1) * 0.8);
        eye.style.left = (a - aw / 2) * 100 + '%'; eye.style.width = aw * 100 + '%'; pb.style.width = clamp(prog, 0, 1) * 100 + '%'; sb.style.width = clamp(susp, 0, 1) * 100 + '%';
        head.style.transform = 'translateX(' + Math.round((a - 0.5) * 22) + 'px)'; bar.classList.toggle('hot', holding && covered());
      });
      ctx.dbg = { get a() { return a; }, get pk() { return pk; }, aw, covered, near, get over() { return over; }, get holding() { return holding; } };
      target();
    }
  });
})();
