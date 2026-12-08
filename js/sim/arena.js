/* HYPERCITY — The Anvil: what is on, tickets, results, the Longshot sportsbook and event nights in The Yards.

   The calendar is fixed by weekday (0 = Mon): Tue, Fri and Sun the Verity Tide play at home, Thu is a concert,
   Sat is fight night, Mon and Wed the building is dark. Doors 6 PM, start 7 PM, over by 10 PM.
   The fixture list (opponent, odds, whether it sells out) is a pure function of the save's seed and the day, so
   nothing is stored for it and old saves need no migration. Who wins is NOT: it is rolled when the event ends (or
   when you sit down to watch it) and kept in the save, so a result cannot be read ahead of the betting window.

     HC.arena.eventOn(day) -> {day, kind:'game'|'fight'|'concert', title, sub, sides:[a, b] | null, p, sellout} | null
     HC.arena.result(day)  -> null until 10 PM that day, then {winner:0|1|null, head, line}
     HC.arena.next(n)      -> the next n events from today          HC.arena.odds(ev) -> [decimal, decimal]
     HC.arena.buzz()       -> true from 5 PM to 11 PM on an event day (the district is busy)
     HC.arena.phase()      -> {floor, crowd, live, key} for dressing the bowl; HC.arena.dress(map) applies it
   state.arena = { tix:{day: tierId}, bets:[{id, day, pick, side, stake, odds, state:'open'|'won'|'lost', paid}], seen, told:{day:1},
                   res:{day:[4 rolls]}, rec:{w, l} } */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, world = HC.world, h = HC.h, $ = HC.money;
  const A = (HC.arena = {});
  const S = () => HC.state.arena, P = () => HC.state.player;
  const price = (n) => (HC.services && HC.services.price ? HC.services.price(n) : n);
  const toast = (t, k) => HC.ui.toast(t, k), sfx = (k) => { try { HC.audio && HC.audio.sfx && HC.audio.sfx(k); } catch (e) { /* no sound */ } };
  const fresh = () => ({ tix: {}, bets: [], seen: 0, told: {}, res: {}, rec: { w: 0, l: 0 } });
  const r01 = (day, k) => HC.rand01(HC.state.seed | 0, day, k), pick = (arr, day, k) => arr[Math.min(arr.length - 1, Math.floor(r01(day, k) * arr.length))];
  const DOORS = 18, START = 19, END = 22, KIND = { 1: 'game', 3: 'concert', 4: 'game', 5: 'fight', 6: 'game' };
  A.DAYS = [1, 3, 4, 5, 6];
  /* [id, label, base price, fun at a full event] */
  const TIERS = {
    game: [['upper', 'Upper bowl', 22, 24], ['lower', 'Lower bowl', 68, 32], ['floor', 'Courtside', 290, 46]],
    fight: [['upper', 'Upper bowl', 30, 26], ['lower', 'Lower bowl', 95, 34], ['floor', 'Ringside', 420, 50]],
    concert: [['upper', 'Seats', 38, 28], ['lower', 'Floor standing', 55, 36], ['floor', 'VIP rail', 210, 46]]
  };
  const BLURB = {
    game: ['High up, but you are in the building', 'A proper view', 'Close enough to hear the coaching'],
    fight: ['High up, but you are in the building', 'A proper view', 'Close enough to hear the corner men'],
    concert: ['A seat, a view and your hearing intact', 'On your feet in the crowd', 'Against the barrier, under the speakers']
  };
  const FIRST = ['Danny', 'Marcus', 'Luis', 'Tomasz', 'Kwame', 'Ray', 'Ilya', 'Dante', 'Sean', 'Hector', 'Jun', 'Malik', 'Viktor', 'Eddie', 'Omar', 'Cal'];
  const LAST = ['Coyle', 'Varga', 'Okoro', 'Reyes', 'Brandt', 'Maddox', 'Silva', 'Novak', 'Achebe', 'Quinn', 'Tanaka', 'Rourke', 'Estrada', 'Hale', 'Mbeki', 'Doyle'];
  const NICK = ['The Hammer', 'Sugar', 'Iron', 'Kid', 'The Tide', 'Smoke', 'Lights Out', 'The Welder', 'Papa', 'Quiet'];
  const WEIGHT = ['Welterweight', 'Middleweight', 'Lightweight', 'Cruiserweight', 'Heavyweight'];
  const team = () => (D.flavor && D.flavor.teams && D.flavor.teams.basketball) || { name: 'Verity Tide', short: 'Tide', rivals: ['Ashford Furnace'] };
  const bands = () => (D.flavor && D.flavor.bands && D.flavor.bands.length ? D.flavor.bands : ['The Night Ferry']);

  HC.reg({
    id: 'arena',
    newGame(st) { st.arena = fresh(); },
    onLoad(st) {
      if (!st.arena) st.arena = fresh();
      if (!st.arena.res) st.arena.res = {}; if (!st.arena.rec) st.arena.rec = { w: 0, l: 0 };
      scalper = null;
      if (HC.calendar && HC.calendar.providers && !A._cal) { A._cal = true; HC.calendar.providers.push((d0, d1) => { const out = []; for (let d = d0; d <= d1; d++) { const ev = A.eventOn(d); if (ev) out.push({ day: d, min: START * 60, title: ev.title, sub: 'The Anvil' + (S().tix[d] ? ' · you hold a ticket' : ''), kind: 'city', app: 'news' }); } return out; }); }
    }
  });

  /* ---------- the calendar ---------- */
  const cache = {};
  A.eventOn = function (day) {
    if (!HC.state || day < 0) return null;
    const key = (HC.state.seed | 0) + ':' + day; if (key in cache) return cache[key];
    const kind = KIND[day % 7]; let ev = null;
    if (kind === 'game') { const T = team(), away = pick(T.rivals, day, 2); ev = { day, kind, title: T.name + ' vs ' + away, sub: 'Basketball', sides: [T.name, away], p: 0.36 + r01(day, 3) * 0.36, sellout: r01(day, 1) < 0.3 }; }
    else if (kind === 'fight') {
      const nm = (k) => { const f = pick(FIRST, day, k), l = pick(LAST, day, k + 1); return r01(day, k + 2) < 0.45 ? f + ' "' + pick(NICK, day, k + 3) + '" ' + l : f + ' ' + l; };
      let a = nm(10), b = nm(20);
      for (let t = 0; t < 6 && (a.split(' ').pop() === b.split(' ').pop() || a.split(' ')[0] === b.split(' ')[0]); t++) b = nm(30 + t * 7);
      ev = { day, kind, title: a + ' vs ' + b, sub: pick(WEIGHT, day, 30) + ' · ten rounds', sides: [a, b], p: 0.3 + r01(day, 3) * 0.4, sellout: r01(day, 1) < 0.5 };
    } else if (kind === 'concert') { const B = bands(), band = B[(day * 7 + 3) % B.length]; ev = { day, kind, title: band + ' — live', sub: 'Concert', band, sides: null, p: 0, sellout: r01(day, 1) < 0.35 }; }
    return (cache[key] = ev);
  };
  A.next = function (n) { const out = [], d0 = HC.time.day; for (let d = d0; d < d0 + 21 && out.length < n; d++) { const ev = A.eventOn(d); if (ev && !(d === d0 && HC.time.hour >= END)) out.push(ev); } return out; };
  A.odds = (ev) => (ev && ev.sides ? [Math.max(1.05, Math.round(93 / ev.p) / 100), Math.max(1.05, Math.round(93 / (1 - ev.p)) / 100)] : null);
  /* the dice for one event, thrown once and kept */
  const rolled = function (ev) {
    const st = S(); let r = st.res[ev.day];
    if (!r) { r = st.res[ev.day] = [Math.random(), Math.random(), Math.random(), Math.random()]; if (ev.kind === 'game') { if (r[0] < ev.p) st.rec.w++; else st.rec.l++; } }
    return r;
  };
  const outcome = function (ev) {
    if (ev.kind === 'concert') return { winner: null, head: ev.band + ' fill The Anvil', line: ev.band + ' played for two hours and came back twice.' };
    const R = rolled(ev), w = R[0] < ev.p ? 0 : 1;
    if (ev.kind === 'game') {
      const top = 96 + Math.floor(R[1] * 26), low = top - 1 - Math.floor(R[2] * 18), hs = w === 0 ? top : low, as = w === 0 ? low : top, T = team();
      return { winner: w, score: [hs, as], head: T.short + (w === 0 ? ' beat ' : ' lose to ') + ev.sides[1] + ', ' + hs + '–' + as, line: 'Final at The Anvil: ' + T.name + ' ' + hs + ', ' + ev.sides[1] + ' ' + as + '.' };
    }
    const rd = 2 + Math.floor(R[2] * 8), hows = ['a unanimous decision', 'a split decision', 'knockout in round ' + rd, 'a stoppage in round ' + rd, 'a majority decision'], how = hows[Math.min(hows.length - 1, Math.floor(R[1] * hows.length))], last = (s) => s.split(' ').pop();
    return { winner: w, head: last(ev.sides[w]) + ' beats ' + last(ev.sides[1 - w]) + ' at The Anvil', line: ev.sides[w] + ' beat ' + ev.sides[1 - w] + ' by ' + how + '.' };
  };
  A.result = function (day) { const ev = A.eventOn(day); if (!ev || HC.time.min < day * 1440 + END * 60) return null; return outcome(ev); };
  /* the Tide's home record so far */
  A.record = function () { const r = S().rec; return { w: r.w, l: r.l }; };
  A.buzz = function () { if (!HC.state) return false; const hr = HC.time.hour; return hr >= 17 && hr < 23 && !!A.eventOn(HC.time.day); };
  A.ticket = (day) => (HC.state && S().tix[day]) || null;
  const tierOf = (ev, id) => TIERS[ev.kind].find((t) => t[0] === id);
  const face = (ev, t) => price(t[2] * (ev.sellout ? 1.2 : 1));
  const when = (ev) => { const d0 = HC.time.day; return ev.day === d0 ? 'Tonight' : ev.day === d0 + 1 ? 'Tomorrow' : HC.time.DAYS_LONG[ev.day % 7]; };

  /* ---------- the bowl ---------- */
  A.phase = function () {
    const ev = HC.state ? A.eventOn(HC.time.day) : null, hr = HC.state ? HC.time.hour : 0;
    const base = !ev ? 0 : ev.kind === 'game' ? 1 : ev.kind === 'fight' ? 3 : 5, live = !!ev && hr >= START && hr < END;
    const crowd = !ev ? 0 : live ? 2 : (hr >= DOORS && hr < START) || (hr >= END && hr < END + 0.5) ? 1 : 0;
    return { floor: base + (live ? 1 : 0), crowd, live, concert: !!ev && ev.kind === 'concert', key: base + ':' + crowd + ':' + (live ? 1 : 0) };
  };
  A.dress = function (m) {
    const a = m && m.arena; if (!a) return; const ph = A.phase(); if (m.arenaKey === ph.key) return; m.arenaKey = ph.key;
    a.north.o.v = ph.crowd; a.south.o.v = 3 + ph.crowd; a.floor.o.v = ph.floor;
    for (const ob of [a.north, a.south, a.floor]) ob.s = null;                 /* sprites are resolved lazily: drop them and they are redrawn */
    m.env.amb = ph.live ? '#a89ac0' : '#d8d8e0'; m.env.nf = ph.live ? 0.7 : 0.35; m.music = ph.live && ph.concert ? 'rock' : null;
  };

  /* ---------- box office ---------- */
  function buy(ev, t, cost, cash) {
    if (S().tix[ev.day]) { toast('You already hold a ticket for that one.'); return false; }
    const r = HC.bank.pay(cost, Object.assign({ desc: 'The Anvil — ' + ev.title, cat: 'fun' }, cash ? { method: 'cash' } : {}));
    if (!r.ok) { toast(cash ? 'He wants ' + $(cost) + ' in cash.' : 'You cannot cover ' + $(cost) + '.', 'bad'); sfx('error'); return false; }
    S().tix[ev.day] = t[0]; sfx('cash'); toast('Ticket: ' + t[1] + ', ' + ev.title + ' (' + when(ev).toLowerCase() + ', 7 PM).', 'good');
    return true;
  }
  HC.svc.boxoffice = function () {
    const evs = A.next(6), rec = A.record();
    if (!evs.length) return toast('Nothing on sale.');
    HC.ui.choose('The Anvil — box office', evs.map((ev) => {
      const held = S().tix[ev.day], today = ev.day === HC.time.day, late = today && HC.time.hour >= END - 1, gone = today && ev.sellout && HC.time.hour >= 12;
      return {
        label: when(ev) + ' · ' + ev.title, sub: ev.sub + ' · doors 6 PM, starts 7 PM' + (held ? ' · you hold: ' + tierOf(ev, held)[1] : late ? ' · too late to get in' : gone ? ' · sold out except the floor' : ev.sellout ? ' · selling fast' : ''),
        right: held ? 'Ticket held' : 'from ' + $(face(ev, TIERS[ev.kind][0])), disabled: !!held || late,
        onPick: () => HC.ui.choose(ev.title, TIERS[ev.kind].map((t) => { const out = gone && t[0] !== 'floor'; return { label: t[1], sub: out ? 'Sold out' : BLURB[ev.kind][TIERS[ev.kind].indexOf(t)], right: $(face(ev, t)), disabled: out, onPick: () => buy(ev, t, face(ev, t)) }; }), { sub: when(ev) + ' at 7 PM · ' + ev.sub })
      };
    }), { sub: 'Verity Tide at home this season: ' + rec.w + ' won, ' + rec.l + ' lost. Dark on Mondays and Wednesdays.' });
  };
  HC.svc.seat = function () {
    const ev = A.eventOn(HC.time.day), hr = HC.time.hour, SV = HC.services;
    if (!ev) { const n = A.next(1)[0]; return toast('Nothing on today.' + (n ? ' Next: ' + n.title + ', ' + when(n).toLowerCase() + '.' : '')); }
    if (hr < DOORS) return toast('Doors open at 6 PM for ' + ev.title + '.');
    if (hr >= END) return toast('It is over. ' + outcome(ev).line);
    if (hr >= END - 0.5) return toast('The ushers have stopped letting people in.');
    const id = S().tix[ev.day]; if (!id) return toast('You need a ticket for tonight. The box office is by the door.', 'bad');
    const t = tierOf(ev, id), mins = Math.round((END - hr) * 60), part = Math.min(1, mins / 180), res = outcome(ev), won = ev.kind === 'game' && res.winner === 0;
    const text = res.line + ' ' + (ev.kind === 'game' ? (won ? 'The whole bowl is on its feet at the buzzer.' : 'Twelve thousand people file out very quietly.') : ev.kind === 'fight' ? 'You could hear the gloves land from where you sat.' : 'Your ears will ring until the weekend.') + (hr > START + 0.25 ? ' You missed the start.' : '');
    delete S().tix[ev.day];
    if (SV.activity({ kind: 'arena', title: ev.title, sub: t[1] + ' · The Anvil', mins, cat: 'fun', effects: { fun: Math.round((t[3] + (won ? 6 : 0)) * part), stress: Math.round(-12 * part), energy: -8, hunger: -8 }, scene: 'gig', text })) { S().seen++; HC.stat('arenaEvents'); sync(); }
  };

  /* ---------- the scalper: there from mid-afternoon on event days, cash only ---------- */
  let scalper = null;
  function scalperUI() {
    const ev = A.eventOn(HC.time.day); if (!ev) return;
    if (S().tix[ev.day]) return toast('"You are sorted, friend. Enjoy the show."');
    HC.ui.choose('"Tickets. Who needs tickets."', TIERS[ev.kind].slice(0, 2).map((t) => { const c = Math.round(face(ev, t) * 2.2); return { label: t[1], sub: 'Tonight, ' + ev.title, right: $(c), onPick: () => buy(ev, t, c, true) }; }), { sub: 'Cash only, no receipts, and he has never seen you before.' });
  }
  function scalperSync() {
    const hr = HC.time.hour, want = !!HC.state && !!A.eventOn(HC.time.day) && hr >= 15 && hr < 20.5 && world.cur === world.city && world.city && world.city.bById.anvil;
    if (scalper && (scalper.gone || !HC.npc.customs || !HC.npc.customs.includes(scalper))) scalper = null;
    if (want && !scalper) { const b = world.city.bById.anvil; scalper = HC.npc.spawn({ name: 'Ticket tout', x: (b.tx - 1) * 16, y: b.door.ty * 16 + 10, dir: 0, map: 'city', line: 'Tickets. Who needs tickets.', look: HC.art.randomLook(HC.RNG(77123), { wealth: 1 }) }); scalper.onInteract = scalperUI; }
    else if (!want && scalper) { HC.npc.despawn(scalper); scalper = null; }
  }

  /* ---------- Longshot: lines on the sport at The Anvil ---------- */
  const LIMIT = 5000;
  function settle() {
    const st = S(); let any = false;
    for (const b of st.bets) { if (b.state !== 'open') continue; const r = A.result(b.day); if (!r) continue; b.state = r.winner === b.pick ? 'won' : 'lost'; any = true;
      HC.notify({ app: 'news', title: 'Longshot Sportsbook', body: b.state === 'won' ? 'Your slip on ' + b.side + ' won. ' + $(b.stake * b.odds) + ' is waiting at the window.' : 'Your slip on ' + b.side + ' lost.', kind: b.state === 'won' ? 'money' : 'info' }); }
    if (st.bets.length > 40) st.bets = st.bets.filter((b) => b.state === 'open' || (b.state === 'won' && !b.paid)).concat(st.bets.filter((b) => !(b.state === 'open' || (b.state === 'won' && !b.paid))).slice(-20));
    return any;
  }
  HC.svc.sportsbook = function () {
    settle();
    const body = h('div.col'), ctl = HC.ui.modal({ title: 'Longshot Sportsbook', sub: 'Lines on the sport at The Anvil. Winning slips are paid in cash at this window.', size: 'wide', body, buttons: [{ label: 'Done', cls: 'ghost' }] });
    const draw = () => {
      body.textContent = ''; const st = S(), due = st.bets.filter((b) => b.state === 'won' && !b.paid), total = Math.round(due.reduce((n, b) => n + b.stake * b.odds, 0) * 100) / 100;
      if (due.length) body.appendChild(h('div.card.hl', [h('div.row.sb', [h('div', [h('div.t', 'Winning slips'), h('div.xs.mut', due.map((b) => b.side).join(', '))]), h('button.btn.good', { onclick: () => { for (const b of due) b.paid = true; HC.bank.earn(total, { desc: 'Longshot payout', cat: 'gambling', to: 'cash' }); sfx('cash'); toast('+' + $(total) + ' cash', 'money'); HC.stat('betsPaid', total); draw(); } }, 'Collect ' + $(total))])]));
      const lines = A.next(8).filter((ev) => ev.sides && !(ev.day === HC.time.day && HC.time.hour >= START)).slice(0, 3);
      if (!lines.length) body.appendChild(h('div.empty', 'No lines open right now.'));
      for (const ev of lines) {
        const od = A.odds(ev), mine = st.bets.filter((b) => b.day === ev.day && b.state === 'open'), room = Math.max(0, LIMIT - mine.reduce((n, b) => n + b.stake, 0));
        body.appendChild(h('div.card', [h('div.t', when(ev) + ' · ' + ev.title), h('div.xs.mut', ev.sub + ' · betting closes at 7 PM')].concat(ev.sides.map((side, i) => h('div.shop-line', [h('div.grow', [h('div.t', side), h('div.xs.mut', 'A ' + $(10) + ' slip returns ' + $(10 * od[i]))]), h('span.num', '×' + od[i].toFixed(2)),
          h('button.btn.sm', { disabled: room < 5, onclick: () => HC.ui.amount('Stake on ' + side, { min: 5, max: room, def: Math.min(20, room), note: 'Pays ×' + od[i].toFixed(2) + ' if they win. The house limit is ' + $(LIMIT) + ' an event.', ok: 'Place the bet' }, (n) => {
            n = Math.round(n * 100) / 100; if (n < 5) return toast('The minimum slip is ' + $(5) + '.', 'bad');
            const r = HC.bank.pay(n, { desc: 'Longshot — ' + side, cat: 'gambling' }); if (!r.ok) { toast('You cannot cover ' + $(n) + '.', 'bad'); sfx('error'); return; }
            st.bets.push({ id: 'b' + ev.day + '_' + st.bets.length + '_' + (HC.time.min % 1440), day: ev.day, pick: i, side, stake: n, odds: od[i], state: 'open', paid: false }); sfx('click'); toast('Slip: ' + $(n) + ' on ' + side + ' at ×' + od[i].toFixed(2) + '.', 'good'); HC.stat('bets'); draw();
          }) }, 'Bet')]))).concat(mine.length ? [h('div.xs.mut', 'Your slips: ' + mine.map((b) => $(b.stake) + ' on ' + b.side).join(' · '))] : [])));
      }
      const done = st.bets.filter((b) => b.state === 'lost' || (b.state === 'won' && b.paid)).slice(-4).reverse();
      if (done.length) body.appendChild(h('div.card', [h('div.xs.mut', 'Settled')].concat(done.map((b) => h('div.row.sb', [h('span.sm', b.side), h('span.num.sm' + (b.state === 'won' ? '.pos' : ''), b.state === 'won' ? '+' + $(b.stake * b.odds - b.stake) : '−' + $(b.stake))])))));
      body.appendChild(h('div.row.sb', [h('span.mut', 'Cash on hand'), h('span.num', $(P().cash, 'cents'))]));
    };
    draw(); return ctl;
  };

  /* ---------- keeping up with the clock ---------- */
  function sync() {
    if (!HC.state || !S()) return;
    settle();
    const st = S(), d = HC.time.day;
    for (const day of [d - 1, d]) { if (day < 0 || st.told[day]) continue; const ev = A.eventOn(day), r = ev && A.result(day); if (!r) continue; st.told[day] = 1; HC.news.post({ cat: ev.kind === 'concert' ? 'culture' : 'sports', head: r.head, body: r.line + (ev.kind === 'game' ? ' The Tide are ' + A.record().w + '–' + A.record().l + ' at home.' : ev.sellout ? ' The building was sold out.' : '') }); }
    for (const k in st.told) if (+k < d - 14) delete st.told[k];
    for (const k in st.res) if (+k < d - 60) delete st.res[k];
    for (const k in st.tix) if (+k < d) delete st.tix[k];
    const m = world.maps && world.maps['in:anvil']; if (m) A.dress(m);
    try { scalperSync(); } catch (e) { scalper = null; }
  }
  A.sync = sync;
  HC.bus.on('hour', sync); HC.bus.on('skip', sync); HC.bus.on('start', () => setTimeout(sync, 0)); HC.bus.on('enterMap', () => setTimeout(sync, 0));
})();
