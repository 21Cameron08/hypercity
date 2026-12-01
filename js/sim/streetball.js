/* HYPERCITY — streetball at the Strand Park half court.
   Played in the world, not in a window: you dribble with WASD, hold Space to rise into a jump shot and let go at the
   top. The ball is a real projectile (x, y on the ground plane, z above it) with gravity, floor bounces, a rim it can
   rattle around, a backboard to bank off and a net that snaps. Two ways to play: a shoot-around from seven marked
   spots that move further out, or first-to-five against a local for a cash bet.

   HC.sport       { on, mode, start(mode, local), stop(), ball, match }
   state.sport    { best, made, taken, w, l, beaten:{}, stake }
   Court geometry comes from the 'court' area the city builder registers (map.areas, sport:'bball'). */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, world = HC.world, px = HC.px, $ = HC.money;
  const SB = (HC.sport = { on: false, mode: null, ball: null, match: null });
  const P = () => HC.state.player, S = () => HC.state.sport, PL = () => HC.player;
  const toast = (t, k) => HC.ui.toast(t, k), sfx = (n, o) => HC.audio && HC.audio.sfx && HC.audio.sfx(n, o);
  const clamp = HC.clamp, rnd = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t;
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;
  const fresh = () => ({ best: 0, made: 0, taken: 0, w: 0, l: 0, beaten: {}, stake: 0 });

  /* ---------- geometry (world px; z is height above the asphalt) ---------- */
  const GRAV = 430, BR = 2.5, RR = 5, RZ = 35, ARC = 56, WIN = 5;
  let C = null;
  function court() {
    if (C) return C; const a = world.city && world.city.areas.find((q) => q.k === 'court' && q.sport === 'bball'); if (!a) return null;
    C = { x0: a.x * 16, y0: a.y * 16, x1: (a.x + a.w) * 16, y1: (a.y + a.h) * 16, hx: a.hoop.x, py: a.hoop.y, ry: a.hoop.y + 5, by: a.hoop.y + 1.5 };
    return C;
  }
  const SPOTS = [[0, 20, 1], [-30, 24, 1], [30, 24, 1], [0, 42, 2], [-42, 42, 2], [42, 42, 2], [0, 64, 3]];
  const LOCALS = [
    { id: 'pickup', name: 'Whoever is around', short: 'Local', stake: 0, skill: 0.3, line: 'Run it. Ones and twos.' },
    { id: 'junie', name: 'Junie', short: 'Junie', stake: 20, skill: 0.44, line: 'Twenty says you cannot guard me.' },
    { id: 'bank', name: 'Marcus "Bank" Tolliver', short: 'Bank', stake: 50, skill: 0.6, line: 'Everything I shoot goes off the glass.' },
    { id: 'nine', name: 'Priya Nine', short: 'Nine', stake: 100, skill: 0.74, line: 'Nine in a row last week. Ask anybody.' },
    { id: 'ellis', name: 'Big Ellis', short: 'Ellis', stake: 200, skill: 0.88, line: 'Nobody takes money off this court but me.' }
  ];

  HC.reg({
    id: 'sport',
    newGame(st) { st.sport = fresh(); },
    onLoad(st) { st.sport = Object.assign(fresh(), st.sport || {}); if (st.sport.stake) { st.player.cash += st.sport.stake; st.sport.stake = 0; } SB.on = false; SB.match = null; SB.ball = null; C = null; },
    update(dt) { if (SB.on) { try { update(Math.min(dt, 0.05)); } catch (e) { console.error(e); SB.stop(); } } },
    draw(R, map) { if (map.outdoor) { try { draw(R); } catch (e) { console.error(e); } } }
  });
  HC.bus.on('arrest', () => SB.on && SB.stop());
  HC.bus.on('enter', () => SB.on && SB.stop());

  /* ---------- the two bodies on the court ---------- */
  const me = {
    who: 'p', get x() { return P().x; }, get y() { return P().y; }, get dir() { return P().dir; }, set dir(v) { P().dir = v; },
    get moving() { return PL().moving; }, get anim() { return PL().anim; },
    pose(k, f) { PL().pose = k ? { k, f: f | 0 } : null; }, set lift(v) { PL().lift = v; }, get lift() { return PL().lift || 0; },
    shot: null, stun: 0, jump: 0, phase: 0, name: 'You'
  };
  let opp = null;
  function mkOpp(L) {
    const c = court(), a = HC.npc.spawn({ name: L.name, x: c.hx + 20, y: c.ry + 70, dir: 3, map: world.cur.id, line: L.line, look: HC.art.randomLook(HC.RNG(HC.strHash(L.id)), { wealth: 1 }) });
    return {
      who: 'o', a, L, get x() { return a.x; }, set x(v) { a.x = v; }, get y() { return a.y; }, set y(v) { a.y = v; }, get dir() { return a.dir; }, set dir(v) { a.dir = v; },
      moving: false, anim: 0, pose(k, f) { a.pose = k || null; a.poseF = f | 0; a.state = this.moving ? 'walk' : 'idle'; a.anim = this.anim; }, set lift(v) { a.lift = v; }, get lift() { return a.lift || 0; },
      shot: null, stun: 0, jump: 0, phase: 0, name: L.short, ai: { st: 'plan', t: 0, tx: 0, ty: 0, press: 0, roll: 0, gx: a.x, gy: a.y, side: 1, clock: 0 }
    };
  }
  const faceTo = (e, x, y) => { const dx = x - e.x, dy = y - e.y; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; };
  const distRim = (e) => Math.hypot(e.x - C.hx, e.y - C.ry);
  const HAND = [[-5, 2], [-6, 3], [6, 3], [5, -2]];                  // where the dribbling hand is, by facing

  /* ---------- menu at the hoop ---------- */
  HC.interactors.push(function (map, x, y) {
    const c = map.outdoor && HC.state && S() && court(); if (!c) return null;
    if (SB.on) return { x, y, r: 999, prio: 60, label: 'Streetball', verb: SB.match && SB.match.stake && SB.match.phase !== 'over' ? 'Walk off (forfeit)' : 'Stop playing', go: () => SB.stop(true) };
    if (P().veh || Math.hypot(c.hx - x, c.py + 10 - y) > 30) return null;
    return { x: c.hx, y: c.py + 6, r: 30, prio: 8, label: 'Strand Park court', verb: 'Play', go: menu };
  });
  function menu() {
    const s = S(), hr = HC.time.hour, open = hr >= 8 && hr < 22, opts = [{ label: 'Shoot around', sub: 'Seven spots, two balls each, further out as you go. Best ' + s.best + ' of 24', right: 'Free', onPick: () => SB.start('practice') }];
    LOCALS.forEach((L, i) => {
      const lock = i > 1 && !s.beaten[LOCALS[i - 1].id];
      opts.push({ label: 'Play ' + L.name, sub: !open ? 'Nobody is around this late' : lock ? 'Will not bother until you have beaten ' + LOCALS[i - 1].short : 'First to ' + WIN + ' · ones inside, twos from behind the arc · ' + '★'.repeat(1 + Math.round(L.skill * 4)) + (s.beaten[L.id] ? ' · beaten ' + s.beaten[L.id] + '×' : ''), right: L.stake ? $(L.stake) : 'Friendly', disabled: !open || lock || P().cash < L.stake, onPick: () => SB.start('match', L) });
    });
    HC.ui.choose('Strand Park court', opts, { sub: 'WASD to move, Shift to push the pace. Hold Space to go up, let go at the top of the jump. Record ' + s.w + '–' + s.l + ' · ' + s.made + ' of ' + s.taken + ' lifetime.' });
  }

  /* ---------- start / stop ---------- */
  SB.start = function (mode, L) {
    const c = court(); if (!c || SB.on) return;
    if (HC.combat && HC.combat.isDrawn && HC.combat.isDrawn()) HC.combat.holster();
    if (L && L.stake) { if (!HC.bank.pay(L.stake, { desc: 'Streetball bet — ' + L.short, cat: 'gambling', method: 'cash' }).ok) return toast('Cash on the bench or no game.', 'bad'); S().stake = L.stake; }
    SB.on = true; SB.mode = mode; floats.length = 0; netT = 0; me.shot = null; me.stun = 0; me.jump = 0;
    SB.ball = { x: c.hx, y: c.ry + 30, z: BR, vx: 0, vy: 0, vz: 0, st: 'held', holder: me, rot: 0, live: false, scored: false, rim: 0, t: 0 };
    if (mode === 'practice') { SB.prac = { i: 0, n: 0, pts: 0, made: 0, wait: 0 }; HC.player.teleport(c.hx + SPOTS[0][0], c.ry + SPOTS[0][1]); toast('Stand on the lit spot. Hold Space to go up, release at the top.', 'good'); }
    else {
      opp = mkOpp(L); SB.match = { L, score: [0, 0], stake: L.stake, phase: 'check', t: 0, off: me, loose: 0 };
      check(me); HC.npc.say(opp.a, L.line, 2.6); HC.hud.banner('First to ' + WIN, 'You vs ' + L.short + (L.stake ? ' · ' + $(L.stake * 2) + ' pot' : ''));
    }
    chipText();
  };
  SB.stop = function (byPlayer) {
    if (!SB.on) return; const m = SB.match;
    if (byPlayer && m && m.phase !== 'over' && m.stake) { toast('You walk off. ' + m.L.short + ' keeps the ' + $(m.stake) + '.', 'bad'); S().l++; }
    if (byPlayer && SB.mode === 'practice' && SB.prac && SB.prac.n) endPractice(true);
    if (opp) { try { HC.npc.despawn(opp.a); } catch (e) { /* gone */ } opp = null; }
    S().stake = 0; SB.on = false; SB.match = null; SB.prac = null; SB.ball = null; SB.mode = null;
    PL().pose = null; PL().lift = 0; PL().frozen = false; PL().speedMul = 1; me.shot = null;
    if (chip) chip.hidden = true;
  };

  /* ---------- floating words and the score chip ---------- */
  const floats = []; let netT = 0, chip = null, lastChip = '';
  const say = (text, col, x, y) => floats.push({ text, col: col || '#fff3b0', x: x == null ? C.hx : x, y: y == null ? C.py - 54 : y, t: 0 });
  function chipText() {
    let t = '';
    if (SB.mode === 'practice' && SB.prac) t = 'Shoot-around · spot ' + Math.min(SPOTS.length, SB.prac.i + 1) + '/' + SPOTS.length + ' · ' + SB.prac.pts + ' pts · E to stop';
    else if (SB.match) t = 'You ' + SB.match.score[0] + ' — ' + SB.match.score[1] + ' ' + SB.match.L.short + ' · first to ' + WIN + (SB.match.off === me ? ' · your ball' : ' · defend: Space to reach or jump');
    if (t === lastChip && chip && !chip.hidden) return; lastChip = t;
    if (!chip) { chip = h('div.uw-chip.sb'); HC.ui.root().appendChild(chip); }
    chip.hidden = !t; chip.textContent = t;
  }

  /* ---------- shooting ---------- */
  /* how wide the sweet spot is, in meter units: closer is easier, a hand in your face is harder */
  function zone(e, contest) {
    const d = distRim(e), fit = e === me ? PL().level('fitness') : opp.L.skill * 6;
    return clamp((0.4 - d / 290 + fit * 0.012) * (1 - 0.5 * (contest || 0)), 0.09, 0.5);
  }
  function contestOn(e) {                                             // 0..1 from the other body
    if (!SB.match) return 0; const o = e === me ? opp : me, d = Math.hypot(o.x - e.x, o.y - e.y); if (d > 26) return 0;
    return clamp(1 - d / 26, 0, 1) * (o.jump > 0 ? 1 : 0.45);
  }
  function beginShot(e) { e.shot = { t: 0, rel: false, gz: zone(e, 0) }; faceTo(e, C.hx, C.ry); if (e === me) PL().frozen = true; }
  const liftAt = (t) => 8 * Math.sin(Math.PI * clamp((t - 0.15) / 0.9, 0, 1));
  const meterAt = (t) => t / 0.6;                                     // 1.0 is the top of the jump
  function release(e) {
    const sh = e.shot, b = SB.ball, m = meterAt(sh.t), a = clamp((m - 1) / 0.45, -1.6, 1.6), con = contestOn(e), gz = zone(e, con), o = e === me ? opp : me;
    sh.rel = true; sh.a = a; b.st = 'air'; b.holder = null; b.live = true; b.scored = false; b.rim = 0; b.board = false; b.t = 0; b.shooter = e;
    b.x = e.x; b.y = e.y - 1; b.z = 23 + e.lift; b.pts = SB.mode === 'practice' ? SPOTS[SB.prac.i][2] : distRim(e) > ARC ? 2 : 1;
    S().taken += e === me ? 1 : 0;
    /* a body in the way can get a hand on it */
    if (o && o.jump > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 12 && Math.random() < (o === me ? 0.32 : 0.1 + 0.2 * opp.L.skill)) {
      const an = Math.random() * 6.283; b.vx = Math.cos(an) * 70; b.vy = Math.sin(an) * 50 + 30; b.vz = 120; b.live = false; b.st = 'loose'; sfx('punch', { vol: 0.5 }); say('Blocked!', '#ff8a7a', e.x, e.y - 34); return;
    }
    const ab = Math.abs(a), E = (ab <= gz * 0.4 ? Math.random() * 0.5 : ab <= gz ? lerp(1.5, 4.4, (ab - gz * 0.4) / (gz * 0.6)) : 4.8 + (ab - gz) * 15) + con * rnd(0.4, 3.8);   // a hand in the face costs you even on good timing
    const dx = C.hx - b.x, dy = C.ry - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, lon = Math.sign(a || 1) * E * rnd(0.8, 1.15), lat = rnd(-1, 1) * E * 0.55;
    const tx = C.hx + ux * lon - uy * lat, ty = C.ry + uy * lon + ux * lat, T = clamp(0.62 + d / 190, 0.66, 1.15);
    b.vx = (tx - b.x) / T; b.vy = (ty - b.y) / T; b.vz = (RZ - b.z + 0.5 * GRAV * T * T) / T;
    sh.q = ab <= gz * 0.4 ? 2 : ab <= gz ? 1 : 0;
    if (e === me) say(sh.q === 2 ? 'Perfect' : sh.q === 1 ? (a < 0 ? 'A touch early' : 'A touch late') : a < 0 ? 'Early' : 'Late', sh.q === 2 ? '#7dffb0' : sh.q ? '#fff3b0' : '#ff8a7a', e.x, e.y - 36);
  }
  function shotStep(e, dt) {
    const sh = e.shot; sh.t += dt; e.lift = liftAt(sh.t); e.pose('shoot', sh.t < 0.16 ? 0 : sh.rel ? 2 : 1);
    if (!sh.rel) {
      const b = SB.ball; b.x = e.x; b.y = e.y + (e.dir === 3 ? -1 : 1); b.z = (sh.t < 0.16 ? 13 : 23) + e.lift;
      const want = e === me ? HC.input.down('attack') : sh.t < e.ai.rel;
      if (!want || meterAt(sh.t) >= 1.45) {
        if (meterAt(sh.t) < 0.32) { e.shot = null; e.lift = 0; if (e === me) PL().frozen = false; fakeBite(e); return; }   // pump fake
        release(e);
      }
    }
    if (sh.t >= 1.05) { e.shot = null; e.lift = 0; if (e === me) PL().frozen = false; }
  }
  function fakeBite(e) { const o = e === me ? opp : null; if (o && !o.jump && Math.hypot(o.x - e.x, o.y - e.y) < 24 && Math.random() < 0.75 - o.L.skill * 0.6) { o.jump = 0.55; say('Bit on the fake', '#7dffb0', o.x, o.y - 34); } }

  /* ---------- ball physics ---------- */
  function ballStep(dt) {
    const b = SB.ball; b.t += dt;
    if (b.st === 'held') return carry(b, dt);
    const N = 4, d = dt / N;
    for (let i = 0; i < N; i++) {
      const pz = b.z, py = b.y;
      b.vz -= GRAV * d; b.x += b.vx * d; b.y += b.vy * d; b.z += b.vz * d;
      /* rim: a ring of radius RR at height RZ */
      const dx = b.x - C.hx, dy = b.y - C.ry, r = Math.hypot(dx, dy) || 0.001, qx = C.hx + dx / r * RR, qy = C.ry + dy / r * RR;
      let nx = b.x - qx, ny = b.y - qy, nz = b.z - RZ; const dl = Math.hypot(nx, ny, nz);
      if (dl < BR + 0.7 && dl > 0.001) {
        nx /= dl; ny /= dl; nz /= dl; const pen = BR + 0.7 - dl; b.x += nx * pen; b.y += ny * pen; b.z += nz * pen;
        const vn = b.vx * nx + b.vy * ny + b.vz * nz;
        if (vn < 0) { const k = -(1.5) * vn; b.vx += nx * k; b.vy += ny * k; b.vz += nz * k; b.vx *= 0.86; b.vy *= 0.86; if (b.t - (b.rimT || -1) > 0.08) { sfx('bball_rim', { vol: clamp(-vn / 160, 0.25, 1) }); b.rim++; } b.rimT = b.t; }
      }
      /* backboard: a plane facing south */
      if (py >= C.by + BR && b.y < C.by + BR && Math.abs(b.x - C.hx) <= 10 && b.z > RZ - 4 && b.z < RZ + 13 && b.vy < 0) { b.y = C.by + BR; b.vy = -b.vy * 0.55; b.vx *= 0.9; b.board = true; sfx('bball_board', { vol: clamp(Math.abs(b.vy) / 90, 0.3, 1) }); }
      /* through the hoop */
      if (b.live && !b.scored && pz >= RZ && b.z < RZ && r < RR - 0.4) { b.scored = true; b.vx *= 0.25; b.vy *= 0.25; b.vz = Math.max(b.vz, -150) * 0.75; netT = 0.45; sfx('bball_net'); made(b); }
      /* asphalt */
      if (b.z < BR) {
        b.z = BR;
        if (b.vz < -34) { sfx('bball_bounce', { vol: clamp(-b.vz / 260, 0.15, 1) }); b.vz = -b.vz * 0.62; b.vx *= 0.82; b.vy *= 0.82; }
        else { b.vz = 0; const f = Math.max(0, 1 - 2.4 * d); b.vx *= f; b.vy *= f; }
        if (b.live) { b.live = false; if (!b.scored) missed(b); }
        if (b.st === 'air') b.st = 'loose';
      }
      /* stay in the cage */
      if (b.x < C.x0 - 6) { b.x = C.x0 - 6; b.vx = Math.abs(b.vx) * 0.4; } if (b.x > C.x1 + 6) { b.x = C.x1 + 6; b.vx = -Math.abs(b.vx) * 0.4; }
      if (b.y < C.y0 - 4) { b.y = C.y0 - 4; b.vy = Math.abs(b.vy) * 0.4; } if (b.y > C.y1 + 8) { b.y = C.y1 + 8; b.vy = -Math.abs(b.vy) * 0.4; }
    }
    b.rot += Math.hypot(b.vx, b.vy) * dt * 0.09;
    if (b.st === 'pass' && (Math.hypot(b.x - b.to.x, b.y - b.to.y) < 9 || b.t > 0.7)) give(b.to);
  }
  function carry(b, dt) {
    const e = b.holder; if (e.shot) return;
    if (e.moving) e.phase = e.anim * Math.PI / 2 + Math.PI / 4; else e.phase += dt * 7.2;
    const s = Math.abs(Math.sin(e.phase)), k = Math.floor(e.phase / Math.PI);
    if (k !== e.bk) { e.bk = k; sfx('bball_bounce', { vol: e === me ? 0.55 : 0.35 }); }
    const o = HAND[e.dir]; b.x = e.x + o[0]; b.y = e.y + o[1]; b.z = BR + 8.5 * s; b.vx = b.vy = b.vz = 0; b.rot += dt * (e.moving ? 9 : 4);
    e.pose(e.moving ? 'dribble' : 'dribidle', e.moving ? Math.floor(e.anim) % 4 : s > 0.6 ? 0 : 1);
  }
  function give(e) { const b = SB.ball; b.st = 'held'; b.holder = e; b.live = false; e.bk = Math.floor(e.phase / Math.PI); if (SB.match) { SB.match.off = e; SB.match.loose = 0; if (e !== me) { e.ai.st = 'plan'; e.ai.clock = 0; } chipText(); } }
  function passTo(e, T) { const b = SB.ball; T = T || 0.42; b.st = 'pass'; b.to = e; b.holder = null; b.live = false; b.t = 0; b.vx = (e.x - b.x) / T; b.vy = (e.y - b.y) / T; b.vz = (14 - b.z + 0.5 * GRAV * T * T) / T; }

  /* ---------- what a make or a miss means ---------- */
  function made(b) {
    const who = b.shooter, txt = b.rim ? (b.rim > 1 ? 'Rattles in' : 'Off the iron and in') : b.board ? 'Bank!' : 'Swish';
    say(txt + '  +' + b.pts, who === me ? '#7dffb0' : '#ffb0a0'); HC.render.shake = b.rim ? 1 : 2;
    if (who === me) S().made++;
    if (SB.mode === 'practice') { const p = SB.prac; p.pts += b.pts; p.made++; p.wait = 0.9; chipText(); return; }
    const m = SB.match; m.score[who === me ? 0 : 1] += b.pts; m.phase = 'dead'; m.t = 1.3; m.next = who === me ? opp : me; chipText();
    if (m.score[0] >= WIN || m.score[1] >= WIN) { m.phase = 'over'; m.t = 1.6; }
    else if (opp && who !== me) HC.npc.say(opp.a, ['Too easy.', 'Count it.', 'Check up.', 'All day.'][(Math.random() * 4) | 0], 1.6);
  }
  function missed(b) {
    say(b.rim ? 'Off the rim' : b.board ? 'Off the glass' : 'Air ball', '#c9c2d8');
    if (SB.mode === 'practice') SB.prac.wait = 1.1;
  }
  function check(off) {
    const m = SB.match, def = off === me ? opp : me; m.phase = 'check'; m.t = 0.9; m.off = off; m.loose = 0;
    const put = (e, x, y) => { if (e === me) HC.player.teleport(x, y); else { e.x = x; e.y = y; } e.shot = null; e.lift = 0; e.jump = 0; e.stun = 0; };
    put(off, C.hx, C.ry + 64); put(def, C.hx, C.ry + 40); faceTo(off, C.hx, C.ry); faceTo(def, off.x, off.y);
    if (opp) { opp.ai.gx = opp.x; opp.ai.gy = opp.y; opp.ai.st = 'plan'; opp.ai.clock = 0; opp.ai.press = 0; }
    PL().frozen = false; give(off);
  }
  function endMatch() {
    const m = SB.match, L = m.L, won = m.score[0] > m.score[1], s = S(); s.stake = 0;
    if (won) { s.w++; s.beaten[L.id] = (s.beaten[L.id] || 0) + 1; if (m.stake) HC.bank.earn(m.stake * 2, { desc: 'Streetball winnings — ' + L.short, cat: 'gambling', to: 'cash' }); const r = HC.state.rep || (HC.state.rep = {}); r.street = (r.street || 0) + 0.4 + m.stake / 160; }
    else s.l++;
    PL().addSkill('fitness', won ? 34 : 24); PL().applyEffects({ fun: won ? 16 : 6, stress: won ? -12 : -3, energy: -14, hunger: -6, hygiene: -10 }); HC.stat('streetball');
    const sc = m.score[0] + '–' + m.score[1]; SB.stop();
    HC.ui.alert(won ? 'You take it, ' + sc : L.short + ' takes it, ' + sc, won ? (m.stake ? '<b>' + $(m.stake * 2) + '</b> off the bench and into your pocket. ' : '') + 'Word gets round the park.' : (m.stake ? 'Your ' + $(m.stake) + ' stays on the bench. ' : '') + '"Run it back whenever."');
  }
  function endPractice(early) {
    const p = SB.prac, s = S(); if (!p) return; const best = p.pts > s.best; if (best) s.best = p.pts;
    PL().addSkill('fitness', 6 + p.pts * 2); PL().applyEffects({ fun: 4 + p.pts * 0.6, stress: -(3 + p.pts * 0.4), energy: -7, hunger: -3, hygiene: -5 });
    if (early) return toast('Shoot-around: ' + p.made + ' of ' + p.n + ', ' + p.pts + ' points.');
    const pts = p.pts, mk = p.made; SB.stop();
    HC.ui.alert('Shoot-around', '<b>' + mk + '</b> of 14 made for <b>' + pts + '</b> of 24 points.' + (best ? ' A new personal best.' : ' Your best is ' + s.best + '.'));
  }

  /* ---------- the local: offence and defence ---------- */
  function moveEnt(e, tx, ty, speed, dt) {
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 1.2) { e.moving = false; return true; }
    const st = Math.min(d, speed * dt); e.x = clamp(e.x + dx / d * st, C.x0 + 5, C.x1 - 5); e.y = clamp(e.y + dy / d * st, C.y0 + 12, C.y1 - 3);
    e.moving = true; e.anim += dt * (speed > 80 ? 10 : 7.5); if (Math.abs(dx) > Math.abs(dy)) e.dir = dx < 0 ? 1 : 2; else e.dir = dy < 0 ? 3 : 0; return false;
  }
  function oppStep(dt) {
    const m = SB.match, b = SB.ball, ai = opp.ai, sk = opp.L.skill; opp.moving = false;
    if (opp.jump > 0) { opp.jump -= dt; opp.lift = 7 * Math.sin(Math.PI * clamp(1 - opp.jump / 0.55, 0, 1)); opp.pose('hands'); if (opp.jump <= 0) opp.lift = 0; return; }
    if (opp.stun > 0) { opp.stun -= dt; opp.pose('guard'); return; }
    if (opp.shot) return shotStep(opp, dt);
    if (m.phase !== 'live') { opp.pose(b.holder === opp ? 'dribidle' : null); return; }
    if (b.holder === opp) {                                           // ---- with the ball
      ai.clock += dt; ai.t -= dt;
      if (ai.st === 'plan') { const sp = SPOTS[(Math.random() < 0.35 + (1 - sk) * 0.2 ? 0 : 1) + ((Math.random() * (sk > 0.6 ? 6 : 4)) | 0)] || SPOTS[3]; ai.tx = C.hx + sp[0] + rnd(-5, 5); ai.ty = C.ry + sp[1] + rnd(-3, 5); ai.st = 'move'; ai.t = rnd(1.4, 2.8); ai.side = Math.random() < 0.5 ? -1 : 1; ai.jk = rnd(0.3, 0.6); }
      if (ai.st === 'move') {
        let tx = ai.tx, ty = ai.ty; const dm = Math.hypot(me.x - opp.x, me.y - opp.y);
        if (dm < 16) { ai.jk -= dt; if (ai.jk <= 0) { ai.side = -ai.side; ai.jk = rnd(0.3, 0.6); } tx += ai.side * 18; }
        const there = moveEnt(opp, tx, ty, 56 + sk * 36, dt);
        if (there || ai.t <= 0 || ai.clock > 5.5) { beginShot(opp); const con = contestOn(opp), a = clamp(gauss() * lerp(0.62, 0.2, sk) * (1 + con * 0.9), -1.4, 1.4); ai.rel = 0.6 * (1 + a * 0.45); }
      }
      return;                                                         // carry() sets the dribble pose
    }
    if (b.holder === me) {                                            // ---- guarding
      const dx = C.hx - me.x, dy = C.ry - me.y, d = Math.hypot(dx, dy) || 1, gap = 13 + (1 - sk) * 9, k = Math.min(1, dt * (3 + sk * 5));
      ai.gx += (me.x + dx / d * gap - ai.gx) * k; ai.gy += (me.y + dy / d * gap - ai.gy) * k;
      moveEnt(opp, ai.gx, ai.gy, 60 + sk * 40, dt); if (!opp.moving) faceTo(opp, me.x, me.y);
      const dm = Math.hypot(me.x - opp.x, me.y - opp.y);
      if (me.shot && !me.shot.rel && dm < 24 && me.shot.t > 0.14 + (1 - sk) * 0.22 && !ai.jumped) { ai.jumped = true; opp.jump = 0.55; }
      if (!me.shot) ai.jumped = false;
      if (dm < 11 && !me.shot) { ai.press += dt; if (ai.press > 0.9) { ai.press = 0.3; if (Math.random() < 0.1 + sk * 0.22) { say('Stolen!', '#ff8a7a', me.x, me.y - 34); sfx('punch', { vol: 0.4 }); me.stun = 0.45; give(opp); } } } else ai.press = Math.max(0, ai.press - dt);
      opp.pose(opp.moving ? null : 'guard'); return;
    }
    /* ---- loose ball: go and get it */
    moveEnt(opp, b.x, b.y, 62 + sk * 40, dt); opp.pose(null);
  }

  /* ---------- per-frame ---------- */
  let spaceWas = false;
  function update(dt) {
    court(); const b = SB.ball, m = SB.match, sp = P(), space = HC.input.down('attack'), hit = space && !spaceWas; spaceWas = space;
    sp.x = clamp(sp.x, C.x0 + 4, C.x1 - 4); sp.y = clamp(sp.y, C.y0 + 12, C.y1 - 2);
    if (HC.combat && HC.combat.isDrawn && HC.combat.isDrawn()) HC.combat.holster();
    PL().speedMul = b.holder === me ? 0.86 : 1;
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.3) floats.splice(i, 1); }
    if (netT > 0) netT -= dt;
    /* you */
    if (me.stun > 0) { me.stun -= dt; PL().frozen = me.stun > 0; me.pose('guard'); }
    else if (me.jump > 0) { me.jump -= dt; me.lift = 7 * Math.sin(Math.PI * clamp(1 - me.jump / 0.5, 0, 1)); me.pose('hands'); PL().frozen = me.jump > 0; if (me.jump <= 0) { me.lift = 0; me.pose(null); } }
    else if (me.shot) shotStep(me, dt);
    else if (b.holder === me) {
      const live = SB.mode === 'practice' ? SB.prac.wait <= 0 && SB.prac.i < SPOTS.length : m.phase === 'live';
      if (hit && live) {
        if (SB.mode === 'practice') { const s = SPOTS[SB.prac.i]; if (Math.hypot(sp.x - (C.hx + s[0]), sp.y - (C.ry + s[1])) > 10) { if (!SB.prac.hint || b.t - SB.prac.hint > 2) { SB.prac.hint = b.t; say('Stand on the lit spot', '#c9c2d8', sp.x, sp.y - 34); } } else { SB.prac.n++; beginShot(me); } }
        else beginShot(me);
      }
    } else if (m && m.phase === 'live' && hit) {                      // defending: reach for a dribble, jump at a shot
      const d = Math.hypot(opp.x - sp.x, opp.y - sp.y);
      if (opp.shot || b.st === 'air') me.jump = 0.5;
      else if (b.holder === opp && d < 16) {
        if (Math.random() < 0.2 + PL().level('fitness') * 0.025 - opp.L.skill * 0.12 + (opp.ai.jk < 0.12 ? 0.15 : 0)) { say('Steal!', '#7dffb0', sp.x, sp.y - 34); sfx('punch', { vol: 0.4 }); opp.stun = 0.5; give(me); }
        else { me.stun = 0.4; say('Reached', '#c9c2d8', sp.x, sp.y - 34); }
      } else me.jump = 0.5;
    } else if (!PL().moving && PL().pose && /dribble|dribidle|guard|shoot|hands/.test(PL().pose.k)) me.pose(null);
    /* them */
    if (opp) oppStep(dt);
    ballStep(dt);
    /* loose balls belong to whoever gets there */
    if ((b.st === 'loose' || (b.st === 'air' && !b.live)) && b.z < 20 && b.t > 0.15) {
      if (SB.mode === 'practice') { /* comes back to you below */ }
      else if (m.phase === 'live') { for (const e of Math.hypot(me.x - b.x, me.y - b.y) < Math.hypot(opp.x - b.x, opp.y - b.y) ? [me, opp] : [opp, me]) if (!e.shot && e.stun <= 0 && Math.hypot(e.x - b.x, e.y - b.y) < 9) { give(e); break; } }
    }
    /* flow */
    if (SB.mode === 'practice') {
      const p = SB.prac;
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { if (p.n >= (p.i + 1) * 2) { p.i++; if (p.i >= SPOTS.length) return endPractice(); chipText(); } passTo(me); } }
      else if (b.st !== 'held' && b.st !== 'pass' && b.t > 4) { b.live = false; passTo(me); }   // safety: a ball that never resolved
    } else if (m) {
      if (m.phase === 'check') { m.t -= dt; if (m.t <= 0) m.phase = 'live'; }
      else if (m.phase === 'dead') { m.t -= dt; if (m.t <= 0) check(m.next); }
      else if (m.phase === 'over') { m.t -= dt; if (m.t <= 0) return endMatch(); }
      else if (b.st !== 'held') { m.loose += dt; if (m.loose > 6) check(b.shooter === me ? opp : me); }
    }
  }

  /* ---------- drawing ---------- */
  const art = {
    court() {
      return px.cache('sb_court', () => { const c = court(), w = c.x1 - c.x0, hh = c.y1 - c.y0, cx = c.hx - c.x0, ry = c.ry - c.y0; return px.sprite(w, hh, (g) => {
        g.fillStyle = '#4a5468'; g.fillRect(0, 0, w, hh);
        for (let i = 0; i < 520; i++) { g.fillStyle = HC.rand01(i, 7, 1) < 0.5 ? '#434c5f' : '#525d72'; g.fillRect((HC.rand01(i, 1, 2) * w) | 0, (HC.rand01(i, 3, 4) * hh) | 0, 1, 1); }
        g.fillStyle = '#a8503c'; g.fillRect(cx - 15, 2, 30, ry + 38); g.fillStyle = '#9b4735'; for (let i = 0; i < 90; i++) g.fillRect(cx - 15 + ((HC.rand01(i, 5, 6) * 30) | 0), 2 + ((HC.rand01(i, 8, 9) * (ry + 36)) | 0), 1, 1);
        const W = '#e9ecf0', dot = (x, y) => { if (x >= 2 && x < w - 2 && y >= 2 && y < hh - 2) g.fillRect(Math.round(x), Math.round(y), 1, 1); };
        g.fillStyle = W; g.fillRect(2, 2, w - 4, 1); g.fillRect(2, hh - 3, w - 4, 1); g.fillRect(2, 2, 1, hh - 4); g.fillRect(w - 3, 2, 1, hh - 4);
        g.fillRect(cx - 16, 2, 1, ry + 38); g.fillRect(cx + 15, 2, 1, ry + 38); g.fillRect(cx - 16, ry + 39, 32, 1);
        for (let a = 0; a <= 3.1416; a += 0.02) { dot(cx + Math.cos(a) * ARC, ry + Math.sin(a) * ARC); dot(cx + Math.cos(a) * 15.5, ry + 39 + Math.sin(a) * 14); dot(cx + Math.cos(a) * 9, ry + Math.sin(a) * 9); }
        for (let y = 2; y < ry; y++) { dot(cx - ARC, y); dot(cx + ARC, y); }
        g.fillStyle = 'rgba(20,18,30,0.22)'; g.fillRect(cx - 3, ry - 2, 6, 4);
      }); });
    },
    ball(f) { return px.cache('sb_ball' + f, () => px.sprite(6, 6, (g) => {
      const R = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(x, y, w, hh); };
      R(1, 0, 4, 6, '#e2722a'); R(0, 1, 6, 4, '#e2722a'); R(1, 0, 3, 1, '#f5a04c'); R(0, 1, 2, 2, '#f5a04c'); R(1, 1, 1, 1, '#ffd08a'); R(4, 4, 2, 1, '#b4501c'); R(2, 5, 3, 1, '#b4501c'); R(5, 2, 1, 2, '#c85e20');
      const s = '#5a2812'; if (f === 0) { R(0, 3, 6, 1, s); R(3, 0, 1, 6, s); } else if (f === 1) { for (let i = 0; i < 6; i++) R(i, i, 1, 1, s); R(1, 4, 1, 1, s); R(4, 1, 1, 1, s); } else if (f === 2) { R(0, 2, 6, 1, s); R(2, 0, 1, 6, s); } else { for (let i = 0; i < 6; i++) R(5 - i, i, 1, 1, s); R(1, 1, 1, 1, s); R(4, 4, 1, 1, s); }
    })); }
  };
  function draw(R) {
    const c = court(); if (!c) return;
    const img = art.court(); R.addFn(-1e7 + 2, (g, cx, cy) => g.drawImage(img, Math.round(c.x0 - cx), Math.round(c.y0 - cy)));
    if (!SB.on) return;
    /* the lit spot */
    if (SB.mode === 'practice' && SB.prac && SB.prac.i < SPOTS.length) {
      const s = SPOTS[SB.prac.i], x = c.hx + s[0], y = c.ry + s[1];
      R.addFn(-1e7 + 3, (g, cx, cy) => { g.fillStyle = px.rgba('#ffb52e', 0.5 + 0.3 * Math.sin(R.t * 6)); for (let k = 0; k < 22; k++) { const an = (k / 22) * 6.283 + R.t * 1.5; g.fillRect(Math.round(x - cx + Math.cos(an) * 9), Math.round(y - cy + Math.sin(an) * 5.5), 1, 1); } px.textC(g, String(s[2]), x - cx + 1, y - cy - 2, px.rgba('#ffe7a8', 0.85)); });
    }
    /* ball and its shadow */
    const b = SB.ball;
    if (b) {
      const bx = Math.round(b.x), by = Math.round(b.y), k = clamp(1 - b.z / 70, 0.35, 1);
      R.addFn(by - 0.7, (g, cx, cy) => { g.fillStyle = 'rgba(14,10,26,' + (0.34 * k).toFixed(2) + ')'; const w = Math.round(2 + 4 * k); g.fillRect(bx - cx - (w >> 1), by - cy, w, 2); g.fillRect(bx - cx - (w >> 1) + 1, by - cy - 1, Math.max(1, w - 2), 4); });
      R.add(by + (b.st === 'held' && b.holder && b.holder.dir === 3 ? -0.5 : 0.4), art.ball(Math.floor(b.rot) & 3), bx - 3, Math.round(b.y - b.z) - 3);
    }
    /* net snap */
    if (netT > 0) { const q = netT / 0.45, x = c.hx, y = c.py - 29; R.addFn(c.py + 0.5, (g, cx, cy) => { g.fillStyle = '#f4efe6'; for (let r = 0; r < 8 + Math.round(4 * q); r++) { const wv = Math.round(Math.sin(r * 1.3 + R.t * 30) * q * 1.5), half = Math.max(1, 4 - (r >> 2)); for (let i = -half; i <= half; i++) if ((i + r) & 1) g.fillRect(x - cx + i + wv, y - cy + r, 1, 1); } }); }
    /* shot meter beside the shooter */
    if (me.shot && !me.shot.rel) {
      const m = meterAt(me.shot.t), gz = me.shot.gz, x = Math.round(P().x) + (P().dir === 1 ? 10 : -13), y = Math.round(P().y) - 30;
      R.over((g, cx, cy) => {
        const X = x - cx, Y = y - cy, H = 26, at = (v) => Y + H - Math.round(clamp(v / 1.45, 0, 1) * H);
        g.fillStyle = 'rgba(16,14,26,0.85)'; g.fillRect(X - 1, Y - 1, 5, H + 2);
        g.fillStyle = '#3a3452'; g.fillRect(X, Y, 3, H);
        const z0 = at(1 + gz * 0.45), z1 = at(1 - gz * 0.45); g.fillStyle = '#2f9e62'; g.fillRect(X, z0, 3, Math.max(2, z1 - z0));
        const p0 = at(1 + gz * 0.18), p1 = at(1 - gz * 0.18); g.fillStyle = '#7dffb0'; g.fillRect(X, p0, 3, Math.max(1, p1 - p0));
        g.fillStyle = '#fff'; g.fillRect(X - 2, at(m), 7, 1);
      });
    }
    if (floats.length) R.over((g, cx, cy) => { for (const f of floats) px.textC(g, f.text.toUpperCase(), Math.round(f.x - cx), Math.round(f.y - cy - f.t * 12), px.rgba(f.col, clamp(1.6 - f.t * 1.3, 0, 1))); });
  }
})();
