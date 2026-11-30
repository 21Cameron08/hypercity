/* HYPERCITY — phone apps for the city: Maps, Messages, People, VNN (news), Skies (weather), Planner, Loop, Settings.
   Back-end lives in js/sim/messages.js (HC.msg, HC.contacts, HC.social, HC.calendar). Styles: css/apps.css. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, D = HC.data, px = HC.px;
  const safe = (fn, d) => { try { const v = fn(); return v == null ? d : v; } catch (e) { return d; } };
  const viewW = () => { const v = HC.phone && HC.phone.view; return Math.max(240, (v && v.clientWidth ? v.clientWidth : 310) - 20); };
  const AVC = ['#3f74c9', '#2f9c95', '#b5553a', '#7a4fb8', '#4f9a52', '#d43d8f', '#e2803a', '#5d86c9', '#8a6a48'];
  function avatar(name, look, cls) {
    const el = h('div.app-av' + (cls ? '.' + cls : ''), { style: { background: AVC[HC.strHash(String(name)) % AVC.length] } });
    const cv = look && HC.art.portrait ? safe(() => HC.art.portrait(look, 32), null) : null;
    if (cv) { el.style.background = '#2a2540'; el.appendChild(HC.icon(cv, 1)); }
    else { const p = String(name).replace(/^@/, '').split(/[\s.]+/).filter(Boolean); el.textContent = ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
    return el;
  }
  const head = (bg, ey, tt, sb, extra) => h('div.app-head', { style: { background: bg } }, [ey ? h('div.ey', ey) : null, h('div.tt', tt), sb ? h('div.sb', sb) : null, extra || null]);
  const city = () => HC.world && HC.world.city;
  const fmtH = (x) => { x = ((x % 24) + 24) % 24; const hh = Math.floor(x), ap = hh >= 12 ? 'pm' : 'am', h12 = hh % 12 || 12, m = Math.round((x - hh) * 60); return h12 + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ap; };
  const hoursStr = (hr) => (!hr ? '' : hr[0] === 0 && hr[1] >= 24 ? 'Open 24 hours' : fmtH(hr[0]) + ' – ' + fmtH(hr[1]));

  /* ====================================================================== MAPS */
  const CATS = [['food', 'Food'], ['coffee', 'Coffee'], ['grocery', 'Groceries'], ['shops', 'Shops'], ['bank', 'Banks & ATMs'], ['jobs', 'Jobs & offices'], ['housing', 'Housing'], ['health', 'Health'], ['fun', 'Fun'], ['transit', 'Transit'], ['cars', 'Cars & fuel']];
  const CATCOL = { food: '#e2803a', coffee: '#c99a5e', grocery: '#6fb84f', shops: '#e56aa8', bank: '#62d68c', jobs: '#5d86c9', housing: '#a08be8', health: '#ff6464', fun: '#d43d8f', transit: '#3fe0e8', cars: '#4fb0d0', civic: '#c9d0d8', other: '#8a8478' };
  const GROC = { grocery: 1, intlgrocery: 1, convenience: 1, bakery: 1, discount: 1, liquor: 1 };
  const FUN = { cinema: 1, arcade: 1, casino: 1, club: 1, venue: 1, countryclub: 1, tattoo: 1, library: 1, auction: 1 };
  const KINDTXT = {
    food: 'Somewhere to eat. Walk in, order, and your hunger and mood will thank you.', shop: 'A shop. Browse the shelves, fill a basket and pay at the register.', bank: 'A bank branch. Open accounts, apply for cards and loans, move cash.',
    broker: 'The trading floor. Open a brokerage account and deal in VSE-listed shares.', apt: 'Apartments. Units here can be rented, and sometimes bought.', hotel: 'A hotel. Rooms by the night.', motel: 'A motor inn. Cheap rooms by the night, no questions.',
    house: 'A detached home.', mansion: 'A private estate in Aurelia Heights.', office: 'Offices. People work here, and might hire you.', tower: 'An office tower with several firms on different floors.', gym: 'A gym. Trade a day fee for fitness and a clearer head.',
    cityhall: 'City Hall. Licences, records, fines and the occasional queue.', hospital: 'Verity General. Treatment at a price, and jobs for the qualified.', parking: 'A parking structure.', police: 'Police precinct. Best visited voluntarily.',
    barber: 'A barber. A fresh cut changes how people read you.', laundromat: 'Coin laundry. Clean clothes, better impressions.', college: 'Community college. Courses that unlock better-paid work.', library: 'Public library. Quiet, free, and good for the mind.',
    cinema: 'A cinema. Two hours of somebody else\'s problems.', arcade: 'An arcade. Cabinets, tokens, noise.', casino: 'A casino. The house edge is real.', club: 'A nightclub. Cover at the door.', venue: 'A live music venue.', tattoo: 'A tattoo studio.',
    factory: 'A working factory. Shift work around the clock.', warehouse: 'A logistics warehouse. Loading, sorting, driving.', garage: 'An auto shop. Repairs, upgrades, and mechanic work.', gas: 'A fuel station with a small shop.', dealer: 'A vehicle dealership.',
    salvage: 'A salvage yard.', storage: 'Self storage. Rent a unit for what will not fit at home.', construction: 'A construction outfit. Hard hats, early starts.', hall: 'A union hall.', spa: 'A day spa. Stress goes in, calm comes out.', auction: 'An auction house for rare things.', countryclub: 'A members\' club with a restaurant.',
    metro: 'Verity Metro station. Fast travel between districts for a small fare.', bus: 'A bus stop.', atm: 'A cash machine.', vendor: 'A street vendor. Cheap, quick, hot.', stall: 'A market stall.', fuel: 'Fuel pumps.', park: 'A public park.', plaza: 'A public square.', market: 'An open-air market.', lot: 'A parking lot.', pier: 'A pier.'
  };
  function catsOf(def) {
    const c = [], k = def.kind;
    if (k === 'food') { if (def.menu === 'cafe') c.push('coffee'); c.push(def.serve === 'bar' ? 'fun' : 'food'); if (def.serve === 'bar') c.push('food'); }
    if (k === 'shop') { c.push(GROC[def.shop] ? 'grocery' : 'shops'); if (def.shop === 'pharmacy') c.push('health'); }
    if (k === 'gas') { c.push('cars'); c.push('grocery'); }
    if (k === 'bank' || k === 'broker') c.push('bank');
    if (k === 'apt' || k === 'hotel' || k === 'motel' || k === 'house' || k === 'mansion') c.push('housing');
    if (k === 'hospital' || k === 'gym' || k === 'spa' || k === 'barber') c.push('health');
    if (FUN[k]) c.push('fun'); if (k === 'countryclub') c.push('food');
    if (k === 'dealer' || k === 'garage' || k === 'parking' || k === 'salvage') c.push('cars');
    if (k === 'parking') c.push('transit');
    if ((def.jobs && def.jobs.length) || def.floors || k === 'office' || k === 'tower' || k === 'factory' || k === 'warehouse' || k === 'construction') c.push('jobs');
    if (!c.length) c.push(k === 'cityhall' || k === 'police' || k === 'college' || k === 'library' ? 'civic' : 'other');
    return c;
  }
  let PLACES = null;
  function places() {
    const map = city(); if (!map) return [];
    if (PLACES && PLACES.map === map) return PLACES.list;
    const list = [];
    for (const b of map.buildings) {
      const def = b.def, cats = catsOf(def);
      const extra = (def.floors || []).map((f) => f.name).join(' ');
      list.push({ id: 'b:' + b.id, name: def.name, kind: def.kind, cats, col: CATCOL[cats[0]] || CATCOL.other, x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 8, tx: b.tx + b.w / 2, ty: b.ty + b.d / 2, b, def, district: b.district, find: (def.name + ' ' + def.kind + ' ' + (def.shop || '') + ' ' + (def.menu || '') + ' ' + extra + ' ' + (def.sign || '')).toLowerCase() });
    }
    const seen = {};
    for (const s of map.spots) {
      let cat = null, name = s.label;
      if (s.t === 'metro') { cat = 'transit'; name = s.name + ' (Metro)'; } else if (s.t === 'bus') cat = 'transit'; else if (s.t === 'atm') { cat = 'bank'; name = 'ATM'; } else if (s.t === 'vendor') cat = 'food'; else if (s.t === 'stall') cat = 'shops'; else if (s.t === 'fuel') { if (seen.fuel) continue; seen.fuel = 1; cat = 'cars'; }
      if (!cat) continue;
      list.push({ id: 's:' + s.t + ':' + s.x + ':' + s.y, name, kind: s.t, cats: [cat], col: CATCOL[cat], x: s.x, y: s.y, tx: s.x / 16, ty: s.y / 16, spot: s, district: map.districtAt(s.x, s.y), find: (name + ' ' + s.t + ' ' + (s.menu || '') + ' ' + (s.shop || '')).toLowerCase() });
    }
    for (const a of map.areas) if (a.name) list.push({ id: 'a:' + a.name, name: a.name, kind: a.k, cats: [a.k === 'market' ? 'shops' : 'fun'], col: a.k === 'market' ? CATCOL.shops : '#6fb84f', x: (a.x + a.w / 2) * 16, y: (a.y + a.h) * 16 - 8, tx: a.x + a.w / 2, ty: a.y + a.h / 2, area: a, district: map.districtAt((a.x + a.w / 2) * 16, (a.y + a.h / 2) * 16), find: (a.name + ' ' + a.k).toLowerCase() });
    PLACES = { map, list };
    return list;
  }
  /* where the player is on the city map (door of the building when indoors) */
  function playerPos() {
    const sp = HC.state.player, map = city(); if (!map) return null;
    if (sp.map === 'city' || !sp.map) return { x: sp.x, y: sp.y };
    const b = map.bById[sp.inside] || map.bById[String(sp.map).split(':')[0]] || (sp.inside && sp.inside.b && map.bById[sp.inside.b]);
    return b ? { x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 8 } : null;
  }
  function blocksAway(p) { const me = playerPos(); if (!me) return ''; const d = Math.hypot(p.x - me.x, p.y - me.y); const n = Math.round(d / 300); return d < 120 ? 'right here' : n <= 1 ? '1 block' : n + ' blocks'; }
  const TS = 4;                                                            // base map pixels per tile
  let BASE = null;
  function baseMap() {
    const map = city(); if (!map) return null; if (BASE && BASE.map === map) return BASE.cv;
    const TT = HC.TT, W = map.W, H = map.H, cv = px.mk(W * TS, H * TS), g = cv.g;
    const COL = []; COL[TT.ROAD] = '#3b3948'; COL[TT.PARK] = '#3b3948'; COL[TT.CROSS] = '#4b4958'; COL[TT.WALK] = '#6d6a7e'; COL[TT.GRASS] = '#3f7a48'; COL[TT.LAWN] = '#4a8a4c'; COL[TT.GREEN] = '#5a9a54'; COL[TT.FOREST] = '#22472f';
    COL[TT.DIRT] = '#6f5a44'; COL[TT.SAND] = '#c9b684'; COL[TT.WATER] = '#1f5580'; COL[TT.BOARD] = '#9a7448'; COL[TT.PLAZA] = '#8a8798'; COL[TT.ALLEY] = '#4a4756'; COL[TT.LOT] = '#474553'; COL[TT.CONC] = '#6a6870'; COL[TT.PATH] = '#a59c88';
    COL[TT.POOL] = '#4ab8d8'; COL[TT.COURT] = '#3f8f6a'; COL[TT.FLOOR] = '#2a2733'; COL[TT.DOCK] = '#77767c'; COL[TT.VOID] = '#0d0b16';
    const tint = { [TT.ALLEY]: 1, [TT.PLAZA]: 1, [TT.CONC]: 1, [TT.LOT]: 1, [TT.LAWN]: 0.5, [TT.GRASS]: 0.35, [TT.FLOOR]: 1 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = map.tile[y * W + x]; let c = COL[t] || '#0d0b16';
      if (tint[t]) c = px.mix(c, D.districts[HC.world.DIST[map.dist[y * W + x]]].color, 0.2 * tint[t]);
      g.fillStyle = c; g.fillRect(x * TS, y * TS, TS, TS);
    }
    /* lane hints */
    g.fillStyle = 'rgba(217,178,58,.35)';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const m = map.mark[y * W + x]; if (m === 1 && x % 2 === 0) g.fillRect(x * TS, y * TS + TS - 1, TS, 1); else if (m === 3 && y % 2 === 0) g.fillRect(x * TS + TS - 1, y * TS, 1, TS); }
    for (const b of map.buildings) {
      const col = CATCOL[catsOf(b.def)[0]] || CATCOL.other;
      g.fillStyle = px.shade(col, -0.55); g.fillRect(b.tx * TS, b.ty * TS, b.w * TS, b.d * TS);
      g.fillStyle = px.mix(col, '#2a2540', 0.35); g.fillRect(b.tx * TS + 1, b.ty * TS + 1, b.w * TS - 2, b.d * TS - 2);
      g.fillStyle = px.shade(col, 0.2); g.fillRect(b.tx * TS + 1, b.ty * TS + 1, b.w * TS - 2, 1);
      g.fillStyle = '#f4efe6'; g.fillRect(b.door.tx * TS + 1, (b.ty + b.d) * TS - 1, 2, 2);
    }
    BASE = { map, cv }; return cv;
  }
  const MS = { z: 0, cx: 0, cy: 0, cat: null, q: '', sel: null, init: false };
  function mapCanvas(ctx, results) {
    const map = city(), base = baseMap(), w = viewW(), hh = Math.min(300, Math.round(w * 0.7)), dpr = Math.min(3, window.devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); cv.style.height = hh + 'px';
    const g = cv.getContext('2d'), zmin = w / map.W, zmax = 12;
    if (!MS.init) { MS.init = true; MS.z = 3.2; const me = playerPos(); MS.cx = me ? me.x / 16 : map.W / 2; MS.cy = me ? me.y / 16 : map.H / 2; }
    const clampView = () => { MS.z = HC.clamp(MS.z, zmin, zmax); const hw = w / MS.z / 2, hv = hh / MS.z / 2; MS.cx = hw * 2 >= map.W ? map.W / 2 : HC.clamp(MS.cx, hw, map.W - hw); MS.cy = hv * 2 >= map.H ? map.H / 2 : HC.clamp(MS.cy, hv, map.H - hv); };
    const SX = (tx) => (tx - MS.cx) * MS.z + w / 2, SY = (ty) => (ty - MS.cy) * MS.z + hh / 2;
    function pin(x, y, col, r, ring) { g.fillStyle = '#0d0b16'; g.beginPath(); g.arc(x, y, r + 1.5, 0, 6.3); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); if (ring) { g.strokeStyle = ring; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 4, 0, 6.3); g.stroke(); } }
    function label(text, x, y, col) { g.font = '600 10px ' + (getComputedStyle(document.documentElement).getPropertyValue('--f-body') || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'bottom'; const tw = g.measureText(text).width + 8; g.fillStyle = 'rgba(13,11,22,.86)'; g.fillRect(Math.round(x - tw / 2), Math.round(y - 15), Math.round(tw), 14); g.fillStyle = col || '#efe8d8'; g.fillText(text, Math.round(x), Math.round(y - 3)); }
    function draw() {
      clampView();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#1f5580'; g.fillRect(0, 0, w, hh);
      const sw = w / MS.z, sh = hh / MS.z, sx = MS.cx - sw / 2, sy = MS.cy - sh / 2;
      g.drawImage(base, sx * TS, sy * TS, sw * TS, sh * TS, 0, 0, w, hh);
      /* district names when zoomed out, building names when zoomed in */
      if (MS.z < 3.4) {
        const G = D.grid, done = {};
        for (let r = 0; r < G.rowH.length; r++) for (let c = 0; c < G.colW.length; c++) { const dn = G.districts[r][c]; (done[dn] = done[dn] || []).push([G.VX[c] + 4 + G.colW[c] / 2, G.HY[r] + 6 + G.rowH[r] / 2]); }
        g.font = '700 11px ' + (getComputedStyle(document.documentElement).getPropertyValue('--f-disp') || 'monospace'); g.textAlign = 'center'; g.textBaseline = 'middle';
        for (const dn in done) { let ax = 0, ay = 0; for (const p of done[dn]) { ax += p[0]; ay += p[1]; } ax /= done[dn].length; ay /= done[dn].length; const t = D.districts[dn].name.toUpperCase(), X = SX(ax), Y = SY(ay); g.fillStyle = 'rgba(13,11,22,.55)'; g.fillText(t, X + 1, Y + 1); g.fillStyle = px.mix(D.districts[dn].color, '#ffffff', 0.55); g.fillText(t, X, Y); }
      }
      const show = results || [];
      if (MS.z >= 6.5) for (const b of map.buildings) { const X = SX(b.tx + b.w / 2), Y = SY(b.ty + b.d / 2); if (X < -30 || Y < 0 || X > w + 30 || Y > hh + 10) continue; g.font = '500 9px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = b.def.name.length > 18 ? b.def.name.slice(0, 17) + '…' : b.def.name; g.fillStyle = 'rgba(13,11,22,.7)'; g.fillText(t, X + 1, Y + 1); g.fillStyle = '#efe8d8'; g.fillText(t, X, Y); }
      for (const p of show) { if (MS.sel && p.id === MS.sel) continue; const X = SX(p.tx), Y = SY(p.ty); if (X < -8 || Y < -8 || X > w + 8 || Y > hh + 8) continue; pin(X, Y, p.col, 3); }
      const wp = HC.state.player.waypoint;
      if (wp) { const X = SX(wp.x / 16), Y = SY(wp.y / 16); g.fillStyle = '#0d0b16'; g.fillRect(X - 1, Y - 13, 3, 14); g.fillStyle = '#ffb52e'; g.fillRect(X, Y - 12, 1, 12); g.beginPath(); g.moveTo(X + 1, Y - 12); g.lineTo(X + 9, Y - 9); g.lineTo(X + 1, Y - 6); g.fill(); }
      const sel = MS.sel && places().find((p) => p.id === MS.sel);
      if (sel) { const X = SX(sel.tx), Y = SY(sel.ty); pin(X, Y, sel.col, 4.5, '#ffffff'); label(sel.name.length > 26 ? sel.name.slice(0, 25) + '…' : sel.name, X, Y - 8); }
      const me = playerPos(); if (me) { const X = SX(me.x / 16), Y = SY(me.y / 16); g.fillStyle = 'rgba(63,224,232,.25)'; g.beginPath(); g.arc(X, Y, 9, 0, 6.3); g.fill(); pin(X, Y, '#3fe0e8', 3.5, null); g.fillStyle = '#fff'; g.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 2, 2); }
    }
    /* interaction: drag to pan, wheel to zoom, click to pick */
    let drag = null;
    cv.addEventListener('mousedown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: MS.cx, cy: MS.cy, moved: false }; cv.classList.add('drag'); e.preventDefault(); });
    const gone = () => { if (cv.isConnected || !cv._seen) { cv._seen = cv._seen || cv.isConnected; return false; } window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); return true; };
    const move = (e) => { if (gone() || !drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; MS.cx = drag.cx - dx / MS.z; MS.cy = drag.cy - dy / MS.z; draw(); };
    const up = (e) => {
      if (gone() || !drag) return; const d = drag; drag = null; cv.classList.remove('drag');
      if (!d.moved && e.target === cv) {
        const r = cv.getBoundingClientRect(), tx = (e.clientX - r.left - w / 2) / MS.z + MS.cx, ty = (e.clientY - r.top - hh / 2) / MS.z + MS.cy;
        let best = null, bd = 1e9; const reach = Math.max(1.5, 9 / MS.z);
        for (const p of places()) { let dd; if (p.b) { const ddx = Math.max(p.b.tx - tx, 0, tx - (p.b.tx + p.b.w)), ddy = Math.max(p.b.ty - ty, 0, ty - (p.b.ty + p.b.d)); dd = Math.hypot(ddx, ddy); } else dd = Math.hypot(p.tx - tx, p.ty - ty) + 0.6; if (dd < bd) { bd = dd; best = p; } }
        MS.sel = best && bd <= reach ? best.id : null; ctx.refresh();
      }
    };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), mx = e.clientX - r.left - w / 2, my = e.clientY - r.top - hh / 2, wx = mx / MS.z + MS.cx, wy = my / MS.z + MS.cy; MS.z = HC.clamp(MS.z * (e.deltaY < 0 ? 1.25 : 0.8), zmin, zmax); MS.cx = wx - mx / MS.z; MS.cy = wy - my / MS.z; draw(); }, { passive: false });
    draw();
    const zoom = (f) => { MS.z = HC.clamp(MS.z * f, zmin, zmax); draw(); };
    const wrap = h('div.app-mapwrap', [cv, h('div.app-mapctl', [h('button.app-btnico', { title: 'Zoom in', onclick: () => zoom(1.5) }, '+'), h('button.app-btnico', { title: 'Zoom out', onclick: () => zoom(1 / 1.5) }, '−'), h('button.app-btnico', { title: 'Centre on me', onclick: () => { const me = playerPos(); if (me) { MS.cx = me.x / 16; MS.cy = me.y / 16; MS.z = Math.max(MS.z, 4.5); draw(); } } }, HC.ui.icon('pin', '#3fe0e8', 1))]), h('div.app-maplegend', 'Drag to pan · scroll to zoom')]);
    return wrap;
  }
  function placeOpen(p) { return p.def ? HC.world.isOpen(p.def) : true; }
  function placeCard(p, ctx) {
    const sp = HC.state.player, wp = sp.waypoint, isWp = wp && wp.id === p.id;
    const dn = D.districts[p.district], rows = [];
    if (p.def) {
      const def = p.def, open = placeOpen(p);
      rows.push(h('div.row.wrap', [h('span.pill' + (open ? '.good' : '.bad'), open ? 'Open now' : 'Closed'), h('span.xs.mut.num', hoursStr(def.hours)), def.tier ? h('span.xs.acc', '$'.repeat(HC.clamp(def.tier, 1, 5))) : null]));
      const st = def.shop && HC.catalog && HC.catalog.shopTypes && HC.catalog.shopTypes[def.shop];
      if (st && st.name) rows.push(h('div.kv', [h('span', 'Sells'), h('span', { style: { fontFamily: 'var(--f-body)' } }, st.name)]));
      if (def.menu) rows.push(h('div.kv', [h('span', 'Serves'), h('span', { style: { fontFamily: 'var(--f-body)' } }, HC.cap(def.menu === 'finedining' ? 'fine dining' : def.menu === 'fastfood' ? 'fast food' : def.menu === 'bbq' ? 'barbecue' : def.menu === 'bar' || def.menu === 'club' ? 'drinks' : def.menu === 'countryclub' ? 'club dining' : def.menu === 'icecream' ? 'ice cream' : def.menu) + (def.serve === 'table' ? ' · table service' : def.serve === 'bar' ? ' · at the bar' : ' · counter'))]));
      if (def.rate) rows.push(h('div.kv', [h('span', 'Room rate'), h('span', HC.money(def.rate) + ' / night')]));
      if (def.fee) rows.push(h('div.kv', [h('span', def.kind === 'club' || def.kind === 'venue' ? 'Cover' : 'Price'), h('span', 'from ' + HC.money(def.fee))]));
      if (def.floors) rows.push(h('div.col', { style: { gap: '2px' } }, [h('span.cap', 'Directory')].concat(def.floors.map((f) => h('div.kv', [h('span', { style: { color: 'var(--fg)' } }, f.name), h('span', 'Fl ' + f.n)])))));
      if (def.jobs && def.jobs.length) rows.push(h('div.kv', [h('span', 'Employs'), h('span', { style: { fontFamily: 'var(--f-body)', textTransform: 'capitalize' } }, def.jobs.map((j) => j.replace(/_/g, ' ')).join(', '))]));
      if (def.corp) rows.push(h('div.row', [h('span.xs.mut', 'Listed parent'), h('button.app-tk', { onclick: () => ctx.open('broker', { view: 'stock', tk: def.corp }) }, def.corp)]));
    } else if (p.spot && p.spot.t === 'metro') rows.push(h('div.sm.mut', 'Line serves all seven districts. Trains every few minutes, around the clock.'));
    return h('div.card.app-sel', [
      h('div.row.top', [h('div.app-av.sq', { style: { background: p.col } }, HC.ui.icon(p.cats[0] === 'food' || p.cats[0] === 'coffee' ? 'food' : p.cats[0] === 'bank' ? 'bank' : p.cats[0] === 'housing' ? 'home' : p.cats[0] === 'cars' ? 'car' : p.cats[0] === 'jobs' ? 'work' : p.cats[0] === 'health' ? 'heart' : p.cats[0] === 'transit' ? 'pin' : p.cats[0] === 'fun' ? 'star' : 'cart', '#fff', 2)),
        h('div.grow', [h('div.h2', p.name), h('div.xs.mut', (dn ? dn.name : '') + (blocksAway(p) ? ' · ' + blocksAway(p) : ''))]), h('button.x', { title: 'Close', onclick: () => { MS.sel = null; ctx.refresh(); } }, '×')]),
      h('div.sm', { style: { margin: '6px 0' } }, KINDTXT[p.kind] || ''),
      rows.length ? h('div.col', { style: { gap: '4px', marginBottom: '8px' } }, rows) : null,
      h('div.row', [
        isWp ? h('button.btn.wide', { onclick: () => { sp.waypoint = null; HC.bus.emit('waypoint', null); ctx.refresh(); } }, 'Clear waypoint')
          : h('button.btn.pri.wide', { onclick: () => { sp.waypoint = { id: p.id, x: p.x, y: p.y, label: p.name }; HC.bus.emit('waypoint', sp.waypoint); HC.ui.toast('Waypoint set: ' + p.name, 'good'); ctx.refresh(); } }, 'Set waypoint'),
        h('button.btn', { title: 'Show on map', onclick: () => { MS.cx = p.tx; MS.cy = p.ty; MS.z = Math.max(MS.z, 6); ctx.refresh(); } }, 'Centre')
      ])
    ]);
  }
  function renderMaps(view, ctx) {
    if (!city()) { view.appendChild(h('div.empty', 'No signal. The map loads once you are in the city.')); return; }
    if (ctx.params && ctx.params.sel && !ctx.params._used) { ctx.params._used = 1; MS.sel = ctx.params.sel; const p = places().find((x) => x.id === MS.sel); if (p) { MS.init = true; MS.cx = p.tx; MS.cy = p.ty; MS.z = 6; } }
    if (ctx.params && ctx.params.cat && !ctx.params._usedc) { ctx.params._usedc = 1; MS.cat = ctx.params.cat; }
    const all = places(), q = MS.q.trim().toLowerCase();
    let res = all.filter((p) => (!MS.cat || p.cats.indexOf(MS.cat) >= 0) && (!q || p.find.indexOf(q) >= 0));
    const me = playerPos(); if (me) res.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
    const filtered = !!(MS.cat || q);
    const inp = h('input.inp', { id: 'maps-q', type: 'search', placeholder: 'Search Port Verity', value: MS.q, style: { fontFamily: 'var(--f-body)' } });
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { MS.q = inp.value; MS.sel = null; ctx.refresh(); } });
    inp.addEventListener('search', () => { if (inp.value !== MS.q) { MS.q = inp.value; ctx.refresh(); } });
    view.appendChild(h('div.row', [inp, h('button.btn', { onclick: () => { MS.q = inp.value; MS.sel = null; ctx.refresh(); } }, 'Find')]));
    view.appendChild(h('div.app-chips', CATS.map((c) => h('button.app-chip' + (MS.cat === c[0] ? '.on' : ''), { onclick: () => { MS.cat = MS.cat === c[0] ? null : c[0]; MS.sel = null; ctx.refresh(); } }, c[1]))));
    view.appendChild(mapCanvas(ctx, filtered ? res : []));
    const sel = MS.sel && all.find((p) => p.id === MS.sel);
    if (sel) view.appendChild(placeCard(sel, ctx));
    const wp = HC.state.player.waypoint;
    if (wp && !(sel && wp.id === sel.id)) view.appendChild(h('div.note', [HC.ui.icon('pin', '#ffb52e', 2), h('div.grow', [h('div.sm', 'Waypoint: ' + wp.label), h('div.xs.mut', 'Follow the marker at the edge of your screen.')]), h('button.btn.sm', { onclick: () => { HC.state.player.waypoint = null; HC.bus.emit('waypoint', null); ctx.refresh(); } }, 'Clear')]));
    const list = filtered ? res : res.filter((p) => p.b).slice(0, 8);
    view.appendChild(h('div.cap', filtered ? res.length + (res.length === 1 ? ' place' : ' places') + (MS.cat ? ' · ' + CATS.find((c) => c[0] === MS.cat)[1] : '') : 'Nearby'));
    if (!list.length) view.appendChild(h('div.empty', 'Nothing in Port Verity matches that. Try a shorter word or another category.'));
    else view.appendChild(h('div.list', list.slice(0, 40).map((p) => {
      const open = placeOpen(p), dn = D.districts[p.district];
      return h('div.app-place', { onclick: () => { MS.sel = p.id; MS.cx = p.tx; MS.cy = p.ty; MS.z = Math.max(MS.z, 5); ctx.refresh(); HC.phone.view.scrollTop = 0; } }, [h('div.sw', { style: { background: p.col } }), h('div.grow', [h('div.nm', p.name), h('div.sb', (dn ? dn.name : '') + (p.def ? ' · ' + hoursStr(p.def.hours) : ''))]), h('div.col', { style: { gap: '2px', alignItems: 'flex-end' } }, [p.def ? h('span.pill' + (open ? '.good' : '.bad'), open ? 'Open' : 'Closed') : null, h('span.xs.dim.num', blocksAway(p))])]);
    })));
  }
  HC.phone.register({ id: 'maps', name: 'Maps', icon: 'map', color: '#2f9c95', order: 20, render: renderMaps });

  /* ====================================================================== MESSAGES */
  function renderMessages(view, ctx) {
    const M = HC.msg; if (!M || !HC.state.msgs) { view.appendChild(h('div.empty', 'Messages are not set up yet.')); return; }
    if (ctx.view === 'thread') return renderThread(view, ctx);
    const ths = M.threads();
    view.appendChild(head('linear-gradient(135deg,#1f4f9a,#2f6fd0)', D.city.carrier + ' · ' + HC.time.clock(), 'Messages', M.unread() ? M.unread() + ' unread' : 'All caught up'));
    if (!ths.length) { view.appendChild(h('div.empty', 'No messages yet. People text once they have a reason to.')); return; }
    view.appendChild(h('div.list', ths.map((t) => {
      const last = t.msgs[t.msgs.length - 1];
      return h('div.app-thread' + (t.unread ? '.un' : ''), { onclick: () => ctx.push('thread', { key: t.key }) }, [avatar(t.name, t.look), h('div.grow', [h('div.row.sb', [h('div.nm', t.name), h('span.xs.dim.num', HC.time.ago(t.last))]), h('div.pv', (last && last.me ? 'You: ' : '') + (last ? last.text : ''))]), t.unread ? h('i.app-dot') : null]);
    })));
  }
  function renderThread(view, ctx) {
    const M = HC.msg, th = M.thread(ctx.params.key); if (!th) { ctx.back(); return; }
    const fresh = th.unread > 0 || ctx.params._n !== th.msgs.length; ctx.params._n = th.msgs.length;
    M.read(th.key); ctx.title(th.name);
    view.appendChild(h('div.row', [avatar(th.name, th.look, 'lg'), h('div.grow', [h('div.h2', th.name), h('div.xs.mut', th.role || (th.npc != null ? 'Mobile' : 'Business line'))]), th.npc != null && HC.contacts.get('n:' + th.npc) ? h('button.btn.sm', { onclick: () => ctx.open('contacts', { view: 'person', id: 'n:' + th.npc }) }, 'Profile') : null]));
    const conv = h('div.app-conv'); let lastDay = -1;
    for (const m of th.msgs) {
      const d = Math.floor(m.t / 1440); if (d !== lastDay) { lastDay = d; conv.appendChild(h('div.app-stamp', HC.time.date(d) + ' · ' + HC.time.clock(m.t))); }
      conv.appendChild(h('div.app-bub' + (m.me ? '.me' : ''), m.text));
      if (m.choices && !m.done) conv.appendChild(h('div.app-quick', m.choices.map((c) => h('button', { onclick: () => { M.choose(th.key, m.id, c.id); ctx.refresh(); } }, c.label))));
    }
    view.appendChild(conv);
    const inp = h('input.inp', { id: 'msg-reply', type: 'text', maxLength: 240, placeholder: th.noReply ? 'This sender does not take replies' : 'Message', disabled: !!th.noReply });
    const sendIt = () => { const v = inp.value.trim(); if (!v) return; M.reply(th.key, v); inp.value = ''; ctx.refresh(); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') sendIt(); });
    view.appendChild(h('div.app-compose', [inp, h('button.btn.pri', { disabled: !!th.noReply, onclick: sendIt }, 'Send')]));
    if (fresh) setTimeout(() => { if (HC.phone.cur && HC.phone.cur.id === 'messages') HC.phone.view.scrollTop = HC.phone.view.scrollHeight; }, 0);
  }
  HC.phone.register({ id: 'messages', name: 'Messages', icon: 'msg', color: '#2f6fd0', order: 21, live: true, badge: () => (HC.msg && HC.state && HC.state.msgs ? HC.msg.unread() : 0), render: renderMessages });

  /* ====================================================================== PEOPLE */
  function relOf(c) {
    if (c.npc == null || !HC.npc || !HC.npc.rel) return null; const r = safe(() => HC.npc.rel(c.npc), null); if (r == null) return null;
    const aff = typeof r === 'number' ? r : r.aff != null ? r.aff : r.affinity != null ? r.affinity : 0;
    const status = typeof r === 'object' && r.status ? r.status : aff >= 75 ? 'Close friend' : aff >= 40 ? 'Friend' : aff >= 12 ? 'Acquaintance' : aff <= -40 ? 'Hostile' : aff <= -12 ? 'On bad terms' : 'Stranger';
    return { aff, status };
  }
  function renderPeople(view, ctx) {
    const C = HC.contacts; if (!C || !HC.state.contacts) { view.appendChild(h('div.empty', 'Contacts are not set up yet.')); return; }
    if (ctx.view === 'person') return renderPerson(view, ctx);
    const all = C.list(), people = all.filter((c) => !c.biz), biz = all.filter((c) => c.biz);
    view.appendChild(head('linear-gradient(135deg,#4a2c8a,#7a4fb8)', all.length + (all.length === 1 ? ' contact' : ' contacts'), 'People', 'Everyone you have a number for'));
    if (!all.length) { view.appendChild(h('div.empty', 'Nobody yet. Talk to people around town and they end up here.')); return; }
    const row = (c) => { const r = relOf(c); return h('div.app-thread', { onclick: () => ctx.push('person', { id: c.id }) }, [avatar(c.name, c.look, c.biz ? 'sq' : ''), h('div.grow', [h('div.nm', c.name), h('div.pv', c.role || (c.biz ? 'Business' : 'Met ' + HC.time.ago(c.met)))]), r ? h('div.col', { style: { gap: '3px', alignItems: 'flex-end' } }, [h('span.xs.mut', r.status), h('div.app-rel', h('i', { style: { width: HC.clamp((r.aff + 100) / 2, 2, 100) + '%', background: r.aff < 0 ? 'var(--bad)' : 'var(--violet)' } }))]) : null]); };
    if (people.length) { view.appendChild(h('div.cap', 'People')); view.appendChild(h('div.list', people.map(row))); }
    else view.appendChild(h('div.note', [HC.ui.icon('user', '#b78cff', 2), h('div.sm.mut', 'You have not met anyone yet. Say hello to a neighbour, a clerk, a regular at the bar.')]));
    if (biz.length) { view.appendChild(h('div.cap', 'Places')); view.appendChild(h('div.list', biz.map(row))); }
  }
  function renderPerson(view, ctx) {
    const C = HC.contacts, c = C.get(ctx.params.id); if (!c) { ctx.back(); return; }
    ctx.title(c.name); const r = relOf(c);
    view.appendChild(h('div.row', [avatar(c.name, c.look, 'lg' + (c.biz ? '.sq' : '')), h('div.grow', [h('div.h1', c.name), h('div.sm.mut', c.role || (c.biz ? 'Business' : '')), h('div.xs.dim.num', c.phone)])]));
    if (r) view.appendChild(h('div.card', [h('div.row.sb', [h('span.cap', 'Relationship'), h('span.pill.vi', r.status)]), h('div.bar', { style: { marginTop: '6px' } }, h('i', { style: { width: HC.clamp((r.aff + 100) / 2, 2, 100) + '%', background: r.aff < 0 ? 'var(--bad)' : 'var(--violet)' } }))]));
    const where = () => {
      let t = null; if (c.npc != null && HC.npc && HC.npc.locate) t = safe(() => HC.npc.locate(c.npc), null);
      if (!t && c.b && city() && city().bById[c.b]) { const b = city().bById[c.b]; t = { x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 8, label: b.def.name, id: 'b:' + b.id }; }
      return t;
    };
    const w = where();
    view.appendChild(h('div.row', [
      h('button.btn.pri.grow', { onclick: () => { const key = c.npc != null ? 'n:' + c.npc : c.id; if (!HC.msg.thread(key)) { HC.state.msgs.threads[key] = { key, name: c.name, look: c.look, npc: c.npc, role: c.role, msgs: [], unread: 0, last: HC.time.min, noReply: !!c.biz }; } ctx.open('messages', { view: 'thread', key }); } }, 'Message'),
      h('button.btn.grow', { disabled: !w, title: w ? '' : 'No idea where they are right now', onclick: () => { HC.state.player.waypoint = { id: w.id || c.id, x: w.x, y: w.y, label: w.label || c.name }; HC.bus.emit('waypoint', HC.state.player.waypoint); HC.ui.toast('Waypoint set: ' + (w.label || c.name), 'good'); } }, 'Locate')
    ]));
    view.appendChild(h('div.cap', 'What you remember'));
    if (c.notes && c.notes.length) view.appendChild(h('div.col', { style: { gap: '5px' } }, c.notes.map((n) => h('div.app-note', [n.text, h('span.xs.dim', ' · ' + HC.time.ago(n.t))]))));
    else view.appendChild(h('div.sm.dim', 'Nothing in particular. Yet.'));
    view.appendChild(h('div.xs.dim', 'In your phone since ' + HC.time.date(Math.floor(c.met / 1440))));
  }
  HC.phone.register({ id: 'contacts', name: 'People', icon: 'user', color: '#7a4fb8', order: 22, render: renderPeople });

  /* ====================================================================== VNN (news) */
  const NCATS = [['top', 'Top'], ['economy', 'Economy'], ['markets', 'Markets'], ['business', 'Business'], ['city', 'City'], ['crime', 'Crime'], ['culture', 'Culture'], ['sports', 'Sports'], ['realestate', 'Real estate'], ['weather', 'Weather']];
  const NS = { tab: 'top' };
  function renderNews(view, ctx) {
    const st = HC.state, news = st.news || [];
    st.flags.newsSeen = HC.time.min;
    view.appendChild(h('div.app-mast', [h('div.pp', D.city.paper), h('div.ln', [h('span', HC.time.date(null, true)), h('span.live', D.city.tv + ' LIVE')])]));
    const heads = news.slice(0, 8).map((n) => n.head).filter(Boolean);
    if (heads.length) view.appendChild(h('div.app-ticker', h('span', heads.join('   ★   ').toUpperCase())));
    view.appendChild(h('div.app-chips', NCATS.map((c) => h('button.app-chip' + (NS.tab === c[0] ? '.on' : ''), { onclick: () => { NS.tab = c[0]; ctx.refresh(); HC.phone.view.scrollTop = 0; } }, c[1]))));
    let list = NS.tab === 'top' ? news.slice() : news.filter((n) => n.cat === NS.tab);
    if (NS.tab === 'top') { const day = HC.time.min - 1440; list.sort((a, b) => ((b.imp ? 1 : 0) && b.t > day ? 1 : 0) - ((a.imp ? 1 : 0) && a.t > day ? 1 : 0) || b.t - a.t); }
    if (!list.length) { view.appendChild(h('div.empty', NS.tab === 'top' ? 'A quiet news day in Port Verity. The presses are warm, the pages are blank.' : 'Nothing filed under ' + NCATS.find((c) => c[0] === NS.tab)[1] + ' yet.')); return; }
    view.appendChild(h('div.list', list.slice(0, 40).map((n, i) => h('div.app-art' + (i === 0 ? '.lead' : ''), [
      h('div.mt', [h('span', { style: { color: n.cat === 'crime' ? 'var(--bad)' : n.cat === 'markets' || n.cat === 'economy' ? 'var(--acc2)' : 'var(--acc)' } }, (NCATS.find((c) => c[0] === n.cat) || [0, n.cat || 'City'])[1]), h('span', HC.time.ago(n.t)), n.tk ? h('button.app-tk', { title: 'Open ' + n.tk + ' in Tradewise', onclick: () => ctx.open('broker', { view: 'stock', tk: n.tk }) }, n.tk) : null]),
      h('div.hd', n.head), n.body ? h('div.bd', n.body) : null
    ]))));
  }
  HC.phone.register({ id: 'news', name: 'VNN', icon: 'news', color: '#c0392f', order: 30, badge: () => { const st = HC.state; if (!st || !st.news) return 0; const seen = st.flags.newsSeen || 0; let n = 0; for (const x of st.news) { if (x.t > seen) n++; else break; } return Math.min(n, 99); }, render: renderNews });

  /* ====================================================================== SKIES (weather) */
  const SUN = [[6.2, 19.3], [5.5, 20.5], [6.8, 18.2], [7.6, 16.9]];
  function wxIcon(k, night) {
    return px.cache('wxico:' + k + (night ? 'n' : ''), () => px.sprite(14, 12, (g) => {
      const cloud = (x, y, c) => { px.ellipse(g, x + 4, y + 3, 3, 2.5, c); px.ellipse(g, x + 7, y + 2, 3, 3, c); px.rect(g, x + 1, y + 3, 10, 3, c); };
      const orb = () => { if (night) { px.circle(g, 5, 5, 3.5, '#e8ecf6'); px.circle(g, 7, 4, 3, 'rgba(0,0,0,0)'); g.clearRect(6, 1, 4, 5); } else { px.circle(g, 5, 5, 3, '#ffd24a'); for (const p of [[5, 0], [5, 10], [0, 5], [10, 5], [1, 1], [9, 1], [1, 9], [9, 9]]) px.pix(g, p[0], p[1], '#ffb52e'); } };
      if (k === 'clear') orb();
      else if (k === 'cloudy') { orb(); cloud(2, 4, '#c9d0d8'); }
      else if (k === 'fog') { for (let i = 0; i < 4; i++) px.rect(g, 1 + (i & 1) * 2, 2 + i * 3, 10, 1, '#b8c0cc'); }
      else if (k === 'snow') { cloud(1, 1, '#c9d0d8'); for (const p of [[3, 8], [7, 9], [10, 8], [5, 11]]) px.pix(g, p[0], p[1], '#ffffff'); }
      else { cloud(1, 1, k === 'rain' ? '#aeb8c6' : '#7f8a9c'); const n = k === 'rain' ? 2 : 4; for (let i = 0; i < n; i++) { px.pix(g, 3 + i * 2 + (k === 'rain' ? 2 : 0), 8, '#5cb8ff'); px.pix(g, 2 + i * 2 + (k === 'rain' ? 2 : 0), 10, '#5cb8ff'); } if (k === 'storm') { px.line(g, 8, 6, 6, 9, '#ffe14a'); px.line(g, 6, 9, 8, 9, '#ffe14a'); px.line(g, 8, 9, 6, 11, '#ffe14a'); } }
    }));
  }
  function skyScene(w) {
    const W = Math.round(w / 2), H = 74, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.height = H * 2 + 'px';
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const SKY = [[0, '#0d0f2e', '#1a1c48'], [4.8, '#12143a', '#252a5c'], [5.8, '#3a3a78', '#c07a8a'], [6.8, '#6a9ad8', '#f2c0a0'], [8.5, '#4f9ae0', '#9fd0f2'], [16, '#4f9ae0', '#a8d6f4'], [17.6, '#5a7ac8', '#f6c890'], [18.8, '#4a3a88', '#f08a5a'], [19.8, '#2a2466', '#8a4a88'], [21, '#12143a', '#252a5c'], [24, '#0d0f2e', '#1a1c48']];
    /* fixed skyline of Port Verity: [x, width, height] */
    const sky = []; { const r = HC.RNG(1871); let x = 0; while (x < W) { const bw = 4 + r.i(9), bh = 6 + r.i(x > W * 0.35 && x < W * 0.7 ? 26 : 12); sky.push([x, bw, bh, r.i(1000)]); x += bw + (r.chance(0.3) ? 1 : 0); } }
    let raf = 0, last = 0, flash = 0;
    function frame(now) {
      if (!cv.isConnected && last) return; raf = requestAnimationFrame(frame);
      if (now - last < 90) return; last = now; const t = now / 1000;
      const env = HC.env, hour = HC.time.hour, k = env.kind;
      let i = 0; while (i < SKY.length - 2 && hour >= SKY[i + 1][0]) i++; const A = SKY[i], B = SKY[i + 1], f = HC.clamp((hour - A[0]) / (B[0] - A[0]), 0, 1);
      let top = px.mix(A[1], B[1], f), bot = px.mix(A[2], B[2], f); const grey = env.cloud * (k === 'storm' ? 0.75 : 0.55), night = env.nf > 0.6;
      top = px.mix(top, night ? '#1c1f38' : '#6a7488', grey); bot = px.mix(bot, night ? '#2a2e4a' : '#9aa4b4', grey);
      const bands = 9; for (let b = 0; b < bands; b++) { g.fillStyle = px.mix(top, bot, b / (bands - 1)); g.fillRect(0, Math.floor((H * b) / bands), W, Math.ceil(H / bands) + 1); }
      if (env.nf > 0.4 && env.cloud < 0.6) { for (let s = 0; s < 40; s++) { const sx = HC.hash(s, 1, 9) % W, sy = HC.hash(s, 2, 9) % (H - 26); if ((HC.hash(s, Math.floor(t * 2), 5) & 7) === 0) continue; g.fillStyle = 'rgba(255,255,255,' + (0.3 + (s % 5) * 0.14) * env.nf + ')'; g.fillRect(sx, sy, 1, 1); } }
      const sn = SUN[HC.time.season], dayT = (hour - sn[0]) / (sn[1] - sn[0]);
      if (dayT > -0.05 && dayT < 1.05) { const x = Math.round(8 + dayT * (W - 16)), y = Math.round(H - 22 - Math.sin(HC.clamp(dayT, 0, 1) * Math.PI) * (H - 34)); g.fillStyle = 'rgba(255,220,120,' + 0.25 * (1 - grey) + ')'; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.fill(); g.fillStyle = px.mix('#ffd24a', '#c9ccd4', grey); g.fillRect(x - 3, y - 4, 7, 9); g.fillRect(x - 4, y - 3, 9, 7); }
      else { const nt = hour < sn[0] ? (hour + 24 - sn[1]) / (24 - sn[1] + sn[0]) : (hour - sn[1]) / (24 - sn[1] + sn[0]); const x = Math.round(8 + nt * (W - 16)), y = Math.round(H - 26 - Math.sin(HC.clamp(nt, 0, 1) * Math.PI) * (H - 40)); g.fillStyle = px.mix('#eef0f8', '#5a6078', grey * 0.8); g.fillRect(x - 2, y - 3, 5, 7); g.fillRect(x - 3, y - 2, 7, 5); g.fillStyle = px.mix(top, bot, 0.3); g.fillRect(x, y - 3, 3, 4); }
      /* clouds */
      const nC = Math.round(env.cloud * 9); for (let c = 0; c < nC; c++) { const cw = 18 + (HC.hash(c, 3, 2) % 22), cx = ((HC.hash(c, 4, 2) % (W + 60)) + t * (2 + (c % 3))) % (W + 60) - 30, cy = 4 + (HC.hash(c, 5, 2) % 26); const col = night ? px.mix('#4a5278', '#3a4062', grey) : px.mix('#f4f6fa', '#7a8494', grey); g.fillStyle = col; g.fillRect(Math.round(cx), cy + 3, cw, 4); g.fillRect(Math.round(cx) + 3, cy + 1, cw - 8, 3); g.fillRect(Math.round(cx) + 7, cy, Math.max(2, cw - 18), 2); g.fillStyle = px.shade(col, -0.18); g.fillRect(Math.round(cx) + 1, cy + 7, cw - 2, 1); }
      /* bay + skyline */
      const base = H - 9; g.fillStyle = px.mix(night ? '#10203c' : '#2a6f9e', '#4a5870', grey * 0.6); g.fillRect(0, base, W, 9);
      const bcol = night ? '#0d0b16' : px.mix('#2a2a44', '#454a5e', grey * 0.5);
      for (const b of sky) { g.fillStyle = bcol; g.fillRect(b[0], base - b[2], b[1], b[2]); if (env.nf > 0.25) for (let wy = base - b[2] + 2; wy < base - 1; wy += 3) for (let wx = b[0] + 1; wx < b[0] + b[1] - 1; wx += 2) if (HC.hash(wx, wy, b[3]) % 5 < 2) { g.fillStyle = HC.hash(wx, wy, 7) % 6 ? '#ffd97a' : '#9fd0ff'; g.fillRect(wx, wy, 1, 1); g.fillStyle = 'rgba(255,217,122,.18)'; g.fillRect(wx, base + 1 + ((base - wy) >> 3), 1, 2); } }
      if (env.rain > 0.02) { g.fillStyle = 'rgba(190,210,240,.6)'; const n = Math.round(env.rain * 90); for (let r = 0; r < n; r++) { const rx = (HC.hash(r, 1, 3) % (W + 20) + t * 30) % (W + 20) - 10, ry = (HC.hash(r, 2, 3) % H + t * (120 + (r % 5) * 20)) % H; g.fillRect(Math.round(rx), Math.round(ry), 1, 3); } }
      if (env.snow > 0.02) { g.fillStyle = 'rgba(255,255,255,.9)'; const n = Math.round(env.snow * 70); for (let r = 0; r < n; r++) { const rx = (HC.hash(r, 1, 4) % W + Math.sin(t + r) * 4 + W) % W, ry = (HC.hash(r, 2, 4) % H + t * (10 + (r % 4) * 4)) % H; g.fillRect(Math.round(rx), Math.round(ry), 1, 1); } }
      if (env.fog > 0.05) { g.fillStyle = 'rgba(200,206,216,' + env.fog * 0.55 + ')'; g.fillRect(0, H - 40, W, 40); g.fillStyle = 'rgba(200,206,216,' + env.fog * 0.3 + ')'; g.fillRect(0, 0, W, H); }
      if (k === 'storm') { if (flash <= 0 && Math.random() < 0.02) flash = 3; if (flash > 0) { g.fillStyle = 'rgba(255,255,255,' + 0.22 * flash + ')'; g.fillRect(0, 0, W, H); flash--; } }
    }
    raf = requestAnimationFrame(frame); frame(performance.now() + 100);
    return cv;
  }
  function advice() {
    const st = HC.state, now = HC.time.min, plan = (st.weather && st.weather.plan) || [], cur = HC.env.kind, W = HC.weather;
    const next = plan.find((s) => s.t0 > now && s.k !== cur && s.t0 < now + 18 * 60);
    const at = next ? HC.time.clock(next.t0).replace(/:\d\d /, ' ').toLowerCase() : '';
    if (cur === 'storm') return 'Thunder over the bay. Stay off the piers and expect empty streets.';
    if (cur === 'heavy') return 'Heavy rain. The roads shine, the buses crawl, and umbrellas sell out.';
    if (cur === 'rain') return next && (next.k === 'heavy' || next.k === 'storm') ? 'Light rain now, worse from about ' + at + '.' : 'Light rain. Good neon weather on Lumen Street.';
    if (cur === 'fog') return 'Fog off the water. Drive with your lights on and expect it to lift by mid-morning.';
    if (cur === 'snow') return 'Snow. Sidewalks are slow and the heating bill is not.';
    if (next && (next.k === 'heavy' || next.k === 'storm')) return W.NAMES[next.k] + ' after ' + at + '. Be indoors by then, or enjoy the reflections.';
    if (next && next.k === 'rain') return 'Dry for now. Light rain moves in around ' + at + '.';
    if (next && next.k === 'fog') return 'Fog is forecast from about ' + at + '.';
    if (cur === 'clear') return HC.env.nf > 0.6 ? 'A clear night. You can see the Aurelia Heights lights from the Strand.' : HC.env.temp > 26 ? 'Hot and clear. The boardwalk carts will do good business.' : 'Clear skies. A good day to be on foot.';
    return 'Overcast, dry. Unremarkable in the best way.';
  }
  function renderWeather(view, ctx) {
    const W = HC.weather, env = HC.env; if (!W || !HC.state.weather) { view.appendChild(h('div.empty', 'No forecast available.')); return; }
    const w = (HC.phone.view.clientWidth || 310), temp = Math.round(env.temp), feels = Math.round(env.temp - env.wind * 5 - env.rain * 2 - env.snow * 2 + (env.kind === 'clear' && env.nf < 0.3 ? 1 : 0));
    const dist = safe(() => (HC.state.player.map === 'city' ? D.districts[city().districtAt(HC.state.player.x, HC.state.player.y)].name : null), null);
    view.appendChild(h('div.app-sky', [skyScene(w), h('div.ov', [h('div.pl', (dist || D.city.name) + ' · ' + HC.time.clock()), h('div.tp', temp + '°'), h('div.cd', W.name())])]));
    view.appendChild(h('div.note', [HC.icon(wxIcon(env.kind, env.nf > 0.6), 2), h('div.sm.grow', advice())]));
    const sn = SUN[HC.time.season];
    view.appendChild(h('div.app-stats', [h('div', [h('div.cap', 'Feels like'), h('div.v', feels + '°')]), h('div', [h('div.cap', 'Wind'), h('div.v', Math.round(6 + env.wind * 38) + ' km/h')]), h('div', [h('div.cap', 'Roads'), h('div.v', { style: { fontSize: '13px' } }, env.wet > 0.6 ? 'Soaked' : env.wet > 0.2 ? 'Wet' : env.snow > 0.3 ? 'Icy' : 'Dry')]),
      h('div', [h('div.cap', 'Sunrise'), h('div.v', fmtH(sn[0]))]), h('div', [h('div.cap', 'Sunset'), h('div.v', fmtH(sn[1]))]), h('div', [h('div.cap', 'Season'), h('div.v', { style: { fontSize: '13px' } }, HC.time.SEASONS[HC.time.season])])]));
    view.appendChild(h('div.cap', 'Three-day outlook'));
    const fc = W.forecast(3);
    view.appendChild(h('div.card', { style: { padding: '4px 10px' } }, fc.map((f, i) => h('div.app-fc', [h('div', [h('div', { style: { fontWeight: 600 } }, i === 0 ? 'Today' : HC.time.DAYS_LONG[f.day % 7]), h('div.xs.dim', W.NAMES[f.pm])]), h('div.c', [HC.icon(wxIcon(f.am, false), 2), 'am']), h('div.c', [HC.icon(wxIcon(f.pm, false), 2), 'pm']), h('div.c', [HC.icon(wxIcon(f.night, true), 2), 'night']), h('div.num.right.tp', [h('span', f.hi + '°'), h('span.dim', ' / ' + f.lo + '°')])]))));
    view.appendChild(h('div.xs.dim.center', 'Forecast by ' + D.city.tv + ' Weather · updated ' + HC.time.clock()));
  }
  HC.phone.register({ id: 'weather', name: 'Skies', icon: 'sun', color: '#3f74c9', order: 31, render: renderWeather });

  /* ====================================================================== PLANNER */
  const KCOL = { bill: '#ff6464', income: '#62d68c', market: '#3fe0e8', weather: '#5cb8ff', drop: '#e56aa8', city: '#c9d0d8', work: '#ffb52e', social: '#b78cff', home: '#a08be8', event: '#f6d960' };
  const PS = { day: null };
  function renderPlanner(view, ctx) {
    const K = HC.calendar; if (!K) { view.appendChild(h('div.empty', 'The planner is not set up yet.')); return; }
    const d0 = HC.time.day, items = K.items(7), byDay = {}; for (const it of items) (byDay[it.day] = byDay[it.day] || []).push(it);
    if (PS.day != null && (PS.day < d0 || PS.day > d0 + 6)) PS.day = null;
    view.appendChild(head('linear-gradient(135deg,#8a3f12,#e2803a)', 'Week ' + (HC.time.week + 1) + ' · Year ' + HC.time.year, HC.time.date(null, true).replace(/, Year \d+/, ''), items.length ? items.length + ' things in the next seven days' : 'Nothing booked'));
    view.appendChild(h('div.app-week', [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = d0 + i, evs = byDay[d] || [], kinds = []; for (const e of evs) if (kinds.indexOf(e.kind) < 0 && kinds.length < 3) kinds.push(e.kind); return h('button.app-day' + (i === 0 ? '.today' : '') + (PS.day === d ? '.on' : ''), { title: HC.time.date(d, true), onclick: () => { PS.day = PS.day === d ? null : d; ctx.refresh(); } }, [h('span.a', HC.time.DAYS[d % 7]), h('span.n', (d % 28) + 1), h('span.d', kinds.map((k) => h('i', { style: { background: PS.day === d ? '#2a1505' : KCOL[k] || '#9c95b3' } })))]); })));
    const days = PS.day != null ? [PS.day] : [0, 1, 2, 3, 4, 5, 6].map((i) => d0 + i).filter((d) => byDay[d]);
    if (!days.length || (PS.day != null && !byDay[PS.day])) { view.appendChild(h('div.empty', PS.day != null ? 'Nothing on ' + HC.time.date(PS.day, true).replace(/, Year \d+/, '') + '. A free day is worth something.' : 'A clear week. Shifts, rent, market dates and store drops will show up here.')); return; }
    for (const d of days) {
      view.appendChild(h('div.app-dayhd', d === d0 ? 'Today' : d === d0 + 1 ? 'Tomorrow' : HC.time.date(d, true).replace(/, Year \d+/, '')));
      view.appendChild(h('div.list', byDay[d].map((it) => h('div.app-ev' + (it.app ? '.click' : ''), { onclick: it.app ? () => ctx.open(it.app, it.params || null) : null }, [h('div.tm', it.min != null ? HC.time.clock(it.min) : 'All day'), h('div.kb', { style: { background: KCOL[it.kind] || '#9c95b3' } }), h('div.grow', [h('div.tt', it.title), it.sub ? h('div.sb', it.sub) : null])]))));
    }
  }
  HC.phone.register({ id: 'calendar', name: 'Planner', icon: 'cal', color: '#e2803a', order: 32, badge: () => { if (!HC.calendar || !HC.state) return 0; const d = HC.time.day; return safe(() => HC.calendar.items(1).filter((i) => i.day === d && i.kind !== 'market' && i.kind !== 'city').length, 0); }, render: renderPlanner });

  /* ====================================================================== LOOP */
  function renderLoop(view, ctx) {
    const L = HC.social; if (!L || !HC.state.social) { view.appendChild(h('div.empty', 'Loop is not set up yet.')); return; }
    const so = HC.state.social, sp = HC.state.player, mine = so.posts.filter((p) => p.me).length;
    const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(0) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n));
    view.appendChild(h('div.app-prof', [avatar(sp.name, safe(() => HC.player.look(), null), 'lg'), h('div.grow', [h('div.nm', sp.name), h('div.hd', so.handle), h('div.st', [h('span', [h('b', fmt(so.followers)), 'followers']), h('span', [h('b', String(mine)), 'posts']), h('span', [h('b', { style: { fontFamily: 'var(--f-body)', fontSize: '12px', lineHeight: '17px' } }, L.clout()), 'clout'])])])]));
    const inp = h('input.inp', { id: 'loop-compose', type: 'text', maxLength: 180, placeholder: 'What is Port Verity doing to you today?', style: { fontFamily: 'var(--f-body)' } });
    const post = () => { const v = inp.value.trim(); if (!v) { HC.ui.toast('Write something first', 'bad'); return; } L.playerPost(v); inp.value = ''; ctx.refresh(); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') post(); });
    view.appendChild(h('div.row', [inp, h('button.btn.pri', { onclick: post }, 'Post')]));
    if (!so.posts.length) { view.appendChild(h('div.empty', 'The feed is quiet. Give it an hour.')); return; }
    view.appendChild(h('div.list', so.posts.slice(0, 60).map((p) => h('div.app-post' + (p.promo ? '.promo' : '') + (p.me ? '.me' : ''), [
      avatar(p.name, p.look, p.promo || p.city ? 'sq' : ''),
      h('div.grow', [h('div.who', [h('span.nm', p.name), h('span.hd', p.handle), h('span.hd.tm', '· ' + HC.time.ago(p.t))]), p.promo ? h('span.pill.acc', 'Sponsored') : p.city ? h('span.pill.cy', 'Official') : null, h('div.tx', p.text),
        h('button.app-like' + (p.liked ? '.on' : ''), { title: p.liked ? 'Unlike' : 'Like', onclick: () => { L.like(p.uid); ctx.refresh(); } }, [HC.ui.icon('heart', p.liked ? '#ff4fa3' : '#9c95b3', 1), fmt(p.likes)]),
        p.replies ? h('div', p.replies.map((r) => h('div.app-reply', [h('b', r.handle + ' '), r.text]))) : null])
    ]))));
  }
  HC.phone.register({ id: 'loop', name: 'Loop', icon: 'social', color: '#d43d8f', order: 33, render: renderLoop });

  /* ====================================================================== SETTINGS */
  function renderSettings(view, ctx) {
    const A = HC.audio;
    view.appendChild(head('linear-gradient(135deg,#3a3650,#5a5670)', 'Pingo OS 12 · ' + D.city.carrier, 'Settings', 'Hypercity build ' + HC.VERSION));
    const acts = [];
    acts.push(h('button.btn.pri', { onclick: () => { if (HC.game.save()) ctx.refresh(); } }, 'Save now'));
    if (HC.ui.pause) acts.push(h('button.btn', { onclick: () => { HC.phone.hide(); HC.ui.pause(); } }, 'Pause menu'));
    if (HC.ui.mapView) acts.push(h('button.btn', { onclick: () => { HC.phone.hide(); HC.ui.mapView(); } }, 'Full map'));
    view.appendChild(h('div.card', [h('div.row.sb', [h('span.cap', 'Game'), h('span.xs.dim', HC.state.savedAt ? 'Last saved ' + new Date(HC.state.savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Not saved yet')]), h('div.row.wrap', { style: { marginTop: '8px' } }, acts), h('div.xs.mut', { style: { marginTop: '6px' } }, 'The game also saves by itself every two in-game hours and when you close the tab.')]));
    if (A && A.vol) {
      const rows = [['master', 'Master'], ['music', 'Music'], ['amb', 'City ambience'], ['sfx', 'Effects']].map((r) => { const val = h('span.num.xs', Math.round((A.vol[r[0]] || 0) * 100) + '%'); const inp = h('input.app-range', { id: 'vol-' + r[0], type: 'range', min: 0, max: 100, step: 5, value: Math.round((A.vol[r[0]] || 0) * 100) }); inp.addEventListener('input', () => { const o = {}; o[r[0]] = inp.value / 100; A.setVolume(o); val.textContent = inp.value + '%'; HC.state.flags.vol = Object.assign({}, A.vol); }); return h('div', [h('div.row.sb', [h('label.sm', { htmlFor: 'vol-' + r[0] }, r[1]), val]), inp]); });
      rows.push(h('button.btn.sm', { onclick: () => { A.mute(!A.muted); ctx.refresh(); } }, A.muted ? 'Unmute' : 'Mute everything'));
      view.appendChild(h('div.card', [h('div.cap', 'Sound')].concat(rows)));
    }
    const keys = [['W A S D', 'Walk'], ['Shift', 'Run'], ['E', 'Use, talk, enter'], ['F', 'Get in or out of a vehicle'], ['Tab / P', 'Phone'], ['I', 'Inventory'], ['M', 'Map'], ['Esc', 'Close or pause']];
    view.appendChild(h('div.card', [h('div.cap', { style: { marginBottom: '6px' } }, 'Controls'), h('div.app-keys', keys.reduce((a, k) => a.concat([h('span', k[0].split(' ').map((x) => (x === '/' ? ' / ' : h('span.kbd', { style: { marginRight: '2px' } }, x)))), h('span.mut', k[1])]), []))]));
    const tips = (D.flavor && D.flavor.tips) || [];
    if (tips.length) view.appendChild(h('div.note', [HC.ui.icon('bolt', '#ffb52e', 2), h('div.grow', [h('div.cap', 'Tip'), h('div.sm', tips[(HC.time.day + Math.floor(HC.time.hour / 6)) % tips.length])])]));
    const hist = (D.flavor && D.flavor.history) || [];
    view.appendChild(h('div.card', [h('div.cap', 'About ' + D.city.name), h('div.sm', { style: { margin: '6px 0 8px' } }, D.city.history), hist.length ? h('div.app-tl', hist.reduce((a, e) => a.concat([h('b', String(e.year)), h('span', e.text)]), [])) : null, h('div.xs.dim', { style: { marginTop: '8px' } }, 'Motto: ' + D.city.motto + ' · Founded ' + D.city.founded)]));
  }
  HC.phone.register({ id: 'settings', name: 'Settings', icon: 'gear', color: '#5a5670', order: 90, render: renderSettings });

  /* restore saved volumes once audio exists */
  HC.bus.on('start', (st) => { if (st && st.flags && st.flags.vol && HC.audio && HC.audio.setVolume) HC.audio.setVolume(st.flags.vol); });
})();
