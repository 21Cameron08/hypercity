/* HYPERCITY — minigame framework. Jobs, crimes and courses run their hands-on parts through here.

   Define:  HC.minigames.def('orders', { name, help, setup(ctx) })
   Run:     HC.minigames.start('orders', { title, level:1..5, secs:60, ...gameSpecific }, (res) => {})
            res = { score: 0..1, done: true|false (false = player quit early), stats: {...} }

   setup(ctx) builds the game inside ctx.el (a ~720x420 DOM area; use HC.h + css classes, or put a <canvas> in it).
   ctx = {
     el, cfg, level (1..5), rng (HC.RNG), secs,
     timeLeft            seconds remaining (getter)
     score               current 0..1 score (get/set) — shown live as a rating bar
     setScore(v)         clamp + set
     tally(ok)           convenience: counts hits/misses and sets score = hits / max(total, cfg.target||0)
     status(text)        small status line under the title
     onTick(fn(dt))      called every animation frame while running
     onKey(fn(key, ev))  keydown handler (key lower-cased; arrows as 'arrowleft' etc.)
     onEnd(fn)           called once when time runs out or ctx.finish() is called, before the result modal
     finish(score?)      end the game now (optionally forcing a score)
     flash(kind)         'good' | 'bad' border flash feedback
     sfx(name)           play a sound if audio is loaded
     stats               free-form object returned to the caller
   } */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h;
  const MG = (HC.minigames = { defs: {}, active: null });
  MG.def = function (type, def) { def.type = type; MG.defs[type] = def; return def; };
  MG.start = function (type, cfg, cb) {
    const def = MG.defs[type];
    cfg = Object.assign({ level: 1, secs: 60 }, cfg || {});
    if (!def) { console.warn('minigame missing:', type); cb && cb({ score: 0.6, done: true, stats: {} }); return; }
    let score = 0, hits = 0, total = 0, left = cfg.secs, ended = false, raf = 0, last = performance.now();
    const ticks = [], keys = [], ends = [];
    const el = h('div.mg-area');
    const timeBar = h('i'), scoreBar = h('i'), statusEl = h('div.xs.mut', def.help || ''), timeTxt = h('span.num.sm', '');
    const head = h('div.mg-head', [
      h('div.col.grow', { style: { gap: '4px' } }, [statusEl, h('div.row', [h('span.cap', 'Time'), h('div.bar.cy.grow', timeBar), timeTxt])]),
      h('div.col', { style: { gap: '4px', width: '170px' } }, [h('span.cap', 'Performance'), h('div.bar.grow', scoreBar)])
    ]);
    const ctx = {
      el, cfg, level: HC.clamp(cfg.level | 0 || 1, 1, 5), rng: HC.RNG((Math.random() * 1e9) | 0), secs: cfg.secs, stats: {},
      get timeLeft() { return left; },
      get score() { return score; }, set score(v) { ctx.setScore(v); },
      setScore(v) { score = HC.clamp(v, 0, 1); scoreBar.style.width = score * 100 + '%'; },
      tally(ok) { total++; if (ok) hits++; ctx.stats.hits = hits; ctx.stats.total = total; ctx.setScore(hits / Math.max(total, cfg.target || 0, 1)); ctx.flash(ok ? 'good' : 'bad'); ctx.sfx(ok ? 'good' : 'error'); },
      status(t) { statusEl.textContent = t; },
      onTick(fn) { ticks.push(fn); }, onKey(fn) { keys.push(fn); }, onEnd(fn) { ends.push(fn); },
      finish(v) { if (v != null) ctx.setScore(v); end(true); },
      flash(kind) { el.classList.remove('good', 'bad'); void el.offsetWidth; el.classList.add(kind); },
      sfx(n) { if (HC.audio && HC.audio.sfx) HC.audio.sfx(n); }
    };
    const kd = (ev) => {
      if (ended) return; const k = ev.key.toLowerCase();
      if (/^(arrow|w$|a$|s$|d$| |enter|[0-9]$)/.test(k) && !/INPUT|TEXTAREA/.test(ev.target.tagName)) ev.preventDefault();
      for (const f of keys) f(k, ev);
      ev.stopPropagation();
    };
    const modal = HC.ui.modal({
      title: cfg.title || def.name, size: 'xl', closable: false, cls: 'mg', body: [head, el],
      buttons: [{ label: cfg.quitLabel || 'Stop early', cls: 'ghost', keep: true, onClick: () => end(false) }]
    });
    window.addEventListener('keydown', kd, true);
    function end(done) {
      if (ended) return; ended = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd, true);
      for (const f of ends) { try { f(); } catch (e) { console.error(e); } }
      MG.active = null; modal.close();
      cb && cb({ score, done, stats: ctx.stats });
    }
    function frame(now) {
      if (ended) return; const dt = Math.min(0.1, (now - last) / 1000); last = now;
      left -= dt; timeBar.style.width = Math.max(0, left / cfg.secs) * 100 + '%'; timeTxt.textContent = Math.max(0, Math.ceil(left)) + 's';
      for (const f of ticks) { try { f(dt); } catch (e) { console.error(e); } }
      if (left <= 0) { end(true); return; }
      raf = requestAnimationFrame(frame);
    }
    MG.active = { type, ctx, end };
    try { def.setup(ctx); } catch (e) { console.error('[minigame:' + type + ']', e); end(true); return; }
    scoreBar.style.width = score * 100 + '%';
    raf = requestAnimationFrame(frame);
  };
})();
