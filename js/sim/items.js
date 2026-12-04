/* HYPERCITY — item functions: what the things you carry actually do.
   Nothing here removes a product; it only gives existing ones a use.
   HC.items: use(uid) verb(pr) info(pr) cased(bid) masked() dry()
   State: state.items {scanner, light, charm:{lvl,until}, sleepAid, read{}, used{}, tags[], cased{}, photo{}, wetT, coldDay}

   USE  (button in Belongings)
     earbuds / headphones / handheld   listen or play, never used up
     vinyl, console games, bath bombs  need the stereo / console / bath at home; records and games are kept
     novels, journal, paper, atlas     reading takes time; novels stay on the shelf; the atlas sets a waypoint
     booster packs, tins, blind boxes  open them
     laptops, tablets, phones          the computer menu (freelance included) or the phone, anywhere
     cameras                           take a photo and post it to Loop
     fuel can, repair kit, tyre patch, duct tape, toolkits     work on the car you are in or standing by
     police scanner, flashlight        switch on and off
     binoculars                        case a shop: a longer alarm window when you break in
     spray paint                       tag a wall or the pavement (four tags a can)
     perfume                           ten sprays a bottle, people warm to you for eight hours
     sleep aid                         a better next night
     Kwikcell Flip                     burn it on a decoy call to shake one wanted star
   CARRIED OR WORN  (automatic)
     slim jim, relay box, pick sets    easier hotwiring and lock picking
     duffel bag                        ten more pockets
     umbrella, rain gear               stay dry in the rain;  winter clothes: stay warm below 4°C
     wallet                            thieves get less of your cash
     ski mask                          witnesses struggle to place you; nobody likes talking to one
     pepper spray, stun baton          drop a civilian in one hit                                            */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, world = HC.world, px = HC.px;
  const P = () => HC.state.player, S = () => HC.state.items, prod = (id) => HC.inv.product(id);
  const toast = (t, k) => HC.ui.toast(t, k), sfx = (n) => HC.audio && HC.audio.sfx(n);
  const IT = (HC.items = {});
  const fresh = () => ({ scanner: false, light: false, charm: null, sleepAid: 0, read: {}, used: {}, tags: [], cased: {}, photo: {}, wetT: -1e9, coldDay: -1 });

  /* ---------- helpers ---------- */
  const carried = (fn) => HC.inv.list((pr) => pr && fn(pr));
  const best = (key) => carried((pr) => pr.use && pr.use[key]).reduce((n, i) => Math.max(n, prod(i.id).use[key]), 0);
  const tagOf = (pr, t) => !!(pr && pr.tags && pr.tags.includes(t));
  const wornTag = (t) => { const w = P().worn || {}; for (const k in w) { const it = HC.inv.byUid(w[k]); if (it && tagOf(prod(it.id), t)) return true; } return false; };
  const atHomeWith = (f) => { const m = world.cur; return !!(m && m.home && HC.realestate && HC.realestate.atHome() && m.objs && m.objs.some((o) => o.func === f)); };
  const closeInv = () => { const t = HC.ui.topModal && HC.ui.topModal(); if (t && t.tag === 'inv') t.close(); };
  const charge = (it, n) => { it.cond = (it.cond == null ? 100 : it.cond) - n; if (it.cond <= 0.5) { HC.inv.remove(it.uid, 1); return true; } HC.bus.emit('inv'); return false; };
  function veh() {
    const tr = HC.traffic; if (!tr) return null; const pv = tr.playerVeh && tr.playerVeh(); if (pv) return pv;
    if (!world.cur.outdoor) return null; const p = P(); return tr.nearest(p.x, p.y, 44, (v) => !!v.e) || null;
  }
  const setVeh = (v, k, val) => { v[k] = val; if (v.e) v.e[k] = Math.round(val * 100) / 100; };
  const kind = (pr) => {
    if (pr.sub === 'cameras') return 'camera'; if (tagOf(pr, 'flashlight')) return 'light'; if (tagOf(pr, 'scout')) return 'scout'; if (tagOf(pr, 'graffiti')) return 'spray';
    if (pr.id === 'gripwell_duct_tape') return 'tape'; if (pr.id === 'kwik_kwikcell_flip') return 'burner';
    if (pr.cat === 'electronics' && tagOf(pr, 'pc')) return 'pc'; if (pr.cat === 'electronics' && pr.sub === 'phones' && /kwikcell/.test(pr.id)) return 'phone';
    return null;
  };
  IT.masked = () => wornTag('mask');
  IT.dry = () => HC.inv.hasTag('rain') || wornTag('rain');
  IT.cased = (bid) => { const d = S().cased[bid]; return d != null && HC.time.day - d <= 3; };
  IT.walletMul = () => (carried((pr) => pr.sub === 'wallet').length ? 0.4 : 1);
  IT.charm = () => { const c = S().charm; return c && c.until > HC.time.min ? c.lvl : 0; };

  /* what the Use button says, and the one-line note in the item panel */
  IT.verb = function (pr) {
    const u = pr.use || {}, k = kind(pr);
    if (u.pack) return 'Open'; if (u.scanner) return S().scanner ? 'Switch off' : 'Switch on'; if (k === 'light') return S().light ? 'Switch off' : 'Switch on';
    if (k === 'camera') return 'Take a photo'; if (k === 'scout') return 'Case a place'; if (k === 'spray') return 'Tag'; if (k === 'tape') return 'Patch the car'; if (k === 'burner') return 'Decoy call';
    if (k === 'pc' || k === 'phone' || u.pc || u.phone) return 'Open'; if (u.fuel) return 'Pour'; if (u.vehicleRepair || u.repair) return 'Fix the car';
    if (u.news || u.map || (u.mins && !u.skill)) return 'Read'; if (u.needs === 'console') return 'Play'; if (u.needs === 'music') return 'Play'; if (u.fun && pr.cat === 'electronics') return u.fun > 4 ? 'Play' : 'Listen';
    if (u.charm) return 'Spray'; if (u.lockpick || u.carjack || u.carry) return null;
    return pr.use ? 'Use' : null;
  };
  IT.info = function (pr) {
    const u = pr.use || {}, k = kind(pr);
    if (u.carjack) return 'easier hotwiring'; if (u.lockpick) return 'easier lock picking'; if (u.carry) return '+' + u.carry + ' pockets'; if (u.scanner) return 'police on your map';
    if (u.pack) return u.n + (u.n > 1 ? ' pulls' : ' pull'); if (u.fuel) return '+' + u.fuel + ' L fuel'; if (u.vehicleRepair) return '+' + u.vehicleRepair + '% car condition'; if (u.repair) return 'roadside repairs';
    if (u.charm) return 'charm for 8 h'; if (u.sleep) return 'better sleep'; if (u.needs) return 'needs a ' + ({ console: 'console', music: 'stereo', wash: 'bath or shower' })[u.needs] + ' at home'; if (u.map) return 'sets waypoints';
    if (u.pc || k === 'pc') return 'work anywhere'; if (k === 'camera') return 'posts to Loop'; if (k === 'light') return 'lights the dark'; if (k === 'scout') return 'longer alarm window'; if (k === 'spray') return '4 tags a can';
    if (k === 'tape') return '+5% car condition'; if (k === 'burner') return 'shakes one star'; if (tagOf(pr, 'rain')) return 'keeps you dry'; if (tagOf(pr, 'winter')) return 'keeps you warm';
    if (pr.sub === 'wallet') return 'thieves take less'; if (tagOf(pr, 'mask')) return 'hides your face'; if (tagOf(pr, 'stun')) return 'drops a civilian in one hit'; if (tagOf(pr, 'cutters')) return 'forces shop doors';
    return null;
  };

  /* ---------- Use: returns a message, true (handled, no message) or undefined (not ours) ---------- */
  IT.use = function (uid) {
    const it = HC.inv.byUid(uid), pr = it && prod(it.id); if (!pr) return undefined;
    const u = pr.use || {}, k = kind(pr), PL = HC.player, s = S(), day = HC.time.day;
    if (pr.eat || u.skill) return undefined;
    if (u.pack) return openPack(it, pr);
    if (u.phone || k === 'phone') { closeInv(); HC.phone.show(); return true; }
    if (u.pc || k === 'pc') { closeInv(); HC.ui.choose(pr.name, [{ label: 'Go online', sub: 'Beacon search and the Port Verity web', onPick: () => HC.web.open() }, { label: 'Apps', sub: 'Banking, Tradewise, Parcel, Hirewire', onPick: () => HC.phone.show(true) }].concat(HC.jobs && HC.jobs.freelanceUI ? [{ label: 'Pick up freelance work', sub: 'Paid gigs from wherever you are sitting', onPick: () => HC.jobs.freelanceUI() }] : [])); return true; }
    if (u.scanner) { s.scanner = !s.scanner; sfx('click'); return s.scanner ? 'Scanner on. Units show in blue on your map.' : 'Scanner off.'; }
    if (k === 'light') { s.light = !s.light; sfx('click'); return s.light ? 'Flashlight on.' : 'Flashlight off.'; }
    if (u.fuel || u.vehicleRepair || u.repair || k === 'tape') return carWork(it, pr, u, k);
    if (k === 'camera') return photo(pr);
    if (k === 'scout') return scout();
    if (k === 'spray') return spray(it, pr);
    if (k === 'burner') {
      const p = P(); if (!p.wanted) return 'Nobody is looking for you.'; if (p.wanted > 3) return 'Too hot for a decoy. They know exactly who they want.'; if (HC.police && HC.police.seen && HC.police.seen()) return 'Not while they can see you.';
      p.wanted--; HC.state.crime.heatT = 0; HC.inv.remove(uid, 1); sfx('click'); return p.wanted ? 'You call in a sighting across town and snap the phone in half. One star gone.' : 'You call in a sighting across town and snap the phone. They have lost you.';
    }
    if (u.news) { closeInv(); const n = (HC.state.news || []).slice(0, 6).filter((x) => x.head); HC.inv.remove(uid, 1); HC.time.skip(u.mins || 15); PL.applyEffects({ fun: u.fun || 2 }); HC.ui.alert('The Verity Ledger', n.length ? n.map((x) => '<p><b>' + x.head + '</b>' + (x.body ? '<br><span class="mut sm">' + x.body + '</span>' : '') + '</p>').join('') : 'A slow news day.'); return true; }
    if (u.map) return atlas();
    if (u.sleep) { s.sleepAid = day; PL.applyEffects({ stress: u.stress || 0 }); HC.inv.remove(uid, 1); return 'Taken. The next sleep will be a deep one.'; }
    if (u.charm) { s.charm = { lvl: u.charm, until: HC.time.min + 480 }; PL.applyEffects({ hygiene: u.hygiene || 0 }); const gone = charge(it, 10); sfx('good'); return 'You smell expensive. People warm to you for the next eight hours.' + (gone ? ' That was the last of the bottle.' : ''); }
    if (u.needs) {
      const f = u.needs, nm = { console: 'console', music: 'stereo', wash: 'bath or shower' }[f];
      if (!atHomeWith(f)) return 'You need a ' + nm + ' at home for that.';
      const fx = { fun: u.fun || 0, stress: u.stress || 0, hygiene: f === 'wash' ? 100 : 0, energy: f === 'console' ? -3 : 0 }; closeInv();
      HC.services.activity({ title: f === 'wash' ? 'A long, fizzing bath' : f === 'music' ? 'Side A, then side B' : pr.name, mins: f === 'music' ? 40 : f === 'wash' ? 35 : 60, effects: fx, text: f === 'music' ? pr.name + ' on the turntable.' : f === 'wash' ? 'The water went a strange colour and you did not mind.' : 'One more level turned into six.' });
      if (f === 'wash') HC.inv.remove(uid, 1); return true;
    }
    if (u.mins && pr.cat === 'book') {                      /* novels, magazines, the journal */
      const keep = pr.price >= 7, key = 'r:' + pr.id;
      if (keep && s.used[key] === day) return 'You have had enough of that one for today.';
      const again = keep && s.read[pr.id], m = again ? 0.5 : 1; closeInv();
      HC.services.activity({ title: (again ? 'Rereading ' : '') + pr.name, mins: Math.max(10, Math.round(u.mins / 2)), effects: { fun: Math.round((u.fun || 0) * m), stress: Math.round((u.stress || 0) * m), energy: -2 }, text: again ? 'Still good the second time.' : 'A few chapters. Time well spent.' });
      if (keep) { s.read[pr.id] = 1; s.used[key] = day; } else HC.inv.remove(uid, 1); return true;
    }
    if (u.fun && pr.cat === 'electronics') {                /* earbuds, headphones, the handheld: kept, not consumed */
      const key = 'f:' + pr.id + ':' + day + ':' + (HC.time.hour >> 2); if (s.used[key]) return 'You have had your fill for now. Try again later.';
      s.used[key] = 1; const game = u.fun > 4; HC.time.skip(game ? 30 : 15); PL.applyEffects(game ? { fun: u.fun, stress: -4, energy: -2 } : { fun: u.fun * 3, stress: -u.fun * 2 }); sfx('good');
      return game ? 'Half an hour on the ' + pr.name + '.' : 'A few songs on the ' + pr.name + '.';
    }
    if (u.lockpick) return 'Keep it on you. It makes lock picking easier.'; if (u.carjack) return 'Keep it on you. It makes hotwiring easier.'; if (u.carry) return 'Keep it on you. It adds ' + u.carry + ' pockets.';
    return undefined;
  };

  /* ---------- packs ---------- */
  function openPack(it, pr) {
    const pulls = HC.catalog.openPack(pr.id); if (!pulls.length) return 'Empty. Somebody got here first.';
    const home = HC.realestate && HC.realestate.atHome(), need = new Set(pulls.filter((id) => !HC.inv.has(id) || !prod(id).stack)).size;
    if (!home && need > HC.inv.free() + 1) return 'Not enough room for ' + pulls.length + ' pulls. Open it at home and the overflow goes to storage.';
    HC.inv.remove(it.uid, 1); closeInv(); sfx('good');
    const count = {}; let val = 0, top = null;
    for (const id of pulls) { HC.inv.add(id, 1, { silent: true, toStorage: HC.inv.free() <= 0 && !HC.inv.has(id) }); count[id] = (count[id] || 0) + 1; const q = prod(id); val += q.price; if (!top || q.price > top.price) top = q; }
    const rows = Object.keys(count).sort((a, b) => prod(b).price - prod(a).price).slice(0, 14).map((id) => { const q = prod(id); return '<div class="row sb"><span class="rar-' + (q.rarity || 'common') + '">' + q.name + (count[id] > 1 ? ' ×' + count[id] : '') + '</span><span class="num mut">' + HC.money(q.price) + '</span></div>'; }).join('');
    HC.ui.alert(pr.name, rows + (Object.keys(count).length > 14 ? '<div class="mut sm">…and ' + (Object.keys(count).length - 14) + ' more.</div>' : '') + '<p class="sm mut">Shelf price of the lot: ' + HC.money(val) + ' against ' + HC.money(pr.price) + ' paid. Best pull: ' + top.name + '.</p>');
    HC.player.applyEffects({ fun: Math.min(12, 3 + pulls.length) }); return true;
  }

  /* ---------- cars ---------- */
  function carWork(it, pr, u, k) {
    const v = veh(); if (!v) return 'Stand by your car, or sit in one, to use that.';
    const m = v.m || D.vehicles[v.model] || {}, nm = m.name || 'car';
    if (u.fuel) { if (m.electric || !m.fuelCap) return 'The ' + nm + ' does not take fuel.'; if (v.fuel >= m.fuelCap - 0.5) return 'The tank is already full.'; setVeh(v, 'fuel', Math.min(m.fuelCap, v.fuel + u.fuel)); HC.inv.remove(it.uid, 1); sfx('good'); return u.fuel + ' litres into the ' + nm + '. Tank at ' + Math.round((v.fuel / m.fuelCap) * 100) + '%.'; }
    if (u.vehicleRepair || k === 'tape') { const n = u.vehicleRepair || 5, cap = k === 'tape' ? 50 : 100; if (v.cond >= cap) return k === 'tape' ? 'Tape will not improve on that.' : 'The ' + nm + ' does not need it.'; setVeh(v, 'cond', Math.min(cap, v.cond + n)); HC.inv.remove(it.uid, 1); sfx('good'); return 'The ' + nm + ' is at ' + Math.round(v.cond) + '% condition.'; }
    /* toolkits: a roadside repair you do yourself, once a day per car, and only so far */
    const cap = u.repair >= 2 ? 100 : 85, key = 'fix:' + (v.uid || v.id), s = S();
    if (!v.e) return 'Not on a car that is not yours.'; if (HC.traffic.playerVeh()) return 'Get out and open the bonnet first.';
    if (v.cond >= cap) return u.repair >= 2 ? 'The ' + nm + ' does not need it.' : 'That is as far as this kit will take it. A garage or a better set does the rest.';
    if (s.used[key] === HC.time.day) return 'You have already worked on the ' + nm + ' today.';
    closeInv();
    HC.minigames.start('repair', { level: HC.clamp(Math.ceil((m.prestige || 20) / 25), 1, 5), secs: 40, title: 'Roadside repair — ' + nm }, (r) => {
      s.used[key] = HC.time.day; HC.time.skip(60); const gain = Math.round((8 + u.repair * 10 + HC.player.level('mechanics') * 2) * HC.clamp(r.score, 0.2, 1));
      setVeh(v, 'cond', Math.min(cap, v.cond + gain)); HC.player.addSkill('mechanics', 20 + gain); HC.player.applyEffects({ energy: -8, hygiene: -10 });
      toast('An hour under the bonnet. The ' + nm + ' is at ' + Math.round(v.cond) + '%.', 'good');
    });
    return true;
  }

  /* ---------- camera ---------- */
  const WHEN = (h) => (h < 5 ? 'in the small hours' : h < 8 ? 'at first light' : h < 12 ? 'this morning' : h < 17 ? 'this afternoon' : h < 20 ? 'at golden hour' : 'after dark');
  const SHOT = ['{p} {w}. No filter.', '{p}, {w}.', 'Caught {p} {w}.', '{p} looking like itself {w}.', 'Port Verity does not have a bad side. {p}, {w}.'];
  function photo(pr) {
    const p = P(), m = world.cur, s = S(), dn = m.outdoor ? world.city.districtAt(p.x, p.y) : null;
    const place = m.outdoor ? (D.districts[dn] || {}).name || 'The city' : m.name || (m.b && world.city.bById[m.b] && world.city.bById[m.b].def.name) || 'Indoors';
    const tier = pr.price >= 2000 ? 4 : pr.price >= 700 ? 3 : pr.price >= 200 ? 2 : 1, key = (dn || m.id) + ':' + HC.time.day;
    if (s.photo[key] >= 2) return 'You have photographed this to death today. Try somewhere else.';
    s.photo[key] = (s.photo[key] || 0) + 1; for (const k2 in s.photo) if (+k2.split(':').pop() < HC.time.day - 1) delete s.photo[k2];
    const wx = HC.env && m.outdoor ? (HC.env.rain > 0.3 ? ' Rain on the lens.' : HC.env.fog > 0.4 ? ' Fog doing the work.' : '') : '';
    const post = HC.social.playerPost(SHOT[(Math.random() * SHOT.length) | 0].replace('{p}', place).replace('{w}', WHEN(HC.time.hour)) + wx);
    const so = HC.state.social, gain = s.photo[key] === 1 ? tier + ((Math.random() * tier) | 0) : 0;
    if (post) post.likes += tier * 2; so.followers += gain; HC.time.skip(10); HC.player.applyEffects({ fun: 3 + tier, stress: -2 }); sfx('click'); HC.render.flash && m.outdoor === false && HC.render.flash(0.35);
    return 'Posted to Loop.' + (gain ? ' +' + gain + ' follower' + (gain > 1 ? 's' : '') + '.' : '');
  }

  /* ---------- binoculars ---------- */
  function scout() {
    const m = world.cur, p = P(); if (!m.outdoor) return 'Nothing to case from in here.';
    let b = null, bd = 150;
    for (const x of world.city.buildings) { const d = x.def; if (!(d.shop || d.kind === 'shop' || d.kind === 'food')) continue; const dd = Math.hypot(x.door.tx * 16 + 8 - p.x, x.door.ty * 16 - p.y); if (dd < bd) { bd = dd; b = x; } }
    if (!b) return 'No shopfront in view.';
    if (bd < 26) return 'Too close. Watch it from across the street.';
    const tier = HC.clamp(b.def.tier || 2, 1, 5); S().cased[b.id] = HC.time.day; HC.time.skip(20); HC.player.addSkill('stealth', 10);
    return 'You watch ' + b.def.name + ' for twenty minutes. ' + ['A cheap alarm box.', 'A basic alarm.', 'A monitored alarm.', 'A good alarm, and cameras.', 'The best alarm money buys.'][tier - 1] + ' You know its blind spots for the next three days.';
  }

  /* ---------- spray paint ---------- */
  const GLY = ['x...x...x|xx.xxx.xx|xxxxxxxxx|xxxxxxxxx|.xxxxxxx.', '.xx...xx.|xxxx.xxxx|xxxxxxxxx|.xxxxxxx.|..xxxxx..|...xxx...|....x....', 'xxx..x.x|x.x..x.x|xxx..x.x|x....x.x|x.....x.', '....x....|...xxx...|xxxxxxxxx|.xxxxxxx.|..xx.xx..|.xx...xx.', 'x.....xx.|.x...x..x|..x.x....|...x.....|..x.x...x|.x...xxx.', '.xxxxxx.|x......x|x.x..x.x|x......x|x.xxxx.x|.xxxxxx.'];
  const tagImg = (c, i) => px.cache('tag_' + c + i, () => { const rows = GLY[i % GLY.length].split('|'); return px.sprite(10, rows.length + 1, (g) => { rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'x') { g.fillStyle = px.rgba('#0a0a12', 0.35); g.fillRect(x + 1, y + 1, 1, 1); g.fillStyle = c; g.fillRect(x, y, 1, 1); } }); }); });
  const PAINT = { black: '#1b1b22', chrome: '#cfd6de', hot_pink: '#ff4fa3', cobalt: '#2f6bff' };
  function spray(it, pr) {
    const m = world.cur, p = P(), s = S(); if (!m.outdoor) return 'Not indoors. Somebody lives here.'; if (p.veh) return 'Get out of the car first.';
    const c = PAINT[Object.keys(PAINT).find((k) => pr.id.endsWith(k)) || 'black'];
    let t = null;
    for (const b of world.city.buildings) if (p.y > b.base - 1 && p.y < b.base + 14 && p.x > b.x + 6 && p.x < b.x + b.pw - 6 && Math.abs(p.x - (b.door.tx * 16 + 8)) > 14) { t = { x: Math.round(p.x - 5), y: b.base - 8 - ((Math.random() * 2) | 0), w: b.base }; break; }
    if (!t) t = { x: Math.round(p.x - 5), y: Math.round(p.y + 2) };
    if (s.tags.some((q) => Math.abs(q.x - t.x) < 9 && Math.abs(q.y - t.y) < 8)) return 'There is already a tag right here.';
    t.c = c; t.i = (Math.random() * GLY.length) | 0; s.tags.push(t); if (s.tags.length > 30) s.tags.shift();
    const gone = charge(it, 25); sfx('spray'); HC.player.applyEffects({ fun: 6, stress: -4 });
    const seen = HC.crime.commit('vandalism', { sev: 1, quiet: true, value: 60 });
    return (t.w ? 'Your mark is on the wall.' : 'Your mark is on the pavement.') + (seen ? '' : ' Nobody saw.') + (gone ? ' The can is empty.' : '');
  }

  /* ---------- street atlas ---------- */
  function atlas() {
    const m = world.cur, p = P(); if (!m.outdoor) return 'Step outside to get your bearings first.';
    const near = {}; for (const b of world.city.buildings) { const k = b.def.kind || 'other', d = Math.hypot(b.door.tx * 16 + 8 - p.x, b.door.ty * 16 - p.y); if (!near[k] || d < near[k].d) near[k] = { b, d }; }
    const opts = Object.keys(near).sort().map((k) => { const n = near[k]; return { label: k.charAt(0).toUpperCase() + k.slice(1), sub: 'Nearest: ' + n.b.def.name, right: Math.round(n.d / 16) * 2 + ' m', onPick: () => { P().waypoint = { x: n.b.door.tx * 16 + 8, y: n.b.door.ty * 16 + 8, label: n.b.def.name }; toast('Waypoint set: ' + n.b.def.name, 'good'); } }; });
    closeInv(); HC.ui.choose('Port Verity Street Atlas', opts, { sub: 'The nearest of each kind of place from where you are standing.' }); return true;
  }

  /* ---------- wiring into the other systems ---------- */
  function wire() {
    const inv = HC.inv, use0 = inv.use, cap0 = inv.capacity;
    inv.use = function (uid) { let r; try { r = IT.use(uid); } catch (e) { console.error('[items]', e); } return r !== undefined ? r : use0(uid); };
    inv.capacity = function () { return cap0() + best('carry'); };
    /* pick sets and car tools make the minigames easier */
    const mg0 = HC.minigames.start;
    HC.minigames.start = function (type, o, cb) {
      if (type === 'hotwire' || type === 'lockpick') { const t = type === 'hotwire' ? best('carjack') : Math.max(0, best('lockpick') - 1); if (t) o = Object.assign({}, o, { level: Math.max(1, (o.level || 1) - t), secs: (o.secs || 20) + t * 4 }); }
      return mg0.call(this, type, o, cb);
    };
    /* a mask: civilians often cannot place you (police still can) */
    const C = HC.crime, commit0 = C.commit;
    C.commit = function (k, o) { o = o || {}; if (o.seen == null && IT.masked()) { const p = P(), x = o.x == null ? p.x : o.x, y = o.y == null ? p.y : o.y; if (!(HC.police && HC.police.sees && HC.police.sees(x, y)) && Math.random() < 0.45) o = Object.assign({}, o, { seen: false }); } return commit0.call(C, k, o); };
    /* stun weapons put a civilian on the floor in one hit */
    const N = HC.npc, hurt0 = N.hurt;
    N.hurt = function (a, dmg, src) { if (src === 'player' && a && !a._cop && HC.combat && HC.combat.isDrawn()) { const c = HC.combat.weapon(); if (c && tagOf(c.pr, 'stun')) dmg = Math.max(dmg, a.hp); } return hurt0.call(N, a, dmg, src); };
    /* a sleep aid deepens the next sleep */
    const RE = HC.realestate; if (RE && RE.sleep) { const sl0 = RE.sleep; RE.sleep = function (comfort) { const s = S(); if (s.sleepAid && HC.time.day - s.sleepAid <= 1) { comfort = (comfort || 0.6) + 0.2; s.sleepAid = 0; } return sl0.call(RE, comfort); }; }
    HC.hud.markers.push((map) => { if (!S().scanner || !best('scanner') || !HC.police) return null; const out = []; for (const a of HC.police.units) if (!a.down && !a.gone && a.map === map.id) out.push({ x: a.x, y: a.y, c: '#5aa0ff' }); if (map.outdoor) for (const v of HC.police.cars) if (!v.dead && !v.done) out.push({ x: v.x, y: v.y, c: '#5aa0ff', big: true }); return out; });
  }

  /* ---------- weather on your back ---------- */
  function tick() {
    const m = world.cur, e = HC.env, p = P(), s = S(); if (!m || !m.outdoor || p.veh || !e || HC.player.sleeping || HC.ui.titleActive) return;
    if (e.rain > 0.2 || e.snow > 0.2) { if (!IT.dry()) { HC.player.applyEffects({ stress: 0.06, energy: -0.03 }); if (HC.time.min - s.wetT > 360) { s.wetT = HC.time.min; toast('You are getting soaked. An umbrella would keep you dry.', 'bad'); } } }
    if (e.temp <= 3 && !wornTag('winter')) { HC.player.applyEffects({ energy: -0.04, stress: 0.03 }); if (s.coldDay !== HC.time.day) { s.coldDay = HC.time.day; toast('It is ' + e.temp + '°C and you are not dressed for it. A coat, scarf or beanie would help.', 'bad'); } }
  }
  const umbImg = (c) => px.cache('umb_' + c, () => px.sprite(17, 16, (g) => { g.fillStyle = '#15151c'; g.fillRect(12, 5, 1, 9); g.fillStyle = c; g.fillRect(4, 0, 9, 1); g.fillRect(2, 1, 13, 1); g.fillRect(1, 2, 15, 1); g.fillRect(0, 3, 17, 2); g.fillStyle = px.rgba('#ffffff', 0.3); g.fillRect(4, 1, 5, 1); g.fillRect(2, 2, 4, 1); g.fillRect(1, 3, 2, 1); g.fillStyle = px.rgba('#000000', 0.3); for (let i = 0; i < 17; i += 4) g.fillRect(i, 4, 1, 1); }));
  function draw(R, map) {
    const s = S(), p = P(); if (!s) return;
    if (map.outdoor && s.tags.length) for (const t of s.tags) { const img = tagImg(t.c, t.i); if (t.w) R.add(t.w + 0.4, img, t.x, t.y, { occ: false }); else R.addFn(-1e7 + 4, (g, cx, cy) => { g.globalAlpha = 0.8; g.drawImage(img, Math.round(t.x - cx), Math.round(t.y - cy)); g.globalAlpha = 1; }); }
    if (p.veh) return;
    const e = HC.env || {};
    if (map.outdoor && (e.rain > 0.2 || e.snow > 0.2)) { const u = carried((pr) => pr.sub === 'umbrella' || (pr.cat === 'accessory' && tagOf(pr, 'rain')))[0]; if (u) R.add(p.y + 0.2, umbImg(prod(u.id).price > 100 ? '#9a7440' : '#3f527c'), Math.round(p.x) - 8, Math.round(p.y) - 28 - (HC.player.lift | 0), { occ: false }); }
    if (s.light && HC.inv.hasTag('flashlight')) { const nf = map.outdoor ? e.nf : map.env ? map.env.nf : 0; if (nf > 0.2) { const big = carried((pr) => tagOf(pr, 'flashlight') && pr.price > 50).length, d = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir & 3] || [0, 1]; R.light(p.x + d[0] * (big ? 26 : 18), p.y - 8 + d[1] * (big ? 20 : 14), big ? 62 : 40, '#fff0c4', big ? 0.55 : 0.42); } }
  }

  HC.reg({ id: 'items', newGame(st) { st.items = fresh(); }, onLoad(st) { st.items = Object.assign(fresh(), st.items || {}); }, tick() { tick(); }, draw(R, map) { draw(R, map); } });
  wire();
})();
