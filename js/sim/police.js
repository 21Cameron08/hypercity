/* HYPERCITY — the Verity Police Department on the street.
   No popups: officers walk beats, cruisers answer calls, units chase the player on sight, search the last place
   they saw them, and make the arrest by hand. Wanted stars decide how many come and how hard they push.
     1 star   one officer on foot                4 stars  four officers, three cruisers, shoot on sight
     2 stars  two officers, one cruiser           5 stars  five officers, four cruisers
     3 stars  three officers, two cruisers
   Out of sight the heat fades (crime.js); in sight it never does. Everything here is runtime, nothing is saved. */
(function () {
  'use strict';
  const HC = window.HC, world = HC.world;
  const PO = (HC.police = { units: [], cars: [] });
  const P = () => HC.state.player;
  const FOOT = [0, 1, 2, 3, 4, 5], CARS = [0, 0, 1, 2, 3, 4];
  let last = null, seenT = -1e9, footT = 0, carT = 0, patrolT = 4, arrest = null, pull = 0, sirenT = 0, followT = 0, lostSaid = false;

  HC.reg({ id: 'police', onLoad() { PO.units = []; PO.cars = []; last = null; seenT = -1e9; arrest = null; }, update(dt) { update(dt); }, draw(R) { draw(R); } });

  const los = (m, x0, y0, x1, y1) => (HC.combat ? HC.combat.los(m, x0, y0, x1, y1) : true);
  const pos = () => { const p = P(), v = p.veh && HC.traffic && HC.traffic.playerVeh && HC.traffic.playerVeh(); return v ? { x: v.x, y: v.y, veh: v } : { x: p.x, y: p.y, veh: null }; };
  PO.clear = function () { for (const a of PO.units) HC.npc && HC.npc.despawn(a); PO.units = []; for (const v of PO.cars) v.done = true; PO.cars = []; arrest = null; pull = 0; if (HC.audio && HC.audio.siren) HC.audio.siren(false, 0); };
  /* can any officer or cruiser see this spot right now? (used as a guaranteed witness) */
  PO.sees = function (x, y) {
    const m = world.cur;
    for (const a of PO.units) if (!a.down && !a.gone && a.map === m.id && Math.hypot(a.x - x, a.y - y) < 150 && los(m, a.x, a.y - 9, x, y - 9)) return true;
    if (m.outdoor) { for (const v of PO.cars) if (!v.dead && Math.hypot(v.x - x, v.y - y) < 130) return true; if (HC.traffic && HC.traffic.vehicles) for (const v of HC.traffic.vehicles()) if (v.m && v.m.cls === 'police' && v.kind !== 'pursuit' && Math.hypot(v.x - x, v.y - y) < 110 && los(m, v.x, v.y, x, y - 9)) return true; }
    return false;
  };
  PO.seen = () => HC.render.t - seenT < 1.2;
  HC.bus.on('arrest', () => PO.clear());
  HC.bus.on('start', () => PO.clear());

  /* ---------- spawning ---------- */
  function freeSpot(map, cx, cy, r0, r1, offscreen) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
      if (x < 16 || y < 16 || x > map.pw - 16 || y > map.ph - 16) continue;
      const c = map.cost[(y >> 4) * map.W + (x >> 4)]; if (!(c > 0 && c < 3)) continue;
      if (offscreen && HC.render.visible(x, y, 8)) continue;
      if (!world.blocked(map, x - 4, y - 4, 8, 5)) return { x, y };
    }
    return null;
  }
  function officer(x, y, patrol) {
    if (!HC.npc || !HC.npc.spawn) return null;
    const look = Object.assign(HC.art.randomLook(HC.rng, { wealth: 2 }), { uniform: 'police' });
    const shoot = HC.combat ? HC.combat.gunman(0.6, 12, 'ext') : null;
    const a = HC.npc.spawn({ look, x, y, name: 'VPD officer', label: 'VPD officer', hp: 70, speed: 82,
      think(me, dt) { think(me, dt); if (shoot && P().wanted > 0 && !arrest) shoot(me, dt); },
      onInteract(me) { if (P().wanted > 0 && !(HC.combat && HC.combat.isDrawn())) beginArrest(me, false); else HC.npc.say(me, ['Evening. Stay out of trouble.', 'Move along, please.', 'Quiet shift so far. Keep it that way.', 'Lost? Metro is that way.'][(Math.random() * 4) | 0], 2.2); } });
    a._cop = true; a.patrol = !!patrol; a.pt = 0; a.wander = 2; PO.units.push(a); return a;
  }
  function cruiser() {
    if (!HC.traffic || !HC.traffic.police) return;
    const t = pos(), a = Math.random() * 6.283, r = 330 + Math.random() * 120;
    const v = HC.traffic.police(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, () => { if (P().wanted <= 0) return null; if (HC.render.t - seenT < 20 || !last) return pos(); return last; });
    if (v) { v._po = true; v.unloaded = false; PO.cars.push(v); }
  }
  /* a cruiser pulls up: its crew gets out */
  HC.bus.on('policeArrive', (v) => {
    if (!v || !v._po || v.unloaded || P().wanted <= 0 || !world.cur.outdoor) return;
    v.unloaded = true; const map = world.cur, n = Math.min(2, Math.max(1, FOOT[P().wanted] + 1 - PO.units.filter((a) => !a.down).length));
    for (let i = 0; i < n; i++) { const s = freeSpot(map, v.x, v.y, 14, 34, false); if (s) { const a = officer(s.x, s.y, false); if (a) HC.npc.say(a, i ? 'Do not move!' : 'Police! Stop right there!', 2); } }
    HC.audio && HC.audio.sfx('car_door');
  });

  /* ---------- officer brain ---------- */
  function think(a, dt) {
    const p = P(), map = world.cur, w = p.wanted, t = pos();
    if (arrest) { a.ipath = null; a.state = 'idle'; return; }
    const d = Math.hypot(t.x - a.x, t.y - a.y), see = d < 215 && los(map, a.x, a.y - 9, t.x, t.y - 9);
    if (w <= 0) {                                               /* walking a beat */
      a.speed = 46; a.wander -= dt;
      if (a.wander <= 0 && !a.ipath) { a.wander = 5 + Math.random() * 8; const s = freeSpot(map, a.x, a.y, 40, 150, false); if (s) HC.npc.moveTo(a, s.x, s.y); }
      return;
    }
    if (see) { seenT = HC.render.t; last = { x: t.x, y: t.y }; HC.state.crime.heatT = 0; lostSaid = false; if (!a.spotted) { a.spotted = true; HC.npc.say(a, ['Police! Stop!', 'There! Do not move!', 'Hands where I can see them!', 'Stop right there!'][(Math.random() * 4) | 0], 1.8); } }
    else a.spotted = false;
    a.speed = (w >= 3 ? 96 : 84) * (HC.env && HC.env.rain > 0.5 ? 0.95 : 1);
    const armed = HC.combat && HC.combat.isDrawn(), hot = armed || w >= 4 || (HC.combat && HC.combat.recentFire());
    /* close enough to put hands on a suspect who is not pointing a weapon */
    if (see && !hot && !t.veh && d < 20) { beginArrest(a, false); return; }
    if (see && hot && d < 95) { a.ipath = null; a.state = 'idle'; a.dir = Math.abs(t.x - a.x) > Math.abs(t.y - a.y) ? (t.x < a.x ? 1 : 2) : t.y < a.y ? 3 : 0; return; }   /* hold and fire */
    a.pt -= dt;
    if (a.pt <= 0) {
      a.pt = see ? 0.5 : 1.1;
      const known = HC.render.t - seenT < 3.5, g = known || !last ? t : last;
      if (!known && last && Math.hypot(a.x - last.x, a.y - last.y) < 36) { const s = freeSpot(map, last.x, last.y, 30, 130, false); if (s) HC.npc.moveTo(a, s.x, s.y); a.pt = 2.5; }   /* searching */
      else HC.npc.moveTo(a, g.x + (Math.random() - 0.5) * 10, g.y + (Math.random() - 0.5) * 10);
    }
  }
  function beginArrest(a, resisted) {
    if (arrest || P().wanted <= 0) return;
    arrest = { t: 1.3, by: a, resisted: resisted || HC.player.running };
    const p = P(); HC.player.frozen = true; HC.player.pose = { k: 'hands' }; if (HC.combat) HC.combat.holster();
    if (a && HC.npc) { HC.npc.say(a, 'You are under arrest.', 1.4); HC.player.face(a.x, a.y); }
    HC.audio && HC.audio.sfx('siren_chirp');
  }

  /* ---------- per-frame orchestration ---------- */
  function update(dt) {
    const p = P(), map = world.cur, w = p.wanted;
    PO.units = PO.units.filter((a) => { if (a.gone) return false; if (a.down) { a.downFor = (a.downFor || 0) + dt; return a.downFor < 40; } if (a.map !== map.id) { a.away = (a.away || 0) + dt; if (a.away > 45) { HC.npc.despawn(a); return false; } } else a.away = 0; return true; });
    PO.cars = PO.cars.filter((v) => !v.dead);
    if (arrest) { arrest.t -= dt; HC.player.pose = { k: 'hands' }; if (arrest.t <= 0) { const r = arrest.resisted; arrest = null; HC.player.frozen = false; HC.player.pose = null; HC.crime.arrest({ resisted: r }); } return; }
    if (HC.player.sleeping || HC.ui.pauseCount > 0) return;
    const here = PO.units.filter((a) => a.map === map.id && !a.down), t = pos();

    if (w > 0) {
      /* cruisers also keep you in sight */
      if (map.outdoor) for (const v of PO.cars) if (Math.hypot(v.x - t.x, v.y - t.y) < 170 && los(map, v.x, v.y, t.x, t.y - 9)) { seenT = HC.render.t; last = { x: t.x, y: t.y }; HC.state.crime.heatT = 0; }
      if (!last) last = { x: t.x, y: t.y };
      footT -= dt; carT -= dt;
      const active = here.filter((a) => !a.patrol || a.spotted).length;
      if (footT <= 0 && here.length < FOOT[w]) {
        footT = here.length ? 7 : 2.2;
        let s = null;
        if (map.interior) { if (Math.hypot(map.entry.x - p.x, map.entry.y - p.y) > 40 && followT <= 0) s = { x: map.entry.x, y: map.entry.y }; }
        else s = freeSpot(map, HC.render.t - seenT < 20 ? t.x : last.x, HC.render.t - seenT < 20 ? t.y : last.y, 250, 330, true);
        if (s) officer(s.x, s.y, false);
      }
      if (map.outdoor && carT <= 0 && PO.cars.length < CARS[w]) { carT = PO.cars.length ? 9 : 3.5; cruiser(); }
      /* pulled over: stopped in a car with a cruiser or officer alongside */
      if (t.veh) {
        const sp = Math.hypot(t.veh.vx || 0, t.veh.vy || 0), near = PO.cars.some((v) => Math.hypot(v.x - t.x, v.y - t.y) < 52) || here.some((a) => Math.hypot(a.x - t.x, a.y - t.y) < 30);
        pull = sp < 12 && near ? pull + dt : 0;
        if (pull > 1.6) { pull = 0; try { HC.traffic.exit(true); } catch (e) { p.veh = null; } HC.game.focus = null; beginArrest(here[0] || null, true); }
      } else pull = 0;
      if (followT > 0) followT -= dt;
      if (!lostSaid && HC.render.t - seenT > 9 && (here.length || PO.cars.length)) { lostSaid = true; HC.ui.toast('You are out of their sight. Stay hidden and the heat will fade.'); }
      void active;
    } else {
      /* stand down, then go back to walking beats */
      for (const v of PO.cars) v.done = true; PO.cars = [];
      for (const a of here) if (!a.patrol) { a.leave = (a.leave || 0) + dt; if (a.leave > 6 && !HC.render.visible(a.x, a.y, 10) || a.leave > 25) HC.npc.despawn(a); }
      last = null;
      if (map.outdoor) {
        patrolT -= dt;
        const beats = here.filter((a) => a.patrol), dn = HC.data.districts[map.districtAt(p.x, p.y)] || {}, want = (dn.crime || 0) > 0.3 || (dn.foot || 0) > 0.75 ? 2 : (dn.wealth || 0) >= 5 ? 1 : 1;
        if (patrolT <= 0) { patrolT = 6; if (beats.length < want) { const s = freeSpot(map, p.x, p.y, 260, 360, true); if (s) officer(s.x, s.y, true); } }
        for (const a of beats) if (Math.hypot(a.x - p.x, a.y - p.y) > 520) HC.npc.despawn(a);
      }
    }
    /* siren follows the nearest pursuing cruiser */
    sirenT -= dt;
    if (sirenT <= 0 && HC.audio && HC.audio.siren) { sirenT = 0.3; let best = 1e9; if (map.outdoor) for (const v of PO.cars) best = Math.min(best, Math.hypot(v.x - t.x, v.y - t.y)); HC.audio.siren(best < 600 && w > 0, HC.clamp(1 - best / 600, 0, 1)); }
  }
  /* they saw which door you took */
  HC.bus.on('enter', (m) => { if (P().wanted > 0) followT = HC.render.t - seenT < 2.5 ? 3.5 : 1e9; });
  HC.bus.on('exit', () => { followT = 0; if (P().wanted > 0 && !last) last = { x: P().x, y: P().y }; });

  function draw(R) {
    /* red and blue wash from cruisers at night is handled by their sprites; here: the cuffs moment */
    if (arrest) R.over((g, cx, cy) => { const p = P(); HC.ui.bubble(g, 'UNDER ARREST', p.x - cx, p.y - 28 - cy, '#ffb52e'); });
  }
})();
