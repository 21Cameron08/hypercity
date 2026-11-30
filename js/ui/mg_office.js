/* HYPERCITY — professional, education and interview minigames.
   Registers with HC.minigames.def(): ledger, code, analyst, loans, legal, triage, manage, trade, dispatch,
   exam, interview, freelance.  Content is generated per run from templates; see each def for cfg options. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, MG = HC.minigames, clamp = HC.clamp;
  const O = (MG._office = {});
  const $ = (n) => HC.money(n);
  const $c = (n) => HC.money(n, 'cents');
  O.$ = $; O.$c = $c;
  O.FIRST = ['Ada', 'Bram', 'Celia', 'Dmitri', 'Esme', 'Farid', 'Greta', 'Hollis', 'Imani', 'Jonah', 'Keiko', 'Lucian', 'Mireille', 'Nico', 'Odalys', 'Pavel', 'Quinn', 'Rosalind', 'Santi', 'Tamsin', 'Ulric', 'Vera', 'Wendell', 'Xiomara', 'Yusuf', 'Zelda', 'Anouk', 'Bashir', 'Cormac', 'Delphine'];
  O.LAST = ['Abara', 'Brindle', 'Castellanos', 'Dufresne', 'Eklund', 'Fairweather', 'Grigoryan', 'Halloran', 'Ibarra', 'Jovanovic', 'Kessler', 'Lindqvist', 'Marchetti', 'Nakamura', 'Okafor', 'Pettigrew', 'Quill', 'Rasmussen', 'Saltmarsh', 'Tanaka', 'Underhill', 'Vasquez', 'Whitlock', 'Yoon', 'Zielinski', 'Ashgrove', 'Bellwether', 'Corrigan', 'Drummond', 'Easton'];
  O.BIZ = ["Kessler's Pawn", 'Drip Theory #4', 'Saltgate Brewing', 'FreshWay Markets', 'Longhaul Logistics', 'Brightgrid Utilities', 'Halcyon Hotels', 'Bun Baron', 'Solvane Energy', 'Pennywise Stores', 'Nordhaus', 'Flatpak', 'VeriCell', 'Verity Metro', 'Lumenix', 'Boomr Audio', 'Tidewater CU', 'Harbor & Thread', 'Marlowe Watch Co', 'Ironworks Consolidated'];
  O.name = (r) => r.pick(O.FIRST) + ' ' + r.pick(O.LAST);
  O.sh = (r, a) => r.shuffle(a.slice());
  O.clear = (el) => { el.textContent = ''; return el; };
  O.corps = () => (HC.data && HC.data.corps) || [{ tk: 'KSTL', name: 'Kestrel Motor Works', sector: 'Automotive', blurb: '' }];
  O.dists = () => Object.values((HC.data && HC.data.districts) || {});

  /* one key dispatcher per game; K.set({key: fn}) replaces the active bindings */
  O.keys = function (ctx) {
    const K = { map: {} };
    ctx.onKey((k, ev) => { const f = K.map[k]; if (f) { ev.preventDefault(); f(ev); } });
    K.set = (m) => { K.map = m || {}; return K; };
    return K;
  };
  /* timers that die with the game */
  O.life = function (ctx) {
    let dead = false; const ts = [];
    ctx.onEnd(() => { dead = true; ts.forEach(clearTimeout); });
    return { get dead() { return dead; }, after(ms, fn) { ts.push(setTimeout(() => { if (!dead) fn(); }, ms)); } };
  };
  /* round scorer: score = sum(points) / max(rounds played, target) */
  O.rounds = function (ctx, target) {
    let sum = 0, n = 0; target = Math.max(1, target);
    ctx.stats.target = target;
    return {
      add(p, quiet) { p = clamp(p, 0, 1); sum += p; n++; ctx.setScore(sum / Math.max(n, target)); ctx.stats.rounds = n; ctx.stats.points = +sum.toFixed(2); if (!quiet) { ctx.flash(p >= 0.6 ? 'good' : 'bad'); ctx.sfx(p >= 0.6 ? 'good' : 'error'); } },
      get n() { return n; }, target
    };
  };
  /* numbered option tiles; cb(i, tile, tiles). Registers number keys (or o.keys) on K. */
  O.opts = function (K, labels, cb, o) {
    o = o || {}; const tiles = []; let locked = false;
    const box = h('div.mgo-opts' + (o.cols ? '.c' + o.cols : ''));
    const fire = (i) => { if (locked || tiles[i].classList.contains('dis')) return; if (!o.multi) locked = true; cb(i, tiles[i], tiles); };
    labels.forEach((lb, i) => {
      const key = (o.keys && o.keys[i]) || String(i + 1);
      const t = h('div.mg-tile.mgo-opt', { onclick: () => fire(i) }, [h('span.kbd', key.toUpperCase()), h('span.grow', lb)]);
      tiles.push(t); box.appendChild(t); K.map[key] = () => fire(i);
    });
    box.tiles = tiles; box.lock = () => { locked = true; };
    return box;
  };
  /* numeric multiple-choice builder with plausible distractors */
  O.num = function (r, q, val, fmt, o) {
    o = o || {}; const dec = o.dec || 0, rd = (v) => +v.toFixed(dec);
    const f = fmt || ((v) => String(v)); val = rd(val);
    const seen = new Set([f(val)]), wr = [], pre = (o.wrong || []).slice();
    let guard = 0;
    while (wr.length < 3 && guard++ < 200) {
      let v = pre.length ? pre.shift() : r.chance(0.5) ? val * r.pick([0.5, 0.75, 0.8, 0.9, 1.1, 1.2, 1.25, 1.5, 2]) : val + r.pick([-1, 1]) * Math.max(Math.pow(10, -dec), Math.abs(val) * r.pick([0.05, 0.1, 0.2, 0.3]));
      v = rd(v); if (o.min != null && v < o.min) continue;
      const s = f(v); if (!seen.has(s)) { seen.add(s); wr.push(s); }
    }
    while (wr.length < 3) { const s = f(rd(val + (wr.length + 1) * Math.pow(10, -dec) * 3)); if (!seen.has(s)) { seen.add(s); wr.push(s); } else wr.push(s + ' '); }
    return { type: 'mc', q, a: [f(val)].concat(wr), ref: o.ref };
  };
  O.mc = (q, a, ref) => ({ type: 'mc', q, a, ref });
  O.ord = (q, seq, ref) => ({ type: 'ord', q, seq, ref });
  O.mat = (q, pairs, ref) => ({ type: 'mat', q, pairs, ref });

  /* render one question into host; done(fraction 0..1) is called after brief feedback.
     q = {type:'mc', q, a:[correct, wrong...]} | {type:'ord', q, seq:[in order]} | {type:'mat', q, pairs:[[l, r]]} (+ ref) */
  O.ask = function (ctx, K, life, host, q, done, wait) {
    const r = ctx.rng; wait = wait == null ? 650 : wait; K.set({});
    O.clear(host);
    if (q.ref) host.appendChild(h('div.mgo-ref', q.ref));
    host.appendChild(h('div.mgo-q', q.q));
    const note = h('div.mgo-note', q.type === 'ord' ? 'Pick the lines in order. Backspace undoes.' : q.type === 'mat' ? 'Match each highlighted item.' : '');
    if (q.type === 'mc') {
      const order = O.sh(r, q.a.map((t, i) => i));
      const box = O.opts(K, order.map((i) => q.a[i]), (i, tile, tiles) => {
        const ok = order[i] === 0; tile.classList.add(ok ? 'ok' : 'no'); tiles[order.indexOf(0)].classList.add('ok');
        life.after(wait, () => done(ok ? 1 : 0));
      }, { cols: q.a.some((t) => String(t).length > 34) ? 1 : 2 });
      host.appendChild(box);
    } else if (q.type === 'ord') {
      const order = O.sh(r, q.seq.map((t, i) => i)); if (order.every((v, i) => v === i) && order.length > 1) order.reverse();
      const picked = [];
      const box = O.opts(K, order.map((i) => q.seq[i]), (i, tile, tiles) => {
        if (picked.includes(i)) return;
        picked.push(i); tile.classList.add('on'); tile.insertBefore(h('span.mgo-seq', picked.length), tile.children[1]);
        if (picked.length === order.length) {
          box.lock(); let good = 0; picked.forEach((pi, pos) => { const ok = order[pi] === pos; if (ok) good++; tiles[pi].classList.remove('on'); tiles[pi].classList.add(ok ? 'ok' : 'no'); });
          const full = good === order.length; life.after(wait + 150, () => done(full ? 1 : (good / order.length) * 0.5));
        }
      }, { cols: 1, multi: true });
      K.map.backspace = () => { const i = picked.pop(); if (i == null) return; const t = box.tiles[i]; t.classList.remove('on'); const s = t.querySelector('.mgo-seq'); if (s) s.remove(); };
      host.appendChild(box);
    } else {
      const n = q.pairs.length, rights = O.sh(r, q.pairs.map((p, i) => i)); let cur = 0, good = 0;
      const lefts = q.pairs.map((p) => h('div.mg-tile.mgo-opt', p[0]));
      const box = O.opts(K, rights.map((i) => q.pairs[i][1]), (i, tile) => {
        const ok = rights[i] === cur; if (ok) good++;
        tile.classList.add('dis'); lefts[cur].classList.remove('on'); lefts[cur].classList.add(ok ? 'ok' : 'no'); lefts[cur].appendChild(h('span.xs.mut', ' → ' + q.pairs[rights[i]][1]));
        cur++; if (cur < n) lefts[cur].classList.add('on'); else { box.lock(); life.after(wait + 150, () => done(good === n ? 1 : (good / n) * 0.6)); }
      }, { cols: 1, multi: true });
      lefts[0].classList.add('on');
      host.appendChild(h('div.mgo-cols', [h('div.mgo-opts.c1.grow', lefts), h('div.grow', box)]));
    }
    host.appendChild(note);
  };

  /* ====================================================================== 1. LEDGER (accountant)
     cfg: { level, secs, firm }  — reconcile statement vs ledger; L3+ categorise expenses; L4+ quarterly tax. */
  const EXPENSES = [['Brightgrid Utilities', 'Utilities'], ['VeriCell business line', 'Utilities'], ['Havenrow — office lease', 'Rent'], ['Spire Property Trust — floor 12', 'Rent'], ['Staff wages, week 3', 'Payroll'], ['Contractor: night cleaner', 'Payroll'], ['Flatpak — desk chairs', 'Supplies'], ['Pennywise — printer paper', 'Supplies'], ['Verity Metro passes', 'Travel'], ['Solvane fuel card', 'Travel'], ['Halcyon Hotels — client visit', 'Travel'], ['VNN 6 ad slot', 'Marketing'], ['Verity Ledger classified', 'Marketing'], ['Drip Theory — client meeting', 'Meals'], ['Bun Baron — team lunch', 'Meals'], ['Temp agency — receptionist', 'Payroll'], ['Lumenix — lobby screen bulbs', 'Supplies'], ['Taxi to Crown Exchange', 'Travel']];
  const CATS = ['Payroll', 'Rent', 'Utilities', 'Supplies', 'Travel', 'Marketing', 'Meals'];
  MG.def('ledger', {
    name: 'Reconciliation', help: 'Flag every line where the ledger and the bank statement disagree, then submit.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el;
      const R = O.rounds(ctx, Math.round(ctx.secs / (24 + L * 2)));
      let phase = 0;
      const next = () => { const kinds = ['rec']; if (L >= 3) kinds.push('cat'); if (L >= 4) kinds.push('tax'); ({ rec, cat, tax })[kinds[phase++ % kinds.length]](); };
      function rec() {
        ctx.status('Statement vs ledger: flag amounts that differ, duplicate ledger entries, and statement lines missing from the ledger.');
        const n = 5 + L, e = 1 + Math.ceil(L / 2), tx = [];
        for (let i = 0; i < n; i++) tx.push({ id: i, d: r.r(1, 28), p: r.pick(O.BIZ), a: (r.chance(0.25) ? 1 : -1) * r.r(1200, 98000 + L * 40000) });
        tx.sort((a, b) => a.d - b.d);
        const stmt = tx.map((t) => ({ k: 'S' + t.id, d: t.d, p: t.p, a: t.a }));
        let led = tx.map((t) => ({ k: 'L' + t.id, d: t.d, p: t.p, a: t.a }));
        const groups = [], idx = O.sh(r, tx.map((t, i) => i)).slice(0, e);
        const kinds = L === 1 ? ['amt', 'miss'] : ['amt', 'miss', 'dup', 'amt'];
        idx.forEach((i) => {
          const t = tx[i], kind = r.pick(kinds), row = led.find((x) => x.k === 'L' + t.id);
          if (kind === 'amt') {
            const s = String(Math.abs(t.a)); let na = t.a;
            for (let g = 0; g < 8 && na === t.a; g++) { const j = r.i(s.length - 1); if (s[j] !== s[j + 1] && !(j === 0 && s[1] === '0')) na = Math.sign(t.a) * parseInt(s.slice(0, j) + s[j + 1] + s[j] + s.slice(j + 2), 10); }
            if (na === t.a) na = t.a + Math.sign(t.a) * r.pick([1000, 900, 100]);
            row.a = na; groups.push(['L' + t.id]);
          } else if (kind === 'miss') { led = led.filter((x) => x !== row); groups.push(['S' + t.id]); }
          else { led.splice(led.indexOf(row) + 1, 0, { k: 'L' + t.id + 'd', d: row.d, p: row.p, a: row.a }); groups.push(['L' + t.id, 'L' + t.id + 'd']); }
        });
        const flags = new Set(), rows = { S: [], L: [] }; let cur = { c: 'L', i: 0 }, sent = false;
        const mk = (list, c, title) => {
          const tb = h('table.mgo-tbl', h('tr', [h('th', 'Day'), h('th', title), h('th.r', 'Amount')]));
          list.forEach((x, i) => { const tr = h('tr.sel', { onclick: () => { cur = { c, i }; toggle(x.k); } }, [h('td', x.d), h('td', x.p), h('td.r', $c(x.a / 100))]); tr._k = x.k; rows[c].push(tr); tb.appendChild(tr); });
          return h('div.mgo-led', tb);
        };
        const paint = () => { ['S', 'L'].forEach((c) => rows[c].forEach((tr, i) => { tr.classList.toggle('flag', flags.has(tr._k)); tr.classList.toggle('cur', cur.c === c && cur.i === i); })); };
        const toggle = (k) => { if (sent) return; flags.has(k) ? flags.delete(k) : flags.add(k); ctx.sfx('click'); paint(); };
        const submit = () => {
          if (sent) return; sent = true; let hits = 0, used = new Set();
          groups.forEach((g) => { const f = g.find((k) => flags.has(k)); if (f) { hits++; g.forEach((k) => used.add(k)); } });
          let wrong = 0; flags.forEach((k) => { if (!used.has(k)) wrong++; });
          ['S', 'L'].forEach((c) => rows[c].forEach((tr) => { tr.classList.remove('flag', 'cur'); if (groups.some((g) => g.includes(tr._k))) tr.classList.add('ok'); else if (flags.has(tr._k)) tr.classList.add('no'); }));
          R.add(Math.max(0, hits - 0.5 * wrong) / groups.length); ctx.stats.found = (ctx.stats.found || 0) + hits;
          life.after(1000, next);
        };
        O.clear(el); K.set({
          arrowdown: () => { cur.i = Math.min(rows[cur.c].length - 1, cur.i + 1); paint(); }, arrowup: () => { cur.i = Math.max(0, cur.i - 1); paint(); },
          arrowleft: () => { cur = { c: 'S', i: Math.min(cur.i, rows.S.length - 1) }; paint(); }, arrowright: () => { cur = { c: 'L', i: Math.min(cur.i, rows.L.length - 1) }; paint(); },
          ' ': () => toggle(rows[cur.c][cur.i]._k), enter: submit
        });
        el.appendChild(h('div.mgo-cols', [mk(stmt, 'S', 'Bank statement'), mk(led, 'L', 'Company ledger')]));
        el.appendChild(h('div.row.sb', [h('div.xs.mut', [h('span.kbd', '←↑↓→'), ' move  ', h('span.kbd', 'Space'), ' flag  ', h('span.kbd', 'Enter'), ' submit  ·  ' + groups.length + ' discrepancies this period']), h('button.btn.pri.sm', { onclick: submit }, 'Submit reconciliation')]));
        el._answer = groups; paint();
      }
      function cat() {
        ctx.status('Code each expense to the right account.');
        const items = O.sh(r, EXPENSES).slice(0, 3); let i = 0, good = 0;
        const step = () => {
          if (i >= items.length) { R.add(good / items.length); next(); return; }
          const it = items[i], amt = r.r(40, 2400) + r.r(0, 99) / 100; K.set({}); O.clear(el);
          el.appendChild(h('div.mgo-paper', [h('div.cap', 'Expense ' + (i + 1) + ' of ' + items.length), h('div.row.sb', [h('b', it[0]), h('span.num', $c(amt))])]));
          const box = O.opts(K, CATS, (j, tile, tiles) => { const ok = CATS[j] === it[1]; if (ok) good++; tile.classList.add(ok ? 'ok' : 'no'); tiles[CATS.indexOf(it[1])].classList.add('ok'); ctx.sfx(ok ? 'stamp' : 'error'); i++; life.after(450, step); }, { cols: 4 });
          box._answer = CATS.indexOf(it[1]); el.appendChild(box);
        };
        step();
      }
      function tax() {
        ctx.status('Quarterly filing: tax is owed on revenue minus DEDUCTIBLE expenses only.');
        const rate = r.pick([15, 18, 20, 22, 25]), rev = r.r(40, 220) * 1000;
        const lines = O.sh(r, [['Wages', r.r(8, 40) * 1000, 1], ['Rent', r.r(4, 18) * 1000, 1], ['Supplies', r.r(1, 9) * 1000, 1], [r.pick(['Parking fines', 'Late-filing penalty', "Owner's personal groceries", 'Gift to city councillor']), r.r(1, 6) * 1000, 0], ['Utilities', r.r(1, 5) * 1000, 1]]);
        const ded = lines.filter((l) => l[2]).reduce((s, l) => s + l[1], 0), all = lines.reduce((s, l) => s + l[1], 0);
        const ans = Math.max(0, rev - ded) * rate / 100;
        const q = O.num(r, 'Tax owed this quarter at ' + rate + '%?', ans, $, { wrong: [Math.max(0, rev - all) * rate / 100, rev * rate / 100, Math.max(0, rev - ded) * (rate + 5) / 100], min: 0 });
        const host = h('div.col');
        O.clear(el); el.appendChild(h('div.mgo-paper', [h('div.cap', (ctx.cfg.firm || 'Client') + ' — quarter summary'), h('div.kv', [h('span', 'Revenue'), h('span', $(rev))])].concat(lines.map((l) => h('div.kv', [h('span', l[0] + (l[2] ? '' : '  (not deductible)')), h('span', '-' + $(l[1]))])))));
        el.appendChild(host);
        O.ask(ctx, K, life, host, q, (f) => { R.add(f); next(); });
      }
      next();
    }
  });

  /* ====================================================================== 2. CODE (software developer)
     cfg: { level, secs }  — L1+: find the bug + pick the fix; L3+: order lines; L4+: engineering trade-offs. */
  const arr = (r, n, lo, hi) => { const a = []; for (let i = 0; i < n; i++) a.push(r.r(lo || 2, hi || 19)); return a; };
  const BUGS = [
    (r) => { const xs = arr(r, 4), s = xs.reduce((a, b) => a + b, 0); return { t: 'Totals come out short', lines: ['fn total(xs):', '  sum = 0', '  for i from 0 to len(xs) - 2:', '    sum = sum + xs[i]', '  return sum'], bug: 2, test: `total([${xs}]) should be ${s}, got ${s - xs[3]}`, fix: ['  for i from 0 to len(xs) - 1:', '  for i from 1 to len(xs) - 1:', '  for i from 0 to len(xs):', '  for i from 0 to len(xs) - 3:'] }; },
    (r) => { let xs; do { xs = arr(r, 4); } while (Math.max(...xs) === Math.min(...xs)); return { t: 'Leaderboard shows the lowest score on top', lines: ['fn highest(xs):', '  best = xs[0]', '  for x in xs:', '    if x < best:', '      best = x', '  return best'], bug: 3, test: `highest([${xs}]) should be ${Math.max(...xs)}, got ${Math.min(...xs)}`, fix: ['    if x > best:', '    if x <= best:', '    if x == best:', '    if best > x:'] }; },
    (r) => { const p = r.r(4, 30) * 10, pct = r.pick([10, 20, 25, 50]); return { t: 'Sale prices are negative', lines: ['fn sale_price(price, pct):', '  off = price * pct', '  return price - off'], bug: 1, test: `sale_price(${p}, ${pct}) should be ${p - (p * pct) / 100}, got ${p - p * pct}`, fix: ['  off = price * pct / 100', '  off = price / pct', '  off = pct / 100', '  off = price - pct'] }; },
    (r) => { const n = r.r(3, 5), m = r.r(4, 20), xs = []; let s = 0; for (let i = 0; i < n - 1; i++) { const v = m + r.r(-3, 3); xs.push(v); s += v; } xs.push(m * n - s); return { t: 'Average rating reads too low', lines: ['fn mean(xs):', '  sum = 0', '  for x in xs:', '    sum = sum + x', '  return sum / (len(xs) + 1)'], bug: 4, test: `mean([${xs}]) should be ${m}, got ${(m * n / (n + 1)).toFixed(2)}`, fix: ['  return sum / len(xs)', '  return sum / (len(xs) - 1)', '  return len(xs) / sum', '  return sum * len(xs)'] }; },
    (r) => { let xs, ev; do { xs = arr(r, 5); ev = xs.filter((x) => x % 2 === 0).length; } while (ev * 2 === xs.length); return { t: 'Even-numbered lockers miscounted', lines: ['fn count_even(xs):', '  n = 0', '  for x in xs:', '    if x % 2 == 1:', '      n = n + 1', '  return n'], bug: 3, test: `count_even([${xs}]) should be ${ev}, got ${xs.length - ev}`, fix: ['    if x % 2 == 0:', '    if x % 2 == 2:', '    if x / 2 == 0:', '    if x % 1 == 0:'] }; },
    (r) => { const lo = r.r(1, 9) * 10, hi = lo + r.r(2, 9) * 10, v = lo - r.r(3, 9); return { t: 'Thermostat jumps to maximum', lines: ['fn clamp(v, lo, hi):', '  if v < lo: return hi', '  if v > hi: return hi', '  return v'], bug: 1, test: `clamp(${v}, ${lo}, ${hi}) should be ${lo}, got ${hi}`, fix: ['  if v < lo: return lo', '  if v < lo: return v', '  if v <= hi: return lo', '  if v > lo: return lo'] }; },
    (r) => { const p1 = r.r(2, 20), q1 = r.r(2, 5), p2 = r.r(2, 20), q2 = r.r(2, 5); return { t: 'Cart ignores quantities', lines: ['fn cart_total(items):', '  total = 0', '  for item in items:', '    total = total + item.price', '  return total'], bug: 3, test: `cart with ${q1} x $${p1} and ${q2} x $${p2} should be ${p1 * q1 + p2 * q2}, got ${p1 + p2}`, fix: ['    total = total + item.price * item.qty', '    total = total + item.qty', '    total = item.price * item.qty', '    total = total * item.qty + item.price'] }; },
    (r) => { const k = r.r(3, 9); return { t: 'Countdown never finishes', lines: ['fn countdown(n):', '  steps = 0', '  while n > 0:', '    n = n + 1', '    steps = steps + 1', '  return steps'], bug: 3, test: `countdown(${k}) should return ${k}; it times out instead`, fix: ['    n = n - 1', '    n = n * 1', '    n = n + steps', '    n = n + 2'] }; },
    (r) => { const T = r.r(4, 12), base = r.r(3, 8), ex = r.r(2, 6); return { t: 'Metro surcharge skipped at the boundary', lines: ['# trips of ' + T + ' km or more pay the surcharge', 'fn fare(km):', '  if km > ' + T + ':', '    return ' + (base + ex), '  return ' + base], bug: 2, test: `fare(${T}) should be ${base + ex}, got ${base}; fare(${T - 1}) must stay ${base}`, fix: ['  if km >= ' + T + ':', '  if km > ' + (T + 1) + ':', '  if km < ' + T + ':', '  if km >= ' + (T - 1) + ':'] }; },
    (r) => { const xs = arr(r, 4), s = xs.reduce((a, b) => a + b, 0); return { t: 'Tip jar is always a dollar over', lines: ['fn tips_total(tips):', '  sum = 1', '  for t in tips:', '    sum = sum + t', '  return sum'], bug: 1, test: `tips_total([${xs}]) should be ${s}, got ${s + 1}`, fix: ['  sum = 0', '  sum = tips[0]', '  sum = -1', '  sum = len(tips)'] }; },
    (r) => { const f = r.pick(O.FIRST), l = r.pick(O.LAST); return { t: 'Badge initials are wrong', lines: ['# text is indexed from 0', 'fn initials(first, last):', '  return first[1] + last[1]'], bug: 2, test: `initials("${f}", "${l}") should be "${f[0] + l[0]}", got "${f[1] + l[1]}"`, fix: ['  return first[0] + last[0]', '  return first[0] + last[1]', '  return first + last', '  return last[0] + first[0]'] }; },
    (r) => { const g = r.r(1, 4) * 100, p = g + r.r(2, 6) * 100, v = p + r.r(1, 9) * 10; return { t: 'Nobody ever reaches Platinum', lines: ['fn tier(points):', '  if points > ' + g + ': return "gold"', '  if points > ' + p + ': return "platinum"', '  return "basic"'], bug: 1, test: `tier(${v}) should be "platinum", got "gold"`, fix: ['  if points > ' + g + ' and points <= ' + p + ': return "gold"', '  if points > ' + p + ': return "gold"', '  if points >= ' + g + ': return "gold"', '  if points < ' + g + ': return "gold"'] }; }
  ];
  const ORDERS = [
    (r) => { const a = r.r(2, 9), b = a + r.r(1, 9); return { goal: `Start: a = ${a}, b = ${b}. After the code runs it must print ${b} ${a}.`, seq: ['tmp = a', 'a = b', 'b = tmp', 'print(a, b)'] }; },
    () => ({ goal: 'Sales tax must be charged on the discounted subtotal.', seq: ['subtotal = price * qty', 'subtotal = subtotal - discount', 'tax = subtotal * 0.08', 'total = subtotal + tax', 'return total'] }),
    () => ({ goal: 'Read the file and always release the handle before returning.', seq: ['f = open(path)', 'rows = f.read_lines()', 'f.close()', 'return rows'] }),
    () => ({ goal: 'Unknown users and bad passwords must never get a session.', seq: ['user = find_user(name)', 'if user is none: return "no such user"', 'if not check(user, password): return "wrong password"', 'return start_session(user)'] }),
    () => ({ goal: 'Never charge a card for stock we do not have; reserve the stock before charging.', seq: ['item = lookup(sku)', 'if item.stock < qty: return "sold out"', 'item.stock = item.stock - qty', 'charge(card, item.price * qty)', 'return "ok"'] }),
    (r) => { const n = r.r(3, 6); return { goal: `Print 0 up to ${n - 1}, once each.`, seq: ['i = 0', 'while i < ' + n + ':', '  print(i)', '  i = i + 1'] }; },
    () => ({ goal: 'Retry the upload up to three times, then give up loudly.', seq: ['tries = 0', 'while tries < 3 and not upload(file):', '  tries = tries + 1', 'if tries == 3: raise "upload failed"'] })
  ];
  const TRADEOFFS = [
    (r) => { const n = r.pick([6, 8, 500000, 2000000]), range = n > 100 && r.chance(0.4); const big = n > 100; return O.mc(`The Verity Metro fare service keeps ${n.toLocaleString()} pass records. It must ${range ? 'list every pass with an ID between two numbers, in order' : 'find one pass by its ID'}, thousands of times a minute. Pick the structure.`, big ? (range ? ['Sorted index (tree)', 'Hash map keyed by ID', 'Plain list, scanned each time', 'Linked list, newest first'] : ['Hash map keyed by ID', 'Sorted index (tree)', 'Plain list, scanned each time', 'Linked list, newest first']) : ['Plain list, scanned each time — it is tiny', 'Hash map keyed by ID plus a cache layer', 'Sorted index (tree)', 'A separate lookup microservice']); },
    (r) => { const t = r.r(4, 30), fresh = r.chance(0.5); return O.mc(`A sales report takes ${t}s to compute and is opened ${r.r(50, 400)} times an hour. The data behind it changes ${fresh ? 'every few seconds and traders need it exact' : 'once a night'}.`, fresh ? ['Compute on demand and optimise the query', 'Cache the result for a day', 'Email a spreadsheet weekly', 'Cache it forever'] : ['Cache the result; rebuild after the nightly load', 'Recompute on every page view', 'Buy a server ' + t + 'x faster', 'Cache it forever and never rebuild']); },
    (r) => O.mc(`The database sits at ${r.r(88, 99)}% CPU. One un-indexed query runs on every page view of the PingPay dashboard.`, ['Add the missing index and re-measure', 'Rewrite the service in a faster language', 'Split everything into microservices', 'Double the server size and move on']),
    (r) => { const crit = r.chance(0.5); return O.mc(`Friday, 16:5${r.r(0, 9)}. ${crit ? 'Card payments are failing for every customer.' : 'There is a typo in the website footer.'} A fix is ready but untested.`, crit ? ['Ship the hotfix now with a rollback ready, test in parallel', 'Wait for Monday’s release train', 'Ship it and go home', 'Turn the whole site off'] : ['Ship it Monday with the normal tests', 'Push straight to production now', 'Page the on-call team', 'Roll back last week’s release']); },
    (r) => { let n; do { n = r.pick([20, 50, 80, 200, 1000, 5000]); } while (n === 100); return O.mc(`Routine A takes n² steps. Routine B takes 100·n steps. Tonight's batch has n = ${n}. Which finishes first?`, n < 100 ? ['A (' + n * n + ' steps)', 'B (' + 100 * n + ' steps)', 'They tie', 'Impossible to say'] : ['B (' + 100 * n + ' steps)', 'A (' + n * n + ' steps)', 'They tie', 'Impossible to say']); },
    (r) => { const undo = r.chance(0.5); return O.mc(undo ? 'The editor’s Undo must reverse the most recent action first.' : 'Print jobs at the Ledger must come out in the order they were submitted.', undo ? ['Stack (last in, first out)', 'Queue (first in, first out)', 'Hash map', 'Sorted tree'] : ['Queue (first in, first out)', 'Stack (last in, first out)', 'Hash map', 'Random pick']); },
    (r) => O.mc(`A teammate's ${r.r(600, 2400)}-line change "fixes everything" and has no tests.`, ['Ask for it in small reviewed pieces with tests', 'Approve it; they seem confident', 'Reject it without comment', 'Merge it and fix problems live'])
  ];
  MG.def('code', {
    name: 'Bug Tickets', help: 'Read the failing test. Click the faulty line, then choose the fix.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el;
      const R = O.rounds(ctx, Math.round(ctx.secs / (19 + L)));
      let n = 0; const bag = O.sh(r, BUGS.map((b, i) => i));
      const next = () => { const kinds = ['bug']; if (L >= 3) kinds.push('order'); if (L >= 4) kinds.push('trade'); ({ bug, order, trade })[kinds[n++ % kinds.length]](); };
      function bug() {
        const b = BUGS[bag[n % bag.length]](r); let cur = b.lines.length > 2 ? 1 : 0, stage = 0, pts = 0;
        ctx.status('Ticket #' + r.r(1000, 9999) + ': ' + b.t);
        O.clear(el); const code = h('div.mgo-code'), below = h('div.col');
        const lns = b.lines.map((t, i) => { const d = h('div.ln', { onclick: () => pickLine(i) }, [h('i', i + 1), t]); code.appendChild(d); return d; });
        const paint = () => lns.forEach((d, i) => d.classList.toggle('cur', stage === 0 && i === cur));
        function pickLine(i) {
          if (stage !== 0) return; stage = 1; const ok = i === b.bug; if (ok) pts += 0.5; else lns[i].classList.add('no');
          lns[b.bug].classList.add('ok'); ctx.sfx(ok ? 'click' : 'error'); paint(); K.set({});
          const order = O.sh(r, [0, 1, 2, 3]);
          const box = O.opts(K, order.map((j) => b.fix[j].trim()), (j, tile, tiles) => { const good = order[j] === 0; if (good) pts += 0.5; tile.classList.add(good ? 'ok' : 'no'); tiles[order.indexOf(0)].classList.add('ok'); if (good) lns[b.bug].lastChild.textContent = b.fix[0]; R.add(pts); life.after(700, next); }, { cols: 1 });
          box._answer = order.indexOf(0);
          below.appendChild(h('div.cap', 'Replace line ' + (b.bug + 1) + ' with')); below.appendChild(box);
        }
        K.set({ arrowdown: () => { cur = Math.min(lns.length - 1, cur + 1); paint(); }, arrowup: () => { cur = Math.max(0, cur - 1); paint(); }, enter: () => pickLine(cur), ' ': () => pickLine(cur) });
        code._answer = b.bug;
        el.appendChild(h('div.mgo-fail', 'FAIL  ' + b.test)); el.appendChild(code);
        below.appendChild(h('div.xs.mut', [h('span.kbd', '↑↓'), ' move  ', h('span.kbd', 'Enter'), ' mark the faulty line, or click it'])); el.appendChild(below); paint();
      }
      function order() {
        const o = r.pick(ORDERS)(r); ctx.status('Assemble the function.');
        O.clear(el); const host = h('div.col'); el.appendChild(host);
        O.ask(ctx, K, life, host, O.ord(o.goal, o.seq), (f) => { R.add(f); next(); });
      }
      function trade() {
        ctx.status('Design review: make the call.'); O.clear(el); const host = h('div.col'); el.appendChild(host);
        O.ask(ctx, K, life, host, r.pick(TRADEOFFS)(r), (f) => { R.add(f); next(); });
      }
      next();
    }
  });

  /* ====================================================================== 3. ANALYST (financial analyst)
     cfg: { level, secs }  — rate BUY/HOLD/SELL; L2+ also pick the fair-value band. Hidden scorecard revealed after each call. */
  const NEWS_UP = ['wins the port authority contract', 'beats guidance; raises full-year outlook', 'opens three stores in Tradewinds to queues', 'signs a supply deal with Kestrel', 'insiders bought shares last week'];
  const NEWS_DN = ['CFO resigns "for personal reasons"', 'recalls its flagship product', 'loses its biggest customer to a rival', 'under review by the city licensing board', 'warns of a soft holiday quarter'];
  const NEWS_0 = ['repaints its headquarters lobby', 'sponsors the Saltgate fun run', 'appoints a new head of facilities', 'renews its office lease on unchanged terms'];
  O.valuation = function (c) {
    const f = {};
    f.Growth = c.g > 10 ? 2 : c.g > 3 ? 1 : c.g >= -3 ? 0 : c.g >= -10 ? -1 : -2;
    f.Margin = c.m > 15 ? 1 : c.m < 3 ? -1 : 0;
    f.Debt = c.de > 2 ? -2 : c.de > 1.2 ? -1 : c.de < 0.5 ? 1 : 0;
    const rel = c.pe / c.spe; f.Valuation = rel < 0.75 ? 2 : rel < 0.95 ? 1 : rel > 1.7 ? -2 : rel > 1.3 ? -1 : 0;
    f.News = c.news;
    const S = f.Growth + f.Margin + f.Debt + f.Valuation + f.News;
    return { f, S, rating: S >= 3 ? 0 : S <= -2 ? 2 : 1, fair: c.price * (1 + 0.045 * S), band: S <= -3 ? 0 : S < 0 ? 1 : S === 0 ? 2 : S < 3 ? 3 : 4 };
  };
  MG.def('analyst', {
    name: 'Coverage Desk', help: 'Weigh growth, margin, debt, valuation against the sector, and the news. Strong on balance: BUY. Weak: SELL.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el;
      const R = O.rounds(ctx, Math.round(ctx.secs / (15 + (L >= 2 ? 5 : 0))));
      function gen() {
        for (let t = 0; t < 60; t++) {
          const co = r.pick(O.corps()); let price = r.fr(8, 240);
          try { const q = HC.market && HC.market.quote && HC.market.quote(co.tk); const p = q && (q.price || q.last || q.px); if (p > 0) price = p; } catch (e) { /* market not loaded */ }
          const near = L >= 3;
          const c = { co, price, g: +(near ? r.fr(-14, 22) : r.pick([-18, -12, -1, 1, 14, 24]) + r.fr(-1, 1)).toFixed(1), m: +(near ? r.fr(-2, 24) : r.pick([1, 8, 9, 19]) + r.fr(-0.5, 0.5)).toFixed(1), de: +(near ? r.fr(0.1, 2.8) : r.pick([0.2, 0.8, 0.9, 2.4])).toFixed(1), spe: r.r(10, 28), news: r.pick([-1, 0, 0, 1]) };
          c.pe = +(c.spe * (near ? r.fr(0.55, 1.95) : r.pick([0.6, 0.85, 1.1, 1.5, 1.9]))).toFixed(1);
          c.v = O.valuation(c);
          if (L <= 2 && !(c.v.S >= 4 || c.v.S <= -3 || c.v.S === 0 || c.v.S === 1)) continue;
          return c;
        }
      }
      function next() {
        const c = gen(), v = c.v; K.set({}); O.clear(el);
        const rev = []; let x = r.r(40, 400); const qg = Math.pow(1 + c.g / 100, 1 / 4);
        for (let i = 0; i < 8; i++) { rev.push(x); x *= qg * (1 + r.fr(-0.02, 0.02)); }
        const sp = h('canvas', { width: 120, height: 34, style: { width: '120px', height: '34px', imageRendering: 'pixelated' } }), g = sp.getContext('2d');
        const lo = Math.min(...rev), hi = Math.max(...rev); g.fillStyle = c.g >= 0 ? '#2f8a55' : '#a03344';
        rev.forEach((y, i) => { const bh = 4 + Math.round(((y - lo) / (hi - lo || 1)) * 28); g.fillRect(i * 15 + 2, 34 - bh, 11, bh); });
        const news = c.news > 0 ? r.pick(NEWS_UP) : c.news < 0 ? r.pick(NEWS_DN) : r.pick(NEWS_0);
        const paper = h('div.mgo-paper', [
          h('div.row.sb', [h('div', [h('b', c.co.name), ' ', h('span.num', c.co.tk), h('div.mut.xs', c.co.sector + ' · Verity Stock Exchange')]), h('div.mgo-big', $c(c.price))]),
          h('div.row.top', { style: { gap: '16px', marginTop: '6px' } }, [
            h('div.mgo-stat.grow', [h('span', 'Revenue growth, yr/yr'), h('span', HC.pct(c.g / 100)), h('span', ''), h('span', 'Net margin'), h('span', c.m.toFixed(1) + '%'), h('span', ''), h('span', 'Debt / equity'), h('span', c.de.toFixed(1) + 'x'), h('span', ''), h('span', 'P/E'), h('span', c.pe.toFixed(1)), h('span', 'sector ' + c.spe)]),
            h('div.col', { style: { gap: '2px' } }, [h('span.cap', 'Revenue, 8 quarters'), sp])
          ]),
          h('div', { style: { marginTop: '6px' } }, [h('span.cap', 'Wire  '), c.co.name + ' ' + news + '.'])
        ]);
        const below = h('div.col'); el.appendChild(paper); el.appendChild(below);
        let pts = 0;
        const reveal = () => {
          const parts = Object.keys(v.f).map((k) => k + ' ' + (v.f[k] > 0 ? '+' : '') + v.f[k]).join('  ·  ');
          below.appendChild(h('div.mgo-note.' + (pts >= 0.6 ? 'ok' : 'no'), 'Desk scorecard: ' + parts + '  =  ' + (v.S > 0 ? '+' : '') + v.S + '  →  ' + ['BUY', 'HOLD', 'SELL'][v.rating] + ', fair value ' + $c(v.fair)));
          R.add(pts); life.after(L <= 2 ? 1900 : 1400, next);
        };
        const rate = O.opts(K, ['BUY', 'HOLD', 'SELL'], (i, tile, tiles) => {
          const d = Math.abs(i - v.rating); const w = L >= 2 ? 0.7 : 1; pts += d === 0 ? w : d === 1 ? w * 0.3 : 0;
          tile.classList.add(d === 0 ? 'ok' : 'no'); tiles[v.rating].classList.add('ok'); ctx.sfx('stamp');
          if (L < 2) { reveal(); return; }
          K.set({}); const p = c.price, bands = ['below ' + $c(p * 0.9), $c(p * 0.9) + ' – ' + $c(p * 0.98), $c(p * 0.98) + ' – ' + $c(p * 1.02), $c(p * 1.02) + ' – ' + $c(p * 1.1), 'above ' + $c(p * 1.1)];
          const bb = O.opts(K, bands, (j, t2, ts2) => { const dd = Math.abs(j - v.band); pts += dd === 0 ? 0.3 : dd === 1 ? 0.1 : 0; t2.classList.add(dd === 0 ? 'ok' : 'no'); ts2[v.band].classList.add('ok'); reveal(); }, { cols: 5 });
          bb._answer = v.band; below.appendChild(h('div.cap', '12-month price target')); below.appendChild(bb);
        }, { cols: 3, keys: ['b', 'h', 's'] });
        rate._answer = v.rating; below.appendChild(rate);
      }
      next();
    }
  });
})();

