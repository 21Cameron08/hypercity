/* HYPERCITY — weapons and combat: draw/holster, mouse aim, hitscan fire, melee weapons, magazines + reserve ammo,
   body armour, bystander panic, armed guards and police who return fire.
   Keys: Q draw/holster · left mouse (or Space) fire/swing · R reload.
   state.combat = { rounds:{kind:n}, mag:{weaponUid:n} }   (the drawn state is runtime only) */
(function () {
  'use strict';
  const HC = window.HC, world = HC.world;
  const CB = (HC.combat = { drawn: false });
  const S = () => HC.state.combat, P = () => HC.state.player;
  let cool = 0, reloadT = 0, fx = [], cops = [], waveT = 0, brandished = false, lastShot = -1e9, hostile = new Set(), crimeT = -1e9, burstHit = false;

  HC.reg({
    id: 'combat',
    newGame(st) { st.combat = { rounds: {}, mag: {} }; },
    onLoad(st) { if (!st.combat) st.combat = { rounds: {}, mag: {} }; CB.drawn = false; cops = []; fx = []; hostile = new Set(); },
    update(dt) { update(dt); },
    draw(R, map) { draw(R, map); }
  });

  /* ---------- weapon + ammo bookkeeping ---------- */
  const prod = (id) => HC.inv.product(id);
  CB.weapon = function () { const it = P().weapon && HC.inv.byUid(P().weapon); const pr = it && prod(it.id); return pr && pr.weapon ? { it, pr, w: pr.weapon } : null; };
  CB.isDrawn = () => CB.drawn && !!CB.weapon();
  /* rounds in reserve: loose rounds + unopened boxes of that calibre */
  CB.reserve = function (kind) { let n = S().rounds[kind] || 0; for (const it of P().inv) { const pr = prod(it.id); if (pr && pr.ammo && pr.ammo.kind === kind) n += pr.ammo.n * it.q; } return n; };
  function takeRounds(kind, want) {
    const r = S().rounds; r[kind] = r[kind] || 0;
    while (r[kind] < want) { const it = P().inv.find((i) => { const pr = prod(i.id); return pr && pr.ammo && pr.ammo.kind === kind; }); if (!it) break; r[kind] += prod(it.id).ammo.n; HC.inv.remove(it.uid, 1); }
    const got = Math.min(want, r[kind]); r[kind] -= got; return got;
  }
  CB.armor = function () { const it = P().worn.vest && HC.inv.byUid(P().worn.vest); const pr = it && prod(it.id); return pr && pr.armor ? { it, pr, def: pr.armor.def } : null; };
  HC.crime.weaponHud = function () { const c = CB.isDrawn() && CB.weapon(); if (!c) return null; return c.w.type === 'melee' ? { name: c.pr.name } : { name: c.pr.name + (reloadT > 0 ? ' (reloading)' : ''), ammo: S().mag[c.it.uid] || 0, mag: c.w.mag, reserve: CB.reserve(c.w.ammo) }; };

  CB.draw = function () {
    const p = P(); if (p.veh) return;
    if (!CB.weapon()) { const it = p.inv.find((i) => { const pr = prod(i.id); return pr && pr.weapon; }); if (!it) { HC.ui.toast('You are not carrying a weapon.'); return; } HC.inv.equip(it.uid); }
    CB.drawn = !CB.drawn; brandished = false; HC.audio && HC.audio.sfx(CB.drawn ? 'reload' : 'click');
    if (!CB.drawn) HC.player.pose = null;
    else { const c = CB.weapon(); if (c.w.type !== 'melee') { if (S().mag[c.it.uid] == null) S().mag[c.it.uid] = 0; if (!S().mag[c.it.uid]) CB.reload(); } }
  };
  CB.holster = function () { CB.drawn = false; HC.player.pose = null; };
  CB.reload = function () {
    const c = CB.weapon(); if (!c || c.w.type === 'melee' || reloadT > 0) return;
    const have = S().mag[c.it.uid] || 0; if (have >= c.w.mag) return;
    if (CB.reserve(c.w.ammo) <= 0) { HC.ui.toast('No ' + c.w.ammo + ' rounds left.', 'bad'); HC.audio && HC.audio.sfx('empty'); return; }
    reloadT = c.w.type === 'shotgun' || c.w.type === 'rifle' ? 1.7 : 1.15; HC.audio && HC.audio.sfx('reload');
  };

  HC.bus.on('key', (k) => {
    if (!HC.game.started || HC.ui.blocking() || HC.game.paused) return;
    const building = HC.realestate && HC.realestate.build && HC.realestate.build.on;
    if (k === 'weapon') CB.draw();
    else if (k === 'reload' && CB.isDrawn() && !P().veh && !building) CB.reload();
    else if (k === 'attack' && CB.isDrawn() && !P().veh) fire(true);
  });
  HC.bus.on('click', (e) => { if (e && e.button === 0 && CB.isDrawn() && !HC.ui.blocking() && !P().veh && !(HC.realestate && HC.realestate.build && HC.realestate.build.on)) fire(false); });
  HC.bus.on('vehEnter', () => CB.holster());
  HC.bus.on('enter', () => { cops = cops.filter((c) => !c.gone); });
  HC.bus.on('arrest', () => { /* illegal weapons do not come back from the precinct */
    const p = P(); let n = 0; for (const it of p.inv.slice()) { const pr = prod(it.id); if (pr && pr.weapon && pr.weapon.legal === false) { HC.inv.remove(it.uid); n++; } }
    if (n) HC.ui.toast(n + ' unlicensed weapon' + (n > 1 ? 's were' : ' was') + ' confiscated.', 'bad'); CB.holster(); clearCops();
  });

  /* ---------- line of sight + shooting ---------- */
  function los(map, x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
    for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (x < 0 || y < 0 || x >= map.pw || y >= map.ph || map.solid[(y >> 4) * map.W + (x >> 4)]) return false; }
    return true;
  }
  CB.los = los;
  /* cast one ray; returns {x, y, hit:actor|null} */
  function ray(map, x0, y0, ang, range, skip) {
    const dx = Math.cos(ang), dy = Math.sin(ang), L = HC.npc ? HC.npc.actors() : [];
    for (let d = 8; d <= range; d += 4) {
      const x = x0 + dx * d, y = y0 + dy * d;
      if (x < 0 || y < 0 || x >= map.pw || y >= map.ph || map.solid[(y >> 4) * map.W + (x >> 4)]) return { x, y, hit: null };
      for (let i = 0; i < L.length; i++) { const a = L[i]; if (a === skip || a.down || a.gone) continue; const ax = a.x - x, ay = a.y - 9 - y; if (ax * ax + ay * ay < 49) return { x, y, hit: a }; }
    }
    return { x: x0 + dx * range, y: y0 + dy * range, hit: null };
  }
  function aimAngle(fromKey) {
    const p = P(), ox = p.x, oy = p.y - 10, I = HC.input;
    if (!fromKey) return Math.atan2(I.mouse.wy - oy, I.mouse.wx - ox);
    /* keyboard fire: snap to the nearest target in front, else straight ahead */
    const base = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][p.dir]; let best = null, bd = 1e9;
    for (const a of HC.npc ? HC.npc.actors() : []) { if (a.down) continue; const ang = Math.atan2(a.y - 9 - oy, a.x - ox), d = Math.hypot(a.x - ox, a.y - oy); let df = Math.abs(ang - base); if (df > Math.PI) df = 2 * Math.PI - df; if (df < 0.7 && d < bd && d < 260) { bd = d; best = ang; } }
    return best == null ? base : best;
  }
  function fire(fromKey) {
    const c = CB.weapon(), p = P(), map = world.cur; if (!c || cool > 0 || reloadT > 0 || HC.player.busy > 0) return;
    const w = c.w, ang = aimAngle(fromKey), ox = p.x, oy = p.y - 10;
    p.dir = Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang)) ? (Math.cos(ang) < 0 ? 1 : 2) : Math.sin(ang) < 0 ? 3 : 0;
    if (w.type === 'melee') {
      cool = 1 / Math.max(0.6, w.rate); HC.player.pose = { k: 'punch', f: 1 }; setTimeout(() => { if (HC.player.pose && HC.player.pose.k === 'punch') HC.player.pose = null; }, 220); HC.audio && HC.audio.sfx('swing');
      let hit = false;
      for (const a of HC.npc ? HC.npc.near(ox + Math.cos(ang) * 12, p.y + Math.sin(ang) * 12, Math.max(16, w.range)) : []) { if (a.down) continue; hit = true; HC.npc.hurt(a, w.dmg * (0.8 + HC.player.level('fitness') * 0.06), 'player'); provoke(a); }
      if (hit) { HC.audio && HC.audio.sfx('hit'); HC.render.shake = 3; lastShot = HC.render.t; HC.crime.commit('assault', { sev: 2 }); }
      return;
    }
    const mag = S().mag[c.it.uid] || 0;
    if (mag <= 0) { HC.audio && HC.audio.sfx('empty'); cool = 0.25; if (CB.reserve(w.ammo) > 0) CB.reload(); else HC.ui.toast('Out of ammunition.', 'bad'); return; }
    S().mag[c.it.uid] = mag - 1; cool = 1 / w.rate; lastShot = HC.render.t;
    const skill = HC.player.level('shooting'), spread = (w.spread * Math.PI) / 180 * (1 - skill * 0.05) * (HC.player.moving ? 1.6 : 1) * (1 + (p.tipsy || 0) * 0.15);
    const pellets = w.type === 'shotgun' ? 6 : 1; let any = false;
    for (let i = 0; i < pellets; i++) {
      const a2 = ang + (Math.random() - 0.5) * spread * (pellets > 1 ? 2 : 1), r = ray(map, ox, oy, a2, w.range);
      fx.push({ t: 0.07, x0: ox + Math.cos(a2) * 9, y0: oy + Math.sin(a2) * 9, x1: r.x, y1: r.y, spark: !r.hit });
      if (r.hit) { any = true; const dist = Math.hypot(r.x - ox, r.y - oy), fall = 1 - 0.35 * (dist / w.range); HC.npc.hurt(r.hit, (w.dmg / pellets) * fall * (1 + skill * 0.04), 'player'); provoke(r.hit); fx.push({ t: 0.16, x0: r.x, y0: r.y, blood: true }); }
    }
    fx.push({ t: 0.05, flash: true, x0: ox + Math.cos(ang) * 10, y0: oy + Math.sin(ang) * 10 });
    HC.audio && HC.audio.sfx(w.type); HC.render.shake = Math.max(HC.render.shake, w.type === 'shotgun' || w.type === 'rifle' ? 4 : 2);
    if (any) { HC.player.addSkill('shooting', 6); HC.audio && HC.audio.sfx('hit'); }
    /* everyone in earshot runs; guards and officers turn on you; it is a crime to fire in the city */
    const rad = 90 + w.noise * 170;
    if (HC.npc) { HC.npc.scare(p.x, p.y, rad, 'gun'); for (const a of HC.npc.near(p.x, p.y, rad)) provoke(a, true); }
    /* one charge per burst of fire, one more the first time a burst wounds someone */
    const now = HC.render.t;
    if (now - crimeT > 7) { crimeT = now; burstHit = false; HC.crime.commit('gunfire', { sev: 2, seen: w.noise > 0.5 || undefined }); }
    if (any && !burstHit) { burstHit = true; HC.crime.commit('shooting', { sev: 1, seen: true }); }
    HC.state.crime.heatT = 0;
  }
  /* security staff and police residents fight back instead of fleeing */
  function provoke(a, onlyArmed) {
    if (!a || a.down || a.gone || a.think) return;
    const role = a.res && a.res.work && a.res.work.role, armed = /guard|bouncer|police|security/.test(role || '');
    if (!armed) return; if (onlyArmed && !los(world.cur, a.x, a.y - 9, P().x, P().y - 9)) return;
    a.flee = null; a.think = gunman(0.55, 11); a._hostile = true; hostile.add(a); if (HC.npc.say) HC.npc.say(a, HC.text && HC.text.has && HC.text.has('bark.guard') ? HC.text.pick('bark.guard') : 'Drop it!', 2);
  }
  /* shared AI for anyone shooting at the player */
  function gunman(acc, dmg, chase) {
    let t = 0.6 + Math.random() * 0.6, pathT = 0;
    return function (a, dt) {
      const p = P(), map = world.cur; if (a.down || HC.player.sleeping || HC.ui.pauseCount > 0) return;
      const d = Math.hypot(p.x - a.x, p.y - a.y), see = d < 230 && los(map, a.x, a.y - 9, p.x, p.y - 9);
      if (see) HC.state.crime.heatT = 0;
      const threat = CB.isDrawn() || p.wanted >= 3 || HC.render.t - lastShot < 6;
      if (chase && (!see || d > 110)) { pathT -= dt; if (pathT <= 0) { pathT = 1.1; HC.npc.moveTo(a, p.x + (Math.random() - 0.5) * 24, p.y + (Math.random() - 0.5) * 24); } }
      else if (see && d < 110) a.ipath = null;
      if (!see) return;
      a.dir = Math.abs(p.x - a.x) > Math.abs(p.y - a.y) ? (p.x < a.x ? 1 : 2) : p.y < a.y ? 3 : 0;
      if (chase && !threat && d < 30 && !p.veh) { clearCops(); HC.crime.policeStop(); return; }       // hands visible: an arrest, not a firefight
      if (!threat) return;
      t -= dt; if (t > 0) return; t = 0.8 + Math.random() * 0.7;
      const hit = Math.random() < HC.clamp(acc - d / 320 - (HC.player.moving ? 0.18 : 0) - (HC.player.running ? 0.1 : 0), 0.08, 0.85);
      fx.push({ t: 0.07, x0: a.x, y0: a.y - 10, x1: p.x + (hit ? 0 : (Math.random() - 0.5) * 40), y1: p.y - 9 + (hit ? 0 : (Math.random() - 0.5) * 40), spark: !hit }, { t: 0.05, flash: true, x0: a.x, y0: a.y - 10 });
      HC.audio && HC.audio.sfx('pistol', { vol: 0.6 });
      if (hit) CB.hurtPlayer(dmg * (0.8 + Math.random() * 0.5), a);
    };
  }
  /* damage to the player, soaked by armour */
  CB.hurtPlayer = function (dmg, src) {
    const p = P(), ar = CB.armor();
    if (ar) { const soak = dmg * (ar.def / 100) * 0.85; dmg -= soak; ar.it.cond = (ar.it.cond == null ? 100 : ar.it.cond) - soak * 0.9; if (ar.it.cond <= 0) { HC.inv.remove(ar.it.uid); HC.ui.toast('Your ' + ar.pr.name + ' is shredded.', 'bad'); } }
    p.needs.health = Math.max(0, p.needs.health - dmg); HC.player.hurtT = 0.45; HC.audio && HC.audio.sfx('hurt'); HC.render.shake = 4;
    if (p.needs.health <= 0) { CB.holster(); if (p.wanted) { const s = HC.state.crime; s.record.push({ t: HC.time.min, kind: 'armed confrontation', type: 'assault', value: 0 }); s.fines += 400 * p.wanted; p.wanted = 0; s.pending = []; HC.bus.emit('arrest', { fine: 0, jail: 0, shot: true }); } clearCops(); HC.bus.emit('collapse'); }
  };
  HC.bus.on('npcDown', (a, src) => {
    if (src !== 'player') return; hostile.delete(a);
    if (a._cop) { P().wanted = 5; HC.state.crime.heatT = 0; HC.ui.toast('Officer down. Every unit in Port Verity is coming.', 'bad'); }
    else if (HC.render.t - lastShot < 3) HC.crime.commit('shooting', { sev: 2, seen: true, x: a.x, y: a.y });
  });

  /* ---------- armed police response at three stars and up ---------- */
  function clearCops() { for (const c of cops) HC.npc && HC.npc.despawn(c); cops = []; for (const a of hostile) { a.think = null; a._hostile = false; } hostile.clear(); }
  function spawnCop() {
    const p = P(), map = world.cur; let x = 0, y = 0, ok = false;
    if (map.interior) { x = map.entry.x; y = map.entry.y; ok = Math.hypot(x - p.x, y - p.y) > 50; }
    else for (let i = 0; i < 24 && !ok; i++) { const a = Math.random() * 6.283, r = 230 + Math.random() * 60; x = p.x + Math.cos(a) * r; y = p.y + Math.sin(a) * r; ok = x > 16 && y > 16 && x < map.pw - 16 && y < map.ph - 16 && map.cost[(y >> 4) * map.W + (x >> 4)] > 0 && map.cost[(y >> 4) * map.W + (x >> 4)] < 3 && !world.blocked(map, x - 4, y - 4, 8, 5); }
    if (!ok || !HC.npc) return;
    const look = Object.assign(HC.art.randomLook(HC.rng, { wealth: 2 }), { uniform: 'police' });
    const a = HC.npc.spawn({ look, x, y, name: 'VPD officer', hp: 70, speed: 80, label: 'VPD officer', think: gunman(0.6, 12, true), onInteract: (me) => { if (!CB.isDrawn()) { clearCops(); HC.crime.policeStop(); } } });
    a._cop = true; cops.push(a);
  }
  function update(dt) {
    const p = P(); if (cool > 0) cool -= dt;
    if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0) { const c = CB.weapon(); if (c && c.w.mag) { const have = S().mag[c.it.uid] || 0; S().mag[c.it.uid] = have + takeRounds(c.w.ammo, c.w.mag - have); } } }
    for (let i = fx.length - 1; i >= 0; i--) { fx[i].t -= dt; if (fx[i].t <= 0) fx.splice(i, 1); }
    if (CB.drawn && !CB.weapon()) CB.drawn = false;
    if (CB.isDrawn()) {
      const c = CB.weapon(), I = HC.input;
      if (c.w.type !== 'melee') { if (!HC.player.moving && !HC.player.pose) HC.player.pose = { k: 'aim' }; if (I.mouse.down && c.w.rate >= 6 && !HC.ui.blocking()) fire(false); }
      if (!brandished && c.w.type !== 'melee' && HC.npc && HC.npc.near(p.x, p.y, 70).some((a) => !a.down && !a._cop)) { brandished = true; HC.npc.scare(p.x, p.y, 70, 'gun'); for (const a of HC.npc.near(p.x, p.y, 110)) provoke(a, true); if (world.cur.outdoor || /bank|casino|shop|food/.test((world.cur.def || {}).kind || '')) HC.crime.commit('brandishing a weapon', { sev: 1 }); }
    } else if (HC.player.pose && HC.player.pose.k === 'aim') HC.player.pose = null;
    /* officers */
    cops = cops.filter((c) => { if (c.gone || c.down) return false; if (c.map !== world.cur.id) { HC.npc && HC.npc.despawn(c); return false; } return true; });
    if (p.wanted >= 3 && !p.veh && !HC.player.sleeping) { waveT -= dt; const want = Math.min(4, p.wanted - 1); if (waveT <= 0 && cops.length < want) { waveT = cops.length ? 9 : 2.5; spawnCop(); } }
    else if (p.wanted <= 0 && cops.length) clearCops();
  }
  function draw(R, map) {
    const p = P();
    for (const f of fx) {
      if (f.flash) { R.light(f.x0, f.y0, 26, '#ffd27a', 1); R.over((g, cx, cy) => { g.fillStyle = '#fff3b0'; g.fillRect(Math.round(f.x0 - cx) - 1, Math.round(f.y0 - cy) - 1, 3, 3); g.fillStyle = '#ffb52e'; g.fillRect(Math.round(f.x0 - cx) - 2, Math.round(f.y0 - cy), 5, 1); }); }
      else if (f.blood) R.over((g, cx, cy) => { g.fillStyle = '#d1423f'; g.fillRect(Math.round(f.x0 - cx) - 1, Math.round(f.y0 - cy) - 1, 2, 2); g.fillRect(Math.round(f.x0 - cx) + 1, Math.round(f.y0 - cy) + 1, 1, 1); });
      else R.over((g, cx, cy) => { HC.px.line(g, Math.round(f.x0 - cx), Math.round(f.y0 - cy), Math.round(f.x1 - cx), Math.round(f.y1 - cy), 'rgba(255,236,170,0.85)'); if (f.spark) { g.fillStyle = '#fff3b0'; g.fillRect(Math.round(f.x1 - cx), Math.round(f.y1 - cy), 2, 2); } });
    }
    if (CB.isDrawn() && !p.veh && !HC.ui.blocking() && CB.weapon().w.type !== 'melee') {
      const I = HC.input; R.over((g, cx, cy) => { const x = Math.round(I.mouse.wx - cx), y = Math.round(I.mouse.wy - cy), c = reloadT > 0 ? '#ffb52e' : '#f4efe6'; g.fillStyle = '#16121f'; g.fillRect(x - 5, y - 1, 11, 3); g.fillRect(x - 1, y - 5, 3, 11); g.fillStyle = c; g.fillRect(x - 4, y, 3, 1); g.fillRect(x + 2, y, 3, 1); g.fillRect(x, y - 4, 1, 3); g.fillRect(x, y + 2, 1, 3); });
    }
  }
})();
