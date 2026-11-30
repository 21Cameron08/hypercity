/* HYPERCITY — phone app: Tradewise (brokerage). Live quotes, charts, order ticket, portfolio. Uses HC.ui.fin from app_bank.js. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, $ = HC.money, D = HC.data;
  const M = () => HC.market, fin = () => HC.ui.fin;
  const SEC = { Technology: '#4f7fe0', Automotive: '#c7663a', Banking: '#2f8a6a', 'Real Estate': '#8a6fd0', Retail: '#d6508c', Energy: '#d6a52e', Entertainment: '#d04fb6', Hospitality: '#3aa7b8', Manufacturing: '#7d8798', 'Luxury Goods': '#b8922e', Healthcare: '#4fae6a' };
  let tab = 'market', range = '1D', idxRange = '1D', sort = 'sector';
  const ticket = { tk: null, side: 'buy', type: 'market', qty: '', limit: '' };
  const tkBadge = (tk) => h('div.fin-tk', { style: { background: SEC[(D.companies[tk] || {}).sector] || '#57507a' } }, tk);
  const px = (v) => '$' + (+v).toFixed(2);
  const big = (n) => (n >= 1e9 ? '$' + (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : $(n));
  const signed = (n) => (n >= 0 ? '+' : '') + $(n, 'cents');
  const sd = (day) => HC.time.SEASONS[Math.floor(day / 28) % 4].slice(0, 3) + ' ' + ((day % 28) + 1);
  const cls = (n) => (n > 0.004 ? '.pos' : n < -0.004 ? '.neg' : '');
  function statusPill() {
    const open = M().isOpen();
    if (open) return h('span.pill.good', 'Market open');
    const m = HC.time.min % 1440, d = HC.time.dow; let txt;
    if (d < 5 && m < 570) txt = 'Opens 9:30 AM'; else if (d < 4) txt = 'Opens tomorrow 9:30'; else txt = 'Opens Monday 9:30';
    return h('span.pill', 'Closed · ' + txt);
  }
  function series(tk, r) {
    const m = M(), q = m.quote(tk);
    if (r === '1D') { const a = m.intraday(tk); return { v: a.length > 1 ? a : m.week(tk).slice(-13), base: q.prev, xl: ['9:30', m.isOpen() ? 'now' : '4:00 PM'] }; }
    if (r === '1W') { const a = m.week(tk); if (m.isOpen()) a.push(q.last); return { v: a, xl: ['5 sessions ago', 'now'] }; }
    const n = { '1M': 20, '6M': 120, '1Y': 240, ALL: 0 }[r], a = m.history(tk, n || undefined); if (m.isOpen() || !a.length) a.push(q.last);
    return { v: a, xl: [a.length + ' sessions', 'now'] };
  }
  function stockRow(tk, ctx, extra) {
    const m = M(), q = m.quote(tk), w = m.week(tk);
    return h('div.fin-stock', { onclick: () => ctx.push('stock', { tk }) }, [tkBadge(tk), h('div.grow', [h('div.nm', q.name), h('div.sb', extra || D.companies[tk].sector)]), fin().spark(w.length > 2 ? w : m.history(tk, 20)), h('div.right', { style: { minWidth: '62px' } }, [h('div.num.sm', px(q.last)), fin().chg(q.chgPct)])]);
  }
  function onboarding(ctx) {
    return h('div.fin-banner', [h('div.h2', 'Own a piece of Port Verity'), h('div.sm', 'Trade the 24 companies on the Verity Stock Exchange. Opening an account is free; each trade costs 0.1% (minimum $1.95) plus the spread.'),
      h('button.btn.pri', { onclick: () => { M().openAccount(); HC.ui.toast('Tradewise account opened', 'good'); ctx.refresh(); } }, 'Open a Tradewise account')]);
  }

  const views = {
    main(v, ctx) {
      const m = M(), acct = m.account();
      v.appendChild(h('div.tabs', [['market', 'Market'], ['watch', 'Watchlist'], ['port', 'Portfolio'], ['orders', 'Orders']].map((t) => h('button.tab' + (tab === t[0] ? '.on' : ''), { onclick: () => { tab = t[0]; ctx.refresh(); } }, t[1] + (t[0] === 'orders' && m.orders().length ? ' (' + m.orders().length + ')' : '')))));
      if (!acct && (tab === 'port' || tab === 'orders')) { v.appendChild(onboarding(ctx)); return; }
      (tabs[tab] || tabs.market)(v, ctx);
    },
    stock(v, ctx) {
      const m = M(), tk = ctx.params.tk, c = m.company(tk), q = m.quote(tk); if (!c) { ctx.back(); return; }
      ctx.title(tk); const st = HC.state.market, watched = st.watch.indexOf(tk) >= 0, pos = st.pos[tk];
      v.appendChild(h('div.row.sb.top', [h('div.fin-hero', [h('div.row', [tkBadge(tk), h('span.pill', c.sector)]), h('div', { style: { fontWeight: 600, marginTop: '4px' } }, c.name), h('div.v', px(q.last)), h('div.row', [fin().chg(q.chgPct), h('span.num.xs' + cls(q.chg), (q.chg >= 0 ? '+' : '') + q.chg.toFixed(2) + ' today')])]),
        h('div.col', { style: { alignItems: 'flex-end' } }, [statusPill(), h('button.btn.sm' + (watched ? '.pri' : ''), { onclick: () => { m.watch(tk); ctx.refresh(); } }, watched ? '★ Watching' : '☆ Watch')])]));
      const s = series(tk, range);
      v.appendChild(fin().line(s.v, { h: 132, base: s.base, xl: s.xl, fmt: (x) => x.toFixed(x >= 100 ? 0 : 2) }));
      v.appendChild(fin().seg(['1D', '1W', '1M', '6M', '1Y'].map((r) => [r, r]), range, (r) => { range = r; ctx.refresh(); }, 'wide'));
      v.appendChild(h('div.row', [h('button.btn.good.grow.big', { onclick: () => { ticket.tk = tk; ticket.side = 'buy'; ticket.qty = ''; ticket.limit = ''; ctx.push('order', { tk }); } }, 'Buy'), h('button.btn.bad.grow.big', { disabled: !(pos && pos.q > 0), onclick: () => { ticket.tk = tk; ticket.side = 'sell'; ticket.qty = ''; ticket.limit = ''; ctx.push('order', { tk }); } }, 'Sell')]));
      if (pos && pos.q > 0) { const val = pos.q * q.last, pnl = val - pos.cost * pos.q; v.appendChild(h('div.card.col.hl', { style: { gap: '4px' } }, [h('div.cap', 'Your position'), h('div.row.sb', [h('div.fin-big', pos.q + ' sh'), h('div.fin-big', $(val, 'cents'))]), h('div.kv', [h('span', 'Average cost'), h('span', px(pos.cost))]), h('div.kv', [h('span', 'Unrealised P&L'), h('span' + cls(pnl), signed(pnl) + ' (' + HC.pct(q.last / pos.cost - 1) + ')')]), pos.div ? h('div.kv', [h('span', 'Dividends received'), h('span.pos', $(pos.div, 'cents'))]) : null])); }
      v.appendChild(h('div.card', [h('div.cap', { style: { marginBottom: '4px' } }, 'Key stats'), h('div.fin-stat', [
        ['Open', px(q.open)], ['Prev close', px(q.prev)], ['Day high', px(q.high)], ['Day low', px(q.low)], ['Bid', px(q.bid)], ['Ask', px(q.ask)], ['52w high', px(q.w52h)], ['52w low', px(q.w52l)],
        ['Mkt cap', big(q.mcap)], ['Volume', q.vol >= 1e6 ? (q.vol / 1e6).toFixed(1) + 'M' : Math.round(q.vol / 1e3) + 'K'], ['P/E', q.pe ? q.pe.toFixed(1) : '—'], ['EPS (yr)', px(q.eps)], ['Div yield', q.yield > 0 ? (q.yield * 100).toFixed(1) + '%' : 'None'], ['Beta', c.beta.toFixed(1)]
      ].map((r) => h('div.kv.sm', [h('span', r[0]), h('span', r[1])])))]));
      const up = c.target / q.last - 1;
      v.appendChild(h('div.card.col', { style: { gap: '4px' } }, [h('div.row.sb', [h('div.cap', 'Kessler Marlowe research'), h('span.pill' + (c.rating === 'Buy' ? '.good' : c.rating === 'Sell' ? '.bad' : ''), c.rating)]), h('div.kv', [h('span', 'Price target'), h('span', px(c.target) + ' (' + HC.pct(up, 0) + ')')]), h('div.kv', [h('span', 'Expected growth'), h('span', HC.pct(c.growth, 0) + ' a year')]),
        h('div.kv', [h('span', 'Next earnings'), h('span', c.earnIn <= 0 ? 'Today' : sd(c.nextEarn) + ' / ' + c.earnIn + 'd')]), c.lastQ ? h('div.kv', [h('span', 'Last quarter'), h('span' + cls(c.lastQ.sur), 'EPS ' + px(c.lastQ.eps) + ' vs ' + px(c.lastQ.est))]) : null, c.nextDiv != null ? h('div.kv', [h('span', 'Next dividend'), h('span', px(c.divPerShare) + ' · ' + sd(c.nextDiv))]) : h('div.kv', [h('span', 'Dividend'), h('span', 'Reinvests everything')]),
        h('div.xs.dim', 'Analyst targets are opinions and are often wrong.')]));
      v.appendChild(h('div.card.col', { style: { gap: '4px' } }, [h('div.cap', 'About'), h('div.sm', c.blurb)]));
      const news = m.newsFor(tk, 6);
      v.appendChild(h('div.cap', 'News'));
      v.appendChild(news.length ? h('div.card', { style: { padding: '2px 10px' } }, news.map((n) => h('div.li', { style: { alignItems: 'flex-start' } }, h('div.grow', [h('div', { style: { fontWeight: 600, fontSize: '12.5px' } }, n.head), h('div.xs.mut', n.body), h('div.xs.dim', HC.time.ago(n.t))])))) : h('div.empty', 'No recent headlines.'));
    },
    order(v, ctx) {
      const m = M(), tk = ctx.params.tk, q = m.quote(tk), st = HC.state.market; if (!q) { ctx.back(); return; }
      ticket.tk = tk; ctx.title((ticket.side === 'buy' ? 'Buy ' : 'Sell ') + tk);
      if (!m.account()) { v.appendChild(onboarding(ctx)); return; }
      const pos = st.pos[tk], held = pos ? pos.q : 0, bp = m.buyingPower();
      v.appendChild(h('div.row.sb', [h('div.row', [tkBadge(tk), h('div', [h('div', { style: { fontWeight: 600 } }, q.name), h('div.xs.mut', 'Bid ' + px(q.bid) + ' · Ask ' + px(q.ask))])]), h('div.right', [h('div.fin-big', px(q.last)), fin().chg(q.chgPct)])]));
      v.appendChild(fin().seg([['buy', 'Buy', 'buy'], ['sell', 'Sell', 'sell']], ticket.side, (x) => { ticket.side = x; ctx.refresh(); }, 'wide'));
      v.appendChild(fin().seg([['market', 'Market order'], ['limit', 'Limit order']], ticket.type, (x) => { ticket.type = x; if (x === 'limit' && !ticket.limit) ticket.limit = q.last.toFixed(2); ctx.refresh(); }, 'wide'));
      const prev = h('div.card.col', { style: { gap: '2px' } }), msg = h('div.sm'), go = h('button.btn.pri.big', { onclick: submit }, 'Review');
      const qty = h('input#ord-qty.inp', { type: 'number', min: 1, step: 1, placeholder: 'Shares', value: ticket.qty, oninput: (e) => { ticket.qty = e.target.value; upd(); } });
      const lim = h('input#ord-lim.inp', { type: 'number', min: 0.01, step: 0.01, value: ticket.limit, oninput: (e) => { ticket.limit = e.target.value; upd(); } });
      const maxBuy = () => { const p = ticket.type === 'limit' ? +ticket.limit || q.ask : q.ask * 1.05; return Math.max(0, Math.floor((bp - 2) / (p * 1.0012))); };
      v.appendChild(h('div.card.col', [h('label.cap', { for: 'ord-qty' }, 'Shares' + (ticket.side === 'sell' ? ' (you hold ' + held + ')' : '')), qty,
        h('div.row.wrap', (ticket.side === 'buy' ? [1, 10, 50, 100] : [0.25, 0.5]).map((n) => h('button.btn.sm', { onclick: () => { ticket.qty = String(n < 1 ? Math.max(1, Math.floor(held * n)) : n); qty.value = ticket.qty; upd(); } }, n < 1 ? n * 100 + '%' : String(n))).concat([h('button.btn.sm', { onclick: () => { ticket.qty = String(ticket.side === 'buy' ? maxBuy() : held); qty.value = ticket.qty; upd(); } }, 'Max')])),
        ticket.type === 'limit' ? [h('label.cap', { for: 'ord-lim' }, ticket.side === 'buy' ? 'Buy at or below' : 'Sell at or above'), h('div.row', [h('span.num', '$'), lim])] : null]));
      v.appendChild(prev); v.appendChild(msg); v.appendChild(go);
      v.appendChild(h('div.xs.dim', ticket.type === 'market' ? (m.isOpen() ? 'Market orders fill immediately at the best available price.' : 'The exchange is closed. This order queues and fills at the next open, which can gap away from the last price.') : 'Limit orders rest until the price reaches your limit, or you cancel. Cash or shares are reserved while they wait.'));
      function upd() {
        const n = Math.floor(+ticket.qty || 0), e = m.estimate({ tk, side: ticket.side, qty: n, type: ticket.type, limit: +ticket.limit });
        prev.textContent = ''; let err = '';
        prev.appendChild(h('div.kv', [h('span', ticket.type === 'limit' ? 'Limit price' : 'Estimated price'), h('span', px(e.px))]));
        prev.appendChild(h('div.kv', [h('span', n + ' × ' + px(e.px)), h('span', $(e.notional, 'cents'))]));
        prev.appendChild(h('div.kv', [h('span', 'Commission'), h('span', $(e.fee, 'cents'))]));
        if (e.slip > 0.001) prev.appendChild(h('div.kv', [h('span', 'Market impact'), h('span.neg', (e.slip * 100).toFixed(2) + '%')]));
        prev.appendChild(h('div.sep'));
        prev.appendChild(h('div.kv', [h('span', { style: { color: 'var(--fg)', fontWeight: 600 } }, ticket.side === 'buy' ? 'Total cost' : 'You receive'), h('span.acc', $(e.total, 'cents'))]));
        if (ticket.side === 'buy') prev.appendChild(h('div.kv', [h('span', 'Buying power'), h('span', $(bp, 'cents'))]));
        else if (pos && n > 0) { const pl = e.total - pos.cost * n; prev.appendChild(h('div.kv', [h('span', 'Realised P&L'), h('span' + cls(pl), signed(pl))])); }
        if (!(n >= 1)) err = 'Enter how many shares.';
        else if (ticket.type === 'limit' && !(+ticket.limit > 0)) err = 'Enter a limit price.';
        else if (ticket.side === 'buy' && e.total > bp + 0.005) err = 'That needs ' + $(e.total - bp, 'cents') + ' more Tradewise cash.';
        else if (ticket.side === 'sell' && n > held) err = 'You only hold ' + held + ' shares.';
        msg.textContent = err; msg.className = 'sm neg'; go.disabled = !!err;
        go.textContent = (ticket.side === 'buy' ? 'Buy ' : 'Sell ') + (n || 0) + ' ' + tk + (ticket.type === 'limit' ? ' @ ' + px(+ticket.limit || 0) : '');
        go.className = 'btn big ' + (ticket.side === 'buy' ? 'good' : 'bad');
      }
      function submit() {
        const r = m.order({ tk, side: ticket.side, qty: Math.floor(+ticket.qty), type: ticket.type, limit: +ticket.limit });
        if (!r.ok) { HC.ui.toast(r.reason, 'bad'); return; }
        HC.ui.toast(r.filled ? (ticket.side === 'buy' ? 'Bought ' : 'Sold ') + Math.floor(+ticket.qty) + ' ' + tk + ' @ ' + px(r.px) + (r.pnl != null ? ' · ' + signed(r.pnl) : '') : r.queued ? 'Order queued for the open' : 'Limit order placed', r.filled ? 'money' : 'good');
        ticket.qty = ''; if (!r.filled) tab = 'orders'; ctx.back();
      }
      upd();
    },
    funds(v, ctx) {
      const m = M(), mode = ctx.params.mode || 'in'; ctx.title(mode === 'in' ? 'Add funds' : 'Withdraw');
      const accts = HC.bank && HC.state.bank ? HC.state.bank.accounts.filter((a) => a.bal > 0 || mode === 'out') : [];
      v.appendChild(h('div.fin-hero', [h('div.cap', mode === 'in' ? 'Tradewise cash' : 'Free to withdraw'), h('div.v.md', $(mode === 'in' ? m.account().cash : m.buyingPower(), 'cents'))]));
      if (!accts.length) { v.appendChild(h('div.empty', mode === 'in' ? 'Tradewise moves money by bank transfer. Open a bank account first, or pay in cash at the Tradewise desk in Crown Exchange.' : 'You need a bank account to withdraw to. Cash is paid out at the Tradewise desk in Crown Exchange.')); return; }
      for (const a of accts) v.appendChild(h('div.card.click.row.sb', { onclick: () => HC.ui.amount((mode === 'in' ? 'Transfer from ' : 'Withdraw to ') + HC.bank.acctName(a), { max: mode === 'in' ? a.bal : m.buyingPower() }, (n) => { const r = mode === 'in' ? m.deposit(n, 'acct:' + a.id) : m.withdraw(n, 'acct:' + a.id); HC.ui.toast(r.ok ? (mode === 'in' ? 'Added ' : 'Withdrew ') + $(n, 'cents') : r.reason, r.ok ? 'money' : 'bad'); ctx.refresh(); }) }, [h('div', [h('div', { style: { fontWeight: 600 } }, HC.bank.acctName(a)), h('div.xs.mut', 'Instant, no fee')]), h('span.num', $(a.bal, 'cents'))]));
    }
  };

  const tabs = {
    market(v, ctx) {
      const m = M(), ix = m.quote('VSE');
      if (!m.account()) v.appendChild(onboarding(ctx));
      const s = series('VSE', idxRange);
      v.appendChild(h('div.card.col', [h('div.row.sb', [h('div.cap', 'VSE Composite'), statusPill()]),
        h('div.row.sb', [h('div.row', { style: { alignItems: 'baseline', flexWrap: 'wrap', gap: '6px' } }, [h('div.fin-hero', { style: { padding: 0 } }, h('div.v.md', ix.last.toFixed(0))), fin().chg(ix.chgPct), h('span.num.xs' + cls(ix.chg), { style: { whiteSpace: 'nowrap' } }, (ix.chg >= 0 ? '+' : '') + ix.chg.toFixed(0) + ' pts')]), fin().seg([['1D', '1D'], ['1M', '1M'], ['1Y', '1Y']], idxRange, (r) => { idxRange = r; ctx.refresh(); })]),
        fin().line(s.v, { h: 96, w: fin().width(26), base: s.base, fmt: (x) => x.toFixed(0) })]));
      const mv = m.movers(3);
      v.appendChild(h('div.grid2', [['Gainers', mv.up], ['Decliners', mv.down]].map((g) => h('div.card.col', { style: { gap: '5px', padding: '8px 9px' } }, [h('div.cap', g[0])].concat(g[1].map((x) => h('div.row.sb', { style: { cursor: 'pointer' }, onclick: () => ctx.push('stock', { tk: x.tk }) }, [h('span.num.sm', { style: { fontWeight: 600 } }, x.tk), fin().chg(x.chgPct)])))))));
      v.appendChild(h('div.cap', 'Sectors today'));
      v.appendChild(h('div.fin-heat', m.sectors().map((x) => { const a = HC.clamp(Math.abs(x.chgPct) / 0.03, 0.12, 1); return h('div', { style: { background: x.chgPct >= 0 ? 'rgba(47,138,85,' + (0.25 + a * 0.6) + ')' : 'rgba(170,50,66,' + (0.25 + a * 0.6) + ')' }, title: x.sector }, [h('div.n', x.sector), h('div.p', HC.pct(x.chgPct, 2))]); })));
      v.appendChild(h('div.row.sb', [h('div.cap', 'All listings'), fin().seg([['sector', 'Sector'], ['chg', 'Move'], ['az', 'A–Z']], sort, (x) => { sort = x; ctx.refresh(); })]));
      let list = m.tickers.slice();
      if (sort === 'az') list.sort(); else if (sort === 'chg') list.sort((a, b) => m.quote(b).chgPct - m.quote(a).chgPct); else list.sort((a, b) => (D.companies[a].sector > D.companies[b].sector ? 1 : D.companies[a].sector < D.companies[b].sector ? -1 : 0));
      v.appendChild(h('div.card', { style: { padding: '2px 8px' } }, list.map((tk) => stockRow(tk, ctx))));
      const cal = m.calendar(6);
      v.appendChild(h('div.cap', 'Coming up'));
      v.appendChild(h('div.card', { style: { padding: '2px 10px' } }, cal.map((c) => h('div.li.click', { onclick: () => ctx.push('stock', { tk: c.tk }) }, [tkBadge(c.tk), h('div.grow', [h('div.t', c.type === 'earnings' ? 'Earnings report' : 'Dividend $' + c.amt.toFixed(2) + ' a share'), h('div.s', HC.time.date(c.day))]), h('span.pill' + (c.type === 'earnings' ? '.vi' : '.good'), c.day - HC.time.day <= 0 ? 'Today' : c.day - HC.time.day + 'd')]))));
    },
    watch(v, ctx) {
      const m = M(), w = m.watchlist();
      if (!w.length) { v.appendChild(h('div.empty', 'Nothing on your watchlist. Open any company and tap Watch.')); return; }
      v.appendChild(h('div.card', { style: { padding: '2px 8px' } }, w.map((tk) => { const c = m.company(tk); return stockRow(tk, ctx, c.rating + ' · ' + (c.earnIn <= 0 ? 'reports today' : c.earnIn + 'd to report')); })));
    },
    port(v, ctx) {
      const m = M(), e = m.equity(), pos = m.positions(), day = pos.reduce((s, p) => s + p.day, 0);
      v.appendChild(h('div.fin-hero', [h('div.cap', 'Account value'), h('div.v', $(e.total, 'cents')), h('div.row', [h('span.num.sm' + cls(day), signed(day) + ' today'), statusPill()])]));
      v.appendChild(h('div.row', [h('button.btn.grow', { onclick: () => ctx.push('funds', { mode: 'in' }) }, 'Add funds'), h('button.btn.grow', { disabled: !(m.buyingPower() > 0), onclick: () => ctx.push('funds', { mode: 'out' }) }, 'Withdraw')]));
      v.appendChild(h('div.card', [h('div.kv', [h('span', 'Cash'), h('span', $(e.cash, 'cents'))]), h('div.kv', [h('span', 'Buying power'), h('span', $(m.buyingPower(), 'cents'))]), h('div.kv', [h('span', 'Holdings'), h('span', $(e.positions, 'cents'))]), h('div.sep'),
        h('div.kv', [h('span', 'Unrealised P&L'), h('span' + cls(e.unrealized), signed(e.unrealized))]), h('div.kv', [h('span', 'Realised P&L'), h('span' + cls(e.realized), signed(e.realized))]), h('div.kv', [h('span', 'Dividends received'), h('span' + (e.dividends > 0 ? '.pos' : ''), $(e.dividends, 'cents'))])]));
      if (!pos.length) { v.appendChild(h('div.empty', e.cash > 0 ? 'Cash is ready. Pick a company from the Market tab.' : 'No holdings yet. Add funds, then pick a company from the Market tab.')); return; }
      const pal = ['#ffb52e', '#3fe0e8', '#b78cff', '#62d68c', '#e56aa8', '#4f9ad6', '#e2803a', '#a8d45a'];
      const parts = pos.slice(0, 7).map((p, i) => ({ label: p.tk, v: p.value, color: pal[i] })); const rest = pos.slice(7).reduce((s, p) => s + p.value, 0); if (rest > 0) parts.push({ label: 'Other', v: rest, color: '#6c6585' }); if (e.cash > 0) parts.push({ label: 'Cash', v: e.cash, color: '#3a3452' });
      v.appendChild(h('div.card.col', [h('div.cap', 'Allocation'), fin().alloc(parts)]));
      v.appendChild(h('div.cap', 'Holdings'));
      v.appendChild(h('div.card', { style: { padding: '2px 8px' } }, pos.map((p) => h('div.fin-stock', { onclick: () => ctx.push('stock', { tk: p.tk }) }, [tkBadge(p.tk), h('div.grow', [h('div.nm', p.q + ' sh · ' + px(p.last)), h('div.sb', 'Avg ' + px(p.cost) + (p.div ? ' · div ' + $(p.div, 'cents') : ''))]), h('div.right', [h('div.num.sm', $(p.value, 'cents')), h('div.num.xs' + cls(p.pnl), signed(p.pnl) + ' (' + HC.pct(p.pnlPct) + ')')])]))));
    },
    orders(v, ctx) {
      const m = M(), os = m.orders(), tr = m.trades(40);
      v.appendChild(h('div.cap', 'Open orders'));
      v.appendChild(os.length ? h('div.card', { style: { padding: '2px 10px' } }, os.map((o) => h('div.li', [tkBadge(o.tk), h('div.grow', [h('div.t', (o.side === 'buy' ? 'Buy ' : 'Sell ') + o.qty + (o.type === 'limit' ? ' @ ' + px(o.limit) : ' at market')), h('div.s', (o.type === 'limit' ? 'Good till cancelled' : 'Fills at the open') + ' · placed ' + HC.time.ago(o.t))]), h('button.btn.sm.ghost', { onclick: () => { m.cancel(o.id); HC.ui.toast('Order cancelled'); ctx.refresh(); } }, 'Cancel')]))) : h('div.empty', 'No orders waiting.'));
      v.appendChild(h('div.cap', 'Trade history'));
      v.appendChild(tr.length ? h('div.card', { style: { padding: '2px 10px' } }, tr.map((t) => h('div.fin-tx', [h('i.fin-dot', { style: { background: t.side === 'buy' ? '#62d68c' : '#ff6464' } }), h('div.grow', [h('div.d', (t.side === 'buy' ? 'Bought ' : 'Sold ') + t.q + ' ' + t.tk + ' @ ' + px(t.px)), h('div.m', HC.time.stamp(t.t) + ' · fee ' + $(t.fee, 'cents'))]), t.pnl != null ? h('div.num.sm' + cls(t.pnl), signed(t.pnl)) : h('div.num.sm.mut', $(t.q * t.px, 'cents'))]))) : h('div.empty', 'Your fills will be listed here.'));
    }
  };

  HC.phone.register({
    id: 'broker', name: 'Tradewise', icon: 'chart', color: '#1f8a5f', order: 11, live: true,
    badge() { return 0; },
    render(v, ctx) { if (!HC.state || !HC.state.market || !HC.market || !HC.ui.fin) { v.appendChild(h('div.empty', 'Markets are unavailable right now.')); return; } (views[ctx.view] || views.main)(v, ctx); }
  });
})();
