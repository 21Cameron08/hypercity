/* HYPERCITY — phone app: Bank. Also defines HC.ui.fin, the small chart kit shared by Bank, Tradewise and Ledger. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, $ = HC.money, D = HC.data;
  const B = () => HC.bank;

  /* ---------- HC.ui.fin: crisp canvas charts ---------- */
  const fin = (HC.ui.fin = {});
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#888';
  fin.col = { good: '#62d68c', bad: '#ff6464', acc: '#ffb52e', cy: '#3fe0e8', vi: '#b78cff', mut: '#9c95b3', line: '#3a3452', dim: '#6c6585' };
  fin.width = function (inset) { const v = HC.phone && HC.phone.view; return Math.max(220, (v && v.clientWidth ? v.clientWidth : 314) - 20 - (inset || 0)); };
  fin.cv = function (w, hh) {
    const dpr = Math.min(3, window.devicePixelRatio || 1), c = document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr); c.className = 'fin-cv'; c.style.maxWidth = w + 'px';
    const g = c.getContext('2d'); g.scale(dpr, dpr); return { c, g };
  };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  /* line chart. o: {w, h, color, base (dashed reference value), fmt(v), fill:true, xl:[left,right] axis captions, zero:false} */
  fin.line = function (vals, o) {
    o = o || {}; const w = o.w || fin.width(), hh = o.h || 120, { c, g } = fin.cv(w, hh);
    if (!vals || vals.length < 2) { g.fillStyle = fin.col.dim; g.font = '11px ' + css('--f-mono'); g.textAlign = 'center'; g.fillText('Not enough history yet', w / 2, hh / 2); return c; }
    let mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (o.base != null) { mn = Math.min(mn, o.base); mx = Math.max(mx, o.base); }
    if (o.zero) mn = Math.min(mn, 0);
    if (mx - mn < 1e-9) { mx += 1; mn -= 1; }
    const pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
    const L = 4, R = 46, T = 6, Bm = o.xl ? 16 : 6, pw = w - L - R, ph = hh - T - Bm;
    const X = (i) => L + (pw * i) / (vals.length - 1), Y = (v) => T + ph * (1 - (v - mn) / (mx - mn));
    const ref = o.base != null ? o.base : vals[0], up = vals[vals.length - 1] >= ref, col = o.color || (up ? fin.col.good : fin.col.bad);
    const fmt = o.fmt || ((v) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e4 ? (v / 1e3).toFixed(0) + 'K' : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)));
    g.font = '10px ' + css('--f-mono'); g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let k = 0; k < 3; k++) { const v = mn + ((mx - mn) * (k + 0.5)) / 3, y = Math.round(Y(v)) + 0.5; g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(L, y); g.lineTo(L + pw, y); g.stroke(); g.fillStyle = fin.col.dim; g.textAlign = 'right'; g.fillText(fmt(v), w - 2, y); }
    if (o.base != null) { const y = Math.round(Y(o.base)) + 0.5; g.setLineDash([3, 3]); g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(L, y); g.lineTo(L + pw, y); g.stroke(); g.setLineDash([]); }
    if (o.fill !== false) { const gr = g.createLinearGradient(0, T, 0, T + ph); gr.addColorStop(0, rgba(col, 0.28)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(X(0), T + ph); for (let i = 0; i < vals.length; i++) g.lineTo(X(i), Y(vals[i])); g.lineTo(X(vals.length - 1), T + ph); g.closePath(); g.fill(); }
    g.strokeStyle = col; g.lineWidth = 1.6; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < vals.length; i++) { if (i) g.lineTo(X(i), Y(vals[i])); else g.moveTo(X(i), Y(vals[i])); } g.stroke();
    const lx = X(vals.length - 1), ly = Y(vals[vals.length - 1]); g.fillStyle = rgba(col, 0.25); g.beginPath(); g.arc(lx, ly, 5, 0, 6.3); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(lx, ly, 2.4, 0, 6.3); g.fill();
    if (o.xl) { g.fillStyle = fin.col.dim; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(o.xl[0], L, hh - 3); g.textAlign = 'right'; g.fillText(o.xl[1], L + pw, hh - 3); }
    return c;
  };
  fin.spark = function (vals, o) {
    o = o || {}; const w = o.w || 56, hh = o.h || 22, { c, g } = fin.cv(w, hh); c.style.width = w + 'px'; c.style.flex = 'none';
    if (!vals || vals.length < 2) return c;
    const mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), sp = mx - mn || 1, col = o.color || (vals[vals.length - 1] >= vals[0] ? fin.col.good : fin.col.bad);
    g.strokeStyle = col; g.lineWidth = 1.3; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < vals.length; i++) { const x = 1 + ((w - 2) * i) / (vals.length - 1), y = 2 + (hh - 4) * (1 - (vals[i] - mn) / sp); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    return c;
  };
  /* income/expense columns per week with a net line. rows: [{label, inc, exp}] */
  fin.flow = function (rows, o) {
    o = o || {}; const w = o.w || fin.width(), hh = o.h || 130, { c, g } = fin.cv(w, hh);
    if (!rows.length) return c;
    let mx = 1; for (const r of rows) mx = Math.max(mx, r.inc, r.exp);
    const L = 4, R = 44, T = 8, Bm = 16, pw = w - L - R, ph = hh - T - Bm, mid = T + ph / 2, half = ph / 2 - 2, bw = Math.max(4, Math.min(16, pw / rows.length - 4));
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Math.round(mid) + 0.5); g.lineTo(L + pw, Math.round(mid) + 0.5); g.stroke();
    g.font = '10px ' + css('--f-mono'); g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = fin.col.dim;
    const fm = (v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + 'K' : v.toFixed(0));
    g.fillText('+' + fm(mx), w - 2, T + 5); g.fillText('-' + fm(mx), w - 2, T + ph - 5);
    const pts = [];
    rows.forEach((r, i) => {
      const x = L + (pw * (i + 0.5)) / rows.length, ih = (half * r.inc) / mx, eh = (half * r.exp) / mx;
      g.fillStyle = fin.col.good; g.fillRect(Math.round(x - bw / 2), Math.round(mid - ih), Math.round(bw), Math.max(r.inc > 0 ? 1 : 0, Math.round(ih)));
      g.fillStyle = fin.col.bad; g.fillRect(Math.round(x - bw / 2), Math.round(mid) + 1, Math.round(bw), Math.max(r.exp > 0 ? 1 : 0, Math.round(eh)));
      pts.push([x, mid - (half * HC.clamp((r.inc - r.exp) / mx, -1, 1))]);
    });
    g.strokeStyle = fin.col.acc; g.lineWidth = 1.5; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.fillStyle = fin.col.acc; pts.forEach((p) => { g.beginPath(); g.arc(p[0], p[1], 2, 0, 6.3); g.fill(); });
    g.fillStyle = fin.col.dim; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(rows[0].label, L, hh - 3); g.textAlign = 'right'; g.fillText(rows[rows.length - 1].label, L + pw, hh - 3);
    return c;
  };
  /* credit score dial 300..850 */
  fin.gauge = function (score, o) {
    o = o || {}; const w = o.w || 220, hh = Math.round(w * 0.6), { c, g } = fin.cv(w, hh); c.style.margin = '0 auto';
    const cx = w / 2, cy = hh - 14, r = w / 2 - 14, bands = [[300, 540, '#ff6464'], [540, 600, '#ff9b52'], [600, 660, '#ffcf5a'], [660, 720, '#b7dc6a'], [720, 780, '#62d68c'], [780, 850, '#3fe0e8']];
    const A = (s) => Math.PI + (Math.PI * (s - 300)) / 550;
    g.lineWidth = 11; g.lineCap = 'butt';
    for (const b of bands) { g.strokeStyle = rgba(b[2], score >= b[0] ? 1 : 0.22); g.beginPath(); g.arc(cx, cy, r, A(b[0]) + 0.012, A(b[1]) - 0.012); g.stroke(); }
    const a = A(HC.clamp(score, 300, 850)); g.strokeStyle = '#efe8d8'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22)); g.lineTo(cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8)); g.stroke();
    g.fillStyle = '#efe8d8'; g.textAlign = 'center'; g.font = '600 ' + Math.round(w * 0.17) + 'px ' + css('--f-disp'); g.fillText(String(score), cx, cy - 8);
    g.font = '10px ' + css('--f-mono'); g.fillStyle = fin.col.dim; g.textAlign = 'left'; g.fillText('300', cx - r - 8, cy + 12); g.textAlign = 'right'; g.fillText('850', cx + r + 8, cy + 12);
    return c;
  };
  /* stacked allocation bar + legend. parts: [{label, v, color}] */
  fin.alloc = function (parts) {
    parts = parts.filter((p) => p.v > 0); const tot = parts.reduce((s, p) => s + p.v, 0) || 1;
    return h('div.col', { style: { gap: '6px' } }, [h('div.fin-stack', parts.map((p) => h('i', { style: { width: (p.v / tot) * 100 + '%', background: p.color }, title: p.label }))), h('div.fin-legend', parts.map((p) => h('span', [h('i', { style: { background: p.color } }), p.label + ' ' + Math.round((p.v / tot) * 100) + '%'])))]);
  };
  fin.chg = function (pct, txt) { return h('span.fin-chg.' + (pct > 0.00005 ? 'pos' : pct < -0.00005 ? 'neg' : 'flat'), txt || HC.pct(pct, 2)); };
  fin.seg = function (opts, cur, on, cls) { return h('div.fin-seg' + (cls ? '.' + cls : ''), opts.map((o) => h('button' + (o[2] ? '.' + o[2] : '') + (cur === o[0] ? '.on' : ''), { onclick: () => on(o[0]) }, o[1]))); };
  fin.CAT = { wages: '#62d68c', tips: '#a8d45a', business: '#3fe0e8', rent_income: '#4f9ad6', dividends: '#b78cff', invest: '#8a7be0', sale: '#e2a03a', gift: '#f0a0b4', crime: '#ff6464', other: '#9c95b3', housing: '#ffb52e', utilities: '#e2803a', food: '#f6d960', shopping: '#e56aa8', transport: '#4fd4e0', vehicle: '#4f9ad6', health: '#62d68c', fun: '#b78cff', education: '#8ed6b8', debt: '#ff6464', tax: '#c9d0d8', fees: '#ff9b52', legal: '#a073e0' };
  fin.catName = (c) => ({ rent_income: 'rental income', invest: 'investments', fun: 'entertainment' }[c] || c);

  /* ---------- Bank app ---------- */
  const chip = (id) => h('span.fin-chip', { style: { background: B().bankDef(id).color } }, B().bankDef(id).short);
  const toast = (r, ok) => HC.ui.toast(r.ok ? ok : r.reason || 'Declined', r.ok ? 'good' : 'bad');
  const srcLabel = (src) => { if (src === 'cash') return 'Cash'; if (src.slice(0, 5) === 'acct:') { const a = B().acct(src.slice(5)); return a ? B().acctName(a) : 'Closed account'; } if (src.slice(0, 5) === 'card:') { const c = B().card(src.slice(5)); return c ? B().cardName(c) : 'Card'; } return src === 'broker' ? 'Tradewise' : src === 'arrears' ? 'Arrears' : 'Loan'; };
  let search = '';
  function txRow(tx, showSrc) {
    return h('div.fin-tx', [h('i.fin-dot', { style: { background: fin.CAT[tx.cat] || (tx.cat === 'transfer' ? '#57507a' : '#9c95b3') } }), h('div.grow', [h('div.d', tx.desc), h('div.m', HC.time.stamp(tx.t) + ' · ' + fin.catName(tx.cat) + (showSrc ? ' · ' + srcLabel(tx.src) : ''))]), h('div.num.sm' + (tx.amt > 0 ? '.pos' : ''), (tx.amt > 0 ? '+' : '') + $(tx.amt, 'cents'))]);
  }
  function txList(filter, showSrc) {
    const box = h('div.col', { style: { gap: 0 } });
    const fill = () => {
      box.textContent = ''; const q = search.trim().toLowerCase(); let n = 0;
      for (const tx of HC.state.bank.tx) { if (!filter(tx)) continue; if (q && (tx.desc + ' ' + tx.cat + ' ' + Math.abs(tx.amt)).toLowerCase().indexOf(q) < 0) continue; box.appendChild(txRow(tx, showSrc)); if (++n >= 80) break; }
      if (!n) box.appendChild(h('div.empty', q ? 'Nothing matches “' + search + '”.' : 'No transactions yet.'));
    };
    const inp = h('input.inp', { id: 'bank-search', type: 'search', placeholder: 'Search transactions', value: search, oninput: (e) => { search = e.target.value; fill(); } });
    fill(); return [inp, h('div.card', { style: { padding: '2px 10px' } }, box)];
  }
  function pickSrc(title, amt, cb, exclude) {
    const opts = B().options(amt).filter((x) => x.kind !== 'credit' && x.id !== exclude);
    HC.ui.choose(title, opts.map((x) => ({ label: x.label, sub: x.sub, disabled: !x.ok, onPick: () => cb(x.id) })));
  }

  const views = {
    main(v, ctx) {
      const b = HC.state.bank, bk = B(), st = HC.state, accts = b.accounts, cards = bk.cards(), credit = cards.filter((c) => c.type === 'credit');
      const total = accts.reduce((s, a) => s + a.bal, 0);
      if (!accts.length && !credit.length && !b.loans.length) {
        v.appendChild(h('div.fin-banner', [h('div.row', [HC.ui.icon('bank', '#ffb52e', 3), h('div', [h('div.h2', 'No bank account yet'), h('div.xs.mut', 'You are living on cash: ' + $(st.player.cash, 'cents') + ' in your pocket.')])]),
          h('div.sm', 'Without an account your pay arrives as a paper cheque and the cashing counter keeps 3%. An account also starts your credit file, which is what unlocks cards, car loans and mortgages.')]));
        v.appendChild(h('div.card.col', [h('div.cap', 'Where to open one'),
          h('div.li', [chip('tcu'), h('div.grow', [h('div.t', 'Tidewater Credit Union'), h('div.s', 'Branch in Old Saltgate · $5 to open · no fees')])]),
          h('div.li', [chip('fvn'), h('div.grow', [h('div.t', 'First Verity National'), h('div.s', 'Branches city-wide · $25 to open · $3/wk under $1,500')])]),
          h('div.li', [chip('aurum'), h('div.grow', [h('div.t', 'Aurum Private Bank'), h('div.s', 'Crown Exchange · $250,000 minimum')])]),
          h('div.li', [chip('ping'), h('div.grow', [h('div.t', 'PingPay'), h('div.s', 'Right here on your phone · free')])])]));
        v.appendChild(h('button.btn.pri.big', { onclick: () => ctx.push('ping') }, 'Open PingPay in a minute'));
        v.appendChild(h('button.btn', { onclick: () => ctx.push('score') }, 'Credit score: ' + bk.score() + ' · ' + bk.scoreBand()));
        return;
      }
      v.appendChild(h('div.fin-hero', [h('div.cap', 'Total in the bank'), h('div.v', $(total, 'cents')), h('div.xs.mut', 'Cash on hand ' + $(st.player.cash, 'cents') + (credit.length ? ' · credit available ' + $(bk.creditAvail()) : ''))]));
      v.appendChild(h('div.fin-act', [
        h('button.btn', { disabled: accts.length < 2, onclick: () => ctx.push('transfer') }, [HC.ui.icon('cash', '#3fe0e8', 2), 'Transfer']),
        h('button.btn', { onclick: () => ctx.push('method') }, [HC.ui.icon('bag', '#ffb52e', 2), 'Pay with']),
        h('button.btn', { onclick: () => ctx.push('activity') }, [HC.ui.icon('news', '#b78cff', 2), 'Activity'])]));
      if (b.arrears.bal > 0) v.appendChild(h('div.card.click.row.sb', { style: { borderColor: 'var(--bad)' }, onclick: () => ctx.push('arrears') }, [h('div', [h('div.neg', { style: { fontWeight: 600 } }, 'In arrears'), h('div.xs.mut', 'Penalty interest is running. Tap to pay.')]), h('span.num.neg', $(b.arrears.bal, 'cents'))]));
      if (accts.length) {
        v.appendChild(h('div.cap', 'Accounts'));
        for (const a of accts) v.appendChild(h('div.card.click.row.sb', { onclick: () => ctx.push('acct', { id: a.id }) }, [h('div.col', { style: { gap: '4px' } }, [h('div.row', [chip(a.bank), b.primary === a.id ? h('span.pill.acc', 'Primary') : null]), h('div', { style: { fontWeight: 600 } }, D.bankProducts[a.bank][a.type].name), h('div.xs.mut', '••' + a.no + (a.type === 'savings' ? ' · ' + (bk.apy(a) * 100).toFixed(2) + '% APY' : ''))]), h('div.fin-big' + (a.bal < 0 ? '.neg' : ''), $(a.bal, 'cents'))]));
      }
      if (cards.length) {
        v.appendChild(h('div.cap', 'Cards'));
        for (const c of cards) v.appendChild(h('div.card.click.col', { onclick: () => ctx.push('card', { id: c.id }) }, [h('div.row.sb', [h('div', [h('div', { style: { fontWeight: 600 } }, bk.cardName(c)), h('div.xs.mut', c.type === 'debit' ? 'Debit · spends from checking' : (c.apr * 100).toFixed(1) + '% APR')]), c.type === 'credit' ? h('div.right', [h('div.num', $(c.bal, 'cents')), h('div.xs.mut', 'of ' + $(c.limit))]) : h('span.pill', 'Debit')]), c.type === 'credit' ? h('div.bar' + (c.bal / c.limit > 0.7 ? '.bad' : c.bal / c.limit > 0.3 ? '' : '.good'), h('i', { style: { width: HC.clamp((c.bal / c.limit) * 100, 0, 100) + '%' } })) : null]));
      }
      if (b.loans.length) {
        v.appendChild(h('div.cap', 'Loans'));
        for (const l of b.loans) v.appendChild(h('div.card.click.col', { onclick: () => ctx.push('loan', { id: l.id }) }, [h('div.row.sb', [h('div', [h('div', { style: { fontWeight: 600 } }, l.desc), h('div.xs.mut', bk.bankDef(l.bank).short + ' · ' + $(l.payment, 'cents') + '/wk · ' + l.left + ' wk left')]), h('div.num', $(l.bal, 'cents'))]), h('div.bar.cy', h('i', { style: { width: HC.clamp((1 - l.bal / l.principal) * 100, 0, 100) + '%' } }))]));
      }
      v.appendChild(h('div.card.click.row.sb', { onclick: () => ctx.push('score') }, [h('div', [h('div.cap', 'Credit score'), h('div', { style: { fontWeight: 600 } }, bk.scoreBand())]), h('div.fin-big.acc', bk.score())]));
      if (!bk.hasAccount('ping')) v.appendChild(h('button.btn', { onclick: () => ctx.push('ping') }, 'Open a PingPay account'));
      else v.appendChild(h('button.btn', { onclick: () => ctx.push('ping') }, 'PingPay products'));
    },
    acct(v, ctx) {
      const bk = B(), a = bk.acct(ctx.params.id); if (!a) { ctx.back(); return; }
      const pr = D.bankProducts[a.bank][a.type]; ctx.title(pr.name);
      v.appendChild(h('div.fin-hero', [h('div.row', [chip(a.bank), h('span.xs.mut', '••' + a.no)]), h('div.v' + (a.bal < 0 ? '.neg' : ''), $(a.bal, 'cents')),
        h('div.xs.mut', a.type === 'savings' ? (bk.apy(a) * 100).toFixed(2) + '% APY · about ' + $((a.bal * bk.apy(a)) / 16, 'cents') + ' interest a week' : pr.fee ? (a.bal >= pr.waive ? 'Weekly fee waived' : $(pr.fee) + ' weekly fee until you hold ' + $(pr.waive)) : 'No weekly fee')]));
      v.appendChild(h('div.row.wrap', [
        h('button.btn.sm', { disabled: HC.state.bank.accounts.length < 2, onclick: () => ctx.push('transfer', { from: a.id }) }, 'Transfer'),
        a.type === 'checking' && HC.state.bank.primary !== a.id ? h('button.btn.sm', { onclick: () => { bk.setPrimary(a.id); ctx.refresh(); } }, 'Make primary') : null,
        a.type === 'checking' && HC.state.bank.primary === a.id ? h('span.pill.acc', 'Pay lands here') : null,
        a.bank === 'ping' ? h('button.btn.sm.ghost', { onclick: () => HC.ui.confirm('Close ' + pr.name + '?', 'The balance is paid out to you in cash.', () => { toast(bk.closeAccount(a.id), 'Account closed'); ctx.back(); }, 'Close', 'bad') }, 'Close') : null]));
      v.appendChild(h('div.xs.dim', 'Cash goes in and out at ATMs and branch tellers.'));
      txList((tx) => tx.src === 'acct:' + a.id).forEach((n) => v.appendChild(n));
    },
    activity(v, ctx) { ctx.title('Activity'); txList(() => true, true).forEach((n) => v.appendChild(n)); },
    transfer(v, ctx) {
      ctx.title('Transfer'); const bk = B(), accts = HC.state.bank.accounts; const s = views._tr || (views._tr = {});
      if (ctx.params.from && !s.touched) s.from = ctx.params.from;
      if (!bk.acct(s.from)) s.from = accts[0] && accts[0].id; if (!bk.acct(s.to) || s.to === s.from) { const o = accts.find((a) => a.id !== s.from); s.to = o && o.id; }
      const sel = (id, cur, on) => h('select.inp', { id, onchange: (e) => { s.touched = 1; on(e.target.value); ctx.refresh(); } }, accts.map((a) => h('option', { value: a.id, selected: a.id === cur }, bk.acctName(a) + '  ' + $(a.bal, 'cents'))));
      const amt = h('input.inp', { id: 'tr-amt', type: 'number', min: 0, step: 0.01, placeholder: '0.00', value: s.amt || '', oninput: (e) => { s.amt = e.target.value; } });
      const from = bk.acct(s.from);
      v.appendChild(h('div.card.col', [h('label.cap', { for: 'tr-from' }, 'From'), sel('tr-from', s.from, (x) => { s.from = x; }), h('label.cap', { for: 'tr-to' }, 'To'), sel('tr-to', s.to, (x) => { s.to = x; }), h('label.cap', { for: 'tr-amt' }, 'Amount'), h('div.row', [h('span.num', '$'), amt]),
        h('div.row', [0.25, 0.5, 1].map((f) => h('button.btn.sm', { onclick: () => { s.amt = Math.floor(Math.max(0, from.bal) * f * 100) / 100; amt.value = s.amt; } }, f === 1 ? 'All' : f * 100 + '%'))),
        h('button.btn.pri', { onclick: () => { const r = bk.transfer(s.from, s.to, parseFloat(s.amt)); toast(r, 'Moved ' + $(parseFloat(s.amt), 'cents')); if (r.ok) { s.amt = ''; ctx.back(); } } }, 'Move money')]));
      v.appendChild(h('div.xs.dim', 'Transfers between your own accounts are instant and free, at any bank.'));
    },
    card(v, ctx) {
      const bk = B(), c = bk.card(ctx.params.id), b = HC.state.bank; if (!c || c.closed) { ctx.back(); return; }
      ctx.title(c.type === 'credit' ? D.bankProducts[c.bank].credit.name : 'Debit card');
      const bd = bk.bankDef(c.bank);
      v.appendChild(h('div.fin-cardviz', { style: { background: 'linear-gradient(135deg, ' + bd.color + ', #15121f 140%)' } }, [h('div.row.sb', [h('div.nm', c.type === 'credit' ? D.bankProducts[c.bank].credit.name : bd.short + ' Debit'), h('div.chipc')]), h('div.no', '•••• •••• •••• ' + c.no), h('div.row.sb', [h('span.xs', (HC.state.player.name || 'CARDHOLDER').toUpperCase()), h('span.xs', c.type.toUpperCase())])]));
      const isDef = b.pref === 'card:' + c.id || (c.type === 'debit' && b.pref === 'acct:' + c.acct);
      if (c.type === 'debit') {
        const a = bk.acct(c.acct);
        v.appendChild(h('div.card', [h('div.kv', [h('span', 'Linked account'), h('span', a ? bk.acctName(a) : '-')]), h('div.kv', [h('span', 'Available'), h('span', a ? $(a.bal, 'cents') : '-')])]));
      } else {
        const u = c.bal / c.limit, due = Math.max(0, c.minDue - c.paid), stmtLeft = Math.max(0, Math.min(c.bal, c.stmt - c.paid));
        v.appendChild(h('div.card.col', [h('div.row.sb', [h('div', [h('div.cap', 'Balance'), h('div.fin-big', $(c.bal, 'cents'))]), h('div.right', [h('div.cap', 'Available'), h('div.fin-big.pos', $(Math.max(0, c.limit - c.bal)))])]),
          h('div.bar' + (u > 0.7 ? '.bad' : u > 0.3 ? '' : '.good'), h('i', { style: { width: HC.clamp(u * 100, 0, 100) + '%' } })), h('div.xs.mut', Math.round(u * 100) + '% of your ' + $(c.limit) + ' limit in use' + (u > 0.3 ? ' — above 30% drags your score' : '')),
          h('div.sep'), h('div.kv', [h('span', 'Last statement'), h('span', $(c.stmt, 'cents'))]), h('div.kv', [h('span', 'Paid since'), h('span', $(c.paid, 'cents'))]), h('div.kv', [h('span', 'Minimum due Monday'), h('span' + (due > 0 ? '.neg' : '.pos'), due > 0 ? $(due, 'cents') : 'Covered')]), h('div.kv', [h('span', 'APR on carried balance'), h('span', (c.apr * 100).toFixed(1) + '%')])]));
        const pay = (n) => pickSrc('Pay from', n, (src) => { toast(bk.payCard(c.id, n, src), 'Paid ' + $(n, 'cents')); ctx.refresh(); });
        v.appendChild(h('div.row.wrap', [h('button.btn.sm', { disabled: !(due > 0), onclick: () => pay(due) }, 'Minimum ' + $(due, 'cents')), h('button.btn.sm', { disabled: !(stmtLeft > 0), onclick: () => pay(stmtLeft) }, 'Statement ' + $(stmtLeft, 'cents')), h('button.btn.sm.pri', { disabled: !(c.bal > 0), onclick: () => pay(c.bal) }, 'Pay all'), h('button.btn.sm', { disabled: !(c.bal > 0), onclick: () => HC.ui.amount('Pay ' + bk.cardName(c), { max: c.bal }, pay) }, 'Other')]));
        v.appendChild(h('div.card.col', [h('div.cap', 'Autopay from primary checking'), fin.seg([['off', 'Off'], ['min', 'Minimum'], ['full', 'In full']], c.autopay || 'off', (x) => { c.autopay = x; ctx.refresh(); }, 'wide'), h('div.xs.mut', 'Statements close Monday. Clear the whole statement and you pay no interest at all.')]));
      }
      v.appendChild(h('button.btn' + (isDef ? '.good' : ''), { onclick: () => { bk.setPref(isDef ? 'auto' : 'card:' + c.id); ctx.refresh(); } }, isDef ? 'Default payment method ✓' : 'Make default payment method'));
      if (c.type === 'credit') {
        v.appendChild(h('button.btn.ghost.sm', { onclick: () => HC.ui.confirm('Close this card?', 'Closing a card shortens your credit history.', () => { toast(bk.closeCard(c.id), 'Card closed'); ctx.refresh(); }, 'Close card', 'bad') }, 'Close card'));
        v.appendChild(h('div.cap', 'Card activity')); const box = h('div.card', { style: { padding: '2px 10px' } }); let n = 0;
        for (const tx of b.tx) if (tx.src === 'card:' + c.id) { box.appendChild(txRow(tx)); if (++n >= 40) break; } if (!n) box.appendChild(h('div.empty', 'Nothing charged yet.')); v.appendChild(box);
      }
    },
    loan(v, ctx) {
      const bk = B(), l = bk.loan(ctx.params.id); if (!l) { ctx.back(); return; } ctx.title(bk.LOAN_LABEL[l.kind]);
      v.appendChild(h('div.fin-hero', [h('div.row', [chip(l.bank), l.secured ? h('span.pill.cy', 'Secured') : h('span.pill', 'Unsecured'), l.missed ? h('span.pill.bad', l.missed + ' missed') : null]), h('div.v', $(l.bal, 'cents')), h('div.xs.mut', l.desc + ' · borrowed ' + $(l.principal))]));
      v.appendChild(h('div.card.col', [h('div.bar.cy', h('i', { style: { width: HC.clamp((1 - l.bal / l.principal) * 100, 0, 100) + '%' } })), h('div.kv', [h('span', 'Repaid'), h('span', Math.round(HC.clamp(1 - l.bal / l.principal, 0, 1) * 100) + '%')]), h('div.kv', [h('span', 'APR'), h('span', (l.apr * 100).toFixed(2) + '%')]), h('div.kv', [h('span', 'Weekly payment'), h('span', $(l.payment, 'cents'))]), h('div.kv', [h('span', 'Weeks remaining'), h('span', l.left)]), h('div.kv', [h('span', 'Taken out'), h('span', HC.time.date(l.opened))])]));
      v.appendChild(h('div.row', [h('button.btn.grow', { onclick: () => pickSrc('Pay from', 0, (src) => HC.ui.amount('Extra payment', { max: Math.min(l.bal, bk.avail(src)), note: 'Goes straight to principal. No early-repayment fee.' }, (n) => { toast(bk.payLoan(l.id, n, src), 'Paid ' + $(n, 'cents')); ctx.refresh(); })) }, 'Pay extra'), h('button.btn.pri.grow', { onclick: () => pickSrc('Pay off ' + $(l.bal, 'cents') + ' from', l.bal, (src) => { toast(bk.payLoan(l.id, l.bal, src), 'Loan cleared'); ctx.refresh(); }) }, 'Pay off')]));
      v.appendChild(h('div.cap', 'Next payments (auto-debited Mondays)'));
      v.appendChild(h('div.card', { style: { padding: '4px 10px' } }, [h('div.kv.xs', [h('span', 'Week'), h('span', 'Interest / principal / balance')])].concat(bk.schedule(l, 8).map((r) => h('div.kv.xs', [h('span', HC.time.date(r.week * 7)), h('span', $(r.interest, 'cents') + ' / ' + $(r.principal, 'cents') + ' / ' + $(r.bal))])))));
      if (l.secured) v.appendChild(h('div.xs.dim', 'Three missed payments in a row and ' + bk.bankDef(l.bank).short + ' repossesses the collateral.'));
    },
    score(v, ctx) {
      ctx.title('Credit score'); const bk = B(), s = bk.score();
      v.appendChild(h('div.card.col.center', [fin.gauge(s, { w: Math.min(240, fin.width(26)) }), h('div.h2', bk.scoreBand()), h('div.xs.mut', s >= 720 ? 'Lenders compete for you. Expect their best rates.' : s >= 620 ? 'Most cards and loans are open to you, at middling rates.' : s >= 560 ? 'A thin or bruised file. Starter products only for now.' : 'Most lenders will decline. Build history with a small card paid in full.')]));
      v.appendChild(h('div.cap', 'What makes up your score'));
      for (const f of bk.scoreFactors()) v.appendChild(h('div.card.col', { style: { gap: '5px' } }, [h('div.row.sb', [h('span', { style: { fontWeight: 600 } }, f.label), f.weight ? h('span.xs.mut', f.weight + '% of score') : h('span.pill.bad', 'Penalty')]), h('div.bar' + (f.bad || f.pct < 0.4 ? '.bad' : f.pct > 0.75 ? '.good' : ''), h('i', { style: { width: Math.round(f.pct * 100) + '%' } })), h('div.xs.mut', f.note)]));
      if (HC.time.day < HC.state.bank.bkUntil) v.appendChild(h('div.sm.neg', 'Credit frozen for ' + (HC.state.bank.bkUntil - HC.time.day) + ' more days after bankruptcy.'));
      v.appendChild(h('div.xs.dim', 'Updated every Monday. On-time payments, low card balances and time are what move it.'));
    },
    method(v, ctx) {
      ctx.title('Pay with'); const bk = B(), b = HC.state.bank;
      v.appendChild(h('div.sm.mut', 'Choose what tills, apps and meters charge first. If it cannot cover a purchase, the next source down is tried.'));
      const row = (id, label, sub) => h('div.card.click.row.sb' + (b.pref === id ? '.hl' : ''), { onclick: () => { bk.setPref(id); ctx.refresh(); } }, [h('div', [h('div', { style: { fontWeight: 600 } }, label), h('div.xs.mut', sub)]), b.pref === id ? h('span.pill.acc', 'Default') : null]);
      v.appendChild(row('auto', 'Automatic', 'Cash first, then debit, then credit'));
      for (const o of bk.options(0)) v.appendChild(row(o.id, o.label, o.sub));
    },
    arrears(v, ctx) {
      ctx.title('Arrears'); const bk = B(), a = HC.state.bank.arrears;
      if (!(a.bal > 0)) { v.appendChild(h('div.empty', 'Nothing overdue. Keep it that way.')); return; }
      v.appendChild(h('div.fin-hero', [h('div.cap', 'Overdue'), h('div.v.neg', $(a.bal, 'cents')), h('div.xs.mut', '36% APR penalty interest, charged weekly. Collectors sweep your accounts every Monday and no lender will approve you until this is zero.')]));
      v.appendChild(h('button.btn.pri', { onclick: () => pickSrc('Pay arrears from', 0, (src) => HC.ui.amount('Pay arrears', { max: Math.min(a.bal, bk.avail(src)) }, (n) => { bk.payArrears(n, src); HC.ui.toast('Paid ' + $(n, 'cents'), 'good'); ctx.refresh(); })) }, 'Pay now'));
      v.appendChild(h('div.card', { style: { padding: '2px 10px' } }, a.items.map((i) => h('div.fin-tx', [h('i.fin-dot', { style: { background: '#ff6464' } }), h('div.grow', [h('div.d', i.desc), h('div.m', HC.time.stamp(i.t))]), h('div.num.sm.neg', $(i.amt, 'cents'))]))));
      if (bk.insolvent() && !bk.canFile()) v.appendChild(h('div.sm.mut', 'You have already been through bankruptcy court recently; it will not hear you again for two years.'));
      if (bk.canFile()) v.appendChild(h('button.btn.bad', { onclick: () => HC.ui.confirm('File for bankruptcy?', 'Unsecured debts (cards, personal loans, arrears) are wiped. In exchange: savings above $500 are surrendered, every card is closed, your score drops to the floor and you cannot borrow for 8 weeks or file again for two years. Secured and student loans stay.', () => { const r = bk.bankrupt(); HC.ui.toast(r.ok ? 'Bankruptcy discharged: ' + $(r.wiped) + ' wiped' : r.reason, r.ok ? 'bad' : 'bad'); ctx.home(); }, 'File', 'bad') }, 'File for bankruptcy'));
    },
    ping(v, ctx) {
      ctx.title('PingPay'); const bk = B(), P = D.bankProducts.ping, has = bk.hasAccount('ping'), b = HC.state.bank;
      v.appendChild(h('div.fin-banner', { style: { borderColor: '#7a4fd0', background: 'linear-gradient(135deg,#3a2470,#1e1a2c)' } }, [h('div.h1', 'PingPay'), h('div.sm', 'A bank that lives in your phone. No branches, no weekly fees, no minimums. Cash machines cost $2.50 a visit because we do not own any.')]));
      const prod = (type) => { const p = P[type], c = bk.canOpen('ping', type), mine = b.accounts.find((a) => a.bank === 'ping' && a.type === type);
        return h('div.card.col', [h('div.row.sb', [h('div.h2', p.name), mine ? h('span.pill.good', 'Open') : null]), h('div.xs.mut', p.perk), type === 'savings' ? h('div.kv', [h('span', 'Rate today'), h('span.pos', (Math.max(0.001, (HC.econ ? HC.econ.rate : 0.04) * p.apyK) * 100).toFixed(2) + '% APY')]) : h('div.kv', [h('span', 'Fees'), h('span', 'None')]),
          mine ? h('button.btn.sm', { onclick: () => ctx.push('acct', { id: mine.id }) }, 'View account') : h('button.btn.pri', { disabled: !c.ok, onclick: () => { toast(bk.openAccount('ping', type, 0, 'cash'), p.name + ' is open'); ctx.refresh(); } }, c.ok ? 'Open now' : c.reason)]); };
      v.appendChild(prod('checking')); v.appendChild(prod('savings'));
      const o = bk.cardOffer('ping'), mineC = b.cards.find((c) => c.bank === 'ping' && c.type === 'credit' && !c.closed);
      v.appendChild(h('div.card.col', [h('div.row.sb', [h('div.h2', P.credit.name), mineC ? h('span.pill.good', 'Active') : h('span.pill' + (o.ok ? '.good' : ''), o.ok ? 'Pre-qualified' : 'Locked')]), h('div.kv', [h('span', 'Limit'), h('span', $(mineC ? mineC.limit : o.limit))]), h('div.kv', [h('span', 'APR'), h('span', ((mineC ? mineC.apr : o.apr) * 100).toFixed(1) + '%')]),
        mineC ? h('button.btn.sm', { onclick: () => ctx.push('card', { id: mineC.id }) }, 'Manage card') : [h('div.xs.mut', o.ok ? 'A starter credit line. Applying is a hard pull on your file.' : o.reason), h('button.btn.pri', { disabled: !o.ok, onclick: () => { toast(bk.applyCard('ping'), 'PingPay Flex approved'); ctx.refresh(); } }, 'Apply')]]));
      if (has) {
        const s = views._pl || (views._pl = { amt: 1000, wk: 8 }); const res = h('div');
        const q = () => { res.textContent = ''; const x = bk.quotes('personal', s.amt, s.wk, { bank: 'ping' })[0]; if (!x) return; res.appendChild(h('div.col', [h('div.kv', [h('span', 'APR'), h('span', (x.apr * 100).toFixed(1) + '%')]), h('div.kv', [h('span', 'Weekly payment'), h('span', $(x.payment, 'cents'))]), x.ok ? null : h('div.xs.neg', x.reason), h('button.btn.pri', { disabled: !x.ok, onclick: () => { const l = bk.borrow(x, { desc: 'PingPay instant loan' }); if (l) HC.ui.toast($(x.amount) + ' landed in your account', 'money'); ctx.refresh(); } }, 'Borrow ' + $(x.amount))])); };
        v.appendChild(h('div.card.col', [h('div.h2', 'Instant loan'), h('div.xs.mut', 'Up to $8,000 over 16 weeks. Fast, and priced accordingly.'), h('div.grid2', [h('div.col', { style: { gap: '3px' } }, [h('label.cap', { for: 'pl-amt' }, 'Amount'), h('input#pl-amt.inp', { type: 'number', min: 100, max: 8000, step: 100, value: s.amt, oninput: (e) => { s.amt = +e.target.value || 0; q(); } })]), h('div.col', { style: { gap: '3px' } }, [h('label.cap', { for: 'pl-wk' }, 'Weeks'), h('input#pl-wk.inp', { type: 'number', min: 4, max: 16, step: 4, value: s.wk, oninput: (e) => { s.wk = HC.clamp(+e.target.value || 4, 4, 16); q(); } })])]), res])); q();
      }
    }
  };

  HC.phone.register({
    id: 'bank', name: 'Bank', icon: 'bank', color: '#2c5aa0', order: 10,
    badge() { const b = HC.state && HC.state.bank; if (!b) return 0; let n = b.arrears.bal > 0 ? 1 : 0; for (const c of b.cards) if (c.type === 'credit' && !c.closed && c.stmt > 0 && c.paid < c.minDue && (c.autopay || 'off') === 'off') n++; for (const l of b.loans) if (l.missed) n++; return n; },
    render(v, ctx) { if (!HC.state || !HC.state.bank || !HC.bank) { v.appendChild(h('div.empty', 'Bank service unavailable.')); return; } (views[ctx.view] || views.main)(v, ctx); }
  });
})();
