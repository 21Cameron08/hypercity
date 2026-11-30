/* HYPERCITY — phone app: Ledger. The player's whole financial picture: net worth, cash flow, bills, the economy.
   Uses HC.ui.fin from app_bank.js. Other systems feed it through HC.finance.assets / debts / recurring. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, $ = HC.money, D = HC.data;
  const fin = () => HC.ui.fin;
  let nwRange = 28, flowKind = 'exp';
  const sum = (o) => { let n = 0; for (const k in o) n += o[k]; return n; };
  const ASSET_COL = ['#4f9ad6', '#e2803a', '#e56aa8', '#a8d45a', '#8ed6b8', '#c9d0d8'];
  const wkLabel = (w) => HC.time.SEASONS[Math.floor((w * 7) / 28) % 4].slice(0, 3) + ' ' + (((w * 7) % 28) + 1);

  function catBars(obj, total) {
    const keys = Object.keys(obj).filter((k) => obj[k] > 0).sort((a, b) => obj[b] - obj[a]);
    if (!keys.length) return h('div.empty', { style: { padding: '12px' } }, 'Nothing yet this week.');
    const mx = obj[keys[0]];
    return h('div.col', { style: { gap: '2px' } }, keys.map((k) => h('div.fin-catbar', [h('span.nm', fin().catName(k)), h('div.bar', h('i', { style: { width: (obj[k] / mx) * 100 + '%', background: fin().CAT[k] || '#9c95b3' } })), h('span.num', $(obj[k]) + ' · ' + Math.round((obj[k] / total) * 100) + '%')])));
  }

  const views = {
    main(v, ctx) {
      const B = HC.bank, nw = B.netWorth(), hist = B.netWorthHistory();
      /* ----- net worth ----- */
      const prev = hist.length > 7 ? hist[hist.length - 8].v : hist.length ? hist[0].v : nw.total, d7 = nw.total - prev;
      v.appendChild(h('div.fin-hero', [h('div.cap', 'Net worth'), h('div.v' + (nw.total < 0 ? '.neg' : ''), $(nw.total)), h('div.num.xs' + (d7 > 0.5 ? '.pos' : d7 < -0.5 ? '.neg' : '.mut'), (d7 >= 0 ? '+' : '') + $(d7) + ' over 7 days')]));
      const parts = [{ label: 'Cash', v: nw.cash, color: '#62d68c' }, { label: 'Bank', v: nw.bank, color: '#3fe0e8' }, { label: 'Investments', v: nw.invest, color: '#b78cff' }];
      Object.keys(nw.assets).forEach((k, i) => parts.push({ label: k, v: nw.assets[k], color: ASSET_COL[i % ASSET_COL.length] }));
      const owned = nw.cash + nw.bank + nw.invest + nw.assetTotal;
      const card = h('div.card.col', [owned > 0 ? fin().alloc(parts) : null, h('div', parts.filter((p) => p.v > 0 || p.label === 'Cash').map((p) => h('div.kv', [h('span', [h('i.fin-dot', { style: { background: p.color, display: 'inline-block', marginRight: '7px' } }), p.label]), h('span', $(p.v, 'cents'))])))]);
      if (nw.debt > 0) { card.appendChild(h('div.sep')); for (const k in nw.debts) card.appendChild(h('div.kv', [h('span', [h('i.fin-dot', { style: { background: '#ff6464', display: 'inline-block', marginRight: '7px' } }), k]), h('span.neg', '-' + $(nw.debts[k], 'cents'))])); }
      card.appendChild(h('div.sep')); card.appendChild(h('div.kv', [h('span', 'Assets / liabilities'), h('span', $(owned, 'short') + ' / ' + $(nw.debt, 'short'))]));
      v.appendChild(card);
      const hs = hist.slice(-nwRange).map((x) => x.v); hs.push(nw.total);
      v.appendChild(h('div.card.col', [h('div.row.sb', [h('div.cap', 'Net worth over time'), fin().seg([[7, '1W'], [28, '1M'], [112, '1Y'], [240, 'All']], nwRange, (r) => { nwRange = r; ctx.refresh(); })]), fin().line(hs, { h: 110, w: fin().width(26), color: '#ffb52e', xl: [hs.length - 1 + ' days ago', 'today'] })]));
      /* ----- this week ----- */
      const weeks = B.weeks(12), cur = weeks[weeks.length - 1] || { inc: {}, exp: {} }, inc = sum(cur.inc), exp = sum(cur.exp), net = inc - exp;
      v.appendChild(h('div.cap', 'This week · ' + HC.time.DAYS_LONG[HC.time.dow]));
      v.appendChild(h('div.card.col', [h('div.grid3', [h('div', [h('div.cap', 'In'), h('div.fin-big.pos', $(inc))]), h('div', [h('div.cap', 'Out'), h('div.fin-big.neg', $(exp))]), h('div', [h('div.cap', 'Net'), h('div.fin-big' + (net >= 0 ? '' : '.neg'), (net >= 0 ? '+' : '') + $(net))])]),
        fin().seg([['exp', 'Spending'], ['inc', 'Income']], flowKind, (k) => { flowKind = k; ctx.refresh(); }, 'wide'), flowKind === 'exp' ? catBars(cur.exp, exp) : catBars(cur.inc, inc)]));
      /* ----- cash flow ----- */
      const rows = weeks.map((w) => ({ label: wkLabel(w.w), inc: sum(w.inc), exp: sum(w.exp) }));
      const avgN = rows.length > 1 ? rows.slice(0, -1).reduce((s, r) => s + r.inc - r.exp, 0) / (rows.length - 1) : 0;
      v.appendChild(h('div.card.col', [h('div.row.sb', [h('div.cap', 'Weekly cash flow'), h('div.fin-legend', [h('span', [h('i', { style: { background: '#62d68c' } }), 'in']), h('span', [h('i', { style: { background: '#ff6464' } }), 'out']), h('span', [h('i', { style: { background: '#ffb52e' } }), 'net'])])]), fin().flow(rows, { h: 124, w: fin().width(26) }),
        rows.length > 1 ? h('div.xs.mut', 'Average over ' + (rows.length - 1) + ' full week' + (rows.length > 2 ? 's' : '') + ': ' + (avgN >= 0 ? '+' : '') + $(avgN) + ' a week.') : h('div.xs.mut', 'Your first week in the city. This fills in as you earn and spend.')]));
      /* ----- upcoming ----- */
      const up = B.upcoming(), due = up.filter((u) => !u.income).reduce((s, u) => s + u.amount, 0);
      v.appendChild(h('div.row.sb', [h('div.cap', 'Coming up'), due > 0 ? h('span.num.xs.mut', $(due) + ' due') : null]));
      v.appendChild(up.length ? h('div.card', { style: { padding: '2px 10px' } }, up.slice(0, 10).map((u) => { const dd = u.day - HC.time.day; return h('div.li', [h('div.grow', [h('div.t', u.label), h('div.s', (u.sub ? u.sub + ' · ' : '') + HC.time.date(u.day))]), h('div.right', [h('div.num.sm' + (u.income ? '.pos' : ''), (u.income ? '+' : '') + $(u.amount, 'cents')), h('div.xs' + (dd <= 1 && !u.income ? '.neg' : '.mut'), dd <= 0 ? 'today' : dd === 1 ? 'tomorrow' : 'in ' + dd + ' days')])]); })) : h('div.empty', 'No recurring bills on file.'));
      if (due > 0 && due > B.liquid()) v.appendChild(h('div.sm.neg', 'You are ' + $(due - B.liquid()) + ' short of what falls due. Unpaid bills become arrears.'));
      /* ----- credit + economy ----- */
      v.appendChild(h('div.card.click.row.sb', { onclick: () => ctx.open('bank', { view: 'score' }) }, [h('div', [h('div.cap', 'Credit score'), h('div', { style: { fontWeight: 600 } }, B.scoreBand())]), h('div.fin-big.acc', B.score())]));
      if (HC.econ && HC.state.econ) v.appendChild(h('div.card.click.row.sb', { onclick: () => ctx.push('econ') }, [h('div', [h('div.cap', 'Port Verity economy'), h('div', { style: { fontWeight: 600 } }, HC.econ.phaseLabel + ' · inflation ' + (HC.econ.inflation * 100).toFixed(1) + '%')]), h('span.pill' + ({ expansion: '.good', peak: '.acc', recession: '.bad', recovery: '.cy' }[HC.econ.phase] || ''), 'Details')]));
      if (B.insolvent()) v.appendChild(h('button.btn.bad', { onclick: () => ctx.open('bank', { view: 'arrears' }) }, 'You are insolvent — see your options'));
    },
    econ(v, ctx) {
      ctx.title('Economy'); const E = HC.econ, s = E.summary();
      const note = { expansion: 'Jobs are easy to find, wages are rising and people are spending. Good time to ask for a raise or open a shop.', peak: 'Everything costs more and the central bank is leaning on rates. Borrowing gets dearer from here.', recession: 'Layoffs, thin tills and nervous lenders. Luxury sells badly, discount sells well, and property goes on sale.', recovery: 'The worst has passed. Hiring comes back slowly; assets bought now were cheap.' }[s.phase];
      v.appendChild(h('div.fin-banner', [h('div.row.sb', [h('div.h1', s.label), h('span.pill' + ({ expansion: '.good', peak: '.acc', recession: '.bad', recovery: '.cy' }[s.phase] || ''), 'Business cycle')]), h('div.sm', note)]));
      const gauge = (label, key, val, fmt, good) => h('div.card.col', { style: { gap: '4px', padding: '8px 10px' } }, [h('div.row.sb', [h('span.cap', label), h('span.num.sm' + (good == null ? '' : good ? '.pos' : '.neg'), fmt(val))]), fin().line(E.history(key, 112), { h: 44, w: fin().width(22), color: '#3fe0e8', fill: false, fmt })]);
      const p1 = (x) => (x * 100).toFixed(1) + '%';
      v.appendChild(gauge('Inflation', 'inflation', s.inflation, p1, s.inflation < 0.035));
      v.appendChild(gauge('Unemployment', 'unemployment', s.unemployment, p1, s.unemployment < 0.06));
      v.appendChild(gauge('Base interest rate', 'rate', s.rate, (x) => (x * 100).toFixed(2) + '%', null));
      v.appendChild(gauge('Consumer confidence', 'confidence', s.confidence, (x) => Math.round(x * 100) + '', s.confidence > 0.5));
      v.appendChild(h('div.card', [h('div.kv', [h('span', 'Growth (annual)'), h('span' + (s.growth >= 0 ? '.pos' : '.neg'), HC.pct(s.growth))]), h('div.kv', [h('span', 'Prices since you arrived'), h('span', HC.pct(s.cpi - 1))]), h('div.kv', [h('span', 'Wages since you arrived'), h('span', HC.pct(s.wages - 1))])]));
      v.appendChild(h('div.cap', 'Property index by district'));
      const ds = Object.keys(s.prop).sort((a, b) => s.prop[b] - s.prop[a]);
      v.appendChild(h('div.card', { style: { padding: '2px 10px' } }, ds.map((d) => { const hh = E.history('prop:' + d, 29), c28 = hh.length > 1 ? hh[hh.length - 1] / hh[0] - 1 : 0, dd = D.districts[d] || { name: d, color: '#888' }; return h('div.li', [h('i.fin-dot', { style: { background: dd.color } }), h('div.grow', [h('div.t', dd.name), h('div.s', 'Index ' + s.prop[d].toFixed(3))]), fin().spark(E.history('prop:' + d, 56)), fin().chg(c28, HC.pct(c28, 1))]); })));
      v.appendChild(h('div.xs.dim', 'Change shown over 28 days. 1.000 is the level on the day you arrived.'));
    }
  };

  HC.phone.register({
    id: 'finance', name: 'Ledger', icon: 'cash', color: '#b8792a', order: 12,
    render(v, ctx) { if (!HC.state || !HC.state.bank || !HC.bank || !HC.ui.fin) { v.appendChild(h('div.empty', 'Ledger is unavailable right now.')); return; } (views[ctx.view] || views.main)(v, ctx); }
  });
})();
