/* HYPERCITY — main loop, input, save/load. */
(function () {
  'use strict';
  const HC = window.HC, world = HC.world;
  const game = (HC.game = { started: false, fps: 60, frame: 0 });
  const SAVE_KEY = 'hypercity.save.v1';

  /* ---------- input ---------- */
  const KEYMAP = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', shift: 'run', e: 'use', enter: 'use', f: 'veh', ' ': 'attack', tab: 'phone', p: 'phone', i: 'inv', m: 'map', escape: 'esc', q: 'weapon', r: 'reload', b: 'build', h: 'horn', c: 'crouch', g: 'grab' };
  const I = (HC.input = { keys: {}, hit: {}, mouse: { x: 0, y: 0, wx: 0, wy: 0, down: false, hit: false } });
  I.down = (k) => !!I.keys[k];
  I.pressed = (k) => { if (I.hit[k]) { I.hit[k] = false; return true; } return false; };
  function onKey(e, down) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = KEYMAP[e.key.toLowerCase()]; if (!k) return;
    if (k === 'phone' || k === 'attack' || e.key.startsWith('Arrow')) e.preventDefault();
    if (down && !I.keys[k]) { I.hit[k] = true; HC.bus.emit('key', k); }
    I.keys[k] = down;
  }
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('blur', () => { I.keys = {}; });

  /* ---------- lifecycle ---------- */
  game.boot = function () {
    HC.ui.init();
    HC.render.init(document.getElementById('game'));
    const cv = document.getElementById('game');
    cv.addEventListener('mousemove', (e) => { I.mouse.x = e.clientX; I.mouse.y = e.clientY; });
    cv.addEventListener('mousedown', (e) => { I.mouse.down = true; I.mouse.hit = true; I.mouse.btn = e.button; HC.bus.emit('click', e); });
    window.addEventListener('mouseup', () => { I.mouse.down = false; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    world.city = world.buildCity();
    HC.bus.emit('boot');
    requestAnimationFrame(loop);
  };
  game.newGame = function (opts) {
    opts = opts || {};
    const st = HC.newState(opts.seed);
    if (opts.name) st.player.name = opts.name; if (opts.look) st.player.look = opts.look;
    world.cur = world.city; st.player.map = 'city';
    const b = world.city.bById.starlite; st.player.x = b.door.tx * 16 + 8; st.player.y = b.door.ty * 16 + 10; st.player.dir = 0;
    HC.player.refreshLook(); HC.render.snap = true; game.started = true;
    HC.bus.emit('newgame', st); HC.bus.emit('start', st);
    return st;
  };
  game.save = function (silent) {
    if (!HC.state || !game.started || HC.ui.titleActive) return false;
    try { HC.bus.emit('presave', HC.state); HC.state.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(HC.state)); if (!silent) HC.ui.toast('Game saved', 'good'); return true; }
    catch (e) { console.warn('save failed', e); if (!silent) HC.ui.toast('Could not save: ' + e.message, 'bad'); return false; }
  };
  game.hasSave = function () { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } };
  game.peekSave = function () { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.player ? s : null; } catch (e) { return null; } };
  game.load = function (raw) {
    try {
      const st = typeof raw === 'object' && raw ? raw : JSON.parse(raw || localStorage.getItem(SAVE_KEY));
      if (!st || !st.player) return false;
      HC.loadState(st);
      HC.bus.emit('enterMap', st.player.inside || null, true);
      if (!world.cur) world.cur = world.city;
      HC.player.refreshLook(); HC.render.snap = true; game.started = true; HC.bus.emit('start', st);
      return true;
    } catch (e) { console.error('load failed', e); return false; }
  };
  game.wipe = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };
  game.exportSave = () => JSON.stringify(HC.state);
  window.addEventListener('pagehide', () => game.save(true));
  HC.bus.on('hour', (h) => { if (h % 2 === 0 && game.started) game.save(true); });

  /* ---------- loop ---------- */
  let last = 0, fpsAcc = 0, fpsN = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000; last = now; if (!(dt > 0) || dt > 0.25) dt = 0.016;
    fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { game.fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    game.frame++;
    if (!game.started || !HC.state) { HC.bus.emit('idleFrame', dt); return; }
    const paused = HC.ui.pauseCount > 0 || game.paused;
    if (!paused) {
      const T = HC.time; T.acc += dt * T.speed;
      if (T.acc >= 1) { const n = Math.floor(T.acc); T.acc -= n; T.advance(Math.min(n, 30)); }
      for (let i = 0; i < HC.systems.length; i++) { const s = HC.systems[i]; if (s.update) { try { s.update(dt); } catch (e) { if (game.frame % 120 === 0) console.error('[update:' + s.id + ']', e); } } }
    }
    game.draw(paused ? 0 : dt);
    I.mouse.hit = false;
  }
  game.draw = function (dt) {
    const R = HC.render, map = world.cur, sp = HC.state.player;
    const env = map.outdoor ? HC.env : (map.env || { amb: '#ffffff', nf: 0, wet: 0, rain: 0, fog: 0, cloud: 0, snow: 0, wind: 0 });
    const f = game.focus || { x: sp.x, y: sp.y };
    R.begin(map, f, env, dt || 0.0001);
    const w = R.toWorld(I.mouse.x, I.mouse.y); I.mouse.wx = w.x; I.mouse.wy = w.y;
    for (let i = 0; i < HC.systems.length; i++) { const s = HC.systems[i]; if (s.draw) { try { s.draw(R, map); } catch (e) { if (game.frame % 120 === 0) console.error('[draw:' + s.id + ']', e); } } }
    R.end();
  };

  /* speech bubble drawn in the world canvas */
  HC.ui.bubble = function (g, text, x, y, col) {
    const px = HC.px; text = String(text); const lines = []; const words = text.toUpperCase().split(' '); let cur = '';
    for (const w of words) { if ((cur + ' ' + w).trim().length > 26) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; } if (cur.trim()) lines.push(cur.trim());
    const use = lines.slice(0, 3), w = Math.max(...use.map((l) => px.textW(l))) + 6, h = use.length * 6 + 4;
    const bx = Math.round(HC.clamp(x - w / 2, 2, HC.render.vw - w - 2)), by = Math.round(y - h);
    g.fillStyle = '#16121f'; g.fillRect(bx - 1, by, w + 2, h); g.fillRect(bx, by - 1, w, h + 2);
    g.fillStyle = col || '#f4efe6'; g.fillRect(bx, by, w, h); g.fillRect(Math.round(x) - 1, by + h, 3, 1); g.fillStyle = '#16121f'; g.fillRect(Math.round(x), by + h + 1, 1, 1);
    use.forEach((l, i) => px.text(g, l, bx + 3, by + 2 + i * 6, '#16121f'));
  };

  HC.debug = {
    tp(id) { const b = world.city.bById[id]; if (b) HC.player.teleport(b.door.tx * 16 + 8, b.door.ty * 16 + 10); },
    time(h) { const st = HC.state.time; st.min = Math.floor(st.min / 1440) * 1440 + Math.round(h * 60); },
    weather(k) { const p = HC.state.weather.plan; p.length = 0; p.push({ t0: HC.time.min - 10, t1: HC.time.min + 600, k }); HC.state.weather.wet = k === 'rain' || k === 'heavy' || k === 'storm' ? 1 : 0; HC.env.kind = k; },
    cash(n) { HC.state.player.cash += n; }
  };
})();