(function () {
  'use strict';
  const HC = window.HC, h = HC.h, MG = HC.minigames, O = MG._office, $ = O.$, clamp = HC.clamp;

  /* ====================================================================== 4. LOANS (banker)
     cfg: { level, secs, bank:'fvn' }  — approve at a rate tier / decline / refer, per the written policy. */
  const PURPOSES = [['Used Kestrel Finch', 'auto', 4, 18], ['Kitchen refit', 'personal', 3, 30], ['Food cart for Tradewinds market', 'personal', 5, 26], ['Debt consolidation', 'personal', 4, 35], ['Brusk Hauler pickup', 'auto', 15, 48], ['Wedding at the Strand', 'personal', 6, 28], ['Studio flat in Old Saltgate', 'mortgage', 70, 160], ['Recording gear', 'personal', 2, 14], ['Loft on Lumen Street', 'mortgage', 120, 380], ['Tuition, Verity Community College', 'personal', 3, 22]];
  const JOBS = ['line cook', 'dock foreman', 'barista', 'night auditor', 'claims adjuster', 'metro driver', 'paralegal', 'welder', 'pharmacy tech', 'sous-chef', 'data clerk', 'florist'];
  O.loanPolicy = function (L) { return { min: [600, 620, 640, 660, 680][L - 1], dti: [45, 43, 40, 38, 36][L - 1], coll: [30000, 25000, 20000, 15000, 10000][L - 1], member: L >= 2, self: L >= 3, fraud: L >= 4 }; };
  /* -> { act: 0 prime | 1 standard | 2 subprime | 3 decline | 4 fraud, why } */
  O.loanDecide = function (a, P) {
    if (P.fraud && a.docBad) return { act: 4, why: 'Documents do not match the application: refer to the fraud desk.' };
    const min = P.min - (P.member && a.tenure >= 5 ? 20 : 0);
    if (a.score < min) return { act: 3, why: 'Credit score ' + a.score + ' is under the minimum of ' + min + '.' };
    const dti = Math.round((a.debts / a.income) * 100);
    if (dti > P.dti) return { act: 3, why: 'Debt-to-income ' + dti + '% is over the ' + P.dti + '% ceiling.' };
    if (a.kind === 'personal' && a.amount > P.coll && !a.collateral) return { act: 3, why: 'Unsecured loans above ' + $(P.coll) + ' need collateral.' };
    if (P.self && a.self && a.years < 2) return { act: 3, why: 'Self-employed with under two years of income history.' };
    return { act: a.score >= 740 ? 0 : a.score >= 680 ? 1 : 2, why: 'Meets policy. Score ' + a.score + ' prices at the ' + ['Prime', 'Standard', 'Subprime'][a.score >= 740 ? 0 : a.score >= 680 ? 1 : 2] + ' tier.' };
  };
  MG.def('loans', {
    name: 'Loan Desk', help: 'Apply the written policy to each application. The right answer is always on the policy card.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el, P = O.loanPolicy(L);
      const bank = ((HC.data.banks || []).find((b) => b.id === ctx.cfg.bank) || (HC.data.banks || [])[0] || { name: 'First Verity National' }).name;
      const R = O.rounds(ctx, Math.round(ctx.secs / (11 + L * 1.5)));
      const acts = ['Approve · Prime 6.9%', 'Approve · Standard 9.9%', 'Approve · Subprime 14.9%', 'Decline']; if (P.fraud) acts.push('Refer to fraud desk');
      function gen() {
        const want = r.i(acts.length);
        for (let t = 0; t < 80; t++) {
          const pu = r.pick(PURPOSES), income = r.r(40, 260) * 10, name = O.name(r);
          const a = { name, job: r.pick(JOBS), self: P.self && r.chance(0.25), years: r.r(1, 9), income, debts: Math.round((income * r.r(12, 56)) / 100), score: r.r(540, 810), purpose: pu[0], kind: pu[1], amount: r.r(pu[2], pu[3]) * 1000, tenure: r.r(0, 11), collateral: false, docBad: false };
          a.collateral = a.kind !== 'personal' ? true : r.chance(0.3);
          a.docName = name; a.docIncome = income;
          if (P.fraud && r.chance(0.18)) { a.docBad = true; if (r.chance(0.5)) a.docIncome = Math.round(income * r.fr(0.45, 0.7) / 10) * 10; else a.docName = name.split(' ')[0] + ' ' + r.pick(O.LAST.filter((l) => l !== name.split(' ')[1])); }
          a.res = O.loanDecide(a, P); if (a.res.act === want || t > 60) return a;
        }
      }
      const side = h('div.mgo-side', [h('b', bank), h('div.cap', 'Lending policy, rev. ' + L),
        h('ul', [h('li', 'Minimum credit score: ' + P.min), h('li', 'Weekly debts may not exceed ' + P.dti + '% of weekly income'), h('li', 'Unsecured personal loans above ' + $(P.coll) + ' require collateral'),
          P.member ? h('li', 'Members of 5+ years: score minimum lowered by 20') : null, P.self ? h('li', 'Self-employed: two full years of income history, or decline') : null,
          P.fraud ? h('li', 'Pay stub or ID that does not match the form: refer to fraud, whatever else is true') : null]),
        h('div.cap', 'Pricing'), h('ul', [h('li', '740+  Prime'), h('li', '680–739  Standard'), h('li', 'below 680  Subprime')])]);
      const main = h('div.mgo-main'); el.appendChild(h('div.mgo-cols', [side, main]));
      function next() {
        const a = gen(); K.set({}); O.clear(main);
        const dti = Math.round((a.debts / a.income) * 100);
        main.appendChild(h('div.mgo-paper', [
          h('div.row.sb', [h('div', [h('b', a.name), h('div.mut.xs', (a.self ? 'Self-employed ' : '') + a.job + ', ' + a.years + ' yr' + (a.years > 1 ? 's' : '') + ' · member ' + a.tenure + ' yr' + (a.tenure === 1 ? '' : 's'))]), h('div.mgo-big', a.score)]),
          h('div.kv', [h('span', 'Request'), h('span', $(a.amount) + ' — ' + a.purpose)]),
          h('div.kv', [h('span', 'Type / collateral'), h('span', a.kind + ' / ' + (a.collateral ? (a.kind === 'personal' ? 'savings pledge' : 'the asset') : 'none'))]),
          h('div.kv', [h('span', 'Weekly income (stated)'), h('span', $(a.income))]),
          h('div.kv', [h('span', 'Weekly debt payments'), h('span', $(a.debts) + (L <= 2 ? '  (' + dti + '% of income)' : ''))]),
          P.fraud ? h('div.kv', [h('span', 'Attached: pay stub / photo ID'), h('span', $(a.docIncome) + ' per week / ' + a.docName)]) : null
        ]));
        const note = h('div.mgo-note');
        const box = O.opts(K, acts, (i, tile, tiles) => {
          const c = a.res.act, ok = i === c, part = !ok && i < 3 && c < 3;
          tile.classList.add(ok ? 'ok' : 'no'); tiles[c].classList.add('ok'); note.textContent = a.res.why; note.classList.add(ok ? 'ok' : 'no'); ctx.sfx('stamp');
          R.add(ok ? 1 : part ? 0.4 : 0); ctx.stats.decided = R.n; life.after(ok ? 600 : 1500, next);
        }, { cols: acts.length > 4 ? 3 : 2 });
        box._answer = a.res.act; main.appendChild(box); main.appendChild(note);
      }
      next();
    }
  });

  /* ====================================================================== 5. LEGAL (lawyer)
     cfg: { level, secs }  — pick supporting exhibits, object correctly, then (L2+) settle-or-trial by the firm's rule. */
  const pk = (r, a) => r.pick(a);
  O.CASES = [
    { code: 'PVMC §14-203', name: 'Night Noise', P: 'a Saltgate tenants’ association', D: 'a Lumen Street club',
      law: 'A violation requires ALL of: (1) the premises adjoin a residential zone; (2) sound above 65 dB at the property line; (3) between 23:00 and 06:00.',
      el: [(r, ok) => ok ? 'Zoning map: the adjoining lot is zoned R-2 residential.' : 'Zoning map: every adjoining lot is zoned C-1 commercial.',
        (r, ok) => 'Certified meter log: ' + (ok ? r.r(66, 84) : r.r(48, 65)) + ' dB at the property line.',
        (r, ok) => 'The meter log is time-stamped ' + pk(r, ok ? ['23:20', '00:45', '02:10', '05:30'] : ['21:40', '22:50', '06:15', '19:05']) + '.'] },
    { code: 'PVMC §22-031', name: 'Deposit Return', P: 'a former tenant', D: 'Havenrow Residential',
      law: 'A landlord is liable where ALL of: (1) the tenant returned the keys; (2) the deposit was not returned within 14 days; (3) no itemised list of deductions was sent.',
      el: [(r, ok) => ok ? 'Signed key-return receipt from the building office.' : 'Concierge log: the tenant still holds both sets of keys.',
        (r, ok) => 'Bank record: deposit refunded ' + (ok ? r.r(15, 44) : r.r(3, 14)) + ' days after move-out.',
        (r, ok) => ok ? 'Landlord’s outbox for the period: no deductions letter was ever sent.' : 'Itemised deductions letter, emailed on day ' + r.r(2, 9) + '.'] },
    { code: 'PVMC §9-118', name: 'Street Vending', P: 'the City of Port Verity', D: 'a Tradewinds noodle cart',
      law: 'A cart is in violation where ALL of: (1) no licence was displayed; (2) it traded within 10 m of a restaurant entrance; (3) during that restaurant’s opening hours.',
      el: [(r, ok) => ok ? 'Inspector’s photo: no licence plate on the cart.' : 'Inspector’s photo: licence plate #' + r.r(1000, 9999) + ' displayed on the cart.',
        (r, ok) => 'Tape-measure survey: cart stood ' + (ok ? r.r(2, 9) : r.r(10, 26)) + ' m from the restaurant door.',
        (r, ok) => { const open = r.r(10, 12), close = r.r(21, 23), t = ok ? r.r(open + 1, close - 1) : pk(r, [open - r.r(1, 3), close + 1]); return 'Restaurant hours ' + open + ':00–' + close + ':00; the citation was written at ' + t + ':15.'; }] },
    { code: 'PVMC §40-220', name: 'Unlawful Tow', P: 'a Rustwater driver', D: 'Harbor Tow & Recovery',
      law: 'A tow is unlawful where ALL of: (1) no tow-away sign stood at the lot entrance; (2) the car was towed less than 24 h after it was tagged; (3) the fee exceeded the $180 cap.',
      el: [(r, ok) => ok ? 'Dated street photo: no sign at the lot entrance.' : 'Dated street photo: a tow-away sign at the lot entrance.',
        (r, ok) => 'Tow log: hooked ' + (ok ? r.r(2, 23) : r.r(24, 70)) + ' hours after the warning tag.',
        (r, ok) => 'Receipt: release fee $' + (ok ? r.r(185, 320) : r.r(90, 180)) + '.'] },
    { code: 'PVMC §17-512', name: 'Sign Glare', P: 'a resident of The Glow', D: 'Neon Mile Entertainment',
      law: 'A sign is a nuisance where ALL of: (1) it faces a bedroom window within 30 m; (2) it exceeds 4,000 lumens; (3) it is lit after 02:00.',
      el: [(r, ok) => 'Surveyor: the sign faces the bedroom window at ' + (ok ? r.r(8, 29) : r.r(31, 70)) + ' m.',
        (r, ok) => 'Photometer reading: ' + (ok ? r.r(41, 95) : r.r(18, 40)) * 100 + ' lumens.',
        (r, ok) => 'Timer settings: the sign switches off at ' + pk(r, ok ? ['03:30', '04:00', '05:15'] : ['00:30', '01:00', '01:45']) + '.'] },
    { code: 'PVMC §31-407', name: 'Night Loading', P: 'the Harbour Authority', D: 'Longhaul Logistics',
      law: 'Loading is prohibited where ALL of: (1) it takes place inside the Pier 4 quiet zone; (2) between 22:00 and 05:00; (3) with no night permit on file.',
      el: [(r, ok) => ok ? 'Crane GPS trace: the lift took place inside the Pier 4 quiet zone.' : 'Crane GPS trace: the lift took place at Pier 9, outside the quiet zone.',
        (r, ok) => 'Gate log: trucks loaded at ' + pk(r, ok ? ['22:40', '01:15', '03:50'] : ['20:10', '21:30', '05:20', '06:45']) + '.',
        (r, ok) => ok ? 'Permit registry search: nothing on file for that week.' : 'Permit registry: night permit NP-' + r.r(100, 999) + ' valid for that week.'] }
  ];
  const JUNK = ['A character reference from the defendant’s cousin.', 'A photo of the plaintiff’s new car.', 'A three-year-old parking ticket.', 'A Verity Ledger column grumbling about the neighbourhood.', 'The defendant’s horoscope for that week.', 'A receipt for a sandwich bought that day.', 'A petition about potholes on Saltgate Road.', 'The plaintiff’s high-school debating trophy.', 'A weather report: light drizzle.'];
  const OBJ = [
    [0, (r) => 'Witness: "My ' + pk(r, ['neighbour', 'cousin', 'landlord', 'barber']) + ' told me ' + pk(r, ['the sign was on all night', 'the truck came after midnight', 'they never got a letter', 'the cart had no plate']) + '."'],
    [0, (r) => 'Witness: "I didn’t see it, but everyone at ' + pk(r, ['the tavern', 'the market', 'the depot']) + ' says it happened."'],
    [1, (r) => 'Opposing counsel, to their OWN witness: "You ' + pk(r, ['measured it properly', 'sent that letter on time', 'saw the sign clearly', 'checked the permit']) + ', didn’t you?"'],
    [1, (r) => 'Opposing counsel, to their OWN witness: "And the reading was well under the limit, correct?"'],
    [2, (r) => 'Opposing counsel: "Isn’t it true your client ' + pk(r, ['once returned a library book late', 'supports the wrong football club', 'was rude to a waiter in 2019', 'owns three cats']) + '?"'],
    [2, (r) => 'Opposing counsel: "Tell the court about your client’s ' + pk(r, ['divorce', 'taste in music', 'unpaid gym membership']) + '."'],
    [3, (r) => 'Opposing counsel, to their own witness: "What did you ' + pk(r, ['observe from your window', 'record that night', 'find at the lot entrance']) + '?"'],
    [3, (r) => 'Witness: "I read the meter myself at ' + pk(r, ['23:40', '01:10', '02:25']) + ' and wrote it in the log."']
  ];
  MG.def('legal', {
    name: 'Case Prep', help: 'Read the statute. Keep only exhibits that prove YOUR side of an element, object when the rules allow, then make the call.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el;
      const R = O.rounds(ctx, Math.round(ctx.secs / (30 + L * 4)));
      const side = h('div.mgo-side'), main = h('div.mgo-main'); el.appendChild(h('div.mgo-cols', [side, main]));
      function next() {
        const cs = r.pick(O.CASES), plaintiff = r.chance(0.5); let oks;
        do { oks = cs.el.map(() => r.chance(0.55)); } while (oks.every((o) => o === !plaintiff));
        const proven = oks.filter(Boolean).length, chance = 15 + 25 * proven;
        const claim = r.r(8, 90) * 1000, costs = Math.round((claim * r.r(8, 22)) / 100 / 500) * 500;
        const ex = cs.el.map((f, i) => ({ t: f(r, oks[i]), mine: oks[i] === plaintiff }));
        O.sh(r, JUNK).slice(0, L >= 4 ? 3 : 2).forEach((t) => ex.push({ t, mine: false })); r.shuffle(ex);
        O.clear(side); [h('b', cs.code + ' — ' + cs.name), h('div', cs.law), h('div.sep'),
          h('div', [h('b', 'You act for '), plaintiff ? 'the claimant, ' + cs.P : 'the defence, ' + cs.D, '.']),
          h('div.mut', plaintiff ? 'Useful exhibits prove an element IS met.' : 'Useful exhibits show an element is NOT met.'), h('div.sep'),
          h('b', 'Objections'), h('ul', [h('li', 'Hearsay: repeating what someone else said out of court'), h('li', 'Leading: counsel feeding the answer to their own witness'), h('li', 'Relevance: nothing to do with any element')]),
          L >= 2 ? h('div', [h('div.sep'), h('b', 'Firm rule on settlement'), h('div', 'Claimant’s win chance = 15% + 25% per element in the claimant’s favour.'), h('div', plaintiff ? 'Our trial value = chance × claim − our costs. Take any offer at or above it.' : 'Our exposure = chance × claim + our costs. Pay any demand at or below it.')]) : null
        ].forEach((n) => n && side.appendChild(n));
        let pts = 0; const wA = L >= 2 ? 0.4 : 0.6, wB = L >= 2 ? 0.3 : 0.4, wC = 0.3;
        const exhibits = () => {
          ctx.status('Exhibits: toggle the ones worth filing, then submit.'); K.set({}); O.clear(main);
          const sel = new Set(); let sent = false;
          const box = O.opts(K, ex.map((e) => e.t), (i, tile) => { if (sent) return; sel.has(i) ? sel.delete(i) : sel.add(i); tile.classList.toggle('on', sel.has(i)); ctx.sfx('click'); }, { cols: 1, multi: true });
          const submit = () => {
            if (sent) return; sent = true; let hit = 0, bad = 0; const need = ex.filter((e) => e.mine).length;
            ex.forEach((e, i) => { const t = box.tiles[i]; t.classList.remove('on'); if (e.mine) { t.classList.add('ok'); if (sel.has(i)) hit++; } else if (sel.has(i)) { t.classList.add('no'); bad++; } });
            const p = Math.max(0, hit - bad) / need; pts += wA * p; ctx.flash(p >= 0.6 ? 'good' : 'bad'); ctx.sfx(p >= 0.6 ? 'good' : 'error'); life.after(900, () => objection(L >= 4 ? 2 : 1));
          };
          K.map.enter = submit; box._answer = ex.map((e, i) => (e.mine ? i : -1)).filter((i) => i >= 0);
          main.appendChild(box); main.appendChild(h('div.row.sb', [h('span.xs.mut', [h('span.kbd', '1-' + ex.length), ' toggle  ', h('span.kbd', 'Enter'), ' file']), h('button.btn.pri.sm', { onclick: submit }, 'File exhibits')]));
        };
        const objection = (left) => {
          ctx.status('In court: object, or let it stand.'); K.set({}); O.clear(main);
          const o = r.pick(OBJ), n = L >= 4 ? 2 : 1;
          main.appendChild(h('div.mgo-paper', o[1](r)));
          const box = O.opts(K, ['Objection: hearsay', 'Objection: leading', 'Objection: relevance', 'No objection'], (i, tile, tiles) => {
            const ok = i === o[0]; tile.classList.add(ok ? 'ok' : 'no'); tiles[o[0]].classList.add('ok'); pts += (wB / n) * (ok ? 1 : 0); ctx.flash(ok ? 'good' : 'bad'); ctx.sfx(ok ? 'good' : 'error');
            life.after(700, () => (left > 1 ? objection(left - 1) : L >= 2 ? call() : finish()));
          }, { keys: ['h', 'l', 'r', 'n'] });
          box._answer = o[0]; main.appendChild(box);
        };
        const call = () => {
          ctx.status('The other side has put a number on the table.'); K.set({}); O.clear(main);
          const ev = plaintiff ? (chance / 100) * claim - costs : (chance / 100) * claim + costs;
          const offer = Math.max(500, Math.round((ev * (r.chance(0.5) ? r.fr(1.12, 1.5) : r.fr(0.5, 0.88))) / 500) * 500);
          const settle = plaintiff ? offer >= ev : offer <= ev;
          main.appendChild(h('div.mgo-paper', [h('div.kv', [h('span', 'Amount claimed'), h('span', $(claim))]), h('div.kv', [h('span', 'Our trial costs'), h('span', $(costs))]), h('div.kv', [h('span', 'Elements in the claimant’s favour'), h('span', proven + ' of 3')]), h('div.kv', [h('b', plaintiff ? 'Their settlement offer to us' : 'Their demand to settle'), h('b', $(offer))])]));
          const note = h('div.mgo-note');
          const box = O.opts(K, [plaintiff ? 'Accept the offer' : 'Pay the demand', 'Go to trial'], (i, tile, tiles) => {
            const ok = (i === 0) === settle; tile.classList.add(ok ? 'ok' : 'no'); tiles[settle ? 0 : 1].classList.add('ok'); pts += wC * (ok ? 1 : 0);
            note.textContent = 'Win chance ' + chance + '%: ' + (plaintiff ? 'trial value ' : 'exposure ') + $(ev) + ' vs ' + $(offer) + '.'; note.classList.add(ok ? 'ok' : 'no'); ctx.sfx('stamp');
            life.after(1100, finish);
          }, { keys: ['s', 't'] });
          box._answer = settle ? 0 : 1; main.appendChild(box); main.appendChild(note);
        };
        const finish = () => { R.add(pts); next(); };
        exhibits();
      }
      next();
    }
  });

  /* ====================================================================== 6. TRIAGE (doctor, Verity General)
     cfg: { level, secs }  — wholly fictional conditions. Order up to 2 tests, diagnose, treat; L3+ prioritise arrivals. */
  O.COND = [
    { n: 'Harbour Fever', s: ['salt-white rash', 'chills', 'burning forehead'], vit: { t: [39.2, 40.6] }, test: 'Brine Titer', tx: 'Tidal Antiserum', sev: 2 },
    { n: "Canner's Lung", s: ['rattling cough', 'tight chest', 'grey fingertips'], vit: { o: [82, 89] }, test: 'Tin-Dust Scan', tx: 'Steam Lavage', sev: 3 },
    { n: 'Glow Fatigue', s: ['light sensitivity', 'racing pulse', 'cannot sleep'], vit: { p: [104, 122] }, test: 'Lumen Reflex', tx: 'Dark-Room Rest', sev: 1 },
    { n: 'Ledger Wrist', s: ['numb fingers', 'aching wrist', 'weak grip'], vit: {}, test: 'Grip Dynamometer', tx: 'Splint & Stretch', sev: 1 },
    { n: 'Rustwater Itch', s: ['orange flaking skin', 'itching', 'metallic taste'], vit: {}, test: 'Oxide Swab', tx: 'Chelating Cream', sev: 1 },
    { n: 'Tradewind Vertigo', s: ['spinning room', 'ringing ears', 'nausea'], vit: { p: [88, 100] }, test: 'Tilt Board', tx: 'Otolith Reset', sev: 2 },
    { n: 'Strand Chill', s: ['blue lips', 'chills', 'slurred words'], vit: { t: [33.1, 34.8], p: [40, 52] }, test: 'Core Probe', tx: 'Warm Saline Wrap', sev: 3 },
    { n: 'Heights Flutter', s: ['racing pulse', 'tight chest', 'fluttering in the throat'], vit: { p: [132, 160] }, test: 'Rhythm Strip', tx: 'Calm-Beat Infusion', sev: 3 }
  ];
  O.patient = function (r, c, hard) {
    const v = { t: +r.fr(36.4, 37.3).toFixed(1), p: r.r(62, 86), o: r.r(95, 99) };
    if (c.vit.t) v.t = +r.fr(c.vit.t[0], c.vit.t[1]).toFixed(1); if (c.vit.p) v.p = r.r(c.vit.p[0], c.vit.p[1]); if (c.vit.o) v.o = r.r(c.vit.o[0], c.vit.o[1]);
    let s = O.sh(r, c.s); if (hard) s = s.slice(0, 2).concat(r.pick(['tired', 'headache', 'dry mouth', 'sore back']));
    return { name: O.name(r), age: r.r(19, 78), v, s: O.sh(r, s), c };
  };
  O.vitals = (v) => h('div.mgo-vit', [h('span' + (v.t > 38.5 || v.t < 35 ? '.hot' : ''), 'Temp ' + v.t.toFixed(1) + '°'), h('span' + (v.p > 125 || v.p < 55 ? '.hot' : ''), 'Pulse ' + v.p), h('span' + (v.o < 90 ? '.hot' : ''), 'O₂ ' + v.o + '%')]);
  MG.def('triage', {
    name: 'Verity General — Triage', help: 'Use the field card. Order up to two tests, diagnose, then treat.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el, C = O.COND;
      const R = O.rounds(ctx, Math.round(ctx.secs / (15 + L * 1.5)));
      const side = h('div.mgo-side', [h('b', 'Field card'), h('div.mut', 'Signs · confirming test · treatment')].concat(C.map((c) => h('div', { style: { marginTop: '5px' } }, [h('b', c.n), ' ', h('span.mgo-pips', { style: { color: c.sev === 3 ? '#ff6464' : c.sev === 2 ? '#ffcf5a' : '#62d68c' } }, '●'.repeat(c.sev)), h('div', c.s.join(', ')), h('div.mut', c.test + ' → ' + c.tx)]))));
      const main = h('div.mgo-main'); el.appendChild(h('div.mgo-cols', [side, main])); let n = 0;
      const next = () => { n++; if (L >= 3 && n % 3 === 0) prio(); else patient(); };
      function patient() {
        const c = r.pick(C), p = O.patient(r, c, L >= 3); let tests = 0, stage = 0, pts = 0; K.set({}); O.clear(main);
        ctx.status('Patient ' + n + ': examine, test if unsure, diagnose.');
        const others = O.sh(r, C.filter((x) => x !== c)), alike = others.filter((x) => x.s.some((s) => c.s.includes(s)));
        const dxo = O.sh(r, [c].concat(alike.slice(0, 2), others.filter((x) => !alike.includes(x))).slice(0, L >= 3 ? 6 : 4));
        const tso = O.sh(r, dxo.slice(0, 4).includes(c) ? dxo.slice(0, 4) : [c].concat(dxo.slice(0, 3)));
        const res = h('div.mgo-note', 'Tests ordered: 0 of 2');
        main.appendChild(h('div.mgo-paper', [h('div.row.sb', [h('b', p.name + ', ' + p.age), O.vitals(p.v)]), h('div', 'Presents with: ' + p.s.join(', ') + '.')]));
        const tb = O.opts(K, tso.map((x) => x.test), (i, tile) => {
          if (stage > 0 || tests >= 2 || tile.classList.contains('on')) return; tests++; tile.classList.add('on'); ctx.sfx('tick');
          life.after(450, () => { const pos = tso[i] === c; tile.classList.remove('on'); tile.classList.add(pos ? 'ok' : 'no'); res.textContent = 'Tests ordered: ' + tests + ' of 2 · ' + tso[i].test + ': ' + (pos ? 'POSITIVE' : 'negative'); });
        }, { cols: 4, multi: true, keys: ['q', 'w', 'e', 'r'] });
        tb._answer = tso.indexOf(c);
        const dx = O.opts(K, dxo.map((x) => x.n), (i, tile, tiles) => {
          stage = 1; const ok = dxo[i] === c; if (ok) pts += 0.6; tile.classList.add(ok ? 'ok' : 'no'); tiles[dxo.indexOf(c)].classList.add('ok'); ctx.sfx(ok ? 'click' : 'error');
          const sv = K.map; K.set({}); void sv;
          const txo = O.sh(r, [c].concat(O.sh(r, C.filter((x) => x !== c)).slice(0, 3)));
          const tx = O.opts(K, txo.map((x) => x.tx), (j, t2, ts2) => { const good = txo[j] === c; if (good) pts += 0.4; t2.classList.add(good ? 'ok' : 'no'); ts2[txo.indexOf(c)].classList.add('ok'); R.add(pts); ctx.stats.seen = R.n; life.after(650, next); }, { cols: 4 });
          tx._answer = txo.indexOf(c); main.appendChild(h('div.cap', 'Treatment')); main.appendChild(tx);
        }, { cols: 3 });
        dx._answer = dxo.indexOf(c);
        main.appendChild(h('div.cap', 'Order a test (optional)')); main.appendChild(tb); main.appendChild(res); main.appendChild(h('div.cap', 'Diagnosis')); main.appendChild(dx);
      }
      function prio() {
        ctx.status('Three arrive at once. Who is seen first?'); K.set({}); O.clear(main);
        const pick3 = [3, 2, 1].map((s) => r.pick(C.filter((c) => c.sev === s))), ps = O.sh(r, pick3.map((c) => O.patient(r, c, false))), best = ps.findIndex((p) => p.c.sev === 3);
        const cards = ps.map((p, i) => h('div.mgo-pt', { onclick: () => choose(i) }, [h('div.row', [h('span.kbd', i + 1), h('b', p.name + ', ' + p.age)]), O.vitals(p.v), h('div.mut', p.s.join(', '))]));
        let done = false;
        function choose(i) { if (done) return; done = true; const ok = i === best; cards[i].classList.add(ok ? 'ok' : 'no'); cards[best].classList.add('ok'); R.add(ok ? 1 : ps[i].c.sev === 2 ? 0.3 : 0); life.after(800, next); }
        K.set({ 1: () => choose(0), 2: () => choose(1), 3: () => choose(2) });
        const row = h('div.mgo-cols', cards); row._answer = best; row.classList.add('mgo-prio'); main.appendChild(row);
        main.appendChild(h('div.xs.mut', 'Red vitals and three-dot conditions cannot wait.'));
      }
      next();
    }
  });
})();

