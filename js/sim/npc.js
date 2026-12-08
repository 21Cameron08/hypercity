/* HYPERCITY — the people of Port Verity.
   ~430 persistent residents generated deterministically from state.seed (not saved): names, looks, homes, jobs, shifts,
   traits, family/friends. Only relationship deltas, job overrides and hospital stays are saved (state.npc).
   Everybody is simulated all the time: indoors as a record, outdoors as a walker following a cached A* route.
   Only walkers inside the camera are drawn. Entering a building turns the residents inside into actors at the
   interior's posts / seats / browse points.

   API (see the end of the file for the full list): HC.npc.residents, get, actors, near, nearest, rel, addRel,
   remember, known, inBuilding, staffOf, ownerOf, homeOwner, unemployed, sample, setJob, spawn, despawn, moveTo, say,
   hurt, scare, witnesses, talk (js/ui/dialog.js), dialogHooks.                                                      */
(function () {
  'use strict';
  const HC = window.HC, world = HC.world, D = HC.data, T = 16;
  const N = (HC.npc = { residents: [], byId: {}, dialogHooks: [], customs: [], cur: [], ready: false });
  let coarseTicks = 0, cityRef = null, metros = [], places = null, uidN = 0;
  const st = () => HC.state.npc;
  const city = () => world.city;
  const doorPx = (bid) => { const b = city().bById[bid]; return b ? [b.door.tx * T + 8, b.door.ty * T + 9] : null; };

  /* ================================================================ population */
  const WAGE = { owner: 24, clerk: 13, stocker: 13, cashier: 12.5, barista: 13, cook: 16, server: 11.5, host: 13, bartender: 15, teller: 19, manager: 48, trader: 62, receptionist: 18, worker: 30, concierge: 17, guard: 17, dealer: 28, mechanic: 24, valet: 12.5, dj: 30, bouncer: 18, dealer_casino: 16, trainer: 20, barber: 19, artist: 30, masseur: 22, nurse: 34, doctor: 110, pharmacist: 50, registrar: 22, teacher: 36, librarian: 24, police: 33, judge: 90, foreman: 34, hand: 19, unionrep: 28, auctioneer: 45, musician: 20, vendor: 12, exec: 150, agent: 32, counsellor: 26, janitor: 13 };
  const TITLE = { owner: 'Owner', clerk: 'Shop assistant', stocker: 'Stocker', cashier: 'Cashier', barista: 'Barista', cook: 'Cook', server: 'Server', host: 'Host', bartender: 'Bartender', teller: 'Bank teller', manager: 'Manager', trader: 'Trader', receptionist: 'Receptionist', worker: 'Office worker', concierge: 'Concierge', guard: 'Security guard', dealer: 'Salesperson', mechanic: 'Mechanic', valet: 'Parking attendant', dj: 'DJ', bouncer: 'Door staff', dealer_casino: 'Croupier', trainer: 'Trainer', barber: 'Barber', artist: 'Tattoo artist', masseur: 'Therapist', nurse: 'Nurse', doctor: 'Doctor', pharmacist: 'Pharmacist', registrar: 'Registrar', teacher: 'Lecturer', librarian: 'Librarian', police: 'Police officer', judge: 'Judge', foreman: 'Foreman', hand: 'Floor hand', unionrep: 'Union rep', auctioneer: 'Auctioneer', musician: 'Musician', vendor: 'Street vendor', exec: 'Executive', agent: 'Estate agent', counsellor: 'Job counsellor', janitor: 'Janitor' };
  const FAMILY = { owner: 'retail', clerk: 'retail', stocker: 'retail', cashier: 'service', barista: 'service', cook: 'service', server: 'service', host: 'hospitality', bartender: 'hospitality', teller: 'finance', manager: 'office', trader: 'finance', receptionist: 'office', worker: 'office', concierge: 'hospitality', guard: 'police', dealer: 'retail', mechanic: 'trade', valet: 'driver', dj: 'creative', bouncer: 'hospitality', dealer_casino: 'hospitality', trainer: 'service', barber: 'service', artist: 'creative', masseur: 'service', nurse: 'medical', doctor: 'medical', pharmacist: 'medical', registrar: 'office', teacher: 'office', librarian: 'office', police: 'police', judge: 'legal', foreman: 'trade', hand: 'trade', unionrep: 'trade', auctioneer: 'creative', musician: 'creative', vendor: 'service', exec: 'finance', agent: 'office', counsellor: 'office', janitor: 'trade' };
  /* which interior post a role stands at */
  const POST = { owner: ['clerk', 'cashier', 'host', 'bartender', 'barber', 'mechanic', 'trainer', 'dealer', 'cook'], stocker: ['clerk'], barista: ['cashier', 'cook'], hand: ['worker'], exec: ['manager'], agent: ['agent', 'realtor'], teller: ['teller'], trader: ['trader', 'worker'], janitor: ['worker'] };
  /* named proprietors: [building, first, last, gender, extra family staff [[first, gender, role]...]] */
  const OWNERS = [
    ['okafor', 'Chidi', 'Okafor', 'm', [['Ngozi', 'f', 'clerk']]], ['sals', 'Sal', 'Ferrante', 'm', []], ['kessler', 'Irene', 'Kessler', 'f', []],
    ['marchetti', 'Gianni', 'Marchetti', 'm', [['Lucia', 'f', 'host'], ['Paolo', 'm', 'cook']]], ['dorys', 'Dory', 'Whitlock', 'f', []],
    ['gomez', 'Ramona', 'Gomez', 'f', [['Inés', 'f', 'mechanic'], ['Paz', 'f', 'mechanic']]], ['malin', 'Lin', 'Ma', 'f', []], ['petrovic', 'Dragan', 'Petrovic', 'm', []],
    ['mirza', 'Farid', 'Mirza', 'm', []], ['quyen', 'Quyen', 'Tran', 'f', []], ['efua', 'Efua', 'Mensah', 'f', []], ['kofi', 'Kofi', 'Boateng', 'm', []], ['omar', 'Omar', 'Haddad', 'm', []],
    ['hoyt', 'Walt', 'Hoyt', 'm', []], ['macks', 'Mack', 'Dunleavy', 'm', []], ['rosies', 'Rosie', 'Calloway', 'f', []], ['gus', 'Gus', 'Petrakis', 'm', []], ['honestabe', 'Abe', 'Lindqvist', 'm', []],
    ['fitzroy', 'Nell', 'Fitzroy', 'f', []], ['dogeared', 'Maren', 'Aldous', 'f', []], ['sultan', 'Selim', 'Sultan', 'm', []], ['salvage', 'Dez', 'Pruitt', 'm', []]
  ];
  /* the east side (buildings flagged x): generated in a second pass so the original city never changes */
  const OWNERS_X = [['spicegate', 'Amara', 'Diallo', 'f', []], ['tandoor', 'Rajan', 'Pillai', 'm', [['Meena', 'f', 'host']]], ['needle', 'Bao', 'Nguyen', 'm', []], ['anatolia', 'Leyla', 'Demir', 'f', []],
    ['empanada', 'Marisol', 'Vega', 'f', []], ['crabshack', 'Hank', 'Pelletier', 'm', []], ['fathom', 'Odell', 'Marsh', 'm', []], ['doughbros', 'Nico', 'Russo', 'm', [['Dante', 'm', 'cook']]],
    ['sundaybest', 'Clarence', 'Boone', 'm', []], ['griddle', 'Patsy', 'Lund', 'f', []], ['millhard', 'Earl', 'Whitcombe', 'm', []]];
  const OWNERS_Y = [['coyles', 'Declan', 'Coyle', 'm', []], ['finalbell', 'Rosa', 'Maldonado', 'f', []], ['foundryfranks', 'Frank', 'Sobol', 'm', [['Tessa', 'f', 'cook']]], ['baseline', 'Andre', 'Whitlock', 'm', []]];
  const HOUSES_X = ['tern3', 'wren4', 'maple3', 'maple9', 'orchard4'];      /* family homes that are lived in, so not for sale */
  /* mansion households that are NOT for sale */
  const TYCOONS = [['hawthorne', 'Cornelius', 'Hawthorne', 'm', 'fvn'], ['solenne', 'Vivienne', 'Solenne', 'f', 'spiretower'], ['sterling', 'Augustus', 'Sterling', 'm', 'aurum']];
  const UNI_B = { bun1: 'bunbaron', bun2: 'bunbaron', drip1: 'drip', drip2: 'drip', freshway: 'freshway', freshway2: 'freshway', pennywise: 'pennywise' };
  const UNI_R = { cook: 'chef', server: 'server', host: 'server', mechanic: 'mechanic', foreman: 'construction', hand: 'warehouse', police: 'police', guard: 'guard', doctor: 'doctor', nurse: 'nurse', pharmacist: 'doctor', bartender: 'bartender', dealer_casino: 'dealer', bouncer: 'bouncer', valet: 'valet', teller: 'teller', manager: 'suit_exec', trader: 'suit_exec', exec: 'suit_exec', judge: 'suit_exec', janitor: 'janitor', vendor: null };

  function spans(hours) {
    let o = hours[0], c = hours[1];
    if (o === 0 && c >= 24) return [[6, 14], [14, 22], [22, 6]];
    const len = c - o; if (len <= 12.5) return [[o - 0.5, c]];
    const mid = Math.round(o + len / 2); return [[o - 0.5, mid], [mid, c]];
  }
  const norm = (s) => [((s[0] % 24) + 24) % 24, ((s[1] % 24) + 24) % 24];
  /* role templates per building kind: [role, count, when ('all' every shift | 'day' first | 'eve' last), priority] */
  function rolesFor(def) {
    const k = def.kind, small = def.w <= 6 && !def.corp, L = [];
    const A = (role, n, when, pri) => L.push([role, n || 1, when || 'all', pri || 0]);
    if (k === 'shop' || k === 'gas') { if (small) { A('clerk', 1, 'all', 0); } else { A('clerk', 1, 'all', 0); A('stocker', 1, 'day', 2); A('clerk', 1, 'day', 3); } if (def.tier >= 4) A('guard', 1, 'day', 2); }
    else if (k === 'food') {
      if (def.serve === 'bar') { A('bartender', 1, 'all', 0); A('bartender', 1, 'eve', 2); }
      else if (def.serve === 'table') { A('cook', 1, 'all', 0); A('server', 1, 'all', 0); A('server', 1, 'eve', 1); A('host', 1, 'eve', 2); A('cook', 1, 'eve', 3); }
      else { A(def.menu === 'cafe' ? 'barista' : 'cashier', 1, 'all', 0); A('cook', 1, 'all', 1); }
    }
    else if (k === 'bank') { A('teller', 3, 'day', 0); A('manager', 1, 'day', 0); A('guard', 1, 'day', 1); }
    else if (k === 'broker') { A('trader', 6, 'day', 1); A('receptionist', 1, 'day', 0); A('manager', 1, 'day', 0); }
    else if (k === 'office') { A('receptionist', 1, 'day', 0); A('worker', 5, 'day', 1); A('manager', 1, 'day', 0); A('janitor', 1, 'eve', 3); }
    else if (k === 'tower') { A('receptionist', 1, 'day', 0); A('guard', 1, 'all', 1); }
    else if (k === 'apt') { if (def.tier >= 4) { A('concierge', 1, 'all', 1); A('guard', 1, 'eve', 2); } }
    else if (k === 'hotel') { A('concierge', 1, 'all', 0); if (def.tier >= 4) A('guard', 1, 'eve', 2); }
    else if (k === 'motel') { A('concierge', 1, 'all', 0); }
    else if (k === 'dealer') { A('dealer', 1, 'all', 0); if (def.dealer === 'new' || def.dealer === 'exotic') A('dealer', 1, 'day', 2); }
    else if (k === 'garage') { A('mechanic', 2, 'day', 0); }
    else if (k === 'parking') { A('valet', 1, 'all', 0); }
    else if (k === 'club') { A('dj', 1, 'all', 0); A('bartender', 1, 'all', 0); A('bouncer', 1, 'all', 0); }
    else if (k === 'casino') { A('dealer_casino', 4, 'all', 0); A('cashier', 1, 'all', 0); A('bartender', 1, 'all', 1); A('guard', 2, 'all', 1); }
    else if (k === 'arcade') { A('clerk', 1, 'all', 0); }
    else if (k === 'cinema') { A('clerk', 1, 'all', 0); A('cashier', 1, 'all', 1); }
    else if (k === 'arena') { A('clerk', 1, 'all', 0); A('cashier', 1, 'all', 0); A('guard', 2, 'all', 1); A('janitor', 1, 'eve', 2); }
    else if (k === 'sportsbook') { A('clerk', 2, 'all', 0); A('bartender', 1, 'all', 1); }
    else if (k === 'venue') { A('musician', 2, 'all', 1); A('bartender', 1, 'all', 0); A('bouncer', 1, 'all', 0); }
    else if (k === 'gym') { A('trainer', 1, 'all', 0); }
    else if (k === 'barber') { A('barber', 2, 'day', 0); }
    else if (k === 'tattoo') { A('artist', 1, 'all', 0); }
    else if (k === 'spa') { A('receptionist', 1, 'all', 0); A('masseur', 1, 'day', 1); }
    else if (k === 'hospital') { A('receptionist', 1, 'all', 0); A('nurse', 1, 'all', 0); A('doctor', 1, 'all', 0); A('pharmacist', 1, 'day', 1); }
    else if (k === 'college') { A('registrar', 1, 'day', 0); A('teacher', 1, 'all', 0); }
    else if (k === 'library') { A('librarian', 1, 'all', 0); }
    else if (k === 'police') { A('police', 3, 'all', 0); A('police', 2, 'day', 1); }
    else if (k === 'cityhall') { A('clerk', 3, 'day', 0); A('judge', 1, 'day', 0); A('guard', 1, 'day', 1); }
    else if (k === 'storage') { A('clerk', 1, 'day', 0); }
    else if (k === 'warehouse') { A('foreman', 1, 'day', 0); A('hand', 3, 'day', 0); A('hand', 2, 'eve', 2); }
    else if (k === 'factory') { A('foreman', 1, 'day', 0); A('hand', 6, 'day', 0); A('hand', 4, 'eve', 2); }
    else if (k === 'salvage') { A('clerk', 1, 'day', 0); }
    else if (k === 'construction') { A('foreman', 1, 'day', 0); }
    else if (k === 'hall') { A('unionrep', 1, 'day', 0); }
    else if (k === 'auction') { A('auctioneer', 1, 'day', 0); A('clerk', 1, 'day', 0); }
    else if (k === 'countryclub') { A('concierge', 1, 'all', 0); A('bartender', 1, 'all', 0); A('server', 1, 'eve', 2); }
    return L;
  }
  const WEEKDAYS = [0, 1, 2, 3, 4], ALLDAYS = [0, 1, 2, 3, 4, 5, 6];
  function buildSlots(rng, ext) {
    const slots = [], B = D.buildings, edge = D.grid.coreW * T, yardsPx = D.grid.yardsX * T;
    const office9 = { bank: 1, broker: 1, office: 1, tower: 1, cityhall: 1, college: 1, construction: 1, hall: 1 };
    for (const id in B) {
      const def = B[id], sp = spans(def.hours || [8, 20]); if ((def.x || 0) !== ext) continue;
      for (const [role, n, when, pri] of rolesFor(def)) {
        const idxs = when === 'all' ? sp.map((_, i) => i) : when === 'day' ? [0] : [sp.length - 1];
        for (const si of idxs) for (let k = 0; k < n; k++) {
          const core = pri === 0 && !office9[def.kind];
          slots.push({ b: id, role, shift: norm(sp[si]), days: office9[def.kind] ? WEEKDAYS : core ? ALLDAYS : null, pri: pri + (si > 0 && when === 'all' ? 0.2 : 0) + k * 0.05 });
        }
      }
      if (def.floors) for (const fl of def.floors) {
        const law = fl.law, fin = fl.fin;
        if (fl.kind === 'office') { slots.push({ b: id, floor: fl.id, role: 'receptionist', shift: [8.5, 17.5], days: WEEKDAYS, pri: 0 }); slots.push({ b: id, floor: fl.id, role: fl.exec ? 'exec' : 'manager', shift: [8.5, 18], days: WEEKDAYS, pri: 0, wage: law ? 95 : fin ? 110 : null }); for (let k = 0; k < 4; k++) slots.push({ b: id, floor: fl.id, role: fin ? 'trader' : 'worker', shift: [8.5, 17.5], days: WEEKDAYS, pri: 1 + k * 0.1, wage: law ? 58 : null, title: law ? 'Associate lawyer' : fin ? 'Analyst' : fl.id === 'brannigan' ? 'Accountant' : null }); }
        else { slots.push({ b: id, floor: fl.id, role: fl.kind === 'realtor' ? 'agent' : 'counsellor', shift: [8.5, 17.5], days: WEEKDAYS, pri: 0 }); slots.push({ b: id, floor: fl.id, role: 'worker', shift: [8.5, 17.5], days: WEEKDAYS, pri: 1 }); }
      }
    }
    /* street vendors + market stalls stand at their cart */
    city().spots.forEach((s, i) => { if ((s.t === 'vendor' || s.t === 'stall') && (s.x < edge ? 0 : s.x < yardsPx ? 1 : 2) === ext) slots.push({ b: null, pt: s.t === 'stall' ? [s.x - 22, s.y - 4] : [s.x - 6, s.y - 30], spot: i, role: 'vendor', shift: s.t === 'stall' || (s.menu && /kebab|boba/.test(s.menu)) ? [11, 23] : [9, 20], days: ALLDAYS, pri: 0.5, title: s.label }); });
    return slots;
  }

  function generate(seed) {
    let rng = HC.RNG((seed ^ 0x51ed270b) >>> 0); const B = D.buildings, C = city(), edge = D.grid.coreW * T, eastPx = D.grid.eastW * T, yardsPx = D.grid.yardsX * T;
    N.residents = []; N.byId = {}; uidN = 0;
    const mk = (first, last, g, o) => {
      o = o || {};
      const r = { id: 'r' + uidN++, first, last, name: first + ' ' + last, g, age: o.age || rng.pick(['young', 'adult', 'adult', 'adult', 'old']), wealth: 2, traits: [], home: null, work: null, links: { family: [], friends: [], rivals: [], partner: null }, h: rng.f(), h2: rng.f() };
      N.residents.push(r); N.byId[r.id] = r; return r;
    };
    const rndName = (g) => HC.text.name(rng, g);
    /* one pass for the original city (0), one for the east side (1), one for The Yards (2). A later pass only ever
       appends people, so everybody from the passes before it keeps their id, name, job and home in every save. */
    const pass = (ext) => {
    const from = N.residents.length, slots = buildSlots(rng, ext);
    /* trim to a sane head-count: lowest priority first */
    const MAXJ = 392; if (!ext && slots.length > MAXJ) { slots.sort((a, b) => a.pri - b.pri); slots.length = MAXJ; }
    const taken = new Set();
    const give = (r, s) => {
      taken.add(s);
      const def = s.b ? B[s.b] : null;
      let wage = s.wage || WAGE[s.role] || 15;
      if (def && def.tier >= 4 && /clerk|server|cook|host|bartender|concierge|dealer|owner/.test(s.role)) wage *= 1.35;
      if (s.role === 'owner' && def) wage = 16 + def.tier * 9;
      let days = s.days; if (!days) { const off = rng.i(7); days = ALLDAYS.filter((d) => d !== off && d !== (off + 3) % 7); }
      r.work = { b: s.b, floor: s.floor || null, role: s.role, shift: s.shift, days, wage: Math.round(wage * (0.92 + rng.f() * 0.2) * 100) / 100, pt: s.pt || null, spot: s.spot, title: s.title || null };
    };
    const slotOf = (bid, roles, floor) => slots.find((s) => !taken.has(s) && s.b === bid && (!floor || s.floor === floor) && (!roles || roles.includes(s.role)));
    /* proprietors and their families */
    for (const [bid, first, last, g, fam] of ext === 1 ? OWNERS_X : ext === 2 ? OWNERS_Y : OWNERS) {
      if (!B[bid]) continue;
      const o = mk(first, last, g, { age: rng.chance(0.5) ? 'old' : 'adult' }); o.owner = bid;
      let s = slots.find((x) => !taken.has(x) && x.b === bid && x.pri < 1 && x.shift[0] < 13) || slotOf(bid);
      if (s) { give(o, s); o.work.role = 'owner'; o.work.days = ALLDAYS.filter((d) => d !== 6); o.work.wage = 16 + B[bid].tier * 9; }
      for (const [f2, g2, role] of fam) { const m = mk(f2, last, g2, { age: role === 'host' || role === 'clerk' ? 'adult' : 'young' }); const s2 = slotOf(bid, [role]) || slotOf(bid); if (s2) { give(m, s2); } else if (o.work) m.work = { b: bid, floor: null, role, shift: o.work.shift.slice(), days: [0, 1, 2, 3, 4, 5], wage: WAGE[role] || 15, pt: null, title: null }; o.links.family.push(m.id); m.links.family.push(o.id); m.famOf = o.id; }
    }
    for (const [hb, first, last, g, wb] of ext ? [] : TYCOONS) {
      const t = mk(first, last, g, { age: 'old' }); t.tycoon = true; t.fixedHome = hb; t.wealth = 5;
      const s = slots.find((x) => !taken.has(x) && x.b === wb && (x.role === 'exec' || x.role === 'manager'));
      if (s) { give(t, s); t.work.role = 'exec'; t.work.wage = 240; t.work.title = wb === 'fvn' ? 'Chairman, First Verity' : wb === 'aurum' ? 'Managing partner, Aurum' : 'CEO, Spire Property Trust'; }
      const sp = mk(HC.text.name(rng, g === 'm' ? 'f' : 'm').first, last, g === 'm' ? 'f' : 'm', { age: 'old' }); sp.fixedHome = hb; sp.wealth = 5; sp.links.partner = t.id; t.links.partner = sp.id; sp.links.family.push(t.id); t.links.family.push(sp.id);
    }
    /* everyone else: one resident per remaining slot, then the unemployed */
    for (const s of slots) { if (taken.has(s)) continue; const nm = rndName(); const r = mk(nm.first, nm.last, nm.g); give(r, s); }
    const jobless = Math.round((N.residents.length - from) * 0.085);
    for (let i = 0; i < jobless; i++) { const nm = rndName(); mk(nm.first, nm.last, nm.g); }
    const mine = N.residents.slice(from);
    /* wealth, traits */
    const TR = D.traits || [];
    for (const r of mine) {
      const w = r.work ? r.work.wage : 0;
      if (!r.tycoon && r.wealth !== 5) r.wealth = !r.work ? (rng.chance(0.15) ? 3 : 1) : w < 14.5 ? 1 : w < 24 ? 2 : w < 42 ? 3 : w < 85 ? 4 : 5;
      if (r.owner) r.wealth = HC.clamp(B[r.owner].tier + 1, 2, 4);
      const n = 2 + (rng.chance(0.4) ? 1 : 0); while (r.traits.length < n && TR.length) { const t = rng.pick(TR).id; if (!r.traits.includes(t)) r.traits.push(t); }
      if (r.wealth >= 4 && rng.chance(0.4) && !r.traits.includes('status')) r.traits[0] = 'status';
    }
    /* homes */
    const homes = []; for (const id in B) { const d = B[id]; if (d.kind === 'apt' && (d.x || 0) === ext) homes.push({ id, tier: d.tier, cap: Math.round(d.w * d.f * (d.tier <= 2 ? 1.6 : d.tier === 3 ? 1 : 0.55)), n: 0, d }); }
    const bpos = (id) => { const b = C.bById[id]; return b ? [b.x + b.pw / 2, b.y] : [C.pw / 2, C.ph / 2]; };
    const wantTier = [0, 1, 2, 3, 4, 5];
    if (ext === 1) {                                                    /* the best-paid couples own the lived-in houses */
      const top = mine.filter((r) => r.work && !r.owner && !r.famOf).sort((a, b) => b.work.wage - a.work.wage);
      HOUSES_X.forEach((hb, i) => { const a = top[i * 2], b = top[i * 2 + 1]; if (!a || !b || !B[hb]) return; a.fixedHome = b.fixedHome = hb; a.links.partner = b.id; b.links.partner = a.id; a.links.family.push(b.id); b.links.family.push(a.id); b.last = a.last; b.name = b.first + ' ' + b.last; a.wealth = Math.max(a.wealth, 3); b.wealth = a.wealth; });
    }
    if (!homes.length) return;
    for (const r of mine) {
      if (r.fixedHome) { r.home = { b: r.fixedHome, unit: 'Main house', owner: true }; continue; }
      if (r.famOf && N.byId[r.famOf].home) { r.home = Object.assign({}, N.byId[r.famOf].home); continue; }
      const wp = r.work && r.work.b ? bpos(r.work.b) : r.work && r.work.pt ? r.work.pt : [ext === 2 ? yardsPx + rng.f() * (C.pw - yardsPx) : ext ? edge + rng.f() * (eastPx - edge) : rng.f() * edge, rng.f() * C.ph * 0.8];
      let best = null, bs = -1e9;
      for (const hm of homes) {
        const p = bpos(hm.id), dist = Math.hypot(p[0] - wp[0], p[1] - wp[1]);
        let sc = -Math.abs(hm.tier - wantTier[r.wealth]) * 900 - dist * 0.45 - Math.max(0, hm.n - hm.cap) * 500 + rng.f() * 700;
        if (sc > bs) { bs = sc; best = hm; }
      }
      best.n++; const fl = 1 + rng.i(Math.max(1, best.d.f - 1));
      r.home = { b: best.id, unit: fl + 'ABCDEF'[rng.i(Math.min(6, 2 + (best.d.w >> 1)))] };
      if (best.d.tier >= 5 && rng.chance(0.12)) r.home.unit = 'PH';
    }
    /* partners (share a unit), friends, rivals */
    const byHome = {}; for (const r of mine) (byHome[r.home.b] = byHome[r.home.b] || []).push(r);
    for (const k in byHome) { const l = byHome[k]; for (let i = 0; i + 1 < l.length; i += 2) { const a = l[i], b = l[i + 1]; if (a.links.partner || b.links.partner || a.famOf || b.famOf || a.tycoon || b.tycoon || a.owner || b.owner || a.fixedHome || b.fixedHome || a.age !== b.age && rng.chance(0.6)) continue; if (rng.chance(0.38)) { a.links.partner = b.id; b.links.partner = a.id; b.home = Object.assign({}, a.home); if (rng.chance(0.7)) { b.last = a.last; b.name = b.first + ' ' + b.last; } } } }
    const byWork = {}; for (const r of mine) if (r.work && r.work.b) (byWork[r.work.b + (r.work.floor || '')] = byWork[r.work.b + (r.work.floor || '')] || []).push(r);
    for (const r of mine) {
      const pool = (r.work && r.work.b ? byWork[r.work.b + (r.work.floor || '')] : []).concat(byHome[r.home.b] || []);
      for (let k = 0; k < 2 + rng.i(2); k++) { const f = pool.length > 1 && rng.chance(0.75) ? rng.pick(pool) : rng.pick(mine); if (f !== r && !r.links.friends.includes(f.id) && f.id !== r.links.partner) { r.links.friends.push(f.id); if (!f.links.friends.includes(r.id)) f.links.friends.push(r.id); } }
      if (rng.chance(0.14)) { const x = rng.pick(mine); if (x !== r && !r.links.friends.includes(x.id)) { r.links.rivals.push(x.id); x.links.rivals.push(r.id); } }
    }
    };
    pass(0);
    if (Object.values(B).some((d) => d.x === 1)) { rng = HC.RNG((seed ^ 0x2f6e2b17) >>> 0); pass(1); }
    if (Object.values(B).some((d) => d.x === 2)) { rng = HC.RNG((seed ^ 0x6b43a9c5) >>> 0); pass(2); }
    /* looks last so the rng stream above stays stable when art changes */
    for (const r of N.residents) {
      const hd = C.bById[r.home.b] ? C.bById[r.home.b].district : 'oldtown';
      r.district = hd;
      r.look = HC.art.randomLook(HC.RNG(HC.strHash(r.id + seed)), { wealth: r.wealth, gender: r.g, age: r.age, district: hd });
      r.spd = 54 + r.h * 20 + (r.age === 'old' ? -9 : r.age === 'young' ? 5 : 0);
      r.lx = Math.round((r.h2 - 0.5) * 7); r.ly = Math.round((r.h - 0.5) * 5);
      r.a = { id: r.id, res: r, kind: 'resident', x: 0, y: 0, dir: 0, hp: 100, maxHp: 100, state: 'idle', flee: null, down: false, map: null, anim: r.h * 4, say: null, name: r.name };
      r.loc = 'in'; r.b = r.home.b; r.act = 'home'; r.until = 0; r.path = null; r.pi = 0; r.dest = null; r.pending = null; r.legs = null;
    }
  }
  N.uniformOf = function (r) { if (!r.work) return null; const u = UNI_B[r.work.b]; if (u && /clerk|cashier|cook|barista|stocker/.test(r.work.role)) return u; if (r.work.role === 'barista') return 'drip'; if (r.work.role === 'hand' && r.work.b === 'ironworks') return 'construction'; return UNI_R[r.work.role] || null; };
  function lookOf(r) { if (r.act === 'work' || r.act === 'commute_work' || r.act === 'patrol' || r.act === 'break' || r.act === 'lunch') { if (r._wl === undefined) { const u = N.uniformOf(r); r._wl = u && HC.art.UNIFORMS && HC.art.UNIFORMS.includes(u) ? Object.assign({}, r.look, { uniform: u }) : null; } if (r._wl) return r._wl; } return r.look; }
  N.lookOf = lookOf;
  N.titleOf = function (r) { if (!r.work) return 'Between jobs'; return r.work.title || TITLE[r.work.role] || HC.cap(r.work.role); };
  N.workplaceOf = function (r) { if (!r.work) return ''; if (!r.work.b) return 'the street'; const d = D.buildings[r.work.b]; if (r.work.floor && d.floors) { const f = d.floors.find((x) => x.id === r.work.floor); if (f) return f.name; } return d.name; };
  N.familyOf = (r) => (r.work ? FAMILY[r.work.role] || 'service' : 'unemployed');

  /* ================================================================ places people go */
  function buildPlaces() {
    const C = city(), B = D.buildings, P = { cafe: [], food: [], bar: [], club: [], fun: [], shop: [], grocery: [], gym: [], library: [], area: [], night: [] };
    for (const b of C.buildings) {
      const d = b.def, e = { b: d.id, x: b.door.tx * T + 8, y: b.door.ty * T + 9, d };
      if (d.kind === 'food') { if (d.menu === 'cafe' || d.menu === 'icecream') P.cafe.push(e); if (d.serve === 'bar') P.bar.push(e); else P.food.push(e); }
      else if (d.kind === 'club' || d.kind === 'venue') P.club.push(e);
      else if (d.kind === 'casino' || d.kind === 'arcade' || d.kind === 'cinema') P.fun.push(e);
      else if (d.kind === 'shop' || d.kind === 'gas') { if (/grocery|convenience|bakery|discount/.test(d.shop || '')) P.grocery.push(e); else P.shop.push(e); }
      else if (d.kind === 'gym' || d.kind === 'spa' || d.kind === 'barber') P.gym.push(e);
      else if (d.kind === 'library' || d.kind === 'college' || d.kind === 'laundromat') P.library.push(e);
    }
    for (const a of C.areas) if (a.k === 'park' || a.k === 'plaza' || a.k === 'market' || a.k === 'pier') P.area.push(a);
    /* the boardwalk as one long area */
    const G = D.grid; P.area.push({ k: 'boardwalk', x: G.VX[3] + 2, y: G.SHORE, w: G.W - G.VX[3] - 8, h: 4, wgt: 4 });
    metros = C.spots.filter((s) => s.t === 'metro');
    places = P;
  }
  function areaPoint(a, rng) {
    const C = city();
    for (let k = 0; k < 14; k++) { const tx = a.x + rng.i(a.w), ty = a.y + rng.i(a.h), c = C.cost[ty * C.W + tx]; if (c > 0 && c < 3) return [tx * T + 8, ty * T + 8]; }
    return [(a.x + (a.w >> 1)) * T + 8, (a.y + (a.h >> 1)) * T + 8];
  }
  function pickPlace(list, x, y, rng, hour, reach) {
    let best = null, bs = -1e9; reach = reach || 700;
    for (let i = 0; i < list.length; i++) {
      const e = list[i]; if (e.d && !world.isOpen(e.d, hour)) continue;
      const d = Math.hypot(e.x - x, e.y - y), s = -d / reach + rng.f() * 2.2 + (e.d ? (D.districts[e.d.district] ? D.districts[e.d.district].foot : 0.5) * 0.6 : 0);
      if (s > bs) { bs = s; best = e; }
    }
    return best;
  }

  /* ================================================================ schedules */
  const inShift = (s, h) => (s[0] <= s[1] ? h >= s[0] && h < s[1] : h >= s[0] || h < s[1]);
  const minsUntil = (h, target) => { let d = target - h; if (d <= 0) d += 24; return d * 60; };
  function worksNow(r, h, dow, lead) {
    const w = r.work; if (!w) return false;
    const hh = (h + (lead || 0)) % 24;
    if (!inShift(w.shift, hh)) return false;
    /* a shift that wrapped past midnight belongs to the day it started */
    const d = w.shift[0] > w.shift[1] && hh < w.shift[1] ? (dow + 6) % 7 : dow;
    return w.days.includes(d);
  }
  N.onShift = (r, h) => worksNow(r, h == null ? HC.time.hour : h, HC.time.dow, 0);
  function bedtime(r) { let b = 22.3 + r.h * 2.2; if (r.traits.includes('nightowl')) b += 2; if (r.traits.includes('homebody') || r.age === 'old') b -= 1; return b % 24; }
  function waketime(r) { let w = 5.8 + r.h2 * 1.9; if (r.traits.includes('nightowl')) w += 2; if (r.work && r.work.shift[0] <= r.work.shift[1]) w = Math.min(w, Math.max(4, r.work.shift[0] - 1.3)); return w; }
  function asleepNow(r, h) { const b = bedtime(r), w = waketime(r); if (r.work && r.work.shift[0] > r.work.shift[1]) { /* night workers sleep after the shift */ return inShift([r.work.shift[1] + 1, (r.work.shift[1] + 8.5) % 24], h); } return b > w ? h >= b || h < w : h >= b && h < w; }

  /* decide what a resident does next. Returns a destination {b | pt, act, until} */
  function decide(r, min, rng) {
    const h = (min % 1440) / 60, dow = Math.floor(min / 1440) % 7, hosp = st().hosp[r.id];
    if (hosp) { if (min < hosp) return { b: 'hospital', act: 'hospital', until: hosp }; delete st().hosp[r.id]; r.a.hp = r.a.maxHp; }
    const [cx, cy] = posOf(r);
    if (worksNow(r, h, dow, 0.7)) {
      const w = r.work; let end = min + minsUntil(h, w.shift[1]);
      /* desk workers step out for lunch */
      if (/worker|trader|manager|teller|receptionist|exec|agent|counsellor|registrar/.test(w.role) && h >= 11.6 + r.h * 0.9 && h < 13.2 && r.lunchDay !== Math.floor(min / 1440)) {
        r.lunchDay = Math.floor(min / 1440); const p = pickPlace(places.food.concat(places.cafe), cx, cy, rng, h, 380); if (p) return { b: p.b, act: 'lunch', until: min + 28 + rng.i(22) };
      }
      if (/worker|trader|manager|teller|receptionist|exec|agent|counsellor|registrar/.test(w.role) && h < 11.6 + r.h * 0.9 && w.shift[1] > 13) end = Math.min(end, min + minsUntil(h, 11.6 + r.h * 0.9) + 1);
      return w.b ? { b: w.b, act: 'work', until: end } : { pt: w.pt, act: 'work', until: end };
    }
    if (asleepNow(r, h)) { let u = min + Math.min(minsUntil(h, waketime(r)), 600); if (r.work) for (let t = 0; t <= 600; t += 15) if (worksNow(r, (h + t / 60) % 24, h + t / 60 >= 24 ? (dow + 1) % 7 : dow, 0.7)) { u = Math.min(u, min + Math.max(6, t)); break; } return { b: r.home.b, act: 'sleep', until: u }; }
    /* free time */
    const rain = HC.env && (HC.env.rain > 0.25 || HC.env.snow > 0.4) ? 0.25 : 1, tr = r.traits;
    const W = { home: 1, cafe: 0, food: 0, bar: 0, club: 0, fun: 0, shop: 0, grocery: 0, gym: 0, library: 0, area: 0, stroll: 0 };
    if (h >= 5 && h < 9.5) { W.home = 1.8; W.cafe = 1.6; W.area = 0.7 * rain; W.gym = 0.6; W.grocery = 0.5; W.stroll = 1.3 * rain; }
    else if (h >= 11.3 && h < 14) { W.food = 3; W.cafe = 0.8; W.area = 1.2 * rain; W.shop = 1; W.home = 0.8; W.grocery = 0.5; W.stroll = 1.6 * rain; }
    else if (h >= 9.5 && h < 17) { W.shop = 1.8; W.area = 1.8 * rain; W.home = 1.1; W.cafe = 0.8; W.library = 0.6; W.gym = 0.6; W.grocery = 0.9; W.fun = 0.3; W.stroll = 2 * rain; }
    else if (h >= 17 && h < 20) { W.food = 2.2; W.grocery = 1.5; W.shop = 0.9; W.bar = 1.2; W.area = 1.4 * rain; W.home = 1.3; W.gym = 0.8; W.fun = 0.7; W.stroll = 1.8 * rain; }
    else if (h >= 20 || h < 2.5) { W.bar = 2.2; W.club = 1.1; W.fun = 1.2; W.home = 2.6; W.food = 0.6; W.area = 0.4 * rain; W.stroll = 0.9 * rain; }
    else W.home = 5;
    if (tr.includes('homebody')) W.home *= 2.2; if (tr.includes('nightowl')) { W.bar *= 1.7; W.club *= 2; } if (tr.includes('foodie')) { W.food *= 1.6; W.cafe *= 1.4; } if (tr.includes('gymrat')) W.gym *= 3; if (tr.includes('bookish')) W.library *= 3;
    if (tr.includes('gambler')) W.fun *= 2.2; if (tr.includes('outdoorsy')) W.area *= 2; if (tr.includes('flashy') || tr.includes('status')) W.shop *= 1.6; if (tr.includes('frugal')) { W.shop *= 0.5; W.food *= 0.6; }
    if (r.wealth <= 1) { W.club *= 0.4; W.food *= 0.6; W.area *= 1.4; } if (r.age === 'old') { W.club *= 0.1; W.bar *= 0.6; W.area *= 1.4; }
    if (r.act === 'home' || r.act === 'sleep') W.home *= 0.55;                        // been in; go out
    const keys = Object.keys(W), k = keys[rng.w(keys.map((x) => W[x]))];
    let until = min + 30 + rng.i(75), cap = 1e12;
    /* never plan past the moment to leave for work */
    if (r.work) { for (let t = 0; t <= 200; t += 10) if (worksNow(r, (h + t / 60) % 24, h + t / 60 >= 24 ? (dow + 1) % 7 : dow, 0.7)) { cap = min + Math.max(6, t); break; } }
    until = Math.min(until, cap);
    /* an event night at The Anvil pulls the same quarter of the city across town, and sends it home again after ten */
    if (HC.arena && h >= 17.2 && h < 19.7 && cap === 1e12 && r.h2 < 0.24 && r.age !== 'old' && D.buildings.anvil && HC.arena.eventOn(Math.floor(min / 1440))) return { b: 'anvil', act: 'nightlife', until: Math.floor(min / 1440) * 1440 + 1320 + ((r.h * 30) | 0) };
    if (k === 'home') return { b: r.home.b, act: 'home', until: Math.min(min + 40 + rng.i(110), cap) };
    if (k === 'stroll') { const p = strollPoint(cx, cy, rng); if (p) return { pt: p, act: 'stroll', until: min + 1 }; }
    if (k === 'area' || k === 'stroll') { const a = pickAreaNear(cx, cy, rng); return { pt: areaPoint(a, rng), area: a, act: 'leisure', until }; }
    const p = pickPlace(places[k], cx, cy, rng, h, k === 'club' || k === 'fun' || k === 'bar' ? 1100 : 620);
    if (!p) return { b: r.home.b, act: 'home', until: min + 40 + rng.i(60) };
    return { b: p.b, act: k === 'bar' || k === 'club' || k === 'fun' ? 'nightlife' : k === 'food' || k === 'cafe' ? 'eat' : k === 'shop' || k === 'grocery' ? 'errand' : 'leisure', until };
  }
  /* somewhere a few blocks away to walk to: the pavement outside another building */
  function strollPoint(x, y, rng, lo, hi) {
    const L = city().buildings; lo = lo || 140; hi = hi || 620;
    for (let k = 0; k < 16; k++) { const b = L[rng.i(L.length)]; if (b.back) continue; const px = (b.tx + rng.i(b.w)) * T + 8, py = b.door.ty * T + 8 + rng.i(2) * 12, d = Math.hypot(px - x, py - y); if (d >= lo && d <= hi && city().cost[(py >> 4) * city().W + (px >> 4)] > 0) return [px, py]; }
    return null;
  }
  function pickAreaNear(x, y, rng) { let best = places.area[0], bs = -1e9; for (const a of places.area) { const d = Math.hypot((a.x + a.w / 2) * T - x, (a.y + a.h / 2) * T - y), s = -d / 600 + rng.f() * 2 + (a.wgt || (a.k === 'park' ? 1.2 : a.k === 'market' ? 1.5 : 0.4)); if (s > bs) { bs = s; best = a; } } return best; }
  function posOf(r) { if (r.loc === 'in') { const p = doorPx(r.b); return p || [r.a.x, r.a.y]; } return [r.a.x, r.a.y]; }

  /* ================================================================ trips */
  const gr = HC.RNG(987651);                                     // schedule rng (non-critical)
  function plan(r, min) {
    const d = decide(r, min, gr);
    /* already there? */
    if (d.b && r.loc === 'in' && r.b === d.b) { setAct(r, d.act); r.until = d.until; refreshInterior(r); return; }
    if (d.pt && r.loc === 'area' && Math.hypot(d.pt[0] - r.a.x, d.pt[1] - r.a.y) < 40) { setAct(r, d.act); r.until = d.until; return; }
    go(r, d);
  }
  function setAct(r, act) { if (r.act !== act) { r.act = act; r._sheet = null; } }
  const coarse = () => coarseTicks > 2;
  function go(r, d) {
    r.dest = d;
    const [ox, oy] = posOf(r), t = d.b ? doorPx(d.b) : d.pt;
    if (!t) { r.until = HC.time.min + 30; return; }
    if (coarse() || !N.ready) { land(r); return; }
    /* long haul: take the metro */
    r.legs = null;
    const dist = Math.hypot(t[0] - ox, t[1] - oy);
    if (dist > 1300 && metros.length > 1) {
      const m1 = nearestMetro(ox, oy), m2 = nearestMetro(t[0], t[1]);
      if (m1 !== m2 && Math.hypot(m1.x - ox, m1.y - oy) + Math.hypot(m2.x - t[0], m2.y - t[1]) < dist * 0.75) r.legs = [[m1.x, m1.y + 6], 'metro', [m2.x, m2.y + 6, Math.round(4 + dist / 400)], t];
    }
    const first = r.legs ? r.legs[0] : t;
    request(r, ox, oy, first[0], first[1]);
  }
  function nearestMetro(x, y) { let b = metros[0], bd = 1e9; for (const m of metros) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } } return b; }
  function request(r, ox, oy, tx, ty) {
    if (r.pending) HC.nav.cancel(r.pending);
    r.pending = HC.nav.request(city(), ox, oy, tx, ty, null, (p) => {
      r.pending = null;
      if (!p || p.length < 1) { land(r); return; }
      const begin = () => { r.path = p; r.pi = 0; r.loc = 'out'; r.b = null; r.a.map = 'city'; r.a.x = p[0][0]; r.a.y = p[0][1]; r.a.state = 'walk'; r.wait = 0; r.waited = 0; if (r.dest) setAct(r, r.dest.act === 'work' ? 'commute_work' : 'commute'); };
      /* if the player is watching them indoors, they walk to the door first */
      if (r.loc === 'in' && r.a.map && world.cur && r.a.map === world.cur.id && world.cur.interior) leaveInterior(r, begin); else { if (r.loc === 'in') { const b = city().bById[r.b]; if (b && world.cur === city() && HC.render.visible(p[0][0], p[0][1], 40)) b.openT = 0.5; } begin(); }
    });
  }
  /* reached the end of the current leg */
  function arrive(r) {
    r.path = null;
    if (r.legs && r.legs.length) {
      const leg = r.legs.shift();                                 // the stop we just walked to
      if (r.legs[0] === 'metro') { r.legs.shift(); const m2 = r.legs.shift(); r.loc = 'metro'; r.a.map = null; r.metroTo = m2; r.until = HC.time.min + m2[2]; return; }
      void leg;
    }
    land(r);
  }
  /* be at the destination now */
  function land(r) {
    const d = r.dest; r.path = null; r.legs = null; if (r.pending) { HC.nav.cancel(r.pending); r.pending = null; }
    if (!d) { r.loc = 'in'; r.b = r.home.b; r.a.map = null; setAct(r, 'home'); r.until = HC.time.min + 60; return; }
    setAct(r, d.act); r.until = d.until; r.a.state = 'idle';
    if (d.b) {
      const was = r.a.map; r.loc = 'in'; r.b = d.b; r.a.map = null;
      const b = city().bById[d.b]; if (b && was === 'city' && world.cur === city() && HC.render.visible(r.a.x, r.a.y, 30)) b.openT = 0.5;
      refreshInterior(r, true);
    } else { r.loc = 'area'; r.b = null; r.a.map = 'city'; r.a.x = d.pt[0]; r.a.y = d.pt[1]; r.areaT = 3 + Math.random() * 8; if (d.act === 'work') r.a.dir = 0; }
    r.dest = null;
  }

  /* ================================================================ interiors */
  function insideWhere() { const p = HC.state && HC.state.player; return p && p.inside ? p.inside : null; }
  function belongsInView(r, ins, m) {
    if (!ins || r.loc !== 'in' || r.b !== ins.b) return false;
    const def = D.buildings[ins.b], wf = r.work && r.work.b === ins.b ? r.work.floor : null;
    if (r.act === 'work' && r.work && r.work.b === ins.b) return (ins.f || null) === (wf || null);
    if (ins.f) return false;                                        // visitors stay on the ground floor
    if (r.act === 'home' || r.act === 'sleep' || r.act === 'hospital') return false;
    if (def.kind === 'apt' || def.kind === 'house' || def.kind === 'mansion') return false;
    return true;
  }
  function claim(m, list, pred) { m._claimed = m._claimed || new Set(); for (const p of list) if (!m._claimed.has(p) && (!pred || pred(p))) { m._claimed.add(p); return p; } return null; }
  function seatActor(r, m, fromDoor) {
    const a = r.a; a.map = m.id; a.down = false; a.flee = null; a.ipath = null; a.seat = null; a.post = null; a.sit = false; a.leaving = null;
    let spotP = null;
    if (r.act === 'work' && r.work && r.work.b === m.b) {
      const want = [r.work.role].concat(POST[r.work.role] || []);
      spotP = claim(m, m.posts, (p) => want.includes(p.role)) || claim(m, m.posts, (p) => p.role !== 'guard' && p.role !== 'bouncer') || claim(m, m.posts);
      if (spotP) a.post = spotP;
    }
    if (!spotP) {
      if (m.seats.length && Math.random() < (r.act === 'eat' || r.act === 'lunch' || r.act === 'nightlife' ? 0.8 : 0.3)) { spotP = claim(m, m.seats); if (spotP) a.seat = spotP; }
      if (!spotP && m.browse.length) spotP = m.browse[(Math.random() * m.browse.length) | 0];
      if (!spotP) { const w = HC.nav.nearestWalkable(m, m.pw / 2 + (Math.random() - 0.5) * m.pw * 0.5, m.ph / 2 + (Math.random() - 0.5) * m.ph * 0.4, 6); spotP = w || { x: m.entry.x, y: m.entry.y - 20 }; }
    }
    a.home = spotP; a.wander = 4 + Math.random() * 14;
    if (fromDoor) { a.x = m.entry.x; a.y = m.entry.y; a.dir = 3; walkIn(a, m, spotP.x, spotP.y, () => settle(a)); }
    else { a.x = spotP.x; a.y = spotP.y; settle(a); }
  }
  function settle(a) { if (a.post) { a.dir = a.post.dir; a.x = a.post.x; a.y = a.post.y; } else if (a.seat) { a.dir = a.seat.dir; a.x = a.seat.x; a.y = a.seat.y; a.sit = true; } a.state = 'idle'; }
  function walkIn(a, m, x, y, cb) { a.sit = false; a.state = 'walk'; const p = HC.nav.path(m, a.x, a.y, x, y); if (!p) { a.x = x; a.y = y; cb && cb(); return; } a.ipath = p; a.ipi = 0; a.icb = cb || null; }
  function leaveInterior(r, cb) { const a = r.a, m = world.cur; if (m._claimed) { m._claimed.delete(a.post); m._claimed.delete(a.seat); } a.post = a.seat = null; a.leaving = cb; walkIn(a, m, m.entry.x, m.entry.y + 4, () => { a.leaving = null; a.map = null; cb(); }); }
  /* a resident's indoor situation changed while the player may be watching */
  function refreshInterior(r, fromDoor) {
    const ins = insideWhere(), m = world.cur;
    if (!m || !m.interior || !ins) return;
    const should = belongsInView(r, ins, m), is = r.a.map === m.id;
    if (should && !is) seatActor(r, m, !!fromDoor);
    else if (!should && is && !r.a.leaving) { if (m._claimed) { m._claimed.delete(r.a.post); m._claimed.delete(r.a.seat); } r.a.map = null; }
    else if (should && is && r.act === 'work' && !r.a.post) { seatActor(r, m, false); }
  }
  function populate(m) {
    const ins = insideWhere(); if (!ins || !m || !m.interior) return;
    m._claimed = new Set();
    for (const r of N.residents) { if (r.a.map && r.a.map !== 'city') r.a.map = null; }
    /* staff first so they get the right posts */
    const here = N.residents.filter((r) => belongsInView(r, ins, m));
    here.sort((a, b) => (b.act === 'work') - (a.act === 'work'));
    for (const r of here) seatActor(r, m, false);
    barkT = 0.9; barkMap = m;
  }
  let barkT = 0, barkMap = null;

  /* ================================================================ per-frame */
  function update(dt) {
    coarseTicks = 0;
    if (!N.ready) return;
    const C = city(), cur = world.cur, inCity = cur === C, env = HC.env || {}, hurry = env.rain > 0.3 ? 1.28 : 1, TT = HC.TT;
    /* walkers (always simulated, wherever the player is) */
    const res = N.residents;
    for (let i = 0; i < res.length; i++) {
      const r = res[i], a = r.a;
      if (a.say) { a.say.t -= dt; if (a.say.t <= 0) a.say = null; }
      if (a.hurtT > 0) a.hurtT -= dt;
      if (a.down) { a.downT -= dt; if (a.downT <= 0) hospitalise(r); continue; }
      if (r.loc === 'out') {
        if (a.flee) { fleeStep(a, C, dt); if (!a.flee) repath(r); continue; }
        const p = r.path; if (!p) { arrive(r); continue; }
        if (r.wait > 0) { r.wait -= dt; a.state = 'idle'; continue; }
        let step = r.spd * hurry * dt, guard = 0;
        while (step > 0 && guard++ < 6) {
          const wp = p[r.pi]; if (!wp) { arrive(r); break; }
          const dx = wp[0] - a.x, dy = wp[1] - a.y, d = Math.hypot(dx, dy);
          if (d <= step) {
            a.x = wp[0]; a.y = wp[1]; step -= d; r.pi++;
            if (r.pi >= p.length) { arrive(r); break; }
            /* wait for the lights before stepping onto a signalled crossing */
            const nx = p[r.pi], ti = (nx[1] >> 4) * C.W + (nx[0] >> 4), here = (a.y >> 4) * C.W + (a.x >> 4);
            if (HC.traffic && HC.traffic.canCross && C.tile[here] === TT.WALK && r.waited < 18) {
              const mdx = nx[0] - a.x, mdy = nx[1] - a.y, l = Math.hypot(mdx, mdy) || 1, ax = a.x + (mdx / l) * 14, ay = a.y + (mdy / l) * 14, t2 = C.tile[(ay >> 4) * C.W + (ax >> 4)];
              if (t2 === TT.CROSS || C.tile[ti] === TT.CROSS) { let ok = true; try { ok = HC.traffic.canCross(ax, ay, Math.abs(mdy) > Math.abs(mdx) ? 'ns' : 'ew') !== false; } catch (e) { ok = true; } if (!ok) { r.pi--; r.wait = 0.6; r.waited = (r.waited || 0) + 0.6; a.state = 'idle'; break; } }
            }
            r.waited = 0;
          } else {
            a.x += (dx / d) * step; a.y += (dy / d) * step; step = 0;
            a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; a.state = 'walk'; a.anim += dt * 7.2;
          }
        }
      } else if (r.loc === 'area') {
        if (a.flee) { fleeStep(a, C, dt); continue; }
        if (r.act === 'work') { a.state = 'idle'; continue; }
        if (r.at) { const dx = r.at[0] - a.x, dy = r.at[1] - a.y, d = Math.hypot(dx, dy), s = 34 * dt; if (d <= s) { r.at = null; a.state = 'idle'; } else { a.x += (dx / d) * s; a.y += (dy / d) * s; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; a.state = 'walk'; a.anim += dt * 5; } }
        else { r.areaT -= dt; if (r.areaT <= 0) { r.areaT = 5 + Math.random() * 14; const nx = a.x + (Math.random() - 0.5) * 70, ny = a.y + (Math.random() - 0.5) * 46, c = C.cost[(ny >> 4) * C.W + (nx >> 4)]; if (c > 0 && c < 3 && lineClear(C, a.x, a.y, nx, ny)) r.at = [nx, ny]; else a.dir = (Math.random() * 4) | 0; } }
      }
    }
    /* actors inside the room the player is in */
    if (cur && cur.interior) {
      for (let i = 0; i < res.length; i++) { const a = res[i].a; if (a.map === cur.id) interiorStep(a, cur, dt); }
      if (barkMap === cur && barkT > 0) { barkT -= dt; if (barkT <= 0) welcome(cur); }
      arriveT -= dt; if (arriveT <= 0) { arriveT = 5 + Math.random() * 9; trickle(cur); }
    }
    /* scripted actors */
    for (let i = N.customs.length - 1; i >= 0; i--) {
      const a = N.customs[i]; if (a.gone) { N.customs.splice(i, 1); continue; }
      if (a.say) { a.say.t -= dt; if (a.say.t <= 0) a.say = null; }
      if (a.hurtT > 0) a.hurtT -= dt;
      if (!cur || a.map !== cur.id) continue;
      if (a.down) continue;
      if (a.flee) fleeStep(a, cur, dt);
      else if (a.ipath) followI(a, dt, a.speed || 60);
      if (a.think) { try { a.think(a, dt); } catch (e) { console.error('[npc think]', e); a.think = null; } }
    }
    /* list of physical actors in the current map */
    const L = N.cur; L.length = 0;
    if (cur) { const id = cur.id; for (let i = 0; i < res.length; i++) if (res[i].a.map === id) L.push(res[i].a); for (const a of N.customs) if (a.map === id && !a.gone) L.push(a); }
    if (inCity) { densT -= dt; if (densT <= 0) { densT = 0.55; density(C); } chatter(dt); }
  }
  let densT = 2, arriveT = 4;
  function followI(a, dt, speed) {
    const p = a.ipath, wp = p[a.ipi]; if (!wp) { a.ipath = null; const cb = a.icb; a.icb = null; a.state = 'idle'; cb && cb(a); return; }
    const dx = wp[0] - a.x, dy = wp[1] - a.y, d = Math.hypot(dx, dy), s = speed * dt;
    if (d <= s) { a.x = wp[0]; a.y = wp[1]; a.ipi++; if (a.ipi >= p.length) { a.ipath = null; const cb = a.icb; a.icb = null; a.state = 'idle'; cb && cb(a); } }
    else { a.x += (dx / d) * s; a.y += (dy / d) * s; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; a.state = 'walk'; a.anim = (a.anim || 0) + dt * 7; }
  }
  function interiorStep(a, m, dt) {
    if (a.flee) { fleeStep(a, m, dt); return; }
    if (a.ipath) { followI(a, dt, 48); return; }
    if (a.post) { /* staff fidget: glance around now and then */ a.wander -= dt; if (a.wander <= 0) { a.wander = 6 + Math.random() * 12; a.dir = Math.random() < 0.7 ? a.post.dir : (Math.random() * 4) | 0; if (a.post.role === 'server' && m.tables && m.tables.length && Math.random() < 0.5) { const t = m.tables[(Math.random() * m.tables.length) | 0], px0 = a.post.x, py0 = a.post.y; walkIn(a, m, t.x, t.y + 4, () => setTimeout(() => { if (a.map === m.id && !a.ipath) walkIn(a, m, px0, py0, () => settle(a)); }, 1600)); } } return; }
    if (a.seat) return;
    a.wander -= dt;
    if (a.wander <= 0 && m.browse.length) { a.wander = 7 + Math.random() * 16; const b = m.browse[(Math.random() * m.browse.length) | 0]; walkIn(a, m, b.x + (Math.random() - 0.5) * 8, b.y, () => { a.dir = 3; a.state = 'idle'; }); }
  }
  /* a few people come through the door while the player is inside */
  function trickle(m) {
    const ins = insideWhere(); if (!ins || ins.f) return; const def = D.buildings[ins.b]; if (!def || !world.isOpen(def)) return;
    if (/apt|house|mansion|tower|office/.test(def.kind)) return;
    let n = 0; for (const r of N.residents) if (r.a.map === m.id && r.act !== 'work') n++;
    const cap = Math.min(10, 2 + ((m.seats.length + m.browse.length) >> 2)); if (n >= cap) return;
    const b = city().bById[ins.b]; if (!b) return; const dx = b.door.tx * T, dy = b.door.ty * T;
    let best = null, bd = 1e9;
    for (const r of N.residents) { if (r.pending || r.a.down || r.act === 'work' || r.act === 'sleep' || r.act === 'hospital' || r.act === 'commute_work') continue; if (r.loc === 'in' && r.b === ins.b) continue; const p = posOf(r), d = Math.hypot(p[0] - dx, p[1] - dy) + Math.random() * 200; if (d < bd && d < 900) { bd = d; best = r; } }
    if (!best) return;
    const kind = def.kind === 'food' ? (def.serve === 'bar' ? 'nightlife' : 'eat') : def.kind === 'shop' ? 'errand' : 'leisure';
    if (best.loc === 'out' || best.loc === 'area') { best.dest = { b: ins.b, act: kind, until: HC.time.min + 25 + ((Math.random() * 50) | 0) }; land(best); }
    else { best.loc = 'in'; best.b = ins.b; setAct(best, kind); best.until = HC.time.min + 25 + ((Math.random() * 50) | 0); refreshInterior(best, true); }
  }
  function welcome(m) {
    const staff = N.cur.filter((a) => a.res && a.post && /clerk|cashier|bartender|host|server|concierge|receptionist|teller/.test(a.post.role));
    if (!staff.length) return; const a = staff[0], role = a.post.role, def = m.def || {};
    const key = role === 'bartender' ? 'bark.bartender' : def.menu === 'cafe' ? 'bark.barista' : role === 'server' || role === 'host' ? 'bark.server' : 'bark.shop.welcome';
    N.say(a, HC.text.pick(key, { npc: a.res.first }), 2.6);
  }
  function lineClear(map, x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8); for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (map.solid[(y >> 4) * map.W + (x >> 4)]) return false; } return true; }
  function fleeStep(a, map, dt) {
    const f = a.flee; f.t -= dt; if (f.t <= 0) { a.flee = null; a.state = 'idle'; return; }
    let dx = a.x - f.x, dy = a.y - f.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const sp = 118 * dt, tries = [[dx, dy], [dy, -dx], [-dy, dx], [dx * 0.3 + dy, dy * 0.3 - dx]];
    for (const [vx, vy] of tries) { const nx = a.x + vx * sp, ny = a.y + vy * sp; if (nx > 4 && ny > 4 && nx < map.pw - 4 && ny < map.ph - 4 && !map.solid[(ny >> 4) * map.W + (nx >> 4)] && !world.blocked(map, (nx - 3) | 0, (ny - 3) | 0, 6, 4)) { a.x = nx; a.y = ny; a.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 1 : 2) : vy < 0 ? 3 : 0; break; } }
    a.state = 'walk'; a.anim = (a.anim || 0) + dt * 12; a.sit = false;
  }
  function repath(r) { if (r.loc !== 'out' || !r.dest) { if (r.loc === 'out') { r.dest = { b: r.home.b, act: 'home', until: HC.time.min + 90 }; } else return; } const t = r.legs && r.legs.length ? r.legs[0] : r.dest.b ? doorPx(r.dest.b) : r.dest.pt; r.path = [[r.a.x, r.a.y]]; r.pi = 0; r.wait = 0.5; if (t) request(r, r.a.x, r.a.y, t[0], t[1]); }

  /* keep the streets near the player alive: people already indoors nearby step out on errands */
  function density(C) {
    const sp = HC.state.player, v = HC.render.view(), h = HC.time.hour, dn = C.districtAt(sp.x | 0, sp.y | 0), foot = (D.districts[dn] || { foot: 0.5 }).foot;
    let tod = h < 5 ? 0.12 : h < 7 ? 0.4 : h < 9.5 ? 1 : h < 11.5 ? 0.7 : h < 14 ? 1 : h < 16.5 ? 0.7 : h < 19.5 ? 1 : h < 23 ? 0.6 : 0.3;
    if (dn === 'ent' && (h >= 19 || h < 2.5)) tod = 1.25; if (dn === 'downtown' && (h >= 20 || h < 6.5)) tod *= 0.4; if (dn === 'industrial' && (h >= 19 || h < 5)) tod *= 0.4;
    if (HC.env && HC.env.rain > 0.3) tod *= 0.6;
    if (dn === 'yards' && HC.arena && HC.arena.buzz()) tod = 4.2;        /* an event night: the whole district is on the pavement */
    const target = Math.round(3 + foot * tod * 14);
    let n = 0; for (const a of N.cur) if (a.res && a.x > v.x - 30 && a.x < v.x + v.w + 30 && a.y > v.y - 30 && a.y < v.y + v.h + 30) n++;
    if (n >= target || HC.nav.pending() > 8) return;
    /* nearest idle resident indoors within a few blocks; staff who can slip out count too */
    let best = null, bd = 1e9; const cx = v.x + v.w / 2, cy = v.y + v.h / 2, min = HC.time.min;
    for (const r of N.residents) {
      if (r.loc !== 'in' || r.pending || r.act === 'hospital' || r.boostT > min) continue;
      if (r.act === 'work' && !(r.work && /worker|trader|hand|stocker|manager|exec|agent|nurse|police|receptionist|janitor|counsellor|teacher|doctor/.test(r.work.role))) continue;
      if (r.act === 'sleep' && (h < 6.5 || h > 22.5)) continue;
      const p = doorPx(r.b); if (!p) continue; const d = Math.hypot(p[0] - cx, p[1] - cy); if (d > 820) continue;
      const s = d + Math.random() * 300 + (r.act === 'work' ? 260 : 0) + (r.act === 'sleep' ? 400 : 0); if (s < bd) { bd = s; best = r; }
    }
    if (!best) return;
    best.boostT = min + (best.act === 'work' ? 150 : 40);
    /* a walk that passes the player: aim for the pavement on the far side of the screen from their door */
    const o = doorPx(best.b), dx = cx - o[0], dy = cy - o[1], dl = Math.hypot(dx, dy) || 1, far = 150 + Math.random() * 230;
    const mx = HC.clamp(cx + (dx / dl) * far + (Math.random() - 0.5) * 120, 40, C.pw - 40), my = HC.clamp(cy + (dy / dl) * far * 0.7 + (Math.random() - 0.5) * 80, 40, C.ph - 40);
    let q = strollPoint(mx, my, gr, 0, 190); if (!q) { const w = HC.nav.nearestWalkable(C, mx, my, 8); if (w && C.cost[w.ty * C.W + w.tx] < 3) q = [w.x, w.y]; }
    if (best.act === 'work') {
      /* coffee run / smoke break / patrol: out, across the block, and back to work */
      const pol = best.work.role === 'police', p = pol || Math.random() < 0.5 ? null : pickPlace(places.cafe.concat(places.grocery, places.food), mx, my, gr, h, 260);
      if (p && p.b !== best.b) go(best, { b: p.b, act: 'break', until: min + 6 + ((Math.random() * 10) | 0) });
      else if (q) go(best, { pt: q, act: pol ? 'patrol' : 'break', until: min + 2 });
      return;
    }
    const d = Math.random() < 0.35 ? decide(best, min, gr) : null;
    if (d && d.b && d.b !== best.b && d.act !== 'sleep' && d.act !== 'home') go(best, d);
    else if (q) go(best, { pt: q, act: 'stroll', until: min + 1 });
  }
  /* overheard lines + vendor barks */
  let chatT = 5;
  function chatter(dt) {
    chatT -= dt; if (chatT > 0) return; chatT = 5 + Math.random() * 7;
    const sp = HC.state.player, near = N.cur.filter((a) => a.res && !a.say && !a.down && Math.hypot(a.x - sp.x, a.y - sp.y) < 110);
    if (!near.length) return; const a = near[(Math.random() * near.length) | 0], r = a.res, C = city();
    let key;
    if (r.work && r.work.role === 'vendor' && r.act === 'work') { const s = C.spots[r.work.spot] || {}; const m = s.menu || ''; key = 'bark.vendor.' + (/hotdog/.test(m) ? 'hotdog' : /pretzel/.test(m) ? 'pretzel' : /kebab/.test(m) ? 'kebab' : /taq|taco/.test(m) ? 'taco' : /boba/.test(m) ? 'boba' : /ice/.test(m) ? 'icecream' : s.shop === 'florist' ? 'flowers' : 'market'); }
    else if (HC.state.player.wanted > 1 && Math.random() < 0.5) key = 'react.player.wanted';
    else if (HC.env && HC.env.rain > 0.3 && Math.random() < 0.4) key = 'ambient.rain';
    else if (HC.time.night && Math.random() < 0.35) key = 'ambient.night';
    else key = 'ambient.' + C.districtAt(a.x | 0, a.y | 0);
    if (HC.text.has(key)) N.say(a, HC.text.pick(key, { npc: r.first, district: D.districts[r.district] ? D.districts[r.district].name : '' }), 3);
  }

  /* ================================================================ minute tick */
  function tick(min) {
    coarseTicks++;
    if (!N.ready) return;
    const res = N.residents;
    for (let i = 0; i < res.length; i++) {
      const r = res[i];
      if (r.a.down) continue;
      if (r.loc === 'metro') { if (min >= r.until) { const m2 = r.metroTo, t = r.legs && r.legs[0]; r.a.x = m2[0]; r.a.y = m2[1]; r.loc = 'out'; r.a.map = 'city'; r.path = [[m2[0], m2[1]]]; r.pi = 0; if (coarse() || !t) land(r); else request(r, m2[0], m2[1], t[0], t[1]); } continue; }
      if (r.loc === 'out' || r.pending) { if (coarse()) land(r); continue; }
      if (min >= r.until) plan(r, min);
    }
  }

  /* ================================================================ drawing */
  function sheetOf(a) {
    if (a.res) { const r = a.res; if (!r._sheet) r._sheet = HC.art.charSheet(lookOf(r)); return r._sheet; }
    return a._sheet || (a._sheet = HC.art.charSheet(a.look));
  }
  function draw(R, map) {
    if (!N.ready) return;
    const v = R.view(), x0 = v.x - 20, x1 = v.x + v.w + 20, y0 = v.y - 8, y1 = v.y + v.h + 30, L = N.cur, sh = HC.player.shadow();
    const cityMap = map === city();
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (a.x < x0 || a.x > x1 || a.y < y0 || a.y > y1) continue;
      const s = sheetOf(a), r = a.res; let img;
      const ox = cityMap && r && r.loc === 'out' ? r.lx : 0, oy = cityMap && r && r.loc === 'out' ? r.ly : 0;
      const x = Math.round(a.x + ox), y = Math.round(a.y + oy);
      if (a.down) img = s.down;
      else if (a.pose && s[a.pose]) { const p = s[a.pose]; img = Array.isArray(p) ? (Array.isArray(p[a.dir]) ? p[a.dir][(a.poseF | 0) % p[a.dir].length] : p[a.dir]) : p; }
      else if (a.sit && s.sit) img = s.sit[a.dir];
      else if (a.state === 'walk') img = s.walk[a.dir][Math.floor(a.anim) & 3];
      else if (a.say && a.dir === 0 && s.talk && (Math.floor(R.t * 6) & 1)) img = s.talk;
      else img = s.idle[a.dir][(Math.floor(R.t * 2 + (a.anim || 0) * 3) % 11 === 0) ? 1 : 0];
      if (!a.down) R.add(y - 0.6, sh, x - 6, y - 2, { occ: false });
      if (!(a.hurtT > 0 && Math.floor(R.t * 16) & 1)) R.add(y, img, x - (img.width >> 1), y - img.height + 1 - (a.lift | 0));
      if (a.say) { const b = a.say; R.over((g, cx, cy) => HC.ui.bubble(g, b.text, x - cx, y - 26 - cy, b.col)); }
    }
  }

  /* ================================================================ relationships */
  function relOf(id) { const s = st(); return s.rel[id] || (s.rel[id] = { aff: 0, met: false, tags: [], last: 0, talks: 0 }); }
  N.rel = function (id) { const s = HC.state && HC.state.npc; return (s && s.rel[id]) || { aff: 0, met: false, tags: [], last: 0, talks: 0 }; };
  N.tier = function (id) { const r = N.rel(id); if (r.tags.includes('partner')) return 'partner'; if (r.aff <= -40) return 'rival'; if (r.aff >= 70) return 'close friend'; if (r.aff >= 35) return 'friend'; if (r.aff <= -15) return 'cold'; if (r.met) return 'acquaintance'; return 'stranger'; };
  N.addRel = function (id, d, tag) {
    if (!N.byId[id]) return 0; const r = relOf(id), before = N.tier(id);
    r.aff = HC.clamp(r.aff + d, -100, 100); r.last = HC.time.min; if (tag && !r.tags.includes(tag)) r.tags.push(tag);
    const after = N.tier(id); HC.bus.emit('rel', id, r.aff, after);
    if (after !== before && r.met) { const n = N.byId[id]; if (after === 'friend' && d > 0) HC.ui.toast(n.first + ' now counts you as a friend.', 'good'); else if (after === 'close friend' && d > 0) HC.ui.toast(n.first + ' is a close friend.', 'good'); else if (after === 'rival') HC.ui.toast(n.first + ' wants nothing to do with you.', 'bad'); }
    return r.aff;
  };
  N.remember = function (id, tag) { if (!N.byId[id]) return; const r = relOf(id); if (!r.tags.includes(tag)) r.tags.push(tag); r.last = HC.time.min; };
  N.meet = function (id) { const r = relOf(id); if (!r.met) { r.met = true; const n = N.byId[id]; if (HC.contacts && HC.contacts.add) { try { HC.contacts.add({ id, name: n.name, role: N.titleOf(n) + (n.work ? ', ' + N.workplaceOf(n) : ''), look: n.look, npc: id }); } catch (e) { /* optional */ } } HC.stat('met'); } return r; };
  N.known = function () { const s = HC.state && HC.state.npc; if (!s) return []; return Object.keys(s.rel).filter((id) => s.rel[id].met && N.byId[id]).map((id) => N.byId[id]).sort((a, b) => N.rel(b.id).aff - N.rel(a.id).aff); };

  /* ================================================================ queries */
  N.get = (id) => N.byId[id] || null;
  N.actors = () => N.cur;
  N.near = function (x, y, r) { const out = [], L = N.cur, rr = r * r; for (let i = 0; i < L.length; i++) { const a = L[i], dx = a.x - x, dy = a.y - y; if (dx * dx + dy * dy <= rr) out.push(a); } return out; };
  N.nearest = function (x, y, r) { let best = null, bd = (r || 1e4) * (r || 1e4); const L = N.cur; for (let i = 0; i < L.length; i++) { const a = L[i], dx = a.x - x, dy = a.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = a; } } return best; };
  N.inBuilding = (bid) => N.residents.filter((r) => r.loc === 'in' && r.b === bid);
  N.staffOf = (bid) => N.residents.filter((r) => r.work && r.work.b === bid);
  N.ownerOf = function (bid) { return N.residents.find((r) => r.work && r.work.b === bid && r.work.role === 'owner') || N.residents.find((r) => r.work && r.work.b === bid && (r.work.role === 'manager' || r.work.role === 'foreman')) || null; };
  N.homeOwner = function (bid) { return N.residents.find((r) => r.home.b === bid && r.home.owner && r.tycoon) || N.residents.find((r) => r.home.b === bid && r.home.owner) || null; };
  N.unemployed = () => N.residents.filter((r) => !r.work);
  N.sample = function (n) { const out = [], L = N.residents; if (!L.length) return out; for (let i = 0; i < (n || 1); i++) out.push(L[(Math.random() * L.length) | 0]); return out; };
  /* hire / fire (business system): work = {b, role, shift:[h0,h1], days:[...], wage, floor?} or null */
  N.setJob = function (id, work) {
    const r = N.byId[id]; if (!r) return false;
    if (work) { work = Object.assign({ floor: null, shift: [9, 17], days: [0, 1, 2, 3, 4], wage: WAGE[work.role] || 15, pt: null, title: null }, work); }
    st().jobs[id] = work || 0; r.work = work || null; r._wl = undefined; r._sheet = null; r.until = 0; return true;
  };

  /* ================================================================ scripted actors */
  N.spawn = function (o) {
    const a = Object.assign({ id: 'c' + (uidN++) + '_' + ((Math.random() * 1e6) | 0), kind: 'custom', x: 0, y: 0, dir: 0, hp: 100, speed: 62, state: 'idle', flee: null, down: false, anim: 0, say: null, res: null, map: world.cur ? world.cur.id : 'city' }, o || {});
    a.maxHp = a.maxHp || a.hp; if (!a.look) a.look = HC.art.randomLook(HC.rng, { wealth: 2 }); a.name = a.name || 'Stranger';
    N.customs.push(a); return a;
  };
  N.despawn = function (a) { if (a) { a.gone = true; a.map = null; } };
  N.moveTo = function (a, x, y, cb) {
    const m = a.map === 'city' ? city() : world.maps[a.map]; if (!m) { cb && cb(a, false); return; }
    if (a.res && a.res.loc === 'out') { cb && cb(a, false); return; }
    HC.nav.request(m, a.x, a.y, x, y, { noCache: true }, (p) => { if (!p) { cb && cb(a, false); return; } a.ipath = p; a.ipi = 0; a.sit = false; a.icb = cb ? () => cb(a, true) : null; });
  };
  N.say = function (a, text, secs, col) { if (!a || !text) return; a.say = { text, t: secs || 2.6, col }; };

  /* ================================================================ harm, fear, witnesses */
  function hospitalise(r) { const a = r.a; a.down = false; a.map = null; a.hp = a.maxHp; a.state = 'idle'; a.flee = null; r.path = null; r.legs = null; r.dest = null; r.loc = 'in'; r.b = 'hospital'; setAct(r, 'hospital'); const until = HC.time.min + (2 + ((Math.random() * 3) | 0)) * 1440; r.until = until; st().hosp[r.id] = until; }
  N.hurt = function (a, dmg, src) {
    if (!a || a.down || a.gone) return false;
    a.hp -= dmg; a.hurtT = 0.35; a.sit = false;
    const byPlayer = src === 'player' || src === 'car' || (src && src.player);
    if (a.res && byPlayer) { N.addRel(a.res.id, src === 'car' ? -18 : -35, 'attacked'); }
    if (a.hp <= 0) {
      a.hp = 0; a.down = true; a.state = 'down'; a.downT = 22; a.flee = null; a.ipath = null; a.say = null;
      if (a.res) { const r = a.res; r.path = null; if (r.pending) { HC.nav.cancel(r.pending); r.pending = null; } if (a.map !== 'city') { const m = world.cur; if (m && m._claimed) { m._claimed.delete(a.post); m._claimed.delete(a.seat); } } }
      if (a.onDown) { try { a.onDown(a, src); } catch (e) { console.error(e); } }
      HC.bus.emit('npcDown', a, src);
    } else if (!a.think) { const sp = HC.state.player; a.flee = { x: sp.x, y: sp.y, t: 5 }; if (a.res && HC.text.has('react.threat.scared')) N.say(a, HC.text.pick('react.threat.scared'), 2); }
    return true;
  };
  N.scare = function (x, y, r, cause) {
    const L = N.near(x, y, r); let n = 0;
    const key = cause === 'gun' ? 'react.gun.drawn' : cause === 'car' ? 'react.car.near_miss' : cause === 'bump' ? 'react.bump' : 'react.crime.witness';
    for (const a of L) { if (a.down || a.think || a.kind === 'custom') continue; a.flee = { x, y, t: 4 + Math.random() * 3 }; a.sit = false; a.ipath = null; if (a.res && n < 3 && HC.text.has(key)) { N.say(a, HC.text.pick(key), 2.2); n++; } if (a.res && cause !== 'car' && cause !== 'bump') N.remember(a.res.id, 'saw_crime'); }
    return L.length;
  };
  N.witnesses = function (x, y, r) {
    const map = world.cur, out = []; if (!map) return out;
    for (const a of N.near(x, y, r)) {
      if (a.down || a.gone) continue;
      const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
      const facing = a.dir === 0 ? dy > -6 : a.dir === 3 ? dy < 6 : a.dir === 1 ? dx < 6 : dx > -6;
      if ((d < 44 || facing) && lineClear(map, a.x, a.y - 6, x, y - 6)) out.push(a);
    }
    return out;
  };
  HC.bus.on('hitPed', (a, speed) => { if (!a) return; const act = a.res ? a : a.a || a; N.hurt(act, Math.max(8, (speed || 60) * 0.3), 'car'); N.scare(act.x, act.y, 90, 'car'); });

  /* ================================================================ lifecycle */
  function placeAll() {
    /* drop everyone where their schedule says they are, without walking */
    const min = HC.time.min; coarseTicks = 99;
    for (const r of N.residents) { r.path = null; r.legs = null; r.pending = null; r.a.map = null; r.a.down = false; r.a.flee = null; r.loc = 'in'; r.b = r.home.b; const d = decide(r, min, gr); r.dest = d; land(r); r.until = Math.min(r.until, min + 20 + ((r.h * 70) | 0) + (d.act === 'sleep' || d.act === 'work' ? 400 : 0)); if (d.act === 'work' || d.act === 'sleep') r.until = d.until; }
    coarseTicks = 0;
    /* warm start: a share of the people who are free right now set off within the first minutes */
    for (const r of N.residents) if (r.act !== 'work' && r.act !== 'sleep' && r.act !== 'hospital' && r.h2 < 0.45) r.until = min + ((r.h * 9) | 0);
  }
  HC.reg({
    id: 'npc',
    newGame(s) { s.npc = { rel: {}, jobs: {}, hosp: {} }; },
    migrate(s) { if (!s.npc) s.npc = { rel: {}, jobs: {}, hosp: {} }; s.npc.jobs = s.npc.jobs || {}; s.npc.hosp = s.npc.hosp || {}; s.npc.rel = s.npc.rel || {}; },
    onLoad(s) {
      if (!s.npc) s.npc = { rel: {}, jobs: {}, hosp: {} };
      N.ready = false; N.customs.length = 0; N.cur.length = 0;
      if (!city()) return;
      if (cityRef !== city() || !places) { cityRef = city(); buildPlaces(); }
      generate(s.seed);
      for (const id in s.npc.jobs) { const r = N.byId[id]; if (r) { r.work = s.npc.jobs[id] || null; r._wl = undefined; } }
      N.ready = true; placeAll();
      if (world.cur && world.cur.interior) populate(world.cur);
    },
    tick, update, draw
  });
  HC.bus.on('enter', (m) => { if (N.ready) populate(m); });
  HC.bus.on('exit', () => { if (!N.ready) return; for (const r of N.residents) if (r.a.map && r.a.map !== 'city') { if (r.a.leaving) { const cb = r.a.leaving; r.a.leaving = null; r.a.ipath = null; r.a.map = null; cb(); } else r.a.map = null; } });
  HC.bus.on('start', () => { if (N.ready && world.cur && world.cur.interior) populate(world.cur); });
  HC.bus.on('skip', (mins) => { if (!N.ready || mins < 15) return; coarseTicks = 99; for (const r of N.residents) { if (r.loc === 'out' || r.loc === 'metro' || r.pending) land(r); } coarseTicks = 0; if (world.cur && world.cur.interior) populate(world.cur); });
  /* friends keep in touch */
  HC.bus.on('day', () => {
    if (!N.ready || !HC.msg || !HC.msg.send) return;
    for (const r of N.known()) { const rel = N.rel(r.id), tier = N.tier(r.id); if (tier === 'partner' && Math.random() < 0.5 && HC.text.has('msg.partner.sweet')) { HC.msg.send(r.id, HC.text.pick('msg.partner.sweet', { npc: r.first })); break; } if ((tier === 'friend' || tier === 'close friend') && Math.random() < 0.12 && HC.text.has('msg.friend.invite')) { HC.msg.send(r.id, HC.text.pick('msg.friend.invite', { npc: r.first })); break; } void rel; }
  });

  /* talk to the nearest person */
  HC.interactors.push(function (map, px, py) {
    if (!N.ready) return null;
    let best = null, bd = 20 * 20; const L = N.cur;
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.gone || a.down && !a.onInteract) continue; const dx = a.x - px, dy = a.y - 4 - py, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = a; } }
    if (!best) return null;
    const r = best.res, met = r && N.rel(r.id).met;
    const label = best.label || (r ? 'Talk to ' + (met ? r.first : 'the ' + (best.post || (r.act === 'work' && r.loc === 'area') ? N.titleOf(r).toLowerCase() : r.age === 'old' ? 'old-timer' : 'passer-by')) : 'Talk to ' + best.name);
    return { x: best.x, y: best.y - 4, r: 20, label, prio: 3, actor: best, go: () => { if (best.onInteract) best.onInteract(best); else if (N.talk) N.talk(best); } };
  });
  N.WAGE = WAGE; N.TITLE = TITLE;
})();
