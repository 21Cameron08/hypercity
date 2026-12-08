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
    const note = h('div.mgo-note', q.type === 'ord' ? 'Pick them in order. Backspace undoes the last pick.' : q.type === 'mat' ? 'Match each highlighted item.' : '');
    if (q.type === 'mc') {
      const order = O.sh(r, q.a.map((t, i) => i));
      const box = O.opts(K, order.map((i) => q.a[i]), (i, tile, tiles) => {
        const ok = order[i] === 0; tile.classList.add(ok ? 'ok' : 'no'); tiles[order.indexOf(0)].classList.add('ok');
        life.after(wait, () => done(ok ? 1 : 0));
      }, { cols: q.a.some((t) => String(t).length > 34) ? 1 : 2 });
      box._answer = order.indexOf(0); box._kind = 'mc'; box.classList.add('mgo-ask'); host.appendChild(box);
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
      box._answer = order.map((v, i) => i).sort((x, y) => order[x] - order[y]); box._kind = 'ord'; box.classList.add('mgo-ask');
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
      lefts[0].classList.add('on'); box._answer = q.pairs.map((p, c) => rights.indexOf(c)); box._kind = 'mat'; box.classList.add('mgo-ask');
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
      const R = O.rounds(ctx, Math.round(ctx.secs / (L >= 3 ? 13 + L : 19)));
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
      const R = O.rounds(ctx, Math.round(ctx.secs / (22 - 2 * L)));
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
      const R = O.rounds(ctx, Math.round(ctx.secs / (L >= 2 ? 20 : 10)));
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
      const R = O.rounds(ctx, Math.round(ctx.secs / (9 + L)));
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
          h('b', 'Objections'), h('div', 'Hearsay: second-hand talk. Leading: counsel feeds their own witness the answer. Relevance: unrelated to any element.'),
          L >= 2 ? h('div', [h('div.sep'), h('b', 'Settlement rule'), h('div', 'Win chance = 15% + 25% per element met.'), h('div', plaintiff ? 'Trial value = chance x claim - costs. Accept offers at or above it.' : 'Exposure = chance x claim + costs. Pay demands at or below it.')]) : null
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
      const R = O.rounds(ctx, Math.round(ctx.secs / (L >= 3 ? 12.5 : 15)));
      const side = h('div.mgo-side.tight', [h('div.row.sb', [h('b', 'Field card'), h('span.mut', 'signs / test / treatment')])].concat(C.map((c) => h('div', { style: { marginTop: '3px' } }, [h('b', c.n), ' ', h('span.mgo-pips', { style: { color: c.sev === 3 ? '#ff6464' : c.sev === 2 ? '#ffcf5a' : '#62d68c' } }, '●'.repeat(c.sev)), h('div', c.s.join(', ')), h('div.mut', c.test + ' → ' + c.tx)]))));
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
        const fit = (m, t) => clamp(0.7 + 0.15 * (m.sk[t.ty] - t.diff), 0.1, 1);
        const tcol = h('div.col.grow', { style: { gap: '5px' } }), mcol = h('div.grid2.grow', { style: { alignContent: 'start' } });
        function paint() {
          O.clear(tcol); O.clear(mcol);
          tasks.forEach((t, i) => tcol.appendChild(h('div.mg-tile.mgo-task' + (i === sel ? '.on' : '') + (t.who >= 0 ? '.done' : ''), { onclick: () => { sel = i; paint(); } }, [h('span.kbd', i + 1), h('span.mgo-chip.' + t.ty, t.ty), h('span.grow.sm', t.name), h('span.mgo-pips', '■'.repeat(t.diff) + '□'.repeat(5 - t.diff))])));
          mem.forEach((m, i) => {
            const mine = tasks.filter((t) => t.who === i), st = tasks[sel];
            mcol.appendChild(h('div.mgo-mem' + (mine.length > m.cap ? '.over' : ''), { onclick: () => give(i) }, [
              h('div.row', [h('span.kbd', 'ABCD'[i]), h('b.grow', m.name), h('span.num.xs' + (mine.length > m.cap ? '.neg' : '.mut'), mine.length + '/' + m.cap)]), h('div.xs.mut', 'takes ' + m.cap + ' task' + (m.cap > 1 ? 's' : '') + ', mood ' + m.mood),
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
      const T = O.sh(r, O.corps()).slice(0, nT).map((c) => ({ tk: c.tk, base: r.fr(12, 180), a1: 0.012, a2: 0.005, w1: 6.283 / r.fr(6, 9), w2: 6.283 / r.fr(2.6, 4), p1: r.fr(0, 6), p2: r.fr(0, 6), px: 0, hist: [], cv: null, pv: null }));
      const tapes = h('div.col', { style: { gap: '6px' } }), list = h('div.col', { style: { gap: '6px' } }), note = h('div.mgo-note');
      T.forEach((t) => { t.cv = h('canvas', { width: 300, height: 36 }); t.pv = h('span.pxv', ''); tapes.appendChild(h('div.mgo-tape', [h('span.tk', t.tk), t.cv, t.pv])); });
      el.appendChild(tapes); el.appendChild(h('div.cap', 'Client orders')); el.appendChild(list); el.appendChild(note);
      let time = 0, acc = 1, spawnIn = 0.4, orders = [], oid = 0;
      const priceAt = (t) => t.base * (1 + t.a1 * Math.sin(t.w1 * time + t.p1) + t.a2 * Math.sin(t.w2 * time + t.p2));
      for (time = 0; time < 15; time += 0.1) T.forEach((t) => t.hist.push(+priceAt(t).toFixed(2)));
      const qual = (o) => { const span = o.t.base * (o.t.a1 + o.t.a2 * 0.5 - o.u * (o.t.a1 + o.t.a2)), edge = o.buy ? o.limit - o.t.px : o.t.px - o.limit; return Math.max(0.1, 0.6 + 0.4 * clamp(edge / span, 0, 1) - 0.15 * o.rej); };
      const canFill = (o) => (o.buy ? o.t.px <= o.limit : o.t.px >= o.limit);
      function spawn() {
        const t = r.pick(T), buy = r.chance(0.5), u = r.fr(0.1, 0.55), amp = t.a1 + t.a2;
        const o = { id: ++oid, t, buy, u, qty: r.r(1, 20) * 100, limit: +(t.base * (1 + (buy ? -1 : 1) * u * amp)).toFixed(2), ttl: r.fr(12.5, 16.5) - L * 0.4, age: 0, rej: 0, client: O.name(r) };
        o.bar = h('i.ttl'); o.kb = h('span.kbd', ''); o.ed = h('span.num.xs', '');
        o.el = h('div.mgo-ord.' + (buy ? 'buy' : 'sell'), { onclick: () => exec(o) }, [o.kb, h('b.side', buy ? 'BUY' : 'SELL'), h('span.num', o.qty + ' ' + t.tk), h('span.grow.sm', (buy ? 'at ' : 'at ') + o.limit.toFixed(2) + (buy ? ' or lower' : ' or higher')), o.ed, h('span.xs.mut', o.client), o.bar]);
        orders.push(o); list.appendChild(o.el); ctx.sfx('tick');
      }
      function drop(o) { orders = orders.filter((x) => x !== o); o.el.remove(); }
      function exec(o) {
        if (!o || !orders.includes(o)) return;
        if (!canFill(o)) { o.rej++; note.textContent = 'Rejected: ' + o.t.tk + ' at ' + o.t.px.toFixed(2) + ' is ' + (o.buy ? 'above' : 'below') + ' the client limit.'; note.className = 'mgo-note no'; ctx.flash('bad'); ctx.sfx('error'); return; }
        const q = qual(o), fee = Math.round(o.qty * o.t.px * 0.004);
        ctx.stats.commission += fee; ctx.stats.filled++; R.add(q);
        note.textContent = 'Filled ' + o.qty + ' ' + o.t.tk + ' at ' + o.t.px.toFixed(2) + ' · execution ' + Math.round(q * 100) + ' · commission ' + $(fee); note.className = 'mgo-note ok'; ctx.sfx('cash'); drop(o);
      }
      ctx.onTick((dt) => {
        time += dt; acc += dt; spawnIn -= dt;
        if (spawnIn <= 0 && orders.length < maxO && ctx.timeLeft > 6) { spawn(); spawnIn = gap * r.fr(0.8, 1.2); }
        orders.slice().forEach((o) => { o.age += dt; o.bar.style.width = Math.max(0, 1 - o.age / o.ttl) * 100 + '%'; if (o.age >= o.ttl) { ctx.stats.expired++; R.add(0); note.textContent = o.client + '’s order expired unfilled.'; note.className = 'mgo-note no'; drop(o); } });
        const km = {}; orders.forEach((o, i) => { o.kb.textContent = i + 1; km[String(i + 1)] = () => exec(o); const live = canFill(o); o.el.classList.toggle('live', live); o.el._q = live ? qual(o) : 0; o.el._left = o.ttl - o.age; o.ed.textContent = live ? 'mark ' + Math.round(qual(o) * 100) : ''; o.ed.className = 'num xs ' + (live ? 'pos' : 'mut'); }); K.map = km;
        if (acc < 0.1) return; acc = 0;
        T.forEach((t) => {
          t.base *= 1 + r.fr(-0.0004, 0.0004); t.px = +priceAt(t).toFixed(2); t.hist.push(t.px); if (t.hist.length > 150) t.hist.shift();
          t.pv.textContent = t.px.toFixed(2); const g = t.cv.getContext('2d'), W = 300, H = 36; g.clearRect(0, 0, W, H);
          const lo = t.base * (1 - 0.02), hi = t.base * (1 + 0.02), y = (p) => Math.round(H - 2 - ((p - lo) / (hi - lo)) * (H - 4));
          orders.filter((o) => o.t === t).forEach((o) => { g.fillStyle = o.buy ? 'rgba(98,214,140,.55)' : 'rgba(255,100,100,.55)'; for (let x = 0; x < W; x += 6) g.fillRect(x, y(o.limit), 3, 1); });
          g.fillStyle = '#ffb52e'; t.hist.forEach((p, i) => g.fillRect(W - (t.hist.length - i) * 2, y(p), 2, 2));
        });
      });
    }
  });

  /* ====================================================================== 9. DISPATCH (logistics / taxi dispatcher)
     cfg: { level, secs, mode:'freight'|'taxi', capacity }  — route one vehicle through pickups and drop-offs against the best possible time. */
  const NODES = [['hills', 62, 50], ['downtown', 212, 42], ['intl', 356, 104], ['oldtown', 72, 164], ['ent', 214, 152], ['industrial', 96, 268], ['waterfront', 318, 252], ['suburb', 382, 184], ['yards', 390, 270]];
  const EDGES = [[0, 1], [0, 3], [1, 4], [1, 2], [3, 4], [2, 4], [3, 5], [4, 6], [5, 6], [2, 6], [4, 5], [2, 7], [6, 7], [7, 8], [6, 8]];
  const NN = NODES.length;
  const JC = ['#3fe0e8', '#ffb52e', '#b78cff', '#62d68c'];
  MG.def('dispatch', {
    name: 'Dispatch Board', help: 'Click districts to route the vehicle. Pickups and drop-offs happen on arrival. Beat the planner’s time.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el, taxi = ctx.cfg.mode === 'taxi';
      const R = O.rounds(ctx, Math.round(ctx.secs / (11 + L * 1.5)));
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
        for (let k = 0; k < NN; k++) for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) if (dist[i][k] + dist[k][j] < dist[i][j]) dist[i][j] = dist[i][k] + dist[k][j];
        const nj = L <= 1 ? 2 : L <= 3 ? 3 : 4, jobs = [], start = taxi ? r.i(NN) : 5;
        for (let i = 0; i < nj; i++) { let from, to; do { from = r.i(NN); to = r.i(NN); } while (from === to || jobs.some((j) => j.from === from && j.to === to)); jobs.push({ from, to, s: 0, who: taxi ? O.name(r).split(' ')[0] : r.pick(['crates', 'parcels', 'kegs', 'flowers', 'tyres', 'ice', 'servers', 'fish']) }); }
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
        side.appendChild(h('div.xs.mut', [h('span.kbd', '1-' + NN), ' drive there. Solid tag = pickup, outlined = drop-off.']));
      }
      function draw() {
        g.clearRect(0, 0, 430, 318); g.font = '10px monospace'; g.textAlign = 'center';
        EDGES.forEach((e, i) => { const a = NODES[e[0]], b = NODES[e[1]]; g.strokeStyle = '#3a3452'; g.lineWidth = 3; g.beginPath(); g.moveTo(a[1], a[2]); g.lineTo(b[1], b[2]); g.stroke(); g.fillStyle = '#0a0912'; g.fillRect((a[1] + b[1]) / 2 - 9, (a[2] + b[2]) / 2 - 7, 18, 13); g.fillStyle = '#9c95b3'; g.fillText(S.w[i], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 3); });
        NODES.forEach((n, i) => {
          const here = i === S.cur; g.fillStyle = here ? '#ffb52e' : '#29243b'; g.strokeStyle = here ? '#fff' : '#57507a'; g.lineWidth = 2; g.beginPath(); g.arc(n[1], n[2], 13, 0, 6.3); g.fill(); g.stroke();
          g.fillStyle = here ? '#1d1405' : '#efe8d8'; g.font = 'bold 12px monospace'; g.fillText(i + 1, n[1], n[2] + 4); g.font = '10px monospace'; g.fillStyle = '#9c95b3'; g.fillText(nm[i], n[1], n[2] + 27);
          let k = 0, kd = 0; S.jobs.forEach((j, ji) => { if (j.s === 0 && j.from === i) { g.fillStyle = JC[ji]; g.fillRect(n[1] + 15 + k * 12, n[2] - 14, 10, 10); g.fillStyle = '#0a0912'; g.font = 'bold 9px monospace'; g.fillText('ABCD'[ji], n[1] + 20 + k * 12, n[2] - 6); k++; } if (j.s < 2 && j.to === i) { g.strokeStyle = JC[ji]; g.lineWidth = 2; g.strokeRect(n[1] - 25.5 - kd * 13, n[2] - 13.5, 10, 10); g.fillStyle = JC[ji]; g.font = 'bold 9px monospace'; g.fillText('ABCD'[ji], n[1] - 20.5 - kd * 13, n[2] - 5); kd++; } });
        });
      }
      cv.addEventListener('click', (e) => { const b = cv.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 430, y = ((e.clientY - b.top) / b.height) * 318; move(NODES.findIndex((n) => Math.hypot(n[1] - x, n[2] - y) < 24)); });
      const km = {}; for (let i = 0; i < NN; i++) km[String(i + 1)] = () => move(i); K.set(km);
      el._move = move; round();
    }
  });
})();

