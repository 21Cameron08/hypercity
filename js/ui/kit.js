/* HYPERCITY — UI kit: toasts, modals, pixel icons, phone shell + app registry.
   Every panel in the game is built from these + the classes in css/ui.css. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, ui = HC.ui;
  let root, toasts;
  ui.pauseCount = 0;               // >0 => world simulation paused (modals)
  ui.blockCount = 0;               // >0 => player input blocked (modals + phone)
  ui.init = function () {
    root = document.getElementById('ui');
    toasts = h('div#toasts'); root.appendChild(toasts);
    phone.build();
  };
  ui.root = () => root;
  ui.blocking = () => ui.blockCount > 0;

  /* ---------- toast ---------- */
  ui.toast = function (text, kind) {
    if (!toasts) return;
    const t = h('div.toast' + (kind ? '.' + kind : ''), typeof text === 'string' ? { text } : null, typeof text === 'string' ? null : text);
    toasts.appendChild(t);
    while (toasts.children.length > 4) toasts.removeChild(toasts.firstChild);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, kind === 'bad' ? 4200 : 3000);
    if (HC.audio && HC.audio.sfx) HC.audio.sfx(kind === 'bad' ? 'error' : kind === 'money' ? 'cash' : 'blip');
  };

  /* ---------- modal ----------
     ui.modal({title, sub, body:Node|[Node]|string, buttons:[{label, cls:'pri', onClick(ctl), keep}],
               size:'wide'|'xl', pause:true, closable:true, onClose, cls})  ->  ctl {el, body, close(), setBody(n), setButtons(b)} */
  const stack = [];
  ui.modal = function (o) {
    const pause = o.pause !== false, closable = o.closable !== false;
    const mb = h('div.mb'), mf = h('div.mf');
    const ctl = { closed: false };
    const m = h('div.modal' + (o.size ? '.' + o.size : '') + (o.cls ? '.' + o.cls : ''), [
      h('div.mh', [h('div.col', { style: { gap: '2px' } }, [h('div.h2', o.title || ''), o.sub ? h('div.xs.mut', o.sub) : null]), closable ? h('button.x', { onclick: () => ctl.close(), title: 'Close (Esc)' }, '×') : null]),
      mb, mf
    ]);
    const veil = h('div.veil', { onmousedown: (e) => { if (e.target === veil && closable) ctl.close(); } }, m);
    ctl.el = m; ctl.body = mb; ctl.closable = closable;
    ctl.setBody = (b) => { mb.textContent = ''; if (typeof b === 'string') mb.appendChild(h('div', { html: b })); else (Array.isArray(b) ? b : [b]).forEach((n) => n && mb.appendChild(n)); return ctl; };
    ctl.setButtons = (bs) => {
      mf.textContent = ''; mf.hidden = !(bs && bs.length);
      (bs || []).forEach((b) => mf.appendChild(h('button.btn' + (b.cls ? '.' + b.cls : ''), { disabled: !!b.disabled, onclick: () => { if (b.onClick) b.onClick(ctl); if (!b.keep) ctl.close(); } }, b.label)));
      return ctl;
    };
    ctl.close = () => {
      if (ctl.closed) return; ctl.closed = true; veil.remove();
      const i = stack.indexOf(ctl); if (i >= 0) stack.splice(i, 1);
      if (pause) ui.pauseCount--; ui.blockCount--;
      if (o.onClose) o.onClose();
    };
    ctl.setBody(o.body || []); ctl.setButtons(o.buttons);
    root.appendChild(veil); stack.push(ctl);
    if (pause) ui.pauseCount++; ui.blockCount++;
    return ctl;
  };
  ui.topModal = () => stack[stack.length - 1];
  ui.closeTop = function () { const t = stack[stack.length - 1]; if (t && t.closable) { t.close(); return true; } return false; };
  ui.confirm = function (title, text, onYes, yes, cls) {
    return ui.modal({ title, body: h('div', { html: text }), buttons: [{ label: 'Cancel', cls: 'ghost' }, { label: yes || 'Confirm', cls: cls || 'pri', onClick: onYes }] });
  };
  ui.alert = function (title, text, cb) { return ui.modal({ title, body: h('div', { html: text }), buttons: [{ label: 'OK', cls: 'pri', onClick: cb }] }); };
  /* ui.choose('Title', [{label, sub, right, disabled, onPick}], {sub}) */
  ui.choose = function (title, opts, o) {
    const ctl = ui.modal(Object.assign({ title, body: h('div.list', opts.map((op) => h('div.li' + (op.disabled ? '' : '.click'), { style: op.disabled ? { opacity: 0.45 } : null, onclick: () => { if (op.disabled) return; ctl.close(); op.onPick && op.onPick(); } }, [op.icon || null, h('div.grow', [h('div.t', op.label), op.sub ? h('div.s', op.sub) : null]), op.right ? h('div.num.sm', op.right) : null]))) }, o || {}));
    return ctl;
  };
  /* numeric amount prompt: ui.amount('Deposit', {max, min, def, step, prefix:'$', note}, (n)=>{}) */
  ui.amount = function (title, o, cb) {
    o = o || {}; const inp = h('input.inp', { type: 'number', value: o.def != null ? o.def : '', min: o.min || 0, max: o.max, step: o.step || 1, id: 'amt-' + title.replace(/\W/g, '') });
    const quick = o.max ? h('div.row', [0.25, 0.5, 1].map((f) => h('button.btn.sm', { onclick: () => { inp.value = Math.floor(o.max * f * 100) / 100; } }, f === 1 ? 'Max' : f * 100 + '%'))) : null;
    const go = (ctl) => { let n = parseFloat(inp.value); if (!isFinite(n) || n <= 0) { ui.toast('Enter an amount', 'bad'); return; } if (o.max != null && n > o.max + 1e-9) n = o.max; ctl.close(); cb(n); };
    const ctl = ui.modal({ title, body: [o.note ? h('div.sm.mut', o.note) : null, h('div.row', [h('span.num', o.prefix == null ? '$' : o.prefix), inp]), quick], buttons: [{ label: 'Cancel', cls: 'ghost' }, { label: o.ok || 'Confirm', cls: 'pri', keep: true, onClick: go }] });
    setTimeout(() => inp.focus(), 30); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(ctl); e.stopPropagation(); });
    return ctl;
  };

  /* ---------- pixel icons (12x12 bitmaps, '#' = ink) ----------
     Add more anywhere: HC.ui.icons.name = [12 strings]; draw with ui.icon('name', color, scale) */
  ui.icons = {
    bank: ['.....##.....', '...######...', '.##########.', '############', '.#.##.##.##.', '.#.##.##.##.', '.#.##.##.##.', '.#.##.##.##.', '.#.##.##.##.', '############', '############', '............'],
    chart: ['............', '.........##.', '.....#..###.', '....###.#.#.', '.#.##.###.#.', '.###...#..#.', '.##.......#.', '.#........#.', '.#........#.', '.##########.', '............', '............'],
    map: ['............', '.###..###...', '.#.####.###.', '.#..#.....#.', '.#..#..##.#.', '.#..#..##.#.', '.#..#.....#.', '.#..#.....#.', '.####.....#.', '.#...####.#.', '.#......###.', '............'],
    msg: ['............', '.##########.', '.#........#.', '.#.######.#.', '.#........#.', '.#.####...#.', '.#........#.', '.##########.', '...##.......', '..##........', '..#.........', '............'],
    user: ['............', '....####....', '...######...', '...######...', '...######...', '....####....', '............', '..########..', '.##########.', '.##########.', '.##########.', '............'],
    work: ['............', '....####....', '....#..#....', '.##########.', '.#........#.', '.#........#.', '.####..####.', '.#...##...#.', '.#........#.', '.##########.', '............', '............'],
    home: ['............', '.....##.....', '....####....', '...######...', '..########..', '.##########.', '..#......#..', '..#.##...#..', '..#.##.#.#..', '..#.##...#..', '..########..', '............'],
    cart: ['............', '##..........', '.#########..', '.#.......#..', '.#.......#..', '..#.....#...', '..#######...', '..#.........', '...#######..', '............', '...##...##..', '...##...##..'],
    car: ['............', '............', '...######...', '..#..##..#..', '.#...##...#.', '############', '#.##....##.#', '############', '.###....###.', '.##......##.', '............', '............'],
    food: ['............', '.#.#.#...##.', '.#.#.#..###.', '.#.#.#..###.', '.#####..###.', '..###...###.', '...#.....##.', '...#......#.', '...#......#.', '...#......#.', '...#......#.', '............'],
    news: ['............', '.########...', '.#......###.', '.#.####.#.#.', '.#......#.#.', '.#.####.#.#.', '.#......#.#.', '.#.####.#.#.', '.#......#.#.', '.#........#.', '.##########.', '............'],
    cal: ['............', '..#.....#...', '.##########.', '.##########.', '.#........#.', '.#.#.#.#..#.', '.#........#.', '.#.#.#.#..#.', '.#........#.', '.#.#.#....#.', '.##########.', '............'],
    sun: ['.....#......', '.#...#...#..', '..#.....#...', '....###.....', '...#####....', '##.#####.##.', '...#####....', '....###.....', '..#.....#...', '.#...#...#..', '.....#......', '............'],
    social: ['............', '..###.......', '.#####......', '.#####..##..', '..###..####.', '.......####.', '.#####..##..', '#######.....', '#######.###.', '#######.####', '.......#####', '............'],
    biz: ['............', '.....#####..', '.....#.#.#..', '.....#####..', '.....#.#.#..', '.#####.#.#..', '.#.#.#####..', '.#####.#.#..', '.#.#.#####..', '.#####.#.#..', '.#.#.###.#..', '.###########'],
    gear: ['............', '....####....', '.##.####.##.', '.##########.', '..###..###..', '.###....###.', '.###....###.', '..###..###..', '.##########.', '.##.####.##.', '....####....', '............'],
    bag: ['............', '....####....', '...#....#...', '...#....#...', '.##########.', '.#........#.', '.#........#.', '.#........#.', '.#........#.', '.#........#.', '.##########.', '............'],
    heart: ['............', '..##...##...', '.####.####..', '.#########..', '.#########..', '.#########..', '..#######...', '...#####....', '....###.....', '.....#......', '............', '............'],
    star: ['............', '.....#......', '.....#......', '....###.....', '.#########..', '..#######...', '...#####....', '...#####....', '..###.###...', '..#.....#...', '............', '............'],
    cash: ['............', '............', '############', '#..........#', '#.#..##..#.#', '#...#..#...#', '#...#..#...#', '#.#..##..#.#', '#..........#', '############', '............', '............'],
    lock: ['............', '....####....', '...#....#...', '...#....#...', '..########..', '..########..', '..###..###..', '..###..###..', '..########..', '..########..', '............', '............'],
    bolt: ['.......##...', '......##....', '.....##.....', '....##......', '...######...', '.....##.....', '....##......', '...##.......', '..##........', '..#.........', '............', '............'],
    skull: ['............', '...######...', '..########..', '..#..##..#..', '..#..##..#..', '..########..', '...##..##...', '...######...', '...#.##.#...', '...######...', '............', '............'],
    key: ['............', '..###.......', '.#...#......', '.#...#######', '.#...#..#.#.', '..###...#.#.', '............', '............', '............', '............', '............', '............'],
    shirt: ['............', '..##....##..', '.####..####.', '############', '##.######.##', '...######...', '...######...', '...######...', '...######...', '...######...', '...######...', '............'],
    wrench: ['............', '.......###..', '......##....', '......##..#.', '......#####.', '.....####...', '....###.....', '...###......', '..###.......', '.###........', '.##.........', '............'],
    pin: ['............', '....####....', '...######...', '..###..###..', '..##....##..', '..###..###..', '...######...', '...######...', '....####....', '....####....', '.....##.....', '............'],
    bell: ['............', '.....##.....', '....####....', '...######...', '...######...', '...######...', '..########..', '..########..', '.##########.', '............', '.....##.....', '............'],
    play: ['............', '...#........', '...###......', '...#####....', '...#######..', '...########.', '...#######..', '...#####....', '...###......', '...#........', '............', '............']
  };
  ui.icon = function (name, col, scale) {
    col = col || '#efe8d8';
    const cv = px.cache('uiico:' + name + col, () => px.sprite(12, 12, (g) => {
      const rows = ui.icons[name] || ui.icons.star; g.fillStyle = col;
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (rows[y] && rows[y][x] === '#') g.fillRect(x, y, 1, 1);
    }));
    return HC.icon(cv, scale || 2);
  };

  /* ---------- phone shell ----------
     HC.phone.register({ id, name, icon:'bank', color:'#2f8a55', order:10, live:false,
                         badge(){return n}, render(view, ctx) })
     ctx: { view, params, push(view, params), back(), refresh(), title(str), home() }
     render() is called on every navigation/refresh; build DOM into `view` with HC.h.
     live:true => re-rendered every ~1.5s while visible (skipped while an <input> is focused). */
  const phone = (HC.phone = { apps: [], isOpen: false, cur: null, stackNav: [], desk: false });
  phone.register = function (app) { phone.apps.push(app); phone.apps.sort((a, b) => (a.order || 50) - (b.order || 50)); if (phone.el && !phone.cur) phone.renderHome(); return app; };
  phone.get = (id) => phone.apps.find((a) => a.id === id);
  phone.build = function () {
    const st = h('div.status', [h('span', { id: 'ph-clock' }, ''), h('span', { id: 'ph-net' }, 'VeriCell 5G')]);
    phone.bar = h('div.appbar'); phone.view = h('div.view'); phone.homeEl = h('div.home');
    phone.screen = h('div.screen', [st, phone.bar, phone.view, phone.homeEl, h('div.homebar', { onclick: () => phone.home(), title: 'Home' }, h('i'))]);
    phone.el = h('div#phone', h('div.body', phone.screen));
    root.appendChild(phone.el);
    phone.renderHome();
    setInterval(() => {
      if (!phone.isOpen || !HC.state) return;
      document.getElementById('ph-clock').textContent = HC.time.clock();
      const a = phone.cur; const ae = document.activeElement;
      if (a && a.live && !(ae && phone.view.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName))) phone.refresh();
      if (!a) phone.renderHome();
    }, 1500);
  };
  phone.renderHome = function () {
    const el = phone.homeEl; if (!el) return; el.textContent = '';
    phone.bar.hidden = true; phone.view.hidden = true; el.hidden = false;
    for (const a of phone.apps) {
      if (a.hidden && a.hidden()) continue;
      let n = 0; try { n = a.badge ? a.badge() : 0; } catch (e) { n = 0; }
      el.appendChild(h('button.appico', { onclick: () => phone.open(a.id), title: a.name }, [h('div.sq', { style: { background: a.color || '#3a3452' } }, ui.icon(a.icon || 'star', '#fff', 2)), h('span', a.name), n ? h('i.bdg', n > 99 ? '99+' : n) : null]));
    }
  };
  function ctxFor(app) {
    const top = phone.stackNav[phone.stackNav.length - 1];
    return {
      view: top.view, params: top.params || {},
      push(view, params) { phone.stackNav.push({ view, params }); phone.refresh(true); },
      replace(view, params) { phone.stackNav[phone.stackNav.length - 1] = { view, params }; phone.refresh(true); },
      back() { phone.back(); }, refresh() { phone.refresh(); }, home() { phone.home(); },
      title(t) { phone.ttl.textContent = t; }, open(id, params) { phone.open(id, params); }
    };
  }
  phone.refresh = function (resetScroll) {
    const app = phone.cur; if (!app) { phone.renderHome(); return; }
    const sc = phone.view.scrollTop;
    phone.bar.textContent = ''; phone.view.textContent = '';
    phone.ttl = h('div.ttl', app.name);
    phone.bar.appendChild(h('button.back', { onclick: () => phone.back(), title: 'Back' }, '‹')); phone.bar.appendChild(phone.ttl);
    try { app.render(phone.view, ctxFor(app)); } catch (e) { console.error('[app:' + app.id + ']', e); phone.view.appendChild(h('div.empty', 'This app hit a snag. ' + e.message)); }
    if (!resetScroll) phone.view.scrollTop = sc;
  };
  phone.open = function (id, params) {
    if (!phone.isOpen) phone.show();
    if (!id) { phone.home(); return; }
    const app = phone.get(id); if (!app) return;
    phone.cur = app; phone.stackNav = [{ view: (params && params.view) || 'main', params: params || {} }];
    phone.homeEl.hidden = true; phone.bar.hidden = false; phone.view.hidden = false;
    phone.refresh(true);
  };
  phone.back = function () { if (phone.stackNav.length > 1) { phone.stackNav.pop(); phone.refresh(true); } else phone.home(); };
  phone.home = function () { phone.cur = null; phone.stackNav = []; phone.renderHome(); };
  phone.show = function (desk) {
    if (phone.isOpen) return; phone.isOpen = true; ui.blockCount++;
    phone.desk = !!desk; phone.el.classList.toggle('desk', !!desk);
    phone.el.classList.add('open'); document.getElementById('ph-clock').textContent = HC.time.clock();
    if (!phone.cur) phone.renderHome(); else phone.refresh();
    HC.bus.emit('phone', true);
  };
  phone.hide = function () { if (!phone.isOpen) return; phone.isOpen = false; ui.blockCount--; phone.el.classList.remove('open'); HC.bus.emit('phone', false); };
  phone.toggle = function () { phone.isOpen ? phone.hide() : phone.show(); };
})();
