/* HYPERCITY — more of the Port Verity web. Each site registers on HC.web.sites and lists its pages in the
   Beacon index (HC.web.index). All of them read live game state.
     pvcc.edu          Verity Community College: the course catalogue, fees, your progress, how enrolment works
     veritypedia.pv    the free encyclopedia: the city, its districts, every brand
     rateverity.pv     places to eat, shop and go out: open now, price level, cheapest item, a waypoint
     cardex.pv         collectors' price guide: every set, today's values, what you own
     veritylotto.pv    Harbour Pick 3: buy a ticket, the draw is at midnight          state.web.lotto
     undertow.pv       not indexed. A board for people the street already knows: chop orders, price sheet, races */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, ui = HC.ui, h = HC.h, world = HC.world, WEB = HC.web, $ = (n) => HC.money(n);
  const { a, el, go, wayTo, distOf } = WEB.kit, P = () => HC.state.player;
  const add = (host, fn, index) => { WEB.sites[host] = fn; for (const r of index || []) WEB.index.push(r); };
  const openNow = (def) => { const hr = def.hours || [0, 24], t = HC.time.hour + (HC.time.min % 60) / 60; return hr[0] === 0 && hr[1] === 24 ? true : hr[0] < hr[1] ? t >= hr[0] && t < hr[1] : t >= hr[0] || t < hr[1]; };
  const hrs = (def) => { const hr = def.hours || [0, 24], f = (x) => ((x % 12) || 12) + (x % 24 < 12 ? 'am' : 'pm'); return hr[0] === 0 && hr[1] === 24 ? 'open 24 hours' : f(hr[0]) + '–' + f(hr[1]); };
  const owned = (id) => (P().inv || []).concat(P().storage || []).filter((i) => i.id === id).reduce((n, i) => n + (i.q || 1), 0);

  /* ================= pvcc.edu ================= */
  add('pvcc.edu', function (path) {
    const E = HC.edu, price = HC.services.price, top = el('div.cc-top', [el('div.cc-crest', 'VCC'), el('div', [el('div.cc-name', 'Verity Community College'), el('div.cc-sub', 'Evening classes for people with day jobs since 1971')])]);
    const nav = el('div.cc-nav', [a('Courses', 'pvcc.edu'), a('How to enrol', 'pvcc.edu/enrol')]), body = el('div.cc-body', []);
    if (path === 'enrol') {
      body.appendChild(el('h2', 'How to enrol'));
      body.appendChild(el('ol.cc-steps', [el('li', 'Come to the college in person. The registrar’s desk is just inside the door. Enrolment is not offered online.'), el('li', 'Pick a course and pay the tuition. Courses of $1,000 and over can be financed with a student loan at the desk.'), el('li', 'Attend your sessions in the classroom. Classes run 8 AM to 9 PM, and you may take two sessions a day at most.'), el('li', 'When every session is done, see the registrar again to sit the final exam. The pass mark is 70%. A retake carries a fee.'), el('li', 'Pass, and the qualification is yours for good. Employers check for it when you apply.')]));
      body.appendChild(h('button.btn.pri', { onclick: () => wayTo('college', 'Verity Community College') }, 'Show me where the college is'));
      body.appendChild(el('p.sm', 'The college is ' + (openNow((world.city.bById.college || {}).def || {}) ? 'open right now.' : 'closed right now.') + ' ' + distOf('college') + '.'));
    } else {
      body.appendChild(el('h2', 'Course catalogue'));
      body.appendChild(el('p', ['Fees are for the whole course. ', a('How enrolment works', 'pvcc.edu/enrol'), '.']));
      body.appendChild(el('table.cc-table', [el('tr', [el('th', 'Course'), el('th', 'Leads to'), el('th', 'Sessions'), el('th', 'Tuition'), el('th', 'You')])].concat(E.catalog.map((c) => { const pr = E.progress(c.id), has = E.has(c.id);
        return el('tr', [el('td', [el('b', c.name), c.pre ? el('div.sm', 'Needs a prior degree') : null]), el('td', c.for), el('td', String(c.n)), el('td', $(price(c.fee))), el('td', has ? el('span.pill.good', 'Qualified') : pr ? pr.done >= c.n ? 'Exam due' : pr.done + ' / ' + c.n + ' done' : '—')]); }))));
    }
    return { title: 'Verity Community College', node: el('div.site.pvcc', [top, nav, body, el('div.cc-foot', 'Verity Community College · Go Gulls')]) };
  }, [['pvcc.edu', 'Verity Community College', 'Courses, licences and degrees, with fees and your progress.', 'college school university education courses classes degree licence license certificate qualification study learn tuition pvcc'],
    ['pvcc.edu/enrol', 'How to enrol — Verity Community College', 'Where to go, what it costs, how sessions and exams work.', 'enrol enroll enrolment registration register classes exam how student loan']]);

  /* ================= veritypedia.pv ================= */
  const TIER = ['', 'Budget', 'Everyday', 'Mid-market', 'Premium', 'Luxury'], brandsOf = () => Object.values(D.brands).filter((b) => b.name && b.id !== 'nolabel');
  add('veritypedia.pv', function (path) {
    const top = el('div.vp-top', [a('Veritypedia', 'veritypedia.pv', 'vp-logo'), el('span.sm', 'the encyclopedia anyone in Port Verity can argue about')]), body = el('div.vp-body', []);
    const id = path.replace(/^wiki\//, ''), d = D.districts[id], b = D.brands[id], info = (rows) => el('table.vp-info', rows.map((r) => el('tr', [el('th', r[0]), el('td', r[1])])));
    if (d) {
      const here = world.city.buildings.filter((x) => x.district === id || x.def.district === id), by = {}; for (const x of here) (by[x.def.kind] = by[x.def.kind] || []).push(x.def.name);
      body.appendChild(el('h1', d.name)); body.appendChild(info([['Type', d.kind], ['Reported crime', Math.round(d.crime * 100) + ' per 100 (index)'], ['Property index', '×' + d.propValue.toFixed(1)], ['Buildings', String(here.length)]]));
      body.appendChild(el('p', [el('b', d.name), ' is a district of ', a('Port Verity', 'veritypedia.pv/wiki/port_verity'), '. ' + (d.blurb || '')]));
      body.appendChild(el('h2', 'Places')); for (const k of Object.keys(by).sort()) body.appendChild(el('p', [el('b', HC.cap(k) + ': '), by[k].slice(0, 12).join(', ') + (by[k].length > 12 ? ' and others.' : '.')]));
    } else if (b && id !== 'nolabel') {
      const pr = Object.values(D.products).filter((q) => q.brand === id), lo = Math.min(...pr.map((q) => q.price)), hi = Math.max(...pr.map((q) => q.price));
      body.appendChild(el('h1', b.name)); body.appendChild(info([['Market', TIER[b.tier] || '—'], ['Makes', (b.cats || []).join(', ') || '—'], ['Products', String(pr.length)], ['Price range', pr.length ? $(lo) + ' – ' + $(hi) : '—']]));
      body.appendChild(el('p', [el('b', b.name), ' is a ' + (TIER[b.tier] || '').toLowerCase() + ' brand sold in ', a('Port Verity', 'veritypedia.pv/wiki/port_verity'), '. ' + (b.blurb || '')]));
      if (pr.length) { body.appendChild(el('h2', 'Notable products')); body.appendChild(el('ul', pr.slice().sort((m, n) => n.price - m.price).slice(0, 6).map((q) => el('li', q.name + ' — ' + $(q.price))))); }
    } else if (id === 'port_verity') {
      body.appendChild(el('h1', 'Port Verity')); body.appendChild(info([['Districts', String(Object.keys(D.districts).length)], ['Buildings', String(world.city.buildings.length)], ['Motto', 'Founded on fish, kept afloat by fees'], ['Newspaper', 'The Verity Ledger']]));
      body.appendChild(el('p', [el('b', 'Port Verity'), ' is a harbour city of ' + (['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Object.keys(D.districts).length] || 'many') + ' districts, from the glass of Crown Exchange to the cranes of the working waterfront. It has its own stock exchange, a community college, a daily paper and a lighthouse that has lately taken up search.']));
      body.appendChild(el('h2', 'Districts')); body.appendChild(el('ul', Object.values(D.districts).map((x) => el('li', [a(x.name, 'veritypedia.pv/wiki/' + x.id), ' — ' + x.kind]))));
    } else {
      const all = Object.values(D.districts).map((x) => x.id).concat(brandsOf().map((x) => x.id)), pick = all[HC.hash(HC.time.day, 9, 4) % all.length], f = D.districts[pick] || D.brands[pick];
      body.appendChild(el('div.vp-feat', [el('div.sm', 'Today’s featured article'), a(f.name, 'veritypedia.pv/wiki/' + pick, 'vp-ft'), el('p', f.blurb || '')]));
      body.appendChild(el('h2', 'The city')); body.appendChild(el('p', [a('Port Verity', 'veritypedia.pv/wiki/port_verity'), ' · '].concat(Object.values(D.districts).flatMap((x, i) => [i ? ' · ' : '', a(x.name, 'veritypedia.pv/wiki/' + x.id)]))));
      body.appendChild(el('h2', 'Brands'));
      for (let t = 5; t >= 1; t--) { const L = brandsOf().filter((x) => x.tier === t).sort((m, n) => (m.name < n.name ? -1 : 1)); if (L.length) body.appendChild(el('p', [el('b', TIER[t] + ': ')].concat(L.flatMap((x, i) => [i ? ', ' : '', a(x.name, 'veritypedia.pv/wiki/' + x.id)])))); }
    }
    return { title: (d || b || { name: 'Veritypedia' }).name + (d || b ? ' — Veritypedia' : ''), node: el('div.site.vpedia', [top, body, el('div.vp-foot', 'Text is available under the Harbour Commons licence. Citations needed.')]) };
  }, [['veritypedia.pv', 'Veritypedia — the Port Verity encyclopedia', 'Articles on the city, its districts and every brand sold in it.', 'encyclopedia wiki veritypedia history facts about information brands article'],
    ['veritypedia.pv/wiki/port_verity', 'Port Verity — Veritypedia', 'A harbour city and its districts.', 'port verity city history about harbour']]
    .concat(Object.values(D.districts).map((x) => ['veritypedia.pv/wiki/' + x.id, x.name + ' — Veritypedia', x.kind + '. ' + (x.blurb || ''), (x.name + ' ' + x.kind + ' ' + x.id).toLowerCase()]))
    .concat(Object.values(D.brands).filter((x) => x.name && x.id !== 'nolabel').map((x) => ['veritypedia.pv/wiki/' + x.id, x.name + ' — Veritypedia', x.blurb || 'A brand sold in Port Verity.', (x.name + ' ' + x.id + ' brand').toLowerCase()])));

  /* ================= rateverity.pv ================= */
  const REV = [['Would not hurry back.', 'Fine if you are already standing outside it.', 'It was open, which is the kindest thing I can say.'], ['Does what it says.', 'Solid. No complaints, no stories.', 'Cheap and it shows, but cheap.'], ['My regular. Do not all come at once.', 'Better than it looks from the street.', 'Friendly, quick, fairly priced.'], ['Worth crossing town for.', 'The best of its kind in Port Verity.', 'I think about this place on quiet days.']];
  const FUN = ['club', 'casino', 'cinema', 'arcade', 'venue', 'gym', 'spa', 'barber', 'tattoo', 'hotel', 'motel', 'laundromat', 'library'];
  add('rateverity.pv', function (path) {
    const tab = ['eat', 'shop', 'out'].includes(path) ? path : 'eat', top = el('div.rv-top', [a('Rate Verity', 'rateverity.pv', 'rv-logo'), el('span.sm', 'real opinions from people with time on their hands')]);
    const nav = el('div.rv-nav', [['eat', 'Eat and drink'], ['shop', 'Shops'], ['out', 'Going out and services']].map((t) => a(t[1], 'rateverity.pv/' + t[0], tab === t[0] ? 'on' : ''))), body = el('div.rv-body', []);
    const L = world.city.buildings.map((x) => x.def).filter((d) => (tab === 'eat' ? d.kind === 'food' : tab === 'shop' ? d.kind === 'shop' || d.kind === 'gas' : FUN.includes(d.kind)) && d.name)
      .map((d) => { const stars = HC.clamp(2.4 + (d.tier || 2) * 0.32 + (HC.hash(d.id.length * 31 + d.id.charCodeAt(0), d.id.charCodeAt(d.id.length - 1), 5) % 14) / 10, 1.5, 5); return { d, stars: Math.round(stars * 10) / 10, open: openNow(d) }; }).sort((m, n) => n.open - m.open || n.stars - m.stars);
    body.appendChild(el('p.sm', L.filter((x) => x.open).length + ' of ' + L.length + ' are open now (' + HC.time.clock(HC.time.min) + '). Open places are listed first.'));
    for (const x of L) { const d = x.d, full = Math.round(x.stars); let cheap = null;
      if (d.menu && HC.catalog.menu) { const ids = HC.catalog.menu(d.menu); let best = null; for (const id of ids) { const v = HC.catalog.listPrice(id); if (v > 0 && (!best || v < best.v)) best = { v, id }; } if (best) cheap = 'cheapest: ' + HC.inv.product(best.id).name + ' ' + $(best.v); }
      const rv = REV[HC.clamp(full - 2, 0, 3)][HC.hash(d.id.charCodeAt(0), d.id.length, 8) % 3];
      body.appendChild(el('div.rv-item', [el('div.grow', [el('div.rv-t', d.name), el('div.sm', [el('span.rv-stars', '★'.repeat(full) + '☆'.repeat(5 - full)), ' ' + x.stars.toFixed(1) + ' · ' + '$'.repeat(HC.clamp(d.tier || 2, 1, 5)) + ' · ' + (tab === 'shop' ? HC.cap(String(d.shop || d.kind).replace(/_/g, ' ')) : tab === 'out' ? HC.cap(d.kind) : HC.cap(d.menu || 'food')) + ' · ' + (D.districts[d.district] || {}).name]), el('div.rv-q', '“' + rv + '”' + (cheap ? '  ·  ' + cheap : ''))]),
        el('div.right', [el('div' + (x.open ? '.rv-open' : '.rv-shut'), x.open ? 'Open now' : 'Closed'), el('div.sm', hrs(d)), h('button.btn.sm', { onclick: () => wayTo(d.id, d.name) }, 'Show me where')])])); }
    return { title: 'Rate Verity', node: el('div.site.ratev', [top, nav, body, el('div.rv-foot', 'Rate Verity does not accept payment for ratings. It has been offered.')]) };
  }, [['rateverity.pv', 'Rate Verity — places to eat in Port Verity', 'Ratings, prices, opening hours and the cheapest thing on the menu.', 'restaurant restaurants food eat eating cafe coffee diner hungry meal lunch dinner breakfast cheap open review reviews ratings rate'],
    ['rateverity.pv/shop', 'Shops — Rate Verity', 'Every shop in the city, rated, with opening hours.', 'shop shops shopping store stores buy clothes electronics grocery pharmacy hardware open hours where'],
    ['rateverity.pv/out', 'Going out and services — Rate Verity', 'Clubs, the casino, cinema, gyms, barbers, hotels.', 'club nightlife casino cinema movie arcade gym spa barber haircut tattoo hotel motel laundry fun night out bar']]);

  /* ================= cardex.pv ================= */
  const SETS = [['monstrum', 'Monstrum', 'pull:monstrum'], ['gulls', 'Bayline Gulls', 'pull:gulls'], ['gloomie', 'Gloomie', 'pull:gloomie']];
  add('cardex.pv', function (path) {
    const cur = SETS.find((s) => s[0] === path) || SETS[0], top = el('div.cx-top', [a('CARDEX', 'cardex.pv', 'cx-logo'), el('span.sm', 'price guide · updated daily · not financial advice')]);
    const nav = el('div.cx-nav', SETS.map((s) => a(s[1], 'cardex.pv/' + s[0], s === cur ? 'on' : ''))), body = el('div.cx-body', []);
    const cards = Object.values(D.products).filter((q) => q.tags && q.tags.includes(cur[2])).sort((m, n) => n.price - m.price); let have = 0, worth = 0;
    const rows = cards.map((q) => { const n = owned(q.id), v = HC.catalog.value(q.id, 100); if (n) { have++; worth += v * n; } return el('tr' + (n ? '.own' : ''), [el('td', q.name), el('td', el('span.rar-' + (q.rarity || 'common'), q.rarity || 'common')), el('td.num', $(v)), el('td.num', n ? '×' + n : '—')]); });
    body.appendChild(el('div.cx-sum', [el('div', [el('div.cap', 'Your ' + cur[1] + ' set'), el('div.cx-big', have + ' / ' + cards.length)]), el('div', [el('div.cap', 'Collection value'), el('div.cx-big', $(Math.round(worth * 100) / 100))]), el('div', [el('div.cap', 'Top card'), el('div.cx-big', cards.length ? $(HC.catalog.value(cards[0].id, 100)) : '—')])]));
    body.appendChild(el('table.cx-table', [el('tr', [el('th', 'Card'), el('th', 'Rarity'), el('th', 'Value today'), el('th', 'Owned')])].concat(rows)));
    body.appendChild(el('p.sm', 'Values are what a collector’s shop would pay for a mint copy today. Packs are sold at the collectibles shop; open them from your bag.'));
    return { title: 'Cardex — ' + cur[1], node: el('div.site.cardex', [top, nav, body]) };
  }, [['cardex.pv', 'Cardex — Monstrum price guide', 'Every card, today’s value, and how much of the set you own.', 'cards card monstrum collectible collectibles price guide value booster pack trading collection rare'],
    ['cardex.pv/gulls', 'Bayline Gulls cards — Cardex', 'Baseball cards from the Bayline series.', 'gulls bayline baseball cards sports card'], ['cardex.pv/gloomie', 'Gloomie figures — Cardex', 'Blind box figures and what they fetch.', 'gloomie blind box figure figures toys vinyl toy']]);

  /* ================= veritylotto.pv ================= */
  const LO = () => { const s = HC.state.web; return s.lotto || (s.lotto = { day: HC.time.day, tix: [], last: null, won: 0, spent: 0 }); };
  const TICKET = 5, PRIZE = { exact: 1500, any: 250, two: 15 }, drawOf = (day) => { const r = HC.RNG((((HC.state.seed | 0) ^ (day * 15485863 + 3)) >>> 0)); return [0, 0, 0].map(() => Math.floor(r.f() * 10)); };
  const score = (t, d) => (t.join('') === d.join('') ? 'exact' : t.slice().sort().join('') === d.slice().sort().join('') ? 'any' : t.filter((x, i) => x === d[i]).length >= 2 ? 'two' : null);
  function settle() {
    const L = LO(), day = HC.time.day; if (L.day >= day) return; const d = drawOf(L.day); let win = 0; const res = L.tix.map((t) => { const k = score(t, d); if (k) win += PRIZE[k]; return { t, k }; });
    if (L.tix.length) { L.last = { day: L.day, draw: d, res, win }; if (win) { L.won += win; HC.bank.earn(win, { desc: 'Harbour Pick 3 winnings', cat: 'other', to: 'cash' }); ui.toast('Harbour Pick 3: your ticket came in. ' + $(win) + ' paid out.', 'money'); } else ui.toast('Harbour Pick 3: ' + d.join(' ') + '. Not this time.'); }
    else L.last = { day: L.day, draw: d, res: [], win: 0 };
    L.day = day; L.tix = [];
  }
  HC.bus.on('day', () => { try { if (HC.state.web) settle(); } catch (e) { console.error('[lotto]', e); } });
  add('veritylotto.pv', function (path, re) {
    settle(); const L = LO(), pickd = [null, null, null], top = el('div.lt-top', [el('div.lt-logo', 'Harbour Pick 3'), el('div.sm', 'Drawn every night at midnight · ' + $(TICKET) + ' a ticket · proceeds mend the sea wall')]), body = el('div.lt-body', []);
    const slots = el('div.lt-slots', [0, 1, 2].map((i) => h('select.lt-sel', { onchange: (e) => { pickd[i] = e.target.value === '' ? null : +e.target.value; } }, [h('option', { value: '' }, '–')].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('option', { value: String(n) }, String(n)))))));
    const buy = (t) => { if (L.tix.length >= 5) return ui.toast('Five tickets a draw is the limit.', 'bad'); const r = HC.bank.pay(TICKET, { desc: 'Harbour Pick 3 ticket', cat: 'fun' }); if (!r.ok) return ui.toast('A ticket is ' + $(TICKET) + '.', 'bad'); L.tix.push(t); L.spent += TICKET; HC.audio && HC.audio.sfx('coin'); re(); };
    body.appendChild(el('h2', 'Tonight’s draw')); body.appendChild(el('div.lt-row', [slots, h('button.btn.pri', { onclick: () => { if (pickd.some((x) => x == null)) return ui.toast('Pick three numbers first.', 'bad'); buy(pickd.slice()); } }, 'Buy ticket ' + $(TICKET)), h('button.btn', { onclick: () => buy([0, 0, 0].map(() => Math.floor(Math.random() * 10))) }, 'Lucky dip')]));
    body.appendChild(el('p', L.tix.length ? ['Your tickets for tonight: '].concat(L.tix.map((t) => el('span.lt-tk', t.join(' ')))) : 'You have no tickets for tonight.'));
    body.appendChild(el('table.lt-table', [el('tr', [el('th', 'Match'), el('th', 'Pays'), el('th', 'Odds')]), el('tr', [el('td', 'All three in order'), el('td', $(PRIZE.exact)), el('td', '1 in 1,000')]), el('tr', [el('td', 'All three, any order'), el('td', $(PRIZE.any)), el('td', 'up to 1 in 200')]), el('tr', [el('td', 'Two in the right place'), el('td', $(PRIZE.two)), el('td', '1 in 37')])]));
    body.appendChild(el('h2', 'Last draw'));
    if (L.last) { body.appendChild(el('div.lt-balls', L.last.draw.map((n) => el('span.lt-ball', String(n))))); body.appendChild(el('p', HC.time.date(L.last.day) + '. ' + (L.last.res.length ? 'You held ' + L.last.res.length + ' ticket' + (L.last.res.length > 1 ? 's' : '') + ' and ' + (L.last.win ? 'won ' + $(L.last.win) + '.' : 'won nothing.') : 'You did not play.'))); }
    else body.appendChild(el('p', 'No draw yet. The first is tonight.'));
    body.appendChild(el('p.sm', 'Lifetime: ' + $(L.spent) + ' spent, ' + $(L.won) + ' won. The lottery returns about 60 cents of every dollar. Play for fun.'));
    return { title: 'Harbour Pick 3', node: el('div.site.lotto', [top, body]) };
  }, [['veritylotto.pv', 'Harbour Pick 3 — the Port Verity lottery', 'Three numbers, five dollars, a draw every midnight.', 'lottery lotto pick ticket tickets draw jackpot gamble gambling numbers win luck lucky']]);

  /* ================= undertow.pv (unlisted) ================= */
  add('undertow.pv', function () {
    const U = HC.under, st = (HC.state.rep && HC.state.rep.street) || 0, known = U && (st >= 2 || U.rep('velvet') + U.rep('dock') + U.rep('herons') > 0 || (HC.state.crime.record || []).length > 0);
    const body = el('div.ut-body', [el('div.ut-h', '~ the undertow ~'), el('div.ut-dim', 'no names. no logs. no questions you would not ask a stranger.')]);
    if (!known) { body.appendChild(el('p', '> who are you?')); body.appendChild(el('p.ut-dim', '> nobody on this board has heard of you. come back when the street has.')); return { title: 'undertow', node: el('div.site.undertow', body) }; }
    body.appendChild(el('p', '> standing: ' + (st < 4 ? 'a face' : st < 12 ? 'known' : st < 30 ? 'respected' : 'a name') + ' (' + Math.floor(st) + ')' + (P().wanted ? '   > heat on you: ' + '*'.repeat(P().wanted) + '  log off and get indoors' : '')));
    body.appendChild(el('div.ut-s', '[ chop orders, this week ]'));
    if (U.knows('chopshop')) for (const o of U.orders()) body.appendChild(el('p', (o.done ? '  [filled] ' : '  wanted   ') + o.m.name + '  ..  ' + Math.round(o.pct * 100) + '% of book = ' + $(Math.round(o.m.price * o.pct))));
    else body.appendChild(el('p.ut-dim', '  you do not know where the shop is yet. people talk. listen.'));
    body.appendChild(el('div.ut-s', '[ price sheet, today — where it sells best ]'));
    const day = HC.time.day, ds = Object.keys(D.districts), rows = Object.values(D.products).filter((q) => q.cat === 'contraband' && q.price <= (st >= 12 ? 1e9 : st >= 5 ? 3500 : 700)).map((q) => { let hi = null, lo = null; for (const k of ds) { const v = HC.catalog.contrabandPrice(q.id, k, day); if (!hi || v > hi.v) hi = { k, v }; if (!lo || v < lo.v) lo = { k, v }; } return { q, hi, lo }; });
    body.appendChild(el('table.ut-table', rows.map((r) => el('tr', [el('td', r.q.name), el('td', 'high ' + $(r.hi.v) + ' ' + D.districts[r.hi.k].name), el('td.ut-dim', 'low ' + $(r.lo.v) + ' ' + D.districts[r.lo.k].name), el('td', owned(r.q.id) ? 'holding ×' + owned(r.q.id) : '')]))));
    if (st < 12) body.appendChild(el('p.ut-dim', '  bigger lines are shown to people with more standing.'));
    body.appendChild(el('div.ut-s', '[ night herons — races ]'));
    for (const r of U.races) body.appendChild(el('p' + (st >= r.rep ? '' : '.ut-dim'), '  ' + r.name + '  ..  buy-in ' + $(r.buy) + '  ..  ' + (st >= r.rep ? 'you are good for it' : 'needs standing ' + r.rep)));
    body.appendChild(el('p.ut-dim', '> races are called after dark. find the one holding the money.'));
    return { title: 'undertow', node: el('div.site.undertow', body) };
  });
})();
