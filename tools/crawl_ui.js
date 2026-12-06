// Dev check: open every kind of interaction screen and click everything on it, looking for crashes, broken text,
// money that does not add up, buttons that do nothing and screens that leave the game stuck.
// usage: node tools/crawl_ui.js [filter-regex] [--poor] [--night] [--jobs=6] [--max=70] [--all] [--v]
//   --poor   run with an empty wallet (the "cannot afford it" paths)      --night  run at 10pm instead of 1pm
//   --all    every spot in the city instead of a sample of each kind      --v      print review-level notes too
const { chromium } = require('playwright'); const path = require('path');
const args = process.argv.slice(2), flag = (n) => args.includes('--' + n), opt = (n, d) => { const a = args.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const FILTER = args.find((a) => !a.startsWith('--')), POOR = flag('poor'), NIGHT = flag('night'), ALL = flag('all'), JOBS = +opt('jobs', 6), MAX = +opt('max', 70);
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1';

/* runs before the game loads: remember which elements were given a click handler, and collect every error */
const INIT = () => {
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, f, x) { if (t === 'click' && this instanceof Element) this.__ck = 1; return add.call(this, t, f, x); };
  window.__errs = [];
  window.addEventListener('error', (e) => window.__errs.push(String(e.message) + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno));
  window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));
  const ce = console.error; console.error = function () { window.__errs.push('console.error: ' + [...arguments].map((a) => (a && a.stack ? a.message + ' ' + String(a.stack).split('\n')[1] : String(a))).join(' ').slice(0, 260)); ce.apply(console, arguments); };
  try { localStorage.clear(); } catch (e) { /* private mode */ }
};

/* in the page: common setup */
const SETUP = (cfg) => {
  const sp = HC.state.player; HC.debug.weather('clear'); HC.debug.time(cfg.hour); if (HC.police && HC.police.clear) HC.police.clear();
  if (cfg.poor) { sp.cash = 3; const bk = HC.state.bank || {}; for (const k of ['accounts', 'accts']) if (Array.isArray(bk[k])) for (const a of bk[k]) { if (typeof a.bal === 'number') a.bal = 0; if (typeof a.balance === 'number') a.balance = 0; } }
  else sp.cash += 60000;
  window.__mgStart = HC.minigames.start;
  HC.minigames.start = (t, c, cb) => { setTimeout(() => cb && cb({ score: 0.9, done: true, stats: { opened: true, noise: 0.2, started: true } }), 0); };
  window.__toasts = []; const t0 = HC.ui.toast; HC.ui.toast = function (text) { window.__toasts.push(String(text)); return t0.apply(this, arguments); };
  window.__bank = () => { let n = 0; const bk = HC.state.bank || {}; for (const k of ['accounts', 'accts']) if (Array.isArray(bk[k])) for (const a of bk[k]) n += (typeof a.bal === 'number' ? a.bal : a.balance) || 0; return n; };
  window.__closeAll = () => { let n = 0; while (HC.ui.topModal() && n++ < 12) { try { HC.ui.topModal().close(); } catch (e) { break; } } const d = document.querySelector('.npc-dlg button.x'); if (d) d.click(); if (HC.phone && HC.phone.isOpen) HC.phone.hide(); };
};

