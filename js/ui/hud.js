/* HYPERCITY — HUD: clock/weather/place, money, wanted, needs, minimap, interaction prompt, context chips,
   waypoint arrow, notification toasts, banners. DOM overlay; the world canvas stays untouched.

   Hooks other systems may provide (all optional, all guarded):
     HC.jobs.hud()         -> null | {title, sub, progress:0..1}
     HC.traffic.hud()      -> null | {name, mph, fuel:0..1 | null, gear}
     HC.crime.weaponHud()  -> null | {name, ammo, mag, reserve}
     HC.hud.markers.push(fn)   fn(map) -> [{x, y, c:'#hex', big?:bool}]   minimap + city map markers (world px)
   state.player.waypoint = {x, y, label} | null      state.player.wanted 0..5
   state.player.basket   = [{id, price, q}]           (count + total shown as a chip)                    */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, ui = HC.ui;
  const hud = (HC.hud = { markers: [], visible: true });

  /* extra pixel icons */
  Object.assign(ui.icons, {
    drop: ['.....#......', '.....#......', '....###.....', '....###.....', '...#####....', '...#####....', '..#######...', '..#######...', '..#######...', '..#######...', '...#####....', '....###.....'],
    smile: ['............', '...######...', '..#......#..', '.#..#..#..#.', '.#..#..#..#.', '.#........#.', '.#.#....#.#.', '.#..####..#.', '..#......#..', '...######...', '............', '............'],
    swirl: ['............', '...#####....', '..#.....#...', '.#..###..#..', '.#.#...#.#..', '.#.#.#.#.#..', '.#.#.##..#..', '.#.#....#...', '.#..####....', '..#.........', '...######...', '............'],
    cloud: ['............', '............', '....###.....', '...#####.#..', '..########..', '.##########.', '############', '############', '.##########.', '............', '............', '............'],
    rain: ['....###.....', '...#####.#..', '..########..', '.##########.', '############', '.##########.', '............', '..#..#..#...', '.#..#..#....', '............', '..#..#..#...', '.#..#..#....'],
    tstorm: ['....###.....', '...#####.#..', '..########..', '.##########.', '############', '.##########.', '......##....', '.....##.....', '....####....', '......##....', '.....##.....', '....#.......'],
    fog: ['............', '............', '.##########.', '............', '...########.', '............', '.########...', '............', '..#########.', '............', '............', '............'],
    snow: ['....###.....', '...#####.#..', '..########..', '.##########.', '############', '.##########.', '............', '..#...#...#.', '.....#......', '.#.....#....', '....#.....#.', '............'],
    moon: ['............', '....####....', '...###......', '..###.......', '..###.......', '..###.......', '..###.......', '..####......', '...####..#..', '....#####...', '............', '............'],
    phone: ['............', '...######...', '...#....#...', '...#....#...', '...#....#...', '...#....#...', '...#....#...', '...#....#...', '...######...', '...##..##...', '...######...', '............'],
    wstar: ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '...######...', '..########..', '..###..###..', '.###....###.', '.#........#.', '............']
  });
  const NEED = [['hunger', 'food', 'Hunger', '#ffb52e'], ['energy', 'bolt', 'Energy', '#ffe27a'], ['health', 'heart', 'Health', '#ff6464'], ['hygiene', 'drop', 'Hygiene', '#5cc8ff'], ['fun', 'smile', 'Fun', '#62d68c'], ['stress', 'swirl', 'Stress', '#b78cff']];
  const VERB = { door: 'Enter', metro: 'Ride from', vendor: 'Order at', stall: 'Browse', atm: 'Use', vend: 'Use', bench: 'Sit on', news: 'Read', bus: 'Wait at', fuel: 'Refuel at', dumpster: 'Search', trash: 'Search', dock: 'Inspect' };
  const WX = { clear: 'sun', cloudy: 'cloud', rain: 'rain', heavy: 'rain', storm: 'tstorm', fog: 'fog', snow: 'snow' };
  let el = {}, built = false, lastDist = null, lastPlace = '', helpT = 0, moved = false;

  function build() {
    if (built) return; built = true;
    const root = ui.root();
    el.root = h('div#hud');
    el.vig = h('div.vig');
    el.clock = h('div.hud-clock.hud-sh'); el.date = h('span'); el.wx = h('span.wx');
    el.place = h('div.hud-place.hud-sh');
    el.tl = h('div.hud-tl', [el.clock, h('div.hud-date.hud-sh', [el.date, el.wx]), el.place]);
    el.cash = h('div.hud-cash.hud-sh'); el.bank = h('div.hud-bank.hud-sh'); el.wanted = h('div.hud-wanted', { hidden: true });
    for (let i = 0; i < 5; i++) el.wanted.appendChild(h('span.st', ui.icon('wstar', '#ffcf5a', 2)));
    el.notes = h('div.hud-notes.pe');
    el.tr = h('div.hud-tr', [el.cash, el.bank, el.wanted, el.notes]);
    el.needs = h('div.hud-needs.pe'); el.need = {};
    for (const n of NEED) { const bar = h('i'); const row = h('div.hud-need', { title: n[2] }, [ui.icon(n[1], n[3], 1), h('div.bar', bar)]); el.need[n[0]] = { row, bar }; el.needs.appendChild(row); }
    el.mini = px.mk(132, 132);
    el.miniBtn = h('button.hud-mini.pe', { title: 'City map (M)', onclick: () => ui.mapView && ui.mapView() }, el.mini);
    el.phoneBdg = h('i.bdg', { hidden: true });
    el.phoneBtn = h('button.hud-btn.pe', { title: 'Phone (Tab)', onclick: () => HC.phone.toggle() }, [ui.icon('phone', '#efe8d8', 2), el.phoneBdg]);
    el.bagBtn = h('button.hud-btn.pe', { title: 'Inventory (I)', onclick: () => ui.inventory && ui.inventory() }, ui.icon('bag', '#efe8d8', 2));
    el.br = h('div.hud-br', [h('div.hud-btns', [el.bagBtn, el.phoneBtn]), el.miniBtn]);
    el.help = h('div.hud-help.hud-sh', [['WASD', 'Move'], ['Shift', 'Run'], ['E', 'Use'], ['Tab', 'Phone'], ['I', 'Bag'], ['M', 'Map'], ['Esc', 'Menu']].map((k) => h('span', [h('span.kbd', k[0]), k[1]])));
    el.chips = h('div.hud-chips'); el.prompt = h('div.hud-prompt', { hidden: true });
    el.bc = h('div.hud-bc', [el.help, el.chips, el.prompt]);
    el.way = h('div.hud-way', [h('div.arr'), h('div.lbl.hud-sh')]);
    for (const k of ['vig', 'tl', 'tr', 'needs', 'br', 'bc', 'way']) el.root.appendChild(el[k]);
    root.insertBefore(el.root, root.firstChild);
    requestAnimationFrame(frame);
  }

  /* ---------- public ---------- */
  hud.setVisible = function (v) { hud.visible = !!v; if (el.root) el.root.classList.toggle('off', !hud.visible); };
  hud.flash = function (text) { if (!el.root) return; const f = h('div.hud-flash.hud-sh', text); el.root.appendChild(f); setTimeout(() => f.remove(), 2300); };
  hud.banner = function (title, sub) {
    if (!el.root) return; if (el.banner) el.banner.remove();
    const b = (el.banner = h('div.hud-banner.hud-sh', [h('div.a', title), h('div.rule'), sub ? h('div.s', sub) : null]));
    el.root.appendChild(b); setTimeout(() => { if (el.banner === b) el.banner = null; b.remove(); }, 3500);
  };
  hud.note = function (n) {
    if (!el.notes || n.silent || !hud.visible) return;
    const app = HC.phone.get(n.app);
    const t = h('button.hud-note' + (n.kind && n.kind !== 'info' ? '.' + n.kind : ''), { onclick: () => { t.remove(); n.read = true; if (app) HC.phone.open(app.id); else HC.phone.show(); } }, [
      h('div.sq', { style: { background: (app && app.color) || '#3a3452' } }, ui.icon((app && app.icon) || 'bell', '#fff', 2)),
      h('div.grow', [h('div.t', n.title || (app ? app.name : 'Notice')), n.body ? h('div.b', n.body) : null])
    ]);
    el.notes.appendChild(t); while (el.notes.children.length > 3) el.notes.removeChild(el.notes.firstChild);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 5200);
    if (HC.audio && HC.audio.sfx) HC.audio.sfx('notif');
  };
  /* all marker providers -> flat list */
  hud.allMarkers = function (map) {
    const out = [];
    for (const f of hud.markers) { try { const r = f(map); if (r) for (const m of r) if (m) out.push(m); } catch (e) { /* provider not ready */ } }
    return out;
  };

  /* ---------- city map image (shared with the full map view) ---------- */
  const TC = () => { const T = HC.TT, c = []; c[T.ROAD] = '#4d4b5b'; c[T.PARK] = '#4d4b5b'; c[T.CROSS] = '#6a6878'; c[T.WALK] = '#8f8c99'; c[T.GRASS] = '#4f8f45'; c[T.LAWN] = '#63a852'; c[T.GREEN] = '#7dbf5e'; c[T.FOREST] = '#2c5238'; c[T.WATER] = '#245f8c'; c[T.SAND] = '#d6bf8b'; c[T.BOARD] = '#a9814f'; c[T.PLAZA] = '#a9a8ae'; c[T.ALLEY] = '#5d5b69'; c[T.LOT] = '#5a5964'; c[T.CONC] = '#807f7c'; c[T.DOCK] = '#8b8a8c'; c[T.PATH] = '#c9bfa6'; c[T.POOL] = '#4ab8d8'; c[T.COURT] = '#3f8f6a'; c[T.DIRT] = '#8a6f52'; c[T.FLOOR] = '#2a2733'; c[T.VOID] = '#15121f'; return c; };
  hud.MAPS = 4;                                             // px per tile in the cached image
  hud.cityImage = function () {
    const map = HC.world.city; if (!map) return null;
    return px.cache('hud:citymap', () => px.sprite(map.W * 4, map.H * 4, (g) => {
      const c = TC(), W = map.W;
      for (let y = 0; y < map.H; y++) for (let x = 0; x < W; x++) {
        const t = map.tile[y * W + x]; g.fillStyle = c[t] || '#15121f'; g.fillRect(x * 4, y * 4, 4, 4);
        const mk = map.mark[y * W + x];
        if (mk === 1) { g.fillStyle = '#b8963a'; g.fillRect(x * 4, y * 4 + 3, 2, 1); } else if (mk === 3) { g.fillStyle = '#b8963a'; g.fillRect(x * 4 + 3, y * 4, 1, 2); }
        else if (t === HC.TT.WATER && ((x * 7 + y * 13) % 11 === 0)) { g.fillStyle = '#3a7fb0'; g.fillRect(x * 4, y * 4 + 1, 3, 1); }
      }
      for (const b of map.buildings) {
        const d = HC.data.districts[b.district], col = px.mix(d ? d.color : '#8a8794', '#efe8d8', 0.25);
        g.fillStyle = px.shade(col, -0.55); g.fillRect(b.tx * 4, b.ty * 4, b.w * 4, b.d * 4);
        g.fillStyle = col; g.fillRect(b.tx * 4 + 1, b.ty * 4 + 1, b.w * 4 - 2, b.d * 4 - 2);
        g.fillStyle = px.shade(col, 0.3); g.fillRect(b.tx * 4 + 1, b.ty * 4 + 1, b.w * 4 - 2, 1);
        g.fillStyle = '#16121f'; g.fillRect(b.door.tx * 4 + 1, b.door.ty * 4 - 1, 2, 1);
      }
      for (const s of map.spots) if (s.t === 'metro') { g.fillStyle = '#16121f'; g.fillRect((s.x >> 2) - 3, (s.y >> 2) - 3, 6, 6); g.fillStyle = '#3fe0e8'; g.fillRect((s.x >> 2) - 2, (s.y >> 2) - 2, 4, 4); }
    }));
  };

  function drawMini(sp, map, t) {
    const g = el.mini.g, S = 132; g.imageSmoothingEnabled = false;
    if (map.outdoor) {
      const img = hud.cityImage(); if (!img) return;
      /* 2 px per tile: a 66-tile window around the player */
      const sw = 264, sx = HC.clamp(sp.x / 4 - sw / 2, 0, img.width - sw), sy = HC.clamp(sp.y / 4 - sw / 2, 0, img.height - sw);
      g.drawImage(img, sx, sy, sw, sw, 0, 0, S, S);
      const P = (wx, wy) => [Math.round((wx / 4 - sx) / 2), Math.round((wy / 4 - sy) / 2)];
      const dot = (wx, wy, c, big) => { let [x, y] = P(wx, wy); const off = x < 3 || y < 3 || x > S - 4 || y > S - 4; x = HC.clamp(x, 3, S - 4); y = HC.clamp(y, 3, S - 4); const r = big ? 3 : 2; g.fillStyle = '#0d0b16'; g.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); if (off) { g.fillStyle = '#0d0b16'; g.fillRect(x - 1, y - 1, 2, 2); } };
      for (const m of hud.allMarkers(map)) dot(m.x, m.y, m.c || '#efe8d8', m.big);
      const wp = sp.waypoint; if (wp) dot(wp.x, wp.y, '#ffb52e', true);
      const tg = HC.player.target; if (tg && Math.floor(t * 3) % 2) { const [x, y] = P(tg.x, tg.y); g.fillStyle = '#3fe0e8'; g.fillRect(x - 1, y - 1, 3, 3); }
      arrow(g, ...P(sp.x, sp.y), sp.dir);
    } else {
      g.fillStyle = '#15121f'; g.fillRect(0, 0, S, S);
      const W = map.W || 1, H = map.H || 1, k = Math.max(1, Math.min(8, Math.floor(Math.min((S - 16) / W, (S - 16) / H)))), ox = Math.round((S - W * k) / 2), oy = Math.round((S - H * k) / 2);
      g.fillStyle = '#3a3452'; g.fillRect(ox - 2, oy - 2, W * k + 4, H * k + 4); g.fillStyle = '#57506d'; g.fillRect(ox, oy, W * k, H * k);
      if (map.solid) { g.fillStyle = '#2a2540'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map.solid[y * W + x]) g.fillRect(ox + x * k, oy + y * k, k, k); }
      if (map.spots) for (const s of map.spots) if (s.t === 'exit' || s.t === 'door') { g.fillStyle = '#ffb52e'; g.fillRect(ox + Math.round((s.x / 16) * k) - 2, oy + Math.round((s.y / 16) * k) - 1, 4, 2); }
      arrow(g, ox + Math.round((sp.x / 16) * k), oy + Math.round((sp.y / 16) * k), sp.dir);
    }
  }
  function arrow(g, x, y, dir) {
    const pts = { 0: [[0, 3], [-3, -2], [3, -2]], 3: [[0, -3], [-3, 2], [3, 2]], 1: [[-3, 0], [2, -3], [2, 3]], 2: [[3, 0], [-2, -3], [-2, 3]] }[dir] || [[0, 3], [-3, -2], [3, -2]];
    const tri = (c, grow) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + pts[0][0] * grow, y + pts[0][1] * grow); g.lineTo(x + pts[1][0] * grow, y + pts[1][1] * grow); g.lineTo(x + pts[2][0] * grow, y + pts[2][1] * grow); g.closePath(); g.fill(); };
    tri('#0d0b16', 2.6); tri('#ffffff', 1.7);
  }

  /* ---------- per-frame ---------- */
  let slowT = 0, miniN = 0, lastTarget = null, lastChips = '', cashShown = null;
  function frame(now) {
    requestAnimationFrame(frame);
    const st = HC.state; if (!st || !st.player || !HC.game.started || !hud.visible || !HC.world.cur) return;
    const sp = st.player, map = HC.world.cur, t = now / 1000;
    /* prompt */
    const tg = HC.player.target, show = tg && !ui.blocking() && !sp.veh || (tg && tg.key === 'veh' && !ui.blocking());
    if (show) {
      if (tg !== lastTarget) {
        lastTarget = tg; el.prompt.textContent = '';
        const key = tg.key === 'veh' ? 'F' : 'E', verb = tg.prompt ? '' : tg.verb || VERB[tg.t] || 'Use';
        el.prompt.appendChild(h('span.kbd', key));
        if (tg.prompt) el.prompt.appendChild(h('span', tg.prompt)); else { el.prompt.appendChild(h('span.v', verb)); el.prompt.appendChild(h('span', tg.label || '')); }
        if (tg.t === 'door' && HC.world.city && HC.world.city.bById[tg.b] && !HC.world.isOpen(HC.world.city.bById[tg.b].def)) el.prompt.appendChild(h('span.pill.bad', 'Closed'));
      }
      el.prompt.hidden = false;
    } else { el.prompt.hidden = true; lastTarget = null; }
    /* waypoint */
    const wp = sp.waypoint, R = HC.render;
    if (wp && map.outdoor && !ui.blocking()) {
      const s = R.toScreen(wp.x, wp.y), w = window.innerWidth, hh = window.innerHeight, m = 46, dist = Math.hypot(wp.x - sp.x, wp.y - sp.y);
      if (dist < 26) { sp.waypoint = null; hud.flash('Arrived' + (wp.label ? ': ' + wp.label : '')); }
      const on = s.x > m && s.y > m + 40 && s.x < w - m && s.y < hh - m;
      const x = HC.clamp(s.x, m, w - m), y = HC.clamp(on ? s.y - 46 : s.y, s.x > w - 340 ? 150 : m + 30, hh - (s.x > w - 240 ? 190 : m + 60));
      el.way.style.display = 'block'; el.way.style.left = x + 'px'; el.way.style.top = y + 'px'; el.way.classList.toggle('on', on);
      el.way.firstChild.style.transform = on ? '' : 'rotate(' + (Math.atan2(s.y - hh / 2, s.x - w / 2) + Math.PI / 2) + 'rad)';
      el.way.lastChild.textContent = (wp.label ? wp.label + ' · ' : '') + Math.round(dist / 8) + ' m';
      el.way.lastChild.style.transform = x > w - 150 ? 'translateX(-100%)' : x < 150 ? 'translateX(0)' : 'translateX(-50%)'; el.way.lastChild.style.left = x > w - 150 ? '12px' : x < 150 ? '-12px' : '50%';
    } else el.way.style.display = 'none';
    if (HC.input && (HC.input.down('left') || HC.input.down('right') || HC.input.down('up') || HC.input.down('down'))) moved = true;
    if (++miniN % 3 === 0) drawMini(sp, map, t);
    if (t - slowT < 0.2) return; slowT = t;
    /* slow text */
    const T = HC.time, clk = T.clock().split(' ');
    el.clock.textContent = clk[0]; el.clock.appendChild(h('small', clk[1]));
    el.date.textContent = T.date();
    const env = HC.env, night = T.hour < 5.5 || T.hour >= 19.8, ic = env.kind === 'clear' && night ? 'moon' : WX[env.kind] || 'sun';
    if (el.wx._k !== ic + env.temp) { el.wx._k = ic + env.temp; el.wx.textContent = ''; el.wx.appendChild(ui.icon(ic, '#3fe0e8', 1)); el.wx.appendChild(document.createTextNode(env.temp + '°')); el.wx.title = HC.weather ? HC.weather.name() : ''; }
    let place, col = null;
    if (map.outdoor) { const dn = map.districtAt(sp.x | 0, sp.y | 0), d = HC.data.districts[dn]; place = d ? d.name : ''; col = d && d.color; } else place = map.name || 'Indoors';
    if (place !== lastPlace) { lastPlace = place; el.place.textContent = ''; if (col) el.place.appendChild(h('i', { style: { background: col } })); el.place.appendChild(h('span', place)); el.place.classList.remove('pop'); void el.place.offsetWidth; el.place.classList.add('pop'); }
    /* money */
    const cash = Math.round(sp.cash || 0);
    if (cash !== cashShown) { cashShown = cash; el.cash.textContent = ''; el.cash.appendChild(h('b', '$')); el.cash.appendChild(document.createTextNode(HC.money(cash).replace('$', ''))); }
    let bank = null; try { if (HC.bank && st.bank && HC.bank.accounts().length) { bank = 0; for (const a of HC.bank.accounts()) bank += a.bal; } } catch (e) { bank = null; }
    el.bank.textContent = bank == null ? 'cash only' : 'bank ' + HC.money(bank, 'short');
    const wl = sp.wanted || 0; el.wanted.hidden = wl <= 0; if (wl > 0) [...el.wanted.children].forEach((s, i) => s.classList.toggle('on', i < Math.ceil(wl)));
    /* needs */
    for (const n of NEED) { const v = sp.needs[n[0]], e = el.need[n[0]], bad = n[0] === 'stress' ? v > 85 : v < 15, low = n[0] === 'stress' ? v > 65 : v < 32; e.bar.style.width = Math.round(v) + '%'; e.row.classList.toggle('crit', bad); e.row.classList.toggle('low', low && !bad); e.row.title = n[2] + ' ' + Math.round(v) + '%'; }
    el.vig.classList.toggle('hurt', sp.needs.health < 25);
    /* chips */
    const chips = [];
    if (sp.basket && sp.basket.length) { let n = 0, tot = 0; for (const b of sp.basket) { n += b.q || 1; tot += (b.price || 0) * (b.q || 1); } chips.push(['cart', 'Basket ' + n, HC.money(tot)]); }
    let j = null, v = null, wpn = null;
    try { j = HC.jobs && HC.jobs.hud && HC.jobs.hud(); } catch (e) { j = null; }
    try { v = HC.traffic && HC.traffic.hud && HC.traffic.hud(); } catch (e) { v = null; }
    try { wpn = HC.crime && HC.crime.weaponHud && HC.crime.weaponHud(); } catch (e) { wpn = null; }
    if (j) chips.push(['work', j.title || 'On shift', j.sub || '', j.progress]);
    if (v) chips.push(['car', (v.name ? v.name + ' ' : '') + Math.round(v.mph != null ? v.mph : v.speed || 0) + ' mph', v.fuel == null ? '' : 'fuel', v.fuel]);
    if (wpn) chips.push(['skull', wpn.name || 'Armed', wpn.ammo == null ? '' : wpn.ammo + (wpn.reserve != null ? ' / ' + wpn.reserve : '')]);
    const key = JSON.stringify(chips);
    if (key !== lastChips) { lastChips = key; el.chips.textContent = ''; for (const c of chips) el.chips.appendChild(h('div.hud-chip', [ui.icon(c[0], '#efe8d8', 1), h('span', c[1]), c[3] != null ? h('div.bar' + (c[3] < 0.2 ? '.bad' : ''), h('i', { style: { width: Math.round(HC.clamp(c[3], 0, 1) * 100) + '%' } })) : null, c[2] ? h('span.num', c[2]) : null])); }
    /* phone badge + first-minutes help */
    let nb = 0; for (const n of st.notifs) if (!n.read) nb++;
    el.phoneBdg.hidden = !nb; el.phoneBdg.textContent = nb > 9 ? '9+' : nb;
    if (!st.flags.helpDone) { helpT += 0.2; if (helpT > 45 || (moved && helpT > 14)) { st.flags.helpDone = 1; el.help.classList.add('gone'); setTimeout(() => { el.help.hidden = true; }, 1300); } } else if (!el.help.hidden && !el.help.classList.contains('gone')) el.help.hidden = true;
  }

  /* ---------- events ---------- */
  HC.bus.on('boot', build);
  HC.bus.on('start', () => { build(); lastPlace = ''; cashShown = null; lastChips = ''; helpT = 0; moved = false; if (el.help) { el.help.hidden = !!HC.state.flags.helpDone; el.help.classList.remove('gone'); } if (el.notes) el.notes.textContent = ''; });
  HC.bus.on('notify', (n) => hud.note(n));
  HC.bus.on('money', (tx) => {
    if (!el.cash || !tx || !tx.amt || !hud.visible || Math.abs(tx.amt) < 0.005) return;
    const d = h('span.hud-delta.' + (tx.amt > 0 ? 'pos' : 'neg'), (tx.amt > 0 ? '+' : '−') + HC.money(Math.abs(tx.amt), Math.abs(tx.amt) < 100 ? 'cents' : undefined) + (tx.desc ? '  ' + String(tx.desc).slice(0, 22) : ''));
    for (const o of el.cash.querySelectorAll('.hud-delta')) o.remove();
    el.cash.appendChild(d); setTimeout(() => d.remove(), 1750); cashShown = null;
  });
  HC.bus.on('day', (d) => { if (HC.game.started && hud.visible && !ui.titleActive) hud.banner(HC.time.DAYS_LONG[d % 7], HC.time.SEASONS[Math.floor(d / 28) % 4] + ' ' + ((d % 28) + 1) + ' · Year ' + (1 + Math.floor(d / 112))); });
  HC.bus.on('key', (k) => {
    if (!HC.game.started || ui.titleActive) return;
    if (k === 'esc') { if (ui.closeTop()) return; if (ui.topModal()) return; if (HC.phone.isOpen) { HC.phone.hide(); return; } if (HC.realestate && HC.realestate.build && (HC.realestate.build.on || performance.now() - (HC.realestate.build.endedAt || 0) < 250)) return;   /* Esc cancels a piece / leaves decorating */ ui.pause && ui.pause(); return; }
    if (HC.minigames && HC.minigames.active) return;
    const top = ui.topModal();
    if (k === 'phone') { if (!top) HC.phone.toggle(); }
    else if (k === 'inv') { if (top && top.tag === 'inv') top.close(); else if (!ui.blocking() && ui.inventory) ui.inventory(); }
    else if (k === 'map') { if (top && top.tag === 'map') top.close(); else if (!ui.blocking() && ui.mapView) ui.mapView(); }
  });
  /* Esc while focus sits in a form field never reaches the game key map: handle it here */
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !ui.titleActive) { if (!ui.closeTop() && HC.phone.isOpen) HC.phone.hide(); } });
})();