(function () {
  'use strict';
  const HC = window.HC, h = HC.h, MG = HC.minigames, O = MG._office, $ = O.$, $c = O.$c, clamp = HC.clamp;
  const N = O.num, M = O.mc, OR = O.ord, MA = O.mat;
  const km = (v) => v.toLocaleString() + ' km', pc = (v) => v + '%', f1 = (v) => v.toFixed(1);
  const dist4 = (r, key) => O.sh(r, O.dists()).slice(0, 4).sort((a, b) => b[key] - a[key]);
  const cref = (list) => list.map((c) => c.n + ': ' + c.s.join(', ') + ' · test: ' + c.test + ' · treat: ' + c.tx + ' · urgency ' + c.sev + '/3').join('\n');
  const c3 = (r, c) => O.sh(r, [c].concat(O.sh(r, O.COND.filter((x) => x !== c)).slice(0, 2)));

  /* ====================================================================== 10. EXAM question bank
     Every entry is a template (rng) -> question; numbers and cases are re-rolled on each sitting. */
  O.EXAMS = {
    mechanics: [
      (r) => { const hrs = r.r(2, 6), rate = r.pick([65, 80, 95]), parts = r.r(4, 30) * 10; return N(r, `A brake job takes ${hrs} hours at $${rate}/hr plus $${parts} in parts. What is the bill?`, hrs * rate + parts, $); },
      (r) => { const spec = r.r(30, 36), now = spec - r.r(3, 9); return N(r, `The door sticker says ${spec} psi. The gauge reads ${now}. How much air do you add?`, spec - now, (v) => v + ' psi', { min: 1 }); },
      () => M('A car pulls hard to the left only when braking. Where do you look first?', ['Front brake calipers and pads', 'Spark plugs', 'Wiper motor', 'Radio fuse']),
      () => OR('Put the roadside wheel change in order.', ['Loosen the wheel nuts a half-turn', 'Jack the car up', 'Swap the wheel', 'Lower the car', 'Tighten the nuts in a star pattern']),
      () => M('The engine cranks but will not fire. The fuel needle rests on E. First check?', ['Whether there is fuel in the tank', 'Replace the starter motor', 'Rebuild the gearbox', 'Rotate the tyres']),
      (r) => { const iv = r.pick([8000, 10000, 12000]), last = r.r(20, 90) * 1000, now = last + r.r(2, iv / 1000 - 1) * 1000; return N(r, `Oil is due every ${iv.toLocaleString()} km. Last change at ${last.toLocaleString()} km; the odometer now shows ${now.toLocaleString()} km. How far until the next one?`, last + iv - now, km, { min: 0 }); },
      () => MA('Match the symptom to the system.', [['Squeal when stopping', 'Brake pads'], ['Battery light glowing', 'Charging system'], ['Sweet-smelling white smoke', 'Cooling system'], ['Clicking on full-lock turns', 'Drive joints']]),
      () => M('Before you slide under a car raised on a jack, you must:', ['Set it on axle stands', 'Ask a friend to hold the jack', 'Leave the engine running', 'Work quickly']),
      (r) => { const l = r.r(30, 60), d = r.pick([400, 500, 600, 800]); return N(r, `A Kestrel Finch burned ${l} litres over ${d} km. Litres per 100 km?`, (l / d) * 100, f1, { dec: 1, min: 0.1 }); },
      (r) => { const v = r.pick([11.6, 11.9, 12.6, 12.7]); return M(`Engine off, the battery reads ${v} V. (Healthy is about 12.6 V; under 12.0 V is flat.)`, v < 12 ? ['Flat: charge and re-test it', 'Healthy: look elsewhere', 'Overcharged: replace the alternator', 'Scrap the car'] : ['Healthy: look elsewhere', 'Flat: charge and re-test it', 'Overcharged: replace the alternator', 'Scrap the car']); },
      (r) => { const c = r.r(4, 30) * 10, m = r.pick([20, 25, 40, 50]); return N(r, `A part costs the shop $${c}. Shop markup is ${m}%. What does the customer pay?`, c * (1 + m / 100), $); },
      () => M('A customer says only: "It makes a noise." What do you do first?', ['Road-test it to reproduce the noise', 'Replace the exhaust', 'Quote for new tyres', 'Turn the radio up']),
      () => OR('Order a proper diagnosis.', ['Listen to the complaint', 'Reproduce the fault', 'Inspect and test', 'Repair', 'Test-drive to confirm']),
      () => M('The temperature needle hits red on Harbour Drive. Best action?', ['Pull over, shut off, and let it cool before opening anything', 'Open the radiator cap at once', 'Drive faster for more airflow', 'Hose the engine while it runs']),
      (r) => { const now = r.r(5, 10), wear = r.pick([1, 2]); return N(r, `Brake pads are ${now} mm thick, the minimum is 3 mm, and they lose ${wear} mm per 10,000 km. How many km are left in them?`, ((now - 3) / wear) * 10000, km, { min: 0 }); }
    ],
    electrical: [
      (r) => { const R = r.pick([4, 6, 8, 12]), I = r.r(2, 10); return N(r, `A heater element of ${R} ohms sits on a ${R * I} V supply. Current = volts / ohms. How many amps flow?`, I, (v) => v + ' A', { min: 1 }); },
      (r) => { const V = r.pick([120, 230]), I = r.r(2, 12); return N(r, `Power = volts x amps. A tool draws ${I} A at ${V} V. How many watts?`, V * I, (v) => v.toLocaleString() + ' W'); },
      () => M('Before touching any wiring you:', ['Switch off the breaker and test that the circuit is dead', 'Wear thicker shoes', 'Work with one hand in your pocket', 'Ask if anyone feels a tingle']),
      () => OR('Replace a ceiling light safely.', ['Switch off the breaker', 'Test that the circuit is dead', 'Disconnect the old fitting', 'Connect the new fitting', 'Restore power and test']),
      (r) => { const cap = r.pick([15, 20]), a = r.r(4, 9), b = r.r(3, 8), c = r.r(2, 7), t = a + b + c; return M(`A ${cap} A circuit feeds a kettle (${a} A), a heater (${b} A) and a dryer (${c} A), all running. What happens?`, t > cap ? [`${t} A exceeds ${cap} A: the breaker trips`, `${t} A is within ${cap} A: all fine`, 'The lights get brighter', 'The meter runs backwards'] : [`${t} A is within ${cap} A: all fine`, `${t} A exceeds ${cap} A: the breaker trips`, 'The lights get brighter', 'The meter runs backwards']); },
      () => MA('Match the device to its job.', [['Breaker', 'Cuts power on overload'], ['Leak-trip (RCD)', 'Cuts power when current strays to earth'], ['Earth wire', 'Safe path for fault current'], ['Junction box', 'Encloses wire joins']]),
      (r) => { const kw = r.pick([1, 2, 3]), hrs = r.r(2, 9), rate = r.pick([0.2, 0.25, 0.3]); return N(r, `A ${kw} kW heater runs ${hrs} hours. Brightgrid charges $${rate.toFixed(2)} per kWh. Cost?`, kw * hrs * rate, $c, { dec: 2, min: 0.01 }); },
      (r) => { const V = r.pick([12, 24, 120]); return N(r, `Two identical bulbs are wired in series across ${V} V. What voltage does each bulb see?`, V / 2, (v) => v + ' V', { wrong: [V, V * 2, V / 4] }); },
      (r) => { const R = r.pick([10, 20, 40, 100]); return N(r, `Two ${R}-ohm resistors in SERIES add up. Total resistance?`, R * 2, (v) => v + ' ohms', { wrong: [R / 2, R, R * 4] }); },
      () => M('A basement is flooded above the sockets and the power is still on. You:', ['Stay out and isolate at the main switch from a dry spot', 'Wade in wearing rubber boots', 'Unplug things quickly by hand', 'Wait for the water to conduct the fault away']),
      (r) => { const n = r.r(3, 8), len = r.r(8, 20); return N(r, `Rewiring ${n} rooms needs ${len} m of cable each, plus 10% for waste. How many metres do you order?`, Math.round(n * len * 1.1), (v) => v + ' m'); },
      () => M('The breaker trips whenever the kettle and heater run together on one circuit. Correct fix?', ['Move one appliance to a separate circuit', 'Fit a bigger breaker on the same cable', 'Tape the breaker in the on position', 'Use a thinner extension lead']),
      () => M('You must work near overhead lines. Which ladder?', ['Fibreglass, kept well clear of the lines', 'Aluminium, it is lighter', 'Any ladder if it is dry', 'A wet wooden one']),
      (r) => { const call = r.pick([45, 60, 75]), hrs = r.r(1, 5), rate = r.pick([70, 85]), mat = r.r(2, 15) * 10; return N(r, `Quote: $${call} call-out, ${hrs} hours at $${rate}, $${mat} materials. Total?`, call + hrs * rate + mat, $); },
      () => OR('Order a fault-find.', ['Ask what happened', 'Look for visible damage', 'Isolate the circuit', 'Test section by section', 'Repair and re-test'])
    ],
    culinary: [
      (r) => { const a = r.pick([4, 6]), g = r.r(2, 9) * 100, b = a * r.pick([2, 3, 5]); return N(r, `A recipe for ${a} uses ${g} g of flour. How much for ${b}?`, (g * b) / a, (v) => v.toLocaleString() + ' g'); },
      () => M('You just cut raw chicken. The salad is next. You:', ['Switch to a clean board and knife, wash hands', 'Wipe the board on your apron', 'Flip the board over', 'Rinse the lettuce on the same board']),
      () => OR('Run one ticket through the line.', ['Read the ticket', 'Fire the mains', 'Plate', 'Garnish', 'Send to the pass']),
      (r) => { const cost = r.r(3, 9), price = cost * r.pick([3, 4, 5]); return N(r, `A plate costs $${cost} in ingredients and sells for $${price}. Food cost percentage?`, (cost / price) * 100, pc, { min: 1 }); },
      () => MA('Match the station to its work.', [['Grill', 'Searing steaks'], ['Cold larder', 'Salads and dressings'], ['Pastry', 'Desserts'], ['Sauce', 'Stocks and reductions']]),
      () => M('A pan of oil catches fire. You:', ['Kill the heat and smother it with a lid', 'Throw water on it', 'Carry it to the sink', 'Fan it with a towel']),
      (r) => { const a = r.r(8, 14), b = r.r(3, 7); return N(r, `Steak takes ${a} minutes, greens take ${b}. To finish together, how long after the steak do you start the greens?`, a - b, (v) => v + ' min', { min: 0 }); },
      () => M('"First in, first out" in the walk-in means:', ['Use the oldest stock first', 'Serve the first customer first', 'The newest delivery goes in front', 'The first cook in is first to leave']),
      (r) => { const kg = r.r(4, 12), y = r.pick([40, 50, 60]), p = r.pick([100, 125, 200]); return N(r, `${kg} kg of whole fish yields ${y}% fillet. Portions are ${p} g. How many portions?`, Math.floor((kg * 1000 * y) / 100 / p), String, { min: 1 }); },
      () => M('The sauce is too salty. Best rescue?', ['Stretch it with unsalted stock and re-balance', 'Add more salt to even it out', 'Serve it colder', 'Hide it under cheese']),
      (r) => { const n = r.r(4, 8), t = r.r(3, 5), m = n * r.r(3, 6); return N(r, `A Bun Baron fryer basket holds ${n} portions and takes ${t} minutes. A coach party orders ${m}. Minimum frying time with one basket?`, (m / n) * t, (v) => v + ' min'); },
      () => M('A guest says they have a nut allergy. You:', ['Tell the chef, check every ingredient, use clean equipment', 'Pick the nuts off the plate', 'Say it is probably fine', 'Serve it and watch them']),
      (r) => { const cost = r.r(3, 12), fc = r.pick([25, 30, 40]); return N(r, `A dish costs $${cost} to make. The owner wants a ${fc}% food cost. Menu price?`, (cost / fc) * 100, $c, { dec: 2, min: 0.5 }); },
      (r) => { const t = r.pick([2, 4, 7, 9]); return M(`Port Verity Health Code: cold food is held at 5°C or below. The fridge display reads ${t}°C.`, t > 5 ? ['Move the food, log it, get the fridge fixed', 'Fine, carry on', 'Turn the display off', 'Add ice to the soup'] : ['Fine, log the reading and carry on', 'Throw everything out', 'Turn the fridge warmer', 'Call the fire brigade']); },
      () => OR('Set up your station before service.', ['Read the prep list', 'Gather ingredients', 'Chop and portion', 'Label and store', 'Wipe down the station'])
    ],
    bartending: [
      (r) => { const cost = r.r(1, 4), price = cost * r.pick([4, 5]); return N(r, `A cocktail uses $${cost} of ingredients and sells for $${price}. Pour cost percentage?`, (cost / price) * 100, pc, { min: 1 }); },
      (r) => { const p = r.pick([25, 30, 50]); return N(r, `A 750 ml bottle, ${p} ml per pour, no spillage. How many pours?`, 750 / p, String, { min: 1 }); },
      () => OR('Build a long drink.', ['Fill the glass with ice', 'Pour the spirit', 'Top with the mixer', 'Stir once', 'Garnish']),
      () => M('A regular is slurring and unsteady and orders another double. You:', ['Stop serving, offer water, help arrange a ride', 'Serve it, they tip well', 'Serve a single instead', 'Ignore them until they leave']),
      (r) => { const age = r.pick([18, 19, 20, 21, 24, 30]); return M(`Port Verity serving age is 21. The ID in your hand is valid and shows age ${age}.`, age >= 21 ? ['Serve them', 'Refuse service', 'Serve only a half', 'Keep the ID'] : ['Refuse alcohol politely', 'Serve them', 'Serve if a friend vouches', 'Serve only beer']); },
      (r) => { const n = r.r(3, 8), p = r.r(6, 14), t = r.pick([10, 15, 20]); return N(r, `${n} drinks at $${p} each, and the guest adds a ${t}% tip. What do they hand over?`, n * p * (1 + t / 100), $c, { dec: 2, min: 1 }); },
      () => MA('Match the glass to the pour.', [['Highball', 'Spirit and mixer over ice'], ['Coupe', 'Shaken and served up'], ['Pint', 'Saltgate lager'], ['Shot glass', 'A neat measure']]),
      (r) => { const bill = r.r(11, 47), paid = r.pick([50, 100]); return N(r, `The tab is $${bill}. They pay with a $${paid} note. Change?`, paid - bill, $, { min: 0 }); },
      () => M('Four deep at the bar on a Friday. Who do you serve next?', ['Whoever has waited longest', 'Whoever waves cash highest', 'Your friends', 'The loudest']),
      () => M('Which drink gets shaken rather than stirred?', ['One with citrus juice in it', 'Spirit over ice only', 'A pint of lager', 'A glass of red']),
      (r) => { const p = r.r(8, 16), d = r.pick([25, 50]); return N(r, `Happy hour takes ${d}% off a $${p} cocktail. Price?`, p * (1 - d / 100), $c, { dec: 2, min: 0.5 }); },
      () => OR('Close the bar.', ['Call last orders', 'Collect glasses', 'Cash out the till', 'Clean down', 'Lock up']),
      () => M('A glass shatters over the ice well. You:', ['Empty all the ice, clean the well, refill', 'Pick out the big pieces', 'Stir the ice to check', 'Use that ice for water only']),
      (r) => { const l = r.pick([30, 50]); return N(r, `A ${l}-litre keg, half-litre pints, 10% lost to foam. How many pints do you sell?`, Math.floor((l * 0.9) / 0.5), String, { min: 1 }); },
      (r) => { const k = r.pick([2, 3]); return N(r, `House recipe "Harbour Fog": 2 parts spirit, 1 part citrus, top with soda. A round of ${k} needs how many parts of spirit?`, 2 * k, String, { wrong: [k, 3 * k, 2] }); }
    ],
    security: [
      () => M('On camera you see someone pocket a watch at the counter. You:', ['Keep them in view and radio your supervisor', 'Tackle them', 'Lock every door', 'Shout across the shop']),
      () => OR('Handle an incident.', ['Observe', 'Report by radio', 'Secure the area', 'Help responders', 'Write the log']),
      (r) => { const c = r.r(5, 9), m = r.r(3, 6), hrs = r.pick([6, 8]); return N(r, `A patrol has ${c} checkpoints at ${m} minutes each. How many full patrols fit in a ${hrs}-hour shift?`, Math.floor((hrs * 60) / (c * m)), String, { min: 1 }); },
      () => M('The fire alarm sounds in a tower on Crown Exchange. You direct people to:', ['The stairs and marked exits', 'The lifts, they are faster', 'Stay at their desks', 'The roof']),
      () => MA('Match the tool to its use.', [['Radio', 'Call for backup'], ['Logbook', 'Record what happened'], ['CCTV', 'Review footage'], ['Access card', 'Open staff doors']]),
      (r) => { const cams = r.r(4, 12), gb = r.pick([2, 5]), disk = cams * gb * r.r(5, 20); return N(r, `${cams} cameras each fill ${gb} GB a day. The recorder holds ${disk} GB. How many days of footage?`, disk / (cams * gb), (v) => v + ' days', { min: 1 }); },
      () => M('Someone at the staff door says they forgot their badge. You:', ['Walk them to reception to be verified', 'Let them in, they look tired', 'Lend them your card', 'Ask them to tailgate someone']),
      () => M('A customer is shouting at a cashier. First move?', ['Stay calm, keep a little distance, talk them down', 'Grab their arm', 'Shout louder', 'Walk away']),
      (r) => { const cap = r.r(2, 6) * 100, inn = cap - r.r(10, 90), out = r.r(5, inn - 20 > 5 ? 60 : 6); return N(r, `Club capacity ${cap}. The clicker shows ${inn} in and ${out} out. How many more may enter?`, cap - (inn - out), String, { min: 0 }); },
      () => M('You find a wallet in the lobby. You:', ['Log it and lock it in lost property', 'Check it for cash first', 'Leave it on a bench', 'Post a photo of the ID online']),
      (r) => { const age = r.pick([19, 20, 21, 22, 35]); return M(`Door policy at a Glow nightclub: 21 and over. Valid ID shows ${age}.`, age >= 21 ? ['Admit them', 'Turn them away', 'Admit for a fee', 'Hold the ID'] : ['Turn them away politely', 'Admit them', 'Admit if the queue is short', 'Admit if they are with a regular']); },
      () => OR('Evacuate a floor.', ['Sound the alarm', 'Guide people to the exits', 'Check rooms on your route', 'Count heads at the assembly point', 'Report to the fire officer']),
      (r) => { const st = r.pick([20, 21, 22]), iv = r.pick([40, 45, 50]), n = r.r(3, 5), t = st * 60 + iv * (n - 1); return M(`Shift starts ${st}:00 with a patrol, then one every ${iv} minutes. When does patrol number ${n} begin?`, [t, t + iv, t - iv, t + 15].map((x) => Math.floor(x / 60) % 24 + ':' + ('0' + (x % 60)).slice(-2))); },
      () => M('You watch a colleague slip stock into their bag. You:', ['Report it to your supervisor', 'Ask for a share', 'Pretend you saw nothing', 'Confront them in front of customers']),
      () => M('Which of these is NOT part of a guard’s job?', ['Issuing fines and arrest warrants', 'Checking badges', 'Writing incident logs', 'Watching the cameras'])
    ],
    realestate: [
      (r) => { const p = r.r(18, 95) * 10000, c = r.pick([2, 3, 5]); return N(r, `A flat sells for ${$(p)}. Your commission is ${c}%. What do you earn?`, (p * c) / 100, $); },
      (r) => { const rent = r.r(25, 90) * 10, p = rent * 16 * r.pick([10, 20, 25]); return N(r, `A Port Verity year is 16 weeks. A unit rents for $${rent} a week and costs ${$(p)}. Yearly rental yield?`, ((rent * 16) / p) * 100, pc, { min: 1 }); },
      (r) => { const p = r.r(15, 90) * 10000; return N(r, `The bank wants 20% down on a ${$(p)} townhouse. Down payment?`, p * 0.2, $); },
      (r) => { const m = r.r(4, 12) * 10, p = m * r.r(30, 90) * 100; return N(r, `${$(p)} for ${m} square metres. Price per square metre?`, p / m, $); },
      (r) => { const b = r.r(30, 80) * 10, beds = r.pick([1, 2]), ds = O.sh(r, O.dists()); const good = `${beds}-bed, $${b - r.r(1, 5) * 10}/wk, ${ds[0].name}`; return M(`Client: "${beds} bedroom${beds > 1 ? 's' : ''}, no more than $${b} a week, and it must be in ${ds[0].name}."`, [good, `${beds}-bed, $${b + 60}/wk, ${ds[0].name}`, `${beds}-bed, $${b - 40}/wk, ${ds[1].name}`, `${beds + 1}-bed, $${b + 150}/wk, ${ds[2].name}`]); },
      (r) => MA('Match the district to how the city describes it.', O.sh(r, O.dists()).slice(0, 4).map((d) => [d.name, d.kind])),
      (r) => { const p = r.r(20, 90) * 10000, d = r.pick([10, 20, 25]); return N(r, `Price ${$(p)}, ${d}% down. How big is the mortgage?`, p * (1 - d / 100), $); },
      () => M('You know the roof leaks. A buyer asks about the roof. You:', ['Disclose the leak', 'Say it has "character"', 'Change the subject', 'Show the flat only on dry days']),
      () => OR('Order a sale.', ['List the property', 'Hold viewings', 'Receive an offer', 'Inspection', 'Closing']),
      (r) => { const v = r.r(20, 90) * 10000, rate = r.pick([0.05, 0.1]); return N(r, `Weekly property tax is ${rate}% of value. On a ${$(v)} home?`, (v * rate) / 100, $); },
      (r) => { const d = dist4(r, 'propValue'); return M('Which of these districts commands the highest property values?', d.map((x) => x.name)); },
      (r) => { const v = r.r(20, 90) * 10000, g = r.pick([5, 8, 10, 12]); return N(r, `A ${$(v)} loft appreciates ${g}% this year. New value?`, v * (1 + g / 100), $); },
      () => M('A seller needs to move in two weeks. Which offer suits them?', ['Slightly lower, all cash, closes in a week', 'Highest price, subject to the buyer selling their own home', 'Highest price, financing not yet approved', 'An offer that expires tomorrow with no deposit']),
      (r) => { const c = r.r(6, 40) * 1000, s = r.pick([40, 50, 60]); return N(r, `A ${$(c)} commission is split: you keep ${s}%, the agency keeps the rest. Your share?`, (c * s) / 100, $); },
      (r) => { const rent = r.r(25, 95) * 10; return N(r, `PVMC §22-031: a deposit may not exceed two weeks’ rent. Rent is $${rent} a week. Maximum deposit?`, rent * 2, $, { wrong: [rent, rent * 4, rent * 3] }); }
    ],
    cdl: [
      (r) => { const d = r.pick([60, 90, 120, 150]), s = r.pick([30, 45, 60]); return N(r, `${d} km at a steady ${s} km/h. Driving time in minutes?`, (d / s) * 60, (v) => v + ' min', { min: 1 }); },
      () => M('The light turns amber as you approach with a loaded trailer. You:', ['Stop if you can do so safely', 'Accelerate hard', 'Sound the horn and continue', 'Swerve into the other lane']),
      () => M('A pedestrian steps onto a marked crossing ahead. You:', ['Stop and let them cross', 'Flash your lights and keep going', 'Drive around them', 'Rev the engine']),
      () => OR('Order the pre-trip inspection.', ['Walk around the vehicle', 'Check tyres and lights', 'Check fluids', 'Test the brakes', 'Check the paperwork']),
      () => MA('Match the maker to what it builds.', [['Kestrel', 'Sensible family cars'], ['Brusk', 'Pickups and vans'], ['Valenti', 'Hand-built supercars'], ['Longhaul', 'Freight and warehousing']]),
      () => M('Heavy rain on the Rustwater flyover. You:', ['Slow down and double your following gap', 'Keep speed, use hazards', 'Tailgate the truck ahead for shelter', 'Switch off your lights to reduce glare']),
      (r) => { const sign = r.pick([3.6, 3.8, 4.0, 4.2]), t = +(sign + r.pick([-0.3, -0.1, 0.1, 0.3])).toFixed(1); return M(`Bridge sign: ${sign.toFixed(1)} m. Your rig stands ${t.toFixed(1)} m.`, t < sign ? ['It fits: proceed slowly', 'It does not fit: find another route', 'Let some air out of the tyres', 'Take it at speed'] : ['It does not fit: find another route', 'It fits: proceed slowly', 'Take it at speed', 'Duck']); },
      (r) => { const n = r.r(6, 18), kg = r.pick([400, 500, 650]), cap = r.pick([6000, 8000, 10000]), t = n * kg; return M(`${n} pallets at ${kg} kg each. The truck is rated for ${cap.toLocaleString()} kg.`, t > cap ? [`${t.toLocaleString()} kg: overloaded, take some off`, `${t.toLocaleString()} kg: legal, go`, 'Weight does not matter in town', 'Stack them higher'] : [`${t.toLocaleString()} kg: legal, go`, `${t.toLocaleString()} kg: overloaded, take some off`, 'Weight does not matter in town', 'Add more to save a trip']); },
      () => M('You catch yourself drifting lanes at 3 AM. You:', ['Pull into a rest stop and sleep', 'Open the window and push on', 'Turn the radio up', 'Drive faster to finish sooner']),
      () => M('Reversing into a dock you cannot see behind the trailer. You:', ['Get out and look, or use a spotter', 'Reverse until you hear something', 'Trust the mirrors alone', 'Ask the receiver to move the dock']),
      (r) => { const l = r.r(40, 200), p = r.pick([1.5, 1.8, 2.1]); return N(r, `${l} litres at Solvane’s $${p.toFixed(2)} a litre. Fuel bill?`, l * p, $c, { dec: 2, min: 1 }); },
      () => M('Sirens behind you on Lumen Street. You:', ['Pull to the right and stop', 'Speed up to stay ahead', 'Brake hard in lane', 'Follow the ambulance through']),
      (r) => { const max = 10, done = r.r(5, 9), need = r.r(1, 4); return M(`Verity Road Code allows ${max} hours of driving per shift. You have driven ${done}. The next leg takes ${need}.`, done + need <= max ? ['Legal: you may take it', 'Illegal: hand it over or rest', 'Legal only at night', 'Legal if you skip lunch'] : ['Illegal: hand it over or rest', 'Legal: you may take it', 'Legal if you drive faster', 'Legal if nobody checks']); },
      () => M('Port Verity drives on the right. On a two-way street your vehicle keeps to:', ['The right-hand lane', 'The left-hand lane', 'The centre line', 'Whichever is emptier']),
      () => OR('Load a box truck.', ['Chock the wheels', 'Heaviest pallets low and forward', 'Strap the load', 'Close and latch the doors', 'Remove the chocks and go'])
    ],
    accounting: [
      (r) => { const rev = r.r(20, 90) * 1000, ex = r.r(10, 19) * 1000; return N(r, `Revenue ${$(rev)}, expenses ${$(ex)}. Profit?`, rev - ex, $); },
      (r) => { const l = r.r(20, 80) * 1000, e = r.r(10, 60) * 1000; return N(r, `Assets = liabilities + equity. Liabilities ${$(l)}, equity ${$(e)}. Assets?`, l + e, $); },
      (r) => { const rev = r.r(4, 20) * 10000, m = r.pick([20, 25, 40, 60]); return N(r, `Sales ${$(rev)}, cost of goods ${$(rev * (1 - m / 100))}. Gross margin percentage?`, m, pc, { min: 1 }); },
      () => M('The firm buys a delivery van for cash. What happens to total assets?', ['Unchanged: cash falls, vehicles rise', 'They fall by the price', 'They rise by the price', 'They double']),
      (r) => { const yrs = r.pick([4, 5, 8]), salv = r.r(1, 5) * 1000, cost = salv + yrs * r.r(1, 6) * 1000; return N(r, `Equipment costs ${$(cost)}, lasts ${yrs} years, scrap value ${$(salv)}. Straight-line depreciation per year?`, (cost - salv) / yrs, $); },
      (r) => { const s = r.r(5, 90) * 10; return N(r, `Port Verity sales tax is 8%. Subtotal $${s}. Tax due?`, s * 0.08, $c, { dec: 2, min: 0.01 }); },
      (r) => { const hrs = r.r(20, 40), w = r.r(12, 30), wh = r.pick([10, 15, 20]); return N(r, `${hrs} hours at $${w}/hr with ${wh}% withheld. Take-home pay?`, hrs * w * (1 - wh / 100), $c, { dec: 2, min: 1 }); },
      () => MA('Match the report to what it shows.', [['Income statement', 'Profit over a period'], ['Balance sheet', 'What is owned and owed on one date'], ['Cash-flow statement', 'Cash in and cash out'], ['General ledger', 'Every transaction']]),
      (r) => { const b = r.r(10, 60) * 100, dep = r.r(2, 15) * 100, chq = r.r(1, 9) * 100; return N(r, `Bank statement shows ${$(b)}. Deposits in transit ${$(dep)}; uncleared cheques ${$(chq)}. True cash balance?`, b + dep - chq, $, { wrong: [b - dep + chq, b + dep + chq, b] }); },
      () => M('The same supplier invoice appears twice in the ledger. You:', ['Reverse the duplicate and note why', 'Pay it twice to be safe', 'Delete both', 'Leave it for the auditors']),
      (r) => { const rev = r.r(40, 200) * 1000, ded = r.r(10, 35) * 1000, t = r.pick([15, 20, 25]); return N(r, `Quarterly tax is ${t}% of revenue less deductible expenses. Revenue ${$(rev)}, deductible ${$(ded)}. Tax?`, ((rev - ded) * t) / 100, $); },
      (r) => { const p = r.r(8, 30), v = p - r.r(3, 7), fx = (p - v) * r.r(2, 12) * 100; return N(r, `Fixed costs ${$(fx)}. Each unit sells for $${p} and costs $${v} to make. Break-even units?`, fx / (p - v), (x) => x.toLocaleString(), { min: 1 }); },
      () => OR('Close the books for the month.', ['Record all transactions', 'Reconcile the bank', 'Post adjusting entries', 'Run a trial balance', 'Issue the statements']),
      (r) => { const P = r.r(2, 40) * 1000, apr = r.pick([8, 12, 16]); return N(r, `A Port Verity year is 16 weeks. ${$(P)} borrowed at ${apr}% a year. Simple interest for 4 weeks?`, (P * apr) / 100 / 4, $, { wrong: [(P * apr) / 100, (P * apr) / 100 / 16, (P * apr) / 100 / 2] }); },
      () => M('Monthly rent on the shop is recorded as:', ['An operating expense', 'An asset', 'Revenue', 'Owner’s equity'])
    ],
    compsci: [
      (r) => { const a = r.r(0, 4), n = r.r(3, 9), s = r.pick([1, 2, 3]); return N(r, `"for i from ${a} to ${a + (n - 1) * s} step ${s}" (inclusive). How many times does the body run?`, n, String, { min: 1 }); },
      (r) => { const v = r.r(5, 31); return N(r, `Binary ${v.toString(2)} in decimal?`, v, String, { min: 0 }); },
      (r) => { const A = r.chance(0.5), B = r.chance(0.5), C = r.chance(0.3), v = (A && !B) || C; return M(`A = ${A}, B = ${B}, C = ${C}. Evaluate (A and not B) or C.`, v ? ['true', 'false', 'error', 'neither'] : ['false', 'true', 'error', 'neither']); },
      (r) => { const a = r.r(1, 4), n = r.r(2, 4); let x = a; for (let i = 0; i < n; i++) x = x * 2 + 1; return N(r, `x = ${a}; repeat ${n} times: x = x * 2 + 1. Final x?`, x, String); },
      (r) => { const k = r.r(6, 14); return N(r, `A sorted list of ${Math.pow(2, k).toLocaleString()} names is searched by halving. Roughly how many checks at most?`, k, String, { wrong: [Math.pow(2, k) / 2, k * 2, Math.pow(2, k)] }); },
      () => MA('Match the structure to its natural use.', [['Stack', 'Undo history'], ['Queue', 'Print jobs in arrival order'], ['Map', 'Look up a value by key'], ['Set', 'Keep only unique items']]),
      () => OR('A disciplined change.', ['Write a failing test', 'Write the code', 'Run the tests', 'Tidy up', 'Commit']),
      (r) => { const n = r.r(5, 40); return N(r, `A list of ${n} items is indexed from 0. Index of the last item?`, n - 1, String, { wrong: [n, n + 1, 0] }); },
      (r) => { const b = r.r(3, 9), a = b * r.r(2, 9) + r.r(1, b - 1); return N(r, `${a} mod ${b} = ?`, a % b, String, { min: 0 }); },
      () => M('A bug shows only on the live server, never on your laptop. First step?', ['Compare configuration and data, then reproduce it', 'Rewrite the module', 'Restart until it stops', 'Blame the network']),
      (r) => { const k = r.r(3, 7); return N(r, `f(0) = 0 and f(n) = f(n - 1) + n. What is f(${k})?`, (k * (k + 1)) / 2, String); },
      (r) => { const xs = [r.r(1, 9), r.r(10, 19), r.r(20, 29), r.r(30, 39)], s = O.sh(r, xs); return M(`sort([${s.join(', ')}]) ascending returns:`, ['[' + xs.join(', ') + ']', '[' + xs.slice().reverse().join(', ') + ']', '[' + s.join(', ') + '] ', '[' + [xs[1], xs[0], xs[2], xs[3]].join(', ') + ']']); },
      (r) => { const n = r.r(2, 9) * 1000, b = r.pick([64, 128, 256]); return N(r, `${n.toLocaleString()} records of ${b} bytes each. Size in kilobytes (1 KB = 1,000 bytes)?`, (n * b) / 1000, (v) => v.toLocaleString() + ' KB'); },
      (r) => { const a = r.pick(O.FIRST), b = r.pick(O.LAST); return N(r, `len("${a}" + " " + "${b}") = ?`, a.length + b.length + 1, String, { wrong: [a.length + b.length, a.length + b.length + 2, a.length * b.length] }); },
      () => M('How should PingPay store customer passwords?', ['Salted and hashed, never readable', 'In plain text for support staff', 'Encrypted with the password itself', 'In the page source'])
    ],
    finance: [
      (r) => { const b = r.r(10, 90), g = r.pick([10, 20, 25, 50]); return N(r, `Bought at $${b}, sold at ${$c(b * (1 + g / 100))}. Return?`, g, pc, { min: 1 }); },
      (r) => { const eps = r.r(2, 9), pe = r.r(8, 30); return N(r, `Share price $${eps * pe}, earnings per share $${eps}. P/E ratio?`, pe, String, { min: 1 }); },
      (r) => { const p = r.pick([20, 40, 50, 80]), y = r.pick([2, 4, 5]); return N(r, `A $${p} share pays ${$c((p * y) / 100)} a year in dividends. Yield?`, y, pc, { min: 1 }); },
      (r) => { const P = r.r(1, 9) * 1000, g = r.pick([10, 20]); return N(r, `${$(P)} grows ${g}% a year, compounding. Value after two years?`, P * (1 + g / 100) * (1 + g / 100), $, { wrong: [P * (1 + (2 * g) / 100), P * (1 + g / 100), P * 2] }); },
      (r) => { const cs = O.sh(r, O.corps()); const sect = {}; const div = []; for (const c of cs) { if (!sect[c.sector] && div.length < 4) { sect[c.sector] = 1; div.push(c.tk); } } const same = cs.filter((c) => c.sector === cs[0].sector).map((c) => c.tk); return M('Which portfolio is the best diversified?', [div.join(', ') + ' in equal parts', 'Everything in ' + cs[1].tk, '90% ' + cs[2].tk + ', 10% cash', (same.length > 1 ? same.slice(0, 2).join(' and ') : cs[3].tk) + ' only (' + cs[0].sector + ')']); },
      (r) => { const sh = r.r(2, 40), p = r.r(5, 90); return N(r, `${sh} million shares at $${p}. Market capitalisation?`, sh * p, (v) => '$' + v.toLocaleString() + 'M'); },
      (r) => { const p = r.r(10, 80); return M(`You place a LIMIT order to buy at $${p}. It fills:`, [`Only at $${p} or lower`, 'At whatever the market asks', `Only at $${p} or higher`, 'Only after the closing bell']); },
      () => MA('Match the term.', [['Bull market', 'Prices broadly rising'], ['Bear market', 'Prices broadly falling'], ['Dividend', 'Profit paid out to holders'], ['IPO', 'First public sale of shares']]),
      (r) => { const a = r.r(5, 40), pa = r.r(5, 60), b = r.r(5, 40), pb = r.r(5, 60); return N(r, `You hold ${a} KSTL at $${pa} and ${b} FRSH at $${pb}. Portfolio value?`, a * pa + b * pb, $); },
      (r) => { const n = r.r(10, 90), b = r.r(10, 50), now = b + r.r(-8, 15); return N(r, `${n} shares bought at $${b}, now $${now}. Unrealised gain or loss?`, n * (now - b), $); },
      () => M('The central bank raises interest rates. The usual first effect:', ['Borrowing costs more; loan demand cools', 'Loans get cheaper', 'Every share doubles', 'Savings accounts pay less']),
      (r) => { const inc = r.r(5, 20) * 100, d = Math.round((inc * r.pick([20, 25, 30, 40, 50])) / 100); return N(r, `Weekly income ${$(inc)}, weekly debt payments ${$(d)}. Debt-to-income?`, (d / inc) * 100, pc, { min: 1 }); },
      (r) => { const p = r.pick([40, 50, 60, 75]), g = r.r(2, 9) * 100, l = r.r(1, 5) * 100; return N(r, `A trade wins ${$(g)} with ${p}% probability, otherwise loses ${$(l)}. Expected value?`, (p / 100) * g - (1 - p / 100) * l, $); },
      () => { const cs = O.corps(), pw = cs.find((c) => c.tk === 'PNWS') || cs[0], lux = cs.find((c) => c.tk === 'MASN') || cs[1], sup = cs.find((c) => c.tk === 'VLNT') || cs[2], ht = cs.find((c) => c.tk === 'HLCY') || cs[3]; return M('A recession is coming and households are trading down. Which listing usually holds up best?', [pw.name + ' (discount retail)', lux.name + ' (couture)', sup.name + ' (supercars)', ht.name + ' (resorts)']); },
      (r) => { const p = r.r(20, 80), fee = r.pick([1, 2]); return N(r, `You buy at $${p} and pay $${fee} commission per share on the way in and again on the way out. Break-even sale price?`, p + 2 * fee, $, { wrong: [p + fee, p, p - 2 * fee] }); }
    ],
    law: [
      (r) => { const db = r.r(55, 80), t = r.pick(['21:30', '23:40', '02:15', '06:30']), night = t === '23:40' || t === '02:15', v = db > 65 && night; return M(`A meter reads ${db} dB at ${t} beside a residential lot.`, v ? ['Violation', 'No violation: too quiet', 'No violation: wrong hours', 'Violation only on weekends'] : ['No violation', 'Violation', 'Violation only if a neighbour complains', 'Violation, doubled'], 'PVMC §14-203: sound above 65 dB at a residential property line between 23:00 and 06:00 is a violation.'); },
      (r) => { const rent = r.r(25, 95) * 10, dep = rent * r.pick([1, 2, 3, 4]); return M(`Rent is $${rent} a week. The landlord demands a ${$(dep)} deposit.`, dep <= rent * 2 ? ['Lawful', 'Unlawful: too high', 'Lawful only with a pet', 'Unlawful: deposits are banned'] : ['Unlawful: over the cap', 'Lawful', 'Lawful if paid in cash', 'Lawful for students'], 'PVMC §22-031: a deposit may not exceed two weeks’ rent.'); },
      (r) => { const d = r.r(5, 30); return M(`The deposit came back ${d} days after the keys were returned.`, d <= 14 ? ['On time', 'Late', 'Late unless itemised', 'On time only on a weekday'] : ['Late', 'On time', 'On time if posted', 'Late only above $500'], 'PVMC §22-031: deposits must be returned within 14 days of the keys.'); },
      (r) => { const m = r.r(3, 22); return M(`A licensed cart trades ${m} m from a restaurant door during opening hours.`, m < 10 ? ['Violation', 'No violation', 'Violation only at night', 'Depends on the menu'] : ['No violation', 'Violation', 'Violation if it sells noodles', 'Violation on Sundays'], 'PVMC §9-118: no cart may trade within 10 m of an open restaurant’s entrance.'); },
      (r) => { const hrs = r.r(6, 60); return M(`A car is towed ${hrs} hours after it was tagged.`, hrs < 24 ? ['Unlawful: too soon', 'Lawful', 'Lawful if it was dirty', 'Unlawful only at night'] : ['Lawful on this point', 'Unlawful: too soon', 'Unlawful: must wait a week', 'Unlawful without a judge'], 'PVMC §40-220: a tagged vehicle may be towed only after 24 hours.'); },
      () => MA('Match the objection to the moment.', [['Hearsay', '"My cousin told me he did it."'], ['Leading', 'Counsel to own witness: "You saw it, didn’t you?"'], ['Relevance', '"Tell us about her taste in music."'], ['None', '"What did you see from your window?"']]),
      () => OR('Order a civil case.', ['Complaint filed', 'Answer filed', 'Discovery', 'Trial', 'Judgment']),
      (r) => { const c = r.r(10, 90) * 1000, p = r.pick([40, 50, 65, 90]), k = r.r(2, 9) * 1000; return N(r, `Claim ${$(c)}, win chance ${p}%, your trial costs ${$(k)}. Trial value to the claimant?`, (c * p) / 100 - k, $, { wrong: [(c * p) / 100, c - k, (c * p) / 100 + k] }); },
      (r) => { const d = r.r(10, 60); return M(`The incident was on day 1. The claim was filed on day ${d + 1}.`, d <= 30 ? ['In time', 'Out of time', 'In time only with a lawyer', 'Void'] : ['Out of time', 'In time', 'In time if apologetic', 'Automatically won'], 'PVMC §2-014: small claims must be filed within 30 days of the incident.'); },
      (r) => { const miss = r.i(3); const sc = ['Ana says "I might sell you my bike someday." Bo hands her $50.', 'Ana offers her bike for $50. Bo says nothing and walks off.', 'Ana promises Bo her bike as a gift, for nothing in return. Bo says "deal".'][miss]; const ans = ['A definite offer', 'Acceptance', 'Consideration (something given in exchange)'][miss]; return M(sc + ' What is missing for a binding contract?', [ans].concat(['A definite offer', 'Acceptance', 'Consideration (something given in exchange)', 'A notary’s stamp'].filter((x) => x !== ans).slice(0, 3)), 'A contract needs an offer, acceptance, and consideration.'); },
      () => M('Which statement is hearsay?', ['"The barman told me the car was speeding."', '"I saw the car run the light."', '"I measured the skid marks myself."', '"That is my signature."']),
      () => M('Your firm already represents the landlord. The tenant in the same dispute asks to hire you. You:', ['Decline: it is a conflict of interest', 'Take both and bill twice', 'Take the tenant and drop the landlord quietly', 'Share each side’s files to speed things up']),
      (r) => { const d = r.r(3, 20) * 100; return N(r, `A ${$(d)} deposit was withheld in bad faith. Damages?`, d * 3, $, { wrong: [d, d * 2, d + 300], ref: 'PVMC §22-040: bad-faith withholding carries treble (3x) damages.' }); },
      (r) => { const p = r.pick([30, 45, 51, 60, 80]); return M(`The jury thinks the claimant’s version is ${p}% likely.`, p > 50 ? ['Claimant wins', 'Defendant wins', 'Mistrial', 'Retrial required'] : ['Defendant wins', 'Claimant wins', 'Split the damages', 'Claimant wins half'], 'Civil standard in Port Verity: more likely than not (over 50%).'); },
      () => M('A client admits something embarrassing but legal in confidence. A reporter from the Ledger calls. You:', ['Say nothing: it is privileged', 'Confirm it off the record', 'Sell the story', 'Deny you have a client'])
    ],
    medicine: [
      (r) => { const c = r.pick(O.COND); return M('Which test confirms ' + c.n + '?', [c.test].concat(O.sh(r, O.COND.filter((x) => x !== c)).slice(0, 3).map((x) => x.test)), cref(c3(r, c))); },
      (r) => { const c = r.pick(O.COND); return M('Correct treatment for ' + c.n + '?', [c.tx].concat(O.sh(r, O.COND.filter((x) => x !== c)).slice(0, 3).map((x) => x.tx)), cref(c3(r, c))); },
      (r) => { const c = r.pick(O.COND), others = O.sh(r, O.COND.filter((x) => x !== c && !x.s.includes(c.s[0]))).slice(0, 3); return M('A patient presents with ' + c.s[0] + ' and ' + c.s[2] + '. Most likely?', [c.n].concat(others.map((x) => x.n)), cref(O.sh(r, [c].concat(others.slice(0, 2))))); },
      (r) => { const t = [3, 2, 1].map((s) => r.pick(O.COND.filter((c) => c.sev === s))); return M('Three arrive together. Who is seen first?', [t[0].n, t[1].n, t[2].n, 'Whoever arrived by taxi'], cref(O.sh(r, t))); },
      (r) => { const cs = O.sh(r, O.COND).slice(0, 4); return MA('Match the condition to its confirming test.', cs.map((c) => [c.n, c.test])); },
      (r) => { const cs = O.sh(r, O.COND).slice(0, 4); return MA('Match the condition to its treatment.', cs.map((c) => [c.n, c.tx])); },
      (r) => { const t = [3, 2, 1].map((s) => r.pick(O.COND.filter((c) => c.sev === s))); return OR('Order the queue, most urgent first.', t.map((c) => c.n), cref(O.sh(r, t))); },
      (r) => { const o = r.pick([84, 88, 93, 97]); return M(`A walk-in’s oxygen reads ${o}%.`, o < 90 ? ['Red flag: straight to a bay', 'Normal: waiting room', 'Send home with tea', 'Re-check next week'] : ['Not a red flag on its own', 'Red flag: straight to a bay', 'Intubate at once', 'Call the Ledger'], 'Verity General protocol: O₂ below 90% is a red flag.'); },
      (r) => { const w = r.r(5, 11) * 10, per = r.pick([1, 2, 3]); return N(r, `Tidal Antiserum is dosed at ${per} ml per 10 kg. The patient weighs ${w} kg. Dose?`, (w / 10) * per, (v) => v + ' ml', { min: 1 }); },
      (r) => { const ml = r.pick([500, 1000, 1500]), hrs = r.pick([2, 4, 5, 10]); return N(r, `A ${ml} ml Warm Saline Wrap bag must run over ${hrs} hours. Rate?`, ml / hrs, (v) => v + ' ml/hr', { min: 1 }); },
      () => M('Between every patient you:', ['Clean your hands', 'Check your phone', 'Change shoes', 'Skip it if busy']),
      () => M('Before any procedure you:', ['Explain it and get the patient’s consent', 'Begin while they are distracted', 'Ask the relatives only', 'Consent afterwards']),
      (r) => { const a = O.COND[2], b = O.COND[7]; return M('A racing pulse could be ' + a.n + ' or ' + b.n + '. The signs overlap. You:', ['Order the confirming test before treating', 'Treat for both at once', 'Pick the milder one', 'Discharge and hope'], cref([a, b])); },
      () => OR('Order a consultation.', ['Take the history', 'Check vitals', 'Order tests', 'Diagnose', 'Treat']),
      (r) => { const c = r.pick(O.COND.filter((x) => x.vit.t || x.vit.o)); const key = c.vit.t ? (c.vit.t[0] > 38 ? 'a temperature of ' + c.vit.t[1] + '°' : 'a temperature of ' + c.vit.t[0] + '°') : 'oxygen at ' + c.vit.o[0] + '%'; return M('Which condition fits ' + key + ' with ' + c.s[0] + '?', [c.n].concat(O.sh(r, O.COND.filter((x) => x !== c && !x.s.includes(c.s[0]))).slice(0, 3).map((x) => x.n)), cref(c3(r, c))); }
    ],
    business: [
      (r) => { const rev = r.r(8, 60) * 100, c = r.r(3, 7) * 100; return N(r, `A stall takes ${$(rev)} this week and spends ${$(c)}. Profit?`, rev - c, $); },
      (r) => { const c = r.r(4, 40), m = r.pick([50, 100, 150]); return N(r, `Wholesale $${c}, markup ${m}%. Shelf price?`, c * (1 + m / 100), $c, { dec: 2, min: 0.5 }); },
      (r) => { const p = r.pick([10, 20, 40, 50]), m = r.pick([20, 30, 40, 50]); return N(r, `An item sells for $${p} and costs ${$c((p * (100 - m)) / 100)}. Margin percentage?`, m, pc, { min: 1 }); },
      (r) => { const p = r.r(4, 12), v = p - r.r(1, 3), fx = (p - v) * r.r(2, 9) * 100; return N(r, `Rent and wages are ${$(fx)} a week. Each coffee sells for $${p} and costs $${v}. Cups to break even?`, fx / (p - v), (x) => x.toLocaleString(), { min: 1 }); },
      (r) => { const p1 = r.r(4, 9), q1 = r.r(20, 60) * 10, p2 = p1 + 1, q2 = Math.round((q1 * r.pick([0.7, 0.8, 0.95])) / 10) * 10, a = p1 * q1, b = p2 * q2; return M(`At $${p1} you sell ${q1} a week. At $${p2} you would sell ${q2}. Which price brings in more revenue?`, a > b ? [`$${p1} (${$(a)})`, `$${p2} (${$(b)})`, 'Identical', 'Cannot be worked out'] : [`$${p2} (${$(b)})`, `$${p1} (${$(a)})`, 'Identical', 'Cannot be worked out']); },
      (r) => { const n = r.r(2, 8), hrs = r.r(20, 40), w = r.r(12, 22); return N(r, `${n} staff, ${hrs} hours each, $${w} an hour. Weekly payroll?`, n * hrs * w, $); },
      () => MA('Match the term.', [['Revenue', 'Everything customers paid you'], ['Profit', 'What is left after costs'], ['Overheads', 'Costs you pay even on a quiet week'], ['Inventory', 'Stock waiting to be sold']]),
      () => M('Consumer confidence is sliding and unemployment is up. Which shop opens into the best conditions?', ['A discount store', 'A couture boutique', 'A supercar showroom', 'A yacht broker']),
      () => OR('Order a launch.', ['Research the market', 'Write the budget', 'Lease premises', 'Hire and stock', 'Open the doors']),
      (r) => { const inv = r.r(2, 20) * 1000, g = r.pick([10, 25, 50, 120]); return N(r, `You put in ${$(inv)} and take out ${$(inv * (1 + g / 100))}. Return on investment?`, g, pc, { min: 1 }); },
      (r) => { const d = dist4(r, 'foot'); return M('For a walk-in coffee bar, which of these districts has the most foot traffic?', d.map((x) => x.name)); },
      (r) => { const s = r.r(5, 30), lead = r.r(2, 6), safe = r.r(1, 4) * 10; return N(r, `You sell ${s} units a day; a delivery takes ${lead} days; you keep ${safe} as a safety buffer. Reorder when stock falls to:`, s * lead + safe, String, { wrong: [s * lead, safe, s * lead - safe] }); },
      () => M('Three good employees quit in a month citing the rota. You:', ['Ask what is wrong and fix the schedule', 'Cut breaks to cover the gaps', 'Hire nobody and wait', 'Ban talking about rotas']),
      (r) => { const cash = r.r(4, 40) * 1000, burn = r.pick([500, 1000, 2000]); return N(r, `${$(cash)} in the bank, losing ${$(burn)} a week. Weeks of runway?`, cash / burn, (v) => v + ' weeks', { min: 1 }); },
      (r) => { const p = r.r(4, 30) * 1000, s = r.pick([30, 40, 60]); return N(r, `Profit ${$(p)}. You own ${s}%; your partner owns the rest. Your partner’s share?`, (p * (100 - s)) / 100, $, { wrong: [(p * s) / 100, p / 2, p] }); }
    ]
  };
  const SUBJ = { mechanics: 'Automotive Mechanics', electrical: 'Electrical Licence', culinary: 'Culinary Diploma', bartending: 'Bartending Certificate', security: 'Security Licence', realestate: 'Real Estate Licence', cdl: 'Commercial Driving', accounting: 'Accounting', compsci: 'Computer Science', finance: 'Finance', law: 'Law', medicine: 'Medicine', business: 'Business Administration' };
  MG.def('exam', {
    name: 'Examination', help: 'Answer every question. Unanswered questions count as wrong.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el;
      const subj = O.EXAMS[ctx.cfg.subject] ? ctx.cfg.subject : 'business', pool = O.sh(r, O.EXAMS[subj]);
      const nQ = ctx.cfg.questions || clamp(Math.round(ctx.secs / (9.5 - L * 0.5)), 5, 14), pass = ctx.cfg.pass == null ? 0.7 : ctx.cfg.pass;
      let i = 0, sum = 0; const head = h('div.row.sb'), host = h('div.col');
      el.appendChild(head); el.appendChild(host); ctx.stats.subject = subj; ctx.stats.passed = false; ctx.stats.questions = nQ;
      const step = () => {
        O.clear(head); head.appendChild(h('span.cap', 'Verity Community College · ' + SUBJ[subj])); head.appendChild(h('span.xs.mut', 'Question ' + Math.min(i + 1, nQ) + ' of ' + nQ + ' · pass mark ' + Math.round(pass * 100) + '%'));
        if (i >= nQ) { ctx.stats.passed = ctx.score >= pass; ctx.finish(); return; }
        O.ask(ctx, K, life, host, pool[i % pool.length](r), (f) => { sum += f; i++; ctx.stats.correct = +sum.toFixed(2); ctx.setScore(sum / nQ); ctx.stats.passed = ctx.score >= pass; ctx.flash(f >= 1 ? 'good' : 'bad'); ctx.sfx(f >= 1 ? 'good' : 'error'); step(); }, 500);
      };
      ctx.status(SUBJ[subj] + ': ' + nQ + ' questions. You need ' + Math.round(pass * 100) + '% to pass.');
      step();
    }
  });
})();

