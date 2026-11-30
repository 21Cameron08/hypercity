/* HYPERCITY — phone apps for buying things without walking anywhere.
   'shop'  Parcel  — online store (card/debit only), delivery tracking, limited-drop calendar, resale marketplace
   'eats'  Dash'd  — restaurant delivery (card/debit only), fee + ETA by distance, surge in the rain
   state.orders   = [{uid, kind:'parcel'|'eats', from, items:[{id, q, price, cond}], total, t0, eta, status:'transit'|'done'}]
   state.listings = [{uid, id, cond, ask, mode, t0, sellAt}]            items held in escrow while listed
   state.parcel   = {cart:[{id, q}], sales:[{id, net, t}]}     state.eats = {cart:[{id, q}], rest, hot:{productId: minuteUntilHot}} */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, $ = HC.money;
  const S = () => HC.state, P = () => HC.state.player;
  const prod = (id) => HC.catalog.get(id);
  const r2 = (n) => Math.round(n * 100) / 100;
  const ico = (id, s) => HC.shop.icon(id, s);
  const TAX = 0.06, FEE = 0.09;      /* TAX mirrors HC.shop.TAX (HC.shop.js loads after this file) */
  const toast = (t, k) => HC.ui.toast(t, k);
  const cents = (n) => $(n, n < 100 ? 'cents' : undefined);

  HC.reg({
    id: 'life',
    newGame(st) { st.orders = []; st.listings = []; st.parcel = { cart: [], sales: [] }; st.eats = { cart: [], rest: null, hot: {} }; },
    migrate(st) { st.orders = st.orders || []; st.listings = st.listings || []; st.parcel = st.parcel || { cart: [], sales: [] }; st.eats = st.eats || { cart: [], rest: null, hot: {} }; if (!st.eats.hot) st.eats.hot = {}; },
    tick(min) {
      const st = S(); if (!st.orders) return;
      for (const o of st.orders) if (o.status === 'transit' && min >= o.eta) deliver(o);
      if (st.orders.length > 24) st.orders = st.orders.filter((o) => o.status === 'transit').concat(st.orders.filter((o) => o.status !== 'transit').slice(-12));
      for (let i = st.listings.length - 1; i >= 0; i--) if (min >= st.listings[i].sellAt) settle(st.listings[i], i);
      if (min % 60 === 0) { const hot = st.eats.hot; for (const k in hot) if (hot[k] < min) delete hot[k]; }
    }
  });

  function deliver(o) {
    o.status = 'done'; o.done = HC.time.min;
    let stored = false;
    for (const it of o.items) { const fit = HC.inv.add(it.id, it.q, { cond: it.cond, silent: true }); if (!fit || prod(it.id).furn) stored = true; }
    const names = o.items.map((it) => (it.q > 1 ? it.q + ' × ' : '') + prod(it.id).name), short = names.slice(0, 2).join(', ') + (names.length > 2 ? ' +' + (names.length - 2) + ' more' : '');
    if (o.kind === 'eats') {
      for (const it of o.items) S().eats.hot[it.id] = HC.time.min + 60;
      HC.notify({ app: 'eats', title: "Dash'd — your order is here", body: short + '. Eat it while it is hot.', kind: 'good' }); HC.audio && HC.audio.sfx('notif');
    } else {
      const body = short + (stored ? ' — large items are in your home storage.' : ' — delivered.');
      HC.notify({ app: 'shop', title: 'Parcel delivered', body, kind: 'good' });
      if (HC.msg && HC.msg.send) HC.msg.send('Parcel', 'Your order has arrived: ' + names.join(', ') + '.' + (stored ? ' Bulky items were left in your storage.' : '') + ' Thanks for shopping with Parcel.', { silent: true, noReply: true, app: 'shop' });
      for (const it of o.items) if (it.price >= 2000) HC.bus.emit('purchaseBig', { name: prod(it.id).name, price: it.price, id: it.id });
    }
    HC.bus.emit('delivered', o);
  }
  HC.bus.on('ate', (pr, venue) => {
    if (venue || !HC.state || !S().eats) return; const hot = S().eats.hot, t = hot[pr.id];
    if (t && HC.time.min <= t) { HC.player.need('fun', 3); HC.player.need('stress', -2); HC.player.need('hunger', Math.round((pr.eat.hunger || 0) * 0.15)); toast('Still hot. Worth the delivery fee.', 'good'); }
    if (t && !HC.inv.has(pr.id)) delete hot[pr.id];
  });
  function settle(l, i) {
    const st = S(), p = prod(l.id); st.listings.splice(i, 1); if (!p) return;
    if (l.mode === 'high' && HC.rng.chance(0.35)) { HC.inv.add(l.id, 1, { cond: l.cond, silent: true }); HC.notify({ app: 'shop', title: 'No buyer', body: p.name + ' did not sell at ' + $(l.ask) + '. It is back with you.', kind: 'info' }); return; }
    const gross = Math.max(1, Math.round(l.ask * (0.97 + HC.rng.f() * 0.06))), net = r2(gross * (1 - FEE));
    HC.bank.earn(net, { desc: 'Parcel Resell — ' + p.name, cat: 'sale', to: 'bank' });
    st.parcel.sales.unshift({ id: l.id, net, gross, t: HC.time.min }); if (st.parcel.sales.length > 12) st.parcel.sales.length = 12;
    HC.notify({ app: 'shop', title: 'Sold: ' + p.name, body: 'Buyer paid ' + $(gross) + '. ' + $(net, 'cents') + ' after the 9% fee.', kind: 'money' });
    HC.bus.emit('sold', { id: l.id, price: net, stolen: false, market: true });
  }

  /* card or debit only: the reason to have a bank account */
  function cardPay(total, desc, cat, onPaid) {
    const opts = HC.bank.options(total).filter((x) => x.kind !== 'cash');
    if (!opts.length) { HC.ui.alert('Card required', '<p>This app does not take cash.</p><p class="sm mut">Open a checking account at any bank branch — or open a PingPay account right now in the Bank app — and you can pay by debit.</p>'); return; }
    HC.ui.choose('Pay ' + $(total, 'cents'), opts.map((x) => ({ icon: HC.ui.icon('bank', x.kind === 'credit' ? '#b78cff' : '#3fe0e8', 2), label: x.label, sub: x.sub, disabled: !x.ok, right: x.ok ? '' : 'short', onPick: () => {
      const r = HC.bank.pay(total, { desc, cat, method: x.id }); if (!r.ok) { toast(r.reason || 'Payment declined', 'bad'); return; }
      HC.audio && HC.audio.sfx('buy'); onPaid(r.method);
    } })), { sub: desc });
  }
  const hasCard = () => HC.bank.options(0).some((x) => x.kind !== 'cash');
  const fmtEta = (min) => { const d = HC.time.dayOf(min) - HC.time.day; return (d <= 0 ? 'today' : d === 1 ? 'tomorrow' : 'in ' + d + ' days') + ', ' + HC.time.clock(min); };
  const track = (o) => { const f = HC.clamp((HC.time.min - o.t0) / Math.max(1, o.eta - o.t0), 0, 1), n = 4; return h('div.shop-track', Array.from({ length: n }, (_, i) => h('i' + (o.status === 'done' || f >= (i + 0.5) / n || i === 0 ? '.on' : '')))); };

  /* =====================================================================================
     PARCEL
     ===================================================================================== */
  const CATS = [['all', 'All'], ['wear', 'Fashion'], ['tech', 'Tech'], ['home', 'Home'], ['collect', 'Collect'], ['food', 'Pantry'], ['other', 'More']];
  const catOf = (p) => (p.furn && p.cat !== 'electronics' ? 'home' : ['clothing', 'shoes', 'accessory', 'watch', 'jewelry'].indexOf(p.cat) >= 0 ? 'wear' : p.cat === 'electronics' ? 'tech' : p.cat === 'collectible' || p.collect ? 'collect' : ['food', 'drink', 'grocery'].indexOf(p.cat) >= 0 ? 'food' : 'other');
  const PM = { tab: 'shop', q: '', cat: 'all', brand: '', price: '', rar: '' };
  const pStock = () => HC.catalog.stock('online', 'online', 3);
  const pRow = (id) => pStock().find((r) => r.id === id && r.qty > 0) || pStock().find((r) => r.id === id);
  function pCartLines() { const st = S(); st.parcel.cart = st.parcel.cart.filter((c) => { const r = pRow(c.id); return r && r.qty > 0; }); return st.parcel.cart.map((c) => { const r = pRow(c.id); c.q = Math.min(c.q, r.qty); return { c, r, p: prod(c.id) }; }); }
  function pTotals(same) {
    const lines = pCartLines(), sub = r2(lines.reduce((s, l) => s + l.r.price * l.c.q, 0));
    const freight = Math.min(120, lines.reduce((s, l) => s + (l.p.furn ? (l.r.price < 40 ? 2.5 : l.r.price < 150 ? 9 : 15 + (l.p.tier || 1) * 6) * l.c.q : 0), 0));
    const ship = (sub >= 150 || !lines.length ? 0 : 4.99) + freight + (same ? 14.99 : 0), tax = r2(sub * TAX);
    return { lines, sub, ship: r2(ship), freight, tax, total: r2(sub + ship + tax) };
  }

  function renderParcel(view, ctx) {
    const st = S();
    if (ctx.view === 'item') return pItem(view, ctx);
    if (ctx.view === 'cart') return pCart(view, ctx);
    const n = st.parcel.cart.reduce((s, c) => s + c.q, 0);
    view.appendChild(h('div.shop-app-hd', [h('div', [h('b', 'Parcel'), h('div.s', 'Everything, tomorrow morning')]), h('button.btn.sm', { onclick: () => ctx.push('cart') }, [HC.ui.icon('cart', '#fff', 1), n ? ' ' + n : ' Cart'])]));
    const tabs = [['shop', 'Shop'], ['drops', 'Drops'], ['resell', 'Resell'], ['orders', 'Orders']];
    view.appendChild(h('div.tabs', tabs.map((t) => h('button.tab' + (PM.tab === t[0] ? '.on' : ''), { onclick: () => { PM.tab = t[0]; ctx.refresh(); } }, t[1]))));
    if (PM.tab === 'shop') pShop(view, ctx); else if (PM.tab === 'drops') pDrops(view, ctx); else if (PM.tab === 'resell') pResell(view, ctx); else pOrders(view, ctx, 'parcel');
  }
  function pShop(view, ctx) {
    const rows = pStock(), list = h('div.list');
    const brands = {}; for (const r of rows) { const p = prod(r.id); if (p) brands[p.brand] = HC.shop.brandName(p); }
    const search = h('input.inp', { type: 'search', placeholder: 'Search Parcel', value: PM.q, id: 'parcel-q', oninput: (e) => { PM.q = e.target.value; fill(); } });
    const sel = (id, val, opts, on) => h('select.inp', { id, onchange: (e) => { on(e.target.value); fill(); } }, opts.map((o) => h('option', { value: o[0], selected: o[0] === val }, o[1])));
    view.appendChild(search);
    view.appendChild(h('div.shop-chips', CATS.map((c) => h('button.shop-chip' + (PM.cat === c[0] ? '.on' : ''), { onclick: () => { PM.cat = c[0]; ctx.refresh(); } }, c[1]))));
    view.appendChild(h('div.shop-fil', [
      sel('parcel-brand', PM.brand, [['', 'Any brand']].concat(Object.keys(brands).sort((a, b) => brands[a].localeCompare(brands[b])).map((k) => [k, brands[k]])), (v) => (PM.brand = v)),
      sel('parcel-price', PM.price, [['', 'Any price'], ['25', 'Under $25'], ['100', 'Under $100'], ['500', 'Under $500'], ['2000', 'Under $2,000'], ['+', '$2,000 +']], (v) => (PM.price = v)),
      sel('parcel-rar', PM.rar, [['', 'Any rarity'], ['uncommon', 'Uncommon +'], ['rare', 'Rare +'], ['epic', 'Epic +']], (v) => (PM.rar = v))
    ]));
    view.appendChild(list);
    function fill() {
      list.textContent = ''; const q = PM.q.trim().toLowerCase(), rk = PM.rar ? HC.catalog.rarityRank(PM.rar) : -1;
      const out = rows.filter((r) => { const p = prod(r.id); if (!p) return false; if (PM.cat !== 'all' && catOf(p) !== PM.cat) return false; if (PM.brand && p.brand !== PM.brand) return false;
        if (PM.price === '+' ? r.price < 2000 : PM.price && r.price >= +PM.price) return false; if (rk >= 0 && HC.catalog.rarityRank(p.rarity) < rk) return false;
        return !q || (p.name + ' ' + HC.shop.brandName(p) + ' ' + p.cat + ' ' + (p.sub || '')).toLowerCase().indexOf(q) >= 0; });
      if (!out.length) { list.appendChild(h('div.empty', 'Nothing matches. Stock changes every morning.')); return; }
      for (const r of out.slice(0, 70)) { const p = prod(r.id); list.appendChild(h('div.shop-pli', { style: r.qty <= 0 ? { opacity: 0.45 } : null, onclick: () => ctx.push('item', { id: r.id }) }, [h('div.ic', ico(r.id, 2)), h('div', { style: { minWidth: 0 } }, [h('div.t.rar-' + p.rarity, p.name), h('div.s', HC.shop.brandName(p) + (r.off ? ' · ' + r.off + '% off' : '') + (r.qty <= 0 ? ' · sold out' : ''))]), h('div.right', [h('div.shop-price', cents(r.price)), r.was && r.was > r.price ? h('div.shop-was', { style: { marginLeft: 0 } }, cents(r.was)) : null])])); }
      if (out.length > 70) list.appendChild(h('div.empty', (out.length - 70) + ' more — narrow the search.'));
    }
    fill();
  }
  function pItem(view, ctx) {
    const id = ctx.params.id, p = prod(id), r = pRow(id), st = S(); if (!p) { view.appendChild(h('div.empty', 'That listing is gone.')); return; }
    ctx.title('Parcel');
    view.appendChild(h('div.shop-hero.rar-' + p.rarity, ico(id, 5)));
    view.appendChild(h('div', [h('div.h2.rar-' + p.rarity, p.name), h('div.row.wrap', { style: { marginTop: '4px', gap: '5px' } }, [h('span.cap', HC.shop.brandName(p)), h('span.pill', p.rarity)])]));
    if (p.desc) view.appendChild(h('div.shop-desc', p.desc));
    if (p.eat) view.appendChild(HC.shop.eatEffects(p));
    view.appendChild(h('div.card', HC.shop.statLines(p, r)));
    if (!r || r.qty <= 0) { view.appendChild(h('div.empty', 'Sold out online today.')); return; }
    const inCart = (st.parcel.cart.find((c) => c.id === id) || { q: 0 }).q;
    view.appendChild(h('div.row.sb', [h('div', [h('span.shop-price', { style: { fontSize: '18px' } }, cents(r.price)), r.was && r.was > r.price ? h('span.shop-was', cents(r.was)) : null]), h('span.xs.mut', r.qty + ' available')]));
    view.appendChild(h('button.btn.pri.wide', { disabled: inCart >= r.qty, onclick: () => { const c = st.parcel.cart.find((x) => x.id === id); if (c) c.q++; else st.parcel.cart.push({ id, q: 1 }); HC.audio && HC.audio.sfx('click'); toast('Added to your Parcel cart.'); ctx.refresh(); } }, inCart ? 'Add another (' + inCart + ' in cart)' : 'Add to cart'));
    view.appendChild(h('div.xs.mut', p.furn ? 'Freight item: delivered to your home storage, ready to place.' : 'Arrives tomorrow morning, or the same day for $14.99.'));
  }
  let pSame = false;
  function pCart(view, ctx) {
    ctx.title('Your cart');
    const canSame = HC.time.hour < 18, t = pTotals(pSame && canSame), st = S();
    if (!t.lines.length) { view.appendChild(h('div.empty', 'Your cart is empty.')); return; }
    view.appendChild(h('div.card', t.lines.map((l) => h('div.shop-line', [ico(l.c.id, 2), h('div.grow', [h('div.t', l.p.name), h('div.xs.mut', cents(l.r.price) + ' each')]), h('div.shop-qty', [h('button', { onclick: () => { l.c.q--; if (l.c.q <= 0) st.parcel.cart.splice(st.parcel.cart.indexOf(l.c), 1); ctx.refresh(); } }, '−'), h('span', String(l.c.q)), h('button', { onclick: () => { if (l.c.q < l.r.qty) l.c.q++; ctx.refresh(); } }, '+')])]))));
    const opt = (same, title, sub) => h('div.card.click' + ((pSame && canSame) === same ? '.hl' : ''), { style: same && !canSame ? { opacity: 0.45 } : null, onclick: () => { if (same && !canSame) return; pSame = same; ctx.refresh(); } }, [h('div.row.sb', [h('b', title), h('span.num.sm', same ? '+$14.99' : t.sub >= 150 ? 'Free' : '$4.99')]), h('div.xs.mut', sub)]);
    view.appendChild(opt(false, 'Standard', 'Tomorrow between 8 and 9 AM. Free over $150.'));
    view.appendChild(opt(true, 'Same-day', canSame ? 'At your door in about three hours.' : 'Cut-off was 6 PM. Back tomorrow.'));
    view.appendChild(h('div', [h('div.shop-tot', [h('span.mut', 'Items'), h('span', $(t.sub, 'cents'))]), h('div.shop-tot', [h('span.mut', 'Delivery' + (t.freight ? ' incl. freight' : '')), h('span', t.ship ? $(t.ship, 'cents') : 'Free')]), h('div.shop-tot', [h('span.mut', 'Sales tax 6%'), h('span', $(t.tax, 'cents'))]), h('div.shop-tot.big', [h('span', 'Total'), h('span', $(t.total, 'cents'))])]));
    view.appendChild(h('button.btn.pri.wide.big', { onclick: () => cardPay(t.total, 'Parcel order', 'shopping', () => {
      const same = pSame && canSame, now = HC.time.min, eta = same ? now + 170 + HC.rng.i(40) : (HC.time.day + 1) * 1440 + 480 + HC.rng.i(60);
      const items = t.lines.map((l) => { HC.catalog.take('online', l.c.id, l.c.q, l.r); return { id: l.c.id, q: l.c.q, price: l.r.price, cond: l.r.cond }; });
      const o = { uid: HC.uid('o'), kind: 'parcel', from: 'Parcel', items, total: t.total, t0: now, eta, status: 'transit' };
      st.orders.push(o); st.parcel.cart = []; HC.stat('spentShopping', t.total);
      HC.bus.emit('purchase', { shop: 'online', b: null, total: t.total, items });
      toast('Order placed. Arriving ' + fmtEta(eta) + '.', 'money'); PM.tab = 'orders'; ctx.back();
    }) }, 'Pay ' + $(t.total, 'cents')));
    if (!hasCard()) view.appendChild(h('div.note.sm', 'Parcel takes debit and credit only. Open an account in the Bank app to check out.'));
  }
  function pOrders(view, ctx, kind) {
    const list = S().orders.filter((o) => o.kind === kind).slice().reverse();
    if (!list.length) { view.appendChild(h('div.empty', kind === 'eats' ? 'No orders yet. Hungry?' : 'No orders yet.')); return; }
    for (const o of list) view.appendChild(h('div.card', [
      h('div.row.sb', [h('b', o.from), o.status === 'done' ? h('span.pill.good', 'Delivered') : h('span.pill.cy', kind === 'eats' ? ((HC.time.min - o.t0) / (o.eta - o.t0) < 0.45 ? 'Preparing' : 'On the way') : 'In transit')]),
      h('div.xs.mut', o.items.map((it) => (it.q > 1 ? it.q + ' × ' : '') + prod(it.id).name).join(', ')),
      h('div.row.sb.xs', { style: { marginTop: '4px' } }, [h('span.mut', o.status === 'done' ? 'Arrived ' + HC.time.ago(o.done || o.eta) : 'Arrives ' + (kind === 'eats' ? 'in ' + Math.max(1, Math.round(o.eta - HC.time.min)) + ' min' : fmtEta(o.eta))), h('span.num', $(o.total, 'cents'))]),
      o.status === 'done' ? null : track(o)
    ]));
  }
  function pDrops(view) {
    const drops = HC.catalog.drops();
    view.appendChild(h('div.sm.mut', 'Limited releases sell in stores only, one per customer. Sold-out pieces usually trade above retail.'));
    if (!drops.length) { view.appendChild(h('div.empty', 'Nothing announced this week.')); return; }
    for (const d of drops) { const p = prod(d.id); if (!p) continue; const days = d.day - HC.time.day;
      view.appendChild(h('div.card' + (d.live ? '.hl' : ''), [h('div.row', [h('div.shop-pli', { style: { padding: 0, border: 0, gridTemplateColumns: '40px 1fr', flex: 1, cursor: 'default' } }, [h('div.ic', ico(d.id, 2)), h('div', { style: { minWidth: 0 } }, [h('div.t.rar-' + p.rarity, p.name), h('div.s', HC.shop.brandName(p) + ' · ' + cents(HC.catalog.listPrice(d.id)))])]), d.live ? h('span.pill.acc', d.left + ' left') : d.left <= 0 ? h('span.pill.bad', 'Sold out') : h('span.pill.vi', days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : HC.time.DAYS[d.day % 7])]), h('div.xs.mut', { style: { marginTop: '5px' } }, (d.live ? 'Live now at ' : d.left <= 0 ? 'Was at ' : 'Releasing at ') + d.where + ' · ' + d.qty + ' units citywide')]));
    }
  }
  const resellable = (p, it) => p && !it.stolen && !p.contraband && !(p.weapon) && ['food', 'drink', 'grocery'].indexOf(p.cat) < 0 && (p.collect || p.limited || ['collectible', 'watch', 'jewelry'].indexOf(p.cat) >= 0 || HC.catalog.value(it.id, it.cond) >= 60);
  function pResell(view, ctx) {
    const st = S(), sp = P();
    view.appendChild(h('div.sm.mut', 'Sell to other collectors. Parcel keeps 9% and pays into your bank account.'));
    if (st.listings.length) { view.appendChild(h('div.cap', 'Listed')); view.appendChild(h('div.card', st.listings.map((l) => { const p = prod(l.id); return h('div.shop-line', [ico(l.id, 2), h('div.grow', [h('div.t.rar-' + p.rarity, p.name), h('div.xs.mut', 'Asking ' + $(l.ask) + ' · listed ' + HC.time.ago(l.t0))]), h('button.btn.sm.ghost', { onclick: () => { st.listings.splice(st.listings.indexOf(l), 1); HC.inv.add(l.id, 1, { cond: l.cond, silent: true }); ctx.refresh(); } }, 'Withdraw')]); }))); }
    const items = []; for (const it of sp.inv.concat(sp.storage || [])) { const p = prod(it.id); if (resellable(p, it) && !HC.inv.isWorn(it.uid) && sp.weapon !== it.uid) items.push({ it, p, v: HC.catalog.value(it.id, it.cond) }); }
    view.appendChild(h('div.cap', 'Your pieces'));
    if (!items.length) view.appendChild(h('div.empty', 'Nothing worth listing yet. Watches, sneakers, cards and art hold their value best.'));
    else view.appendChild(h('div.list', items.sort((a, b) => b.v - a.v).map((x) => { const hist = x.p.collect ? HC.catalog.indexHistory(x.p.collect.set) : null;
      return h('div.shop-pli', { onclick: () => listUI(x, ctx) }, [h('div.ic', ico(x.it.id, 2)), h('div', { style: { minWidth: 0 } }, [h('div.t.rar-' + x.p.rarity, x.p.name), h('div.s', HC.catalog.fmtCond(x.it.cond) + (x.p.collect ? ' · ' + HC.catalog.setName(x.p.collect.set) : ''))]), h('div.right', [h('div.shop-price', $(x.v)), hist && hist.length > 2 && HC.ui.fin ? HC.ui.fin.spark(hist.slice(-30), { w: 50, h: 16 }) : null])]); })));
    if (st.parcel.sales.length) { view.appendChild(h('div.cap', 'Recently sold')); view.appendChild(h('div.card', st.parcel.sales.slice(0, 6).map((s) => h('div.kv', [h('span', (prod(s.id) || { name: s.id }).name), h('span.pos', '+' + $(s.net, 'cents'))])))); }
    if (!HC.bank.primary || !HC.bank.primary()) view.appendChild(h('div.note.sm', 'No bank account yet: payouts arrive as a paper cheque, less a 3% cashing fee.'));
  }
  function listUI(x, ctx) {
    const v = Math.max(1, Math.round(x.v));
    const mk = (mode, label, mult, sub, d0, d1) => ({ label: label + '  ·  ' + $(Math.round(v * mult)), sub: sub + ' You net about ' + $(Math.round(v * mult * (1 - FEE))) + '.', onPick: () => {
      if (!HC.inv.remove(x.it.uid, 1)) return; const now = HC.time.min;
      S().listings.push({ uid: HC.uid('l'), id: x.it.id, cond: x.it.cond, ask: Math.round(v * mult), mode, t0: now, sellAt: now + Math.round((d0 + HC.rng.f() * (d1 - d0)) * 60) });
      toast('Listed ' + x.p.name + ' on Parcel Resell.'); ctx.refresh();
    } });
    HC.ui.choose('List ' + x.p.name, [mk('quick', 'Quick sale', 0.9, 'Gone within the day.', 3, 20), mk('market', 'Market price', 1, 'Usually one to three days.', 18, 70), mk('high', 'Ambitious', 1.12, 'Up to a week, and it may not sell.', 60, 160)], { sub: 'Market value today ' + $(v) + ' · ' + HC.catalog.fmtCond(x.it.cond) });
  }
  HC.phone.register({ id: 'shop', name: 'Parcel', icon: 'cart', color: '#6a3fb0', order: 40, render: renderParcel, badge: () => { if (!HC.state || !S().orders) return 0; return S().orders.filter((o) => o.kind === 'parcel' && o.status === 'transit').length + HC.catalog.drops().filter((d) => d.live).length; } });

  /* =====================================================================================
     DASH'D
     ===================================================================================== */
  const CUISINE = { fastfood: 'Burgers', cafe: 'Coffee & pastry', diner: 'Diner', pizzeria: 'Pizza', noodle: 'Noodles', taqueria: 'Tacos', sushi: 'Sushi', curry: 'Curry house', dumpling: 'Dumplings', bbq: 'Barbecue', seafood: 'Seafood', steakhouse: 'Steakhouse', finedining: 'Fine dining', icecream: 'Ice cream', countryclub: 'Club kitchen', delivery: 'A bit of everything' };
  function here() { const sp = P(), c = HC.world.city; if (sp.inside && c.bById[sp.inside.b]) { const b = c.bById[sp.inside.b]; return { x: b.x + b.pw / 2, y: b.base }; } return { x: sp.x, y: sp.y }; }
  function rests() {
    const c = HC.world.city, me = here(), rain = HC.env.rain > 0.2 || HC.env.snow > 0.2, out = [];
    const mk = (id, name, menu, x, y, open, tier) => { const d = Math.hypot(x - me.x, y - me.y); out.push({ id, name, menu, open, tier, dist: d, eta: Math.round(HC.clamp(14 + d / 70, 15, 55) * (rain ? 1.3 : 1)), fee: r2((1.99 + d / 450) * (rain ? 1.5 : 1)), surge: rain }); };
    for (const id in HC.data.buildings) { const d = HC.data.buildings[id], b = c.bById[id]; if (!b || d.kind !== 'food' || !d.menu || !CUISINE[d.menu] || d.menu === 'countryclub') continue; if (!HC.catalog.menu(d.menu).length) continue; mk(id, d.name, d.menu, b.x + b.pw / 2, b.base, HC.world.isOpen(d), d.tier || 2); }
    const k = c.bById.longhaul || c.buildings[0]; mk('_kitchen', "Dash'd Kitchen", 'delivery', k.x, k.base, true, 2);
    return out.sort((a, b) => (b.open - a.open) || a.eta - b.eta);
  }
  const ePrice = (p, r) => { const x = p.price * ((HC.econ && HC.econ.cpi) || 1) * (1.08 + Math.max(0, r.tier - 2) * 0.06); return x < 20 ? Math.round(x * 20) / 20 : Math.round(x); };
  function renderEats(view, ctx) {
    const st = S(), E = st.eats;
    if (ctx.view === 'rest') return eRest(view, ctx);
    const active = st.orders.filter((o) => o.kind === 'eats' && o.status === 'transit');
    view.appendChild(h('div.shop-app-hd.eats', [h('div', [h('b', "Dash'd"), h('div.s', HC.env.rain > 0.2 ? 'Raining — couriers are earning it tonight' : 'Dinner, without the walk')]), active.length ? h('span.pill.acc', active.length + ' on the way') : null]));
    if (!hasCard()) view.appendChild(h('div.note.sm', "Dash'd is card-only. Open a bank account (PingPay opens right in the Bank app) to order."));
    if (active.length) pOrders(view, ctx, 'eats');
    view.appendChild(h('div.cap', 'Delivering to you'));
    const list = h('div.list');
    for (const r of rests()) list.appendChild(h('div.shop-pli', { style: r.open ? null : { opacity: 0.45 }, onclick: () => { if (!r.open) { toast(r.name + ' is closed right now.'); return; } if (E.rest !== r.id) { E.rest = r.id; E.cart = []; } ctx.push('rest', { id: r.id }); } }, [
      h('div.ic', ico(HC.catalog.menu(r.menu)[0], 2)), h('div', { style: { minWidth: 0 } }, [h('div.t', r.name), h('div.s', CUISINE[r.menu] + ' · ' + (r.open ? r.eta + ' min' : 'closed'))]), h('div.right', [h('div.num.sm', $(r.fee, 'cents')), r.surge ? h('div.xs.neg', 'surge') : h('div.xs.mut', 'delivery')])]));
    view.appendChild(list);
    const past = st.orders.filter((o) => o.kind === 'eats' && o.status === 'done'); if (past.length && !active.length) { view.appendChild(h('div.cap', 'Recent')); const o = past[past.length - 1]; view.appendChild(h('div.card.xs.mut', o.from + ' — ' + o.items.map((it) => prod(it.id).name).join(', '))); }
  }
  function eRest(view, ctx) {
    const st = S(), E = st.eats, r = rests().find((x) => x.id === ctx.params.id); if (!r) { view.appendChild(h('div.empty', 'That kitchen went dark.')); return; }
    ctx.title(r.name);
    view.appendChild(h('div.row.sb.sm', [h('span.mut', CUISINE[r.menu] + ' · about ' + r.eta + ' min'), h('span.num', 'Fee ' + $(r.fee, 'cents') + (r.surge ? ' (surge)' : ''))]));
    const ids = HC.catalog.menu(r.menu).filter((id) => prod(id) && prod(id).eat);
    const qOf = (id) => (E.cart.find((c) => c.id === id) || { q: 0 }).q;
    const list = h('div.list');
    for (const id of ids) { const p = prod(id), q = qOf(id);
      list.appendChild(h('div.shop-pli', { onclick: () => { const c = E.cart.find((x) => x.id === id); if (c) c.q = Math.min(9, c.q + 1); else E.cart.push({ id, q: 1 }); HC.audio && HC.audio.sfx('click'); ctx.refresh(); } }, [h('div.ic', ico(id, 2)), h('div', { style: { minWidth: 0 } }, [h('div.t', p.name), HC.shop.miniFx(p)]), h('div.right', [h('div.shop-price', cents(ePrice(p, r))), q ? h('span.pill.acc', '×' + q) : null])])); }
    view.appendChild(list);
    const sub = r2(E.cart.reduce((s, c) => s + ePrice(prod(c.id), r) * c.q, 0));
    if (!E.cart.length) return;
    const tax = r2(sub * TAX), total = r2(sub + tax + r.fee);
    view.appendChild(h('div.card', E.cart.map((c) => h('div.shop-line', [h('div.grow', [h('div.t', prod(c.id).name)]), h('div.shop-qty', [h('button', { onclick: () => { c.q--; if (c.q <= 0) E.cart.splice(E.cart.indexOf(c), 1); ctx.refresh(); } }, '−'), h('span', String(c.q)), h('button', { onclick: () => { c.q = Math.min(9, c.q + 1); ctx.refresh(); } }, '+')])])).concat([
      h('div.shop-tot', [h('span.mut', 'Food'), h('span', $(sub, 'cents'))]), h('div.shop-tot', [h('span.mut', 'Delivery'), h('span', $(r.fee, 'cents'))]), h('div.shop-tot', [h('span.mut', 'Tax 6%'), h('span', $(tax, 'cents'))]), h('div.shop-tot.big', [h('span', 'Total'), h('span', $(total, 'cents'))])])));
    view.appendChild(h('button.btn.pri.wide.big', { onclick: () => cardPay(total, "Dash'd — " + r.name, 'food', () => {
      const now = HC.time.min, items = E.cart.map((c) => ({ id: c.id, q: c.q, price: ePrice(prod(c.id), r) }));
      st.orders.push({ uid: HC.uid('o'), kind: 'eats', from: r.name, items, total, t0: now, eta: now + r.eta + HC.rng.i(6), status: 'transit' });
      E.cart = []; HC.stat('spentFood', total); HC.stat('deliveries');
      HC.bus.emit('purchase', { shop: 'eats:' + r.id, b: r.id === '_kitchen' ? null : r.id, total, items });
      toast(r.name + ' has your order. About ' + r.eta + ' minutes.', 'money'); ctx.back();
    }) }, 'Order · ' + $(total, 'cents')));
  }
  HC.phone.register({ id: 'eats', name: "Dash'd", icon: 'food', color: '#c8501f', order: 41, live: false, render: renderEats, badge: () => (HC.state && S().orders ? S().orders.filter((o) => o.kind === 'eats' && o.status === 'transit').length : 0) });
})();