/* in the page: list the cases worth opening */
const DISCOVER = (o) => {
  const c = HC.world.city, cases = [], seen = {}, cap = (k, n) => { seen[k] = (seen[k] || 0) + 1; return o.all || seen[k] <= n; };
  const limit = { hire: 4, order: 3, table: 3, 'svc|dealer': 3, 'svc|landlord': 2, 'svc|teller': 2, 'svc|banker': 2, 'svc|atm': 2, clock: 2, elevator: 1 };
  const inter = {};
  const scan = (m, bid, f) => { for (const ob of m.objs || []) { if (!ob || ob.x == null) continue; for (const dy of [10, 22]) { const x = ob.x + 8, y = ob.y + dy; for (const fn of HC.interactors) { let r = null; try { r = fn(m, x, y); } catch (e) { cases.push({ kind: 'err', name: 'interactor threw at ' + bid, err: e.message }); } if (r && (r.verb || r.label)) { const k = (r.verb || '') + '|' + String(r.label).replace(/\d+/g, '#'); if (!inter[k]) { inter[k] = 1; cases.push({ kind: 'inter', b: bid, f, x, y, name: 'use:' + k + '@' + bid }); } } } } } };
  for (const B of c.buildings) { const d = B.def;
    try { HC.world.enter(d.id, null, { instant: true }); } catch (e) { cases.push({ kind: 'err', name: 'enter ' + d.id, err: e.message }); continue; }
    const m = HC.world.cur; if (!m || m.outdoor) continue;
    (m.spots || []).forEach((s, i) => { if (s.t === 'exit' || !HC.act[s.t]) return;
      const base = s.t === 'svc' ? 'svc|' + s.svc + (s.kind ? '|' + s.kind : '') + (s.game != null ? '|' + s.game : '') : s.t === 'back' ? 'back|' + s.back : s.t;
      const k = s.shopType ? s.t + '|' + s.shopType : base, n = limit[base] || (s.t === 'shelf' ? 2 : 1);
      if (cap(k, n)) cases.push({ kind: 'spot', b: d.id, i, name: k + '@' + d.id, hours: d.hours || null });
      if (s.t === 'register' && HC.catalog.shopTypes[s.shopType] && HC.catalog.shopTypes[s.shopType].buys && cap('sell|' + s.shopType, 1)) cases.push({ kind: 'spot', b: d.id, i, name: 'sell|' + s.shopType + '@' + d.id, hours: d.hours || null }); });
    scan(m, d.id, null); try { HC.world.exit({ instant: true }); } catch (e) { /* already out */ } }
  const om = HC.world.cur; (om.spots || []).forEach((s, i) => { if (s.t === 'door' || !HC.act[s.t]) return; const k = 'out|' + s.t; if (cap(k, s.t === 'stall' || s.t === 'vendor' ? 2 : 1)) cases.push({ kind: 'out', i, name: k + '#' + i }); });
  for (const a of HC.phone.apps) cases.push({ kind: 'phone', id: a.id, name: 'phone|' + a.id });
  for (const f of ['bed', 'wash', 'tv', 'console', 'pc', 'fridge', 'stove', 'wardrobe', 'seat', 'game', 'music', 'instrument', 'relax', 'gym', 'books', 'coffee', 'display', 'safe']) cases.push({ kind: 'furn', func: f, name: 'home|' + f });
  for (const k of ['inventory', 'talk', 'pause', 'settings', 'help', 'mapView']) cases.push({ kind: k, name: 'ui|' + k });
  return cases;
};

