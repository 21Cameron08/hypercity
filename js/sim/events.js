/* HYPERCITY — the living-world event engine + first-steps guidance.
   A daily scheduler queues a few happenings (festivals, fixtures, reviews, refits, scandals, city life) and
   reports them through HC.news using the templates in HC.data.newsText. Some carry gameplay flags:
     HC.events.active(kind, district?)   is a 'festival' | 'parade' | 'jobfair' | 'crimewave' | 'race' | 'auction' on (there)?
     HC.events.buzz(bid)                 demand multiplier ~0.8..1.3 from reviews and openings (used by HC.business)
     HC.events.closed(bid)               closed for a refit (doors refuse)
     HC.events.list()                    active events        HC.events.guideItems() -> [{id, text, done}]
   state.events = { active:[{k, d, b, name, until}], queue:[{h, k}], log:[], buzz:{bid:{m, until}}, closed:{bid: untilDay},
                    guide:{done:{}, hinted:{}, last}, worth, site }                                                           */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, world = HC.world;
  const E = (HC.events = {});
  const S = () => HC.state.events;
  const rnd = (a) => a[Math.floor(Math.random() * a.length)], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fresh = () => ({ active: [], queue: [], log: [], buzz: {}, closed: {}, guide: { done: {}, hinted: {}, last: 0 }, worth: 0, site: 0 });

  HC.reg({
    id: 'events',
    newGame(st) { st.events = fresh(); },
    onLoad(st) {
      if (!st.events) st.events = fresh();
      if (HC.calendar && HC.calendar.providers) HC.calendar.providers.push((d0, d1) => S().active.filter((a) => a.until >= d0 && a.name).map((a) => ({ day: Math.max(d0, a.from || d0), title: a.name, sub: a.d ? D.districts[a.d].name : 'Port Verity', kind: 'city', app: 'news' })));
      if (!st.events.queue.length) plan(HC.time.day);
    }
  });

  /* ---------- queries ---------- */
  E.active = function (kind, district) { const d = HC.time.day; return S().active.some((a) => a.k === kind && a.until >= d && (!district || !a.d || a.d === district)); };
  E.list = () => S().active.filter((a) => a.until >= HC.time.day);
  E.buzz = function (bid) { const b = S().buzz[bid]; return b && b.until >= HC.time.day ? b.m : 1; };
  E.closed = function (bid) { const c = S().closed[bid]; return !!c && HC.time.day < c; };
  E.flags = (district) => E.list().filter((a) => !a.d || a.d === district).map((a) => a.k);
  if (world && world.doorRules) world.doorRules.push(function (def) { if (HC.state && E.closed(def.id)) { HC.ui.toast(def.name + ' is closed for a refit until ' + HC.time.date(S().closed[def.id]) + '.', 'bad'); return false; } });

  /* ---------- helpers ---------- */
  const districts = () => Object.keys(D.districts);
  const who = () => { try { const s = HC.npc && HC.npc.sample ? HC.npc.sample(1) : null; if (s && s[0] && s[0].name) return s[0].name; } catch (e) { /* optional */ } try { const n = HC.text.name(); return (n && n.full) || String(n); } catch (e) { return 'a resident'; } };
  const bOf = (fn) => { const ids = Object.keys(D.buildings).filter((id) => D.buildings[id].district && fn(D.buildings[id])); return ids.length ? D.buildings[rnd(ids)] : null; };
  function vars(o) {
    const dn = (o && o.d) || rnd(districts());
    return Object.assign({ city: D.city.name, district: D.districts[dn].name, street: rnd(D.grid.streets), day: HC.time.DAYS_LONG[HC.time.dow], paper: D.city.paper, tv: D.city.tv, player: HC.state.player.name }, o || {});
  }
  function post(type, cat, v, extra) {
    let n = null; try { n = HC.text.pick('news.' + type, vars(v)); } catch (e) { n = null; }
    if (!n || !n.head) return null;
    const item = HC.news.post(Object.assign({ cat, head: n.head, body: n.body }, extra || {}));
    S().log.unshift({ t: HC.time.min, type }); if (S().log.length > 60) S().log.length = 60;
    return item;
  }
  function activate(k, d, days, name, b) { S().active.push({ k, d: d || null, b: b || null, name, from: HC.time.day, until: HC.time.day + days - 1 }); }
  const flav = (k) => (D.flavor && D.flavor[k]) || [];

  /* ---------- the event table: [weight, fn] ---------- */
  const T = {
    festival() { const d = rnd(['oldtown', 'ent', 'intl', 'waterfront', 'downtown', 'suburb']), name = rnd(flav('festivals')) || 'Street Festival'; activate('festival', d, 2, name); post('festival', 'culture', { d, event: name, venue: D.districts[d].name, amount: HC.money(ri(8, 60) * 1000), npc: who() }); },
    parade() { const d = rnd(['downtown', 'oldtown', 'intl']), name = (rnd(flav('festivals')) || 'Founders') + ' Parade'; activate('parade', d, 1, name); post('parade', 'culture', { d, event: name, venue: D.districts[d].name, npc: who() }); },
    jobfair() { activate('jobfair', null, 1, 'Port Verity Job Fair'); post('job_fair', 'business', { d: 'oldtown', venue: 'Verity Community College', count: ri(18, 60), corp: rnd(D.corps).name }); },
    sports() { const t = (D.flavor && D.flavor.teams) ? D.flavor.teams.football /* the Tide's results come from HC.arena, which actually plays the games */ : { name: 'Port Verity Herons', rivals: ['Ashford Ironclads'], sport: 'football' }, win = Math.random() < 0.54, bb = t.sport === 'basketball'; const a = bb ? ri(88, 121) : ri(14, 38), b = Math.max(0, a - ri(1, bb ? 18 : 17)); post(win ? 'sports_win' : 'sports_loss', 'sports', { team: t.name, rival: rnd(t.rivals), score: win ? a + '–' + b : b + '–' + a, npc: who() }); try { HC.player && HC.state.player.needs && (HC.state.player.needs.fun = HC.clamp(HC.state.player.needs.fun + (win ? 2 : -1), 0, 100)); } catch (e) { /* ignore */ } },
    celebrity() { const b = bOf((x) => x.kind === 'hotel' || x.kind === 'venue' || x.kind === 'club' || (x.kind === 'food' && x.tier >= 4)); if (!b) return; S().buzz[b.id] = { m: 1.2, until: HC.time.day + 2 }; const mv = rnd(flav('movies')); post('celebrity', 'culture', { d: b.district, celeb: who(), biz: b.name, venue: b.name, movie: (mv && mv.title) || 'Harbour Lights', band: rnd(flav('bands')) || 'The Tidewreckers' }); },
    gala() { const art = Math.random() < 0.5, v = art ? 'Gallery Verdigris' : rnd(['Halcyon Grand Hotel', 'Aurelia Country Club', "Hallam's Auctions"]); post(art ? 'art_show' : 'charity_gala', 'culture', { d: art ? 'waterfront' : 'downtown', event: art ? 'Salt & Signal' : 'the Harbour Lights Gala', venue: v, amount: HC.money(ri(40, 900) * 1000), npc: who(), product: 'a canvas by ' + who() }); },
    review() {
      const b = bOf((x) => x.kind === 'food' && x.serve !== 'bar'), pool = D.newsText && D.newsText.restaurant_review; if (!b || !pool) return;
      const t = rnd(pool), neg = /Disappoint/i.test(t.head); let owner = who(); try { const o = HC.npc && HC.npc.ownerOf && HC.npc.ownerOf(b.id); if (o && o.name) owner = o.name; } catch (e) { /* optional */ }
      const v = vars({ d: b.district, biz: b.name, owner }); HC.news.post({ cat: 'culture', head: HC.text.fill(t.head, v), body: HC.text.fill(t.body, v) });
      S().buzz[b.id] = { m: neg ? 0.82 : 1.22, until: HC.time.day + 5 };
    },
    refit() { const b = bOf((x) => (x.kind === 'shop' || x.kind === 'food') && !x.corp && !(HC.business && HC.business.owns(x.id)) && x.id !== 'okafor'); if (!b || HC.state.player.inside && HC.state.player.inside.b === b.id) return; const until = HC.time.day + ri(1, 2) + 1; S().closed[b.id] = until; S().buzz[b.id] = { m: 1.15, until: until + 4 }; HC.news.post({ cat: 'business', head: b.name + ' Shuts for a Refit', body: 'The shutters are down at ' + b.name + ' in ' + D.districts[b.district].name + ' while the fitters work. Doors reopen ' + HC.time.date(until, true).split(',')[0] + ', with new floors and the same prices. Allegedly.' }); },
    opening() { const b = bOf((x) => (x.kind === 'shop' || x.kind === 'food') && !x.corp); if (!b) return; let owner = who(); try { const o = HC.npc && HC.npc.ownerOf && HC.npc.ownerOf(b.id); if (o && o.name) owner = o.name; } catch (e) { /* optional */ } S().buzz[b.id] = { m: 1.12, until: HC.time.day + 3 }; post('npc_business', 'business', { d: b.district, biz: b.name, owner }); },
    construction() { const st = S(), done = st.site % 2 === 1; st.site++; post(done ? 'construction_done' : 'construction_start', 'realestate', { d: 'industrial', property: rnd(['Spire Wharf', 'Havenrow Yards', 'The Foundry Lofts', 'Canal Point']), street: 'Strand Dr', corp: rnd(['Spire Property Trust', 'Havenrow Residential']), amount: HC.money(ri(20, 240) * 1e6, 'short') }); },
    metro() { post('metro_delay', 'city', { line: rnd(['Harbour Line', 'Crown Line', 'the Saltgate branch']), hours: ri(1, 3), count: ri(2, 9) * 100 }); },
    jam() { post('traffic_jam', 'city', { street: rnd(D.grid.streets.concat(D.grid.avenues)), hours: ri(1, 3), count: ri(20, 90) }); },
    listing() { let name = rnd(['Casa del Faro', 'The Obsidian', 'Breakwater Penthouse', 'Spire Penthouse']), price = ri(4, 32) * 1e6, d = 'hills'; try { const ids = HC.realestate.listings().filter((id) => D.properties[id].basePrice >= 2e6); if (ids.length) { const id = rnd(ids), p = D.properties[id]; name = p.name; price = HC.realestate.value(id); d = D.buildings[p.b].district; } } catch (e) { /* optional */ } post('luxury_listing', 'realestate', { d, property: name, price: HC.money(price, 'short') }); },
    housing() { const d = rnd(districts()), idx = (HC.econ && HC.econ.prop && HC.econ.prop[d]) || 1; post('housing_report', 'realestate', { d, pct: Math.abs((idx - 1) * 100).toFixed(1) + '%', amount: HC.money(Math.round(180000 * D.districts[d].propValue * idx), 'short') }); },
    police() { const ds = districts(), d = ds[HC.RNG((Math.random() * 1e9) | 0).w(ds.map((x) => D.districts[x].crime))], wave = Math.random() < 0.35, b = bOf((x) => x.district === d); if (wave) activate('crimewave', d, 2, null); post(wave ? 'crime_wave' : 'police_raid', 'crime', { d, biz: b ? b.name : 'a lock-up', npc: who(), amount: HC.money(ri(2, 80) * 1000), count: ri(3, 14) }); },
    scandal() { const c = rnd(D.corps), up = Math.random() < 0.45, pct = (3 + Math.random() * 6) / 100; try { HC.market && HC.market.nudge && HC.market.nudge(c.tk, up ? pct : -pct, up ? 'contract' : 'scandal'); } catch (e) { /* optional */ } if (up) HC.news.post({ cat: 'markets', tk: c.tk, head: c.name + ' Lands a Major Contract', body: 'Shares in ' + c.name + ' (' + c.tk + ') jumped after the company confirmed a deal worth ' + HC.money(ri(20, 400) * 1e6, 'short') + '. Analysts called it "the kind of news you frame".' }); else post('scandal', 'markets', { corp: c.name, tk: c.tk, npc: who(), amount: HC.money(ri(2, 90) * 1e6, 'short'), pct: (pct * 100).toFixed(1) + '%' }, { tk: c.tk }); },
    shock() { try { HC.econ && HC.econ.shock && HC.econ.shock(Math.random() < 0.5 ? 'boom' : 'bust', 0.4 + Math.random() * 0.5); } catch (e) { /* optional */ } },
    auction() { activate('auction', 'waterfront', 1, "Hallam's evening sale"); post('auction', 'culture', { d: 'waterfront', event: "Hallam's evening sale", venue: "Hallam's Auctions", amount: HC.money(ri(30, 900) * 1000), npc: who(), product: rnd(['a 1967 Duquesne Marauder', 'a Vantier tourbillon', 'a lost harbour canvas', 'a first-print Heron card']) }); },
    wedding() { const b = bOf((x) => x.kind === 'hotel' || x.kind === 'countryclub' || (x.kind === 'food' && x.serve === 'table')); post('npc_wedding', 'city', { npc: who(), npc2: who(), venue: b ? b.name : 'City Hall', job: 'baker', workplace: 'Petrovic Bakery' }); },
    promotion() { const b = bOf((x) => x.jobs && x.jobs.length); post('npc_promotion', 'city', { d: b && b.district, npc: who(), npc2: who(), job: rnd(['shift lead', 'floor manager', 'head chef', 'senior analyst', 'partner', 'foreman']), workplace: b ? b.name : 'Longhaul Logistics', venue: b ? b.name : '' }); },
    race() { activate('race', 'ent', 1, null); post('street_race', 'crime', { d: 'ent', street: 'Lumen St', count: ri(6, 22), npc: who(), amount: HC.money(ri(1, 20) * 1000) }); },
    arrest() { const d = rnd(districts()); post('npc_arrest', 'crime', { d, npc: who(), biz: (bOf((x) => x.district === d) || {}).name || 'a shop', amount: HC.money(ri(1, 40) * 1000), count: ri(1, 4) }); }
  };
  const W = { festival: 3, parade: 1.2, jobfair: 1.5, sports: 6, celebrity: 2.5, gala: 2, review: 5, refit: 2, opening: 2.5, construction: 1.5, metro: 2.5, jam: 3, listing: 2, housing: 2, police: 4, scandal: 3, shock: 0.25, wedding: 2.5, promotion: 2.5, arrest: 2 };
  function plan(day) {
    const st = S(), keys = Object.keys(W), ws = keys.map((k) => W[k]), rng = HC.RNG((HC.state.seed ^ (day + 11) * 104729) >>> 0);
    const dow = day % 7, n = 2 + rng.i(3), used = {};
    st.queue = [];
    for (let i = 0; i < n; i++) { const k = keys[rng.w(ws)]; if (used[k]) continue; used[k] = 1; if ((k === 'festival' || k === 'parade') && E.list().some((a) => a.k === 'festival' || a.k === 'parade')) continue; st.queue.push({ h: 7 + rng.i(14), k }); }
    if (dow === 2 || dow === 5) st.queue.push({ h: 17, k: 'auction' });
    if ((dow === 4 || dow === 5) && rng.chance(0.6)) st.queue.push({ h: 22, k: 'race' });
    /* tidy */
    st.active = st.active.filter((a) => a.until >= day - 1);
    for (const b in st.buzz) if (st.buzz[b].until < day) delete st.buzz[b];
    for (const b in st.closed) if (st.closed[b] <= day) { delete st.closed[b]; const def = D.buildings[b]; if (def) HC.news.post({ cat: 'business', head: def.name + ' Reopens', body: 'Fresh paint and a queue at the door: ' + def.name + ' is back in business in ' + D.districts[def.district].name + '.' }); }
  }
  HC.bus.on('day', (d) => { plan(d); });
  HC.bus.on('hour', (h) => {
    if (!HC.state || !HC.state.events) return; const st = S();
    for (let i = st.queue.length - 1; i >= 0; i--) if (st.queue[i].h <= h) { const q = st.queue.splice(i, 1)[0]; try { T[q.k] && T[q.k](); } catch (e) { console.error('[event:' + q.k + ']', e); } }
    guideTick(h);
  });
  E.fire = (k) => { if (T[k]) T[k](); };
  /* weather headlines, at most one a day */
  HC.bus.on('weather', (k) => { if (!HC.state || !HC.state.events) return; const st = S(), t = { storm: 'storm', fog: 'fog', snow: 'snow' }[k]; if (!t || st.wxDay === HC.time.day) return; st.wxDay = HC.time.day; post(t, 'weather', { line: 'Harbour Line', street: rnd(D.grid.streets), hours: ri(2, 6), count: ri(3, 40) }); });
  HC.bus.on('season', (s) => { if (s === 1 && HC.state && HC.state.events) post('heatwave', 'weather', { hours: ri(3, 6), count: ri(28, 36) }); });

  /* ---------- the player in the news ---------- */
  const where = () => { try { return HC.world.city.districtAt(HC.state.player.x, HC.state.player.y); } catch (e) { return 'oldtown'; } };
  HC.bus.on('arrest', (a) => { post('player_arrest', 'crime', { d: where(), amount: HC.money((a && a.fine) || 0) }); });
  HC.bus.on('businessBought', (b) => { const def = D.buildings[b.b]; post('player_business', 'business', { d: def.district, biz: b.name || def.name, amount: HC.money(b.price, 'short') }); if (HC.hud && HC.hud.banner) HC.hud.banner('Proprietor', (b.name || def.name) + ' is yours'); });
  HC.bus.on('propertyBought', (p) => { if (!p || p.kind !== 'mansion') return; const pr = D.properties && D.properties[p.id]; post('player_mansion', 'realestate', { d: 'hills', property: pr ? pr.name : 'an Aurelia Heights estate', amount: HC.money(p.price, 'short') }); if (HC.hud && HC.hud.banner) HC.hud.banner('Aurelia Heights', 'The gates open for you now'); });
  HC.bus.on('promoted', (p) => { if (p && /exec|director|partner|chief/i.test(String(p.title || ''))) HC.news.post({ cat: 'business', head: HC.state.player.name + ' Named ' + p.title, body: 'A notable promotion in Crown Exchange this week. Colleagues describe the new ' + p.title + ' as "relentless" and "usually early".' }); });
  const MILE = [[1e4, 'Five figures', 'You have $10,000 to your name.'], [5e4, 'Breathing room', 'Net worth: $50,000.'], [2.5e5, 'Quarter of a million', 'People are starting to return your calls.'], [1e6, 'Millionaire', 'Seven figures. The city looks different from here.'], [1e7, 'Eight figures', 'Net worth: $10 million.'], [1e8, 'Port Verity royalty', 'Net worth: $100 million.']];
  function worthCheck() {
    let total = 0; try { total = HC.bank.netWorth().total; } catch (e) { return; }
    const st = S();
    for (const [amt, title, sub] of MILE) if (total >= amt && st.worth < amt) {
      st.worth = amt; if (HC.hud && HC.hud.banner) HC.hud.banner(title, sub); HC.ui.toast(title + ' — ' + sub, 'money');
      if (amt >= 2.5e5) post('player_rich', 'business', { amount: HC.money(amt, 'short') });
      try { HC.social && HC.social.post && HC.social.post({ name: 'Verity Ledger', handle: 'verityledger', city: true, text: 'New money watch: ' + HC.state.player.name + ' has crossed ' + HC.money(amt, 'short') + '.' }); } catch (e) { /* optional */ }
    }
  }
  HC.bus.on('day', worthCheck);

  /* ---------- first steps: a cousin who texts ---------- */
  const DANI = { id: 'dani', name: 'Dani (cousin)', role: 'Family' };
  const GUIDE = [
    { id: 'eat', text: 'Eat something', ev: 'ate', hint: 'You made it! First thing: eat. Okafor\'s Market on Founders St is cheap, Dory\'s Diner is next to your motel. Walk up to a shelf or the counter and press E.' },
    { id: 'bank', text: 'Open a bank account', ev: 'account', hint: 'Get a bank account before your first payday or they skim 3% cashing your cheque. Tidewater Credit Union on Founders St has no minimum. Talk to a teller.' },
    { id: 'job', text: 'Find work', ev: 'hired', hint: 'Work: most places have an "Ask about work" desk. No luck? Crownline Staffing on the 2nd floor of One Crown Plaza finds day labour for anyone. The Hirewire app lists openings.' },
    { id: 'home', text: 'Find a cheaper bed than the motel', ev: 'newHome', test: (a) => !a || a.kind !== 'hotel', hint: 'Your Starlite room is only paid through Thursday morning. A shared room on Harrow St is under $100 a week — check the Nestwork app, or extend at the front desk if you must.' },
    { id: 'metro', text: 'Ride the Verity Metro', ev: 'metro', hint: 'Don\'t walk everywhere. The M signs are metro stairs: $2.75 gets you across town. Saltgate station is by the college.' },
    { id: 'map', text: 'Set a waypoint in Maps', ev: 'waypoint', test: (a) => !!a, hint: 'Lost? Open Maps on your phone (Tab), search a place and hit "Set waypoint". An arrow on your screen does the rest.' },
    { id: 'sleep', text: 'Get a night\'s sleep', ev: 'slept', hint: 'Sleep before you fall over. Take the door marked 12 in the Starlite office to your room and use the bed.' }
  ];
  E.guideItems = () => GUIDE.map((g) => ({ id: g.id, text: g.text, done: !!(HC.state && S().guide.done[g.id]) }));
  for (const g of GUIDE) HC.bus.on(g.ev, (a) => { if (!HC.state || !HC.state.events || (HC.ui && HC.ui.titleActive)) return; if (g.test && !g.test(a)) return; const gd = S().guide; if (gd.done[g.id]) return; gd.done[g.id] = HC.time.min; if (GUIDE.every((x) => gd.done[x.id]) && !gd.fin) { gd.fin = 1; say('Look at you. Fed, housed, employed, banked. You don\'t need me any more — go get rich. Call your mother.'); } });
  function say(text) { try { if (HC.msg && HC.msg.send) HC.msg.send(DANI, text, { noReply: true }); else HC.notify({ app: 'messages', title: DANI.name, body: text }); } catch (e) { /* optional */ } }
  function guideTick(h) {
    const st = S(), gd = st.guide; if (gd.fin || (HC.ui && HC.ui.titleActive) || HC.time.min < 8 * 60 + 40) return;
    if (h < 7 || h > 22 || HC.time.min - gd.last < 120) return;
    const g = GUIDE.find((x) => !gd.done[x.id] && !gd.hinted[x.id]); if (!g) return;
    gd.hinted[g.id] = 1; gd.last = HC.time.min; say(g.hint);
  }
})();
