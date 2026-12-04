/* HYPERCITY — title screen over the live city + character creation.
   HC.ui.title() shows it; HC.ui.titleEnd() tears it down; HC.ui.titleActive is true while it is up.
   The city behind the title is a throwaway game state: saving is suspended until the player continues or begins. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, ui = HC.ui;
  const TOPC = ['#8d99a8', '#f4efe6', '#16121f', '#d1423f', '#3f74c9', '#4f9a52', '#f0b443', '#7a4fb8', '#e56aa8', '#2f9c95', '#a2513d', '#3a4a6a'];
  const BOTC = ['#3a4a6a', '#22305a', '#16121f', '#6b4a34', '#7f7e86', '#d2b48a', '#4f5a44', '#8f2b3a'];
  const SHOEC = ['#d8d2c8', '#16121f', '#d1423f', '#6b4a34', '#3f74c9', '#f0b443'];
  let root = null, raf = 0, pan = null, musicOn = false;

  function logo() {
    return px.cache('title:logo', () => {
      const t = 'HYPERCITY', s = 2, w = px.textW(t, { scale: s }), W = w + 8, H = 18;
      const face = px.sprite(W, H, (g) => { px.text(g, t, 4, 4, '#fff', { scale: s }); g.globalCompositeOperation = 'source-atop'; px.bands(g, 0, 4, W, 10, ['#fff0b8', '#ffd45e', '#ffb52e', '#ffb52e', '#e58a2c']); });
      return px.sprite(W, H, (g) => {
        px.text(g, t, 6, 6, '#b3246f', { scale: s }); px.text(g, t, 5, 5, '#16121f', { scale: s });
        const sil = px.silhouette(face, '#16121f'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) g.drawImage(sil, dx, dy);
        g.drawImage(face, 0, 0);
        px.rect(g, 4, 16, w, 1, '#3fe0e8'); px.rect(g, 4, 1, w, 1, '#3fe0e8');
      });
    });
  }
  function saveInfo() {
    const s = HC.game.peekSave(); if (!s) return null;
    let money = s.player.cash || 0; try { for (const a of (s.bank && s.bank.accounts) || []) money += a.bal || 0; } catch (e) { /* older save */ }
    const day = Math.floor(s.time.min / 1440);
    return { name: s.player.name, date: HC.time.date(day) + ', Year ' + (1 + Math.floor(day / 112)), money };
  }
  function guardSaves() {
    if (HC.game._saveGuard) return; HC.game._saveGuard = true;
    const real = HC.game.save; HC.game.save = function () { if (ui.titleActive) return false; return real.apply(HC.game, arguments); };
  }

  ui.title = function () {
    if (ui.titleActive) return; guardSaves();
    ui.titleActive = true;
    while (ui.closeTop()) { /* nothing may sit above the title */ }
    if (HC.phone.isOpen) HC.phone.hide();
    HC.game.newGame({}); HC.debug.time(21.6); HC.debug.weather('rain');
    HC.player.hidden = true; if (HC.hud) HC.hud.setVisible(false); ui.blockCount++;
    const G = HC.data.grid, y = (G.HY[4] + 1) * 16 + 4, x0 = (G.VX[3] + 8) * 16, x1 = (G.VX[6] - 6) * 16;
    pan = { x: x0 + (x1 - x0) * 0.35, y, v: 13 }; HC.game.focus = pan; HC.render.snap = true;
    let last = performance.now();
    const step = (now) => { raf = requestAnimationFrame(step); const dt = Math.min(0.1, (now - last) / 1000); last = now; pan.x += pan.v * dt; if (pan.x > x1) { pan.x = x1; pan.v = -13; } if (pan.x < x0) { pan.x = x0; pan.v = 13; } const hr = HC.time.hour; if (hr > 23.6 || hr < 20) HC.debug.time(21.6); };
    raf = requestAnimationFrame(step);
    root = h('div#title', { onmousedown: () => { if (!musicOn && HC.audio) { musicOn = true; HC.audio.init && HC.audio.init(); HC.audio.music('title'); } } });
    ui.root().appendChild(root);
    mainMenu();
  };
  ui.titleEnd = function () {
    if (!ui.titleActive) return; ui.titleActive = false;
    cancelAnimationFrame(raf); if (root) root.remove(); root = null;
    HC.game.focus = null; HC.player.hidden = false; ui.blockCount = Math.max(0, ui.blockCount - 1); HC.render.snap = true;
    if (HC.audio && musicOn) HC.audio.music(null); musicOn = false;
    if (HC.hud) HC.hud.setVisible(true);
  };

  function mainMenu() {
    root.className = ''; root.textContent = '';
    const lg = HC.icon(logo(), 1, 'tt-logo'); lg.style.width = ''; lg.style.height = '';
    const sv = HC.game.hasSave() ? saveInfo() : null;
    const menu = h('div.tt-menu', [
      sv ? h('button.btn.pri', { onclick: resume }, ['Continue', h('small', sv.name + ' · ' + sv.date + ' · ' + HC.money(sv.money, 'short'))]) : null,
      h('button.btn' + (sv ? '' : '.pri'), { onclick: creator }, ['New life', h('small', 'start with $1,000')]),
      h('button.btn', { onclick: () => ui.settings && ui.settings() }, ['Settings', h('small', 'sound · saves')])
    ]);
    root.appendChild(h('div.tt-top', [lg, h('div.tt-sub', HC.data.city.name), h('div.tt-tag', 'A city life, one pay cheque at a time.')]));
    root.appendChild(h('div.tt-bot', [menu, h('div.tt-foot.hud-sh', 'Lumen Street, The Glow · ' + HC.data.city.motto)]));
    const log = (HC.data.changelog || []).slice(0, 3), MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const when = (d) => { const p = String(d || '').split('-'); return p.length === 3 ? MON[+p[1] - 1] + ' ' + +p[2] + ', ' + p[0] : d || ''; };
    if (log.length) root.appendChild(h('div.tt-log', [h('div.tt-log-h', 'What’s new')].concat(log.map((e, i) => h('div.tt-log-e' + (i ? '.old' : ''), [h('div.tt-log-t', [h('b', e.title), h('span', when(e.date))]), h('ul', (e.notes || []).map((n) => h('li', n)))])))));
  }
  function resume() {
    const ok = HC.game.load();
    if (!ok) { ui.toast('That save could not be read. Start a new life, or import a save from Settings.', 'bad'); return; }
    ui.titleEnd();
    if (HC.hud) HC.hud.banner('Welcome back', HC.time.date(null, true));
  }

  /* ---------- character creation ---------- */
  function creator() {
    const A = HC.art, rng = HC.rng;
    let name = (HC.text && HC.text.name ? HC.text.name().full : 'Alex Rowan');
    const look = { skin: 1, hair: 1, hc: 1, body: 0, beard: 0, top: { s: 'tee', c: TOPC[0] }, outer: null, bot: { s: 'jeans', c: BOTC[0] }, shoe: { s: 'sneaker', c: SHOEC[0] }, hat: null, eyes: null, bag: null, neck: null, watch: null };
    root.className = 'cre'; root.textContent = '';
    const stage = px.mk(16, 24); stage.style.width = '80px'; stage.style.height = '120px';
    const port = px.mk(32, 32); port.style.width = '64px'; port.style.height = '64px';
    const nameInp = h('input.inp', { id: 'cc-name', type: 'text', maxLength: 22, value: name, autocomplete: 'off', spellcheck: false, style: { fontFamily: 'var(--f-body)', fontWeight: 600 }, oninput: () => { name = nameInp.value; } });
    const body = h('div.cc-b');
    let anim = -1, craf = 0;
    const tick = (now) => { if (!root || !root.contains(stage)) return; craf = requestAnimationFrame(tick); const f = Math.floor(now / 160); if (f === anim) return; anim = f; const dir = [0, 2, 3, 1][Math.floor(now / 1900) % 4], g = stage.g; g.clearRect(0, 0, 16, 24); try { g.drawImage(A.charSheet(look).walk[dir][f % 4], 0, 0); } catch (e) { /* art not ready */ } };
    const drawPort = () => { const g = port.g; g.clearRect(0, 0, 32, 32); try { g.drawImage(A.portrait(look, 32, 'happy'), 0, 0, 32, 32); } catch (e) { /* art not ready */ } };
    const sw = (cols, cur, set, label) => h('div.sw', cols.map((c, i) => h('button' + (cur() === (typeof cur() === 'number' ? i : c) ? '.on' : ''), { style: { background: c }, title: label + ' ' + (i + 1), 'aria-label': label + ' ' + (i + 1), onclick: () => { set(c, i); draw(); } })));
    const stepper = (list, cur, set, fmt) => h('div.step', [h('button.btn.sm', { 'aria-label': 'Previous', onclick: () => { set((cur() - 1 + list.length) % list.length); draw(); } }, '‹'), h('div.v', fmt ? fmt(list[cur()]) : list[cur()]), h('button.btn.sm', { 'aria-label': 'Next', onclick: () => { set((cur() + 1) % list.length); draw(); } }, '›')]);
    const seg = (opts, cur, set) => h('div.seg', opts.map((o, i) => h('button' + (cur() === i ? '.on' : ''), { onclick: () => { set(i); draw(); } }, o)));
    const row = (label, node) => h('div.cc-row', [h('div.cap', label), node]);
    function draw() {
      const sc = body.scrollTop; body.textContent = '';
      body.appendChild(h('div.cc-prev', [h('div.cc-stage', stage), h('div.col', { style: { gap: '8px' } }, [
        h('div.cc-port', [h('div.pt', port), h('div.col.grow', { style: { gap: '4px' } }, [h('label.cap', { for: 'cc-name' }, 'Name'), h('div.row', [nameInp, h('button.btn.sm', { title: 'Random name', 'aria-label': 'Random name', onclick: () => { name = HC.text && HC.text.name ? HC.text.name().full : name; nameInp.value = name; } }, '⚄')])])]),
        h('button.btn.sm.wide', { onclick: randomise }, 'Randomise everything')
      ])]));
      body.appendChild(row('Skin', sw(A.SKIN_TONES, () => look.skin, (c, i) => { look.skin = i; }, 'Skin tone')));
      body.appendChild(row('Hair', stepper(A.HAIR_STYLES, () => look.hair, (v) => { look.hair = v; })));
      body.appendChild(row('Hair colour', sw(A.HAIR_COLORS, () => look.hc, (c, i) => { look.hc = i; }, 'Hair colour')));
      body.appendChild(row('Build', h('div.row.wrap', [seg(['Slim', 'Broad'], () => look.body, (v) => { look.body = v; }), seg(['Clean', 'Stubble', 'Beard'], () => look.beard || 0, (v) => { look.beard = v; })])));
      body.appendChild(row('Top', h('div.col', { style: { gap: '5px' } }, [stepper(A.TOP_STYLES, () => Math.max(0, A.TOP_STYLES.indexOf(look.top.s)), (v) => { look.top.s = A.TOP_STYLES[v]; }, HC.cap), sw(TOPC, () => look.top.c, (c) => { look.top.c = c; }, 'Top colour')])));
      body.appendChild(row('Legs', h('div.col', { style: { gap: '5px' } }, [stepper(A.BOTTOM_STYLES, () => Math.max(0, A.BOTTOM_STYLES.indexOf(look.bot.s)), (v) => { look.bot.s = A.BOTTOM_STYLES[v]; }, HC.cap), sw(BOTC, () => look.bot.c, (c) => { look.bot.c = c; }, 'Legs colour')])));
      body.appendChild(row('Shoes', sw(SHOEC, () => look.shoe.c, (c) => { look.shoe.c = c; }, 'Shoe colour')));
      body.appendChild(h('div.cc-prem', ['You step off the night bus at Old Saltgate with $1,000, a phone and a room at the Starlite paid through Thursday.', h('br'), 'Nobody here knows your name yet. The rest is up to you.']));
      body.scrollTop = sc; drawPort(); anim = -1;
    }
    function randomise() {
      look.skin = rng.i(A.SKIN_TONES.length); look.hair = rng.i(A.HAIR_STYLES.length); look.hc = rng.i(8); look.body = rng.i(2); look.beard = rng.chance(0.25) ? 1 + rng.i(2) : 0;
      look.top = { s: rng.pick(A.TOP_STYLES.filter((s) => s !== 'dress' || rng.chance(0.5))), c: rng.pick(TOPC) }; look.bot = { s: rng.pick(A.BOTTOM_STYLES), c: rng.pick(BOTC) }; look.shoe = { s: 'sneaker', c: rng.pick(SHOEC) };
      if (HC.text && HC.text.name) { name = HC.text.name().full; nameInp.value = name; }
      draw();
    }
    const begin = () => {
      const nm = (name || '').trim().replace(/\s+/g, ' ').slice(0, 22) || 'Alex Rowan';
      cancelAnimationFrame(craf);
      HC.game.newGame({ name: nm, look: JSON.parse(JSON.stringify(look)) });
      ui.titleEnd();
      if (HC.hud) HC.hud.banner(HC.data.city.name, HC.time.date(null, true));
      HC.bus.emit('intro', HC.state);
    };
    nameInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') begin(); });
    root.appendChild(h('div.cc', [
      h('div.cc-h', [h('div.h1', 'Who are you?'), h('div.xs.mut', 'You can change clothes and hair later. The face stays.')]),
      body,
      h('div.cc-f', [h('button.btn.ghost', { onclick: () => { cancelAnimationFrame(craf); mainMenu(); } }, 'Back'), h('div.grow'), h('button.btn.pri.big', { onclick: begin }, 'Begin')])
    ]));
    draw(); craf = requestAnimationFrame(tick);
  }
  window.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !ui.titleActive) return; if (ui.closeTop()) return; if (root && root.className === 'cre') mainMenu(); });
})();
