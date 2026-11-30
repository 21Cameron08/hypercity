/* HYPERCITY — business ownership. Existing businesses in the city come up for sale; the player buys them
   (licence from City Hall, cash or a business loan), then sets prices, wages, staffing, stock policy and
   marketing. A daily simulation turns foot traffic, the economy, reputation and those settings into profit.

   state.biz = { owned:{bid:{since, price, stockLvl 0..1, auto, priceIdx, wageIdx, marketing, upgrades:{}, staff:[{id,name,skill,ask}],
                             manager, rep, hist:[{day, rev, cogs, wages, other, profit, customers}], alerts:[], cogsDue}},
                 listings:[{bid, ask}], week, licence }
   HC.business: owns(bid) list() value(bid) model(bid) buy(bid) sell(bid) ownerPanel(bid) set(bid, key, val) hire/fire/order/upgrade
   Bus: 'businessBought'({b, price})  'businessSold'({b, price})  'bizDay'({b, profit})                                   */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, clamp = HC.clamp;
  const B = (HC.business = {});
  const S = () => HC.state.biz;
  const nm = (rng) => { try { const n = HC.text.name(rng); return (n && n.full) || String(n); } catch (e) { return 'New hire'; } };

  /* per kind: customers per tile of frontage, basket, cost-of-goods share, sector, staff per tile, valuation multiple, best price */
  const K = {
    shop: { base: 9, basket: 22, cogs: 0.62, sector: 'Retail', staff: 0.34, mult: 2.4, best: 1.05, label: 'Shop' },
    food: { base: 12, basket: 12, cogs: 0.36, sector: 'food', staff: 0.45, mult: 2.2, best: 1.08, label: 'Restaurant' },
    club: { base: 15, basket: 30, cogs: 0.28, sector: 'nightlife', staff: 0.6, mult: 2.6, best: 1.15, label: 'Nightclub' },
    garage: { base: 2.4, basket: 260, cogs: 0.46, sector: 'Automotive', staff: 0.35, mult: 2.4, best: 1.05, label: 'Auto repair' },
    dealer: { base: 0.32, basket: 21000, cogs: 0.9, sector: 'Automotive', staff: 0.3, mult: 3, best: 1.03, label: 'Dealership' },
    gas: { base: 16, basket: 24, cogs: 0.84, sector: 'Energy', staff: 0.3, mult: 2.6, best: 1.03, label: 'Fuel station' },
    laundromat: { base: 7, basket: 6, cogs: 0.22, sector: 'Retail', staff: 0.25, mult: 2.2, best: 1.1, label: 'Laundromat' },
    gym: { base: 8, basket: 9, cogs: 0.15, sector: 'Retail', staff: 0.3, mult: 2.4, best: 1.1, label: 'Gym' },
    barber: { base: 5, basket: 20, cogs: 0.12, sector: 'Retail', staff: 0.5, mult: 2, best: 1.1, label: 'Barber shop' },
    cinema: { base: 16, basket: 17, cogs: 0.42, sector: 'Entertainment', staff: 0.35, mult: 2.6, best: 1.08, label: 'Cinema' },
    arcade: { base: 14, basket: 8, cogs: 0.18, sector: 'Entertainment', staff: 0.3, mult: 2.4, best: 1.08, label: 'Arcade' },
    venue: { base: 12, basket: 30, cogs: 0.32, sector: 'nightlife', staff: 0.45, mult: 2.4, best: 1.12, label: 'Music venue' },
    hotel: { base: 2.6, basket: 150, cogs: 0.3, sector: 'Hospitality', staff: 0.5, mult: 3.2, best: 1.08, label: 'Hotel' },
    motel: { base: 2.2, basket: 45, cogs: 0.28, sector: 'Hospitality', staff: 0.25, mult: 2.6, best: 1.06, label: 'Motel' }
  };
  /* retail lines that sell few, expensive things: [basket, customer factor, best price] */
  const SHOP = { clothing_designer: [460, 0.16, 1.2], watches: [2600, 0.07, 1.22], jewelry: [420, 0.2, 1.15], furniture_lux: [2100, 0.09, 1.2], gallery: [5200, 0.035, 1.25], furniture_mid: [430, 0.3, 1.08], furniture_budget: [150, 0.6, 1.03], homegoods: [95, 0.6, 1.06], electronics: [230, 0.5, 1.05], electronics_vintage: [90, 0.6, 1.08], grocery: [27, 1.7, 1.03], intlgrocery: [24, 1.6, 1.03], convenience: [9, 1.6, 1.06], discount: [15, 1.6, 1.02], shoes: [150, 0.5, 1.12], clothing_mid: [85, 0.6, 1.08], clothing_street: [70, 0.7, 1.1], clothing_import: [55, 0.7, 1.08], weapons: [240, 0.25, 1.08], collectibles: [60, 0.6, 1.12], pawn: [80, 0.5, 1.05], liquor: [24, 1.1, 1.05] };
  const DEALER = { exotic: [260000, 0.12, 1.06], used: [5200, 1.1, 1.04], moto: [2600, 1, 1.05], new: [23000, 1, 1.03] };
  const TB = [0, 0.75, 1, 1.45, 2.3, 3.6], TC = [0, 1.15, 1, 0.88, 0.7, 0.52];
  /* minority stakes: share of a big operation's simulated profit, no controls */
  const STAKES = { casino: { share: 0.1, daily: 450000, sector: 'nightlife', ask: 7.5e6, name: 'The Gilded Heron (10% stake)' }, longhaul: { share: 0.25, daily: 80000, sector: 'Manufacturing', ask: 3.4e6, name: 'Longhaul Logistics (25% stake)' }, spiretower: { share: 0.25, daily: 132000, sector: 'Real Estate', ask: 5.6e6, name: 'Spire Realty Group (25% stake)' } };
  const UPG = { fitout: { name: 'Refit the interior', cost: 0.06, cust: 0.1, rep: 6 }, equip: { name: 'Better equipment', cost: 0.035, cust: 0.06, rep: 3 }, hours: { name: 'Extended hours', cost: 0.02, cust: 0.09, rep: 0 }, delivery: { name: 'Delivery partner', cost: 0.015, cust: 0.07, rep: 1 }, signage: { name: 'New signage', cost: 0.01, cust: 0.04, rep: 2 } };
  B.UPGRADES = UPG; B.KINDS = K;

  B.eligible = (def) => !!def && (!!K[def.kind] || !!STAKES[def.id]) && !(def.kind === 'shop' && def.shop === 'pharmacy' && def.id !== 'harmony');
  function model(bid) {
    const def = D.buildings[bid]; if (!def) return null;
    if (STAKES[bid]) return { def, stake: STAKES[bid], k: { sector: STAKES[bid].sector, label: 'Stake', mult: 3 }, name: STAKES[bid].name };
    const k = K[def.kind]; if (!k) return null;
    let basket = k.basket, cf = 1, best = k.best;
    if (def.kind === 'shop' && SHOP[def.shop]) { basket = SHOP[def.shop][0]; cf = SHOP[def.shop][1]; best = SHOP[def.shop][2]; }
    else if (def.kind === 'dealer') { const d = DEALER[def.dealer] || DEALER.new; basket = d[0]; cf = d[1]; best = d[2]; }
    else if (def.kind === 'hotel' || def.kind === 'motel') basket = def.rate || basket;
    else if (def.fee && (def.kind === 'gym' || def.kind === 'barber' || def.kind === 'cinema' || def.kind === 'venue' || def.kind === 'laundromat')) basket = def.fee + (def.kind === 'venue' || def.kind === 'cinema' ? 9 : 0);
    else if (def.kind === 'food' && def.serve === 'bar') basket = 19;
    const tier = def.tier || 2, lux = tier >= 4;
    if (!(def.kind === 'shop' && SHOP[def.shop]) && def.kind !== 'dealer' && def.kind !== 'hotel' && def.kind !== 'motel') { basket *= TB[tier]; cf *= TC[tier]; }
    const dn = D.districts[def.district || 'oldtown'], foot = 0.35 + dn.foot * 0.75;
    const sector = def.kind === 'food' ? (def.serve === 'bar' ? 'nightlife' : 'food') : lux && def.kind === 'shop' ? 'luxury' : def.shop === 'discount' ? 'discount' : k.sector;
    const cap = 4.5 * k.base * def.w * foot * cf * (def.kind === 'hotel' ? def.f / 4 : 1);
    return { def, k, basket, cap, best, el: best / (best - k.cogs), sector, need: Math.max(1, Math.round(k.staff * def.w * 1.6 * (lux ? 1.2 : 1))), franchise: !!def.corp, royalty: def.corp ? 0.06 : 0, lux, name: def.name,
      premises: Math.round(def.w * def.d * 2600 * dn.propValue * (0.5 + def.f * 0.12)) };
  }
  B.model = model;
  const cpi = () => (HC.econ && HC.econ.cpi) || 1, wl = () => (HC.econ && HC.econ.wages) || 1;
  const propIdx = (def) => (HC.econ && HC.econ.prop && HC.econ.prop[def.district]) || 1;
  const WAGE = 118;                                                    // one staff-day at wage index 1
  function fixedCost(m) { return m.premises * propIdx(m.def) * 0.00016 + 14 * m.def.w * cpi(); }
  /* expected steady-state daily profit at sensible settings (used for valuation and the pricing preview) */
  function expected(m, o) {
    if (m.stake) return m.stake.daily * m.stake.share;
    o = o || {}; const p = o.priceIdx || 1, rep = o.rep == null ? 58 : o.rep;
    const cust = Math.min(m.cap * 1.6, m.cap * (0.45 + rep / 100 * 0.9) * Math.pow(p / 1, -m.el) * (o.mk || 1));
    const rev = cust * m.basket * p, cogs = cust * m.basket * m.k.cogs * cpi();
    return rev - cogs - rev * m.royalty - m.need * WAGE * wl() - fixedCost(m);
  }
  B.expected = (bid, o) => { const m = model(bid); return m ? expected(m, o) : 0; };
  B.value = function (bid) {
    const m = model(bid); if (!m) return 0; if (m.stake) return Math.round(m.stake.ask * (0.7 + 0.3 * ((HC.econ && HC.econ.confidence) || 0.55) / 0.55) / 1000) * 1000;
    const o = S() && S().owned[bid], rep = o ? o.rep : 58;
    const ann = Math.max(0, expected(m, { rep })) * 112, up = o ? Object.keys(o.upgrades).length : 0;
    const v = (ann * m.k.mult * 0.75 * (1 + up * 0.05) + m.premises * propIdx(m.def)) * (m.franchise ? 0.82 : 1);
    return Math.max(30000, Math.round(v / 500) * 500);
  };
  B.owns = (bid) => !!(HC.state && S() && S().owned[bid]);
  B.list = () => Object.keys(S().owned);
  B.get = (bid) => S().owned[bid];

  HC.reg({
    id: 'business',
    newGame(st) { st.biz = { owned: {}, listings: [], week: -1, licence: false }; },
    onLoad(st) {
      if (!st.biz) st.biz = { owned: {}, listings: [], week: -1, licence: false };
      if (HC.finance) HC.finance.assets.push({ id: 'business', label: 'Businesses', value: () => B.list().reduce((n, b) => n + B.value(b), 0) });
      if (st.biz.week !== HC.time.week || !st.biz.listings.length) refreshListings();
    }
  });

  /* ---------- the market ---------- */
  function refreshListings() {
    const st = S(), rng = HC.RNG((HC.state.seed ^ (HC.time.week + 3) * 7919) >>> 0), rec = HC.econ && /recession/.test(String(HC.econ.phase));
    const pool = Object.keys(D.buildings).filter((id) => B.eligible(D.buildings[id]) && !st.owned[id] && D.buildings[id].district);
    rng.shuffle(pool);
    /* always a couple of small, reachable ones first */
    pool.sort((a, b) => (STAKES[a] ? 1 : 0) - (STAKES[b] ? 1 : 0));
    const cheap = pool.filter((id) => !STAKES[id] && B.value(id) < 400000).slice(0, 4), rest = pool.filter((id) => !cheap.includes(id));
    const n = (rec ? 12 : 9) - cheap.length;
    st.listings = cheap.concat(rest.slice(0, n)).map((bid) => ({ bid, ask: Math.round(B.value(bid) * (rec ? 0.78 : 0.95) * (1 + rng.f() * 0.22) / 500) * 500, why: rng.pick(['Owner retiring', 'Owner relocating', 'Partnership dissolved', 'Estate sale', 'Founder cashing out', 'Parent company trimming', 'Family moving on']) }));
    st.week = HC.time.week;
  }
  B.listings = () => S().listings.filter((l) => !S().owned[l.bid]);
  HC.bus.on('week', () => { refreshListings(); for (const bid of B.list()) { const o = S().owned[bid]; o.weekProfit = 0; } });

  /* licence desk at City Hall */
  HC.svc = HC.svc || {};
  HC.svc.city_permits = function () {
    const st = S(), fee = Math.round(350 * cpi());
    if (st.licence) return HC.ui.alert('Licences & permits', 'Your Port Verity business licence is on file.<br><span class="mut sm">Listings are on the Ledgerline app.</span>');
    if (HC.crime && HC.crime.violent && HC.crime.violent()) return HC.ui.alert('Licences & permits', 'Application refused: the city does not license applicants with a violent record.');
    HC.ui.confirm('Business licence', 'A general business licence lets you own and operate a business in Port Verity.<br>Fee: <b>' + HC.money(fee) + '</b>', () => {
      const r = HC.bank.pay(fee, { desc: 'Business licence — City Hall', cat: 'business' });
      if (!r.ok) return HC.ui.toast('You cannot cover the fee.', 'bad');
      st.licence = true; HC.ui.toast('Licence granted. Ledgerline lists what is for sale.', 'good');
    }, 'Pay the fee');
  };

  function seedStaff(bid, n) {
    const out = []; let res = [];
    try { res = (HC.npc && HC.npc.staffOf && HC.npc.staffOf(bid)) || []; } catch (e) { res = []; }
    for (let i = 0; i < n; i++) { const r = res[i]; out.push({ id: r ? r.id : null, name: r ? r.name : nm(), skill: 0.6 + Math.random() * 0.3, ask: 1 }); }
    return out;
  }
  B.buy = function (bid) {
    const st = S(), l = st.listings.find((x) => x.bid === bid), m = model(bid); if (!l || !m || st.owned[bid]) return;
    if (!st.licence) return HC.ui.alert('Licence needed', 'You need a business licence first. See <b>Licences & permits</b> at City Hall in Crown Exchange.');
    HC.bank.checkoutUI({
      title: 'Acquire — ' + m.name, cat: 'business', lines: [{ name: m.name, price: l.ask, q: 1 }, { name: 'Legal + transfer (1.5%)', price: Math.round(l.ask * 0.015), q: 1 }], total: Math.round(l.ask * 1.015),
      allowFinance: { kind: 'business', collateral: { type: 'business', id: bid, value: l.ask }, minDown: 0.3 },
      onPaid: () => {
        st.owned[bid] = { since: HC.time.day, price: l.ask, stockLvl: 1, auto: true, priceIdx: 1, wageIdx: 1, marketing: 0, upgrades: {}, staff: m.stake ? [] : seedStaff(bid, m.need), manager: false, rep: 55 + Math.random() * 10, hist: [], alerts: [], weekProfit: 0 };
        st.listings = st.listings.filter((x) => x.bid !== bid);
        HC.ui.toast(m.name + ' is yours.', 'good'); HC.audio && HC.audio.sfx('levelup'); HC.stat('businesses');
        HC.bus.emit('businessBought', { b: bid, price: l.ask, name: m.name });
      }
    });
  };
  B.sell = function (bid) {
    const st = S(); if (!st.owned[bid]) return; const m = model(bid), gross = Math.round(B.value(bid) * 0.93);
    if (HC.bank.settleSale) HC.bank.settleSale('business', bid, gross); else HC.bank.earn(gross, { desc: 'Sale — ' + m.name, cat: 'sale', to: 'bank' });
    delete st.owned[bid]; HC.ui.toast('Sold ' + m.name + ' for ' + HC.money(gross) + '.', 'money'); HC.bus.emit('businessSold', { b: bid, price: gross });
  };
  HC.bus.on('repo', (r) => { if (r && r.type === 'business' && S().owned[r.id]) { delete S().owned[r.id]; HC.ui.toast('The bank has seized ' + D.buildings[r.id].name + '.', 'bad'); } });

  /* ---------- owner controls ---------- */
  B.set = function (bid, key, val) {
    const o = S().owned[bid], m = model(bid); if (!o) return;
    if (key === 'priceIdx') o.priceIdx = clamp(val, m.franchise ? 0.9 : 0.7, m.franchise ? 1.15 : 1.6);
    else if (key === 'wageIdx') o.wageIdx = clamp(val, 0.75, 1.6);
    else if (key === 'marketing') o.marketing = clamp(Math.round(val), 0, 2000);
    else if (key === 'auto') o.auto = !!val; else if (key === 'manager') o.manager = !!val;
  };
  B.candidates = function (bid) {
    const rng = HC.RNG((HC.state.seed ^ HC.strHash(bid) ^ HC.time.day * 31) >>> 0), out = []; let pool = [];
    try { pool = (HC.npc && HC.npc.unemployed && HC.npc.unemployed()) || []; } catch (e) { pool = []; }
    const have = new Set(S().owned[bid].staff.map((s) => s.id).filter(Boolean));
    for (let i = 0; i < 4; i++) { const r = pool.filter((p) => !have.has(p.id))[i]; const skill = 0.45 + rng.f() * 0.5; out.push({ id: r ? r.id : null, name: r ? r.name : nm(rng), skill, ask: Math.round((0.8 + skill * 0.45) * 100) / 100 }); }
    return out;
  };
  B.hire = function (bid, c) { const o = S().owned[bid]; if (!o || o.staff.length >= 40) return; o.staff.push({ id: c.id, name: c.name, skill: c.skill, ask: c.ask }); if (c.id && HC.npc && HC.npc.setJob) try { HC.npc.setJob(c.id, { b: bid, role: 'clerk', shift: [9, 17], days: [0, 1, 2, 3, 4] }); } catch (e) { /* optional */ } };
  B.fire = function (bid, i) { const o = S().owned[bid]; if (!o) return; const s = o.staff.splice(i, 1)[0]; if (s && s.id && HC.npc && HC.npc.setJob) try { HC.npc.setJob(s.id, null); } catch (e) { /* optional */ } o.rep = Math.max(0, o.rep - 1); };
  B.orderCost = function (bid) { const o = S().owned[bid], m = model(bid); return Math.round((1 - o.stockLvl) * m.cap * 5 * m.basket * m.k.cogs * cpi() * 0.96); };
  B.order = function (bid) { const o = S().owned[bid], c = B.orderCost(bid); if (c <= 0) return; const r = HC.bank.pay(c, { desc: 'Stock order — ' + D.buildings[bid].name, cat: 'business' }); if (!r.ok) return HC.ui.toast('You cannot cover the order.', 'bad'); o.stockLvl = 1; o.manualCogs = (o.manualCogs || 0) + c; HC.ui.toast('Shelves restocked.', 'good'); };
  B.upgradeCost = (bid, id) => Math.max(1500, Math.round(B.value(bid) * UPG[id].cost / 100) * 100);
  B.upgrade = function (bid, id) { const o = S().owned[bid]; if (!o || o.upgrades[id]) return; const c = B.upgradeCost(bid, id), r = HC.bank.pay(c, { desc: UPG[id].name + ' — ' + D.buildings[bid].name, cat: 'business' }); if (!r.ok) return HC.ui.toast('You cannot cover it.', 'bad'); o.upgrades[id] = HC.time.day; o.rep = Math.min(100, o.rep + UPG[id].rep); HC.ui.toast(UPG[id].name + ' done.', 'good'); };
  B.ownerPanel = (bid) => HC.phone.open('biz', { view: 'biz', b: bid });

  /* ---------- daily simulation ---------- */
  function alert(o, bid, text, kind) { o.alerts.unshift({ day: HC.time.day, text }); if (o.alerts.length > 8) o.alerts.length = 8; HC.notify({ app: 'biz', title: D.buildings[bid].name, body: text, kind: kind || 'info' }); }
  function simDay(bid, day) {
    const o = S().owned[bid], m = model(bid); if (!o || !m) return;
    const dem = HC.econ ? HC.econ.demand(m.sector) : 1, conf = HC.econ ? HC.econ.confidence : 0.55, rnd = 0.9 + Math.random() * 0.2;
    let rec;
    if (m.stake) { const p = Math.round(m.stake.daily * m.stake.share * dem * (0.5 + conf * 0.9) * (0.6 + Math.random() * 0.8)); rec = { day, rev: Math.max(p, 0), cogs: 0, wages: 0, other: Math.max(-p, 0), profit: p, customers: 0 }; }
    else {
      const dow = (day - 1) % 7, weekend = dow >= 5, leisure = /food|nightlife|Entertainment|Hospitality|luxury/.test(m.sector);
      const wk = weekend ? (leisure ? 1.22 : m.def.district === 'downtown' ? 0.7 : 1.05) : dow === 4 && leisure ? 1.12 : 1;
      const wkind = HC.env ? HC.env.kind : 'clear', wx = wkind === 'storm' ? 0.72 : wkind === 'heavy' || wkind === 'snow' ? 0.85 : wkind === 'rain' ? 0.93 : 1;
      let buzz = 1; try { buzz = HC.events && HC.events.buzz ? HC.events.buzz(bid) : 1; } catch (e) { buzz = 1; }
      let closed = false; try { closed = !!(HC.events && HC.events.closed && HC.events.closed(bid)); } catch (e) { closed = false; }
      const nUp = Object.keys(o.upgrades).reduce((n, id) => n + (UPG[id] ? UPG[id].cust : 0), 0);
      const staffN = o.staff.length + (o.manager ? 0.5 : 0), cover = clamp(staffN / m.need, 0, 1.15), skill = o.staff.length ? o.staff.reduce((n, s) => n + s.skill, 0) / o.staff.length : 0.3;
      const morale = clamp(0.55 + (o.wageIdx - 0.8) * 0.9, 0.3, 1.1), quality = clamp(Math.min(1, cover) * (0.55 + skill * 0.5) * morale, 0, 1.05);
      const mk = 1 + 0.32 * (1 - Math.exp(-o.marketing / 160));
      let cust = m.cap * wk * wx * dem * (0.55 + conf * 0.82) * (0.45 + o.rep / 100 * 0.9) * Math.pow(o.priceIdx, -m.el) * Math.pow(Math.min(1, cover), 0.8) * mk * buzz * (1 + nUp) * rnd;
      cust = closed ? 0 : Math.min(cust, m.cap * 2.2);
      const stockDays = m.cap * 5, canSell = o.stockLvl * stockDays; if (cust > canSell) cust = canSell;
      const rev = cust * m.basket * o.priceIdx, sold = cust * m.basket * m.k.cogs * cpi();
      o.stockLvl = clamp(o.stockLvl - cust / stockDays, 0, 1);
      let cogs = 0; if (o.auto) { cogs = (1 - o.stockLvl) * stockDays * m.basket * m.k.cogs * cpi(); o.stockLvl = 1; } else { cogs = o.manualCogs || 0; o.manualCogs = 0; if (o.stockLvl < 0.15) alert(o, bid, 'Shelves are nearly empty. Order stock or switch on auto-restock.', 'bad'); }
      const wages = (o.staff.reduce((n, s) => n + s.ask, 0) * WAGE * wl() * o.wageIdx) + (o.manager ? 190 * wl() : 0);
      let other = fixedCost(m) + rev * m.royalty + o.marketing;
      /* incidents */
      const r = Math.random();
      if (r < 0.025) { const c = Math.round((200 + Math.random() * 900) * (1 + m.def.w / 6) * cpi()); other += c; alert(o, bid, 'Equipment failure: ' + HC.money(c) + ' in repairs.', 'bad'); }
      else if (r < 0.04 && quality < 0.6) { const c = Math.round(400 * cpi()); other += c; o.rep = Math.max(0, o.rep - 6); alert(o, bid, 'A city inspector wrote you up. Fine ' + HC.money(c) + ', and people talk.', 'bad'); }
      else if (r < 0.06) { const up = quality > 0.7; o.rep = clamp(o.rep + (up ? 7 : -7), 0, 100); alert(o, bid, up ? 'A glowing review is going round Loop.' : 'A bad review is going round Loop.', up ? 'good' : 'bad'); }
      /* staff leave when underpaid, unless a manager smooths it over */
      if (o.staff.length && o.wageIdx < 0.92 && Math.random() < (0.92 - o.wageIdx) * (o.manager ? 0.5 : 1.2)) { const i = Math.floor(Math.random() * o.staff.length), s = o.staff[i]; B.fire(bid, i); alert(o, bid, s.name + ' quit over pay.', 'bad'); }
      else if (o.manager && o.staff.length < m.need && Math.random() < 0.5) { const c = B.candidates(bid)[0]; B.hire(bid, c); }
      /* reputation drifts toward how good the place actually is, and resents gouging */
      const target = clamp(30 + quality * 62 - Math.max(0, o.priceIdx - m.best) * 55 + (o.stockLvl < 0.2 ? -12 : 0), 5, 98);
      o.rep += (target - o.rep) * 0.07;
      rec = { day, rev: Math.round(rev), cogs: Math.round(cogs), wages: Math.round(wages), other: Math.round(other), profit: Math.round(rev - cogs - wages - other), customers: Math.round(cust), sold: Math.round(sold) };
    }
    o.hist.push(rec); if (o.hist.length > 84) o.hist.shift();
    o.weekProfit = (o.weekProfit || 0) + rec.profit;
    const nm = D.buildings[bid].name;
    if (rec.profit > 0) HC.bank.earn(rec.profit, { desc: nm + ' — takings', cat: 'business', to: 'bank' });
    else if (rec.profit < 0) HC.bank.bill(-rec.profit, { desc: nm + ' — operating loss', cat: 'business' });
    HC.bus.emit('bizDay', { b: bid, profit: rec.profit });
  }
  HC.bus.on('day', (day) => { for (const bid of B.list()) { try { simDay(bid, day); } catch (e) { console.error('[biz]', bid, e); } } });

  /* manage from the shop floor: stand at the staff desk of a place you own */
  HC.interactors = HC.interactors || [];
  HC.interactors.push(function (map, px, py) {
    if (!map.interior || !map.b || !B.owns(map.b) || !map.spots) return null;
    const s = map.spots.find((x) => x.t === 'hire'); if (!s) return null;
    return { x: s.x, y: s.y, r: 18, prio: 8, label: 'Manage your business', verb: 'Manage', go: () => B.ownerPanel(map.b) };
  });
})();
