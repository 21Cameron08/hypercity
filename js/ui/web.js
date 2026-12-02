/* HYPERCITY — the internet. A browser for the computers in the game: home PCs, laptops, tablets and the
   library terminals. You type into Beacon, the city's search engine, either an address or what you are after.
   HC.web.open(url?)        state.web {hist:[urls], day, done:{adKey:1}}
   Sites (all read live game state):
     portverity.gov     City of Port Verity: notices, forecast, district figures, pay fines, your court record
     verityledger.com   The Verity Ledger: today's stories, markets, police blotter
     harborlist.pv      Harborlist classifieds: wanted ads that buy what you carry, second-hand goods,
                        private car listings, rooms to let                                                   */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, ui = HC.ui, h = HC.h, world = HC.world, $ = (n) => HC.money(n);
  const WEB = (HC.web = {}), P = () => HC.state.player, S = () => HC.state.web;
  const fresh = () => ({ hist: [], day: -1, done: {} });
  HC.reg({ id: 'web', newGame(st) { st.web = fresh(); }, onLoad(st) { st.web = Object.assign(fresh(), st.web || {}); } });

  let nav = null;                                   /* set while a browser window is open: go(url) */
  const go = (url) => nav && nav(url);
  const a = (text, url, cls) => h('a.wl' + (cls ? '.' + cls : ''), { onclick: (e) => { e.preventDefault(); go(url); } }, text);
  const el = (sel, kids) => h(sel, kids);
  const distOf = (bid) => { const b = world.city.bById[bid]; return b ? (D.districts[b.district] || {}).name || '' : ''; };
  const wayTo = (bid, label) => { const b = world.city.bById[bid]; if (!b) return; P().waypoint = { x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 8, label }; ui.toast('Waypoint set: ' + label, 'good'); };

  /* ================= portverity.gov ================= */
  function gov(path, re) {
    const C = HC.state.crime, top = el('div.gv-top', [el('div.gv-seal', 'PV'), el('div', [el('div.gv-name', 'City of Port Verity'), el('div.gv-sub', 'Official website of the City and Harbour Authority')])]);
    const bar = el('div.gv-nav', [a('Home', 'portverity.gov'), a('Pay a fine', 'portverity.gov/fines'), a('Districts', 'portverity.gov/districts'), a('Forecast', 'portverity.gov/forecast')]);
    const body = el('div.gv-body', []);
    if (path === 'fines') {
      body.appendChild(el('h2', 'Municipal Court — fines and records'));
      body.appendChild(el('p', 'Case file for ' + P().name + '. Paying online clears your balance at once; it does not remove entries from your record.'));
      const due = C.fines || 0;
      body.appendChild(el('div.gv-card', [el('div', [el('div.cap', 'Outstanding balance'), el('div.gv-big' + (due ? '.due' : ''), $(due))]),
        due ? h('button.btn.pri', { onclick: () => { const r = HC.bank.pay(due, { desc: 'Court fines (online)', cat: 'legal' }); if (r.ok) { C.fines = 0; ui.toast('Fines cleared. A receipt is on its way to nobody.', 'good'); HC.audio && HC.audio.sfx('cash'); re(); } else ui.toast('Payment declined. You need ' + $(due) + '.', 'bad'); } }, 'Pay ' + $(due) + ' now') : el('span.pill.good', 'Nothing owed')]));
      body.appendChild(el('h3', 'Record'));
      const rec = (C.record || []).slice().reverse();
      body.appendChild(rec.length ? el('table.gv-table', [el('tr', [el('th', 'Date'), el('th', 'Offence'), el('th', 'Value')])].concat(rec.slice(0, 14).map((r) => el('tr', [el('td', HC.time.date(Math.floor(r.t / 1440))), el('td', HC.cap(r.kind)), el('td', r.value ? $(r.value) : '—')])))) : el('p.gv-ok', 'No entries. The City thanks you for your continued good conduct.'));
      if (P().wanted) body.appendChild(el('p.gv-warn', 'Notice: the Police Bureau would like to speak with the holder of this file. Attending any precinct in person will speed matters up.'));
    } else if (path === 'districts') {
      body.appendChild(el('h2', 'District profiles'));
      body.appendChild(el('p', 'Figures from the Office of the City Assessor. Property index: 1.0 is the city average.'));
      body.appendChild(el('table.gv-table', [el('tr', [el('th', 'District'), el('th', 'Reported crime'), el('th', 'Property index'), el('th', '')])].concat(Object.values(D.districts).map((d) => el('tr', [el('td', [el('b', d.name), el('div.sm', d.kind)]), el('td', [el('div.gv-bar', h('i', { style: { width: Math.round(d.crime * 100) + '%', background: d.crime > 0.4 ? '#b3261e' : d.crime > 0.22 ? '#c98a12' : '#2e7d4f' } })), el('span.sm', d.crime > 0.4 ? 'High' : d.crime > 0.22 ? 'Moderate' : 'Low')]), el('td', '×' + d.propValue.toFixed(1)), el('td.sm', d.blurb || '')])))));
    } else if (path === 'forecast') {
      body.appendChild(el('h2', 'Harbour Authority forecast'));
      const W = HC.weather, f = W ? W.forecast(4) : [];
      body.appendChild(el('div.gv-fc', f.map((d, i) => el('div.gv-day', [el('b', i ? HC.time.date(d.day) : 'Today'), el('div.gv-big', d.hi + '°'), el('div.sm', 'Low ' + d.lo + '°'), el('div.sm', 'Morning: ' + W.name(d.am)), el('div.sm', 'Evening: ' + W.name(d.pm)), el('div.sm', 'Night: ' + W.name(d.night))]))));
      body.appendChild(el('p', 'Small craft should check with the harbourmaster. Everyone else should carry an umbrella.'));
    } else {
      body.appendChild(el('h2', 'Welcome to Port Verity'));
      body.appendChild(el('div.gv-tiles', [a('Pay a fine or view your record', 'portverity.gov/fines', 'gv-tile'), a('District crime and property figures', 'portverity.gov/districts', 'gv-tile'), a('Four-day harbour forecast', 'portverity.gov/forecast', 'gv-tile')]));
      body.appendChild(el('h3', 'Public notices'));
      const ev = HC.events ? HC.events.list() : [];
      body.appendChild(ev.length ? el('ul.gv-list', ev.map((e) => el('li', [el('b', e.name || HC.cap(e.k)), e.d ? ' — ' + ((D.districts[e.d] || {}).name || e.d) : '', el('span.sm', ' · until ' + HC.time.date(e.until))]))) : el('p', 'No notices are in force today.'));
      const C2 = HC.state.crime; if (C2.fines) body.appendChild(el('p.gv-warn', ['Our records show an unpaid balance of ' + $(C2.fines) + ' on your file. ', a('Pay it online.', 'portverity.gov/fines')]));
      body.appendChild(el('p.sm', 'City Hall is on Founders Plaza. Counter hours are 9 to 5, Monday to Friday, lunch permitting.'));
    }
    return { title: 'City of Port Verity', node: el('div.site.gov', [top, bar, body, el('div.gv-foot', '© City of Port Verity · Founded on fish, kept afloat by fees')]) };
  }

  /* ================= verityledger.com ================= */
  function ledger(path) {
    const news = (HC.state.news || []).filter((n) => n.head), W = HC.weather, M = HC.market, C = HC.state.crime, p = P();
    const head = el('div.lg-top', [el('div.lg-mast', 'The Verity Ledger'), el('div.lg-date', [HC.time.date(HC.time.day, true), ' · ', W ? W.name() + ', ' + HC.env.temp + '°' : '', ' · ', a('City', 'verityledger.com'), ' · ', a('Markets', 'verityledger.com/markets'), ' · ', a('Blotter', 'verityledger.com/blotter')])]);
    const body = el('div.lg-body', []);
    const blot = () => {
      const out = [], dn = world.cur.outdoor ? (D.districts[world.city.districtAt(p.x, p.y)] || {}).name : null;
      if (p.wanted) out.push('Police are seeking a person in connection with ' + ((C.pending || []).map((c) => c.kind).filter((v, i, r) => r.indexOf(v) === i).slice(0, 3).join(', ') || 'an incident') + (dn ? ' in ' + dn : '') + '. The public is advised not to approach.');
      for (const r of (C.record || []).slice(-5).reverse()) out.push(HC.time.date(Math.floor(r.t / 1440)) + ': a Port Verity resident was booked for ' + r.kind + (r.value ? ', value put at ' + $(r.value) : '') + '.');
      return out;
    };
    if (path === 'markets') {
      body.appendChild(el('h2', 'Markets'));
      if (M) { const mv = M.movers(5), row = (x) => el('tr', [el('td', el('b', x.tk)), el('td', (M.company(x.tk) || {}).name || ''), el('td.num', $(x.last)), el('td.num' + (x.chgPct >= 0 ? '.up' : '.dn'), (x.chgPct >= 0 ? '+' : '') + (x.chgPct * 100).toFixed(2) + '%')]);
        body.appendChild(el('p', 'The Verity Stock Exchange index stands at ' + M.price('VSE').toFixed(2) + '. The floor is ' + (M.isOpen() ? 'open.' : 'closed.')));
        body.appendChild(el('h3', 'Risers')); body.appendChild(el('table.lg-table', mv.up.map(row))); body.appendChild(el('h3', 'Fallers')); body.appendChild(el('table.lg-table', mv.down.map(row)));
        const biz = news.filter((n) => n.tk).slice(0, 5); if (biz.length) { body.appendChild(el('h3', 'Company news')); for (const n of biz) body.appendChild(el('div.lg-item', [el('b', n.head), n.body ? el('p', n.body) : null])); }
      }
    } else if (path === 'blotter') {
      body.appendChild(el('h2', 'Police blotter')); const b = blot();
      if (b.length) for (const t of b) body.appendChild(el('p.lg-blot', t)); else body.appendChild(el('p', 'A quiet week. The desk sergeant reports one missing bicycle, since found.'));
      body.appendChild(el('p.lg-blot', 'Detectives say they are monitoring an anonymous message board that regulars call the Undertow. Its address, undertow.pv, is not listed on Beacon, and the Bureau would prefer that it stayed that way.'));
    } else {
      if (!news.length) body.appendChild(el('div.lg-lead', [el('h1', 'Slow News Day Declared'), el('p', 'Nothing has happened in Port Verity yet today. Editors urge residents to do something.')]));
      else {
        body.appendChild(el('div.lg-lead', [el('div.lg-kick', 'Top story'), el('h1', news[0].head), news[0].body ? el('p', news[0].body) : null]));
        const side = el('div.lg-side', []), main = el('div.lg-main', news.slice(1, 9).map((n) => el('div.lg-item', [el('h3', n.head), n.body ? el('p', n.body) : null])));
        if (M) { const mv = M.movers(3); side.appendChild(el('div.lg-box', [el('div.lg-kick', 'Markets'), el('div', 'VSE ' + M.price('VSE').toFixed(2))].concat(mv.up.concat(mv.down).map((x) => el('div.row.sb', [el('span', x.tk), el('span' + (x.chgPct >= 0 ? '.up' : '.dn'), (x.chgPct >= 0 ? '+' : '') + (x.chgPct * 100).toFixed(1) + '%')]))).concat([a('More markets', 'verityledger.com/markets')]))); }
        const b = blot(); side.appendChild(el('div.lg-box', [el('div.lg-kick', 'Blotter'), el('p', b[0] || 'Nothing to report.'), a('Full blotter', 'verityledger.com/blotter')]));
        side.appendChild(el('div.lg-box', [el('div.lg-kick', 'Classifieds'), el('p', 'Selling a sofa? Looking for one?'), a('harborlist.pv', 'harborlist.pv')]));
        body.appendChild(el('div.lg-cols', [main, side]));
      }
    }
    return { title: 'The Verity Ledger', node: el('div.site.ledger', [head, body, el('div.lg-foot', 'Printed daily since the first herring. One dollar fifty at any newsstand; free here, for now.')]) };
  }

  /* ================= harborlist.pv ================= */
  const WANT_CATS = ['electronics', 'watch', 'tool', 'collectible', 'jewelry', 'shoes', 'book'], SELL_CATS = ['clothing', 'shoes', 'electronics', 'tool', 'watch', 'furniture', 'appliance', 'decor', 'accessory'];
  const WANT_COPY = ['Mine broke. Will pay cash today.', 'Gift for my brother. Must work.', 'Looking for one of these, good condition.', 'Paying over the odds because I am tired of looking.', 'Need it by the weekend. Can meet anywhere.', 'Lost mine on the 9 bus. Replacement wanted.'];
  const SELL_COPY = ['Moving out, must go.', 'Bought it, used it twice.', 'Unwanted gift.', 'Works fine. Upgraded.', 'From a smoke-free flat.', 'No timewasters. Cash on collection.', 'Ex-partner left it. Their loss.'];
  let adCache = null;
  function ads() {
    const day = HC.time.day; if (adCache && adCache.day === day) return adCache;
    const rng = HC.RNG((((HC.state.seed | 0) ^ (day * 104729 + 71)) >>> 0)), all = Object.values(D.products), N = D.names, nm = () => rng.pick(N.first[rng.chance(0.5) ? 'f' : 'm']) + ' ' + rng.pick(N.last)[0] + '.';
    const ok = (p) => !p.contraband && !p.limited && !p.weapon && !p.eat && p.cat !== 'contraband' && p.cat !== 'ammo';
    const wantPool = all.filter((p) => ok(p) && WANT_CATS.includes(p.cat) && p.price >= 15 && p.price <= 5000 && !p.stack), sellPool = all.filter((p) => ok(p) && SELL_CATS.includes(p.cat) && p.price >= 20 && p.price <= 8000 && !p.stack && !p.collect);
    const want = [], sell = [], dn = Object.values(D.districts);
    for (let i = 0; i < 6 && sellPool.length; i++) { const p = rng.pick(sellPool); if (sell.some((x) => x.id === p.id)) continue; const cond = 55 + Math.floor(rng.f() * 38), list = HC.catalog.listPrice(p.id); sell.push({ key: 's' + i, id: p.id, cond, price: Math.max(3, Math.round(list * (0.42 + rng.f() * 0.3) * (0.6 + cond / 250))), who: nm(), copy: rng.pick(SELL_COPY), dist: rng.pick(dn).name }); }
    for (let i = 0; i < 6 && wantPool.length; i++) { const p = rng.pick(wantPool); if (want.some((x) => x.id === p.id) || sell.some((x) => x.id === p.id)) continue; want.push({ key: 'w' + i, id: p.id, price: Math.max(5, Math.round(Math.min(HC.catalog.listPrice(p.id) * 0.95, Math.max(HC.catalog.listPrice(p.id) * (0.55 + rng.f() * 0.3), HC.catalog.value(p.id, 100) * 1.15)))), who: nm(), copy: rng.pick(WANT_COPY), dist: rng.pick(dn).name }); }
    return (adCache = { day, want, sell });
  }
  function hlist(path, re) {
    const s = S(); if (s.day !== HC.time.day) { s.day = HC.time.day; s.done = {}; }
    const A = ads(), prod = (id) => HC.inv.product(id);
    const top = el('div.hl-top', [a('harborlist', 'harborlist.pv', 'hl-logo'), el('span.sm', 'port verity · free classifieds · new every morning')]);
    const tabs = el('div.hl-nav', [['wanted', 'wanted'], ['for sale', 'forsale'], ['wheels', 'wheels'], ['rooms', 'rooms']].map((t) => a(t[0], 'harborlist.pv/' + t[1], path === t[1] ? 'on' : '')));
    const body = el('div.hl-body', []);
    const ad = (title, meta, copy, right) => el('div.hl-ad', [el('div.grow', [el('div.hl-t', title), el('div.sm', meta), copy ? el('div.hl-c', '"' + copy + '"') : null]), right]);
    if (path === 'forsale') {
      body.appendChild(el('p.sm', 'Second-hand, priced to go. You pay the seller in cash or by card and it is yours; furniture is delivered to your storage.'));
      for (const x of A.sell) { const pr = prod(x.id), gone = s.done[x.key];
        body.appendChild(ad(pr.name, HC.catalog.fmtCond(x.cond) + ' condition · new ' + $(HC.catalog.listPrice(x.id)) + ' · ' + x.who + ', ' + x.dist, x.copy, gone ? el('span.pill', 'Sold') : h('button.btn.sm.pri', { onclick: () => {
          if (!pr.furn && HC.inv.free() <= 0) return ui.toast('Your pockets are full.', 'bad');
          const r = HC.bank.pay(x.price, { desc: 'Harborlist — ' + pr.name, cat: 'shopping' }); if (!r.ok) return ui.toast('You cannot cover ' + $(x.price) + '.', 'bad');
          HC.inv.add(x.id, 1, { silent: true }); const L = (pr.furn ? P().storage : P().inv).filter((i) => i.id === x.id), it = L[L.length - 1] || (P().storage || []).filter((i) => i.id === x.id).pop(); if (it) it.cond = x.cond;
          s.done[x.key] = 1; HC.audio && HC.audio.sfx('buy'); ui.toast(x.who + ' hands it over. ' + pr.name + (pr.furn ? ' is in your storage.' : ' is yours.'), 'good'); re();
        } }, 'Buy ' + $(x.price)))); }
    } else if (path === 'wheels') {
      body.appendChild(el('p.sm', 'Private sellers. Listings mirror the car market on your phone, where you can arrange payment and delivery.'));
      const L = HC.traffic && HC.traffic.market ? HC.traffic.market() : [];
      for (const it of L) { const m = D.vehicles[it.model]; if (!m) continue; body.appendChild(ad(m.name, it.claim + ' · ' + it.seller + (it.dist ? ', ' + (it.dist.name || it.dist) : ''), null, el('div.right', [el('div.hl-p', it.sold ? 'Sold' : $(it.ask)), el('div.sm', 'new ' + $(m.price))]))); }
      if (!L.length) body.appendChild(el('p', 'Nothing with wheels today.'));
    } else if (path === 'rooms') {
      body.appendChild(el('p.sm', 'Cheapest first. Rent is weekly. Sign at the building; this page only tells you where to go.'));
      const RE = HC.realestate, L = RE ? RE.listings().map((id) => ({ id, p: D.properties[id], rent: RE.rentOf(id) })).filter((x) => x.rent > 0).sort((m, n) => m.rent - n.rent).slice(0, 12) : [];
      for (const x of L) body.appendChild(ad(x.p.name, (RE.KIND[x.p.layout] || x.p.layout || 'Unit') + ' · ' + distOf(x.p.b), null, el('div.right', [el('div.hl-p', $(x.rent) + '/wk'), h('button.btn.sm', { onclick: () => wayTo(x.p.b, x.p.name) }, 'Show me where')])));
    } else {
      if (path !== 'wanted') body.appendChild(el('p', ['Port Verity buys, sells and complains here. ', el('b', A.want.length + ' wanted'), ' and ', el('b', A.sell.length + ' for sale'), ' today.']));
      body.appendChild(el('p.sm', 'People looking for a specific thing and paying more than a pawn counter would. Bring it in decent condition, with no questions hanging over it.'));
      for (const x of A.want) { const pr = prod(x.id), gone = s.done[x.key], have = HC.inv.list((q, i) => i.id === x.id && !i.stolen && (i.cond == null || i.cond >= 50))[0], hot = !have && HC.inv.list((q, i) => i.id === x.id)[0];
        body.appendChild(ad('WANTED: ' + pr.name, x.who + ', ' + x.dist + ' · shop price ' + $(HC.catalog.listPrice(x.id)), x.copy, gone ? el('span.pill', 'Filled') : el('div.right', [el('div.hl-p', 'pays ' + $(x.price)), have ? h('button.btn.sm.pri', { onclick: () => { HC.inv.remove(have.uid, 1); HC.bank.earn(x.price, { desc: 'Harborlist sale — ' + pr.name, cat: 'sale', to: 'cash' }); s.done[x.key] = 1; HC.audio && HC.audio.sfx('cash'); ui.toast(x.who + ' counts out ' + $(x.price) + ' and leaves happy.', 'money'); re(); } }, 'Sell yours') : el('span.sm', hot ? 'yours is stolen or too worn' : 'you do not have one')])));
      }
    }
    return { title: 'harborlist', node: el('div.site.hlist', [top, tabs, body, el('div.hl-foot', 'harborlist is not responsible for sofas. © forever')]) };
  }

  /* ================= Beacon: search engine and address bar ================= */
  const SITES = { 'portverity.gov': gov, 'verityledger.com': ledger, 'harborlist.pv': hlist };
  const INDEX = [
    ['portverity.gov', 'City of Port Verity — official website', 'Notices, services and information from City Hall and the Harbour Authority.', 'city hall government council official port verity mayor notices services permits gov'],
    ['portverity.gov/fines', 'Pay a fine — Municipal Court', 'Clear court fines online and view your record.', 'fine fines pay court ticket record criminal police penalty debt legal'],
    ['portverity.gov/districts', 'District profiles — City Assessor', 'Reported crime and property figures for every district.', 'district districts crime safe safety property neighbourhood neighborhood area map rent value'],
    ['portverity.gov/forecast', 'Harbour Authority forecast', 'Four-day weather for Port Verity.', 'weather forecast rain temperature snow storm umbrella harbour'],
    ['verityledger.com', 'The Verity Ledger — news from Port Verity', 'Today’s top stories, as they are reported.', 'news newspaper ledger headlines stories today paper press journalism'],
    ['verityledger.com/markets', 'Markets — The Verity Ledger', 'The VSE index, the day’s risers and fallers, company news.', 'stocks stock market markets shares vse exchange invest trading prices finance business'],
    ['verityledger.com/blotter', 'Police blotter — The Verity Ledger', 'Who the police booked, and who they are looking for.', 'police blotter crime arrests wanted arrested robbery theft'],
    ['harborlist.pv', 'harborlist — Port Verity classifieds', 'Free local classifieds. Wanted ads, second-hand goods, cars and rooms.', 'classifieds classified ads sell selling wanted buyers cash harborlist list marketplace'],
    ['harborlist.pv/forsale', 'For sale — harborlist', 'Second-hand furniture, clothes, electronics and tools from your neighbours.', 'buy cheap second hand secondhand used for sale furniture sofa electronics clothes bargain deals'],
    ['harborlist.pv/wheels', 'Wheels — harborlist', 'Cars and bikes from private sellers.', 'car cars vehicle vehicles bike motorcycle used wheels auto'],
    ['harborlist.pv/rooms', 'Rooms to let — harborlist', 'Flats and rooms across the city, cheapest first.', 'apartment apartments flat room rooms rent housing home let studio landlord']
  ];
  WEB.sites = SITES; WEB.index = INDEX; WEB.kit = { a, el, go, wayTo, distOf };   /* more sites register themselves in js/ui/web_sites.js */
  const TRY = ['city hall', 'news', 'classifieds', 'pay fine', 'weather', 'rooms to rent', 'stocks', 'used cars'];
  function beacon(path, re, q) {
    const inp = h('input.bc-in', { type: 'text', placeholder: 'Search Port Verity or type an address', value: q || '', spellcheck: false, autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') go(inp.value); e.stopPropagation(); } });
    const box = el('div.bc-box', [inp, h('button.btn.pri', { onclick: () => go(inp.value) }, 'Search')]);
    setTimeout(() => { try { if (!q) inp.focus(); } catch (e) { /* not attached */ } }, 30);
    if (q == null) return { title: 'Beacon', node: el('div.site.beacon.home', [el('div.bc-logo', [el('span.bc-lamp', ''), 'Beacon']), el('div.sm.bc-tag', 'Finding things in Port Verity since the lighthouse got a modem'), box, el('div.sm.bc-try', 'People are searching for: ' + TRY.slice(HC.time.day % 4, (HC.time.day % 4) + 4).join(' · '))]) };
    const words = q.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !['the', 'to', 'of', 'in', 'for', 'and', 'my', 'how', 'do', 'is', 'on', 'at', 'an'].includes(w));
    const hits = INDEX.map((r) => { const hw = (r[0] + ' ' + r[1] + ' ' + r[3]).toLowerCase().split(/[^a-z0-9]+/); let sc = 0; for (const w of words) { const stem = w.replace(/s$/, ''); if (hw.includes(w)) sc += 3; else if (stem.length > 3 && hw.some((x) => x.startsWith(stem))) sc += 1; } return { r, sc }; }).filter((x) => x.sc > 0).sort((m, n) => n.sc - m.sc).slice(0, 6);
    const res = el('div.bc-res', hits.length ? hits.map((x) => el('div.bc-hit', [el('div.bc-url', x.r[0]), a(x.r[1], x.r[0], 'bc-ttl'), el('div.sm', x.r[2])])) : [el('p', ['Beacon found nothing for ', el('b', q), '.']), el('p.sm', 'The Port Verity web is small. Try plainer words: news, city hall, classifieds, weather, rooms.')]);
    return { title: q + ' — Beacon', node: el('div.site.beacon', [el('div.bc-bar', [a('Beacon', 'beacon.pv', 'bc-small'), box]), el('div.sm.bc-count', hits.length ? hits.length + ' result' + (hits.length > 1 ? 's' : '') : ''), res]) };
  }
  function resolve(input) {
    let s = String(input || '').trim(); if (!s) return { url: 'beacon.pv', host: 'beacon.pv', path: '' };
    const low = s.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
    const m = low.match(/^beacon\.pv\/search\?q=(.*)$/); if (m) return { url: low, host: 'beacon.pv', q: decodeURIComponent(m[1]).replace(/\+/g, ' ') };
    const i = low.indexOf('/'), host = i < 0 ? low : low.slice(0, i), path = i < 0 ? '' : low.slice(i + 1);
    if (host === 'beacon.pv') return { url: 'beacon.pv', host, path: '' };
    if (SITES[host]) return { url: host + (path ? '/' + path : ''), host, path };
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/.test(low)) return { url: low, host, miss: true };
    return { url: 'beacon.pv/search?q=' + encodeURIComponent(s.toLowerCase()).replace(/%20/g, '+'), host: 'beacon.pv', q: s };
  }

  WEB.open = function (start) {
    const s = S(), addr = h('input.wb-addr', { type: 'text', spellcheck: false, autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') go(addr.value); e.stopPropagation(); }, onfocus: () => addr.select() });
    const sugg = h('datalist', { id: 'wb-hist' }); addr.setAttribute('list', 'wb-hist');
    const page = h('div.wb-page'), tab = h('div.wb-tab', 'Beacon'), back = h('button.wb-btn', { title: 'Back', onclick: () => { if (stack.length > 1) { stack.pop(); show(stack[stack.length - 1], true); } } }, '◀');
    const stack = []; let cur = null;
    function show(url, noPush) {
      const r = resolve(url); cur = r.url; if (!noPush && stack[stack.length - 1] !== cur) stack.push(cur);
      let out;
      try { out = r.miss ? { title: 'Not found', node: h('div.site.beacon', [h('div.bc-err', [h('div.bc-logo.sm2', [h('span.bc-lamp', ''), 'Beacon']), h('h2', 'This site can’t be reached'), h('p', [h('b', r.host), ' did not answer. Check the spelling, or search for it instead.']), a('Search for “' + r.host.split('.')[0] + '”', r.host.split('.')[0])])]) } : r.host === 'beacon.pv' ? beacon('', () => show(cur, true), r.q) : SITES[r.host](r.path, () => show(cur, true)); }
      catch (e) { console.error('[web]', e); out = { title: 'Error', node: h('div.site.beacon', h('div.bc-err', [h('h2', 'Something went wrong on this page'), h('p', 'The site returned an error. Try again later.')])) }; }
      const keep = noPush ? page.scrollTop : 0; page.textContent = ''; page.appendChild(out.node); page.scrollTop = keep; tab.textContent = out.title; addr.value = cur === 'beacon.pv' ? '' : cur; back.disabled = stack.length < 2;
      if (!r.miss && r.host !== 'beacon.pv') { const k = s.hist.indexOf(cur); if (k >= 0) s.hist.splice(k, 1); s.hist.unshift(cur); if (s.hist.length > 12) s.hist.length = 12; }
      sugg.textContent = ''; for (const u of s.hist) sugg.appendChild(h('option', { value: u }));
    }
    const body = h('div.wb', [h('div.wb-tabs', [tab]), h('div.wb-bar', [back, h('button.wb-btn', { title: 'Home', onclick: () => show('beacon.pv') }, '⌂'), addr, sugg, h('button.wb-btn.go', { onclick: () => go(addr.value) }, 'Go')]), page]);
    const prev = nav; nav = (u) => show(u);
    const ctl = ui.modal({ title: 'Beacon Browser', sub: 'Type an address or a search', size: 'xl', cls: 'webwin', body, onClose: () => { nav = prev; } });
    ctl.tag = 'web'; WEB.cur = () => cur; WEB.page = () => page;
    show(start || 'beacon.pv'); return ctl;
  };
  WEB.resolve = resolve;

  /* a free terminal at the library */
  if (HC.svc && HC.svc.librarian) { const lib0 = HC.svc.librarian; HC.svc.librarian = function (sp) { ui.choose('Library', [{ label: 'Borrow a book', sub: 'One loan a week', onPick: () => lib0(sp) }, { label: 'Use a public terminal', sub: 'Free, slow, and somebody left it logged in to Beacon', onPick: () => WEB.open() }]); }; }
})();