/* in the page: open one case and try every button, each from the same restored starting state */
const CRAWL = async (cs, cfg) => {
  const out = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), P = () => HC.state.player, N = cs.name;
  const note = (type, path, detail) => out.push({ type, path, detail: String(detail).slice(0, 300) });
  const dlg = () => document.querySelector('.npc-dlg');
  const cont = () => { const m = HC.ui.topModal(); return m ? m.el : dlg() || (HC.phone && HC.phone.isOpen ? HC.phone.el : null); };
  const title = () => { const m = HC.ui.topModal(); if (m) { const t = m.el.querySelector('.h2'); return t ? t.textContent : 'modal'; } if (dlg()) return 'talk'; return HC.phone && HC.phone.isOpen ? 'phone:' + (HC.phone.cur ? HC.phone.cur.id + '/' + HC.phone.stackNav.map((n) => n.view).join('/') : 'home') : '-'; };
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && !e.closest('[hidden]'); };
  const SKIP = /new game|delete|erase|quit|main menu|load game|load from|import|save to file|start over|title screen|unstuck/i;
  const labelOf = (e) => { const own = (e.textContent.trim() || e.title || e.getAttribute('aria-label') || e.className || e.tagName).replace(/\s+/g, ' ').slice(0, 70);
    if (own.length > 14) return own; const row = e.closest('.shop-line, .li, .card > div, tr'); if (!row || row === e) return own;      /* "Sell" on six rows is six different buttons */
    const name = row.textContent.replace(/\s+/g, ' ').trim().slice(0, 34); return name && name !== own ? name + ' | ' + own : own; };
  const buttons = () => { const c = cont(); return c ? [...c.querySelectorAll('*')].filter((e) => e.__ck && vis(e)).map((e) => ({ e, label: labelOf(e) })).filter((x) => x.label !== '×' && !/homebar/.test(String(x.e.className)) && !SKIP.test(x.label)) : []; };
  const norm = (l) => l.replace(/\d+/g, '#');
  const clickIn = async (re) => { const b = buttons().filter((x) => re.test(x.label)).sort((x, y) => x.label.length - y.label.length)[0]; if (!b) return false; b.e.click(); await sleep(60); return true; };
  const useSpot = async (pred, res) => { const s = HC.world.cur.spots.find(pred); if (!s) return false; HC.act[s.t](s); await sleep(60); for (const re of res) await clickIn(re); window.__closeAll(); await sleep(30); return true; };
  const viaInter = (x, y, f) => { const sp = P(); for (const fn of HC.interactors) { const r = fn(HC.world.cur, x == null ? sp.x : x, y == null ? sp.y : y); if (r && r.go && (!f || f(r))) return r.go(r); } };

  /* place(): put the player where the screen is opened from. Runs again after every restore. Returns the opener. */
  let talkTo = null;
  const place = () => {
    if (cs.kind === 'spot') { HC.world.enter(cs.b, null, { instant: true }); const s = HC.world.cur.spots[cs.i]; HC.player.teleport(s.x, s.y + 4); return () => HC.act[s.t](s); }
    if (cs.kind === 'out') { if (P().inside) HC.world.exit({ instant: true }); const s = HC.world.cur.spots[cs.i]; HC.player.teleport(s.x, s.y + 6);
      if (s.t === 'fuel') { const v = HC.traffic.spawn('k_merlin', s.x, s.y + 20, { dir: 1 }); v.fuel = 20; HC.traffic.take(v); v.stolen = false; const e = (HC.state.vehicles || []).find((x) => x.uid === v.uid); if (e) e.stolen = false; HC.traffic.enter(v); return () => viaInter(s.x, s.y + 20); }
      return () => HC.act[s.t](s); }
    if (cs.kind === 'inter') { HC.world.enter(cs.b, cs.f, { instant: true }); HC.player.teleport(cs.x, cs.y); return () => viaInter(cs.x, cs.y); }
    if (cs.kind === 'phone') return () => { HC.phone.show(); HC.phone.open(cs.id); };
    if (cs.kind === 'furn') { const RE = HC.realestate; let hm = RE.home(); if (!hm || !hm.id) { RE.rent(RE.listings().find((x) => HC.data.properties[x].baseRent)); hm = RE.home(); }
      HC.world.enter(hm.b, hm.floor, { instant: true }); const m = HC.world.cur, ob = (m.objs || []).find((x) => x.func && !x.wall); if (!ob) return null;
      ob.func = cs.func; const s = HC.world.resolve(ob, 0), x = ob.x + s.w * 8, y = ob.y + s.d * 16; HC.player.teleport(x, y + 2); return () => viaInter(x, y, (r) => r.verb); }
    if (cs.kind === 'inventory') return () => HC.ui.inventory();
    if (cs.kind === 'talk') return () => { if (P().inside) HC.world.exit({ instant: true }); const L = HC.npc.cur.filter((x) => !x.gone && !x.down && !x._cop && x.res); const a = L.find((x) => x.res.id === talkTo) || L[0]; if (!a) return; talkTo = a.res.id; HC.player.teleport(a.x, a.y + 10); return a.onInteract ? a.onInteract(a) : HC.npc.talk(a); };
    return () => HC.ui[cs.kind]();
  };

  let open = null, base = null;
  try {
    open = place(); if (!open) { note('review', N, 'could not set this screen up'); return out; }
    /* prerequisites, so gated screens are reached the way a player reaches them */
    const sp = P();
    if (/^register\|/.test(N)) { const me = HC.world.cur.spots[cs.i]; await useSpot((s) => s.t === 'shelf' && s.shop === me.shop, [/\$\d/, /^Add to basket$/]); }
    if (/svc\|(workout|shower|spar)/.test(N)) await useSpot((s) => s.svc === 'gymdesk', [/^(Weekly|Day) pass/, /^(Pay|Buy|Confirm|Yes|Join)/]);
    if (/svc\|(golf|clubdesk)/.test(N)) sp.cash += 400000;
    if (/svc\|golf/.test(N)) await useSpot((s) => s.svc === 'clubdesk', [/^Join/, /^(Pay|Confirm|Yes|Join)/]);
    if (/svc\|(slots|blackjack|roulette|poker)/.test(N)) await useSpot((s) => s.svc === 'cage', [/^\$500$/, /^Done$/]);
    if (/svc\|class/.test(N)) await useSpot((s) => s.svc === 'enroll', [/^Enrol · \$180$/, /^(Enrol|Pay|Confirm)/]);
    if (/^clock/.test(N)) { const e = HC.jobs.employers().find((x) => x.b === cs.b && !x.floor), j = HC.data.jobs[e.jobs[0]]; HC.jobs.debug.hire(e.key, e.jobs[0]); if (j && j.window) HC.debug.time(j.window[0] + 0.2); }
    if (/^back\||out\|dock|svc\|salvage/.test(N)) { for (const f of ['rumor_fence', 'rumor_chopshop', 'rumor_cardgame', 'rumor_dock', 'rumor_velvet', 'rumor_race']) { HC.state.flags[f] = true; HC.bus.emit('rumor', f, 'x'); } HC.state.under.rep = { velvet: 40, dock: 70, herons: 20 }; (HC.state.rep = HC.state.rep || {}).street = 70; HC.debug.time(22);
      HC.inv.add('nolabel_bay_moonshine_jar', 2, { silent: true }); HC.inv.add('delacroix_pearl_drops', 1, { stolen: true, silent: true }); const v = HC.traffic.vehicles().find((x) => !x.owned && !x.ai && !x.moving && !x.job && x.kind === 'parked'); if (v && /salvage/.test(N)) HC.traffic.take(v); }
    if (/home\|(stove|fridge)/.test(N)) { let n = 0; for (const p of Object.values(HC.data.products)) if (p.cook && n++ < 3) HC.inv.add(p.id, 2, { silent: true }); }
    if (cs.kind === 'inventory') { const PR = HC.data.products, got = {}; for (const p of Object.values(PR)) { const k = p.use ? 'use:' + Object.keys(p.use).sort().join(',') : p.eat ? 'eat' : p.wear ? 'wear:' + p.wear.slot : p.weapon ? 'weapon' : p.cat; if (got[k] || p.furn || Object.keys(got).length >= 19) continue; got[k] = 1; HC.inv.add(p.id, 1, { silent: true }); } }
    if (cs.kind === 'talk' || /svc\|(consign|auction|prizes)|register\|(pawn|thrift|collectibles|watches|jewelry|electronics_vintage|music|bookstore)/.test(N)) { HC.inv.add('delacroix_pearl_drops', 1, { silent: true }); const g = Object.values(HC.data.products).find((p) => p.cat === 'gift'); if (g) HC.inv.add(g.id, 1, { silent: true }); }
    if (/^sell\|/.test(N)) { const got = {}; for (const p of Object.values(HC.data.products)) { if (got[p.cat] || p.furn || p.contraband || p.price < 15) continue; got[p.cat] = 1; HC.inv.add(p.id, 1, { silent: true, cond: 80 }); } HC.inv.add('delacroix_pearl_drops', 1, { stolen: true, silent: true }); }
    window.__closeAll(); await sleep(40);
    base = JSON.stringify(HC.state);
  } catch (e) { note('CRASH', N, 'setting up: ' + e.message + ' ' + String(e.stack || '').split('\n')[1]); return out; }

  const restore = async () => { window.__closeAll(); HC.player.sleeping = false; HC.player.frozen = false; HC.player.busy = 0; HC.game.load(JSON.parse(base)); await sleep(20); window.__closeAll(); open = place(); window.__toasts.length = 0; };
  const count = (l) => (l || []).reduce((n, i) => n + (i.q || 1), 0);
  const DROP = { tx: 1, cash: 1, stats: 1, savedAt: 1, nw: 1, weeks: 1, bal: 1, balance: 1, accounts: 1 };   /* bookkeeping that every payment touches */
  const snap = () => { const sp = P(), c = cont(); let len = 0, fp = 0; try { len = JSON.stringify(HC.state).length; const body = JSON.stringify(HC.state, (k, v) => (DROP[k] ? undefined : v)); for (let i = 0; i < body.length; i++) fp = (fp * 31 + body.charCodeAt(i)) | 0; } catch (e) { len = -1; } return { fp, cash: sp.cash, bank: window.__bank(), items: count(sp.inv) + count(sp.storage) + count(sp.locker), needs: JSON.stringify(sp.needs), worn: JSON.stringify(sp.worn), t: HC.time.min, title: title(), text: c ? c.textContent : '', depth: document.querySelectorAll('.modal, .modal-wrap, .overlay').length, toasts: window.__toasts.length, len, where: JSON.stringify(sp.inside) + (sp.veh || '') + (sp.x | 0) + ',' + (sp.y | 0), inputs: c ? [...c.querySelectorAll('input, select')].map((e) => e.value + (e.checked ? '1' : '0')).join('|') : '' }; };
  const BAD = /\bundefined\b|\bNaN\b|\[object |\bnull\b|\$Infinity|Infinity%|\$-\d|\$\s*\.\s|function \(|=>/;
  const check = (path) => { const sp = P(); if (!Number.isFinite(sp.cash) || sp.cash < -0.005) note('MONEY', path, 'cash is ' + sp.cash); const bk = window.__bank(); if (!Number.isFinite(bk)) note('MONEY', path, 'bank total is ' + bk); for (const k in sp.needs) if (!Number.isFinite(sp.needs[k])) note('STATE', path, 'need ' + k + ' is ' + sp.needs[k]); for (const it of sp.inv.concat(sp.storage || [])) { if (!(it.q > 0)) note('STATE', path, 'item ' + it.id + ' has quantity ' + it.q); if (!HC.inv.product(it.id)) note('STATE', path, 'unknown item ' + it.id); } for (const v of HC.state.vehicles || []) if (!HC.data.vehicles[v.model]) note('STATE', path, 'unknown vehicle ' + v.model); };
  const scanText = (path, a) => { const c = cont(); if (c) { const tx = c.innerText || c.textContent, m = tx.match(BAD); if (m) note('TEXT', path, '"' + tx.slice(Math.max(0, m.index - 50), m.index + 40).replace(/\s+/g, ' ') + '"'); } for (const t of window.__toasts.slice(a)) { if (BAD.test(t)) note('TEXT', path, 'toast "' + t + '"'); if (/[+−-]\$0(\.00)?(?![\d.,])/.test(t)) note('MONEY', path, 'zero amount in toast "' + t + '"'); } };
  const doOpen = async (path) => { const e0 = window.__errs.length; try { open(); } catch (e) { note('CRASH', path, 'opening: ' + e.message + ' ' + String(e.stack || '').split('\n')[1]); return false; } await sleep(50); for (const e of window.__errs.slice(e0)) note('CRASH', path, 'opening: ' + e); return true; };

  /* first open: is there a screen at all? */
  window.__toasts.length = 0;
  if (!(await doOpen(N))) return out; scanText(N, 0); check(N);
  if (!cont()) { out.push({ type: 'info', path: N, detail: 'no screen: ' + (HC.player.sleeping ? 'asleep (sleeping has no menu)' : window.__toasts.slice(-1)[0] || 'nothing happened') }); if (!window.__toasts.length && !HC.player.sleeping) note('review', N, 'interaction did nothing at all'); return out; }
  const seen = new Set(), queue = []; let clicks = 0, moved = 0, priced = 0;
  const enqueue = (path) => { const tt = title(); for (const b of buttons()) { const k = tt + ' > ' + norm(b.label); if (seen.has(k)) continue; seen.add(k); queue.push(path.concat([b.label])); } };
  enqueue([]);
  const budget = /^shelf\|/.test(N) ? Math.min(cfg.max, 25) : cfg.max;      /* shelves are long lists of the same button */
  while (queue.length && clicks < budget) {
    const path = queue.shift(); await restore(); if (!(await doOpen(N))) break;
    let ok = true; for (const l of path.slice(0, -1)) { const b = buttons().find((x) => x.label === l) || buttons().find((x) => norm(x.label) === norm(l)); if (!b) { ok = false; break; } try { b.e.click(); } catch (e) { ok = false; break; } await sleep(45); }
    const last = path[path.length - 1], pick = ok && (buttons().find((x) => x.label === last) || buttons().find((x) => norm(x.label) === norm(last)));
    if (!pick) continue;                                    /* the path no longer leads there; another route will */
    const where = N + ' :: ' + path.slice(0, -1).map((l) => l.slice(0, 24)).concat([title() + ' > ' + last]).join(' › '); clicks++;
    const rowEl = pick.e.closest('.shop-line, .li'), rowTxt = rowEl && rowEl !== pick.e ? rowEl.textContent : '';
    const a = snap(), e0 = window.__errs.length; let exc = null;
    try { pick.e.click(); } catch (e) { exc = e; }
    await sleep(55);
    if (exc) note('CRASH', where, exc.message + ' ' + String(exc.stack || '').split('\n')[1]);
    for (const e of window.__errs.slice(e0)) note('CRASH', where, e);
    const b = snap(); scanText(where, a.toasts); check(where);
    const dAll = b.cash - a.cash + (b.bank - a.bank), dItems = b.items - a.items, toasts = window.__toasts.slice(a.toasts).join(' / ');
    let amt = (last.match(/\$[\d,]+(\.\d+)?/g) || []).map((x) => +x.replace(/[$,]/g, ''));
    if (!amt.length && /(^| \| )(sell|buy|pay|order|take|accept|sell all|buy now)\b/i.test(last)) amt = (rowTxt.match(/\$[\d,]+(\.\d+)?/g) || []).map((x) => +x.replace(/[$,]/g, ''));
    if (Math.abs(dAll) > 0.005) { moved++; if (amt.length === 1 && amt[0] > 0) priced++; note('money', where, (dAll > 0 ? '+' : '') + dAll.toFixed(2) + ' · items ' + (dItems > 0 ? '+' : '') + dItems + (toasts ? ' · ' + toasts : '')); }
    if (cfg.poor && dItems > 0 && dAll > -0.005) note('review', where, 'broke, but gained ' + dItems + ' item(s) without paying' + (toasts ? ' · ' + toasts : ''));
    if (cfg.poor && dAll > -0.005 && a.needs !== b.needs && b.t === a.t && dItems === 0) note('review', where, 'broke, but needs changed without paying or time passing' + (toasts ? ' · ' + toasts : ''));
    if (amt.length === 1 && amt[0] > 0 && Math.abs(dAll) > 0.005 && (Math.abs(dAll) > amt[0] * 1.6 + 1 || Math.abs(dAll) < amt[0] * 0.4)) note('review', where, 'button shows $' + amt[0] + ' but money moved by ' + dAll.toFixed(2) + (toasts ? ' · ' + toasts : ''));
    if (dItems < 0 && dAll <= 0.005 && a.needs === b.needs && a.worn === b.worn) note('review', where, 'lost ' + -dItems + ' item(s) for nothing' + (toasts ? ' · ' + toasts : ''));
    if (dItems > 0 && Math.abs(dAll) < 0.005 && amt.length && amt[0] > 0) note('review', where, 'gained an item priced $' + amt[0] + ' without paying' + (toasts ? ' · ' + toasts : ''));
    if (dAll < -0.005 && a.fp === b.fp) note('review', where, 'paid ' + (-dAll).toFixed(2) + ' and nothing else in the game changed' + (toasts ? ' · ' + toasts : ''));
    if (dAll > 0.005 && a.fp === b.fp) note('review', where, 'received ' + dAll.toFixed(2) + ' and nothing else in the game changed' + (toasts ? ' · ' + toasts : ''));
    if (a.text === b.text && a.depth === b.depth && a.toasts === b.toasts && a.len === b.len && a.where === b.where && a.title === b.title && a.inputs === b.inputs && a.t === b.t) note('dead', where, 'click changed nothing');
    if (cfg.trace) note('trace', where, 'money ' + dAll.toFixed(2) + ' · items ' + dItems + ' · -> ' + title() + (toasts ? ' · ' + toasts : ''));
    if (path.length < cfg.depth) enqueue(path);
    window.__closeAll(); await sleep(25);
    if (HC.ui.topModal()) note('STUCK', where, 'a screen will not close: ' + title());
    else if (HC.ui.blockCount !== 0 || HC.ui.pauseCount !== 0) { note('STUCK', where, 'after closing everything the game is still blocked (block ' + HC.ui.blockCount + ', pause ' + HC.ui.pauseCount + ')'); HC.ui.blockCount = 0; HC.ui.pauseCount = 0; }
  }
  out.push({ type: 'info', path: N, detail: clicks + ' clicks' + (queue.length ? ' (' + queue.length + ' more buttons not reached)' : ''), moved, priced, left: queue.length });
  return out;
};

/* in the page: play one real minigame with random input and make sure it runs, scores and ends cleanly */
const MGTEST = async (job) => {
  const out = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), note = (type, path, detail) => out.push({ type, path, detail: String(detail).slice(0, 300) });
  const BAD = /\bundefined\b|\bNaN\b|\[object |\bnull\b|function \(/, KEYS = [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', '1', '2', '3', '4', 'e', 'q'];
  for (const lv of [1, 3, 5]) for (const mode of ['play', 'idle', 'quit']) {
    const path = 'minigame|' + job.type + ' level ' + lv + ' (' + mode + ')', e0 = window.__errs.length; let res = null;
    try { window.__mgStart.call(HC.minigames, job.type, { level: lv, secs: mode === 'idle' ? 2.5 : 4, title: 'Test' }, (r) => { res = r; }); } catch (e) { note('CRASH', path, 'starting: ' + e.message + ' ' + String(e.stack || '').split('\n')[1]); continue; }
    const t0 = performance.now(); let scanned = false;
    while (!res && performance.now() - t0 < 9000) {
      await sleep(40); const m = HC.ui.topModal(); if (!m) continue; const area = m.el.querySelector('.mg-area') || m.el;
      if (!scanned && performance.now() - t0 > 300) { scanned = true; const tx = m.el.innerText || ''; const b = tx.match(BAD); if (b) note('TEXT', path, '"' + tx.slice(Math.max(0, b.index - 50), b.index + 40).replace(/\s+/g, ' ') + '"'); }
      if (mode === 'quit' && performance.now() - t0 > 700) { const q = [...m.el.querySelectorAll('button')].find((x) => /Stop early|Walk away|Abort|Give up|Quit/.test(x.textContent)); if (q) q.click(); continue; }
      if (mode !== 'play') continue;
      const k = KEYS[(Math.random() * KEYS.length) | 0]; window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
      const els = [...area.querySelectorAll('*')].filter((x) => x.__ck || x.tagName === 'BUTTON' || x.tagName === 'CANVAS' || x.tagName === 'INPUT'); const el = els[(Math.random() * els.length) | 0];
      if (el) { const r = el.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + Math.random() * r.width, clientY: r.top + Math.random() * r.height, button: 0 }; for (const t of ['mousemove', 'mousedown', 'mouseup', 'click']) { try { el.dispatchEvent(new MouseEvent(t, o)); } catch (e) { note('CRASH', path, t + ': ' + e.message); } } if (el.tagName === 'INPUT' && el.type !== 'range') { el.value = String((Math.random() * 100) | 0); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } }
    }
    for (const e of window.__errs.slice(e0)) note('CRASH', path, e);
    if (!res) { note('STUCK', path, 'never finished'); if (HC.minigames.active) try { HC.minigames.active.end(false); } catch (e) { /* gone */ } }
    else { if (!Number.isFinite(res.score) || res.score < 0 || res.score > 1) note('STATE', path, 'score is ' + res.score); if (mode === 'quit' && res.done) note('review', path, 'stopping early was reported as finished'); }
    await sleep(60); window.__closeAll(); await sleep(40);
    if (HC.ui.topModal()) note('STUCK', path, 'a screen will not close after the game');
    else if (HC.ui.blockCount !== 0 || HC.ui.pauseCount !== 0) { note('STUCK', path, 'game left blocked after the minigame (block ' + HC.ui.blockCount + ', pause ' + HC.ui.pauseCount + ')'); HC.ui.blockCount = 0; HC.ui.pauseCount = 0; }
    out.push({ type: 'info', path, detail: '1 clicks', score: res ? res.score : null });
  }
  return out;
};

(async () => {
  const br = await chromium.launch();
  const fresh = async () => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); await p.addInitScript(INIT); await p.goto(URL); await p.waitForTimeout(1300); return p; };
  const cfg = { hour: NIGHT ? 22 : 13, poor: POOR, max: MAX, depth: +opt('depth', 4), trace: flag('trace') };
  const p0 = await fresh(); let cases = flag('mg') ? (await p0.evaluate(() => Object.keys(HC.minigames.defs))).map((t) => ({ kind: 'mg', type: t, name: 'minigame|' + t })) : await p0.evaluate(DISCOVER, { all: ALL }); await p0.close();
  const errs = cases.filter((c) => c.kind === 'err'); cases = cases.filter((c) => c.kind !== 'err' && (!FILTER || new RegExp(FILTER).test(c.name)));
  if (NIGHT) cases = cases.filter((c) => c.kind !== 'spot' || !c.hours || !(c.hours[0] <= 13 && 13 < c.hours[1]));
  console.log('cases: ' + cases.length + (POOR ? ' (empty wallet)' : '') + (NIGHT ? ' (10pm)' : ''));
  const all = [], q = cases.slice(); let done = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => {
    while (q.length) { const cs = q.shift(); let r; const p = await fresh();
      try { await p.evaluate(SETUP, cfg); await p.evaluate('window.__crawl = ' + (cs.kind === 'mg' ? MGTEST : CRAWL).toString()); r = await Promise.race([p.evaluate((x) => window.__crawl(x[0], x[1]), [cs, cfg]).catch((e) => [{ type: 'CRASH', path: cs.name, detail: 'crawler: ' + e.message.split('\n')[0] }]), new Promise((res) => setTimeout(() => res([{ type: 'STUCK', path: cs.name, detail: 'page stopped responding (90s)' }]), 90000))]); }
      catch (e) { r = [{ type: 'CRASH', path: cs.name, detail: 'harness: ' + e.message.split('\n')[0] }]; }
      all.push(...r); await p.close().catch(() => {}); if (++done % 25 === 0) console.error('  ' + done + '/' + cases.length); }
  }));
  if (flag('trace')) for (const f of all) if (f.type === 'trace') console.log('  ' + f.path + '\n      ' + f.detail);
  const sev = ['CRASH', 'MONEY', 'STATE', 'TEXT', 'STUCK', 'review', 'dead'], by = {};
  for (const e of errs) (by.CRASH = by.CRASH || []).push({ path: e.name, detail: e.err });
  if (flag('money')) { console.log('MONEY MOVES:'); for (const f of all) if (f.type === 'money') console.log('  ' + f.path + '\n      ' + f.detail); }
  for (const f of all) if (f.type !== 'info' && f.type !== 'trace' && f.type !== 'money') (by[f.type] = by[f.type] || []).push(f);
  const info = all.filter((f) => f.type === 'info'), clicks = info.reduce((n, f) => n + (+(/^(\d+) clicks/.exec(f.detail) || [0, 0])[1]), 0);
  console.log('clicks that moved money: ' + info.reduce((n, f) => n + (f.moved || 0), 0) + ' · of those, on a button showing one price: ' + info.reduce((n, f) => n + (f.priced || 0), 0));
  if (flag('left')) for (const f of info.filter((x) => x.left).sort((x, y) => y.left - x.left)) console.log('  not reached: ' + f.left + '  ' + f.path);
  console.log('buttons seen but not reached within the click budget: ' + info.reduce((n, f) => n + (f.left || 0), 0));
  console.log('screens opened: ' + info.filter((f) => /clicks/.test(f.detail)).length + ' · clicks: ' + clicks + ' · no screen: ' + info.filter((f) => /^no screen/.test(f.detail)).length);
  for (const t of sev) { const l = by[t] || []; if (!l.length) continue; if ((t === 'dead' || t === 'review') && !flag('v') && !flag(t)) { console.log(t.toUpperCase() + ': ' + l.length + ' (pass --v to list)'); continue; }
    const uniq = {}; for (const f of l) { const k = f.detail.replace(/\d+/g, '#').slice(0, 90) + '|' + f.path.split(' :: ')[0].replace(/@.*/, ''); (uniq[k] = uniq[k] || { f, n: 0 }).n++; }
    console.log('\n' + t.toUpperCase() + ': ' + l.length + ' (' + Object.keys(uniq).length + ' distinct)'); for (const k in uniq) console.log('  ' + uniq[k].f.path + '\n      ' + uniq[k].f.detail + (uniq[k].n > 1 ? '  ×' + uniq[k].n : '')); }
  if (flag('noscreen')) for (const f of info.filter((f) => /^no screen/.test(f.detail))) console.log('  ' + f.path + ' — ' + f.detail);
  const hard = ['CRASH', 'MONEY', 'STATE', 'TEXT', 'STUCK'].reduce((n, t) => n + (by[t] || []).length, 0);
  console.log('\n' + (hard ? hard + ' problem(s) found' : 'no problems found'));
  await br.close(); process.exit(hard ? 1 : 0);
})();
