/* HYPERCITY — services: grooming, gym, spa, laundry, clinic, college, library, metro/bus, benches, newspapers,
   dumpsters, self-storage. Each registers HC.svc.<name>(spot) or HC.act.<type>(spot).

   HC.services.activity({title, sub, mins, effects, cost, cat, desc, scene, skill:{k:xp}, notes, sleep, kind, onDone})
       the generic "do something for a while" card: charges, skips the clock, applies needs + xp, shows what changed.
   HC.services.hospitalise(reason)   HC.services.sleepRough()   HC.services.price(n)   HC.services.scene(spec)
   HC.edu = { catalog, has(id), progress(id), sitExam(id) }

   State: st.svc {gym, ins, club, clubInvite, storage, lib, search, cls, casino, auction, consign, gus}
          st.edu {courses:{id:{done, passed, fails}}}   st.rep {street}
          st.player.{tattoos, buffs, locker, chips}     (st.arcade lives in ui/leisure.js)
   Bus: 'qualified'(id) 'activity'(kind) 'metro'(from, to) */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, world = HC.world, $ = HC.money, px = HC.px;
  const S = () => HC.state, P = () => HC.state.player, PL = HC.player;
  const SV = (HC.services = {});
  const cpi = () => { try { return (HC.econ && HC.state.econ && HC.econ.cpi) || 1; } catch (e) { return 1; } };
  const price = (SV.price = (n) => { const v = n * cpi(); return v < 20 ? Math.round(v * 100) / 100 : Math.round(v); });
  const sfx = (n, o) => HC.audio && HC.audio.sfx && HC.audio.sfx(n, o);
  const toast = (t, k) => HC.ui.toast(t, k);
  const NEED_LABEL = { hunger: 'Hunger', energy: 'Energy', health: 'Health', hygiene: 'Hygiene', fun: 'Fun', stress: 'Stress' };

  /* ---------- state ---------- */
  function ensure(st) {
    const sv = (st.svc = st.svc || {});
    sv.gym = sv.gym || {}; sv.lib = sv.lib || { day: -99 }; sv.search = sv.search || {}; sv.cls = sv.cls || { day: -1, n: 0 };
    sv.casino = sv.casino || { day: -1, net: 0 }; sv.consign = sv.consign || []; sv.auction = sv.auction || { day: -1, sold: {} };
    st.edu = st.edu || { courses: {} }; st.rep = st.rep || {}; if (st.rep.street == null) st.rep.street = 0;
    const p = st.player; p.tattoos = p.tattoos || []; p.buffs = p.buffs || {}; p.locker = p.locker || []; if (p.chips == null) p.chips = 0; p.quals = p.quals || [];
  }
  const sv = () => S().svc;
  let recur = false;
  HC.reg({
    id: 'services',
    newGame(st) { ensure(st); },
    migrate(st) { ensure(st); },
    onLoad(st) {
      ensure(st);
      if (!recur && HC.finance) {
        recur = true; const nextMon = () => (Math.floor(HC.time.day / 7) + 1) * 7;
        HC.finance.recurring.push({ id: 'gym', label: 'Crown Fitness pass', sub: 'Weekly membership', amount: () => (sv().gym.crownfit ? price(25) : 0), nextDay: nextMon });
        HC.finance.recurring.push({ id: 'healthins', label: 'Meridia Care', sub: 'Health insurance', amount: () => (sv().ins ? price(38) : 0), nextDay: nextMon });
        HC.finance.recurring.push({ id: 'club', label: 'Aurelia Country Club', sub: 'Weekly dues', amount: () => (sv().club ? price(450) : 0), nextDay: nextMon });
        HC.finance.recurring.push({ id: 'storage', label: 'StoreSafe unit', sub: 'Self storage', amount: () => (sv().storage ? price(40) : 0), nextDay: nextMon });
      }
    }
  });
  HC.bus.on('week', () => {
    if (!S() || !S().svc) return; const v = sv();
    const bill = (on, amt, desc, cat, off) => { if (!on) return; const r = HC.bank.bill(price(amt), { desc, cat }); if (r && r.shortfall > 0 && off) off(); };
    bill(v.gym.crownfit, 25, 'Crown Fitness weekly pass', 'health', () => { v.gym.crownfit = false; HC.notify({ app: 'bank', title: 'Crown Fitness', body: 'Payment failed. Your pass has been cancelled.', kind: 'bad' }); });
    bill(v.ins, 38, 'Meridia Care premium', 'health', () => { v.ins = false; HC.notify({ app: 'bank', title: 'Meridia Care', body: 'Premium unpaid. Your cover has lapsed.', kind: 'bad' }); });
    bill(v.club, 450, 'Aurelia Country Club dues', 'fun', () => { v.club = false; HC.notify({ app: 'bank', title: 'Aurelia Country Club', body: 'Dues unpaid. Membership suspended.', kind: 'bad' }); });
    bill(v.storage, 40, 'StoreSafe unit rent', 'housing');
  });

  /* ---------- little scenes for the activity card ---------- */
  const SCENES = {
    gym: { wall: '#3a3f4f', floor: '#b89a6a', items: [['f', 'gym_rack', 6, 34, { tier: 3 }], ['f', 'treadmill', 78, 22, { tier: 3 }]], pose: 'punch', x: 54 },
    box: { wall: '#7a3a30', floor: '#6a6870', items: [['f', 'punching_bag', 76, 22, { tier: 2 }], ['f', 'gym_rack', 4, 34, { tier: 2 }]], pose: 'punch', x: 60, dir: 2 },
    yoga: { wall: '#e6ded0', floor: '#c9b08a', items: [['f', 'gym_mat', 36, 34, {}], ['f', 'plant_tall', 92, 22, { tier: 4 }]], pose: 'sit', x: 52 },
    spa: { wall: '#e6ded0', floor: '#c9b08a', items: [['f', 'hot_tub', 40, 28, { tier: 5 }], ['f', 'plant_tall', 6, 22, { tier: 5 }], ['f', 'lamp_floor', 94, 22, { tier: 4 }]], pose: null },
    wash: { wall: '#e9eef2', floor: '#6f8fa8', items: [['f', 'washer', 8, 30, { tier: 2 }], ['f', 'washer', 24, 30, { tier: 2 }], ['f', 'washer', 40, 30, { tier: 2 }], ['f', 'washer', 88, 30, { tier: 2 }]], pose: 'idle', x: 68, dir: 3 },
    shower: { wall: '#e9eef2', floor: '#cfe0e6', items: [['f', 'shower', 46, 26, { tier: 3 }], ['f', 'sink', 82, 32, { tier: 3 }]], pose: null },
    barber: { wall: '#e3d9c6', floor: '#2a2a34', items: [['f', 'barber_chair', 48, 30, { rot: 0 }], ['f', 'wash_basin', 90, 32, {}]], pose: null },
    tattoo: { wall: '#2a2433', floor: '#16121f', items: [['f', 'tattoo_chair', 46, 24, {}], ['f', 'lamp_floor', 80, 22, { tier: 3 }]], pose: null },
    clinic: { wall: '#eef2f4', floor: '#dfe6ea', items: [['f', 'hospital_bed', 44, 22, {}], ['f', 'iv_stand', 64, 26], ['f', 'med_cabinet', 8, 30]], pose: null },
    class: { wall: '#d8ceb8', floor: '#b8a888', items: [['f', 'school_desk', 22, 36, {}], ['f', 'school_desk', 78, 36, {}], ['f', 'lectern', 50, 20, {}]], pose: 'sit', x: 30, y: 54, dir: 3 },
    study: { wall: '#bcb09a', floor: '#8a6a48', items: [['f', 'library_shelf', 4, 14, {}], ['f', 'study_carrel', 70, 30, {}], ['f', 'library_shelf', 86, 14, {}]], pose: 'sit', x: 56, dir: 2 },
    sleep: { wall: '#22263f', floor: '#3b3a45', items: [['p', 'bench', 56, 52, { v: 0 }], ['p', 'lamp_street', 96, 60, { district: 'oldtown' }]], pose: 'sleep', x: 56, y: 44, night: true },
    bench: { wall: '#73b7e6', floor: '#8d8a84', items: [['p', 'tree_street', 20, 62, { v: 1 }], ['p', 'bench', 60, 54, { v: 0 }], ['p', 'trash_can', 98, 58, {}]], pose: 'sit', x: 60, y: 52 },
    metro: { wall: '#2a2440', floor: '#55535d', items: [['p', 'metro_entrance', 56, 60, { text: 'M' }]], pose: 'idle', x: 92, dir: 1 },
    bus: { wall: '#73b7e6', floor: '#3d3c47', items: [['p', 'bus_shelter', 44, 58, {}], ['p', 'bus_stop_sign', 92, 58, {}]], pose: 'idle', x: 78, dir: 0 },
    trash: { wall: '#4b4954', floor: '#3d3b46', items: [['p', 'dumpster', 44, 56, { v: 2 }], ['p', 'trash_bags', 86, 58, {}]], pose: 'carry', x: 66, dir: 1 },
    movie: { wall: '#2a1a2a', floor: '#5a1f2a', items: [['f', 'cinema_screen', 8, 2, {}], ['f', 'cinema_seats', 24, 44, { w: 4, v: 'back' }]], pose: null, night: true },
    gig: { wall: '#3a2a30', floor: '#3a2a2a', items: [['f', 'drum_kit', 40, 10, {}], ['f', 'speaker_stack', 8, 22], ['f', 'speaker_stack', 90, 22], ['f', 'mic_stand', 26, 30]], pose: 'hands', x: 60, y: 62, dir: 3, night: true },
    golf: { wall: '#73b7e6', floor: '#6fbf5a', items: [['p', 'golf_flag', 90, 50, {}], ['p', 'golf_cart', 18, 56, {}], ['p', 'tree_big', 100, 44, {}]], pose: 'idle', x: 52, dir: 2 },
    read: { wall: '#cfc4ad', floor: '#a67c52', items: [['f', 'armchair', 46, 32, { tier: 3, c: '#5a7a5a' }], ['f', 'lamp_floor', 72, 22, { tier: 3 }], ['f', 'bookshelf', 6, 22, { tier: 3 }]], pose: null },
    storage: { wall: '#e2803a', floor: '#7a7880', items: [['f', 'box_pile', 12, 34, {}], ['f', 'crate', 84, 36, {}], ['f', 'hand_truck', 96, 34, {}]], pose: 'carry', x: 56 }
  };
  /* scene(specOrName) -> 112x64 canvas */
  SV.scene = function (spec) {
    const s = typeof spec === 'string' ? SCENES[spec] : spec; if (!s) return null;
    return px.sprite(112, 64, (g) => {
      px.rect(g, 0, 0, 112, 40, s.wall); px.rect(g, 0, 40, 112, 24, s.floor);
      px.speckle(g, 0, 0, 112, 40, px.shade(s.wall, 0.12), 0.05, 7); px.speckle(g, 0, 40, 112, 24, px.shade(s.floor, -0.2), 0.08, 9);
      px.rect(g, 0, 38, 112, 2, px.shade(s.wall, -0.35)); px.rect(g, 0, 40, 112, 2, 'rgba(10,8,20,0.2)');
      for (const it of s.items || []) {
        try {
          if (it[0] === 'f') { if (!HC.art.furnDefs[it[1]]) continue; const f = HC.art.furn(it[1], it[4] || {}); g.drawImage(f.img, it[2], it[3]); }
          else { if (!HC.art.propDefs || !HC.art.propDefs[it[1]]) continue; const p = HC.art.prop(it[1], it[4] || {}); g.drawImage(p.img, it[2] - p.def.ax, it[3] - p.def.ay); }
        } catch (e) { /* art missing: skip */ }
      }
      if (s.pose) { try { const im = HC.art.charFrame(PL.look(), s.pose, s.dir || 0, 1); g.drawImage(im, (s.x || 56) - (im.width >> 1), (s.y || 58) - im.height); } catch (e) { /* no sprite */ } }
      if (s.night) { g.fillStyle = 'rgba(20,16,60,0.28)'; g.fillRect(0, 0, 112, 64); }
      px.frame(g, 0, 0, 112, 64, '#16121f');
    });
  };

  /* ---------- the activity card ---------- */
  SV.activity = function (o) {
    const p = P();
    if (o.cost > 0) { const r = HC.bank.pay(o.cost, { desc: o.desc || o.title, cat: o.cat || 'fun' }); if (!r.ok) { toast('You can’t afford that (' + $(o.cost, 'cents') + ').', 'bad'); sfx('error'); return false; } }
    const before = Object.assign({}, p.needs), lv = {};
    for (const k in o.skill || {}) lv[k] = Math.floor(PL.level(k));
    PL.busy = Math.max(PL.busy, 1.5); if (o.sleep) PL.sleeping = true;
    if (o.mins) HC.time.skip(o.mins);
    PL.sleeping = false;
    if (o.effects) PL.applyEffects(o.effects);
    for (const k in o.skill || {}) PL.addSkill(k, o.skill[k]);
    if (o.onApply) o.onApply();
    const chips = [];
    for (const k of PL.NEEDS) { const d = Math.round(p.needs[k] - before[k]); if (Math.abs(d) >= 1) { const good = k === 'stress' ? d < 0 : d > 0; chips.push(h('span.pill.' + (good ? 'good' : 'bad'), (d > 0 ? '+' : '') + d + ' ' + NEED_LABEL[k])); } }
    for (const k in o.skill || {}) chips.push(h('span.pill.cy', '+' + Math.round(o.skill[k]) + ' ' + k + ' xp'));
    if (o.cost > 0) chips.push(h('span.pill.acc', '−' + $(o.cost, 'cents')));
    const sc = o.scene ? (o.scene.getContext ? o.scene : SV.scene(o.scene)) : null;
    const hrs = o.mins ? (o.mins >= 60 ? (Math.round(o.mins / 6) / 10) + ' h' : o.mins + ' min') : '';
    HC.ui.modal({
      title: o.title, sub: [o.sub, hrs && hrs + ' pass · now ' + HC.time.clock()].filter(Boolean).join(' · '),
      body: [sc ? h('div.center', HC.icon(sc, 3)) : null, o.text ? h('div', { style: { lineHeight: '1.5' } }, o.text) : null, chips.length ? h('div.row.wrap', { style: { gap: '6px' } }, chips) : null].concat((o.notes || []).map((n) => h('div.sm.mut', n))),
      buttons: [{ label: o.ok || 'Carry on', cls: 'pri' }],
      onClose: () => { if (o.onDone) setTimeout(o.onDone, 0); }
    });
    sfx(o.sfx || 'good'); HC.stat('activities'); HC.bus.emit('activity', o.kind || o.title);
    return true;
  };
  const can = (n) => HC.bank.canAfford(n);
  const tired = (min) => { if (P().needs.energy < min) { toast('You are too tired for that. Get some rest first.', 'bad'); return true; } return false; };

  /* ================================================================ grooming */
  HC.svc.barber = function (s) {
    const art = HC.art, p = P(), cur = p.look, L = { hair: cur.hair | 0, hc: cur.hc | 0, beard: cur.beard | 0 };
    const base = price(s.fee || 18), cv = px.mk(64, 34), view = HC.icon(cv, 4), total = h('div.h2.num');
    const cost = () => (L.hair !== (cur.hair | 0) ? base : 0) + (L.hc !== (cur.hc | 0) ? price(15) : 0) + (L.beard !== (cur.beard | 0) ? price(6) : 0);
    const draw = () => {
      const look = Object.assign({}, PL.look(), L), g = view.getContext('2d'); g.clearRect(0, 0, 64, 34);
      g.fillStyle = '#1e1a2c'; g.fillRect(0, 0, 64, 34);
      try { g.drawImage(art.portrait(look, 32), 0, 1); for (let d = 0; d < 2; d++) g.drawImage(art.charFrame(look, 'idle', d === 0 ? 0 : 2, 0), 34 + d * 15, 6); } catch (e) { /* art missing */ }
      const c = cost(); total.textContent = c ? $(c, 'cents') : 'No change'; name.textContent = art.HAIR_STYLES[L.hair];
    };
    const name = h('div.grow.center', { style: { fontWeight: 600 } }, '');
    const step = (d) => { L.hair = (L.hair + d + art.HAIR_STYLES.length) % art.HAIR_STYLES.length; draw(); };
    const sw = h('div.row.wrap', { style: { gap: '4px' } }, art.HAIR_COLORS.map((c, i) => h('button.btn.sm', { style: { background: c, width: '26px', height: '22px', padding: 0 }, title: 'Colour ' + (i + 1), onclick: () => { L.hc = i; draw(); } })));
    const beard = h('div.row', ['Clean', 'Stubble', 'Full'].map((n, i) => h('button.btn.sm', { onclick: () => { L.beard = i; draw(); } }, n)));
    HC.ui.modal({
      title: world.cur.name || 'Barber', sub: 'Cut ' + $(base, 'cents') + ' · colour ' + $(price(15), 'cents') + ' · beard ' + $(price(6), 'cents'), size: 'wide',
      body: h('div.row.top', { style: { gap: '16px' } }, [h('div', view), h('div.col.grow', [h('div.cap', 'Style'), h('div.row', [h('button.btn', { onclick: () => step(-1) }, '‹'), name, h('button.btn', { onclick: () => step(1) }, '›')]), h('div.cap', 'Colour'), sw, h('div.cap', 'Beard'), beard, h('div.sep'), h('div.row.sb', [h('span.mut', 'Today’s bill'), total])])]),
      buttons: [{ label: 'Never mind', cls: 'ghost' }, { label: 'Take a seat', cls: 'pri', keep: true, onClick: (ctl) => {
        const c = cost(); if (!c) { toast('Pick something to change first.'); return; }
        if (!can(c)) { toast('You can’t afford that (' + $(c, 'cents') + ').', 'bad'); return; }
        ctl.close(); Object.assign(p.look, L); PL.refreshLook(); p.buffs.groomed = HC.time.day + 5; HC.bus.emit('outfit');
        SV.activity({ kind: 'barber', title: 'Fresh cut', sub: world.cur.name, mins: 35, cost: c, cat: 'shopping', desc: 'Barber — ' + (world.cur.name || ''), effects: { hygiene: 16, fun: 6, stress: -4 }, scene: 'barber', text: 'You walk out lighter. People do notice.' });
      } }]
    });
    draw();
  };

  const FLASH = [
    ['anchor', 'Anchor', ['....#....', '...###...', '....#....', '..#####..', '....#....', '#...#...#', '#...#...#', '.#######.', '...###...']],
    ['heron', 'Heron', ['......##.', '.....###.', '......#..', '.....##..', '...####..', '..#####..', '..####...', '...#.#...', '..##.##..']],
    ['rose', 'Rose', ['..####...', '.##..##..', '.#.##.#..', '.##..##..', '..####...', '....#..#.', '...###...', '....#....', '....#....']],
    ['dagger', 'Dagger', ['....#....', '....#....', '....#....', '....#....', '..#####..', '....#....', '....#....', '...###...', '....#....']],
    ['skull', 'Skull', ['..#####..', '.#######.', '.#.###.#.', '.#.###.#.', '.#######.', '..##.##..', '..#####..', '..#.#.#..', '.........']],
    ['wave', 'Tide', ['.........', '..##.....', '.#..#..#.', '#....##..', '.........', '..##.....', '.#..#..#.', '#....##..', '.........']],
    ['bolt', 'Volt', ['.....##..', '....##...', '...##....', '..#####..', '....##...', '...##....', '..##.....', '..#......', '.........']],
    ['dice', 'Snake eyes', ['#########', '#.......#', '#.##....#', '#.##....#', '#.......#', '#....##.#', '#....##.#', '#.......#', '#########']]
  ];
  const flashIcon = (rows, col) => px.sprite(11, 11, (g) => { g.fillStyle = col || '#2a2433'; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (rows[y][x] === '#') g.fillRect(x + 1, y + 1, 1, 1); });
  HC.svc.tattoo = function (s) {
    const p = P(), base = price(s.fee || 180), places = [['Forearm', 1], ['Shoulder', 1.2], ['Back piece', 2.6], ['Neck', 1.5], ['Hand', 1.3]];
    if (p.tattoos.length >= 8) { toast('The artist looks you over. "You’re out of real estate, friend."'); return; }
    let sel = 0, pl = 0; const grid = h('div.grid3', { style: { gridTemplateColumns: 'repeat(4,1fr)' } }), tot = h('div.h2.num'), where = h('div.row.wrap');
    const draw = () => {
      grid.textContent = ''; FLASH.forEach((f, i) => grid.appendChild(h('div.card.click' + (i === sel ? '.hl' : ''), { style: { textAlign: 'center', background: '#efe8d8', color: '#16121f' }, onclick: () => { sel = i; draw(); } }, [HC.icon(flashIcon(f[2]), 4), h('div.xs', { style: { fontWeight: 700 } }, f[1])])));
      where.textContent = ''; places.forEach((q, i) => where.appendChild(h('button.btn.sm' + (i === pl ? '.pri' : ''), { onclick: () => { pl = i; draw(); } }, q[0])));
      tot.textContent = $(Math.round(base * places[pl][1]));
    };
    HC.ui.modal({
      title: 'Inkwell Tattoo', sub: 'Flash off the wall. No refunds, no regrets.', size: 'wide', body: [grid, h('div.cap', 'Placement'), where, h('div.row.sb', [h('span.mut', 'Price'), tot]), p.tattoos.length ? h('div.xs.mut', 'You have: ' + p.tattoos.map((t) => t.name + ' (' + t.place.toLowerCase() + ')').join(', ')) : null],
      buttons: [{ label: 'Not today', cls: 'ghost' }, { label: 'Ink it', cls: 'pri', keep: true, onClick: (ctl) => {
        const c = Math.round(base * places[pl][1]); if (tired(15)) return; if (!can(c)) { toast('You can’t afford that (' + $(c) + ').', 'bad'); return; }
        ctl.close(); const f = FLASH[sel]; p.tattoos.push({ id: f[0], name: f[1], place: places[pl][0], day: HC.time.day }); S().rep.street = (S().rep.street || 0) + 2; HC.stat('tattoos');
        SV.activity({ kind: 'tattoo', title: 'New ink: ' + f[1], sub: places[pl][0], mins: Math.round(70 * places[pl][1]), cost: c, cat: 'shopping', desc: 'Inkwell Tattoo', effects: { health: -4, fun: 12, stress: 4, energy: -6 }, skill: { charisma: 12 }, scene: 'tattoo', text: 'It stings like a wasp with a grudge. It looks exactly like the drawing.', notes: ['Certain crowds in Rustwater and The Glow will read you differently now.'] });
      } }]
    });
    draw();
  };

  /* ================================================================ gym, spa, laundry */
  const gymPass = (b) => { const g = sv().gym; return b === 'crownfit' ? !!g.crownfit : g.gus === HC.time.day || (g.gusPunch | 0) > 0; };
  HC.svc.gymdesk = function (s) {
    const g = sv().gym, crown = s.b === 'crownfit', opts = [];
    if (crown) {
      if (!g.crownfit) opts.push({ label: 'Weekly pass — ' + $(price(25)) + ' / week', sub: 'Billed Mondays. Equipment, classes, showers.', onPick: () => { const r = HC.bank.pay(price(25), { desc: 'Crown Fitness — first week', cat: 'health' }); if (!r.ok) return toast('You can’t afford the first week.', 'bad'); g.crownfit = true; toast('Welcome to Crown Fitness. Towels are by the lockers.', 'good'); sfx('cash'); } });
      else opts.push({ label: 'Cancel membership', sub: 'No more Monday charges.', onPick: () => { g.crownfit = false; toast('Membership cancelled.'); } });
    } else {
      opts.push({ label: 'Day pass — ' + $(price(8)), sub: g.gus === HC.time.day ? 'You already have today’s pass.' : 'Good until closing. Gus stamps your hand.', disabled: g.gus === HC.time.day, onPick: () => { const r = HC.bank.pay(price(8), { desc: 'Gus’s Gym day pass', cat: 'health' }); if (!r.ok) return toast('Gus shakes his head. Eight bucks.', 'bad'); g.gus = HC.time.day; toast('Stamped. Don’t drop the weights.', 'good'); sfx('stamp'); } });
      opts.push({ label: 'Punch card, 10 visits — ' + $(price(60)), sub: (g.gusPunch | 0) + ' visits left on your card', onPick: () => { const r = HC.bank.pay(price(60), { desc: 'Gus’s Gym punch card', cat: 'health' }); if (!r.ok) return toast('Not enough for the card.', 'bad'); g.gusPunch = (g.gusPunch | 0) + 10; toast('Ten visits. The card is already greasy.', 'good'); } });
    }
    opts.push({ label: 'Your training', sub: 'Fitness level ' + PL.level('fitness').toFixed(1) + (crown ? '' : ' · ring record ' + (sv().gus ? sv().gus.w + '–' + sv().gus.l : '0–0')), disabled: true });
    HC.ui.choose(crown ? 'Crown Fitness' : 'Gus’s Gym', opts, { sub: crown ? 'Chrome, playlists and a juice bar.' : 'Chalk, sweat and a radio stuck on one station.' });
  };
  function needPass(s) {
    if (gymPass(s.b)) { const g = sv().gym; if (s.b !== 'crownfit' && g.gus !== HC.time.day) { g.gusPunch--; g.gus = HC.time.day; toast('Punch card: ' + g.gusPunch + ' visits left.'); } return true; }
    toast(s.b === 'crownfit' ? 'Members only. Ask at the front desk for a weekly pass.' : 'Gus wants to see a stamp. Day passes at the desk.', 'bad'); return false;
  }
  HC.svc.workout = function (s) {
    if (!needPass(s) || tired(18)) return;
    const K = { weights: ['Weights', { energy: -22, hunger: -10, stress: -12, hygiene: -14, fun: 4 }, { fitness: 32 }, 60, 'gym', 'Plates, reps, rest. Your arms will file a complaint tomorrow.'], cardio: ['Cardio', { energy: -24, hunger: -12, stress: -14, hygiene: -16, health: 2, fun: 3 }, { fitness: 28 }, 55, 'gym', 'Forty minutes of going nowhere fast. You feel oddly clear.'], boxing: ['Heavy bag', { energy: -24, hunger: -10, stress: -18, hygiene: -15, fun: 6 }, { fitness: 22, fighting: 18 }, 50, 'box', 'The bag does not hit back. That is most of its charm.'], yoga: ['Yoga class', { energy: -8, stress: -24, hygiene: -5, fun: 8 }, { fitness: 14 }, 60, 'yoga', 'Breathe in. Hold. The instructor says your hips are "telling a story".'] }[s.kind] || null;
    if (!K) return;
    SV.activity({ kind: 'workout', title: K[0], sub: world.cur.name, mins: K[3], effects: K[1], skill: K[2], scene: K[4], text: K[5] });
  };
  HC.svc.shower = function (s) {
    const free = gymPass(s.b), c = free ? 0 : price(3);
    SV.activity({ kind: 'shower', title: 'Hot shower', sub: free ? 'Included with your pass' : 'Walk-in', mins: 15, cost: c, cat: 'health', desc: 'Gym shower', effects: { hygiene: 100, stress: -5, energy: 2 }, scene: 'shower', text: 'Somebody left the good soap. Small mercies.' });
  };
  HC.svc.spar = function (s) {
    if (!needPass(s) || tired(22)) return;
    if (P().needs.health < 35) return toast('Gus takes one look at you. "Not today. Go see a doctor."', 'bad');
    const names = ['Dez "Kettle" Okoro', 'Marta Voss', 'Big Lenny', 'Priya "Southpaw" Nair', 'Old Tomasz'], opp = names[(HC.time.day + (P().x | 0)) % names.length];
    const lvl = HC.clamp(1 + Math.floor(PL.level('fighting') / 2.5) + ((HC.time.day % 3) === 0 ? 1 : 0), 1, 5);
    const run = () => HC.minigames.start('lz_spar', { title: 'Sparring — ' + opp, level: lvl, secs: 45, opp }, (res) => {
      const sc = res.score, win = sc >= 0.55, rec = (sv().gus = sv().gus || { w: 0, l: 0 }); if (win) rec.w++; else rec.l++;
      SV.activity({ kind: 'spar', title: win ? 'You took the round' : opp + ' took the round', sub: 'Gus’s Gym · record ' + rec.w + '–' + rec.l, mins: 40, effects: { energy: -26, hunger: -10, hygiene: -16, stress: win ? -20 : -6, fun: win ? 14 : 4, health: -Math.round((1 - sc) * 12) }, skill: { fitness: 22, fighting: Math.round(20 + 40 * sc) }, scene: 'box', text: win ? 'Gus nods once from the corner. From Gus, that is a parade.' : '"Hands up. Always the hands," Gus says, handing you ice.' });
      if (win) S().rep.street = (S().rep.street || 0) + 0.5;
    });
    if (HC.minigames.defs.lz_spar) run(); else SV.activity({ kind: 'spar', title: 'Sparring', mins: 40, effects: { energy: -26, stress: -10, health: -5 }, skill: { fitness: 22, fighting: 30 }, scene: 'box' });
  };
  HC.svc.spa = function (s) {
    const base = s.fee || 95, M = [['Thermal soak', 0.6, 60, { stress: -30, fun: 12, hygiene: 30, energy: 6 }, 'Forty degrees and nobody needs anything from you.'], ['Deep-tissue massage', 1, 75, { stress: -45, fun: 16, energy: 8, health: 3 }, 'Somewhere around your left shoulder, a decade lets go.'], ['The Wavecrest Day', 2.6, 240, { stress: -80, fun: 35, hygiene: 60, energy: 20, health: 6 }, 'Soak, scrub, steam, sleep. You leave walking like someone with no inbox.']];
    HC.ui.choose('Wavecrest Spa', M.map((m) => ({ label: m[0], sub: (m[2] >= 60 ? m[2] / 60 + ' h' : m[2] + ' min') + ' · stress relief', right: $(price(base * m[1])), onPick: () => SV.activity({ kind: 'spa', title: m[0], sub: 'Wavecrest Spa', mins: m[2], cost: price(base * m[1]), cat: 'fun', desc: 'Wavecrest Spa — ' + m[0], effects: m[3], scene: 'spa', text: m[4] }) })), { sub: 'Treatments by the hour. Robes provided.' });
  };
  HC.svc.laundry = function (s) {
    const c = price(s.fee || 6);
    HC.ui.confirm('Suds & Duds', 'Wash and dry everything you are wearing and carrying for <b>' + $(c, 'cents') + '</b>?<br><span class="mut sm">About 70 minutes. Clean clothes last two days and help at interviews.</span>', () => {
      if (SV.activity({ kind: 'laundry', title: 'Laundry day', sub: 'Suds & Duds', mins: 70, cost: c, cat: 'other', desc: 'Suds & Duds laundromat', effects: { hygiene: 28, stress: -4, fun: -3 }, scene: 'wash', text: 'Warm from the dryer. For an hour you are a person who has it together.' })) P().buffs.fresh = HC.time.day + 2;
    }, 'Start a load');
  };
  SV.fresh = () => (P().buffs.fresh || -1) >= HC.time.day;

  /* ================================================================ health */
  const insMul = () => (sv().ins ? 0.2 : 1);
  HC.svc.clinic = function (spot) {
    const bd = spot && spot.b && HC.data.buildings[spot.b], at = (bd && bd.name) || 'Verity General';
    const p = P(), hp = p.needs.health, treat = Math.round(price((100 - hp) * 6 + 30) * insMul());
    HC.ui.choose(at, [
      { label: 'Check-up', sub: 'A nurse, a cuff, a clipboard', right: $(Math.round(price(40) * insMul())), onPick: () => SV.activity({ kind: 'clinic', title: 'Check-up', sub: at, mins: 40, cost: Math.round(price(40) * insMul()), cat: 'health', desc: at + ' — check-up', effects: { health: 5, stress: -3 }, scene: 'clinic', text: hp > 80 ? '"Annoyingly healthy," the nurse says. "Eat a vegetable anyway."' : hp > 45 ? '"You are running on fumes. Sleep, food, in that order."' : '"I would like to keep you here, frankly."' }) },
      { label: 'Treat injuries', sub: hp >= 98 ? 'Nothing to treat' : 'Stitches, scans and the good bandages', right: hp >= 98 ? '' : $(treat), disabled: hp >= 98, onPick: () => SV.activity({ kind: 'clinic', title: 'Patched up', sub: at, mins: 90, cost: treat, cat: 'health', desc: at + ' — treatment', effects: { health: 100, energy: 6, stress: -6 }, scene: 'clinic', text: sv().ins ? 'Meridia Care covered most of it. The form had eleven pages.' : 'The bill is itemised. "Gauze, sterile" appears four times.' }) },
      { label: 'Something for the nerves', sub: 'A short course of Calmex (fictional, and it shows)', right: $(Math.round(price(35) * insMul())), onPick: () => SV.activity({ kind: 'clinic', title: 'Prescription filled', mins: 20, cost: Math.round(price(35) * insMul()), cat: 'health', desc: at + ' — prescription', effects: { stress: -22 }, scene: 'clinic', text: 'Take one with food. Do not operate a forklift.' }) },
      sv().ins ? { label: 'Cancel Meridia Care', sub: 'You pay ' + $(price(38)) + ' a week', onPick: () => { sv().ins = false; toast('Cover cancelled. Try not to fall off anything.'); } }
        : { label: 'Enrol in Meridia Care', sub: 'Cuts every hospital bill by 80%', right: $(price(38)) + '/wk', onPick: () => { const r = HC.bank.pay(price(38), { desc: 'Meridia Care — first premium', cat: 'health' }); if (!r.ok) return toast('You can’t afford the first premium.', 'bad'); sv().ins = true; toast('You are covered. Premiums bill on Mondays.', 'good'); } }
    ], { sub: 'Health ' + Math.round(hp) + '/100' + (sv().ins ? ' · insured with Meridia Care' : ' · uninsured') });
  };
  let lock = false;
  SV.hospitalise = function (reason) {
    if (lock) return; lock = true;
    const p = P(), n = p.needs; PL.busy = 3;
    if (p.veh) p.veh = null;
    const hours = 10 + Math.floor(Math.random() * 11), raw = price(900 + Math.random() * 1500), billAmt = Math.round(raw * insMul());
    PL.sleeping = true; HC.time.skip(hours * 60); PL.sleeping = false;
    n.health = 55; n.energy = Math.max(n.energy, 70); n.hunger = Math.max(n.hunger, 50); n.stress = Math.min(100, n.stress + 10); n.hygiene = Math.max(n.hygiene, 45);
    const r = HC.bank.bill(billAmt, { desc: 'Verity General — emergency care', cat: 'health' });
    try { const m = world.interior('hospital'); const bed = (m && m.wardBed) || (m && m.entry); HC.game.focus = null; world.enter('hospital', null, { instant: true, x: bed.x + 14, y: bed.y + 10 }); } catch (e) { console.warn('hospital map', e); }
    HC.stat('hospital'); sfx('error');
    HC.ui.modal({
      title: 'Verity General Hospital', sub: hours + ' hours later · ' + HC.time.stamp(), closable: false,
      body: [h('div.center', HC.icon(SV.scene('clinic'), 3)), h('div', { style: { lineHeight: '1.5' } }, (reason || 'You collapsed.') + ' Someone called it in and an ambulance did the rest.'), h('div.card', [h('div.kv', [h('span', 'Emergency care'), h('span', $(Math.round(raw)))]), sv().ins ? h('div.kv', [h('span', 'Meridia Care covers'), h('span.pos', '−' + $(Math.round(raw) - billAmt))]) : null, h('div.kv', [h('span', 'You owe'), h('span.acc', $(billAmt))]), r && r.shortfall > 0 ? h('div.xs.neg', $(r.shortfall) + ' could not be paid and has gone to arrears.') : null]), sv().ins ? null : h('div.xs.mut', 'Insurance at the reception desk would have cut this by 80%.')],
      buttons: [{ label: 'Sign the discharge form', cls: 'pri', onClick: () => { lock = false; } }], onClose: () => { lock = false; }
    });
  };
  HC.bus.on('collapse', () => { if (!lock && !(HC.crime && HC.crime.jailed && HC.crime.jailed())) SV.hospitalise(P().needs.hunger <= 0 ? 'You had not eaten in far too long.' : 'You were in bad shape and your body called time.'); });
  HC.bus.on('passout', () => {
    if (lock || HC.ui.pauseCount > 0) return;
    const p = P(), home = HC.realestate && HC.realestate.atHome && HC.realestate.atHome();
    if (home) { lock = true; SV.activity({ kind: 'passout', title: 'Out like a light', sub: 'You never made it to bed', mins: 480, sleep: true, effects: { energy: 70, stress: -6 }, scene: 'read', text: 'You wake up on the floor with a pattern pressed into your cheek.', onDone: () => { lock = false; } }) || (lock = false); return; }
    if (p.needs.health < 30) return SV.hospitalise('Exhaustion finally won.');
    lock = true; if (p.inside) world.exit({ instant: true, street: true });
    if (p.veh) p.veh = null;
    const dn = world.city.districtAt(p.x, p.y), crime = (HC.data.districts[dn] || {}).crime || 0.2, hrs = 4 + Math.floor(Math.random() * 4);
    let b = null, bd = 1e9; for (const s of world.city.spots) if (s.t === 'bench') { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; b = s; } }
    if (b && bd < 900) PL.teleport(b.x, b.y + 6);
    let lost = 0; if (Math.random() < crime * 0.9 && p.cash > 5) { lost = Math.min(300, Math.round(p.cash * (0.1 + Math.random() * 0.3)) * (HC.items ? HC.items.walletMul() : 1)); lost = Math.round(lost); HC.bank.debit('cash', lost, 'Pockets emptied while you slept', 'other'); }
    SV.activity({ kind: 'passout', title: 'You passed out', sub: HC.data.districts[dn].name, mins: hrs * 60, sleep: true, effects: { energy: 45, hygiene: -20, stress: 15, health: -4 }, scene: 'sleep', text: 'You come to on a bench with a stiff neck and no memory of sitting down.' + (lost ? ' Your pockets are ' + $(lost) + ' lighter.' : ''), onDone: () => { lock = false; } }) || (lock = false);
  });

  /* ================================================================ education */
  const CAT = [
    { id: 'cert_food', name: 'Food Handler Certificate', fee: 180, n: 3, subject: 'culinary', lvl: 1, for: 'Kitchens: line cook, chef' },
    { id: 'cert_bar', name: 'Bartending Certificate', fee: 320, n: 4, subject: 'bartending', lvl: 1, for: 'Bars and clubs' },
    { id: 'cert_security', name: 'Security Licence', fee: 450, n: 4, subject: 'security', lvl: 1, for: 'Guard work. Needs a clean record.' },
    { id: 'cdl', name: 'Commercial Driver Licence', fee: 1200, n: 6, subject: 'cdl', lvl: 2, for: 'Trucks, buses, taxis' },
    { id: 'cert_mechanic', name: 'Auto Mechanic Certificate', fee: 1400, n: 8, subject: 'mechanics', lvl: 2, for: 'Garages' },
    { id: 'lic_realestate', name: 'Real Estate Licence', fee: 1600, n: 7, subject: 'realestate', lvl: 2, for: 'Agency work, commission' },
    { id: 'cert_electric', name: 'Electrician Licence', fee: 1900, n: 9, subject: 'electrical', lvl: 2, for: 'Factories, construction, the grid' },
    { id: 'deg_accounting', name: 'Accounting Degree', fee: 9500, n: 14, subject: 'accounting', lvl: 3, for: 'Accountant' },
    { id: 'deg_compsci', name: 'Computer Science Degree', fee: 12000, n: 16, subject: 'compsci', lvl: 3, for: 'Software developer' },
    { id: 'deg_finance', name: 'Finance Degree', fee: 14000, n: 16, subject: 'finance', lvl: 3, for: 'Analyst, banker, broker' },
    { id: 'deg_business', name: 'MBA', fee: 26000, n: 18, subject: 'business', lvl: 4, pre: ['deg_accounting', 'deg_finance', 'deg_compsci'], for: 'Management and the executive floor' },
    { id: 'deg_law', name: 'Law Degree', fee: 38000, n: 22, subject: 'law', lvl: 4, for: 'Lawyer' },
    { id: 'deg_medicine', name: 'Medical Degree', fee: 48000, n: 24, subject: 'medicine', lvl: 5, for: 'Doctor at Verity General' }
  ];
  const course = (id) => CAT.find((c) => c.id === id);
  const E = (HC.edu = {
    catalog: CAT, course,
    has: (id) => P().quals.includes(id),
    progress: (id) => S().edu.courses[id] || null,
    active: () => CAT.filter((c) => S().edu.courses[c.id] && !S().edu.courses[c.id].passed)
  });
  const preOk = (c) => !c.pre || c.pre.some((q) => E.has(q));
  HC.svc.enroll = function () {
    const list = h('div.col', { style: { gap: '6px' } }), ed = S().edu;
    const ctl = HC.ui.modal({ title: 'Verity Community College', sub: 'Registrar · classes 8 AM – 9 PM · two sessions a day at most', size: 'wide', body: list, buttons: [{ label: 'Close', cls: 'ghost' }] });
    const draw = () => {
      list.textContent = '';
      for (const c of CAT) {
        const pr = ed.courses[c.id], has = E.has(c.id), fee = price(c.fee), ready = pr && !pr.passed && pr.done >= c.n;
        const right = has ? h('span.pill.good', 'Qualified') : ready ? h('button.btn.sm.pri', { onclick: () => { ctl.close(); E.sitExam(c.id); } }, pr.fails ? 'Retake exam · ' + $(retake(c)) : 'Sit the exam')
          : pr ? h('div.col', { style: { gap: '3px', width: '120px' } }, [h('div.xs.mut.right', pr.done + ' / ' + c.n + ' sessions'), h('div.bar.cy', h('i', { style: { width: (pr.done / c.n) * 100 + '%' } }))])
            : h('button.btn.sm', { disabled: !preOk(c), onclick: () => { ctl.close(); enrol(c); } }, 'Enrol · ' + $(fee));
        list.appendChild(h('div.li', [h('div.grow', [h('div.t', c.name), h('div.s', c.n + ' sessions · ' + c.for + (c.pre && !preOk(c) ? ' · needs a prior degree' : ''))]), right]));
      }
    };
    draw();
  };
  const retake = (c) => Math.max(price(40), Math.round(price(c.fee) * 0.1));
  function enrol(c) {
    const fee = price(c.fee);
    HC.bank.checkoutUI({ title: 'Enrol: ' + c.name, sub: 'Verity Community College', lines: [{ name: 'Tuition, ' + c.n + ' sessions', price: fee, q: 1 }], total: fee, cat: 'education', desc: 'Tuition — ' + c.name, allowFinance: fee >= 1000 ? { kind: 'student', minDown: 0 } : null, onPaid: () => { S().edu.courses[c.id] = { done: 0, passed: false, fails: 0 }; toast('Enrolled in ' + c.name + '. Classes are in the lecture room.', 'good'); HC.notify({ app: 'calendar', title: 'Verity Community College', body: 'You are enrolled in ' + c.name + '. ' + c.n + ' sessions to go.', kind: 'good' }); } });
  }
  E.sitExam = function (id) {
    const c = course(id), pr = S().edu.courses[id]; if (!c || !pr || pr.passed) return;
    if (pr.done < c.n) return toast('Finish your sessions first (' + pr.done + '/' + c.n + ').');
    if (pr.fails) { const f = retake(c), r = HC.bank.pay(f, { desc: 'Exam retake — ' + c.name, cat: 'education' }); if (!r.ok) return toast('The retake fee is ' + $(f) + '.', 'bad'); }
    const lvl = HC.clamp(c.lvl - (PL.level('intellect') >= 5 ? 1 : 0), 1, 5);
    HC.minigames.start('exam', { title: 'Final exam — ' + c.name, subject: c.subject, level: lvl, secs: 75 + c.lvl * 10, pass: 0.7 }, (res) => {
      const ok = res.done && (res.stats.passed != null ? res.stats.passed : res.score >= 0.7);
      HC.time.skip(90); PL.need('stress', ok ? -10 : 12); PL.need('energy', -10);
      if (ok) { pr.passed = true; if (!P().quals.includes(id)) P().quals.push(id); PL.addSkill('intellect', 40 + c.lvl * 20); HC.bus.emit('qualified', id); HC.stat('quals'); sfx('levelup'); HC.notify({ app: 'jobs', title: 'Qualified: ' + c.name, body: 'New jobs are open to you. Check the listings.', kind: 'good' }); HC.ui.alert('Passed — ' + c.name, 'You scored <b>' + Math.round(res.score * 100) + '%</b>. The registrar stamps the certificate and slides it across the desk.<br><span class="mut sm">' + c.for + '</span>'); }
      else { pr.fails++; HC.ui.alert('Not this time', 'You scored <b>' + Math.round(res.score * 100) + '%</b>; the pass mark is 70%. A retake costs ' + $(retake(c)) + ' at the registrar.'); }
    });
  };
  HC.svc.class = function () {
    const act = E.active(), hr = HC.time.hour, cl = sv().cls;
    if (!act.length) return toast('You are not enrolled in anything. The registrar is by the door.');
    const go = (c) => {
      const pr = S().edu.courses[c.id];
      if (pr.done >= c.n) return E.sitExam(c.id);
      if (hr < 8 || hr >= 21) return toast('No classes now. Lectures run 8 AM to 9 PM.', 'bad');
      if (cl.day === HC.time.day && cl.n >= 2) return toast('Two sessions is the limit for one day. Your brain is full.', 'bad');
      if (tired(15)) return;
      if (cl.day !== HC.time.day) { cl.day = HC.time.day; cl.n = 0; } cl.n++; pr.done++;
      const left = c.n - pr.done;
      SV.activity({ kind: 'class', title: c.name, sub: 'Session ' + pr.done + ' of ' + c.n, mins: 180, effects: { energy: -18, stress: 8, fun: -5, hunger: -6 }, skill: { intellect: 25 }, scene: 'class', text: left ? left + ' session' + (left > 1 ? 's' : '') + ' to go before the exam.' : 'That was the last session. Sit the exam whenever you are ready.', ok: left ? 'Carry on' : 'Got it', onDone: () => { if (!left) HC.ui.confirm('Sit the final exam now?', 'You can also come back later.', () => E.sitExam(c.id), 'Sit the exam'); } });
    };
    if (act.length === 1) go(act[0]); else HC.ui.choose('Which class?', act.map((c) => ({ label: c.name, sub: S().edu.courses[c.id].done + ' / ' + c.n + ' sessions', onPick: () => go(c) })));
  };
  HC.svc.study = function () {
    if (tired(12)) return;
    SV.activity({ kind: 'study', title: 'Quiet study', sub: 'Saltgate Library', mins: 120, effects: { energy: -10, stress: 3, fun: -4 }, skill: { intellect: 18 }, scene: 'study', text: 'Two hours, one radiator ticking, and a man asleep behind a newspaper.' });
  };
  HC.svc.librarian = function () {
    const lib = sv().lib, wait = lib.day + 7 - HC.time.day;
    const skills = ['cooking', 'mechanics', 'driving', 'charisma', 'fitness', 'intellect', 'stealth', 'business', 'trading'];
    if (wait > 0) return toast('"One loan a week, dear." Come back in ' + wait + ' day' + (wait > 1 ? 's' : '') + '.');
    HC.ui.choose('Saltgate Library', skills.map((k) => ({ label: HC.cap(k), sub: 'Level ' + PL.level(k).toFixed(1) + ' · a well-thumbed primer', onPick: () => { if (tired(10)) return; lib.day = HC.time.day; SV.activity({ kind: 'read', title: 'Library book: ' + HC.cap(k), sub: 'Due back whenever, apparently', mins: 150, effects: { energy: -8, stress: -3, fun: 2 }, skill: { [k]: 45 }, scene: 'study', text: 'Someone has underlined the good parts in pencil. They were right about most of them.' }); } })), { sub: 'Borrow one book a week. Free, like it should be.' });
  };

  /* ================================================================ metro + bus */
  const stations = () => world.city.spots.filter((s) => s.t === 'metro');
  HC.act.metro = function (spot) {
    const hr = HC.time.hour;
    if (hr >= 1.5 && hr < 4.5) { sfx('lock_fail'); return toast('Verity Metro is closed 1:30 – 4:30 AM. The gate is down.', 'bad'); }
    const fare = price(2.75), st = stations(), W = 300, Hh = 150, cv = px.mk(W, Hh), g = cv.g, city = world.city;
    const sx = (x) => 16 + (x / city.pw) * (W - 32), sy = (y) => 14 + (y / city.ph) * (Hh - 34);
    g.fillStyle = '#15121f'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#1f3a5a'; g.fillRect(0, sy(HC.data.grid.SHORE * 16) + 8, W, Hh);
    const ord = st.slice().sort((a, b) => Math.atan2(a.y - city.ph / 2, a.x - city.pw / 2) - Math.atan2(b.y - city.ph / 2, b.x - city.pw / 2));
    g.strokeStyle = '#ffb52e'; g.lineWidth = 3; g.beginPath(); ord.forEach((s, i) => (i ? g.lineTo(sx(s.x), sy(s.y)) : g.moveTo(sx(s.x), sy(s.y)))); g.closePath(); g.stroke();
    for (const s of st) { const here = s === spot; g.fillStyle = '#15121f'; g.beginPath(); g.arc(sx(s.x), sy(s.y), 6, 0, 7); g.fill(); g.fillStyle = here ? '#3fe0e8' : '#efe8d8'; g.beginPath(); g.arc(sx(s.x), sy(s.y), 4, 0, 7); g.fill(); px.textC(g, s.name.split(' ')[0], sx(s.x), sy(s.y) + 9, here ? '#3fe0e8' : '#9c95b3'); }
    const mapEl = HC.icon(cv, 1); mapEl.style.width = '100%'; mapEl.style.height = 'auto';
    const rows = st.filter((s) => s !== spot).map((s) => { const d = Math.hypot(s.x - spot.x, s.y - spot.y), mins = Math.round(5 + d / 150); return h('div.li.click', { onclick: () => ride(s, mins) }, [h('div.grow', [h('div.t', s.name), h('div.s', HC.data.districts[s.district].name + ' · about ' + mins + ' min')]), h('span.num.sm', $(fare, 'cents'))]); });
    const ctl = HC.ui.modal({ title: 'Verity Metro', sub: 'You are at ' + spot.name + ' · flat fare ' + $(fare, 'cents'), body: [mapEl, h('div.list', rows)], buttons: [{ label: 'Stay above ground', cls: 'ghost' }] });
    function ride(to, mins) {
      const r = HC.bank.pay(fare, { desc: 'Verity Metro — ' + spot.name + ' to ' + to.name, cat: 'transport' });
      if (!r.ok) { sfx('error'); return toast('You can’t cover the fare (' + $(fare, 'cents') + ').', 'bad'); }
      ctl.close(); PL.busy = 1; HC.time.skip(mins); PL.teleport(to.x, to.y + 8); P().dir = 0; PL.need('energy', -1);
      sfx('metro_chime'); HC.stat('metroRides'); HC.bus.emit('metro', spot.name, to.name);
      toast('Verity Metro: ' + to.name + '. Mind the gap.', 'good');
    }
  };
  HC.act.bus = function (spot) {
    const hr = HC.time.hour; if (hr < 5) return toast('First bus is at 5 AM.', 'bad');
    const fare = price(1.5), stops = world.city.spots.filter((s) => s.t === 'bus' && s !== spot && s.label === spot.label), street = spot.label.split('— ')[1] || 'this street';
    if (!stops.length) return toast('No other stops on this line.');
    const dn = (s) => HC.data.districts[world.city.districtAt(s.x, s.y)].name;
    HC.ui.choose('Bus — ' + street, stops.map((s) => { const mins = Math.round(8 + Math.abs(s.x - spot.x) / 70); return { label: dn(s) + ' stop', sub: (s.x < spot.x ? 'Westbound' : 'Eastbound') + ' · about ' + mins + ' min', right: $(fare, 'cents'), onPick: () => { const r = HC.bank.pay(fare, { desc: 'City bus — ' + street, cat: 'transport' }); if (!r.ok) return toast('Exact fare is ' + $(fare, 'cents') + '.', 'bad'); PL.busy = 1; HC.time.skip(mins); PL.teleport(s.x, s.y + 6); PL.need('energy', 1); sfx('door'); HC.stat('busRides'); toast('You get off at ' + dn(s) + '.', 'good'); } }; }), { sub: 'Slower than the Metro, cheaper, and you get a window.' });
  };

  /* ================================================================ benches, papers, dumpsters */
  const homeless = () => !(HC.realestate && HC.realestate.home && HC.realestate.home());
  HC.act.bench = function (spot) {
    const night = HC.time.night, opts = [
      { label: 'Sit for a while', sub: '30 minutes', onPick: () => sit(spot, 30) },
      { label: 'Rest properly', sub: '2 hours', onPick: () => sit(spot, 120) }
    ];
    if (night && homeless()) opts.push({ label: 'Sleep rough', sub: 'Until morning. Cold, exposed, free.', onPick: () => { PL.teleport(spot.x, spot.y + 4); SV.sleepRough(); } });
    HC.ui.choose('Bench', opts, { sub: night ? 'The city sounds different from down here.' : 'Watch Port Verity go by.' });
  };
  function sit(spot, mins) {
    PL.teleport(spot.x, spot.y + 4); P().dir = 0; PL.pose = { k: 'sit', f: 0 };
    SV.activity({ kind: 'bench', title: mins > 60 ? 'A proper rest' : 'A sit-down', mins, effects: { energy: mins / 12, stress: -mins / 10, fun: mins > 60 ? -2 : 1 }, scene: 'bench', onDone: () => { PL.pose = null; }, text: HC.text && HC.text.pick ? (HC.text.pick('ambient.' + world.city.districtAt(spot.x, spot.y)) || 'Pigeons, traffic, somebody’s radio.') : 'Pigeons, traffic, somebody’s radio.' });
  }
  SV.sleepRough = function () {
    const p = P(), hr = HC.time.hour, until = hr >= 20 ? 24 - hr + 6 : hr < 6 ? 6 - hr : 3, mins = Math.max(180, Math.round(until * 60));
    const dn = world.cur.outdoor ? world.city.districtAt(p.x, p.y) : 'oldtown', crime = (HC.data.districts[dn] || {}).crime || 0.2, wet = HC.env && (HC.env.rain > 0.2 || HC.env.snow > 0.2);
    let lost = 0; if (Math.random() < crime * 0.6 && p.cash > 5) { lost = Math.min(200, Math.round(p.cash * (0.08 + Math.random() * 0.25)) * (HC.items ? HC.items.walletMul() : 1)); lost = Math.round(lost); HC.bank.debit('cash', lost, 'Robbed while sleeping rough', 'other'); }
    PL.pose = { k: 'sleep', f: 0 }; HC.stat('roughNights');
    return SV.activity({ kind: 'sleeprough', title: 'A night outside', sub: HC.data.districts[dn].name, mins, sleep: true, effects: { energy: Math.min(55, mins / 9), hygiene: -25, stress: 12, health: wet ? -9 : -3, fun: -8 }, scene: 'sleep', text: (wet ? 'It rained on you for most of it. ' : 'You slept in pieces. ') + (lost ? 'Somebody went through your pockets: ' + $(lost) + ' gone.' : 'Nobody bothered you, which is its own kind of lonely.'), notes: ['A room at the Starlite is ' + $(price(45)) + ' a night.'], onDone: () => { PL.pose = null; } });
  };
  HC.act.news = function () {
    const c = price(1), r = HC.bank.pay(c, { desc: 'The Verity Ledger', cat: 'other' });
    if (!r.ok) return toast('The paper is ' + $(c, 'cents') + '. The box does not take IOUs.', 'bad');
    sfx('paper'); const st = S(), F = HC.data.flavor || {}, pick = (a) => (a && a.length ? a[(HC.time.day * 7 + 3) % a.length] : null);
    const items = st.news.slice(0, 5), fc = HC.weather ? HC.weather.forecast(2) : [];
    HC.ui.modal({
      title: 'The Verity Ledger', sub: HC.time.date(null, true) + ' · ' + $(c, 'cents'), size: 'wide',
      body: [h('div', { style: { background: '#e9e1cf', color: '#221c14', padding: '14px 16px', borderRadius: '4px', fontFamily: 'Georgia, serif' } }, [
        h('div.center', { style: { font: '700 26px Georgia, serif', letterSpacing: '.04em', borderBottom: '3px double #221c14', paddingBottom: '6px' } }, 'The Verity Ledger'),
        h('div.center', { style: { fontSize: '11px', letterSpacing: '.14em', margin: '4px 0 10px' } }, '“TRUTH IN TRADE” · EST. 1871'),
        items.length ? h('div.col', items.map((n, i) => h('div', [h('div', { style: { font: '700 ' + (i ? 15 : 19) + 'px Georgia, serif' } }, n.head), n.body ? h('div', { style: { fontSize: '13px', lineHeight: '1.45', marginTop: '2px' } }, n.body) : null]))) : h('div', 'A slow news day. The harbour is still wet.'),
        h('div', { style: { borderTop: '1px solid #221c14', marginTop: '10px', paddingTop: '8px', fontSize: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' } }, [
          h('div', [h('b', 'WEATHER '), fc.map((f) => HC.time.DAYS[f.day % 7] + ': ' + HC.weather.NAMES[f.pm].toLowerCase() + ', ' + f.hi + '°').join(' · ')]),
          h('div', [h('b', 'CLASSIFIEDS '), pick(F.lostPets) || 'Lost: one grey cat, answers to nothing.']), h('div', { style: { gridColumn: '1 / 3', fontStyle: 'italic' } }, [h('b', { style: { fontStyle: 'normal' } }, 'YOUR FORTUNE '), pick(F.fortunes) || 'A door you ignored is unlocked.'])])
      ])],
      buttons: [{ label: 'Open VNN on your phone', cls: 'ghost', onClick: () => HC.phone.open('news') }, { label: 'Fold it up', cls: 'pri' }]
    });
    PL.need('fun', 2); HC.stat('papers');
  };
  /* dumpsters + bins */
  HC.interactors.push(function (map, x, y) {
    if (!map.ob || P().veh) return null;
    const bx = x >> 6, by = y >> 6; let best = null, bd = 20;
    for (let j = by - 1; j <= by + 1; j++) for (let i = bx - 1; i <= bx + 1; i++) {
      if (i < 0 || j < 0 || i >= map.bw || j >= map.bh) continue; const l = map.ob[j * map.bw + i];
      for (let k = 0; k < l.length; k++) { const ob = l[k]; if (ob.act !== 'dumpster' && ob.act !== 'trash') continue; const d = Math.hypot(ob.x - x, ob.y + 2 - y); if (d < bd) { bd = d; best = ob; } }
    }
    if (!best) return null;
    return { x: best.x, y: best.y + 2, r: 20, prio: -4, label: best.act === 'trash' ? 'Check the bin' : 'Search the dumpster', go: () => search(best) };
  });
  function search(ob) {
    const key = ob.x + ',' + ob.y, sr = sv().search, now = HC.time.min;
    if (sr[key] && now - sr[key] < 720) return toast('You have been through this one. Nothing new.');
    sr[key] = now; const ks = Object.keys(sr); if (ks.length > 80) for (const k of ks) if (now - sr[k] > 1440) delete sr[k];
    const big = ob.act === 'dumpster', r = Math.random(); PL.busy = 0.6; HC.time.skip(big ? 5 : 2); PL.need('hygiene', big ? -7 : -3); PL.need('stress', 2); HC.stat('dumpsters'); sfx('trash');
    if (r < 0.52) return toast(['Coffee grounds and regret.', 'Nothing. A rat gives you a look.', 'Wet cardboard all the way down.', 'Somebody beat you to it.'][Math.floor(Math.random() * 4)]);
    if (r < 0.84) { const amt = Math.round((0.1 + Math.random() * (big ? 0.9 : 0.4)) * 100) / 100; HC.bank.credit('cash', amt, 'Bottle deposits', 'other'); return toast('A few returnable bottles. ' + $(amt, 'cents') + ' at the machine.', 'money'); }
    let pool = []; try { pool = HC.catalog.search('', { maxPrice: r > 0.97 && big ? 90 : 14, legal: true }).filter((q) => !q.furn && !q.weapon && !q.cook && q.cat !== 'health'); } catch (e) { pool = []; }
    if (!pool.length) return toast('Nothing worth keeping.');
    const it = pool[Math.floor(Math.random() * pool.length)]; HC.inv.add(it.id, 1, { cond: 25 + Math.floor(Math.random() * 40) }); toast('You found ' + it.name + '. Still good. Probably.', 'good');
  }

  /* ================================================================ self storage */
  HC.svc.storage = function (s) {
    const v = sv(), fee = price(s.fee || 40);
    if (!v.storage) return HC.ui.confirm('StoreSafe Self Storage', 'Rent a unit for <b>' + $(fee) + ' a week</b>? First week now, then billed Mondays.<br><span class="mut sm">Keep things here that you would rather not carry — or have found on you.</span>', () => { const r = HC.bank.pay(fee, { desc: 'StoreSafe — first week', cat: 'housing' }); if (!r.ok) return toast('You can’t afford the first week.', 'bad'); v.storage = true; toast('Unit 14 is yours. The key is orange, obviously.', 'good'); sfx('unlock'); HC.svc.storage(s); }, 'Rent unit 14');
    const p = P(), body = h('div.grid2'), name = (it) => { const pr = HC.inv.product(it.id); return pr ? pr.name : it.id; };
    const icon = (it) => { try { return HC.art.itemIcon ? HC.icon(HC.art.itemIcon(it.id), 2) : null; } catch (e) { return null; } };
    const col = (title, list, fn, empty) => h('div.col', [h('div.cap', title), h('div.list.scroll', { style: { maxHeight: '300px' } }, list.length ? list.map((it) => h('div.li.click', { onclick: () => { fn(it); draw(); } }, [icon(it), h('div.grow', [h('div.t', name(it) + (it.q > 1 ? ' ×' + it.q : '')), h('div.s', (it.stolen ? 'hot · ' : '') + 'cond ' + Math.round(it.cond))]), h('span.mut', '⇄')])) : [h('div.empty', empty)])]);
    const draw = () => {
      body.textContent = '';
      body.appendChild(col('Carrying (' + HC.inv.used() + '/' + HC.inv.capacity() + ')', p.inv.filter((it) => !HC.inv.isWorn(it.uid) && p.weapon !== it.uid), (it) => { p.locker.push({ uid: it.uid, id: it.id, q: it.q, cond: it.cond, stolen: it.stolen }); HC.inv.remove(it.uid, it.q); sfx('click'); }, 'Your pockets are empty.'));
      body.appendChild(col('Unit 14 (' + p.locker.length + ')', p.locker, (it) => { if (HC.inv.free() <= 0) return toast('No room to carry that.', 'bad'); p.locker.splice(p.locker.indexOf(it), 1); HC.inv.add(it.id, it.q, { cond: it.cond, stolen: !!it.stolen, silent: true }); sfx('click'); }, 'Bare concrete and one dead moth.'));
    };
    HC.ui.modal({ title: 'StoreSafe — Unit 14', sub: $(fee) + ' a week · click an item to move it', size: 'wide', body, buttons: [{ label: 'End rental', cls: 'bad', onClick: () => { if (p.locker.length) return toast('Empty the unit first.', 'bad'); v.storage = false; toast('Rental ended.'); } }, { label: 'Lock up', cls: 'pri' }] });
    draw();
  };
  if (HC.finance) HC.finance.assets.push({ id: 'locker', label: 'Stored at StoreSafe', value: () => { let v = 0; try { for (const it of P().locker || []) v += HC.catalog.value(it.id, it.cond) * it.q; } catch (e) { v = 0; } return v + (P().chips || 0); } });
})();
