/* HYPERCITY — pause menu, settings, controls help, and the full city map.
   HC.ui.pause()  HC.ui.settings()  HC.ui.help()  HC.ui.mapView()
   Settings persist in localStorage 'hypercity.settings' and are applied as soon as this file loads. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, ui = HC.ui;
  const KEY = 'hypercity.settings';
  const S = (ui.prefs = { vol: { master: 0.8, sfx: 0.8, amb: 0.6, music: 0.5 }, zoom: 0 });
  function loadPrefs() { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (r) { if (r.vol) Object.assign(S.vol, r.vol); if (typeof r.zoom === 'number') S.zoom = HC.clamp(r.zoom | 0, -1, 1); } } catch (e) { /* storage unavailable: defaults */ } }
  function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  function applyPrefs() { if (HC.audio && HC.audio.setVolume) HC.audio.setVolume(S.vol); if (HC.render) { HC.render.zoomBias = S.zoom; if (HC.render.cv) HC.render.resize(); } }
  loadPrefs(); applyPrefs();
  HC.bus.on('boot', applyPrefs);

  /* ---------- save files ----------
     Export writes the save as a .json file; import reads one back. On a hosted page the browser download is
     handed to the host's `downloads` capability; standalone it is an ordinary blob download. */
  let dlCap = null;
  try { if (window.claude && window.claude.use) window.claude.use('downloads').then((d) => { dlCap = d; }, () => {}); } catch (e) { /* standalone */ }
  function rawSave() {
    if (HC.state && HC.game.started && !ui.titleActive) return HC.game.exportSave();
    try { return localStorage.getItem('hypercity.save.v1') || ''; } catch (e) { return ''; }
  }
  ui.saveToFile = function () {
    const raw = rawSave(); if (!raw) { ui.toast('No saved game yet', 'bad'); return; }
    let name = 'save', day = 0; try { const o = JSON.parse(raw); name = String(o.player.name || 'save').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'save'; day = Math.floor(o.time.min / 1440) + 1; } catch (e) { /* keep defaults */ }
    const filename = 'hypercity-' + name + '-day' + day + '.json';
    if (dlCap && dlCap.save) {
      dlCap.save({ filename, data: raw }).then(() => ui.toast('Saved ' + filename, 'good'), (err) => { const c = err && err.code; ui.toast(c === 'declined' ? 'Save cancelled' : c === 'rate_limited' ? 'One moment, then try again' : 'This view cannot save files. Use Copy as text instead.', c === 'declined' ? undefined : 'bad'); });
      return;
    }
    try {
      const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' })), a = h('a', { href: url, download: filename });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); ui.toast('Saved ' + filename, 'good');
    } catch (e) { ui.toast('Could not write a file here. Use Copy as text instead.', 'bad'); }
  };
  ui.importSave = function (raw) {
    let ok = false;
    try { const o = JSON.parse(String(raw).trim()); ok = !!(o && o.player && o.time); if (ok) { if (ui.titleEnd) ui.titleEnd(); ok = HC.game.load(o); } } catch (e) { ok = false; }
    if (ok) { while (ui.closeTop()) { /* close all */ } HC.hud && HC.hud.setVisible(true); ui.toast('Save loaded', 'good'); HC.game.save(true); }
    else ui.toast('That does not look like a Hypercity save', 'bad');
    return ok;
  };
  ui.loadFromFile = function () {
    const inp = h('input', { type: 'file', accept: '.json,application/json,text/plain', style: { display: 'none' } });
    inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; if (f.size > 8 * 1024 * 1024) { ui.toast('That file is too large to be a save', 'bad'); return; } const r = new FileReader(); r.onload = () => ui.importSave(r.result); r.onerror = () => ui.toast('Could not read that file', 'bad'); r.readAsText(f); });
    document.body.appendChild(inp); inp.click();
  };

  /* ---------- unstuck: indoors -> back to the entrance; outdoors -> the nearest free bit of pavement ---------- */
  ui.unstuck = function () {
    const sp = HC.state.player, W = HC.world, P = HC.player; let map = W.cur;
    P.frozen = false; P.busy = 0; P.pose = null; P.carry = P.carry && P.carry.keep ? P.carry : P.carry;
    if (HC.realestate && HC.realestate.build && HC.realestate.build.on) HC.bus.emit('key', 'build');
    if (sp.veh && HC.traffic && HC.traffic.exit) { try { HC.traffic.exit(true); } catch (e) { sp.veh = null; } HC.game.focus = null; }
    if (map.interior && map.entry) { P.teleport(map.entry.x, map.entry.y); sp.dir = 3; ui.toast('Moved you back to the entrance.', 'good'); return true; }
    map = W.cur;
    const free = (x, y) => !W.blocked(map, Math.floor(x - 4), Math.floor(y - 4), 8, 5);
    const T = HC.TT, good = (x, y, strict) => { const t = map.tile[(y >> 4) * map.W + (x >> 4)]; return strict ? t === T.WALK || t === T.PLAZA || t === T.PATH || t === T.BOARD : map.cost[(y >> 4) * map.W + (x >> 4)] > 0; };
    for (const strict of [true, false]) for (let r = 24; r <= 480; r += 12) for (let a = 0; a < 16; a++) {
      const x = Math.round(sp.x + Math.cos(a * 0.3927) * r), y = Math.round(sp.y + Math.sin(a * 0.3927) * r);
      if (x < 16 || y < 16 || x > map.pw - 16 || y > map.ph - 16) continue;
      if (good(x, y, strict) && free(x, y) && free(x + 10, y) && free(x - 10, y) && free(x, y + 8)) { P.teleport(x, y); ui.toast('Moved you to open ground nearby.', 'good'); return true; }
    }
    const b = W.city.bById.starlite; P.teleport(b.door.tx * 16 + 8, b.door.ty * 16 + 10); ui.toast('Moved you back to the Starlite.', 'good'); return true;
  };

  /* ---------- pause ---------- */
  ui.pause = function () {
    if (ui.titleActive) return null;
    const st = HC.state; let nw = null; try { nw = HC.bank && HC.bank.netWorth ? HC.bank.netWorth().total : null; } catch (e) { nw = null; }
    const item = (label, key, fn, cls) => h('button.btn' + (cls ? '.' + cls : ''), { onclick: fn }, [label, h('span', key)]);
    const ctl = ui.modal({
      title: 'Paused', sub: st.player.name + ' · ' + HC.time.date(null, true) + (nw != null ? ' · net worth ' + HC.money(nw, 'short') : ''),
      body: h('div.pm', [
        item('Resume', 'Esc', () => ctl.close(), 'pri'),
        item('Save game', 'autosaves every 2 h', () => { HC.game.save(); }),
        item('Unstuck', 'move me somewhere free', () => { ctl.close(); ui.unstuck(); }),
        item('City map', 'M', () => { ctl.close(); ui.mapView(); }),
        item('Settings', 'sound · zoom · saves', () => ui.settings()),
        item('Controls', 'keys', () => ui.help()),
        item('Quit to title', 'saves first', () => { HC.game.save(true); ctl.close(); ui.title && ui.title(); }, 'ghost')
      ])
    });
    ctl.tag = 'pause'; return ctl;
  };

  /* ---------- settings ---------- */
  ui.settings = function () {
    const rows = [['master', 'Master'], ['sfx', 'Effects'], ['amb', 'Ambience'], ['music', 'Music']].map(([k, label]) => {
      const out = h('span.num.sm.right', Math.round(S.vol[k] * 100));
      const inp = h('input', { type: 'range', min: 0, max: 100, step: 1, value: Math.round(S.vol[k] * 100), id: 'set-vol-' + k, 'aria-label': label + ' volume', oninput: () => { S.vol[k] = inp.value / 100; out.textContent = inp.value; applyPrefs(); savePrefs(); }, onchange: () => { if (HC.audio && k !== 'music' && k !== 'amb') HC.audio.sfx('blip'); } });
      return h('div.set-row', [h('label', { for: 'set-vol-' + k }, label), inp, out]);
    });
    const seg = h('div.seg');
    const drawSeg = () => { seg.textContent = ''; [[-1, 'Wide'], [0, 'Default'], [1, 'Close']].forEach(([v, l]) => seg.appendChild(h('button' + (S.zoom === v ? '.on' : ''), { onclick: () => { S.zoom = v; applyPrefs(); savePrefs(); drawSeg(); } }, l))); };
    drawSeg();
    const ta = h('textarea.inp', { id: 'set-save-io', placeholder: 'Or use text: Copy as text puts the save here; paste one and press Import text.', spellcheck: false });
    const delBtn = h('button.btn.sm.ghost', { onclick: () => { if (delBtn._arm) { HC.game.wipe(); ui.toast('Saved game deleted', 'bad'); delBtn._arm = false; delBtn.textContent = 'Delete save'; delBtn.classList.remove('bad'); } else { delBtn._arm = true; delBtn.textContent = 'Press again to delete'; delBtn.classList.add('bad'); setTimeout(() => { delBtn._arm = false; delBtn.textContent = 'Delete save'; delBtn.classList.remove('bad'); }, 4000); } } }, 'Delete save');
    return ui.modal({
      title: 'Settings', pause: true,
      body: [
        h('div.cap', 'Sound'), h('div.col', rows),
        h('div.sep'),
        h('div.row.sb', [h('div', [h('div.cap', 'Camera'), h('div.xs.mut', 'How much of the street fits on screen')]), seg]),
        h('div.row.sb', [h('div', [h('div.cap', 'Clock'), h('div.xs.mut', 'One real second is one minute in Port Verity')]), h('span.num.sm', '1 s = ' + HC.time.speed + ' min')]),
        h('div.sep'),
        h('div.cap', 'Save data'), ta,
        h('div.row.wrap', [
          h('button.btn.sm.pri', { onclick: () => ui.saveToFile() }, 'Save to file'),
          h('button.btn.sm', { onclick: () => ui.loadFromFile() }, 'Load from file'),
          h('button.btn.sm', { onclick: () => { if (!HC.state || ui.titleActive) { const raw = (() => { try { return localStorage.getItem('hypercity.save.v1') || ''; } catch (e) { return ''; } })(); ta.value = raw; if (!raw) ui.toast('No saved game yet', 'bad'); } else ta.value = HC.game.exportSave(); ta.focus(); ta.select(); } }, 'Copy as text'),
          h('button.btn.sm', { onclick: () => { const raw = ta.value.trim(); if (!raw) { ui.toast('Paste a save first', 'bad'); return; } let ok = false; try { const o = JSON.parse(raw); ok = !!(o && o.player && o.time); if (ok) { if (ui.titleEnd) ui.titleEnd(); ok = HC.game.load(o); } } catch (e) { ok = false; } if (ok) { while (ui.closeTop()) { /* close all */ } HC.hud && HC.hud.setVisible(true); ui.toast('Save imported', 'good'); HC.game.save(true); } else ui.toast('That does not look like a Hypercity save', 'bad'); } }, 'Import text'),
          delBtn
        ])
      ],
      buttons: [{ label: 'Done', cls: 'pri' }]
    });
  };

  /* ---------- controls ---------- */
  ui.help = function () {
    const K = [['W A S D / arrows', 'Walk'], ['Shift', 'Run (uses energy)'], ['E / Enter', 'Use, talk, enter'], ['F', 'Get in or out of a vehicle'], ['Tab / P', 'Phone'], ['I', 'Belongings and wardrobe'], ['M', 'City map'], ['Space', 'Attack'], ['Q / R', 'Switch weapon / reload'], ['B', 'Furnish (at home)'], ['Esc', 'Close or pause']];
    return ui.modal({ title: 'Controls', body: [h('div.keys', K.flatMap(([k, d]) => [h('div', k.split(' / ').map((x, i) => [i ? ' ' : null, h('span.kbd', x)])), h('div.mut', d)])), h('div.sm.dim', 'The city keeps running while your phone is open. Menus like this one stop the clock.')], buttons: [{ label: 'Got it', cls: 'pri' }] });
  };

  /* ---------- full city map ---------- */
  const FILTERS = [
    ['Food', (b) => b.def.kind === 'food' || !!b.def.menu], ['Shops', (b) => b.def.kind === 'shop' || !!b.def.shop], ['Banks', (b) => b.def.kind === 'bank' || b.def.kind === 'broker'],
    ['Jobs', (b) => (b.def.jobs && b.def.jobs.length) || (b.def.floors && b.def.floors.some((f) => f.jobs)) || b.def.kind === 'jobcenter'], ['Housing', (b) => ['apt', 'hotel', 'motel', 'house', 'mansion'].includes(b.def.kind)],
    ['Fun', (b) => ['club', 'casino', 'arcade', 'cinema', 'venue', 'gym', 'spa', 'countryclub'].includes(b.def.kind)],
    ['Services', (b) => ['barber', 'tattoo', 'laundromat', 'hospital', 'college', 'library', 'police', 'cityhall', 'garage', 'gas', 'dealer', 'storage', 'parking', 'auction', 'tower'].includes(b.def.kind)],
    ['Transit', null]
  ];
  const KIND = { food: 'Food & drink', shop: 'Shop', bank: 'Bank', broker: 'Brokerage', apt: 'Apartments', hotel: 'Hotel', motel: 'Motel', house: 'House', mansion: 'Estate', tower: 'Office tower', office: 'Offices', dealer: 'Dealership', garage: 'Garage', gas: 'Fuel', club: 'Nightclub', casino: 'Casino', arcade: 'Arcade', cinema: 'Cinema', venue: 'Music venue', gym: 'Gym', spa: 'Spa', barber: 'Barber', tattoo: 'Tattoo', laundromat: 'Laundromat', hospital: 'Hospital', college: 'College', library: 'Library', police: 'Police', cityhall: 'City Hall', storage: 'Storage', parking: 'Parking', auction: 'Auction house', factory: 'Factory', warehouse: 'Warehouse', salvage: 'Salvage yard', construction: 'Construction', countryclub: 'Country club', hall: 'Union hall' };
  const hoursText = (d) => { const hh = d.hours; if (!hh || (hh[0] === 0 && hh[1] >= 24)) return 'Open 24 h'; const f = (x) => { x %= 24; const ap = x >= 12 ? 'pm' : 'am'; let v = x % 12; if (v === 0) v = 12; return v + ap; }; return f(hh[0]) + ' – ' + f(hh[1]); };

  ui.mapView = function () {
    const map = HC.world.city, base = HC.hud && HC.hud.cityImage && HC.hud.cityImage(); if (!map || !base) return null;
    const sp = HC.state.player, W = base.width, H = base.height;
    const cv = px.mk(W, H), ov = px.mk(W, H); ov.className = 'ov';
    cv.g.drawImage(base, 0, 0);
    /* district names on the base */
    const g0 = cv.g, G = HC.data.grid, seen = {};
    for (let r = 0; r < G.districts.length; r++) for (let c = 0; c < G.districts[r].length; c++) { const dn = G.districts[r][c]; (seen[dn] = seen[dn] || []).push([(G.VX[c] + 4 + G.colW[c] / 2) * 4, (G.HY[r] + 6 + G.rowH[r] / 2) * 4]); }
    const tip = h('div.mapv-tip', { hidden: true });
    const wrap = h('div.mapv-c', [cv, ov, tip]);
    let filter = -1, pick = null, hover = null, raf = 0;
    const chips = h('div.mapv-chips'), listEl = h('div.mapv-list.list'), info = h('div.card');
    const inside = !HC.world.cur.outdoor, here = inside && sp.inside && map.bById[sp.inside.b || sp.inside] ? map.bById[sp.inside.b || sp.inside] : null;
    const ppos = () => (here ? { x: here.door.tx * 16 + 8, y: here.door.ty * 16 } : inside ? null : { x: sp.x, y: sp.y });
    const matches = () => (filter < 0 ? [] : filter === 7 ? map.spots.filter((s) => s.t === 'metro' || s.t === 'bus').map((s) => ({ spot: s, name: s.label, x: s.x, y: s.y })) : map.buildings.filter(FILTERS[filter][1]).map((b) => ({ b, name: b.def.name, x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 8 })));
    function overlay(now) {
      const g = ov.g; g.clearRect(0, 0, W, H);
      const ms = matches();
      if (filter >= 0) { g.fillStyle = 'rgba(13,11,22,0.5)'; g.fillRect(0, 0, W, H); for (const m of ms) { if (m.b) { const b = m.b; g.clearRect(b.tx * 4 - 1, b.ty * 4 - 1, b.w * 4 + 2, b.d * 4 + 2); g.strokeStyle = '#ffb52e'; g.lineWidth = 1; g.strokeRect(b.tx * 4 - 0.5, b.ty * 4 - 0.5, b.w * 4 + 1, b.d * 4 + 1); } else { g.fillStyle = '#0d0b16'; g.fillRect((m.x >> 2) - 4, (m.y >> 2) - 4, 8, 8); g.fillStyle = m.spot.t === 'metro' ? '#3fe0e8' : '#ffb52e'; g.fillRect((m.x >> 2) - 3, (m.y >> 2) - 3, 6, 6); } } }
      else for (const dn in seen) { const pts = seen[dn]; let ax = 0, ay = 0; for (const p of pts) { ax += p[0]; ay += p[1]; } ax /= pts.length; ay /= pts.length; const name = HC.data.districts[dn].name.toUpperCase(); const tw = px.textW(name, { scale: 2 }); g.globalAlpha = 0.9; px.text(g, name, Math.round(ax - tw / 2), Math.round(ay - 5), '#f4efe6', { scale: 2, shadow: '#0d0b16' }); g.globalAlpha = 1; }
      const sel = pick || hover;
      if (sel && sel.b) { const b = sel.b; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(b.tx * 4 - 2, b.ty * 4 - 2, b.w * 4 + 4, b.d * 4 + 4); }
      for (const m of HC.hud.allMarkers(map)) { g.fillStyle = '#0d0b16'; g.fillRect((m.x >> 2) - 4, (m.y >> 2) - 4, 8, 8); g.fillStyle = m.c || '#efe8d8'; g.fillRect((m.x >> 2) - 3, (m.y >> 2) - 3, 6, 6); }
      const wp = sp.waypoint; if (wp) { const x = wp.x >> 2, y = wp.y >> 2; g.fillStyle = '#0d0b16'; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = '#ffb52e'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#0d0b16'; g.fillRect(x - 1, y - 1, 2, 2); }
      const p = ppos(); if (p) { const x = Math.round(p.x / 4), y = Math.round(p.y / 4), r = 5 + (Math.floor(now / 350) % 2) * 2; g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.strokeRect(x - r + 0.5, y - r + 0.5, r * 2 - 1, r * 2 - 1); g.fillStyle = '#0d0b16'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#d1423f'; g.fillRect(x - 2, y - 2, 4, 4); }
    }
    function loop(now) { if (ctl.closed) return; raf = requestAnimationFrame(loop); overlay(now); }
    function at(e) { const r = cv.getBoundingClientRect(), tx = Math.floor(((e.clientX - r.left) / r.width) * map.W), ty = Math.floor(((e.clientY - r.top) / r.height) * map.H); let best = null; for (const b of map.buildings) if (tx >= b.tx - 0 && tx < b.tx + b.w && ty >= b.ty - 1 && ty < b.ty + b.d + 1) best = b; return { tx, ty, b: best, r }; }
    function setInfo() {
      info.textContent = '';
      const s = pick;
      if (!s) { info.appendChild(h('div.sm.mut', 'Point at a building to see what it is. Click to pin it, then set a waypoint.')); return; }
      if (s.b) { const d = s.b.def, open = HC.world.isOpen(d); info.appendChild(h('div.col', { style: { gap: '5px' } }, [h('div.row.sb', [h('div.t', { style: { fontWeight: 600 } }, d.name), h('span.pill.' + (open ? 'good' : 'bad'), open ? 'Open' : 'Closed')]), h('div.xs.mut', (KIND[d.kind] || d.kind) + ' · ' + HC.data.districts[s.b.district].name), h('div.xs.num.mut', hoursText(d)), d.jobs && d.jobs.length ? h('div.xs', [h('span.pill.cy', 'Hiring roles'), ' ', h('span.mut', d.jobs.join(', ').replace(/_/g, ' '))]) : null])); }
      else info.appendChild(h('div.col', { style: { gap: '4px' } }, [h('div.t', { style: { fontWeight: 600 } }, s.name), h('div.xs.mut', s.spot && s.spot.t === 'metro' ? 'Verity Metro station' : 'Stop')]));
      info.appendChild(h('div.row', { style: { marginTop: '8px' } }, [h('button.btn.sm.pri', { onclick: () => { sp.waypoint = { x: s.x, y: s.y, label: s.name }; ui.toast('Waypoint set: ' + s.name, 'good'); } }, 'Set waypoint'), sp.waypoint ? h('button.btn.sm.ghost', { onclick: () => { sp.waypoint = null; setInfo(); } }, 'Clear') : null]));
    }
    function drawList() {
      chips.textContent = '';
      FILTERS.forEach((f, i) => chips.appendChild(h('button.chipb' + (filter === i ? '.on' : ''), { onclick: () => { filter = filter === i ? -1 : i; drawList(); } }, f[0])));
      listEl.textContent = ''; const ms = matches().sort((a, b) => a.name.localeCompare(b.name));
      listEl.hidden = filter < 0;
      for (const m of ms) listEl.appendChild(h('div.li.click' + (pick && pick.name === m.name && pick.x === m.x ? '.on' : ''), { onclick: () => { pick = m; setInfo(); drawList(); } }, [h('div.grow', [h('div.t', m.name), h('div.s', m.b ? HC.data.districts[m.b.district].name : m.spot.t === 'metro' ? 'Metro' : 'Bus')])]));
    }
    cv.addEventListener('mousemove', (e) => { const a = at(e); hover = a.b ? { b: a.b } : null; if (a.b) { tip.hidden = false; tip.textContent = ''; tip.appendChild(document.createTextNode(a.b.def.name)); tip.appendChild(h('small', (KIND[a.b.def.kind] || a.b.def.kind) + ' · ' + (HC.world.isOpen(a.b.def) ? 'open' : 'closed'))); tip.style.left = HC.clamp(e.clientX - a.r.left, 70, a.r.width - 70) + 'px'; tip.style.top = Math.max(34, e.clientY - a.r.top) + 'px'; } else tip.hidden = true; });
    cv.addEventListener('mouseleave', () => { hover = null; tip.hidden = true; });
    cv.addEventListener('click', (e) => { const a = at(e); if (a.b) pick = { b: a.b, name: a.b.def.name, x: a.b.door.tx * 16 + 8, y: a.b.door.ty * 16 + 8 }; else pick = { name: (HC.data.districts[map.districtAt(a.tx * 16, a.ty * 16)] || {}).name || 'Port Verity', x: a.tx * 16 + 8, y: a.ty * 16 + 8 }; setInfo(); drawList(); });
    const leg = h('div.mapv-leg', Object.values(HC.data.districts).map((d) => h('div', [h('i', { style: { background: d.color } }), d.name])));
    const ctl = ui.modal({ title: HC.data.city.name, sub: 'Founded ' + HC.data.city.founded + ' · ' + map.buildings.length + ' addresses · you are ' + (here ? 'inside ' + here.def.name : inside ? 'indoors' : 'in ' + HC.data.districts[map.districtAt(sp.x | 0, sp.y | 0)].name), size: 'xl', body: h('div.mapv', [wrap, h('div.mapv-s', [chips, listEl, info, leg])]), onClose: () => cancelAnimationFrame(raf) });
    ctl.tag = 'map'; setInfo(); drawList(); raf = requestAnimationFrame(loop);
    return ctl;
  };
})();
