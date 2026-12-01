/* HYPERCITY — the player: state, movement + collision, needs, interaction targeting.
   state.player is the save data; HC.player holds runtime only. */
(function () {
  'use strict';
  const HC = window.HC, world = HC.world;
  const P = (HC.player = { anim: 0, moving: false, running: false, target: null, bubble: null, busy: 0, hurtT: 0, pose: null, speedMul: 1 });
  const WALK = 72, RUN = 118;
  const NEEDS = ['hunger', 'energy', 'health', 'hygiene', 'fun', 'stress'];
  P.NEEDS = NEEDS;

  HC.reg({
    id: 'player',
    newGame(st) {
      const p = (st.player = st.player || {});
      Object.assign(p, {
        name: p.name || 'Alex Rowan',
        look: p.look || { skin: 1, hair: 1, hc: 1, body: 0, top: { s: 'tee', c: '#8d99a8' }, outer: null, bot: { s: 'jeans', c: '#3a4a6a' }, shoe: { s: 'sneaker', c: '#d8d2c8' }, hat: null, eyes: null, bag: null, neck: null, watch: null, beard: 0 },
        worn: p.worn || {}, x: 0, y: 0, dir: 0, map: 'city', inside: null,
        needs: { hunger: 72, energy: 80, health: 100, hygiene: 70, fun: 55, stress: 25 },
        inv: [], skills: {}, quals: [], home: null, veh: null, basket: [], wanted: 0, born: st.time.min
      });
      if (p.cash == null) p.cash = 1000;
    },
    onLoad(st) { P.refreshLook(); },
    tick(min) { needsTick(1); },
    update(dt) { update(dt); },
    draw(R, map) { draw(R, map); }
  });
  HC.bus.on('skip', () => {});

  /* ---------- appearance ---------- */
  P.look = function () { return P._look || P.refreshLook(); };
  P.refreshLook = function () {
    const sp = HC.state.player; let look = sp.look;
    if (HC.art.lookFromWorn && HC.inv) { const worn = []; for (const k in sp.worn) { const it = HC.inv.byUid(sp.worn[k]); if (it) { const pr = HC.catalog.get(it.id); if (pr && pr.wear) worn.push(pr); } } look = HC.art.lookFromWorn(sp.look, worn); }
    if (P.uniform) look = Object.assign({}, look, { uniform: P.uniform });
    P._look = look; return look;
  };
  /* how expensive the player looks, 0..100 */
  P.prestige = function () {
    const sp = HC.state.player; let s = 0, n = 0; if (!HC.inv) return 10;
    for (const k in sp.worn) { const it = HC.inv.byUid(sp.worn[k]); const pr = it && HC.catalog.get(it.id); if (pr) { s += pr.prestige || 0; n++; } }
    const veh = sp.veh && HC.traffic && HC.traffic.playerVeh(); if (veh) s += (HC.data.vehicles[veh.model].prestige || 0) * 0.6;
    return HC.clamp(8 + s / 3.2, 0, 100);
  };
  P.skill = (k) => (HC.state.player.skills[k] || 0);
  P.addSkill = function (k, xp) {
    const s = HC.state.player.skills, before = Math.floor(P.level(k)); s[k] = (s[k] || 0) + xp; const after = Math.floor(P.level(k));
    if (after > before) { HC.ui.toast(HC.cap(k) + ' skill is now level ' + after, 'good'); HC.audio && HC.audio.sfx('levelup'); }
  };
  /* skill level 0..10 from xp (100 xp for level 1, growing) */
  P.level = (k) => Math.min(10, Math.sqrt((HC.state.player.skills[k] || 0) / 100));

  /* ---------- needs ---------- */
  P.need = function (k, d) { const n = HC.state.player.needs; n[k] = HC.clamp(n[k] + d, 0, 100); return n[k]; };
  P.applyEffects = function (e) { if (!e) return; for (const k of NEEDS) if (e[k]) P.need(k, k === 'stress' ? e[k] : e[k]); };
  P.mood = function () { const n = HC.state.player.needs; return HC.clamp((n.fun * 0.4 + (100 - n.stress) * 0.3 + n.hygiene * 0.1 + n.hunger * 0.1 + n.energy * 0.1), 0, 100); };
  let warnT = {};
  function warn(k, msg) { if (HC.time.skipping) return; const m = HC.time.min; if (!warnT[k] || m - warnT[k] > 180) { warnT[k] = m; HC.ui.toast(msg, 'bad'); } }
  function needsTick(mins) {
    const sp = HC.state.player, n = sp.needs, asleep = P.sleeping;
    n.hunger = Math.max(0, n.hunger - 0.046 * mins * (asleep ? 0.5 : 1));
    if (!asleep) n.energy = Math.max(0, n.energy - 0.05 * mins * (P.running ? 1.8 : 1));
    n.hygiene = Math.max(0, n.hygiene - 0.035 * mins);
    n.fun = Math.max(0, n.fun - 0.028 * mins);
    n.stress = HC.clamp(n.stress + (n.fun < 20 ? 0.02 : -0.004) * mins + (n.hunger < 15 ? 0.02 : 0) * mins, 0, 100);
    if (n.hunger <= 0) { n.health = Math.max(0, n.health - 0.06 * mins); warn('starve', 'You are starving. Eat something.'); }
    else if (n.hunger > 45 && n.energy > 25 && n.health < 100) n.health = Math.min(100, n.health + 0.025 * mins);
    if (n.hunger < 18 && n.hunger > 0) warn('hunger', 'Your stomach is growling.');
    if (n.energy < 12 && !asleep) warn('energy', 'You can barely keep your eyes open.');
    if (n.hygiene < 12) warn('hyg', 'You could really use a shower.');
    if (n.energy <= 0 && !asleep && !P.busy) HC.bus.emit('passout');
    if (n.health <= 0 && !P.busy) HC.bus.emit('collapse');
  }

  /* ---------- movement ---------- */
  P.box = function (x, y) { return [x - 4, y - 4, 8, 5]; };
  P.teleport = function (x, y, mapId) { const sp = HC.state.player; sp.x = x; sp.y = y; if (mapId) sp.map = mapId; HC.render.snap = true; };
  function update(dt) {
    const sp = HC.state.player, map = world.cur, I = HC.input;
    if (P.busy > 0) P.busy = Math.max(0, P.busy - dt);
    if (P.hurtT > 0) P.hurtT -= dt;
    if (P.bubble) { P.bubble.t -= dt; if (P.bubble.t <= 0) P.bubble = null; }
    scan(dt);
    if (sp.veh || P.frozen || HC.ui.blocking()) { P.moving = false; return; }
    let dx = 0, dy = 0;
    if (I.down('left')) dx -= 1; if (I.down('right')) dx += 1; if (I.down('up')) dy -= 1; if (I.down('down')) dy += 1;
    P.running = I.down('run') && (dx || dy) && sp.needs.energy > 5;
    P.moving = !!(dx || dy);
    if (P.moving) {
      if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
      const n = sp.needs, tired = n.energy < 15 ? 0.75 : 1, hurt = n.health < 25 ? 0.8 : 1;
      const sp2 = (P.running ? RUN : WALK) * tired * hurt * P.speedMul * dt;
      if (Math.abs(dx) > Math.abs(dy)) sp.dir = dx < 0 ? 1 : 2; else sp.dir = dy < 0 ? 3 : 0;
      moveBy(sp, map, dx * sp2, dy * sp2);
      P.anim += dt * (P.running ? 11 : 7.5);
      const f = Math.floor(P.anim) % 4; if (f !== P._lf && (f === 0 || f === 2)) { stepSfx(map, sp); } P._lf = f;
      P.pose = null;
    } else P.anim = 0;
  }
  function moveBy(sp, map, mx, my) {
    const steps = Math.ceil(Math.max(Math.abs(mx), Math.abs(my)) / 3) || 1, sx = mx / steps, sy = my / steps;
    for (let i = 0; i < steps; i++) {
      if (sx && !world.blocked(map, Math.floor(sp.x + sx - 4), Math.floor(sp.y - 4), 8, 5)) sp.x += sx;
      else if (sx) { /* corner slide */ for (const k of [-2, 2]) if (!world.blocked(map, Math.floor(sp.x + sx - 4), Math.floor(sp.y + k - 4), 8, 5)) { sp.y += k * 0.5; break; } }
      if (sy && !world.blocked(map, Math.floor(sp.x - 4), Math.floor(sp.y + sy - 4), 8, 5)) sp.y += sy;
      else if (sy) { for (const k of [-2, 2]) if (!world.blocked(map, Math.floor(sp.x + k - 4), Math.floor(sp.y + sy - 4), 8, 5)) { sp.x += k * 0.5; break; } }
    }
  }
  function stepSfx(map, sp) {
    if (!HC.audio) return;
    let s = 'step_concrete';
    if (map.outdoor) { const t = map.tile[(sp.y >> 4) * map.W + (sp.x >> 4)], TT = HC.TT; if (t === TT.GRASS || t === TT.LAWN || t === TT.SAND || t === TT.GREEN || t === TT.DIRT) s = 'step_grass'; else if (t === TT.BOARD) s = 'step_wood'; else if (HC.env.wet > 0.4) s = 'step_wet'; }
    else if (map.floorSfx) s = map.floorSfx;
    HC.audio.sfx(s, { vol: P.running ? 0.5 : 0.32 });
  }

  /* ---------- interaction targeting ----------
     Things the player can use with [E]:
       map.spots entries {t, x, y, r, label}   -> handled by HC.act[spot.t](spot)
       HC.interactors: functions (map, px, py) -> candidate {x, y, r, label, go(), key?:'use'|'veh', prio} | null
     P.target is the current best candidate (HUD shows its label). */
  HC.act = HC.act || {};
  HC.interactors = HC.interactors || [];
  let scanT = 0;
  function scan(dt) {
    scanT -= dt; if (scanT > 0) return; scanT = 0.1;
    const sp = HC.state.player, map = world.cur; let best = null, bd = 1e9;
    if (!sp.veh && map.spots) for (let i = 0; i < map.spots.length; i++) {
      const s = map.spots[i]; if (s.off) continue; const d = Math.hypot(s.x - sp.x, s.y - sp.y) - (s.prio || 0);
      if (d < (s.r || 14) && d < bd && HC.act[s.t]) { bd = d; best = s; }
    }
    for (const f of HC.interactors) { const c = f(map, sp.x, sp.y); if (!c) continue; const d = Math.hypot(c.x - sp.x, c.y - sp.y) - (c.prio || 0); if (d < (c.r || 16) && d < bd) { bd = d; best = c; } }
    P.target = best;
  }
  P.use = function () {
    const t = P.target; if (!t || P.busy > 0) return false;
    if (t.go) t.go(t); else if (HC.act[t.t]) HC.act[t.t](t);
    return true;
  };
  HC.bus.on('key', (k) => { if (!HC.game.started || HC.ui.blocking() || HC.game.paused) return; if (k === 'use' && P.target && (P.target.key || 'use') === 'use') P.use(); });

  P.say = function (text, t) { P.bubble = { text, t: t || 2.4 }; };
  P.face = function (x, y) { const sp = HC.state.player, dx = x - sp.x, dy = y - sp.y; sp.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; };

  /* ---------- drawing ---------- */
  const shadow = () => HC.px.cache('charshadow', () => HC.px.sprite(12, 5, (g) => { g.fillStyle = 'rgba(14,10,26,0.32)'; g.fillRect(2, 0, 8, 5); g.fillRect(0, 1, 12, 3); }));
  P.shadow = shadow;
  function draw(R, map) {
    const sp = HC.state.player; if (sp.veh || P.hidden) return;
    const sheet = HC.art.charSheet(P.look());
    let img;
    if (P.pose && sheet[P.pose.k]) { const pz = sheet[P.pose.k]; img = Array.isArray(pz) ? (Array.isArray(pz[sp.dir]) ? pz[sp.dir][P.pose.f | 0] : pz[sp.dir]) : pz; }
    else if (P.moving) img = (P.running && sheet.run ? sheet.run : P.carry ? sheet.carry : sheet.walk)[sp.dir][Math.floor(P.anim) % 4];
    else img = P.carry ? sheet.carry[sp.dir][0] : sheet.idle[sp.dir][(Math.floor(R.t * 2) % 9 === 0) ? 1 : 0];
    const x = Math.round(sp.x), y = Math.round(sp.y);
    R.add(y - 0.6, shadow(), x - 6, y - 2, { occ: false });
    const flick = P.hurtT > 0 && Math.floor(R.t * 16) % 2;
    if (!flick) R.add(y, img, x - (img.width >> 1), y - img.height + 1 - (P.lift | 0));
    if (P.carry && P.carry.img) R.add(y + 0.2, P.carry.img, x - (P.carry.img.width >> 1) + (sp.dir === 1 ? -4 : sp.dir === 2 ? 4 : 0), y - 15);
    if (HC.env && (map.outdoor ? HC.env.nf : (map.env ? map.env.nf : 0)) > 0.3) R.light(x, y - 8, 22, '#8fa8d8', 0.4);
    if (P.bubble) { const b = P.bubble; R.over((g, cx, cy) => HC.ui.bubble(g, b.text, x - cx, y - 26 - cy)); }
  }
})();
