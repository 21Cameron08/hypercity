/* HYPERCITY — core namespace, event bus, RNG, utilities, clock.
   Loaded first. Everything hangs off window.HC. See ARCHITECTURE.md. */
(function () {
  'use strict';
  const HC = (window.HC = window.HC || {});
  HC.VERSION = 1;
  HC.TILE = 16;
  HC.data = HC.data || {};
  HC.art = HC.art || {};
  HC.ui = HC.ui || {};
  HC.systems = [];
  HC.state = null;

  /* ---------- system registry -------------------------------------------
     HC.reg({ id, newGame(state), onLoad(state), update(dt), tick(min) })
     newGame: add default sub-state.  onLoad: runs after newGame OR load (rebuild caches).
     update: every frame (dt = real seconds, world may be paused -> not called).
     tick: once per game minute. */
  HC.reg = function (sys) { HC.systems.push(sys); return sys; };

  /* ---------- event bus ------------------------------------------------- */
  const L = Object.create(null);
  HC.bus = {
    on(ev, fn) { (L[ev] || (L[ev] = [])).push(fn); return fn; },
    off(ev, fn) { const l = L[ev]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } },
    emit(ev, a, b, c) {
      const l = L[ev]; if (!l) return;
      for (let i = 0; i < l.length; i++) {
        try { l[i](a, b, c); } catch (e) { console.error('[bus:' + ev + ']', e); }
      }
    }
  };

  /* ---------- deterministic hashing / RNG ------------------------------- */
  HC.hash = function (a, b, c) {
    let h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 2147483647 + 0x9e3779b9;
    h = (h ^ (h >>> 13)) * 1274126177; h = (h ^ (h >>> 16)) * 2246822519;
    return (h ^ (h >>> 15)) >>> 0;
  };
  HC.rand01 = function (a, b, c) { return HC.hash(a, b, c) / 4294967296; };
  HC.strHash = function (s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  HC.RNG = function (seed) {
    let s = (typeof seed === 'string' ? HC.strHash(seed) : seed) >>> 0 || 1;
    const R = {
      f() { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
      i(n) { return Math.floor(R.f() * n); },
      r(a, b) { return a + Math.floor(R.f() * (b - a + 1)); },
      fr(a, b) { return a + R.f() * (b - a); },
      pick(arr) { return arr[Math.floor(R.f() * arr.length)]; },
      chance(p) { return R.f() < p; },
      shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(R.f() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; },
      w(weights) { let tot = 0; for (const x of weights) tot += x; let r = R.f() * tot; for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return i; } return weights.length - 1; },
      gauss() { return (R.f() + R.f() + R.f() + R.f() - 2) / 0.5774 / 2; }
    };
    return R;
  };
  /* gameplay RNG (non-deterministic) with the same interface */
  HC.rng = HC.RNG((Date.now() ^ (Math.random() * 1e9)) >>> 0);

  /* ---------- small utils ------------------------------------------------ */
  HC.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  HC.lerp = (a, b, t) => a + (b - a) * t;
  HC.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  HC.uid = (function () { let n = 0; return (p) => (p || 'u') + (Date.now() % 1e9).toString(36) + (n++).toString(36); })();
  HC.money = function (n, opt) {
    const neg = n < 0; n = Math.abs(n);
    let s;
    if (opt === 'short' && n >= 1e9) s = (n / 1e9).toFixed(2) + 'B';
    else if (opt === 'short' && n >= 1e6) s = (n / 1e6).toFixed(2) + 'M';
    else if (opt === 'short' && n >= 1e4) s = (n / 1e3).toFixed(1) + 'K';
    else if (opt === 'cents' || (n < 100 && n % 1 !== 0)) s = n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    else s = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-$' : '$') + s;
  };
  HC.pct = (x, d) => (x >= 0 ? '+' : '') + (x * 100).toFixed(d == null ? 1 : d) + '%';
  HC.cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- DOM hyperscript -------------------------------------------
     HC.h('div.card.big#id', {onclick, style:{}, html, ...attrs}, child | [children])
     children: Node | string | number | null | arrays thereof. */
  HC.h = function (sel, attrs, kids) {
    if (attrs != null && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) { kids = attrs; attrs = null; }
    let id = null;
    const hm = sel.match(/#([\w-]+)/); if (hm) { id = hm[1]; sel = sel.replace(hm[0], ''); }
    const parts = sel.split('.');
    const tag = parts[0] || 'div';
    const el = document.createElement(tag);
    if (id) el.id = id;
    if (parts.length > 1) el.className = parts.slice(1).join(' ');
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className += ' ' + v;
      else if (k in el && k !== 'list') { try { el[k] = v; } catch (e) { el.setAttribute(k, v); } }
      else el.setAttribute(k, v);
    }
    const add = (c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    };
    add(kids);
    return el;
  };
  /* turn a canvas (sprite/icon) into a crisp <canvas> element scaled by s */
  HC.icon = function (cv, s, cls) {
    s = s || 2;
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    c.getContext('2d').drawImage(cv, 0, 0);
    c.className = 'px' + (cls ? ' ' + cls : ''); c.style.width = cv.width * s + 'px'; c.style.height = cv.height * s + 'px';
    return c;
  };

  /* ---------- game clock --------------------------------------------------
     state.time.min = total game minutes since Day 0 00:00.
     Calendar: 7-day weeks (day 0 = Monday), 28-day seasons, 112-day years.
     1 real second = HC.time.speed game minutes (default 1). */
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const T = (HC.time = {
    DAYS, DAYS_LONG, SEASONS,
    speed: 1, acc: 0,
    get min() { return HC.state ? HC.state.time.min : 480; },
    get day() { return Math.floor(T.min / 1440); },
    get hour() { return (T.min % 1440) / 60; },
    get dow() { return T.day % 7; },
    get week() { return Math.floor(T.day / 7); },
    get season() { return Math.floor(T.day / 28) % 4; },
    get year() { return 1 + Math.floor(T.day / 112); },
    get weekend() { return T.dow >= 5; },
    get night() { const h = T.hour; return h < 5.5 || h >= 20; },
    dayOf(min) { return Math.floor(min / 1440); },
    clock(min) {
      min = min == null ? T.min : min; const m = Math.floor(min) % 1440; let h = Math.floor(m / 60); const mm = m % 60;
      const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12; if (h === 0) h = 12;
      return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
    },
    date(day, long) {
      day = day == null ? T.day : day;
      const s = SEASONS[Math.floor(day / 28) % 4], d = (day % 28) + 1;
      return (long ? DAYS_LONG : DAYS)[day % 7] + ', ' + s + ' ' + d + (long ? ', Year ' + (1 + Math.floor(day / 112)) : '');
    },
    stamp(min) { min = min == null ? T.min : min; return T.date(Math.floor(min / 1440)) + ' ' + T.clock(min); },
    ago(min) {
      const d = T.min - min; if (d < 60) return Math.max(0, Math.floor(d)) + 'm ago'; if (d < 1440) return Math.floor(d / 60) + 'h ago';
      return Math.floor(d / 1440) + 'd ago';
    },
    /* is current hour within [h0,h1) with wraparound (e.g. 20 -> 4) */
    between(h0, h1, h) { h = h == null ? T.hour : h; return h0 <= h1 ? h >= h0 && h < h1 : h >= h0 || h < h1; },
    /* advance the world clock by whole minutes, firing bus events + system ticks.
       'minute'(min) 'hour'(hourOfDay, day) 'day'(day) 'week'(week) 'season'(season) */
    advance(mins) {
      const st = HC.state.time;
      for (let k = 0; k < mins; k++) {
        st.min++;
        const m = st.min;
        for (let i = 0; i < HC.systems.length; i++) { const s = HC.systems[i]; if (s.tick) { try { s.tick(m); } catch (e) { console.error('[tick:' + s.id + ']', e); } } }
        HC.bus.emit('minute', m);
        if (m % 60 === 0) {
          HC.bus.emit('hour', Math.floor((m % 1440) / 60), Math.floor(m / 1440));
          if (m % 1440 === 0) {
            const d = m / 1440; HC.bus.emit('day', d);
            if (d % 7 === 0) HC.bus.emit('week', d / 7);
            if (d % 28 === 0) HC.bus.emit('season', (d / 28) % 4);
          }
        }
      }
    },
    /* skip time quickly (sleep, work shifts, jail). Emits 'skip'(mins) afterwards. */
    skip(mins) { mins = Math.max(0, Math.round(mins)); T.skipping = true; try { T.advance(mins); } finally { T.skipping = false; } HC.bus.emit('skip', mins); }
  });

  /* ---------- news + notifications (stores live in state) ----------------- */
  HC.news = {
    /* cat: 'economy'|'markets'|'business'|'crime'|'city'|'culture'|'sports'|'realestate'|'weather' */
    post(n) {
      const st = HC.state; if (!st) return;
      const item = Object.assign({ t: st.time.min, cat: 'city', head: '', body: '' }, n);
      st.news.unshift(item); if (st.news.length > 160) st.news.length = 160;
      HC.bus.emit('news', item);
      return item;
    }
  };
  /* HC.notify({app:'bank', title, body, kind:'info'|'good'|'bad'|'money', silent}) */
  HC.notify = function (n) {
    const st = HC.state; if (!st) return;
    const item = Object.assign({ t: st.time.min, app: 'system', title: '', body: '', kind: 'info', read: false }, n);
    st.notifs.unshift(item); if (st.notifs.length > 80) st.notifs.length = 80;
    HC.bus.emit('notify', item);
    return item;
  };

  /* ---------- state lifecycle -------------------------------------------- */
  HC.newState = function (seed) {
    const st = {
      v: HC.VERSION, seed: seed || (Math.random() * 2 ** 31) | 0,
      time: { min: 8 * 60 },
      news: [], notifs: [], flags: {}, stats: {}
    };
    HC.state = st;
    for (const s of HC.systems) if (s.newGame) s.newGame(st);
    for (const s of HC.systems) if (s.onLoad) s.onLoad(st);
    return st;
  };
  HC.loadState = function (st) {
    HC.state = st;
    /* let systems fill in anything a prior version lacked */
    for (const s of HC.systems) if (s.migrate) s.migrate(st);
    for (const s of HC.systems) if (s.onLoad) s.onLoad(st);
    return st;
  };
  HC.stat = function (k, d) { const s = HC.state.stats; s[k] = (s[k] || 0) + (d == null ? 1 : d); return s[k]; };
})();