(function () {
  'use strict';
  const HC = window.HC, h = HC.h, MG = HC.minigames, O = MG._office, $ = O.$, clamp = HC.clamp;

  /* ====================================================================== 7. MANAGE (corporate manager / executive)
     cfg: { level, secs }  — staff the week, absorb an interruption (L2+); L5 alternates with a budget-allocation board round. */
  const SK = { A: 'Analysis', D: 'Design', C: 'Client' };
  const TASKS = { A: ['Q3 churn analysis', 'Pricing model', 'Audit prep', 'Forecast refresh', 'Vendor comparison', 'Fraud pattern review'], D: ['Pitch deck', 'Store signage refresh', 'App onboarding flow', 'Annual report layout', 'Trade-fair booth', 'Menu redesign'], C: ['Kestrel account review', 'Halcyon renewal call', 'Onboard a new client', 'Complaint from Solvane', 'Lunch with the port authority', 'Pennywise contract talks'] };
  const INTS = [
    { t: 'A client escalates: their launch moved up and they want you in the room today.', o: [['Pull your strongest person onto it', -0.08, -5, 0], ['Pay for weekend overtime', 0, -7, -20], ['Tell them it waits until Monday', -0.2, 0, 0]] },
    { t: 'Your best performer has an offer from a rival and wants an answer by five.', o: [['Counter with a raise', 0, 6, -18], ['Wish them well', -0.16, -9, 0], ['Promise a title next quarter', -0.05, 2, 0]] },
    { t: 'Finance trims every department. Something has to give.', o: [['Cancel the team training', 0, -11, 0], ['Drop the contractor', -0.13, 0, 0], ['Absorb it from reserves', 0, 0, -22]] },
    { t: 'Sales promised a client a feature nobody scoped.', o: [['Build it anyway', -0.15, -6, 10], ['Push back on sales', 0, 4, -9], ['Negotiate a smaller version', -0.06, 0, 0]] },
    { t: 'Half the floor is out with Harbour Fever.', o: [['Hire temps for the week', 0, 0, -19], ['Ask the healthy ones to cover', -0.05, -12, 0], ['Slip two deadlines', -0.18, 3, 0]] },
    { t: 'The office move lands in the middle of your week.', o: [['Pay movers to do it overnight', 0, 3, -16], ['Everyone packs their own desk', -0.1, -7, 0], ['Work from the Drip Theory downstairs', -0.07, 5, -6]] }
  ];
  const SIG = { 2: ['orders up {n}%, capacity sold out', 1.4], 1: ['demand firming, up {m}%', 1.15], 0: ['a flat quarter, no surprises', 1.0], '-1': ['softening, down {m}%', 0.8], '-2': ['demand down {n}%, stock piling up', 0.6] };
  MG.def('manage', {
    name: 'The Week Board', help: 'Give every task to someone who can do it without burning them out, then run the week.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el;
      const R = O.rounds(ctx, Math.round(ctx.secs / (36 + L * 3))); let wk = 0;
      const next = () => { wk++; if (L >= 5 && wk % 2 === 0) exec(); else week(); };
      const gauge = (lb, v, cls) => h('div.row', [h('span.cap', { style: { width: '62px' } }, lb), h('div.bar.grow' + (cls || ''), h('i', { style: { width: clamp(v, 0, 1) * 100 + '%' } })), h('span.num.xs', Math.round(v * 100))]);
      function week() {
        ctx.status('Week ' + wk + ': pick a task, then a person. Match the letter to their strongest bar.');
        const nm = L <= 2 ? 3 : 4, nt = nm + 1 + (L >= 3 ? 1 : 0); let mem, tasks;
        do {
          mem = []; for (let i = 0; i < nm; i++) { const best = r.pick(['A', 'D', 'C']), sk = { A: r.r(1, 3), D: r.r(1, 3), C: r.r(1, 3) }; sk[best] = r.r(4, 5); mem.push({ name: r.pick(O.FIRST), sk, best, cap: r.pick([1, 2, 2]), mood: r.r(55, 85) }); }
        } while (mem.reduce((s, m) => s + m.cap, 0) < nt - (L >= 3 ? 1 : 0) || new Set(mem.map((m) => m.name)).size < nm);
        tasks = []; for (let i = 0; i < nt; i++) { const ty = i < 3 ? 'ADC'[i] : r.pick(['A', 'D', 'C']); let nmx; do { nmx = r.pick(TASKS[ty]); } while (tasks.some((t) => t.name === nmx)); tasks.push({ name: nmx, ty, diff: r.r(1, Math.min(5, 2 + Math.ceil(L / 2))), who: -1 }); }
        r.shuffle(tasks);
        let sel = 0, bud = r.r(82, 100), ran = false;
        const fit = (m, t) => clamp(0.55 + 0.18 * (m.sk[t.ty] - t.diff), 0.1, 1);
        const tcol = h('div.col.grow', { style: { gap: '5px' } }), mcol = h('div.grid2.grow', { style: { alignContent: 'start' } });
        function paint() {
          O.clear(tcol); O.clear(mcol);
          tasks.forEach((t, i) => tcol.appendChild(h('div.mg-tile.mgo-task' + (i === sel ? '.on' : '') + (t.who >= 0 ? '.done' : ''), { onclick: () => { sel = i; paint(); } }, [h('span.kbd', i + 1), h('span.mgo-chip.' + t.ty, t.ty), h('span.grow.sm', t.name), h('span.mgo-pips', '■'.repeat(t.diff) + '□'.repeat(5 - t.diff))])));
          mem.forEach((m, i) => {
            const mine = tasks.filter((t) => t.who === i), st = tasks[sel];
            mcol.appendChild(h('div.mgo-mem' + (mine.length > m.cap ? '.over' : ''), { onclick: () => give(i) }, [
              h('div.row.sb', [h('span', [h('span.kbd', 'ABCD'[i]), ' ', h('b', m.name)]), h('span.xs.mut', mine.length + '/' + m.cap + ' slots · mood ' + m.mood)]),
              h('div.mgo-sk', ['A', 'D', 'C'].reduce((a, k) => a.concat([h('span', { style: { color: st && st.ty === k ? '#ffb52e' : null } }, k), h('div.bar' + (st && st.ty === k ? '' : '.cy'), h('i', { style: { width: m.sk[k] * 20 + '%' } }))]), [])),
              h('div.row.wrap', { style: { gap: '4px', minHeight: '20px' } }, mine.map((t) => h('span.mgo-chip.' + t.ty, { onclick: (e) => { e.stopPropagation(); if (ran) return; t.who = -1; sel = tasks.indexOf(t); paint(); } }, t.name.slice(0, 16) + ' ×')))
            ]));
          });
        }
        function give(i) { if (ran || sel < 0) return; tasks[sel].who = i; ctx.sfx('click'); const nx = tasks.findIndex((t) => t.who < 0); if (nx >= 0) sel = nx; paint(); }
        function run() {
          if (ran) return; ran = true; K.set({});
          let del = tasks.reduce((s, t) => s + (t.who >= 0 ? fit(mem[t.who], t) : 0), 0) / tasks.length;
          mem.forEach((m, i) => { const mine = tasks.filter((t) => t.who === i), over = Math.max(0, mine.length - m.cap); m.mood -= 18 * over; bud -= 12 * over; if (!mine.length) m.mood -= 6; mine.forEach((t) => { if (m.sk[t.ty] <= 1) m.mood -= 10; if (t.ty === m.best) m.mood += 6; }); });
          let mor = clamp(mem.reduce((s, m) => s + m.mood, 0) / mem.length, 0, 100);
          const fin = () => {
            const sc = Math.sqrt(clamp(del, 0, 1)) * Math.pow(clamp(mor / 100, 0, 1), 0.25) * Math.pow(clamp(bud / 100, 0, 1), 0.25);
            ctx.stats.delivery = +del.toFixed(2); ctx.stats.morale = Math.round(mor); ctx.stats.budget = Math.round(bud);
            R.add(sc); box.appendChild(h('div.mgo-note.' + (sc >= 0.6 ? 'ok' : 'no'), 'Week closed at ' + Math.round(sc * 100) + '.')); life.after(1200, next);
          };
          const box = h('div.col'); O.clear(el); el.appendChild(box);
          const bars = () => [gauge('Delivery', del), gauge('Morale', mor / 100, '.good'), gauge('Budget', bud / 100, '.cy')];
          if (L < 2) { bars().forEach((b) => box.appendChild(b)); fin(); return; }
          const ev = r.pick(INTS), tag = (v, big, lb) => (v ? h('span.pill.' + (v > 0 ? 'good' : 'bad'), lb + ' ' + (v > 0 ? '▲' : '▼').repeat(Math.abs(v) >= big ? 2 : 1)) : null);
          ctx.status('Wednesday. Something comes up.');
          box.appendChild(h('div.col', bars())); box.appendChild(h('div.mgo-paper', ev.t));
          const sim = (o) => Math.sqrt(clamp(del + o[1], 0, 1)) * Math.pow(clamp((mor + o[2]) / 100, 0, 1), 0.25) * Math.pow(clamp((bud + o[3]) / 100, 0, 1), 0.25);
          const ob = O.opts(K, ev.o.map((o) => h('span', [o[0] + '  ', tag(o[1], 0.12, 'Delivery'), ' ', tag(o[2], 8, 'Morale'), ' ', tag(o[3], 15, 'Budget')])), (i, tile) => {
            const o = ev.o[i]; del += o[1]; mor = clamp(mor + o[2], 0, 100); bud += o[3]; tile.classList.add('on'); ctx.sfx('stamp');
            O.clear(box); bars().forEach((b) => box.appendChild(b)); fin();
          }, { cols: 1 });
          ob._answer = ev.o.map(sim).reduce((b, v, i, a) => (v > a[b] ? i : b), 0); box.appendChild(ob);
        }
        O.clear(el); const km = { enter: run };
        tasks.forEach((t, i) => { km[String(i + 1)] = () => { sel = i; paint(); }; }); mem.forEach((m, i) => { km['abcd'[i]] = () => give(i); }); K.set(km);
        el.appendChild(h('div.mgo-cols', [tcol, mcol]));
        const rb = h('button.btn.pri.sm', { onclick: run }, 'Run the week'); rb.classList.add('mgo-run');
        el.appendChild(h('div.row.sb', [h('span.xs.mut', [h('span.kbd', '1-' + nt), ' task  ', h('span.kbd', 'A-' + 'ABCD'[nm - 1]), ' assign  ', h('span.kbd', 'Enter'), ' run  ·  budget ' + bud]), rb]));
        el._plan = () => tasks.map((t) => { let b = 0, bv = -1; mem.forEach((m, i) => { const load = tasks.filter((x) => x.who === i).length; const v = fit(m, t) - (load >= m.cap ? 0.5 : 0); if (v > bv) { bv = v; b = i; } }); t.who = b; return b; });
        paint();
      }
      function exec() {
        ctx.status('Board round: move the budget toward the strongest signal. Policy: no division below 10.');
        const secs = O.sh(r, Array.from(new Set(O.corps().map((c) => c.sector)))).slice(0, 4); let sg;
        do { sg = secs.map(() => r.pick([-2, -1, 0, 1, 2])); } while (sg.filter((s) => s === Math.max(...sg)).length > 1);
        const roi = sg.map((s) => SIG[s][1]), al = [25, 25, 25, 25]; let cur = 0, sent = false;
        const top = roi.indexOf(Math.max(...roi)), even = roi.reduce((a, b) => a + b, 0) / 4, best = (70 * roi[top] + 10 * (even * 4 - roi[top])) / 100;
        const grid = h('div.mgo-alloc'), pool = h('span.num'), note = h('div.mgo-note');
        const paint = () => { O.clear(grid); secs.forEach((s, i) => { grid.appendChild(h('div' + (i === cur ? '.cur' : ''), [h('span.kbd', i + 1), ' ', h('b', s), h('div.xs.mut', SIG[sg[i]][0].replace('{n}', 18 + ((i * 7 + wk) % 12)).replace('{m}', 4 + ((i * 3 + wk) % 6)))])); grid.appendChild(h('button.btn.sm', { onclick: () => adj(i, -5) }, '−')); grid.appendChild(h('div.bar', h('i', { style: { width: al[i] + '%' } }))); grid.appendChild(h('div.row', [h('span.num', { style: { width: '44px' } }, '$' + al[i] + 'M'), h('button.btn.sm', { onclick: () => adj(i, 5) }, '+')])); }); pool.textContent = 'Unallocated: $' + (100 - al.reduce((a, b) => a + b, 0)) + 'M'; };
        const adj = (i, d) => { if (sent) return; cur = i; const free = 100 - al.reduce((a, b) => a + b, 0); if (d > 0 && free < d) return; if (al[i] + d < 0) return; al[i] += d; ctx.sfx('tick'); paint(); };
        const submit = () => {
          if (sent) return; if (al.reduce((a, b) => a + b, 0) !== 100) { note.textContent = 'Allocate the full $100M first.'; note.className = 'mgo-note no'; return; }
          sent = true; const ret = al.reduce((s, a, i) => s + a * roi[i], 0) / 100 - 0.08 * al.filter((a) => a < 10).length;
          const pa = ret >= even ? 0.3 + 0.7 * clamp((ret - even) / (best - even), 0, 1) : 0.15;
          const qi = al.findIndex((a, i) => a > 0 && roi[i] !== 1); const di = qi < 0 ? al.findIndex((a) => a > 0) : qi;
          const q = O.num(r, 'A director asks: ' + secs[di] + ' got $' + al[di] + 'M and returned ' + roi[di].toFixed(2) + 'x. What came back?', al[di] * roi[di], (v) => '$' + v.toFixed(1) + 'M', { dec: 1, min: 0 });
          const host = h('div.col'); O.clear(el); el.appendChild(h('div.mgo-note.' + (pa >= 0.6 ? 'ok' : 'no'), 'Portfolio returned ' + ret.toFixed(2) + 'x (even split ' + even.toFixed(2) + 'x, best possible ' + best.toFixed(2) + 'x).')); el.appendChild(host);
          O.ask(ctx, K, life, host, q, (f) => { R.add(0.7 * pa + 0.3 * f); next(); });
        };
        O.clear(el); K.set({ 1: () => { cur = 0; paint(); }, 2: () => { cur = 1; paint(); }, 3: () => { cur = 2; paint(); }, 4: () => { cur = 3; paint(); }, arrowleft: () => adj(cur, -5), arrowright: () => adj(cur, 5), arrowup: () => { cur = (cur + 3) % 4; paint(); }, arrowdown: () => { cur = (cur + 1) % 4; paint(); }, enter: submit });
        el.appendChild(h('div.mgo-paper', 'Capital plan, $100M. Signals from the divisions this quarter:')); el.appendChild(grid);
        const sb = h('button.btn.pri.sm', { onclick: submit }, 'Present to the board'); sb.classList.add('mgo-run');
        el.appendChild(h('div.row.sb', [h('span.xs.mut', [h('span.kbd', '1-4'), ' division  ', h('span.kbd', '← →'), ' move $5M  ', h('span.kbd', 'Enter'), ' present  ·  ', pool]), sb])); el.appendChild(note);
        el._plan = () => { for (let i = 0; i < 4; i++) al[i] = i === top ? 70 : 10; paint(); };
        paint();
      }
      next();
    }
  });

  /* ====================================================================== 8. TRADE (investment broker)
     cfg: { level, secs }  — fill client limit orders on a moving tape; ctx.stats.commission ($), stats.filled, stats.expired. */
  MG.def('trade', {
    name: 'Execution Desk', help: 'Fill each client order while the price is on the right side of their limit. Better prices, better marks.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), el = ctx.el;
      const nT = L <= 1 ? 1 : L <= 3 ? 2 : 3, maxO = 1 + Math.ceil(L / 2), gap = Math.max(3.2, 7 - L * 0.7);
      const R = O.rounds(ctx, Math.round((ctx.secs / gap) * 0.7));
      ctx.stats.commission = 0; ctx.stats.filled = 0; ctx.stats.expired = 0;
      const T = O.sh(r, O.corps()).slice(0, nT).map((c) => ({ tk: c.tk, base: r.fr(12, 180), a1: 0.012, a2: 0.005, w1: 6.283 / r.fr(7, 10), w2: 6.283 / r.fr(2.6, 4), p1: r.fr(0, 6), p2: r.fr(0, 6), px: 0, hist: [], cv: null, pv: null }));
      const tapes = h('div.col', { style: { gap: '6px' } }), list = h('div.col', { style: { gap: '6px' } }), note = h('div.mgo-note');
      T.forEach((t) => { t.cv = h('canvas', { width: 300, height: 44 }); t.pv = h('span.pxv', ''); tapes.appendChild(h('div.mgo-tape', [h('span.tk', t.tk), t.cv, t.pv])); });
      el.appendChild(tapes); el.appendChild(h('div.cap', 'Client orders')); el.appendChild(list); el.appendChild(note);
      let time = 0, acc = 0, spawnIn = 0.4, orders = [], oid = 0;
      const priceAt = (t) => t.base * (1 + t.a1 * Math.sin(t.w1 * time + t.p1) + t.a2 * Math.sin(t.w2 * time + t.p2));
      const canFill = (o) => (o.buy ? o.t.px <= o.limit : o.t.px >= o.limit);
      function spawn() {
        const t = r.pick(T), buy = r.chance(0.5), u = r.fr(0.15, 0.7), amp = t.a1 + t.a2;
        const o = { id: ++oid, t, buy, u, qty: r.r(1, 20) * 100, limit: +(t.base * (1 + (buy ? -1 : 1) * u * amp)).toFixed(2), ttl: r.fr(12, 17) - L * 0.6, age: 0, rej: 0, client: O.name(r) };
        o.bar = h('i.ttl'); o.kb = h('span.kbd', '');
        o.el = h('div.mgo-ord.' + (buy ? 'buy' : 'sell'), { onclick: () => exec(o) }, [o.kb, h('b.side', buy ? 'BUY' : 'SELL'), h('span.num', o.qty + ' ' + t.tk), h('span.grow.sm', (buy ? 'at ' : 'at ') + o.limit.toFixed(2) + (buy ? ' or lower' : ' or higher')), h('span.xs.mut', o.client), o.bar]);
        orders.push(o); list.appendChild(o.el); ctx.sfx('tick');
      }
      function drop(o) { orders = orders.filter((x) => x !== o); o.el.remove(); }
      function exec(o) {
        if (!o || !orders.includes(o)) return;
        if (!canFill(o)) { o.rej++; note.textContent = 'Rejected: ' + o.t.tk + ' at ' + o.t.px.toFixed(2) + ' is ' + (o.buy ? 'above' : 'below') + ' the client limit.'; note.className = 'mgo-note no'; ctx.flash('bad'); ctx.sfx('error'); return; }
        const amp = o.t.a1 + o.t.a2, span = o.t.base * amp * (1 - o.u), edge = o.buy ? o.limit - o.t.px : o.t.px - o.limit;
        const q = Math.max(0.1, 0.6 + 0.4 * clamp(edge / span, 0, 1) - 0.15 * o.rej), fee = Math.round(o.qty * o.t.px * 0.004);
        ctx.stats.commission += fee; ctx.stats.filled++; R.add(q);
        note.textContent = 'Filled ' + o.qty + ' ' + o.t.tk + ' at ' + o.t.px.toFixed(2) + ' · execution ' + Math.round(q * 100) + ' · commission ' + $(fee); note.className = 'mgo-note ok'; ctx.sfx('cash'); drop(o);
      }
      ctx.onTick((dt) => {
        time += dt; acc += dt; spawnIn -= dt;
        if (spawnIn <= 0 && orders.length < maxO && ctx.timeLeft > 6) { spawn(); spawnIn = gap * r.fr(0.8, 1.2); }
        orders.slice().forEach((o) => { o.age += dt; o.bar.style.width = Math.max(0, 1 - o.age / o.ttl) * 100 + '%'; if (o.age >= o.ttl) { ctx.stats.expired++; R.add(0); note.textContent = o.client + '’s order expired unfilled.'; note.className = 'mgo-note no'; drop(o); } });
        const km = {}; orders.forEach((o, i) => { o.kb.textContent = i + 1; km[String(i + 1)] = () => exec(o); o.el.classList.toggle('live', canFill(o)); }); K.map = km;
        if (acc < 0.1) return; acc = 0;
        T.forEach((t) => {
          t.base *= 1 + r.fr(-0.0004, 0.0004); t.px = +priceAt(t).toFixed(2); t.hist.push(t.px); if (t.hist.length > 150) t.hist.shift();
          t.pv.textContent = t.px.toFixed(2); const g = t.cv.getContext('2d'), W = 300, H = 44; g.clearRect(0, 0, W, H);
          const lo = t.base * (1 - 0.02), hi = t.base * (1 + 0.02), y = (p) => Math.round(H - 2 - ((p - lo) / (hi - lo)) * (H - 4));
          orders.filter((o) => o.t === t).forEach((o) => { g.fillStyle = o.buy ? 'rgba(98,214,140,.55)' : 'rgba(255,100,100,.55)'; for (let x = 0; x < W; x += 6) g.fillRect(x, y(o.limit), 3, 1); });
          g.fillStyle = '#ffb52e'; t.hist.forEach((p, i) => g.fillRect(W - (t.hist.length - i) * 2, y(p), 2, 2));
        });
      });
    }
  });

  /* ====================================================================== 9. DISPATCH (logistics / taxi dispatcher)
     cfg: { level, secs, mode:'freight'|'taxi', capacity }  — route one vehicle through pickups and drop-offs against the best possible time. */
  const NODES = [['hills', 62, 50], ['downtown', 212, 42], ['intl', 356, 104], ['oldtown', 72, 164], ['ent', 214, 152], ['industrial', 96, 268], ['waterfront', 318, 252]];
  const EDGES = [[0, 1], [0, 3], [1, 4], [1, 2], [3, 4], [2, 4], [3, 5], [4, 6], [5, 6], [2, 6], [4, 5]];
  const JC = ['#3fe0e8', '#ffb52e', '#b78cff', '#62d68c'];
  MG.def('dispatch', {
    name: 'Dispatch Board', help: 'Click districts to route the vehicle. Pickups and drop-offs happen on arrival. Beat the planner’s time.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el, taxi = ctx.cfg.mode === 'taxi';
      const R = O.rounds(ctx, Math.round(ctx.secs / (17 + L * 3)));
      const D = HC.data.districts || {}, nm = NODES.map((n) => (D[n[0]] ? D[n[0]].name : n[0])), cap = ctx.cfg.capacity || (taxi && L <= 2 ? 1 : 2);
      const cv = h('canvas.mgo-map', { width: 430, height: 318 }), g = cv.getContext('2d'), side = h('div.mgo-main');
      el.appendChild(h('div.mgo-cols', [cv, side]));
      let S = null;
      function arrive(st) {
        st.jobs.forEach((j) => { if (j.s === 1 && j.to === st.cur) j.s = 2; });
        st.jobs.forEach((j) => { if (j.s === 0 && j.from === st.cur && st.jobs.filter((x) => x.s === 1).length < cap) j.s = 1; });
      }
      function solve(dist, jobs, start) {
        let best = Infinity;
        (function go(cur, t, js) {
          if (t >= best) return; if (js.every((j) => j.s === 2)) { best = t; return; }
          const load = js.filter((j) => j.s === 1).length, tg = new Set();
          js.forEach((j) => { if (j.s === 1) tg.add(j.to); else if (j.s === 0 && load < cap) tg.add(j.from); });
          tg.forEach((n) => { if (n === cur) return; const st = { cur: n, jobs: js.map((j) => ({ from: j.from, to: j.to, s: j.s })) }; arrive(st); go(n, t + dist[cur][n], st.jobs); });
        })(start, 0, jobs.map((j) => ({ from: j.from, to: j.to, s: j.s })));
        return best;
      }
      function round() {
        const w = EDGES.map((e) => Math.max(3, Math.round(Math.hypot(NODES[e[0]][1] - NODES[e[1]][1], NODES[e[0]][2] - NODES[e[1]][2]) / 22 + r.r(-2, 3))));
        const dist = NODES.map((a, i) => NODES.map((b, j) => (i === j ? 0 : 999)));
        EDGES.forEach((e, i) => { dist[e[0]][e[1]] = dist[e[1]][e[0]] = w[i]; });
        for (let k = 0; k < 7; k++) for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (dist[i][k] + dist[k][j] < dist[i][j]) dist[i][j] = dist[i][k] + dist[k][j];
        const nj = L <= 1 ? 2 : L <= 3 ? 3 : 4, jobs = [], start = taxi ? r.i(7) : 5;
        for (let i = 0; i < nj; i++) { let from, to; do { from = r.i(7); to = r.i(7); } while (from === to || jobs.some((j) => j.from === from && j.to === to)); jobs.push({ from, to, s: 0, who: taxi ? O.name(r).split(' ')[0] : r.pick(['crates', 'parcels', 'kegs', 'flowers', 'tyres', 'ice', 'servers', 'fish']) }); }
        S = { cur: start, jobs, t: 0, dist, w, trail: [start], over: false };
        S.par = solve(dist, jobs, start); arrive(S); draw(); panel();
        ctx.status((taxi ? 'Fares' : 'Loads') + ' this run: ' + nj + '. Capacity ' + cap + '. Planner’s best: ' + S.par + ' min.');
        el._best = () => { let seq = null, best = Infinity; (function go(cur, t, js, path) { if (t >= best) return; if (js.every((j) => j.s === 2)) { best = t; seq = path; return; } const load = js.filter((j) => j.s === 1).length, tg = new Set(); js.forEach((j) => { if (j.s === 1) tg.add(j.to); else if (j.s === 0 && load < cap) tg.add(j.from); }); tg.forEach((n) => { if (n === cur) return; const st = { cur: n, jobs: js.map((j) => ({ from: j.from, to: j.to, s: j.s })) }; arrive(st); go(n, t + dist[cur][n], st.jobs, path.concat(n)); }); })(S.cur, 0, S.jobs.map((j) => ({ from: j.from, to: j.to, s: j.s })), []); return seq; };
      }
      function move(n) {
        if (!S || S.over || n === S.cur || n < 0) return;
        S.t += S.dist[S.cur][n]; S.cur = n; S.trail.push(n); arrive(S); ctx.sfx('click');
        if (S.jobs.every((j) => j.s === 2)) {
          S.over = true; const p = Math.pow(clamp(S.par / S.t, 0, 1), 2); ctx.stats.runs = (ctx.stats.runs || 0) + 1; ctx.stats.minutes = (ctx.stats.minutes || 0) + S.t;
          R.add(p); ctx.status('Run complete in ' + S.t + ' min (planner: ' + S.par + ').'); life.after(950, round);
        }
        draw(); panel();
      }
      function panel() {
        O.clear(side);
        side.appendChild(h('div.row.sb', [h('span.cap', 'Clock'), h('span.mgo-big', S.t + ' min')]));
        side.appendChild(h('div.kv', [h('span', 'Planner’s best'), h('span', S.par + ' min')]));
        side.appendChild(h('div.kv', [h('span', 'On board'), h('span', S.jobs.filter((j) => j.s === 1).length + ' / ' + cap)]));
        S.jobs.forEach((j, i) => side.appendChild(h('div.li', { style: { opacity: j.s === 2 ? 0.4 : 1 } }, [h('span.mgo-seq', { style: { background: JC[i] } }, 'ABCD'[i]), h('div.grow', [h('div.t.sm', j.who), h('div.s', nm[j.from] + ' → ' + nm[j.to])]), h('span.pill' + (j.s === 1 ? '.acc' : j.s === 2 ? '.good' : ''), ['waiting', 'aboard', 'done'][j.s])])));
        side.appendChild(h('div.xs.mut', [h('span.kbd', '1-7'), ' drive to that district']));
      }
      function draw() {
        g.clearRect(0, 0, 430, 318); g.font = '10px monospace'; g.textAlign = 'center';
        EDGES.forEach((e, i) => { const a = NODES[e[0]], b = NODES[e[1]]; g.strokeStyle = '#3a3452'; g.lineWidth = 3; g.beginPath(); g.moveTo(a[1], a[2]); g.lineTo(b[1], b[2]); g.stroke(); g.fillStyle = '#0a0912'; g.fillRect((a[1] + b[1]) / 2 - 9, (a[2] + b[2]) / 2 - 7, 18, 13); g.fillStyle = '#9c95b3'; g.fillText(S.w[i], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 3); });
        NODES.forEach((n, i) => {
          const here = i === S.cur; g.fillStyle = here ? '#ffb52e' : '#29243b'; g.strokeStyle = here ? '#fff' : '#57507a'; g.lineWidth = 2; g.beginPath(); g.arc(n[1], n[2], 13, 0, 6.3); g.fill(); g.stroke();
          g.fillStyle = here ? '#1d1405' : '#efe8d8'; g.font = 'bold 12px monospace'; g.fillText(i + 1, n[1], n[2] + 4); g.font = '10px monospace'; g.fillStyle = '#9c95b3'; g.fillText(nm[i], n[1], n[2] + 27);
          let k = 0; S.jobs.forEach((j, ji) => { if (j.s === 0 && j.from === i) { g.fillStyle = JC[ji]; g.fillRect(n[1] + 15 + k * 12, n[2] - 14, 10, 10); g.fillStyle = '#0a0912'; g.font = 'bold 9px monospace'; g.fillText('ABCD'[ji], n[1] + 20 + k * 12, n[2] - 6); k++; } if (j.s < 2 && j.to === i) { g.strokeStyle = JC[ji]; g.lineWidth = 2; g.strokeRect(n[1] - 25 - k * 0, n[2] - 14 + 0, 10, 10); g.fillStyle = JC[ji]; g.font = 'bold 9px monospace'; g.fillText('ABCD'[ji], n[1] - 20, n[2] - 6); } });
        });
      }
      cv.addEventListener('click', (e) => { const b = cv.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 430, y = ((e.clientY - b.top) / b.height) * 318; move(NODES.findIndex((n) => Math.hypot(n[1] - x, n[2] - y) < 24)); });
      const km = {}; for (let i = 0; i < 7; i++) km[String(i + 1)] = () => move(i); K.set(km);
      el._move = move; round();
    }
  });
})();