(function () {
  'use strict';
  const HC = window.HC, h = HC.h, MG = HC.minigames, O = MG._office, clamp = HC.clamp;

  /* ====================================================================== 11. INTERVIEW
     cfg: { level, secs, job:'Barista', employer, family?, traits:['friendly','punctual'], charisma:0..100, prestige:0..100 }
     stats: impression (0..1, = score), mood (0..100), hired (bool vs a bar that rises with level), answers:[quality 0..3]
     Each question is [prompt, best, decent, weak, poor].  {job} and {emp} are substituted. */
  const Q_GEN = [
    ['Tell me about yourself.', 'I’m reliable, I learn fast, and I want to get properly good at being a {job}.', 'I’m a hard worker and I need a steady job.', 'Not much to tell, really.', 'Mostly I need money by Friday.'],
    ['Why {emp}?', 'I’ve watched how you run this place. I’d be proud to be part of it, and I think I’d fit.', 'It’s close to home and the hours suit me.', 'You were hiring.', 'The last three places said no.'],
    ['What is your biggest weakness?', 'I take on too much at once. I write a list every morning now, and it’s working.', 'I can be quiet until I know people.', 'I work too hard.', 'Mornings. And being told what to do.'],
    ['Tell me about a mistake you made.', 'I got something wrong, owned up straight away, fixed it, and changed how I double-check.', 'I was late once and stayed back to make up the time.', 'I can’t think of one.', 'My old boss made plenty. Want to hear those?'],
    ['Where do you see yourself in a year?', 'Still here, trusted with more, maybe training the next new starter.', 'Hopefully earning a bit more.', 'Hard to say. Wherever.', 'Somewhere better than this, honestly.'],
    ['How do you handle a bad day?', 'I keep it off the floor, do the job properly, and deal with it after the shift.', 'I go quiet and push through.', 'Everyone gets them.', 'People learn to stay out of my way.'],
    ['When could you start?', 'Tomorrow. I can cover weekends too while you’re short.', 'Next week works.', 'Depends what the hours are like.', 'After my holiday. And I can’t do Mondays.'],
    ['A colleague isn’t pulling their weight. What do you do?', 'Ask them quietly if something’s up; if it carries on, raise it with you.', 'Cover for them and get on with it.', 'Not my problem.', 'Tell everyone except them.'],
    ['Any questions for me?', 'What does a great first month look like in this job?', 'What are the usual shifts?', 'No, I think that covers it.', 'How soon can I take time off?'],
    ['Why did you leave your last job?', 'I’d learned what I could there and wanted more responsibility.', 'The place closed down.', 'It just didn’t work out.', 'My manager was an idiot.']
  ];
  const Q_FAM = {
    service: [
      ['A customer says their order is wrong, and they are angry.', 'Apologise, fix it fast, and check they’re happy before they leave.', 'Fetch the manager.', 'Explain what they actually ordered.', 'Tell them to read the menu next time.'],
      ['Lunch rush. The queue is out the door.', 'Stay calm, keep the line moving, and call for help before it backs up.', 'Work as fast as I can.', 'Wait for it to pass.', 'Take my break. It’s the law.'],
      ['A regular is a few cents short.', 'Follow your policy; if there isn’t one, I’d ask you rather than guess.', 'Cover it from my own pocket.', 'Let it slide. Who counts?', 'Send them away, loudly.'],
      ['You drop a full tray in front of everyone.', 'Make it safe, clean up, replace the orders, and smile about it.', 'Clean it up quickly.', 'Hope nobody saw.', 'Blame the tray.'],
      ['How do you feel about closing shifts and weekends?', 'Fine by me. That’s when you need people most.', 'I can do some.', 'I’d rather not.', 'Weekends are for me.']
    ],
    trade: [
      ['You are not sure a repair is safe to sign off.', 'I don’t sign it. I re-check and ask someone senior.', 'Test it again myself.', 'It’s probably fine.', 'Sign it. They can come back if it breaks.'],
      ['You spot a hazard nobody else has noticed.', 'Make it safe, tag it, and report it right away.', 'Mention it at the end of the shift.', 'Step around it.', 'Not my area.'],
      ['The job is running late and the customer is waiting.', 'Give them the honest time, and don’t cut corners to hit it.', 'Work through my break.', 'Avoid the customer.', 'Skip the checks.'],
      ['A tool goes missing from your bench.', 'Stop and find it, then report it. A lost tool can end up inside a job.', 'Borrow someone else’s.', 'Buy another one sometime.', 'Someone probably stole it.'],
      ['How do you learn a machine you have never used?', 'Read the manual, watch someone who knows it, then try it supervised.', 'Ask a colleague.', 'Press things and see.', 'I already know all machines.']
    ],
    office: [
      ['Two deadlines land on the same day.', 'Tell you early, agree which matters most, and deliver that first.', 'Work late and do both.', 'Do the easier one.', 'Miss one and explain afterwards.'],
      ['You find an error in work you shipped last week.', 'Flag it immediately, with a fix and a list of who it affects.', 'Fix it quietly.', 'Wait to see if anyone notices.', 'It was probably someone else’s.'],
      ['A reviewer tears your work apart.', 'Ask questions, take what’s right, and thank them.', 'Make the changes.', 'Defend every line.', 'Stop sending them my work.'],
      ['How do you keep track of your work?', 'A written list, priorities each morning, notes anyone could pick up.', 'A to-do app.', 'It’s all in my head.', 'My manager reminds me.'],
      ['You don’t understand the task you were given.', 'Ask now, repeat it back, then start.', 'Read around it and have a go.', 'Guess.', 'Wait until someone asks where it is.']
    ],
    finance: [
      ['A client wants everything in one hot stock.', 'Explain the risk plainly, put it in writing, and offer a spread.', 'Suggest they sleep on it.', 'It’s their money.', 'Buy some myself first.'],
      ['You notice a figure that flatters the firm more than it should.', 'Correct it and tell compliance.', 'Ask my manager what to do.', 'Round it sensibly.', 'Leave it. Good news is good news.'],
      ['The market drops 6% before lunch.', 'Follow the plan, call clients before they call me, no panic trades.', 'Watch closely.', 'Sell everything.', 'Turn the screens off.'],
      ['A friend asks what your clients are buying.', 'I don’t discuss clients. Ever.', 'Give a vague hint.', 'Tell them. They’re trustworthy.', 'Tell them and go halves.'],
      ['How do you check your own numbers?', 'Rebuild the total a second way, then have someone else look.', 'Read them twice.', 'The spreadsheet does that.', 'I don’t make errors.']
    ],
    medical: [
      ['A patient refuses the treatment you recommend.', 'Explain again, listen to why, respect the decision, and record it.', 'Ask a senior to persuade them.', 'Insist.', 'Do it anyway, for their own good.'],
      ['You realise you gave the wrong dose.', 'Report it at once, monitor the patient, and tell them.', 'Monitor them closely.', 'Wait and see before saying anything.', 'Change the chart.'],
      ['Twelve hours in and the waiting room is still full.', 'Triage by urgency, ask for cover, keep the hand-overs clean.', 'Keep going as fast as I can.', 'Skip the paperwork.', 'Leave when my shift ends, whatever.'],
      ['A relative demands details about a patient.', 'Only with the patient’s consent.', 'Give a general update.', 'Tell them. They’re family.', 'Read them the chart.'],
      ['You are unsure of a diagnosis.', 'Order the confirming test and ask a colleague.', 'Look it up.', 'Go with my first guess.', 'Prescribe a bit of everything.']
    ],
    legal: [
      ['A client asks you to hide a document.', 'Refuse, and explain what the rules require.', 'Say I’d rather not.', 'Lose it under other papers.', 'Ask what it’s worth to them.'],
      ['The evidence turns against your client mid-case.', 'Tell them honestly and revise the strategy. Maybe settle.', 'Work harder on the argument.', 'Hope the other side misses it.', 'Bill more hours.'],
      ['Opposing counsel gets rude and personal.', 'Stay courteous and keep to the facts.', 'Ignore them.', 'Give as good as I get.', 'Take it outside.'],
      ['You could win on a technicality that feels unfair.', 'If it’s lawful and serves my client, use it, and explain the risks to them.', 'Ask a partner.', 'I never use technicalities.', 'Invent a few more.'],
      ['How do you prepare for a hearing?', 'Know the statute, the exhibits, and the other side’s best argument.', 'Read the file twice.', 'Skim it on the Metro.', 'I improvise best.']
    ],
    management: [
      ['Your team misses its target.', 'Own it upward, find the cause with the team, and fix the plan.', 'Push harder next month.', 'Explain it was the market.', 'Name who’s to blame.'],
      ['Two good employees cannot stand each other.', 'Hear each in private, agree ground rules, follow up.', 'Put them on different shifts.', 'Tell them to grow up.', 'Fire the one I like less.'],
      ['You must cut 10% from your budget.', 'Protect what earns and what keeps people; cut the rest and say why.', 'Trim everything equally.', 'Cut training first.', 'Hide the overspend.'],
      ['How do you give bad feedback?', 'Privately, specifically, soon, and with a way forward.', 'In the annual review.', 'By email.', 'In front of the team, so it sticks.'],
      ['Your boss proposes something you think is a mistake.', 'Say so with evidence, in private, then commit to the decision.', 'Do it and keep notes.', 'Agree, then do it my way.', 'Complain to the team.']
    ],
    security: [
      ['Someone shoves you at the door.', 'Step back, stay calm, call it in, and use only what policy allows.', 'Hold my ground.', 'Shove back.', 'Finish it.'],
      ['A friend wants in without ID.', 'Same rules for everyone. No.', 'Tell them to come back with it.', 'Just this once.', 'Wave them and their mates through.'],
      ['3 AM. Nothing has happened for hours.', 'Walk the patrol on time and log it.', 'Check the cameras now and then.', 'Rest my eyes.', 'Watch the match on my phone.'],
      ['You find a door propped open that should be locked.', 'Secure it, check the area, log it and report it.', 'Close it.', 'Assume staff did it.', 'Leave it. Fresh air.'],
      ['What matters most in an incident report?', 'Times, facts, and only what I saw myself. No guesses.', 'Getting it done before I leave.', 'Keeping it short.', 'Making us look good.']
    ],
    driving: [
      ['You are 20 minutes behind on your drops.', 'Call dispatch, drive legally, and re-order the stops.', 'Skip my break.', 'Speed a little.', 'Run the ambers.'],
      ['You clip a parked car and nobody sees.', 'Stop, leave my details, and report it to you.', 'Report it at the end of the day.', 'Check my own bumper.', 'Keep driving.'],
      ['A passenger is rude for the whole ride.', 'Stay polite, drive safely, finish the fare.', 'Say nothing at all.', 'Take the long way.', 'Put them out on the flyover.'],
      ['The brakes feel soft this morning.', 'I don’t take it out. Report it and get another vehicle.', 'Drive carefully and report it later.', 'Pump them a few times.', 'It’s done that for weeks.'],
      ['How do you plan a day of drops?', 'Group by district, heavy items first, check the promised times.', 'Follow the list top to bottom.', 'Nearest first, always.', 'Wing it.']
    ],
    sales: [
      ['A customer says it is too expensive.', 'Ask what they need it for, then show what fits their budget.', 'Offer a discount.', 'Tell them quality costs.', 'Suggest they try Pennywise.'],
      ['A customer wants something that will not suit them.', 'Tell them honestly and show what will. They’ll come back.', 'Sell it. They asked.', 'Add the extended warranty.', 'Sell them two.'],
      ['Month end, and you are short of target.', 'Call everyone who said "not yet", and push nobody into a bad buy.', 'Work more hours.', 'Discount everything.', 'Log sales I expect next month.'],
      ['How do you open with a new customer?', 'A greeting and a question about them. Then I listen.', 'Offer help.', 'Lead with our best deal.', 'Follow them until they buy.'],
      ['A customer returns something clearly used.', 'Follow the returns policy politely and offer what I can.', 'Get the manager.', 'Refuse flat out.', 'Accuse them of fraud.']
    ]
  };
  const TRAITS = {
    friendly: 'I know regulars by name by their second visit. People come back for that.', punctual: 'I’m ten minutes early as a rule, and I’ve never missed a shift without warning.',
    careful: 'I check my work twice, and I would rather ask than guess.', fast: 'I set up before the rush so I’m never catching up.', honest: 'If I get it wrong, you’ll hear it from me first.',
    creative: 'Give me a tired display and an hour, and I’ll show you.', calm: 'When it gets loud I get quieter. Someone has to.', leader: 'I make sure the newest person knows what to do before I start my own work.',
    team: 'I notice who is drowning and pick up the slack without being asked.', detail: 'I’m the one who spots the wrong date on the invoice.', discreet: 'What I see at work stays at work.', strong: 'I can lift all day, and I do it the safe way.'
  };
  const FAM_RE = [['medical', /doctor|nurse|medic|clinic|surgeon|pharm/], ['legal', /law|legal|attorney|paralegal|counsel/], ['finance', /analyst|bank|broker|teller|invest|trader|financ/], ['management', /manager|executive|director|supervisor|lead|chief|head/], ['security', /security|guard|bouncer|door/], ['driving', /driver|taxi|truck|courier|deliver|cyclist|chauffeur/], ['sales', /sales|retail|agent|realtor|dealer|clerk/], ['trade', /mechanic|electric|construct|warehouse|janitor|factory|welder|plumb|labou?r|attendant/], ['office', /account|developer|engineer|programmer|admin|clerk|office|assistant|data/], ['service', /./]];
  O.jobFamily = function (job) { job = String(job || '').toLowerCase(); for (const f of FAM_RE) if (f[1].test(job)) return f[0]; return 'service'; };
  MG.def('interview', {
    name: 'Interview', help: 'Pick the answer this employer wants to hear. First impressions and charm buy you a little slack.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el, cfg = ctx.cfg;
      const job = cfg.job || 'team member', emp = cfg.employer || 'us', fam = Q_FAM[cfg.family] ? cfg.family : O.jobFamily(job);
      const cha = clamp(cfg.charisma || 0, 0, 100), pre = clamp(cfg.prestige || 0, 0, 100), traits = (cfg.traits || []).map((t) => String(t).toLowerCase());
      const nQ = clamp(cfg.questions || (L <= 2 ? 3 : L <= 4 ? 4 : 5), 3, Math.max(3, Math.floor(ctx.secs / 6)));
      const gen = O.sh(r, Q_GEN), famq = O.sh(r, Q_FAM[fam]), qs = [gen[0]];
      if (traits.length) { const t = r.pick(traits), best = TRAITS[t] || 'Ask anyone I’ve worked with. Then watch my first week.', other = TRAITS[r.pick(Object.keys(TRAITS).filter((k) => k !== t))]; qs.push(['We need people who are ' + t + '. Convince me.', best, 'I’d say I’m pretty ' + t + ', yes.', other, 'Is that in the job description?']); }
      let fi = 0; while (qs.length < nQ - 1) qs.push(famq[fi++ % famq.length]); if (qs.length < nQ) qs.push(nQ >= 4 ? gen[1] : famq[fi % famq.length]);
      const boss = O.name(r), bar = 0.5 + 0.05 * L;
      let mood = 40 + cha * 0.1 + pre * 0.1, i = 0; const answers = [];
      const face = h('canvas.mgo-face', { width: 16, height: 16 }), fg = face.getContext('2d'), skin = r.pick(['#f6d3b4', '#e9b98f', '#d09a6c', '#a9714a', '#7c4f33']), hair = r.pick(['#1c1714', '#3d2a1e', '#6b4526', '#8a8a90', '#b43a2c']), tie = r.pick(['#3f74c9', '#d1423f', '#4f9a52', '#7a4fb8']);
      const drawFace = () => {
        const P = (x, y, w, hh, c) => { fg.fillStyle = c; fg.fillRect(x, y, w, hh); };
        fg.clearRect(0, 0, 16, 16); P(0, 0, 16, 16, '#29243b'); P(3, 12, 10, 4, '#2a2440'); P(7, 12, 2, 4, '#f4efe6'); P(7, 13, 2, 3, tie); P(4, 3, 8, 9, skin); P(3, 5, 1, 4, skin); P(12, 5, 1, 4, skin); P(4, 2, 8, 2, hair); P(3, 3, 2, 3, hair); P(11, 3, 2, 2, hair);
        P(5, 6, 2, 2, '#16121f'); P(9, 6, 2, 2, '#16121f'); P(5, 6, 1, 1, '#fff'); P(9, 6, 1, 1, '#fff');
        if (mood >= 70) { P(6, 9, 1, 1, '#8f2b3a'); P(7, 10, 2, 1, '#8f2b3a'); P(9, 9, 1, 1, '#8f2b3a'); }
        else if (mood >= 45) P(6, 10, 4, 1, '#8f2b3a');
        else { P(6, 10, 1, 1, '#8f2b3a'); P(7, 9, 2, 1, '#8f2b3a'); P(9, 10, 1, 1, '#8f2b3a'); P(5, 5, 2, 1, hair); P(9, 5, 2, 1, hair); }
      };
      const moodBar = h('i'), moodTxt = h('span.xs.mut', ''), host = h('div.col.grow');
      const paint = () => { drawFace(); moodBar.style.width = clamp(mood, 0, 100) + '%'; moodTxt.textContent = mood >= 80 ? 'Leaning in' : mood >= 60 ? 'Nodding along' : mood >= 40 ? 'Polite' : mood >= 20 ? 'Checking the clock' : 'Arms folded'; };
      const publish = () => { ctx.setScore((clamp(mood, 0, 100) / 100) * (answers.length / nQ)); ctx.stats.impression = +ctx.score.toFixed(3); ctx.stats.mood = Math.round(mood); ctx.stats.answers = answers.slice(); ctx.stats.hired = ctx.score >= bar; ctx.stats.family = fam; };
      el.appendChild(h('div.mgo-cols', [h('div.col', { style: { width: '150px', flex: 'none', gap: '6px' } }, [face, h('b.sm', boss), h('div.xs.mut', 'Hiring for ' + emp), h('div.cap', 'Mood'), h('div.bar.good', moodBar), moodTxt, pre >= 50 ? h('div.xs.acc', 'Noticed the outfit.') : null]), host]));
      function step() {
        K.set({});
        if (i >= nQ) {
          const line = mood >= 80 ? '"When can you start?"' : mood >= 60 ? '"We’ll be in touch. Good news, I think."' : mood >= 40 ? '"Thanks for coming in. We have other people to see."' : '"I don’t think this is the right fit."';
          O.clear(host); host.appendChild(h('div.mgo-paper', [h('div.cap', boss + ' closes the folder'), h('div.mgo-q', { style: { color: '#1d1826' } }, line)])); ctx.status('Interview over.'); life.after(1500, () => ctx.finish()); return;
        }
        const q = qs[i], sub = (t) => t.replace('{job}', job.toLowerCase()).replace('{emp}', emp), order = O.sh(r, [1, 2, 3, 4]);
        ctx.status('Question ' + (i + 1) + ' of ' + nQ + ' · interviewing for ' + job + ' at ' + emp);
        O.clear(host); host.appendChild(h('div.mgo-paper', [h('div.cap', boss + ' asks'), h('div.mgo-q', { style: { color: '#1d1826' } }, sub(q[0]))]));
        const box = O.opts(K, order.map((k) => sub(q[k])), (j, tile, tiles) => {
          const ql = 4 - order[j]; let d = [-50, -15, 30, 55][ql] / nQ; if (d < 0) d *= 1 - cha / 200; else d *= 1 + pre / 500;
          mood = clamp(mood + d, 0, 100); answers.push(ql); tile.classList.add(ql >= 2 ? 'ok' : 'no'); if (ql < 3) tiles[order.indexOf(1)].classList.add('ok');
          ctx.flash(ql >= 2 ? 'good' : 'bad'); ctx.sfx(ql >= 2 ? 'good' : 'error'); i++; paint(); publish(); life.after(ql >= 3 ? 500 : 900, step);
        }, { cols: 1 });
        box._answer = order.indexOf(1); box._worst = order.indexOf(4); box._decent = order.indexOf(2); box.classList.add('mgo-ask'); host.appendChild(box);
      }
      paint(); publish(); step();
    }
  });

  /* ====================================================================== 12. FREELANCE (gig work at a home computer)
     cfg: { level, secs, gig?: 'colour'|'entry'|'triage'|'proof' (skip the picker) }
     stats: gig, mult (the gig's base rate), payout (= mult x (0.5 + score)) — multiply your base gig fee by payout. */
  const GIGS = {
    colour: { n: 'Logo colour match', d: 'A client lost their brand file. Mix their exact colour from a swatch.', m: 1.2 },
    entry: { n: 'Invoice data entry', d: 'Key in scanned invoices exactly as printed.', m: 1.0 },
    triage: { n: 'Bug triage', d: 'Sort an overnight pile of bug reports by severity.', m: 0.9 },
    proof: { n: 'Proofreading', d: 'Find the typos in copy before it goes to print.', m: 1.3 }
  };
  const BUGREP = [[0, 'App closes itself when you tap Pay.'], [0, 'Saving a draft deletes the previous draft.'], [0, 'Customers are charged twice on checkout.'], [0, 'Anyone can open another user’s statements by editing the link.'], [0, 'Login fails for every account since the update.'], [0, 'Exported payroll file has other companies’ staff in it.'],
    [1, 'Search returns nothing; no other way to find an order.'], [1, 'Password reset email never arrives.'], [1, 'Map shows the wrong district for every address.'], [1, 'Cannot upload a profile photo at all.'], [1, 'Delivery tracker is stuck on "preparing" for all orders.'], [1, 'Calendar invites are sent an hour late.'],
    [2, 'Footer says "Port Vertiy".'], [2, 'Button is two pixels off-centre on small screens.'], [2, 'Dark mode uses a slightly different grey in Settings.'], [2, 'Sort arrow points the wrong way; sorting itself works.'], [2, 'Export button fails, but copy-and-paste works fine.'], [2, 'Tooltip text is cut off on very long names.']];
  const COPY = ['Drip Theory opens its ninth cafe on Lumen Street this Friday with free filter coffee until noon.', 'The Verity Metro will run extra trains after the harbour fireworks on Saturday evening.', 'Kessler’s Pawn has served Old Saltgate for three generations and still writes every ticket by hand.', 'Residents of Aurelia Heights have asked the council to trim the hedges along Summit Road before winter.', 'FreshWay Markets promises lower prices on bread, eggs and oranges through the end of the season.', 'Longhaul Logistics is hiring forty warehouse workers for its new depot beside the Rustwater canal.', 'Tickets for the Starlight Pictures premiere sold out within minutes of going online this morning.', 'The Tradewinds night market returns with noodle carts, paper lanterns and a brass band from the docks.', 'Brightgrid warns customers that storm repairs may leave several blocks without power until Thursday.', 'A restored Duquesne Marauder fetched a record price at the Crown Exchange charity auction.'];
  MG.def('freelance', {
    name: 'Gigs Online', help: 'Pick a gig, then do it well. Harder gigs pay a higher rate.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, K = O.keys(ctx), life = O.life(ctx), el = ctx.el; let R = null, mult = 1;
      ctx.stats.payout = 0; ctx.stats.gig = null;
      ctx.onEnd(() => { ctx.stats.payout = ctx.stats.gig ? +(mult * (0.5 + ctx.score)).toFixed(2) : 0; });
      const begin = (k, m) => { mult = m; ctx.stats.gig = k; ctx.stats.mult = m; const per = { colour: 9 + L, entry: 8 + L * 1.4, triage: 4.2, proof: 17 + L * 2 }[k]; R = O.rounds(ctx, Math.round((ctx.timeLeft - 1) / per)); ({ colour, entry, triage, proof })[k](); };
      function picker() {
        ctx.status('Three listings on GigHarbor. Choose one.'); K.set({}); O.clear(el);
        const ks = O.sh(r, Object.keys(GIGS)).slice(0, 3), ms = ks.map((k) => +(GIGS[k].m + r.pick([-0.1, 0, 0.1])).toFixed(1));
        const box = O.opts(K, ks.map((k, i) => h('div', [h('b', GIGS[k].n), '  ', h('span.pill.acc', 'rate x' + ms[i].toFixed(1)), h('div.xs.mut', r.pick(O.BIZ) + ' · ' + GIGS[k].d)])), (i) => { ctx.sfx('click'); begin(ks[i], ms[i]); }, { cols: 1 });
        box._gigs = ks; el.appendChild(h('div.cap', 'GigHarbor · open listings')); el.appendChild(box);
      }
      function colour() {
        const steps = L <= 2 ? 4 : L <= 4 ? 6 : 8, v = (n) => Math.round((n / (steps - 1)) * 255), css = (c) => 'rgb(' + v(c[0]) + ',' + v(c[1]) + ',' + v(c[2]) + ')';
        const tgt = [r.i(steps), r.i(steps), r.i(steps)], cur = [r.i(steps), r.i(steps), r.i(steps)]; if (cur.join() === tgt.join()) cur[0] = (cur[0] + 1) % steps; let sent = false;
        ctx.status('Match the client’s swatch. Each slider has ' + steps + ' steps.'); O.clear(el);
        const a = h('div.mgo-sw', { style: { background: css(tgt) } }, 'client swatch'), b = h('div.mgo-sw', 'your mix'), note = h('div.mgo-note');
        const sl = ['Red', 'Green', 'Blue'].map((n, i) => { const inp = h('input', { type: 'range', min: 0, max: steps - 1, step: 1, value: cur[i], id: 'mgo-c' + i, style: { flex: '1', accentColor: ['#ff6464', '#62d68c', '#5cb8ff'][i] }, oninput: () => { cur[i] = +inp.value; paint(); } }); return inp; });
        const paint = () => { b.style.background = css(cur); sl.forEach((s, i) => { s.value = cur[i]; }); };
        const adj = (i, d) => { if (sent) return; cur[i] = clamp(cur[i] + d, 0, steps - 1); ctx.sfx('tick'); paint(); };
        const submit = () => { if (sent) return; sent = true; const off = tgt.reduce((s, t, i) => s + Math.abs(t - cur[i]), 0); note.textContent = off === 0 ? 'Exact match. Client approved.' : 'Off by ' + off + ' step' + (off > 1 ? 's' : '') + '.'; note.className = 'mgo-note ' + (off === 0 ? 'ok' : 'no'); R.add(Math.max(0, 1 - off * 0.3)); life.after(off === 0 ? 450 : 900, colour); };
        K.set({ q: () => adj(0, 1), a: () => adj(0, -1), w: () => adj(1, 1), s: () => adj(1, -1), e: () => adj(2, 1), d: () => adj(2, -1), enter: submit });
        el.appendChild(h('div.row', [a, b]));
        ['Red', 'Green', 'Blue'].forEach((n, i) => el.appendChild(h('div.row', [h('span.sm', { style: { width: '50px' } }, n), h('span.kbd', 'ASD'[i]), sl[i], h('span.kbd', 'QWE'[i])])));
        el.appendChild(h('div.row.sb', [note, h('button.btn.pri.sm', { onclick: submit }, ['Send proof ', h('span.kbd', 'Enter')])]));
        el._answer = tgt; el._set = (t) => { for (let i = 0; i < 3; i++) cur[i] = t[i]; paint(); }; paint();
      }
      function entry() {
        const amt = (r.r(20, 9000) + r.r(0, 99) / 100).toFixed(2), parts = ['INV-' + r.r(10000, 99999), r.pick(O.LAST).toUpperCase(), amt];
        if (L >= 3) parts.push(r.r(1, 28) + '/' + r.r(1, 4)); if (L >= 5) parts.splice(1, 0, 'PO' + r.r(100, 999));
        const want = parts.join(' '); let sent = false; ctx.status('Type the line exactly as scanned, then Enter.'); O.clear(el);
        const inp = h('input.inp', { type: 'text', id: 'mgo-entry', autocomplete: 'off', spellcheck: false, placeholder: 'type here' }), note = h('div.mgo-note');
        const submit = () => {
          if (sent) return; sent = true; const got = inp.value.trim().toUpperCase().replace(/\s+/g, ' ');
          let same = 0; const n = Math.max(got.length, want.length); for (let i = 0; i < n; i++) if (got[i] === want[i]) same++;
          const ok = got === want; note.textContent = ok ? 'Record saved.' : 'Mismatch. Expected ' + want; note.className = 'mgo-note ' + (ok ? 'ok' : 'no'); R.add(ok ? 1 : got.length ? (same / n) * 0.5 : 0); life.after(ok ? 300 : 1000, entry);
        };
        K.set({ enter: submit }); inp.addEventListener('input', () => ctx.sfx('type'));
        el.appendChild(h('div.mgo-paper', [h('div.cap', 'Scan ' + r.r(100, 999)), h('div.mgo-big', { style: { letterSpacing: '.06em', color: '#1d1826' } }, want)])); el.appendChild(inp);
        el.appendChild(h('div.row.sb', [note, h('button.btn.pri.sm', { onclick: submit }, ['Save ', h('span.kbd', 'Enter')])])); el._answer = want; setTimeout(() => inp.focus(), 20);
      }
      function triage() {
        const b = r.pick(BUGREP); ctx.status('Critical: crashes, lost data, money, security. High: broken with no workaround. Low: cosmetic or has a workaround.'); K.set({}); O.clear(el);
        el.appendChild(h('div.mgo-paper', [h('div.cap', 'Report #' + r.r(1000, 9999) + ' · ' + r.pick(['PingPay', 'VeriCell app', 'Metro tickets', 'Drip Theory rewards', 'GigHarbor', 'FreshWay online'])), h('div.mgo-q', { style: { color: '#1d1826' } }, b[1])]));
        const box = O.opts(K, ['Critical', 'High', 'Low'], (i, tile, tiles) => { const ok = i === b[0]; tile.classList.add(ok ? 'ok' : 'no'); tiles[b[0]].classList.add('ok'); R.add(ok ? 1 : Math.abs(i - b[0]) === 1 ? 0.3 : 0); life.after(ok ? 250 : 700, triage); }, { cols: 3, keys: ['c', 'h', 'l'] });
        box._answer = b[0]; box.classList.add('mgo-ask'); el.appendChild(box);
      }
      function proof() {
        const words = (r.pick(COPY) + ' ' + r.pick(COPY)).split(' '), k = 2 + Math.ceil(L / 2), cand = O.sh(r, words.map((w, i) => i).filter((i) => /^[a-z]{5,}[.,]?$/.test(words[i]))).slice(0, k), bad = new Set(cand);
        cand.forEach((i) => { const w = words[i], j = r.r(1, w.replace(/[.,]$/, '').length - 2), t = r.i(3); let nw = t === 0 ? w.slice(0, j) + w[j + 1] + w[j] + w.slice(j + 2) : t === 1 ? w.slice(0, j) + w.slice(j + 1) : w.slice(0, j) + w[j] + w.slice(j); if (nw === w) nw = w.slice(0, j) + w.slice(j + 1); words[i] = nw; });
        const flags = new Set(); let cur = 0, sent = false; ctx.status('There are ' + bad.size + ' typos. Flag each one, then send.'); O.clear(el);
        const spans = words.map((w, i) => h('span.mgo-word', { onclick: () => { cur = i; tog(i); } }, w)), paper = h('div.mgo-paper', { style: { fontSize: '14px', lineHeight: '1.9' } });
        spans.forEach((s) => { paper.appendChild(s); paper.appendChild(document.createTextNode(' ')); });
        const paint = () => spans.forEach((s, i) => { s.classList.toggle('flag', flags.has(i)); s.style.outline = i === cur && !sent ? '1px solid #3f74c9' : ''; });
        const tog = (i) => { if (sent) return; flags.has(i) ? flags.delete(i) : flags.add(i); ctx.sfx('click'); paint(); };
        const submit = () => { if (sent) return; sent = true; let hit = 0, wrong = 0; flags.forEach((i) => (bad.has(i) ? hit++ : wrong++)); spans.forEach((s, i) => { s.classList.remove('flag'); if (bad.has(i)) s.classList.add('ok'); else if (flags.has(i)) s.classList.add('no'); }); paint(); R.add(Math.max(0, hit - 0.5 * wrong) / bad.size); life.after(1000, proof); };
        K.set({ arrowright: () => { cur = Math.min(words.length - 1, cur + 1); paint(); }, arrowleft: () => { cur = Math.max(0, cur - 1); paint(); }, ' ': () => tog(cur), enter: submit });
        el.appendChild(paper); el.appendChild(h('div.row.sb', [h('span.xs.mut', [h('span.kbd', '← →'), ' move  ', h('span.kbd', 'Space'), ' flag  ', h('span.kbd', 'Enter'), ' send']), h('button.btn.pri.sm', { onclick: submit }, 'Send corrections')]));
        el._answer = Array.from(bad); el._spans = spans; paint();
      }
      if (GIGS[ctx.cfg.gig]) begin(ctx.cfg.gig, GIGS[ctx.cfg.gig].m); else picker();
    }
  });
})();
