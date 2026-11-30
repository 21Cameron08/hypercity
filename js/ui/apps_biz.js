/* HYPERCITY — "Ledgerline": the business owner's phone app. Portfolio, per-business controls, marketplace. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, D = HC.data, $ = HC.money;
  const B = () => HC.business;
  const css = `
  .biz-hero{background:linear-gradient(140deg,#3a2c12,#1e1a2c 70%);border:1px solid #5a4416;border-radius:8px;padding:12px}
  .biz-big{font:600 22px var(--f-disp);letter-spacing:.02em}
  .biz-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .biz-kpi>div{background:var(--bg2);border:1px solid var(--line);border-radius:6px;padding:6px 8px}
  .biz-kpi b{display:block;font:500 13px var(--f-mono)}
  .biz-range{width:100%;accent-color:var(--acc)}
  .biz-al{font-size:12px;color:var(--mut);padding:3px 0;border-bottom:1px dashed #2a2540}
  .biz-meter{height:5px;border-radius:3px;background:var(--ink);overflow:hidden}.biz-meter>i{display:block;height:100%;background:var(--acc2)}`;
  document.head.appendChild(h('style', { text: css }));

  const last = (o, n) => o.hist.slice(-n), sum = (a, k) => a.reduce((s, r) => s + (r[k] || 0), 0);
  const sign = (n) => h('span.num.' + (n >= 0 ? 'pos' : 'neg'), (n >= 0 ? '+' : '') + $(n));
  const kindOf = (bid) => { const m = B().model(bid); return m.stake ? 'Minority stake' : (m.franchise ? 'Franchise · ' : '') + m.k.label; };
  function chart(vals, o) { return HC.ui.fin && HC.ui.fin.line ? HC.ui.fin.line(vals, Object.assign({ h: 96, zero: true, base: 0 }, o || {})) : h('div.xs.mut', vals.slice(-7).map((v) => $(v, 'short')).join('  ')); }

  function portfolio(v, ctx) {
    const ids = B().list(), st = HC.state.biz;
    const day = ids.reduce((n, b) => { const r = last(B().get(b), 1)[0]; return n + (r ? r.profit : 0); }, 0), week = ids.reduce((n, b) => n + sum(last(B().get(b), 7), 'profit'), 0);
    v.appendChild(h('div.biz-hero', [h('div.cap', 'Portfolio value'), h('div.biz-big', $(ids.reduce((n, b) => n + B().value(b), 0))), h('div.row.sb.sm', [h('span.mut', 'Yesterday'), sign(day)]), h('div.row.sb.sm', [h('span.mut', 'Last 7 days'), sign(week)])]));
    if (!ids.length) v.appendChild(h('div.empty', st.licence ? 'You own no businesses yet. Have a look at the market.' : 'To own a business you need a licence from City Hall (Licences & permits, Crown Exchange). Then come back to the market.'));
    for (const bid of ids) {
      const o = B().get(bid), r = last(o, 1)[0];
      v.appendChild(h('div.card.click', { onclick: () => ctx.push('biz', { b: bid }) }, [h('div.row.sb', [h('div.t', { style: { fontWeight: 600 } }, B().model(bid).name), r ? sign(r.profit) : h('span.pill', 'new')]), h('div.row.sb.xs.mut', [h('span', kindOf(bid) + ' · ' + D.districts[D.buildings[bid].district].name), h('span', 'rep ' + Math.round(o.rep))]), o.alerts[0] && o.alerts[0].day >= HC.time.day - 1 ? h('div.xs.acc', o.alerts[0].text) : null, h('div', { style: { marginTop: '4px' } }, HC.ui.fin && HC.ui.fin.spark ? HC.ui.fin.spark(o.hist.map((x) => x.profit), { w: 280, h: 20 }) : null)]));
    }
  }
  function market(v, ctx) {
    const ls = B().listings();
    v.appendChild(h('div.sm.mut', 'For sale this week. The board refreshes every Monday; prices follow the economy.'));
    if (!ls.length) v.appendChild(h('div.empty', 'Nothing on the market right now.'));
    v.appendChild(h('div.list', ls.sort((a, b) => a.ask - b.ask).map((l) => { const m = B().model(l.bid); return h('div.li.click', { onclick: () => ctx.push('listing', { b: l.bid }) }, [h('div.grow', [h('div.t', m.name), h('div.s', kindOf(l.bid) + ' · ' + D.districts[m.def.district].name)]), h('div.right', [h('div.num.sm.acc', $(l.ask, 'short')), h('div.xs.mut', '~' + $(Math.round(B().expected(l.bid)), 'short') + '/day')])]); })));
  }
  function listing(v, ctx) {
    const bid = ctx.params.b, l = HC.state.biz.listings.find((x) => x.bid === bid), m = B().model(bid); if (!l) { v.appendChild(h('div.empty', 'This listing has gone.')); return; }
    ctx.title(m.name);
    const exp = Math.round(B().expected(bid));
    v.appendChild(h('div.biz-hero', [h('div.cap', kindOf(bid) + ' · ' + D.districts[m.def.district].name), h('div.biz-big', $(l.ask)), h('div.xs.mut', l.why)]));
    v.appendChild(h('div.card', [h('div.kv', [h('span', 'Typical daily profit'), h('span', '~' + $(exp))]), h('div.kv', [h('span', 'Pays for itself in'), h('span', exp > 0 ? Math.round(l.ask / exp) + ' days' : 'never, as run')]), m.stake ? h('div.kv', [h('span', 'Your share'), h('span', Math.round(m.stake.share * 100) + '%')]) : h('div.kv', [h('span', 'Staff needed'), h('span', m.need)]), m.stake ? null : h('div.kv', [h('span', 'Premises'), h('span', $(m.premises, 'short'))]), m.franchise ? h('div.kv', [h('span', 'Franchise royalty'), h('span', '6% of sales')]) : null, h('div.kv', [h('span', 'Sector demand now'), h('span', HC.econ ? HC.pct(HC.econ.demand(m.sector) - 1, 0) : '—')])]));
    v.appendChild(h('div.sm.mut', m.stake ? 'A silent stake: you take a share of profit and have no say in how it is run.' : m.franchise ? 'A franchise: the brand brings customers, sets a narrow price band and takes its royalty.' : 'Independent: every decision, and every mistake, is yours.'));
    v.appendChild(h('button.btn.pri.wide.big', { onclick: () => B().buy(bid) }, HC.state.biz.licence ? 'Make an offer — ' + $(l.ask, 'short') : 'Licence required (City Hall)'));
  }
  function slider(label, val, min, max, step, fmt, on, note) {
    const out = h('span.num', fmt(val)), nt = h('div.xs.mut', note ? note(val) : '');
    return h('div.card.col', { style: { gap: '4px' } }, [h('div.kv', [h('span', label), out]), h('input.biz-range', { type: 'range', min, max, step, value: val, id: 'biz-' + label.replace(/\W/g, ''), oninput: (e) => { const x = +e.target.value; out.textContent = fmt(x); if (note) nt.textContent = note(x); }, onchange: (e) => on(+e.target.value) }), nt]);
  }
  function biz(v, ctx) {
    const bid = ctx.params.b, o = B().get(bid), m = B().model(bid); if (!o) { v.appendChild(h('div.empty', 'You no longer own this.')); return; }
    ctx.title(m.name);
    const tab = ctx.params.tab || 'over', tabs = m.stake ? [['over', 'Overview'], ['sell', 'Sell']] : [['over', 'Overview'], ['price', 'Pricing'], ['staff', 'Staff'], ['stock', 'Stock'], ['grow', 'Growth'], ['sell', 'Sell']];
    v.appendChild(h('div.tabs', tabs.map(([id, nm]) => h('button.tab' + (tab === id ? '.on' : ''), { onclick: () => ctx.replace('biz', { b: bid, tab: id }) }, nm))));
    const w = last(o, 7), y = last(o, 1)[0];
    if (tab === 'over') {
      v.appendChild(h('div.biz-kpi', [h('div', [h('span.cap', 'Yesterday'), h('b.' + (y && y.profit < 0 ? 'neg' : 'pos'), y ? $(y.profit) : '—')]), h('div', [h('span.cap', '7 days'), h('b', $(sum(w, 'profit'), 'short'))]), h('div', [h('span.cap', 'Reputation'), h('b', Math.round(o.rep) + '/100')])]));
      v.appendChild(h('div.card', [h('div.cap', 'Daily profit'), chart(o.hist.map((r) => r.profit))]));
      if (!m.stake) v.appendChild(h('div.card', [h('div.cap', 'Last 7 days'), h('div.kv', [h('span', 'Sales'), h('span', $(sum(w, 'rev')))]), h('div.kv', [h('span', 'Stock purchases'), h('span', '-' + $(sum(w, 'cogs')))]), h('div.kv', [h('span', 'Wages'), h('span', '-' + $(sum(w, 'wages')))]), h('div.kv', [h('span', 'Rent, tax, marketing, other'), h('span', '-' + $(sum(w, 'other')))]), h('div.sep'), h('div.kv', [h('span', 'Profit'), sign(sum(w, 'profit'))]), h('div.kv', [h('span', 'Customers'), h('span', sum(w, 'customers'))])]));
      if (o.alerts.length) v.appendChild(h('div.card', [h('div.cap', 'Recent'), o.alerts.slice(0, 5).map((a) => h('div.biz-al', HC.time.date(a.day) + ' — ' + a.text))]));
      v.appendChild(h('div.xs.mut', 'Owned since ' + HC.time.date(o.since) + ' · paid ' + $(o.price, 'short') + ' · worth ' + $(B().value(bid), 'short')));
    } else if (tab === 'price') {
      const est = (p) => { const base = B().expected(bid, { priceIdx: o.priceIdx, rep: o.rep }), now = B().expected(bid, { priceIdx: p, rep: o.rep }); return 'Customers ' + HC.pct(Math.pow(p, -m.el) / Math.pow(o.priceIdx, -m.el) - 1, 0) + ' · est. profit ' + $(Math.round(now)) + '/day (' + (now >= base ? '+' : '') + $(Math.round(now - base)) + ')'; };
      v.appendChild(slider('Price level', o.priceIdx, m.franchise ? 0.9 : 0.7, m.franchise ? 1.15 : 1.6, 0.01, (x) => Math.round(x * 100) + '%', (x) => { B().set(bid, 'priceIdx', x); ctx.refresh(); }, est));
      v.appendChild(h('div.sm.mut', m.franchise ? 'Head office only lets you move prices a little.' : 'Charge more and each sale earns more, but fewer people buy and regulars start to grumble. ' + (m.lux ? 'Luxury customers tolerate more.' : '')));
      v.appendChild(slider('Marketing per day', o.marketing, 0, 2000, 10, (x) => $(x), (x) => { B().set(bid, 'marketing', x); ctx.refresh(); }, (x) => 'Footfall +' + Math.round(32 * (1 - Math.exp(-x / 160))) + '% (the first dollars work hardest)'));
    } else if (tab === 'staff') {
      v.appendChild(h('div.row.sb.sm', [h('span.mut', 'Staff ' + o.staff.length + ' of ' + m.need + ' needed'), h('div.biz-meter', { style: { width: '120px' } }, h('i', { style: { width: Math.min(100, (o.staff.length / m.need) * 100) + '%' } }))]));
      v.appendChild(slider('Pay level', o.wageIdx, 0.75, 1.6, 0.01, (x) => Math.round(x * 100) + '% of market', (x) => { B().set(bid, 'wageIdx', x); ctx.refresh(); }, (x) => (x < 0.92 ? 'People will quit at this rate.' : x > 1.15 ? 'Happy, attentive staff. Reputation rises.' : 'About what everyone else pays.')));
      v.appendChild(h('div.card', [h('div.cap', 'Roster'), h('div.list', o.staff.map((s, i) => h('div.li', [h('div.grow', [h('div.t', s.name), h('div.s', 'Skill ' + Math.round(s.skill * 100) + ' · asks ' + Math.round(s.ask * 100) + '%')]), h('button.btn.sm.ghost', { onclick: () => { B().fire(bid, i); ctx.refresh(); } }, 'Let go')]))), o.staff.length ? null : h('div.empty', 'Nobody is working here.')]));
      v.appendChild(h('div.card', [h('div.cap', 'Applicants today'), h('div.list', B().candidates(bid).map((c) => h('div.li', [h('div.grow', [h('div.t', c.name), h('div.s', 'Skill ' + Math.round(c.skill * 100) + ' · asks ' + Math.round(c.ask * 100) + '% of base wage')]), h('button.btn.sm', { onclick: () => { B().hire(bid, c); ctx.refresh(); } }, 'Hire')])))]));
      v.appendChild(h('label.card.row', [h('input', { type: 'checkbox', checked: o.manager, id: 'biz-mgr', onchange: (e) => { B().set(bid, 'manager', e.target.checked); ctx.refresh(); } }), h('div.grow', [h('div', 'Hire a manager'), h('div.xs.mut', 'About ' + $(190) + ' a day. Covers gaps, rehires when people leave, calms pay disputes.')])]));
    } else if (tab === 'stock') {
      v.appendChild(h('div.card', [h('div.kv', [h('span', 'Shelves'), h('span', Math.round(o.stockLvl * 100) + '% full')]), h('div.biz-meter', h('i', { style: { width: o.stockLvl * 100 + '%' } })), h('div.xs.mut', { style: { marginTop: '6px' } }, 'Empty shelves turn customers away and cost you reputation.')]));
      v.appendChild(h('label.card.row', [h('input', { type: 'checkbox', checked: o.auto, id: 'biz-auto', onchange: (e) => { B().set(bid, 'auto', e.target.checked); ctx.refresh(); } }), h('div.grow', [h('div', 'Auto-restock every morning'), h('div.xs.mut', 'Pays wholesale for whatever sold. Switch off to order by hand at a 4% bulk discount.')])]));
      const c = B().orderCost(bid); v.appendChild(h('button.btn.wide', { disabled: c <= 0, onclick: () => { B().order(bid); ctx.refresh(); } }, c > 0 ? 'Order stock to full — ' + $(c) : 'Shelves are full'));
      v.appendChild(h('div.xs.mut', 'Wholesale prices move with inflation (price level now ' + ((HC.econ && HC.econ.cpi) || 1).toFixed(2) + ').'));
    } else if (tab === 'grow') {
      for (const id in B().UPGRADES) { const u = B().UPGRADES[id], has = !!o.upgrades[id]; v.appendChild(h('div.card.row', [h('div.grow', [h('div', u.name), h('div.xs.mut', 'Customers +' + Math.round(u.cust * 100) + '%' + (u.rep ? ' · reputation +' + u.rep : ''))]), has ? h('span.pill.good', 'Done') : h('button.btn.sm', { onclick: () => { B().upgrade(bid, id); ctx.refresh(); } }, $(B().upgradeCost(bid, id), 'short'))])); }
    } else if (tab === 'sell') {
      const val = B().value(bid), net = Math.round(val * 0.93);
      v.appendChild(h('div.card', [h('div.kv', [h('span', 'Valuation today'), h('span', $(val))]), h('div.kv', [h('span', 'Broker + legal (7%)'), h('span', '-' + $(val - net))]), h('div.kv', [h('span', 'You receive'), h('span.acc', $(net))]), h('div.kv', [h('span', 'You paid'), h('span', $(o.price))])]));
      v.appendChild(h('div.sm.mut', 'Valuation follows reputation, the economy and the neighbourhood. Any business loan secured on it is settled first.'));
      v.appendChild(h('button.btn.bad.wide', { onclick: () => HC.ui.confirm('Sell ' + m.name + '?', 'You will receive about <b>' + $(net) + '</b>.', () => { B().sell(bid); ctx.back(); }, 'Sell', 'bad') }, 'Sell this business'));
    }
  }

  HC.phone.register({
    id: 'biz', name: 'Ledgerline', icon: 'biz', color: '#a8781e', order: 46,
    badge() { try { return B().list().filter((b) => { const a = B().get(b).alerts[0]; return a && a.day >= HC.time.day; }).length; } catch (e) { return 0; } },
    render(v, ctx) {
      if (!B() || !HC.state.biz) { v.appendChild(h('div.empty', 'Ledgerline is unavailable.')); return; }
      if (ctx.view === 'biz') return biz(v, ctx);
      if (ctx.view === 'listing') return listing(v, ctx);
      const tab = ctx.params.tab || (B().list().length ? 'mine' : 'market');
      v.appendChild(h('div.tabs', [h('button.tab' + (tab === 'mine' ? '.on' : ''), { onclick: () => ctx.replace('main', { tab: 'mine' }) }, 'My businesses'), h('button.tab' + (tab === 'market' ? '.on' : ''), { onclick: () => ctx.replace('main', { tab: 'market' }) }, 'For sale')]));
      if (tab === 'mine') portfolio(v, ctx); else market(v, ctx);
    }
  });
})();
