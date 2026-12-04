/* HYPERCITY — the underworld.
   Back rooms that open once somebody vouches for you, burglary of closed shops, armed hold-ups, the Velvet Room crew
   and its heists, Dockside Local 0 and its night runs, contraband wholesale and resale, the basement card game, the
   Night Herons' street races at Lot 44 and the chop shop's order board.

   HC.under        { knows(key), reveal(key), rep(crew), objective() }
   state.under     { rep:{velvet,dock,herons}, known:{}, heist, haul, run, cool:{}, sold:{}, tills:{}, orders, dock, stake }
   Hooks used: HC.act.back / HC.act.dock, bus 'doorClosed' 'exit' 'arrest' 'rumor', HC.crime.shoplift, HC.act.register,
   HC.svc.teller, HC.svc.salvage, HC.interactors, HC.hud.markers. Loaded after the UI scripts so it can wrap them. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, world = HC.world, D = HC.data, $ = HC.money;
  const U = (HC.under = { burg: null, race: null, runVeh: null });
  const P = () => HC.state.player, S = () => HC.state.under, CR = () => HC.state.crime;
  const toast = (t, k) => HC.ui.toast(t, k), sfx = (n) => HC.audio && HC.audio.sfx && HC.audio.sfx(n);
  const rnd = (a, b) => a + Math.random() * (b - a), now = () => performance.now();
  const lerp = (a, b, t) => a + (b - a) * t;
  const fresh = () => ({ rep: { velvet: 0, dock: 0, herons: 0 }, known: {}, heist: null, haul: 0, run: null, cool: {}, sold: {}, tills: {}, orders: { week: -1, done: {} }, dock: { day: -1, bought: {} }, stake: 0, done: 0 });
  const night = (a, b) => HC.time.between(a == null ? 21 : a, b == null ? 5 : b);
  const doorPx = (id) => { const b = world.city.bById[id]; return b ? { x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 10 } : null; };
  const street = () => (HC.state.rep && HC.state.rep.street) || 0;
  const addStreet = (n) => { const r = HC.state.rep || (HC.state.rep = {}); r.street = Math.max(0, (r.street || 0) + n); };
  const cashPay = (n, desc, cat) => HC.bank.pay(n, { desc, cat: cat || 'other', method: 'cash' }).ok;
  const cashEarn = (n, desc, cat) => HC.bank.earn(n, { desc, cat: cat || 'crime', to: 'cash' });
  const wantAtLeast = (kind, stars, value) => { const p = P(); if (stars <= 0) return HC.crime.commit(kind, { seen: false, value: value || 0 }); HC.crime.commit(kind, { seen: true, sev: Math.max(1, stars - p.wanted), value: value || 0 }); };

  /* ---------- who lets you in ---------- */
  const PLACES = {
    fence: { flag: 'rumor_fence', b: 'kessler', name: "Kessler's back room", rep: 0 },
    chopshop: { flag: 'rumor_chopshop', b: 'salvage', name: 'Rustwater back lot', rep: 3 },
    cardgame: { flag: 'rumor_cardgame', b: 'casino', name: 'The basement game', rep: 6 },
    dock: { flag: 'rumor_dock', at: () => world.city.spots.find((s) => s.t === 'dock'), name: 'Green-door container', rep: 5 },
    crew_dock: { flag: 'rumor_dock', b: 'local0', name: 'Dockside Local 0', rep: 5 },
    crew_velvet: { flag: 'rumor_velvet', b: 'velvet', name: 'The Velvet Room', rep: 10 },
    race: { flag: 'rumor_race', at: () => LOT, name: 'Lot 44 after dark', rep: 4 }
  };
  const LOT = { x: 2160, y: 1250 }, LINE = { x: 2160, y: 82 * 16 + 64 };
  U.knows = (k) => { const pl = PLACES[k]; return !pl || !!(HC.state.flags && HC.state.flags[pl.flag]) || !!S().known[k] || street() >= pl.rep; };
  U.reveal = function (k) { if (!PLACES[k] || S().known[k]) return; S().known[k] = 1; };
  U.rep = (c) => S().rep[c] || 0;
  const addRep = (c, n) => { S().rep[c] = HC.clamp((S().rep[c] || 0) + n, 0, 100); };
  const locked = (k) => { sfx('lock_fail'); toast(k === 'dock' ? 'A slot opens, eyes look you over, the slot shuts. Nobody here knows you.' : 'The door stays shut. Whoever is behind it does not know you yet. People in this town talk, though.'); };
  HC.bus.on('rumor', (flag) => { for (const k in PLACES) if (PLACES[k].flag === flag) { U.reveal(k); if (HC.hud && HC.hud.banner) HC.hud.banner('A way in', PLACES[k].name + ' is marked on your map'); break; } });
  HC.bus.on('crime', (c) => { if (c && !c.seen) addStreet(0.3); });

  HC.reg({
    id: 'under',
    newGame(st) { st.under = fresh(); },
    onLoad(st) {
      st.under = Object.assign(fresh(), st.under || {}); st.under.rep = Object.assign({ velvet: 0, dock: 0, herons: 0 }, st.under.rep);
      U.burg = null; U.race = null; U.runVeh = null; U.kite = null;
      if (st.under.run) { st.under.run = null; setTimeout(() => toast('The van from the Local 0 run was gone when you got back. They will not forget it.', 'bad'), 2500); st.under.rep.dock = Math.max(0, st.under.rep.dock - 2); }
      if (st.under.stake) { const n = st.under.stake; st.under.stake = 0; st.player.cash += n; }
    },
    update() { try { burgUpdate(); runUpdate(); raceUpdate(); } catch (e) { console.error(e); } },
    tick() {
      const s = S(), p = P();
      if (s.haul > 0 && !p.wanted && !HC.player.sleeping) { const n = s.haul; s.haul = 0; cashEarn(n, 'Your end of the job', 'crime'); toast('The heat is off. Your end of the job: ' + $(n) + '.', 'money'); HC.stat('heistTake', n); }
      if (s.heist && HC.time.day > s.heist.until) { s.heist = null; addRep('velvet', -2); toast('You let the Velvet Room job go stale. Odalys is not pleased.', 'bad'); }
      kiteTick();
    },
    draw(R, map) {
      if (!map.outdoor) return;
      const r = U.race; if (r) ring(R, r.stage === 'run' ? r.pts[r.cp].x : LINE.x, r.stage === 'run' ? r.pts[r.cp].y : LINE.y, 34, r.stage === 'run' ? '#ffb52e' : '#3fe0c8');
      const run = S().run; if (run) ring(R, run.x, run.y, 30, '#c05cff');
    }
  });
  function ring(R, x, y, r, col) {
    R.addFn(-1e7, (g, cx, cy) => { g.fillStyle = HC.px.rgba(col, 0.4 + 0.3 * Math.sin(R.t * 6)); for (let k = 0; k < 28; k++) { const an = (k / 28) * 6.283 + R.t; g.fillRect(Math.round(x - cx + Math.cos(an) * r), Math.round(y - cy + Math.sin(an) * r * 0.6), 2, 2); } });
    R.light && R.light(x, y, 40, col, 0.5);
  }
  if (HC.hud && HC.hud.markers) HC.hud.markers.push(function () {
    if (!HC.state || !S()) return null; const out = [];
    for (const k in PLACES) { if (k === 'fence' || !(S().known[k] || (HC.state.flags && HC.state.flags[PLACES[k].flag]))) continue; const pl = PLACES[k], pt = pl.b ? doorPx(pl.b) : pl.at(); if (pt) out.push({ x: pt.x, y: pt.y, c: '#c05cff' }); }
    const hs = S().heist; if (hs) { const pt = doorPx(HEIST[hs.id].b); out.push({ x: pt.x, y: pt.y, c: '#ff5a4e', big: true }); }
    if (S().run) out.push({ x: S().run.x, y: S().run.y, c: '#ff5a4e', big: true });
    return out;
  });

  /* ---------- objective chip ---------- */
  let chip = null;
  U.objective = function () {
    const s = S(); if (!s) return null;
    if (U.burg) { const left = Math.ceil((U.burg.end - now()) / 1000); return U.burg.tripped ? ['ALARM TRIPPED — get out', 1] : ['Inside ' + U.burg.name + ' · alarm in ' + Math.max(0, left) + 's', left < 15]; }
    if (U.race) { const r = U.race; if (r.stage === 'grid') return [r.def.name + ' · get in a car and pull up to the line', 0]; if (r.stage === 'count') return [r.def.name + ' · ' + Math.max(1, Math.ceil(3 - (now() - r.tc) / 1000)), 1]; const t = (now() - r.t0) / 1000; return [r.def.name + ' · gate ' + (r.cp + 1) + '/' + r.pts.length + ' · P' + racePos(r, t) + '/' + (r.rivals.length + 1) + ' · ' + t.toFixed(1) + 's', 0]; }
    if (s.run) { const left = s.run.until - HC.time.min; return ['Night run → ' + s.run.label + ' · ' + Math.max(0, Math.round(left)) + ' min', left < 20]; }
    if (s.haul > 0) return ['Carrying ' + $(s.haul) + ' from the job — lose the police to keep it', 1];
    if (s.heist) return ['Job: ' + HEIST[s.heist.id].name + ' · go in between 9pm and 5am', 0];
    return null;
  };
  setInterval(() => {
    if (!HC.game || !HC.game.started || !HC.state || !S() || (HC.ui && HC.ui.titleActive)) { if (chip) chip.hidden = true; return; }
    const o = U.objective(); if (!o) { if (chip) chip.hidden = true; return; }
    if (!chip) { chip = h('div.uw-chip'); HC.ui.root().appendChild(chip); }
    chip.hidden = false; chip.textContent = o[0]; chip.classList.toggle('hot', !!o[1]);
  }, 250);

  /* ---------- contraband ---------- */
  const isContra = (id) => { const p = HC.inv.product(id); return !!p && p.cat === 'contraband'; };
  const carried = () => P().inv.filter((i) => isContra(i.id));
  const BUYERS = {
    fence: { name: "Kessler's back room", d: 'oldtown', cap: 4000, max: 1500, crew: null },
    velvet: { name: 'The Velvet Room', d: 'ent', cap: 60000, max: 1e9, crew: 'velvet' },
    dockc: { name: 'Dockside Local 0', d: 'industrial', cap: 12000, max: 4000, crew: 'dock' },
    cards: { name: 'The basement table', d: 'hills', cap: 25000, max: 20000, crew: null }
  };
  const sellPrice = (id, d) => Math.max(1, Math.round(HC.catalog.contrabandPrice(id, d, HC.time.day) * 0.88));
  function tradeUI(key) {
    const B = BUYERS[key], body = h('div.col');
    const ctl = HC.ui.modal({ title: 'Move contraband', sub: B.name + ' · prices change by the day and by the district', size: 'wide', body, buttons: [{ label: 'Done', cls: 'ghost' }] });
    const draw = () => {
      body.textContent = ''; const sold = S().sold[key] && S().sold[key].day === HC.time.day ? S().sold[key].amt : 0, left = Math.max(0, B.cap - sold), list = carried();
      if (!list.length) body.appendChild(h('div.empty', 'You are not carrying anything they want. The green-door container at the docks sells wholesale after dark.'));
      else body.appendChild(h('div.card', list.map((it) => { const p = HC.inv.product(it.id), pr = sellPrice(it.id, B.d), no = pr > left ? 'They are tapped out for today' : p.price > B.max ? 'Too hot for this room' : null;
        return h('div.shop-line', [h('div.grow', [h('div.t', p.name + (it.q > 1 ? ' ×' + it.q : '')), h('div.xs.mut', no || ('List ' + $(p.price) + ' · today here ' + (pr >= p.price ? 'above' : 'below') + ' list'))]), h('span.num' + (pr >= p.price ? '.pos' : ''), $(pr)),
          h('button.btn.sm.good', { disabled: !!no, onclick: () => {
            HC.inv.remove(it.uid, 1); cashEarn(pr, 'Sold ' + p.name, 'crime'); sfx('cash'); S().sold[key] = { day: HC.time.day, amt: sold + pr }; addStreet(0.2); if (B.crew) addRep(B.crew, Math.min(2, pr / 2500)); HC.stat('contrabandSold', pr);
            if (Math.random() < 0.03) { ctl.close(); toast('One of the buyers was wearing a wire.', 'bad'); HC.crime.commit('trafficking', { seen: true, sev: 2, value: pr }); return; }
            draw();
          } }, 'Sell')]); })));
      body.appendChild(h('div.row.sb', [h('span.mut', 'They will buy another'), h('span.num', $(left) + ' today')]));
      body.appendChild(h('div.row.sb', [h('span.mut', 'Cash on hand'), h('span.num', $(P().cash, 'cents'))]));
    };
    draw(); return ctl;
  }
  /* the green-door container: wholesale, cash only, after dark */
  function dockStock() {
    const day = HC.time.day, rep = U.rep('dock'), lim = rep < 10 ? 720 : rep < 30 ? 3500 : rep < 60 ? 20000 : 1e9;
    const pool = Object.values(D.products).filter((p) => p.cat === 'contraband' && p.price <= lim).sort((a, b) => HC.rand01(day, HC.strHash(a.id), 3) - HC.rand01(day, HC.strHash(b.id), 3)).slice(0, 7);
    const s = S(); if (s.dock.day !== day) s.dock = { day, bought: {} };
    return pool.map((p) => ({ p, price: Math.max(1, Math.round(p.price * ((HC.econ && HC.econ.cpi) || 1) * (0.5 + 0.22 * HC.rand01(day, HC.strHash(p.id), 9)))), q: Math.max(0, (p.price < 200 ? 6 : p.price < 1200 ? 4 : p.price < 5000 ? 2 : 1) - (s.dock.bought[p.id] || 0)) })).sort((a, b) => a.price - b.price);
  }
  HC.act.dock = function () {
    if (!U.knows('dock')) return locked('dock');
    if (!night(20, 5)) return toast('Nobody answers the green door in daylight. Come back after eight.');
    U.reveal('dock'); const body = h('div.col');
    const ctl = HC.ui.modal({ title: 'The green-door container', sub: 'Wholesale. Cash. No receipts. What they show you depends on how well Local 0 knows you.', size: 'wide', body, buttons: [{ label: 'Leave', cls: 'ghost' }] });
    const draw = () => {
      body.textContent = '';
      body.appendChild(h('div.card', dockStock().map((x) => h('div.shop-line', [h('div.grow', [h('div.t', x.p.name), h('div.xs.mut', (x.q ? x.q + ' left tonight' : 'Gone') + ' · street value around ' + $(x.p.price))]), h('span.num', $(x.price)),
        h('button.btn.sm', { disabled: !x.q || P().cash < x.price, onclick: () => {
          if (HC.inv.free() <= 0 && !HC.inv.has(x.p.id)) return toast('Your pockets are full.', 'bad');
          if (!cashPay(x.price, 'Docks, no receipt', 'other')) return toast('Cash only.', 'bad');
          HC.inv.add(x.p.id, 1, { silent: true }); S().dock.bought[x.p.id] = (S().dock.bought[x.p.id] || 0) + 1; addRep('dock', Math.min(1.5, x.price / 2000)); sfx('cash');
          if (Math.random() < 0.05) { ctl.close(); toast('Harbour patrol sweeps a torch across the containers.', 'bad'); HC.crime.commit('trafficking', { seen: true, sev: 2, value: x.price }); return; }
          draw();
        } }, 'Buy')]))));
      body.appendChild(h('div.row.sb', [h('span.mut', 'Cash on hand'), h('span.num', $(P().cash, 'cents'))]));
      body.appendChild(h('div.xs.mut', 'Sell it on in a back room in another district. Each room pays differently, and each only has so much cash a day.'));
    };
    draw();
  };
  HC.bus.on('arrest', () => {
    const s = S(); if (!s) return; const hot = carried(); let v = 0;
    for (const it of hot) { v += HC.inv.product(it.id).price * it.q; HC.inv.remove(it.uid, it.q); }
    if (v > 0) { CR().fines += Math.round(v * 0.3); toast('Contraband seized. A possession charge of ' + $(Math.round(v * 0.3)) + ' was added to your fines.', 'bad'); }
    if (s.haul > 0) { toast('The bag with ' + $(s.haul) + ' went into evidence.', 'bad'); s.haul = 0; addRep('velvet', -3); }
    if (s.run) failRun('You were picked up with the cargo. Local 0 will remember.');
    if (U.race) { U.race = null; s.stake = 0; }
    U.burg = null;
  });

  /* ---------- burglary: a closed shop, a lock, a silent alarm ---------- */
  HC.bus.on('doorClosed', (def) => {
    if (!def || P().veh || !(def.shop || def.kind === 'shop' || def.kind === 'food')) return;
    const hs = S().heist; if (hs && HEIST[hs.id].b === def.id) return;
    const pick = HC.inv.hasTag('lockpick'), bar = HC.inv.hasTag('crowbar') || HC.inv.hasTag('cutters'); if (!pick && !bar) return;
    const tier = HC.clamp(def.tier || 2, 1, 5);
    HC.ui.choose(def.name + ' is dark', [
      { label: 'Pick the lock', sub: pick ? 'Quiet if your hands are steady' : 'You need a pick set', disabled: !pick, onPick: () => HC.minigames.start('lockpick', { level: tier, secs: 34 - tier * 2, title: 'Front door — ' + def.name }, (r) => {
        const st = r.stats || {}; if (st.opened || r.score >= 0.55) breakIn(def, (st.noise || 0) > 0.6 ? 0.6 : 1);
        else { toast(st.broken ? 'The pick snaps in the lock.' : 'The lock holds.', 'bad'); HC.crime.commit('attempted burglary', { quiet: true, sev: 1 }); }
      }) },
      { label: HC.inv.hasTag('crowbar') ? 'Force it with the crowbar' : 'Cut the shutter lock', sub: 'Fast and loud. The alarm will not wait long', disabled: !bar, onPick: () => { sfx('crash'); HC.render.shake = 4; breakIn(def, 0.45); } },
      { label: 'Walk away', onPick: () => {} }
    ], { sub: 'Nobody inside. The alarm box by the door has a small red light.' });
  });
  function breakIn(def, mul) {
    const tier = HC.clamp(def.tier || 2, 1, 5), secs = Math.max(14, (78 - tier * 9 + HC.player.level('stealth') * 4) * mul * (HC.items && HC.items.cased(def.id) ? 1.3 : 1));
    HC.crime.commit('breaking and entering', { quiet: mul >= 1, sev: 1 });
    U.burg = { b: def.id, name: def.name, tier, end: now() + secs * 1000 + 700, tripped: false, value: 0 };
    world.enter(def.id); toast('You are in. The silent alarm gives you about ' + Math.round(secs) + ' seconds.', 'good');
  }
  function burgUpdate() {
    const b = U.burg; if (!b) return; const p = P();
    if (!p.inside || p.inside.b !== b.b) return;
    const def = world.city.bById[b.b].def;
    if (world.isOpen(def)) { U.burg = null; return; }
    if (!b.tripped && now() > b.end) { b.tripped = true; sfx('alarm'); toast('The alarm has been ringing at the precinct for a while now.', 'bad'); HC.crime.commit('burglary', { seen: true, sev: b.tier >= 4 ? 3 : 2, value: b.value }); }
  }
  HC.bus.on('exit', (prev, bid) => {
    const b = U.burg; if (!b || b.b !== bid) return;
    setTimeout(() => {                                            // after the shop has handed over the basket
      U.burg = null; if (!HC.state || !S()) return;
      if (!b.tripped) HC.crime.commit('burglary', { quiet: true, sev: 2, value: b.value });
      if (b.value > 0) { addStreet(1); HC.stat('burglaries'); toast('Out with ' + $(b.value) + ' of stock and cash. A fence will give you a fraction of it.', b.tripped ? null : 'good'); }
    }, 0);
  });
  const TILL = [0, 160, 380, 820, 1700, 3400];
  const tillDone = (b) => S().tills[b] === HC.time.day;
  function crackTill(spot) {
    const b = U.burg; if (tillDone(b.b)) return toast('The till drawer is already hanging open.');
    HC.minigames.start('safecrack', { level: Math.max(1, b.tier - 1), secs: 22, title: 'The till' }, (r) => {
      if (!U.burg) return; const ok = (r.stats && r.stats.opened) || r.score >= 0.5;
      if (!ok) return toast('It will not give.', 'bad');
      const n = Math.round(TILL[b.tier] * rnd(0.55, 1.25)); S().tills[b.b] = HC.time.day; b.value += n; cashEarn(n, 'Till — ' + b.name, 'crime'); toast('The float: ' + $(n) + '.', 'money');
    });
  }

  /* ---------- hold-ups ---------- */
  const armed = () => !!(HC.combat && HC.combat.isDrawn && HC.combat.isDrawn());
  const gun = () => { const w = HC.combat && HC.combat.weapon && HC.combat.weapon(); return !!(w && w.type && w.type !== 'melee'); };
  function holdUp(spot) {
    const b = world.city.bById[spot.b || (P().inside && P().inside.b)], def = b && b.def; if (!def) return;
    if (tillDone(def.id)) return toast('The drawer is empty. Someone already cleaned it out today.');
    HC.ui.confirm('Hold up ' + def.name + '?', 'Everyone in here will see your face. Expect the police within the minute and a long ban.', () => {
      const tier = HC.clamp(def.tier || 2, 1, 5), n = Math.round(TILL[tier] * rnd(0.9, 1.6) * (gun() ? 1 : 0.5));
      S().tills[def.id] = HC.time.day; CR().banned[def.id] = HC.time.day + 14;
      try { const near = HC.npc.near(spot.x, spot.y - 26, 50); if (near[0]) HC.npc.say(near[0], gun() ? 'Take it! Just take it!' : 'Okay, okay! Here!', 2.6); HC.npc.scare(P().x, P().y, 140, 'robbery'); } catch (e) { /* nobody on the till */ }
      cashEarn(n, 'Register — ' + def.name, 'crime'); sfx('cash'); toast('You clear ' + $(n) + ' out of the drawer.', 'money');
      HC.crime.commit('armed robbery', { seen: true, sev: 3, value: n }); addStreet(1.5); HC.stat('robberies');
    }, 'Empty the register', 'bad');
  }
  function bankJob(s) {
    const id = s.bank || (P().inside && P().inside.b), b = world.city.bById[P().inside && P().inside.b], def = b && b.def; if (!def) return;
    if ((S().cool['bank_' + def.id] || 0) > HC.time.day) return toast('The tellers are behind new glass. There is nothing to take this week.');
    HC.ui.confirm('Rob ' + def.name + '?', 'A teller drawer, not the vault. Every officer in Port Verity will be coming, and the bank will not see you again for a month.', () => {
      const tier = HC.clamp(def.tier || 3, 1, 5); let n = Math.round((6000 + tier * 5200) * rnd(0.7, 1.35)); const dye = Math.random() < 0.35;
      if (dye) n = Math.round(n * 0.4);
      S().cool['bank_' + def.id] = HC.time.day + 7; CR().banned[def.id] = HC.time.day + 28;
      try { HC.npc.scare(P().x, P().y, 200, 'robbery'); } catch (e) { /* empty lobby */ }
      cashEarn(n, 'Teller drawer — ' + def.name, 'crime'); sfx('alarm'); toast(dye ? 'A dye pack bursts in the bag. Only ' + $(n) + ' is still spendable.' : 'The teller slides ' + $(n) + ' across.', dye ? 'bad' : 'money');
      HC.crime.commit('bank robbery', { seen: true, sev: 5, value: n * 0.5 }); addStreet(4); HC.stat('robberies');
    }, 'This is a robbery', 'bad');
  }

  /* ---------- the Velvet Room: crews and heists ---------- */
  const HEIST = {
    pingo: { id: 'pingo', b: 'pingo', name: 'Pingo stockroom', rep: 0, take: [9000, 17000], lvl: 2, stars: 2, loot: 'nolabel_grey_market_pingo_batch', blurb: 'A pallet of sealed handsets came in on Thursday. The stockroom lock is older than the staff.' },
    mirza: { id: 'mirza', b: 'mirza', name: 'Mirza Jewelers, after hours', rep: 8, take: [24000, 42000], lvl: 3, stars: 3, loot: 'nolabel_hot_jewellery_lot', blurb: 'Old Mirza keeps the good trays in a floor safe behind the counter.' },
    vantier: { id: 'vantier', b: 'vantier', name: 'Vantier & Fils display cases', rep: 20, take: [65000, 120000], lvl: 4, stars: 3, loot: 'nolabel_hot_jewellery_lot', blurb: 'Twelve watches in the window cases. Pressure sensors under the velvet.' },
    fvn: { id: 'fvn', b: 'fvn', name: 'First Verity vault', rep: 38, take: [230000, 400000], lvl: 5, stars: 4, loot: 'nolabel_unregistered_bearer_bonds', blurb: 'Deposit boxes, not the cash cage. Nobody reports what was in a deposit box.' },
    heron: { id: 'heron', b: 'casino', name: 'Gilded Heron count room', rep: 60, take: [650000, 1100000], lvl: 5, stars: 5, loot: 'nolabel_uncut_gem_parcel', blurb: 'Saturday takings sit in the count room until the truck at six. The Heron does not call the police first.' }
  };
  const CREW = {
    cracker: { label: 'Safe hand', none: 'Do the locks yourself', list: [['Ines "Tumbler" Roque', 1, 8], ['Dov Halloran', 2, 14], ['Mirela Quist', 3, 22]], note: 'easier locks' },
    driver: { label: 'Driver', none: 'Leave on foot', list: [['Benji Okoro', 1, 6], ['Sal "Clutch" Varga', 2, 11], ['Yuki Adair', 3, 18]], note: 'a car waiting at the kerb' },
    lookout: { label: 'Lookout', none: 'Nobody on the corner', list: [['Pip', 1, 5], ['Renata Sol', 2, 9], ['Old Ferris', 3, 15]], note: 'a slower police response' }
  };
  const HOUSE = 20;
  const crewOk = (sk) => sk <= 1 || U.rep('velvet') >= (sk === 2 ? 10 : 30);
  const cutOf = (crew) => HOUSE + Object.keys(CREW).reduce((n, k) => n + (crew[k] ? CREW[k].list[crew[k] - 1][2] : 0), 0);
  function velvetUI() {
    U.reveal('crew_velvet'); const s = S(), rep = U.rep('velvet'), opts = [];
    if (s.heist) {
      const H = HEIST[s.heist.id];
      opts.push({ label: 'The job: ' + H.name, sub: 'Go in between 9pm and 5am, before ' + HC.time.date(s.heist.until) + '. Your share after cuts: ' + (100 - cutOf(s.heist.crew)) + '%', onPick: () => { P().waypoint = Object.assign(doorPx(H.b), { label: H.name }); toast('Waypoint set: ' + H.name, 'good'); } });
      opts.push({ label: 'Walk away from it', sub: 'Odalys will remember', onPick: () => { s.heist = null; addRep('velvet', -2); toast('"Then do not waste my evening again."'); } });
    } else for (const id in HEIST) {
      const H = HEIST[id], cd = (s.cool[id] || 0) > HC.time.day, no = rep < H.rep;
      opts.push({ label: H.name, sub: no ? 'Odalys does not trust you with this yet (crew standing ' + H.rep + ')' : cd ? 'Too hot until ' + HC.time.date(s.cool[id]) : H.blurb, right: $(H.take[0]) + '–' + $(H.take[1]), disabled: no || cd || s.haul > 0, onPick: () => planUI(H, {}) });
    }
    if (carried().length) opts.push({ label: 'Move contraband', sub: 'This room pays for the expensive pieces', onPick: () => tradeUI('velvet') });
    HC.ui.choose('The Velvet Room — private door', opts, { sub: 'Odalys Marsh runs jobs from the corner booth. Crew standing ' + Math.round(rep) + '/100. The house takes ' + HOUSE + '% of every job.' });
  }
  function planUI(H, crew) {
    const roles = Object.keys(CREW), next = roles.find((k) => !(k in crew));
    if (next) {
      const R = CREW[next];
      return HC.ui.choose(R.label + ' for ' + H.name, [{ label: R.none, sub: 'No cut', onPick: () => { crew[next] = 0; planUI(H, crew); } }].concat(R.list.map((c, i) => ({ label: c[0], sub: crewOk(c[1]) ? '★'.repeat(c[1]) + ' · ' + R.note : 'Only works with people Odalys vouches for', right: c[2] + '%', disabled: !crewOk(c[1]), onPick: () => { crew[next] = i + 1; planUI(H, crew); } }))), { sub: 'Every pair of hands takes a share of the gross.' });
    }
    const cut = cutOf(crew);
    HC.ui.confirm(H.name, H.blurb + '<br><br>Gross if it goes well: <b>' + $(H.take[0]) + '–' + $(H.take[1]) + '</b><br>House and crew: <b>' + cut + '%</b> · yours: <b>' + (100 - cut) + '%</b><br><br>You have three nights. Your share is only yours once the police stop looking for you.', () => {
      S().heist = { id: H.id, crew, until: HC.time.day + 3 }; P().waypoint = Object.assign(doorPx(H.b), { label: H.name });
      try { HC.msg.send('Odalys Marsh', 'It is on. ' + H.name + '. After nine, before five. Do not be seen going in.', { noReply: true }); } catch (e) { /* no phone yet */ }
      toast('The job is on. The target is marked on your map.', 'good');
    }, 'Take the job');
  }
  HC.interactors.push(function (map, px, py) {
    const hs = HC.state && S() && S().heist; if (!hs || !map.outdoor || P().veh) return null;
    const H = HEIST[hs.id], pt = doorPx(H.b); if (!pt || Math.hypot(pt.x - px, pt.y - py) > 30) return null;
    return { x: pt.x, y: pt.y, r: 30, prio: 14, label: H.name, verb: 'Start the job', go: () => startHeist(H) };
  });
  function startHeist(H) {
    const hs = S().heist; if (!hs) return;
    if (!night()) return toast('Too many eyes. Come back between 9pm and 5am.');
    if (P().wanted) return toast('Not with the police already looking for you.', 'bad');
    const cr = hs.crew, lvl = Math.max(1, H.lvl - (cr.cracker || 0)), steps = [['lockpick', 'Way in'], ['safecrack', H.lvl >= 5 ? 'The vault' : 'The safe']]; if (H.lvl >= 4) steps.splice(1, 0, ['wiring', 'Alarm panel']);
    const res = [];
    const fail = (why) => { S().heist = null; S().cool[H.id] = HC.time.day + 3; addRep('velvet', -2); HC.time.skip(20); toast(why, 'bad'); wantAtLeast('attempted heist', Math.max(1, H.stars - 1), 0); };
    const step = (i) => {
      if (i >= steps.length) return finish();
      HC.minigames.start(steps[i][0], { level: lvl, secs: 30 + (cr.cracker || 0) * 6, title: H.name + ' — ' + steps[i][1], quitLabel: 'Abort' }, (r) => {
        const st = r.stats || {}; res.push(r);
        if (i === 0 && !(st.opened || r.score >= 0.4)) return fail(st.broken ? 'The pick snaps and the door alarm goes. The crew scatters.' : 'You cannot get the door. The crew calls it off.');
        step(i + 1);
      });
    };
    const finish = () => {
      const q = res.reduce((n, r) => n + HC.clamp(r.score, 0, 1), 0) / res.length, noise = res.reduce((n, r) => n + ((r.stats && r.stats.noise) || 0), 0) / res.length;
      const gross = Math.round(lerp(H.take[0], H.take[1], q) * (q < 0.3 ? 0.5 : 1)), mine = Math.round(gross * (100 - cutOf(cr)) / 100);
      let stars = H.stars - ((cr.lookout || 0) >= 2 ? 1 : 0) - ((cr.driver || 0) >= 3 ? 1 : 0) + (noise > 0.55 ? 1 : 0) - (q > 0.85 && (cr.lookout || 0) >= 1 ? 1 : 0);
      stars = HC.clamp(stars, 0, 5);
      HC.time.skip(35 + H.lvl * 12);
      const s = S(); s.heist = null; s.cool[H.id] = HC.time.day + 7; s.haul += mine; s.done++; addRep('velvet', 3 + H.lvl * 2); addStreet(2 + H.lvl); HC.stat('heists');
      wantAtLeast('heist: ' + H.name, stars, Math.round(mine * 0.2));
      if (Math.random() < 0.45 + q * 0.4) { try { HC.inv.add(H.loot, 1, { silent: true }); toast('Something extra came out with you: ' + HC.inv.product(H.loot).name + '.', 'good'); } catch (e) { /* pockets full */ } }
      if (cr.driver) { try { const pt = HC.traffic.nearestRoadPoint(P().x, P().y); HC.traffic.spawn(['k_merlin', 'h_kaze', 'val_piccola'][cr.driver - 1], pt.x, pt.y, { dir: pt.dir, label: 'Getaway', color: '#24232d' }); toast(CREW.driver.list[cr.driver - 1][0].split(' ')[0] + ' left a car running at the kerb. Press F.', 'good'); } catch (e) { console.error(e); } }
      HC.hud && HC.hud.banner && HC.hud.banner(H.name, 'Gross ' + $(gross) + ' · your end ' + $(mine));
      if (!stars) toast('Nobody saw a thing. A clean job.', 'good'); else toast('Your ' + $(mine) + ' is yours when the police lose you.');
      try { HC.news && HC.news.post && HC.news.post({ cat: 'crime', title: 'Overnight break-in at ' + world.city.bById[H.b].def.name, text: 'Police say a crew entered ' + world.city.bById[H.b].def.name + ' in the small hours. No arrests have been made.' }); } catch (e) { /* newsroom asleep */ }
    };
    step(0);
  }

  /* ---------- Dockside Local 0: night runs ---------- */
  const DROPS = [['kessler', "Kessler's Pawn"], ['velvet', 'the Velvet Room'], ['casino', 'the Gilded Heron service door'], ['mirza', 'the back of Mirza Jewelers'], ['starlite', 'the Starlite Motel'], ['college', 'the college loading bay']];
  function dockCrewUI() {
    U.reveal('crew_dock'); const s = S(), rep = U.rep('dock'), opts = [];
    if (s.run) opts.push({ label: 'The van is outside', sub: 'Deliver to ' + s.run.label + ' with ' + Math.max(0, Math.round(s.run.until - HC.time.min)) + ' minutes left', onPick: () => { P().waypoint = { x: s.run.x, y: s.run.y, label: s.run.label }; } });
    else {
      const cd = (s.cool.run || 0) > HC.time.min, ok = night(19, 5);
      opts.push({ label: 'Take a night run', sub: !ok ? 'Runs go out after seven in the evening' : cd ? 'Nothing is loaded yet. Come back in a few hours' : 'Drive a van across town before the clock runs out. Do not open the back', right: $(runPay(rep)) + '+', disabled: !ok || cd, onPick: startRun });
    }
    if (carried().length) opts.push({ label: 'Move contraband', sub: 'The hall buys what it can sell on the piers', onPick: () => tradeUI('dockc') });
    opts.push({ label: 'Ask about the green door', sub: rep < 10 ? 'Small goods only until they know you (standing 10)' : rep < 30 ? 'Mid shelf opens at standing 30' : rep < 60 ? 'The top shelf opens at standing 60' : 'You see everything they have', onPick: () => toast('"After eight. Cash. If the light is out, keep walking."') });
    HC.ui.choose('Dockside Local 0 — the office', opts, { sub: 'Marit Dunmore keeps the roster. Standing with the hall ' + Math.round(rep) + '/100.' });
  }
  const runPay = (rep) => Math.round((380 + rep * 26) / 10) * 10;
  function startRun() {
    const s = S(), here = doorPx('local0'), pick = DROPS.map((d) => ({ d, pt: doorPx(d[0]) })).filter((x) => x.pt && Math.hypot(x.pt.x - here.x, x.pt.y - here.y) > 500);
    const dst = pick[(Math.random() * pick.length) | 0], rp = HC.traffic.nearestRoadPoint(dst.pt.x, dst.pt.y), sp = HC.traffic.nearestRoadPoint(here.x, here.y);
    const dist = Math.hypot(rp.x - sp.x, rp.y - sp.y), pay = Math.round((runPay(U.rep('dock')) + dist * 0.22) / 10) * 10;
    let v = null; try { v = HC.traffic.spawn('s_van', sp.x, sp.y, { dir: sp.dir, label: 'Local 0', color: '#3d4a5c' }); } catch (e) { console.error(e); }
    if (!v) return toast('No van tonight.', 'bad');
    U.runVeh = v; s.run = { x: rp.x, y: rp.y, label: dst.d[1], until: HC.time.min + Math.round(40 + dist / 28), pay, hot: Math.random() < 0.22 }; s.cool.run = HC.time.min + 300;
    P().waypoint = { x: rp.x, y: rp.y, label: dst.d[1] };
    toast('A grey van is at the kerb outside. Take it to ' + dst.d[1] + '. ' + $(pay) + ' on delivery.', 'good');
  }
  function failRun(why) { const s = S(); if (!s.run) return; s.run = null; addRep('dock', -3); if (U.runVeh) { try { HC.traffic.remove(U.runVeh); } catch (e) { /* already gone */ } U.runVeh = null; } toast(why, 'bad'); }
  function runUpdate() {
    const s = S(), run = s.run; if (!run) return; const v = U.runVeh;
    if (!v || v.cond <= 4) return failRun('The van is wrecked and the cargo with it.');
    if (HC.time.min > run.until) return failRun('Too slow. The buyer left and Local 0 wants its van back.');
    const mine = HC.traffic.playerVeh && HC.traffic.playerVeh() === v;
    if (mine && run.hot) { run.hot = false; toast('Somebody tipped off the harbour patrol about a grey van.', 'bad'); HC.crime.commit('smuggling', { seen: true, sev: 2, value: run.pay }); }
    if (mine && Math.hypot(v.x - run.x, v.y - run.y) < 64 && Math.hypot(v.vx || 0, v.vy || 0) < 45) {
      if (P().wanted) { if (!run.warn || now() - run.warn > 6000) { run.warn = now(); toast('Not with the police behind you. Lose them first.', 'bad'); } return; }
      try { HC.traffic.exit(true); HC.traffic.remove(v); } catch (e) { console.error(e); }
      U.runVeh = null; s.run = null; cashEarn(run.pay, 'Night run — Local 0', 'crime'); addRep('dock', 4); addStreet(0.6); HC.stat('nightRuns'); P().waypoint = null;
      toast('Two men unload the van without a word. ' + $(run.pay) + ' in an envelope.', 'money');
    }
  }

  /* ---------- the basement game: three-card brag for cash ---------- */
  const TABLE = [['Madame Zofia', 0.12], ['Little Anton', 0.34], ['Judge Harlan', 0.2]];
  function hand3(c) {
    const r = c.map((x) => x.r).sort((a, b) => b - a), fl = c[0].s === c[1].s && c[1].s === c[2].s, st = (r[0] - r[1] === 1 && r[1] - r[2] === 1) || (r[0] === 14 && r[1] === 3 && r[2] === 2);
    let cat = 0, o = r; if (r[0] === r[2]) cat = 5; else if (st && fl) cat = 4; else if (st) cat = 3; else if (fl) cat = 2; else if (r[0] === r[1] || r[1] === r[2]) { cat = 1; o = r[0] === r[1] ? [r[0], r[0], r[2]] : [r[1], r[1], r[0]]; }
    return { cat, v: cat * 1e6 + o[0] * 225 + o[1] * 15 + o[2], hi: o[0], name: ['high card', 'pair', 'flush', 'run', 'running flush', 'prial'][cat] };
  }
  function cardUI() {
    U.reveal('cardgame');
    const body = h('div.col'), ctl = HC.ui.modal({ title: 'The basement game', sub: 'Three-card brag under the Gilded Heron. Cash on the felt, 5% to the house, no cameras.', size: 'wide', body, buttons: [] });
    const cardEl = (c, back) => (HC.lz && HC.lz.cardEl ? HC.lz.cardEl(c, { back }) : h('span.num', back ? '??' : c.r + '/' + c.s));
    let ante = 0, st = null;
    const stakes = () => {
      st = null; body.textContent = '';
      body.appendChild(h('div.sm.mut', 'Ante, look at your three cards, then fold, call for twice the ante or raise for five times. Prial beats running flush beats run beats flush beats pair.'));
      body.appendChild(h('div.row.sb', [h('span.mut', 'Cash on hand'), h('span.num', $(P().cash, 'cents'))]));
      ctl.setButtons([50, 250, 1000, 5000].map((a) => ({ label: 'Ante ' + $(a), cls: 'pri', keep: true, disabled: P().cash < a * 6, onClick: () => { ante = a; deal(); } })).concat(carried().length ? [{ label: 'Sell to the table', keep: true, onClick: () => tradeUI('cards') }] : [], [{ label: 'Leave', cls: 'ghost' }]));
    };
    const deal = () => {
      if (P().cash < ante * 6) { toast('You need six antes in cash to sit down.', 'bad'); return stakes(); }
      if (Math.random() < 0.015) { ctl.close(); sfx('alarm'); toast('The lights come up. "VPD! Hands on the table!"', 'bad'); HC.crime.commit('illegal gambling', { seen: true, sev: 1, value: ante }); return; }
      cashPay(ante, 'Basement game', 'gambling'); HC.time.skip(8);
      const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push({ r, s }); for (let i = 51; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, t = d[i]; d[i] = d[j]; d[j] = t; }
      st = { me: d.slice(0, 3), opp: TABLE.map((t, i) => ({ name: t[0], loose: t[1], cards: d.slice(3 + i * 3, 6 + i * 3), in: true })), done: false, text: 'Three antes are in. Your move.' }; draw();
    };
    const play = (mult) => {
      const bet = ante * mult; let pot = ante * 4;
      if (!mult) { st.done = true; st.text = 'You fold and lose your ante of ' + $(ante) + '.'; return draw(); }
      cashPay(bet, 'Basement game', 'gambling'); pot += bet;
      for (const o of st.opp) { const hd = hand3(o.cards); o.in = mult >= 5 ? hd.cat >= 2 || (hd.cat === 1 && hd.hi >= 9) || Math.random() < o.loose * 0.5 : hd.cat >= 1 || hd.hi >= 13 || Math.random() < o.loose; if (o.in) pot += bet; }
      const mine = hand3(st.me), live = st.opp.filter((o) => o.in), best = live.map((o) => ({ o, hd: hand3(o.cards) })).sort((a, b) => b.hd.v - a.hd.v)[0];
      st.done = true;
      if (!best || mine.v > best.hd.v) { const win = Math.round(pot * 0.95); cashEarn(win, 'Basement game', 'gambling'); sfx('cash'); if (ante >= 1000) addStreet(0.3); HC.stat('cardWins'); st.text = (best ? 'Your ' + mine.name + ' beats ' + best.o.name + "'s " + best.hd.name + '. ' : 'Everyone folds. ') + 'You take ' + $(win) + '.'; st.won = true; }
      else st.text = best.o.name + "'s " + best.hd.name + ' beats your ' + mine.name + '. You are down ' + $(ante + bet) + '.';
      draw();
    };
    const draw = () => {
      body.textContent = '';
      body.appendChild(h('div.card', st.opp.map((o) => h('div.row.sb', [h('div', [h('div.t', o.name), h('div.xs.mut', !st.done ? 'watching you' : o.in ? hand3(o.cards).name : 'folded')]), h('div.row', o.cards.map((c) => cardEl(c, !st.done || !o.in)))]))));
      body.appendChild(h('div.card', [h('div.row.sb', [h('div', [h('div.t', 'You'), h('div.xs.mut', hand3(st.me).name)]), h('div.row', st.me.map((c) => cardEl(c)))])]));
      body.appendChild(h('div.sm' + (st.done ? (st.won ? '.pos' : '') : '.mut'), st.text));
      body.appendChild(h('div.row.sb', [h('span.mut', 'Cash on hand'), h('span.num', $(P().cash, 'cents'))]));
      ctl.setButtons(st.done ? [{ label: 'Deal again (' + $(ante) + ')', cls: 'pri', keep: true, disabled: P().cash < ante * 6, onClick: deal }, { label: 'Change stakes', keep: true, onClick: stakes }, { label: 'Leave', cls: 'ghost' }]
        : [{ label: 'Fold', cls: 'ghost', keep: true, onClick: () => play(0) }, { label: 'Call ' + $(ante * 2), cls: 'pri', keep: true, onClick: () => play(2) }, { label: 'Raise ' + $(ante * 5), keep: true, onClick: () => play(5) }]);
    };
    stakes();
  }

  /* ---------- the Night Herons: street racing from Lot 44 ---------- */
  const G = () => D.grid, ix = (i) => (G().VX[i] + 2) * 16, jy = (j) => G().HY[j] * 16 + 64;
  const RACES = [
    { id: 'sprint', name: 'Arcadia Sprint', buy: 200, rep: 0, pace: [100, 128], route: [[5, 5], [5, 3], [3, 3], [3, 5]] },
    { id: 'loop', name: 'Harbour Loop', buy: 1000, rep: 6, pace: [132, 168], route: [[6, 5], [6, 6], [2, 6], [2, 3], [5, 3], [5, 5]] },
    { id: 'crown', name: 'Crown Circuit', buy: 5000, rep: 18, pace: [172, 216], route: [[7, 5], [7, 1], [2, 1], [2, 6], [4, 6], [4, 5]] }
  ];
  const HERONS = ['Rook', 'Sparrowhawk', 'Lady Nine', 'Dmitri V.', 'Tolly', 'Mako'];
  function kiteTick() {
    const on = night(21, 4) && world.cur && world.cur.outdoor;
    if (on && !U.kite) { try { U.kite = HC.npc.spawn({ name: 'Kite', x: LOT.x, y: LOT.y, dir: 0, map: world.cur.id, line: 'Lot 44. After dark. You racing or watching?' }); } catch (e) { U.kite = null; } }
    else if (!on && U.kite) { try { HC.npc.despawn(U.kite); } catch (e) { /* gone */ } U.kite = null; }
  }
  HC.interactors.push(function (map, px, py) {
    if (!map.outdoor || !HC.state || !S() || P().veh || !night(21, 4) || Math.hypot(LOT.x - px, LOT.y - py) > 34) return null;
    return { x: LOT.x, y: LOT.y, r: 34, prio: 10, label: 'Night Herons', verb: 'Race', go: raceUI };
  });
  function raceUI() {
    if (!U.knows('race')) return toast('"Private meet. Who told you about this?" Nobody here knows you.');
    U.reveal('race'); if (U.race) return toast('"You are already on the card. Get in a car and pull up to the line on the street."');
    const rep = U.rep('herons');
    HC.ui.choose('Night Herons — Lot 44', RACES.map((r) => ({ label: r.name, sub: rep < r.rep ? 'For drivers they have seen win (standing ' + r.rep + ')' : r.route.length + ' gates · three rivals · winner takes three times the buy-in, second gets it back', right: $(r.buy), disabled: rep < r.rep || P().cash < r.buy, onPick: () => {
      if (!cashPay(r.buy, 'Race buy-in — ' + r.name, 'gambling')) return toast('Cash only.', 'bad');
      const pts = r.route.map((c) => ({ x: ix(c[0]), y: jy(c[1]) })).concat([{ x: LINE.x, y: LINE.y }]), cum = []; let d = 0, prev = LINE;
      for (const p of pts) { d += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y); cum.push(d); prev = p; }
      const names = HERONS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      U.race = { def: r, stage: 'grid', cp: 0, pts, cum, rivals: names.map((n) => ({ name: n, pace: rnd(r.pace[0], r.pace[1]) })), born: HC.time.min }; S().stake = r.buy;
      P().waypoint = { x: LINE.x, y: LINE.y, label: 'Start line' };
      toast('You are on the card. Any car will do: yours, or one that is not. Pull up to the line on the street south of the lot.', 'good');
    } })), { sub: 'Kite holds the money. Standing with the Herons ' + Math.round(rep) + '/100. Faster cars matter, and so do the corners.' });
  }
  function racePos(r, t) {
    const v = HC.traffic.playerVeh && HC.traffic.playerVeh(), x = v ? v.x : P().x, y = v ? v.y : P().y, g = r.pts[r.cp], prev = r.cp ? r.cum[r.cp - 1] : 0;
    const mine = prev + Math.max(0, r.cum[r.cp] - prev - Math.abs(g.x - x) - Math.abs(g.y - y)); let pos = 1;
    for (const o of r.rivals) if (Math.min(o.pace * t, r.cum[r.cum.length - 1]) > mine + 24) pos++; return pos;
  }
  function raceUpdate() {
    const r = U.race; if (!r) return; const v = HC.traffic.playerVeh && HC.traffic.playerVeh();
    if (r.stage === 'grid') {
      if (HC.time.min - r.born > 240 || !night(20, 6)) { U.race = null; const n = S().stake; S().stake = 0; cashEarn(n, 'Race buy-in returned', 'gambling'); return toast('The meet broke up. Kite hands your buy-in back.'); }
      if (v && Math.hypot(v.x - LINE.x, v.y - LINE.y) < 70 && Math.hypot(v.vx || 0, v.vy || 0) < 60) { r.stage = 'count'; r.tc = now(); r.n = 3; HC.hud.banner('3', r.def.name); sfx('blip'); }
      return;
    }
    if (r.stage === 'count') {
      const el = (now() - r.tc) / 1000, n = 3 - Math.floor(el);
      if (!v) { r.stage = 'grid'; return; }
      if (n !== r.n && n > 0) { r.n = n; HC.hud.banner(String(n), r.def.name); sfx('blip'); }
      if (el >= 3) { r.stage = 'run'; r.t0 = now(); r.cp = 0; S().stake = 0; HC.hud.banner('GO', r.pts.length + ' gates'); sfx('good'); P().waypoint = { x: r.pts[0].x, y: r.pts[0].y, label: 'Gate 1' }; if (Math.random() < 0.3) HC.crime.commit('street racing', { seen: true, sev: 1, value: r.def.buy }); }
      return;
    }
    const t = (now() - r.t0) / 1000, total = r.cum[r.cum.length - 1], slow = total / Math.min.apply(null, r.rivals.map((o) => o.pace));
    if (t > slow * 2 + 20) { U.race = null; P().waypoint = null; addRep('herons', -1); return toast('The Herons packed up before you finished. Buy-in gone.', 'bad'); }
    const x = v ? v.x : P().x, y = v ? v.y : P().y, g = r.pts[r.cp];
    if (Math.hypot(x - g.x, y - g.y) < 62) {
      r.cp++; sfx('good');
      if (r.cp < r.pts.length) { P().waypoint = { x: r.pts[r.cp].x, y: r.pts[r.cp].y, label: r.cp === r.pts.length - 1 ? 'Finish' : 'Gate ' + (r.cp + 1) }; return; }
      const pos = 1 + r.rivals.filter((o) => total / o.pace < t).length, best = r.rivals.slice().sort((a, b) => b.pace - a.pace)[0];
      U.race = null; P().waypoint = null; HC.stat('races');
      if (pos === 1) { const win = r.def.buy * 3; cashEarn(win, 'Race winnings — ' + r.def.name, 'gambling'); addRep('herons', 4); addStreet(1); HC.stat('raceWins'); HC.hud.banner('First', t.toFixed(1) + 's · ' + $(win)); toast('You beat ' + best.name + ' by ' + (total / best.pace - t).toFixed(1) + 's. ' + $(win) + ' from Kite.', 'money'); }
      else if (pos === 2) { cashEarn(r.def.buy, 'Race buy-in returned', 'gambling'); addRep('herons', 1.5); HC.hud.banner('Second', t.toFixed(1) + 's'); toast('Second behind ' + best.name + ' (' + (total / best.pace).toFixed(1) + 's). You get your buy-in back.'); }
      else { addRep('herons', 0.5); HC.hud.banner(pos === 3 ? 'Third' : 'Last', t.toFixed(1) + 's'); toast(best.name + ' took it in ' + (total / best.pace).toFixed(1) + 's. Your buy-in stays in the pot.', 'bad'); }
    }
  }

  /* ---------- the chop shop: orders, stripping ---------- */
  function orders() {
    const wk = HC.time.week, s = S(); if (s.orders.week !== wk) s.orders = { week: wk, done: {} };
    const pool = Object.values(D.vehicles).filter((m) => !m.service && m.price >= 8000 && m.price <= 500000 && m.cls !== 'bicycle').sort((a, b) => (a.id < b.id ? -1 : 1)), out = [];
    for (let i = 0; out.length < 3 && i < 12; i++) { const m = pool[Math.floor(HC.rand01(wk, i, 77) * pool.length)]; if (m && !out.find((o) => o.m === m)) out.push({ m, pct: 0.5 + 0.12 * HC.rand01(wk, i, 5), done: !!s.orders.done[m.id] }); }
    return out;
  }
  U.orders = orders; U.races = RACES;
  const hotCars = () => (HC.state.vehicles || []).filter((v) => v.stolen);
  function dropCar(v) { const st = HC.state.vehicles, live = (HC.traffic.byUid && HC.traffic.byUid(v.uid)) || v; try { HC.traffic.remove(live); } catch (e) { /* fall through */ } const i = st.indexOf(v); if (i >= 0) st.splice(i, 1); if (P().veh === v.uid) P().veh = null; }
  function chopUI() {
    U.reveal('chopshop'); const ord = orders(), hot = hotCars(), opts = [], cond = (v) => (v.cond || 60) / 100, mech = HC.player.level('mechanics');
    for (const o of ord) {
      const have = hot.find((v) => v.model === o.m.id), pay = Math.round(o.m.price * o.pct * (have ? cond(have) : 1));
      opts.push({ label: 'Wanted this week: ' + o.m.name, sub: o.done ? 'Filled. Thanks' : have ? 'You have one. Hand over the keys' : 'A buyer is waiting. Bring one that is not yours', right: o.done ? '—' : $(pay), disabled: o.done || !have, onPick: () => { dropCar(have); S().orders.done[o.m.id] = 1; cashEarn(pay, 'Order filled — ' + o.m.name, 'crime'); addStreet(1.5); HC.stat('carsChopped'); toast('"That is the one." ' + $(pay) + ' in a paper bag.', 'money'); } });
    }
    for (const v of hot) {
      const m = D.vehicles[v.model]; if (!m) continue; const whole = Math.round(m.price * 0.18 * cond(v));
      opts.push({ label: 'Sell whole: ' + m.name, sub: 'Gone by morning, no questions', right: $(whole), onPick: () => { dropCar(v); cashEarn(whole, 'Scrap sale — ' + m.name, 'crime'); addStreet(0.5); HC.stat('carsChopped'); toast($(whole) + ' for the ' + m.name + '.', 'money'); } });
      opts.push({ label: 'Strip it yourself: ' + m.name, sub: 'Three hours on the lift. Parts sell for more than the shell', right: $(Math.round(m.price * 0.26 * cond(v))) + '–' + $(Math.round(m.price * Math.min(0.48, 0.42 + mech * 0.015) * cond(v))), onPick: () => HC.minigames.start('repair', { level: HC.clamp(Math.ceil((m.prestige || 20) / 22), 1, 5), secs: 45, title: 'Strip the ' + m.name }, (r) => {
        const pay = Math.round(m.price * Math.min(0.48, 0.26 + 0.16 * HC.clamp(r.score, 0, 1) + mech * 0.015) * cond(v));
        dropCar(v); HC.time.skip(180); HC.player.addSkill('mechanics', 60); cashEarn(pay, 'Parts — ' + m.name, 'crime'); addStreet(0.8); HC.stat('carsChopped'); toast('Engine, panels, seats, wheels: ' + $(pay) + ' in parts.', 'money');
      }) });
    }
    HC.ui.choose('Rustwater — the back lot', opts, { sub: hot.length ? 'The order board changes every week. Condition sets the price.' : 'The order board changes every week. You have nothing to sell right now.' });
  }

  /* ---------- wiring into the existing doors, desks and tills ---------- */
  const oldBack = HC.act.back;
  HC.act.back = function (s) {
    if (s.back === 'fence') { if (!carried().length) return oldBack(s); return HC.ui.choose('The back room', [{ label: 'Stolen goods and the counter', sub: 'What Kessler usually does back here', onPick: () => oldBack(s) }, { label: 'Move contraband', sub: 'Small pieces only. Kessler does not hold much cash', onPick: () => tradeUI('fence') }]); }
    if (!U.knows(s.back)) return locked(s.back);
    if (s.back === 'chopshop') return chopUI();
    if (s.back === 'cardgame') return cardUI();
    if (s.back === 'crew_velvet') return velvetUI();
    if (s.back === 'crew_dock') return dockCrewUI();
    return oldBack(s);
  };
  const oldSalvage = HC.svc.salvage;
  HC.svc.salvage = function (s) { if (U.knows('chopshop')) return chopUI(); const n = hotCars().length; oldSalvage(s); if (n) { U.reveal('chopshop'); setTimeout(() => toast('"Next time come round the back. There is a board with what people are asking for."'), 1200); } };
  const oldLift = HC.crime.shoplift;
  HC.crime.shoplift = function (o) { const b = U.burg; if (b && o && b.b === o.b) {
      /* a basket carried out the door hands itself over; a single pocketed item has to be moved here */
      if (o.take) o.take({ stolen: true });
      else { for (const it of o.items || []) { HC.inv.add(it.id, it.q || 1, { cond: it.row && it.row.cond, stolen: true, silent: true }); try { HC.catalog.take(o.shop, it.id, it.q || 1, it.row); } catch (e) { /* shelf already empty */ } } sfx('click'); toast('Into your coat: ' + $(o.value || 0) + ' of stock.', 'good'); }
      b.value += o.value || 0; return true;
    } return oldLift(o); };
  const oldReg = HC.act.register;
  HC.act.register = function (spot) { if (U.burg && P().inside && P().inside.b === U.burg.b) return crackTill(spot); if (armed() && P().inside) return holdUp(spot); return oldReg(spot); };
  const oldTeller = HC.svc.teller;
  HC.svc.teller = function (s) { if (armed() && gun()) return bankJob(s); return oldTeller(s); };
})();
