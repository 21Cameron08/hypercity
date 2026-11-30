/* HYPERCITY — shopping and eating in person.
   Shelves put goods in a basket, the register takes the money (or buys your things), walking out without
   paying is the crime system's business. Counters, bars, tables, carts and vending machines feed you.

   HC.act.shelf / register / stall / vend / vendor / order / table   (spots from world/interiors.js + world/city.js)
   state.player.basket = [{shop, shopType, tier, b, id, q, price, cond?, extra?, drop?, hot?}]   one shop at a time
   state.player.tipsy  = 0..n   drinks in your system (decays one per hour; >= 3 slows your walk)
   HC.shop: TAX, basket(), basketTotal(), clearBasket(), grantBasket({stolen}), browse(spot), sell(spot),
            menu(spot, opts), eatEffects(product) -> node, eatEffectsHtml(product) -> html, quickPay(...)
   bus: 'purchase'({shop, b, total, items}), 'purchaseBig'({name, price, id}), 'ate'(product, venue), 'sold'({id, price, stolen}) */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, $ = HC.money;
  const shop = (HC.shop = { TAX: 0.06 });
  const P = () => HC.state.player;
  const prod = (id) => HC.catalog.get(id);
  const r2 = (n) => Math.round(n * 100) / 100;
  const ico = (id, s) => { let c; try { c = HC.art.itemIcon(id); } catch (e) { c = null; } return c ? HC.icon(c, s || 2) : h('span'); };
  const brandName = (p) => (HC.catalog.brandName ? HC.catalog.brandName(p.id) : p.brand) || '';
  const FOODTYPES = ['grocery', 'convenience', 'intlgrocery', 'bakery', 'liquor'];
  const payCat = (type) => (FOODTYPES.indexOf(type) >= 0 ? 'food' : type === 'pharmacy' ? 'health' : 'shopping');
  const toast = (t, k) => HC.ui.toast(t, k);
  const sfx = (n) => HC.audio && HC.audio.sfx && HC.audio.sfx(n);
  const bname = (b) => (b && HC.data.buildings[b] ? HC.data.buildings[b].name : null);

  /* ---------- effects display ---------- */
  const FX = [['hunger', 'Hunger'], ['energy', 'Energy'], ['fun', 'Fun'], ['health', 'Health'], ['stress', 'Stress'], ['hygiene', 'Hygiene']];
  shop.eatEffects = function (p, mult) {
    const e = p && p.eat; if (!e) return h('div');
    const rows = [];
    for (const [k, label] of FX) {
      const raw = (e[k] || 0) * (mult || 1); if (!raw) continue;
      const good = k === 'stress' ? raw < 0 : raw > 0, mag = Math.min(100, Math.abs(raw) * 1.6);
      rows.push(h('span', label), h('div.b' + (good ? '' : '.neg'), h('i', { style: { width: mag + '%' } })), h('span.v.' + (good ? 'pos' : 'neg'), (raw > 0 ? '+' : '') + Math.round(raw)));
    }
    return h('div.shop-fx', rows);
  };
  shop.eatEffectsHtml = (p, mult) => shop.eatEffects(p, mult).outerHTML;
  function miniFx(p) {
    const e = p.eat || {}, out = [];
    if (e.hunger) out.push(h('span', 'Food +' + Math.round(e.hunger)));
    if (e.energy) out.push(h('span' + (e.energy < 0 ? '.neg' : ''), 'Energy ' + (e.energy > 0 ? '+' : '') + Math.round(e.energy)));
    if (e.fun >= 4) out.push(h('span', 'Fun +' + Math.round(e.fun)));
    if (e.stress <= -4) out.push(h('span', 'Calm +' + Math.round(-e.stress)));
    if (e.health <= -2) out.push(h('span.neg', 'Health ' + Math.round(e.health)));
    return h('div.shop-mini', out);
  }
  function statLines(p, row) {
    const out = [], kv = (a, b) => out.push(h('div.kv', [h('span', a), h('span', b)]));
    if (row && row.cond != null) kv('Condition', HC.catalog.fmtCond(row.cond) + ' · ' + Math.round(row.cond) + '%');
    kv('Quality', p.quality + ' / 100');
    if (p.prestige) kv('Prestige', '+' + p.prestige);
    if (p.wear) kv('Worn on', ({ top: 'Torso', outer: 'Over the top', bottom: 'Legs', shoes: 'Feet', hat: 'Head', eyes: 'Eyes', bag: 'Bag (more carry slots)', neck: 'Neck', watch: 'Wrist', ring: 'Finger', wrist: 'Wrist', ears: 'Ears' })[p.wear.slot] || p.wear.slot);
    if (p.furn) { kv('For your home', HC.cap((p.furn.kind || '').replace(/_/g, ' '))); if (p.furn.func) kv('Function', HC.cap(p.furn.func)); if (p.furn.comfort) kv('Comfort', '+' + p.furn.comfort); if (p.furn.fun) kv('Fun', '+' + p.furn.fun); }
    if (p.weapon) { const w = p.weapon; kv('Type', HC.cap(w.type) + (w.legal ? '' : ' · unlicensed')); kv('Damage', String(w.dmg)); if (w.type !== 'melee') { kv('Rate', w.rate + ' /s'); kv('Magazine', w.mag + ' × ' + (w.ammo || '')); } kv('Range', String(w.range)); }
    if (p.armor) kv('Protection', '+' + p.armor.def);
    if (p.ammo) kv('Rounds', p.ammo.n + ' × ' + p.ammo.kind);
    if (p.use && p.use.skill) kv('Teaches', HC.cap(p.use.skill));
    if (p.cook) kv('Needs', 'A ' + p.cook.needs + ' at home');
    if (p.collect) kv('Collectors', HC.catalog.setName(p.collect.set) + ' · index ' + HC.catalog.index(p.collect.set).toFixed(2));
    const rs = HC.catalog.value(p.id, row && row.cond != null ? row.cond : 100); if (rs >= 1) kv('Resale today', $(rs));
    return out;
  }

  /* ---------- basket ---------- */
  shop.basket = () => (P().basket || (P().basket = []));
  shop.basketTotal = () => r2(shop.basket().reduce((s, e) => s + e.price * e.q, 0));
  const inBasket = (row, key) => shop.basket().reduce((n, e) => n + (e.shop === key && e.id === row.id && (e.extra || 0) === (row.extra || 0) && (e.drop || 0) === (row.drop || 0) ? e.q : 0), 0);
  function liveRow(e) {
    const rows = HC.catalog.stock(e.shop, e.shopType, e.tier);
    return rows.find((r) => r.id === e.id && (e.extra ? r.extra === e.extra : e.drop ? r.drop === e.drop : !r.extra && !r.drop)) || rows.find((r) => r.id === e.id) || null;
  }
  /* empty the basket; nothing was taken from stock yet so "putting it back" is just forgetting it */
  shop.clearBasket = function (silent) { const n = shop.basket().length; P().basket = []; HC.bus.emit('basket'); if (n && !silent) toast('You put everything back on the shelves.'); return n; };
  /* move the basket into the inventory, removing stock. o = {stolen:true} marks everything as stolen */
  shop.grantBasket = function (o) {
    o = o || {}; const got = [];
    for (const e of shop.basket()) {
      const row = liveRow(e); HC.catalog.take(e.shop, e.id, e.q, row);
      HC.inv.add(e.id, e.q, { cond: e.cond, stolen: !!(o.stolen || e.hot), silent: true });
      got.push({ id: e.id, q: e.q, price: e.price });
    }
    P().basket = []; HC.bus.emit('basket'); return got;
  };
  function addToBasket(ctx, row, q) {
    const bk = shop.basket();
    if (bk.length && bk[0].shop !== ctx.key) shop.clearBasket(true);
    const have = inBasket(row, ctx.key), max = Math.min(row.qty, row.limit || 99) - have;
    if (max <= 0) { toast(row.limit ? 'One per customer on this release.' : 'That is all they have.', 'bad'); return false; }
    q = Math.min(q, max);
    const ex = bk.find((e) => e.shop === ctx.key && e.id === row.id && (e.extra || 0) === (row.extra || 0) && (e.drop || 0) === (row.drop || 0));
    if (ex) ex.q += q; else bk.push({ shop: ctx.key, shopType: ctx.type, tier: ctx.tier, b: ctx.b || null, id: row.id, q, price: row.price, cond: row.cond == null ? undefined : row.cond, extra: row.extra || undefined, drop: row.drop || undefined, hot: row.hot ? 1 : undefined });
    HC.bus.emit('basket'); sfx('click'); return true;
  }

  /* ---------- quick payment for small street purchases ----------
     pays from the preferred source without a dialog when that is unambiguous; otherwise opens the full checkout */
  shop.quickPay = function (total, o) {
    o = o || {}; total = r2(total);
    const opts = HC.bank.options(total).filter((x) => !o.noCredit || x.kind !== 'credit');
    const ok = opts.filter((x) => x.ok);
    if (!ok.length) { toast(opts.length > 1 ? 'You cannot cover ' + $(total, 'cents') + '.' : 'Not enough cash — ' + $(total, 'cents') + ' needed.', 'bad'); sfx('error'); return false; }
    if (ok.length === 1 || total <= 40) {
      const r = HC.bank.pay(total, { desc: o.desc || 'Purchase', cat: o.cat || 'shopping', method: o.noCredit ? (ok[0].id) : 'auto' });
      if (!r.ok) { toast(r.reason || 'Payment failed', 'bad'); return false; }
      sfx('cash'); o.onPaid && o.onPaid(r.method); return true;
    }
    HC.bank.checkoutUI({ title: o.title || 'Pay', lines: o.lines, total, cat: o.cat || 'shopping', desc: o.desc, onPaid: (m) => o.onPaid && o.onPaid(m) });
    return true;
  };

  /* ---------- shelf browser ---------- */
  function tryOnNode(p) {
    if (!HC.art.lookFromWorn || !HC.art.charFrame) return null;
    const sp = P(), worn = [];
    for (const k in sp.worn) { const it = HC.inv.byUid(sp.worn[k]), pr = it && prod(it.id); if (pr && pr.wear && pr.wear.slot !== p.wear.slot) worn.push(pr); }
    const now = HC.player.look(), then = HC.art.lookFromWorn(sp.look, worn.concat([p]));
    const fr = (look, dir) => { try { return HC.icon(HC.art.charFrame(look, 'idle', dir, 0), 4); } catch (e) { return h('span'); } };
    return h('div.shop-try', [h('div', [fr(now, 0), 'Now']), h('div', [fr(then, 0), 'With this']), h('div', [fr(then, 2), 'Side'])]);
  }
  shop.browse = function (spot, o) {
    o = o || {};
    const stall = !!o.stall;
    const ctx = { key: stall ? spot.key || spot.shop : spot.shop, type: stall ? spot.shop : spot.shopType, tier: spot.tier || 2, b: spot.b };
    const T = HC.catalog.shopTypes[ctx.type]; if (!T) { toast('Nothing on these shelves.'); return; }
    const all = () => HC.catalog.stock(ctx.key, ctx.type, ctx.tier);
    let shelf = spot.shelf && spot.shelf !== 'all' ? spot.shelf : null, sel = null, qty = 1, trying = false;
    const groups = HC.catalog.shelves(ctx.type, ctx.tier).filter((g) => all().some((r) => r.shelf === g.key));
    if (shelf && !groups.some((g) => g.key === shelf)) shelf = null;
    if (groups.length <= 1) shelf = null;
    else if (stall) { const lb = (spot.label || '').toLowerCase(), want = /produce/.test(lb) ? 'produce' : /spice/.test(lb) ? 'pantry' : /fish/.test(lb) ? 'meat' : null; shelf = want && groups.some((g) => g.key === want) ? want : null; }
    const grid = h('div.shop-grid'), detail = h('div.shop-detail'), chips = h('div.shop-chips'), foot = h('div.shop-foot');
    const title = stall ? spot.label || T.name : bname(ctx.b) || T.name;
    const ctl = HC.ui.modal({
      title, sub: stall ? 'Cash, debit or card — pay as you go' : T.name + ' · take what you want to the register', size: 'xl', cls: 'shop-modal',
      body: h('div.shop-wrap', [h('div.shop-left', [chips, grid, foot]), detail]),
      buttons: [{ label: stall ? 'Done' : 'Keep browsing', cls: 'ghost' }]
    });
    const rows = () => all().filter((r) => !shelf || r.shelf === shelf);
    function drawChips() {
      chips.textContent = ''; if (groups.length <= 1) { chips.hidden = true; return; }
      if (!spot.shelf || spot.shelf === 'all' || stall) chips.appendChild(h('button.shop-chip' + (!shelf ? '.on' : ''), { onclick: () => { shelf = null; sel = null; draw(); } }, 'Everything'));
      for (const g of groups) chips.appendChild(h('button.shop-chip' + (shelf === g.key ? '.on' : ''), { onclick: () => { shelf = g.key; sel = null; draw(); } }, g.label));
    }
    function card(r) {
      const p = prod(r.id); if (!p) return null;
      const have = stall ? 0 : inBasket(r, ctx.key);
      return h('button.shop-card' + (sel === r ? '.sel' : '') + (r.qty <= 0 ? '.out' : ''), { onclick: () => { sel = r; qty = 1; trying = false; draw(); } }, [
        r.off ? h('span.shop-tag', '-' + r.off + '%') : r.drop ? h('span.shop-tag.drop', 'NEW DROP') : r.hot ? h('span.shop-tag.hot', 'NO BOX') : r.cond != null ? h('span.shop-tag.used', HC.catalog.fmtCond(r.cond).toUpperCase()) : p.limited ? h('span.shop-tag.drop', 'LIMITED') : null,
        have ? h('span.shop-tag.r.in', '×' + have) : null,
        h('div.ic', ico(r.id, 3)),
        h('div.nm.rar-' + p.rarity, p.name), h('div.br', brandName(p)),
        h('div', [h('span.shop-price', r.qty <= 0 ? 'Sold out' : $(r.price, r.price < 100 ? 'cents' : undefined)), r.was && r.qty > 0 && r.was > r.price ? h('span.shop-was', $(r.was, r.was < 100 ? 'cents' : undefined)) : null])
      ]);
    }
    function drawDetail() {
      detail.textContent = '';
      if (!sel) { detail.appendChild(h('div.empty', stall ? 'Pick something to look at.' : 'Pick something off the shelf to take a closer look.')); return; }
      const r = sel, p = prod(r.id), have = stall ? 0 : inBasket(r, ctx.key), max = Math.max(0, Math.min(r.qty, r.limit || 99) - have);
      detail.appendChild(h('div.shop-hero.rar-' + p.rarity, ico(r.id, 5)));
      detail.appendChild(h('div', [h('div.h2.rar-' + p.rarity, p.name), h('div.row.wrap', { style: { marginTop: '4px', gap: '5px' } }, [h('span.cap', brandName(p)), h('span.pill' + (p.rarity === 'legendary' ? '.acc' : p.rarity === 'epic' ? '.vi' : p.rarity === 'rare' ? '.cy' : ''), p.rarity), r.drop ? h('span.pill.vi', 'limited release') : null, r.hot ? h('span.pill.bad', 'no questions asked') : null])]));
      if (p.desc) detail.appendChild(h('div.shop-desc', p.desc));
      if (p.eat) detail.appendChild(shop.eatEffects(p));
      if (trying && p.wear) { const t = tryOnNode(p); if (t) detail.appendChild(t); }
      detail.appendChild(h('div.col', { style: { gap: '0' } }, statLines(p, r)));
      detail.appendChild(h('div.row.sb', [h('div', [h('span.shop-price', { style: { fontSize: '17px' } }, $(r.price, r.price < 100 ? 'cents' : undefined)), r.was && r.was > r.price ? h('span.shop-was', $(r.was, r.was < 100 ? 'cents' : undefined)) : null]), h('span.xs.mut', r.qty > 0 ? r.qty + ' in stock' : 'Sold out')]));
      if (max > 0) {
        const ql = h('span', String(qty));
        const step = (d) => { qty = HC.clamp(qty + d, 1, max); ql.textContent = qty; };
        detail.appendChild(h('div.row.sb', [max > 1 ? h('div.shop-qty', [h('button', { onclick: () => step(-1), title: 'Fewer' }, '−'), ql, h('button', { onclick: () => step(1), title: 'More' }, '+')]) : h('span.xs.mut', r.limit ? 'One per customer' : 'Last one'),
          h('button.btn.pri', { onclick: () => (stall ? buyNow(r, qty) : (addToBasket(ctx, r, qty), (qty = 1), draw())) }, stall ? 'Buy now' : 'Add to basket')]));
      } else detail.appendChild(h('div.sm.mut', have ? 'Already in your basket.' : 'None left today. Restocks ' + (T.restockDays > 1 ? 'every ' + T.restockDays + ' days.' : 'tomorrow.')));
      const extra = [];
      if (p.wear && HC.art.lookFromWorn) extra.push(h('button.btn.sm', { onclick: () => { trying = !trying; drawDetail(); } }, trying ? 'Hide mirror' : 'Try on'));
      if (!stall && have) extra.push(h('button.btn.sm.ghost', { onclick: () => { const bk = shop.basket(); const i = bk.findIndex((e) => e.shop === ctx.key && e.id === r.id && (e.extra || 0) === (r.extra || 0)); if (i >= 0) bk.splice(i, 1); HC.bus.emit('basket'); draw(); } }, 'Put back'));
      if (!stall && HC.crime && HC.crime.pocket && max > 0) extra.push(h('button.btn.sm.ghost', { title: 'Slip it into your coat', onclick: () => { ctl.close(); HC.crime.pocket(spot, r); } }, 'Pocket it'));
      if (extra.length) detail.appendChild(h('div.row.wrap', extra));
      if (p.furn) detail.appendChild(h('div.xs.mut', 'Too big to carry — it is delivered to your home storage, ready to place.'));
    }
    function buyNow(r, q) {
      const p = prod(r.id), sub = r2(r.price * q), tax = r2(sub * shop.TAX), total = r2(sub + tax);
      shop.quickPay(total, { title: title, desc: p.name + (stall ? ' — ' + title : ''), cat: payCat(ctx.type), lines: [{ name: p.name, price: r.price, q }, { name: 'Sales tax (6%)', price: tax, q: 1 }], onPaid: () => {
        HC.catalog.take(ctx.key, r.id, q, r); HC.inv.add(r.id, q, { cond: r.cond, stolen: !!r.hot });
        toast('Bought ' + (q > 1 ? q + ' × ' : '') + p.name + ' for ' + $(total, 'cents'), 'money');
        HC.bus.emit('purchase', { shop: ctx.key, b: ctx.b || null, total, items: [{ id: r.id, q, price: r.price }] }); if (r.price >= 2000) HC.bus.emit('purchaseBig', { name: p.name, price: r.price, id: r.id });
        HC.stat('spentShopping', total); if (r.qty <= 0) sel = null; if (!ctl.closed) draw();
      } });
    }
    function drawFoot() {
      foot.textContent = '';
      if (stall) { foot.appendChild(h('span.mut', 'Sales tax of 6% is added when you pay.')); foot.appendChild(h('span.num', 'Cash ' + $(P().cash, 'cents'))); return; }
      const bk = shop.basket().filter((e) => e.shop === ctx.key), n = bk.reduce((s, e) => s + e.q, 0), tot = r2(bk.reduce((s, e) => s + e.price * e.q, 0));
      foot.appendChild(h('span', n ? [h('b', n + (n === 1 ? ' item' : ' items')), ' in your basket · ', h('span.num.acc', $(tot, 'cents')), h('span.mut', ' + tax')] : h('span.mut', 'Your basket is empty.')));
      foot.appendChild(h('span.mut', n ? 'Pay at the register before you leave.' : ''));
    }
    function draw() {
      drawChips(); grid.textContent = '';
      const list = rows(); if (sel && list.indexOf(sel) < 0) sel = null;
      if (!list.length) grid.appendChild(h('div.empty', 'This shelf is bare today.'));
      for (const r of list) { const c = card(r); if (c) grid.appendChild(c); }
      drawDetail(); drawFoot();
    }
    draw();
    return ctl;
  };
  HC.act = HC.act || {};
  HC.act.shelf = (spot) => shop.browse(spot);
  HC.act.stall = (spot) => shop.browse(spot, { stall: true });

  /* ---------- register: pay, or sell ---------- */
  function thank(spot) {
    let line = ''; try { line = HC.text.pick('bark.shop.thanks', { player: P().name.split(' ')[0] }); } catch (e) { line = ''; }
    if (!line) return;
    try { const near = HC.npc && HC.npc.near ? HC.npc.near(spot.x, spot.y - 26, 44) : []; if (near && near[0] && HC.npc.say) HC.npc.say(near[0], line, 2.6); } catch (e) { /* no staff today */ }
  }
  function checkout(spot) {
    const key = spot.shop, bk = () => shop.basket().filter((e) => e.shop === key);
    const body = h('div.col');
    const ctl = HC.ui.modal({ title: 'Checkout', sub: bname(spot.b) || '', size: 'wide', body, buttons: [] });
    const draw = () => {
      body.textContent = ''; const list = bk();
      if (!list.length) { ctl.close(); return; }
      const sub = r2(list.reduce((s, e) => s + e.price * e.q, 0)), tax = r2(sub * shop.TAX), total = r2(sub + tax);
      body.appendChild(h('div.card', list.map((e) => { const p = prod(e.id); return h('div.shop-line', [ico(e.id, 2), h('div.grow', [h('div.t', (e.q > 1 ? e.q + ' × ' : '') + p.name), h('div.xs.mut', brandName(p) + (e.cond != null ? ' · ' + HC.catalog.fmtCond(e.cond) : '') + (p.furn ? ' · delivered to storage' : ''))]), h('span.num', $(e.price * e.q, 'cents')), h('button.x', { title: 'Put back', onclick: () => { const b = shop.basket(); b.splice(b.indexOf(e), 1); HC.bus.emit('basket'); draw(); } }, '×')]); })));
      body.appendChild(h('div', [h('div.shop-tot', [h('span.mut', 'Subtotal'), h('span', $(sub, 'cents'))]), h('div.shop-tot', [h('span.mut', 'Port Verity sales tax (6%)'), h('span', $(tax, 'cents'))]), h('div.shop-tot.big', [h('span', 'Total'), h('span', $(total, 'cents'))])]));
      ctl.setButtons([{ label: 'Keep shopping', cls: 'ghost' }, { label: 'Pay ' + $(total, 'cents'), cls: 'pri', keep: true, onClick: () => {
        const lines = list.map((e) => ({ name: prod(e.id).name, price: e.price, q: e.q })).concat([{ name: 'Sales tax (6%)', price: tax, q: 1 }]);
        ctl.close();
        HC.bank.checkoutUI({ title: bname(spot.b) || 'Checkout', lines, total, cat: payCat(spot.shopType), desc: bname(spot.b) || 'Shopping', onPaid: () => {
          const big = list.filter((e) => e.price >= 2000), anyFurn = list.some((e) => prod(e.id).furn), freeBefore = HC.inv.free();
          const got = shop.grantBasket();
          sfx('register'); toast('Paid ' + $(total, 'cents') + ' at ' + (bname(spot.b) || 'the register') + '.', 'money');
          if (anyFurn) toast('The large items will be waiting in your home storage.');
          else if (freeBefore < got.length) toast('Your pockets are full — the rest went to storage.');
          HC.bus.emit('purchase', { shop: key, b: spot.b || null, total, items: got });
          for (const e of big) HC.bus.emit('purchaseBig', { name: prod(e.id).name, price: e.price, id: e.id });
          HC.stat('spentShopping', total); thank(spot);
        } });
      } }]);
    };
    draw();
  }
  shop.sell = function (spot) {
    const type = spot.shopType || spot.shop, T = HC.catalog.shopTypes[type];
    if (!T || !T.buys) { toast('They do not buy from customers here.'); return; }
    const body = h('div.col');
    const ctl = HC.ui.modal({ title: 'Sell to ' + (bname(spot.b) || T.name), sub: 'Offers depend on condition and what this kind of shop deals in', size: 'wide', body, buttons: [{ label: 'Done', cls: 'ghost' }] });
    const draw = () => {
      body.textContent = '';
      const sp = P(), yes = [], no = [];
      const scan = (list, where) => { for (const it of list) { const p = prod(it.id); if (!p) continue; const offer = HC.catalog.buyback(type, it.id, it.cond, { stolen: !!it.stolen }); (offer > 0 ? yes : no).push({ it, p, offer, where, clean: HC.catalog.buyback(type, it.id, it.cond) }); } };
      scan(sp.inv, 'bag'); scan(sp.storage || [], 'storage');
      if (!yes.length) body.appendChild(h('div.empty', 'Nothing you are carrying interests them.'));
      else body.appendChild(h('div.card', yes.sort((a, b) => b.offer - a.offer).map((x) => h('div.shop-line', [ico(x.it.id, 2), h('div.grow', [h('div.t.rar-' + x.p.rarity, x.p.name + (x.it.q > 1 ? ' ×' + x.it.q : '')), h('div.xs.mut', HC.catalog.fmtCond(x.it.cond) + (x.where === 'storage' ? ' · in storage, they collect' : '') + (HC.inv.isWorn(x.it.uid) ? ' · you are wearing this' : '') + (x.it.stolen ? ' · hot' : ''))]),
        h('span.num.pos', $(x.offer)), h('button.btn.sm.good', { onclick: () => {
          const pay = HC.catalog.sellTo(spot.shop || spot.key, type, x.it.id, x.it.cond, { stolen: !!x.it.stolen }); if (pay <= 0) { toast('They changed their mind.', 'bad'); draw(); return; }
          HC.inv.remove(x.it.uid, 1); HC.bank.earn(pay, { desc: 'Sold ' + x.p.name, cat: 'sale', to: 'cash' }); sfx('cash');
          HC.bus.emit('sold', { id: x.it.id, price: pay, stolen: !!x.it.stolen, shop: spot.shop || spot.key }); HC.stat('itemsSold'); draw();
        } }, 'Sell')]))));
      const refused = no.filter((x) => x.it.stolen && x.clean > 0);
      if (refused.length) body.appendChild(h('div.xs.mut', 'They will not touch ' + refused.length + ' of your items without a receipt. Someone less particular might.'));
      body.appendChild(h('div.row.sb', [h('span.mut', 'Cash on hand'), h('span.num', $(sp.cash, 'cents'))]));
    };
    draw(); return ctl;
  };
  HC.act.register = function (spot) {
    const bk = shop.basket().filter((e) => e.shop === spot.shop);
    if (bk.length) { checkout(spot); return; }
    const T = HC.catalog.shopTypes[spot.shopType];
    if (T && T.buys) shop.sell(spot);
    else toast('Your basket is empty. Take things off the shelves first.');
  };
  /* leaving with an unpaid basket */
  HC.bus.on('exit', (prev, bid) => {
    const bk = shop.basket(); if (!bk.length) return;
    const value = shop.basketTotal(), info = { shop: bk[0].shop, b: bid, items: bk.map((e) => ({ id: e.id, q: e.q, price: e.price })), value, take: (o) => shop.grantBasket(Object.assign({ stolen: true }, o || {})), drop: () => shop.clearBasket(true) };
    let handled = false;
    if (HC.crime && HC.crime.shoplift) { try { handled = HC.crime.shoplift(info) !== false; } catch (e) { console.error(e); } }
    if (shop.basket().length) { shop.clearBasket(true); if (!handled) toast('You left your basket by the door.'); }
  });
  HC.bus.on('enter', (m) => { const bk = shop.basket(); if (bk.length && m && bk[0].b && m.b !== bk[0].b) shop.clearBasket(true); });

  /* ---------- vending machines ---------- */
  HC.act.vend = function (spot) {
    const seed = HC.strHash('vend' + Math.round(spot.x) + ',' + Math.round(spot.y)), day = HC.time.day;
    let pool = HC.catalog.pool('convenience', 2).filter((p) => (p.shelf === 'snacks' || p.shelf === 'drinks') && p.eat && p.price < 6);
    if (pool.length < 9) pool = pool.concat(Object.values(HC.data.products).filter((p) => p.eat && p.price < 4 && pool.indexOf(p) < 0)).slice(0, 30);
    pool.sort((a, b) => HC.hash(seed, HC.strHash(a.id), 1) - HC.hash(seed, HC.strHash(b.id), 1));
    const cpi = (HC.econ && HC.econ.cpi) || 1;
    const slots = pool.slice(0, 9).map((p, i) => ({ p, code: 'ABC'[Math.floor(i / 3)] + (1 + (i % 3)), price: Math.max(1, Math.round(p.price * cpi * 1.35 * 4) / 4), out: HC.rand01(seed, i, day) < 0.12 }));
    let sel = null;
    const lcd = h('div.lcd', 'SELECT ITEM'), tray = h('div.tray'), grid = h('div.slots');
    const say = (t) => { lcd.textContent = t; };
    const draw = () => { grid.textContent = ''; for (const s of slots) grid.appendChild(h('button.shop-vslot' + (sel === s ? '.on' : ''), { style: s.out ? { opacity: 0.35 } : null, onclick: () => { sel = s; say(s.out ? s.code + '  SOLD OUT' : s.code + '  ' + s.p.name.toUpperCase().slice(0, 22) + '\n' + $(s.price, 'cents')); sfx('click'); draw(); } }, [ico(s.p.id, 2), h('span.c', s.code), h('span.p', s.out ? '—' : $(s.price, 'cents'))])); };
    const vend = () => {
      if (!sel || sel.out) { say('SELECT ITEM'); sfx('error'); return; }
      if (HC.inv.free() <= 0 && !HC.inv.has(sel.p.id)) { say('TRAY FULL?\nNO: YOUR POCKETS'); sfx('error'); return; }
      const opts = HC.bank.options(sel.price).filter((x) => x.kind !== 'credit' && x.ok);
      if (!opts.length) { say('INSERT ' + $(sel.price, 'cents') + '\nNO CREDIT'); sfx('error'); return; }
      const r = HC.bank.pay(sel.price, { desc: 'Vending machine — ' + sel.p.name, cat: 'food', method: opts[0].id });
      if (!r.ok) { say('PAYMENT DECLINED'); sfx('error'); return; }
      sfx('coin'); HC.inv.add(sel.p.id, 1, { silent: true });
      tray.textContent = ''; tray.classList.remove('drop'); void tray.offsetWidth; tray.classList.add('drop'); tray.appendChild(ico(sel.p.id, 2));
      setTimeout(() => sfx('buy'), 280);
      say('THANK YOU\n' + (r.method === 'cash' ? 'CASH' : 'DEBIT') + ' ' + $(sel.price, 'cents')); HC.bus.emit('purchase', { shop: 'vend', b: null, total: sel.price, items: [{ id: sel.p.id, q: 1, price: sel.price }] });
    };
    HC.ui.modal({ title: 'Vending machine', sub: 'Cash or debit only', body: h('div.shop-vend', [grid, h('div.pad', [lcd, h('button.btn.pri', { onclick: vend }, 'Vend'), h('div.xs.mut', 'Cash ' + $(P().cash, 'cents')), tray])]), buttons: [{ label: 'Walk away', cls: 'ghost' }] });
    draw();
  };

  /* ---------- menus: counters, bars, tables, carts ---------- */
  const BOOZE = /lager|ale\b|stout|ipa|pilsner|wine|whisk|bourbon|cocktail|martini|fashioned|negroni|spritz|beer|shot\b|rum\b|gin\b|vodka|champagne|sake|soju|margarita|mojito|pint|mezcal|tequila|prosecco|sour\b/i;
  shop.isAlcohol = (p) => !!p && (p.tags.indexOf('alcohol') >= 0 || p.shelf === 'alcohol' || (p.cat === 'drink' && (BOOZE.test(p.name) || (p.eat && p.eat.energy < 0 && p.eat.stress <= -6))));
  function tipsy(n) {
    const sp = P(); sp.tipsy = Math.max(0, (sp.tipsy || 0) + n);
    if (sp.tipsy >= 3 && !shop._slow) { shop._slow = true; HC.player.speedMul *= 0.85; toast('The room has a slight lean to it. You are tipsy.'); }
    else if (sp.tipsy < 3 && shop._slow) { shop._slow = false; HC.player.speedMul /= 0.85; }
    HC.bus.emit('tipsy', sp.tipsy);
  }
  HC.bus.on('hour', () => { if (HC.state && P().tipsy > 0) tipsy(-1); });
  HC.bus.on('start', () => { shop._slow = false; if (HC.state && P().tipsy >= 3) tipsy(0); });

  function venueOf(spot) { const def = spot.b ? HC.data.buildings[spot.b] : null; return { b: spot.b || null, def, tier: def ? def.tier || 2 : 1, name: def ? def.name : spot.label || 'Street food', serve: spot.t === 'table' ? 'table' : spot.t === 'vendor' ? 'cart' : spot.serve || (def && def.serve) || 'counter', menu: spot.menu }; }
  /* poverty has a door policy */
  function turnedAway(v, spot) {
    if (!v.def) return false;
    const n = P().needs, pr = HC.player.prestige();
    if (v.tier >= 5 && (spot.t === 'table' || v.def.menu === 'finedining' || v.def.menu === 'steakhouse') && pr < 35) {
      HC.ui.alert(v.name, '<p>The maître d\' looks you over, slowly, shoes first.</p><p><i>“I am afraid we are fully committed this evening. Perhaps… another establishment.”</i></p><p class="sm mut">Dress the part: this room expects a prestige of 35 or more. Yours is ' + Math.round(pr) + '.</p>');
      HC.bus.emit('turnedAway', v.b); return true;
    }
    if (v.tier >= 3 && v.serve !== 'cart' && n.hygiene < 12) { toast('The host wrinkles their nose. “Maybe freshen up first?”', 'bad'); HC.bus.emit('turnedAway', v.b); return true; }
    return false;
  }
  function seatFor(spot) {
    const m = HC.world.cur; if (!m || !m.seats || !m.seats.length) return null;
    let cands = spot.tbl ? m.seats.filter((s) => s.tbl === spot.tbl) : m.seats;
    if (!cands.length) cands = m.seats;
    let occupied = []; try { occupied = HC.npc && HC.npc.near ? HC.npc.near(spot.x, spot.y, 400) : []; } catch (e) { occupied = []; }
    const free = cands.filter((s) => !occupied.some((a) => Math.abs(a.x - s.x) < 7 && Math.abs(a.y - s.y) < 7));
    const list = free.length ? free : cands; let best = null, bd = 1e9;
    for (const s of list) { const d = Math.hypot(s.x - spot.x, s.y - spot.y); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  function staffIds(b) { try { const st = HC.npc && HC.npc.staffOf ? HC.npc.staffOf(b) : []; return (st || []).map((r) => r.id); } catch (e) { return []; } }

  /* consume an order right now. items: [{p, q}] */
  function consume(items, v, here, done) {
    const fine = here && v.serve === 'table' && v.tier >= 4, ft = here ? v.tier : 0;
    let mins = 0, drinks = 0;
    for (const { p, q } of items) mins += (p.eat.mins || 8) * q;
    mins = Math.round(HC.clamp(mins * (here && v.serve === 'table' ? 1.3 : 0.8), 3, 150));
    const apply = () => {
      for (const { p, q } of items) for (let i = 0; i < q; i++) {
        const e = Object.assign({}, p.eat);
        if (fine) { e.fun = (e.fun || 0) * 1.5; e.stress = (e.stress || 0) * 1.5; }
        HC.player.applyEffects(e); if (shop.isAlcohol(p)) drinks++;
        HC.bus.emit('ate', p, { b: v.b, tier: v.tier, serve: v.serve, name: v.name });
      }
      if (ft) { HC.player.need('fun', 1.5 * ft); HC.player.need('stress', -ft); }
      if (drinks) tipsy(drinks);
      HC.stat('meals'); if (fine) HC.stat('fineMeals');
    };
    const body = h('div.shop-eating', [h('div.plate', items.slice(0, 4).map((x) => ico(x.p.id, 3))), h('div.sm.mut', here ? (v.serve === 'bar' ? 'Drinking at ' : 'Eating at ') + v.name + '…' : 'Eating…'), h('div.bar.good', { style: { width: '220px' } }, h('i', { style: { width: '0%', transition: 'width 1.1s linear' } }))]);
    const ctl = HC.ui.modal({ title: items.length === 1 ? items[0].p.name : 'Your order', closable: false, body, buttons: [] });
    setTimeout(() => { const bar = body.querySelector('.bar i'); if (bar) bar.style.width = '100%'; }, 30);
    sfx(items.every((x) => x.p.cat === 'drink') ? 'drink' : 'eat');
    setTimeout(() => {
      HC.time.skip(mins); apply(); ctl.close();
      const n = P().needs; toast((drinks && items.length === drinks ? 'Cheers. ' : 'That hit the spot. ') + 'Hunger ' + Math.round(n.hunger) + ' · Mood ' + Math.round(HC.player.mood()), 'good');
      done && done(mins);
    }, 1200);
  }
  function tipPrompt(v, sub, cb) {
    const opts = [0, 10, 15, 20].map((pc) => ({ label: pc ? pc + '%  ·  ' + $(r2(sub * pc / 100), 'cents') : 'No tip', sub: pc === 0 ? 'They will remember.' : pc >= 20 ? 'Generous — staff warm to you.' : pc === 15 ? 'The done thing.' : 'A little something.', onPick: () => {
      const tip = r2(sub * pc / 100);
      if (tip > 0) { const r = HC.bank.pay(tip, { desc: 'Tip — ' + v.name, cat: 'food', method: 'auto' }); if (!r.ok) { toast('You pat your pockets. No tip tonight.', 'bad'); cb && cb(0); return; } }
      const d = pc >= 20 ? 3 : pc === 15 ? 2 : pc === 10 ? 1 : -1.5;
      if (HC.npc && HC.npc.addRel) for (const id of staffIds(v.b).slice(0, 3)) { try { HC.npc.addRel(id, d, 'tip'); } catch (e) { /* ignore */ } }
      HC.stat('tips', tip); cb && cb(tip);
    } }));
    HC.ui.choose('Leave a tip?', opts, { sub: v.name + ' · bill ' + $(sub, 'cents'), closable: false });
  }

  shop.menu = function (spot, o) {
    o = o || {}; const v = venueOf(spot);
    if (turnedAway(v, spot)) return null;
    const ids = HC.catalog.menu(spot.menu).filter((id) => prod(id) && prod(id).eat);
    if (!ids.length) { toast('The kitchen is closed.'); return null; }
    const cpi = (HC.econ && HC.econ.cpi) || 1, markup = v.serve === 'cart' ? 1 : 1 + Math.max(0, v.tier - 2) * 0.06;
    const priceOf = (p) => { const x = p.price * cpi * markup; return x < 20 ? Math.round(x * 20) / 20 : Math.round(x); };
    const order = {};
    const grid = h('div.shop-menu'), side = h('div.shop-detail');
    const titles = { table: 'Table service', bar: 'At the bar', cart: v.name, counter: 'Order at the counter' };
    const ctl = HC.ui.modal({ title: v.serve === 'cart' ? v.name : v.name, sub: titles[v.serve] + (v.tier >= 4 ? ' · ' + '★'.repeat(v.tier - 2) : ''), size: 'xl', cls: 'shop-modal', body: h('div.shop-wrap', [grid, side]), buttons: [] });
    let hover = null;
    const count = () => Object.values(order).reduce((s, q) => s + q, 0);
    const sub = () => r2(Object.keys(order).reduce((s, id) => s + priceOf(prod(id)) * order[id], 0));
    const place = (here) => {
      const items = Object.keys(order).map((id) => ({ p: prod(id), q: order[id] })); if (!items.length) return;
      const s = sub(), tax = r2(s * shop.TAX), total = r2(s + tax);
      if (!here) { const need = items.filter((x) => !HC.inv.has(x.p.id)).length; if (HC.inv.free() < need) { toast('No room to carry that. Eat here or free up your bag.', 'bad'); return; } }
      const lines = items.map((x) => ({ name: x.p.name, price: priceOf(x.p), q: x.q })).concat([{ name: 'Sales tax (6%)', price: tax, q: 1 }]);
      ctl.close();
      shop.quickPay(total, { title: v.name, desc: v.name, cat: 'food', lines, onPaid: () => {
        HC.stat('spentFood', total); HC.bus.emit('purchase', { shop: 'food:' + (v.b || spot.menu), b: v.b, total, items: items.map((x) => ({ id: x.p.id, q: x.q, price: priceOf(x.p) })) });
        if (!here) { for (const x of items) HC.inv.add(x.p.id, x.q, { silent: true }); toast('Bagged to go: ' + items.map((x) => (x.q > 1 ? x.q + ' × ' : '') + x.p.name).join(', ') + '.', 'money'); return; }
        const seat = v.serve === 'cart' ? null : seatFor(spot);
        if (seat) { const sp = P(); sp.x = seat.x; sp.y = seat.y; sp.dir = seat.dir; HC.player.pose = { k: 'sit' }; HC.render.snap = true; }
        if (v.serve === 'table') { let line = ''; try { line = HC.text.pick('bark.server'); } catch (e) { line = ''; } if (line) toast('“' + line + '”'); }
        consume(items, v, true, () => { if (v.serve === 'table' || v.serve === 'bar') tipPrompt(v, s); });
      } });
    };
    function drawSide() {
      side.textContent = '';
      const p = hover && prod(hover);
      if (p) { side.appendChild(h('div.shop-hero', ico(p.id, 5))); side.appendChild(h('div.h2', p.name)); if (p.desc) side.appendChild(h('div.shop-desc', p.desc)); side.appendChild(shop.eatEffects(p, v.serve === 'table' && v.tier >= 4 ? 1 : 1)); side.appendChild(h('div.xs.mut', 'About ' + (p.eat.mins || 8) + ' min' + (shop.isAlcohol(p) ? ' · alcoholic' : ''))); }
      else side.appendChild(h('div.shop-desc', v.serve === 'table' ? 'Take your time. Sitting down to a proper meal does more for your mood than eating on the kerb.' : v.serve === 'bar' ? 'A drink takes the edge off. Several take the floor with it.' : 'Tap a dish to add it to your order.'));
      side.appendChild(h('div.sep'));
      const keys = Object.keys(order);
      if (!keys.length) side.appendChild(h('div.sm.mut', 'Nothing ordered yet.'));
      for (const id of keys) { const q = prod(id); side.appendChild(h('div.shop-line', [h('div.grow', [h('div.t', q.name)]), h('div.shop-qty', [h('button', { onclick: () => { order[id]--; if (order[id] <= 0) delete order[id]; draw(); } }, '−'), h('span', String(order[id])), h('button', { onclick: () => { if (order[id] < 9) order[id]++; draw(); } }, '+')]), h('span.num.sm', $(priceOf(q) * order[id], 'cents'))])); }
      if (keys.length) { const s = sub(), tax = r2(s * shop.TAX); side.appendChild(h('div', [h('div.shop-tot', [h('span.mut', 'Tax 6%'), h('span', $(tax, 'cents'))]), h('div.shop-tot.big', [h('span', 'Total'), h('span', $(s + tax, 'cents'))])])); }
      const n = P().needs; side.appendChild(h('div.xs.mut', 'You: hunger ' + Math.round(n.hunger) + ' · energy ' + Math.round(n.energy) + (P().tipsy ? ' · tipsy ' + P().tipsy : '')));
      const here = v.serve === 'cart' ? 'Eat now' : v.serve === 'bar' ? 'Have it here' : v.serve === 'table' ? 'Order' : 'Eat here', away = v.serve === 'table' ? 'Box it to go' : v.serve === 'cart' ? 'Take away' : 'To go';
      ctl.setButtons([{ label: 'Leave', cls: 'ghost' }, { label: away, keep: true, disabled: !keys.length, onClick: () => place(false) }, { label: here + (keys.length ? ' · ' + $(sub() * (1 + shop.TAX), 'cents') : ''), cls: 'pri', keep: true, disabled: !keys.length, onClick: () => place(true) }]);
    }
    function draw() {
      grid.textContent = '';
      const food = ids.filter((id) => prod(id).cat !== 'drink'), drink = ids.filter((id) => prod(id).cat === 'drink');
      for (const id of (v.serve === 'bar' ? drink.concat(food) : food.concat(drink))) {
        const p = prod(id);
        grid.appendChild(h('button.shop-dish' + (order[id] ? '.on' : ''), { onmouseenter: () => { if (hover !== id) { hover = id; drawSide(); } }, onclick: () => { order[id] = Math.min(9, (order[id] || 0) + 1); hover = id; sfx('click'); draw(); } }, [h('div.ic', ico(id, 2)), h('div', [h('div.row.sb', [h('span.n', p.name), h('span.shop-price', $(priceOf(p), 'cents'))]), miniFx(p)]), order[id] ? h('span.q', String(order[id])) : null]));
      }
      drawSide();
    }
    draw(); return ctl;
  };
  shop.statLines = statLines; shop.icon = ico; shop.miniFx = miniFx; shop.brandName = brandName;
  HC.act.order = (spot) => shop.menu(spot);
  HC.act.table = (spot) => shop.menu(spot);
  HC.act.vendor = (spot) => shop.menu(spot);
})();
