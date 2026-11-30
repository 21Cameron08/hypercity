/* HYPERCITY — messaging, contacts, the Loop social network and the shared calendar.

   HC.msg       send(from, text, {choices:[{id,label}], onChoice:'handler', data, app, silent, name, look, role})
                later(mins, from, text, opts)   reply(threadKey, text)   unread()   threads()   thread(key)   read(key)
                template(poolKey, vars) -> filled line from HC.data.msgText      handlers.<name> = fn(choiceId, msg, thread)
                `from` is an npc id (resolved through HC.npc.get / HC.contacts) or a plain sender name.
   HC.contacts  add({id, name, role, look, npc, phone, b, note}) -> contact    get(id)    list()    note(id, text)    remove(id)
   HC.social    post({handle, name, text, look, npc, promo, likes})   playerPost(text)   like(uid)   feed()   clout()
   HC.calendar  providers: [fn(day0, day1) -> [{day, min?, title, sub, kind, app?}]]     items(days) -> merged + sorted

   State: state.msgs {threads, queue}, state.contacts {id: contact}, state.social {posts, followers, handle, pend}.
   Everything stored is plain JSON; quick-reply handlers are looked up by name at reply time.                         */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;
  const T = () => HC.text;
  const S = () => HC.state;
  const rnd = () => HC.rng;
  const safe = (fn, d) => { try { const v = fn(); return v == null ? d : v; } catch (e) { return d; } };

  /* ====================================================================== contacts */
  const C = (HC.contacts = {});
  C.get = (id) => (S() && S().contacts ? S().contacts[id] || null : null);
  C.list = function () { const c = S().contacts; return Object.keys(c).map((k) => c[k]).sort((a, b) => (a.name < b.name ? -1 : 1)); };
  C.add = function (o) {
    if (!o || !o.name) return null; const all = S().contacts, id = o.id || 'c:' + T().slug(o.name);
    const ex = all[id];
    if (ex) { for (const k of ['role', 'look', 'npc', 'phone', 'b', 'biz']) if (o[k] != null) ex[k] = o[k]; if (o.note) C.note(id, o.note); return ex; }
    const c = (all[id] = { id, name: o.name, role: o.role || '', look: o.look || null, npc: o.npc || null, phone: o.phone || fakePhone(id), b: o.b || null, biz: !!o.biz, met: HC.time.min, notes: [] });
    if (o.note) C.note(id, o.note);
    HC.bus.emit('contact', c);
    return c;
  };
  C.note = function (id, text) { const c = C.get(id); if (!c || !text) return; if (c.notes.some((n) => n.text === text)) return; c.notes.unshift({ t: HC.time.min, text }); if (c.notes.length > 8) c.notes.length = 8; };
  C.remove = function (id) { delete S().contacts[id]; };
  function fakePhone(id) { const h = HC.strHash(String(id)); return '555-' + String(1000 + (h % 9000)).slice(0, 4); }

  /* resolve a sender into {key, name, look, npc, role} */
  function who(from, o) {
    o = o || {};
    if (from && typeof from === 'object') return { key: from.id || 's:' + T().slug(from.name), name: from.name, look: from.look || null, npc: from.npc || null, role: from.role || '' };
    const id = String(from);
    const n = HC.npc && HC.npc.get ? safe(() => HC.npc.get(id), null) : null;
    if (n && n.name) return { key: 'n:' + (n.id != null ? n.id : id), name: n.name, look: n.look || null, npc: n.id != null ? n.id : id, role: n.role || n.job || '' };
    const c = C.get(id) || C.get('c:' + T().slug(id));
    if (c) return { key: c.npc != null ? 'n:' + c.npc : c.id, name: c.name, look: c.look, npc: c.npc, role: c.role };
    return { key: 's:' + T().slug(o.name || id), name: o.name || id, look: o.look || null, npc: null, role: o.role || '' };
  }

  /* ====================================================================== messages */
  const M = (HC.msg = { handlers: {} });
  const MS = () => S().msgs;
  M.threads = function () { const t = MS().threads; return Object.keys(t).map((k) => t[k]).sort((a, b) => b.last - a.last); };
  M.thread = (key) => MS().threads[key] || null;
  M.unread = function () { let n = 0; const t = MS().threads; for (const k in t) n += t[k].unread || 0; return n; };
  M.read = function (key) { const t = M.thread(key); if (t && t.unread) { t.unread = 0; HC.bus.emit('msgRead', key); } };
  M.template = function (poolKey, vars) { return T().pick('msg.' + poolKey, vars); };
  M.send = function (from, text, o) {
    if (!S() || !text) return null; o = o || {};
    const w = who(from, o), ths = MS().threads;
    const th = ths[w.key] || (ths[w.key] = { key: w.key, name: w.name, look: w.look, npc: w.npc, role: w.role, msgs: [], unread: 0, last: 0, noReply: !!o.noReply });
    if (w.look && !th.look) th.look = w.look; if (o.noReply) th.noReply = true;
    const m = { id: HC.uid('m'), t: HC.time.min, me: 0, text: String(text) };
    if (o.choices && o.choices.length) { m.choices = o.choices.map((c) => ({ id: c.id, label: c.label })); m.onChoice = o.onChoice || null; }
    if (o.data !== undefined) m.data = o.data;
    if (o.app) m.app = o.app;
    th.msgs.push(m); if (th.msgs.length > 60) th.msgs.splice(0, th.msgs.length - 60);
    th.last = m.t; th.unread = (th.unread || 0) + 1;
    if (!o.silent) HC.notify({ app: 'messages', title: th.name, body: m.text.length > 90 ? m.text.slice(0, 88) + '…' : m.text, kind: 'info', thread: th.key });
    HC.bus.emit('msg', m, th);
    return m;
  };
  /* deliver later (survives saves): M.later(90, 'Starlite Motor Inn', 'text', opts) */
  M.later = function (mins, from, text, o) { MS().queue.push({ at: HC.time.min + Math.max(1, Math.round(mins)), from, text, o: o || null }); };
  /* the player types (or taps) a reply */
  M.reply = function (key, text) {
    const th = M.thread(key); if (!th || !text) return null;
    const m = { id: HC.uid('m'), t: HC.time.min, me: 1, text: String(text).slice(0, 240) };
    th.msgs.push(m); th.last = m.t; th.unread = 0;
    HC.bus.emit('msgReply', key, m.text, th);
    autoReply(th, m.text);
    return m;
  };
  /* tap a quick reply on message `id` */
  M.choose = function (key, id, choiceId) {
    const th = M.thread(key); if (!th) return; const m = th.msgs.find((x) => x.id === id); if (!m || m.done || !m.choices) return;
    const ch = m.choices.find((c) => c.id === choiceId); if (!ch) return;
    m.done = choiceId;
    th.msgs.push({ id: HC.uid('m'), t: HC.time.min, me: 1, text: ch.label }); th.last = HC.time.min; th.unread = 0;
    const fn = m.onChoice && M.handlers[m.onChoice];
    if (fn) { try { fn(choiceId, m, th); } catch (e) { console.error('[msg handler ' + m.onChoice + ']', e); } }
    HC.bus.emit('msgChoice', key, choiceId, m);
  };
  const SPAM_BACK = ['Thank you for confirm! Agent will contact you in 1-2 business eternity.', 'STOP received. You are now subscribed to STOP updates.', 'ERROR 404: prince not found. Please resend bank PIN.', 'We value your reply. Your call is 4,812th in the queue.'];
  const FRIEND_BACK = ['Ha. Okay.', 'Noted. Talk soon.', 'Good. See you around.', 'You always say that.', 'Sure, sure. Text me when you are free.', 'Fair enough.'];
  const BIZ_BACK = ['This number is not monitored. Please visit us in person.', 'Automated line. Replies are not read.'];
  function autoReply(th, text) {
    if (th.key === 's:unknown-number') { M.later(4 + rnd().i(20), 'Unknown number', rnd().pick(SPAM_BACK), { silent: false }); return; }
    if (th.npc != null) {
      /* let the people system answer if it wants to; otherwise a short line so threads never feel dead */
      if (HC.npc && HC.npc.onMessage && safe(() => HC.npc.onMessage(th.npc, text), false)) return;
      if (rnd().chance(0.7)) M.later(3 + rnd().i(25), th.npc, rnd().pick(FRIEND_BACK));
      return;
    }
    const c = C.get(th.key); if (th.noReply || (c && c.biz)) { const last = th.msgs[th.msgs.length - 3]; if (!last || BIZ_BACK.indexOf(last.text) < 0) M.later(1, { id: th.key, name: th.name }, rnd().pick(BIZ_BACK), { silent: true }); }
  }
  M.handlers.dismiss = function () {};
  M.handlers.openApp = function (choiceId, m) { if (choiceId !== 'no' && m.data && m.data.app && HC.phone) HC.phone.open(m.data.app, m.data.params || null); };

  /* ====================================================================== Loop (social) */
  const L = (HC.social = {});
  const SO = () => S().social;
  const DNAMES = () => Object.keys(D.districts).map((k) => D.districts[k].name);
  function person() {
    const got = HC.npc && HC.npc.sample ? safe(() => HC.npc.sample(1), null) : null;
    if (got && got[0] && got[0].name) return { name: got[0].name, look: got[0].look || null, npc: got[0].id };
    const n = T().name(); return { name: n.full, look: null, npc: null };
  }
  L.post = function (o) {
    if (!S() || !o || !o.text) return null; const so = SO();
    const name = o.name || 'Someone', p = { uid: HC.uid('p'), t: HC.time.min, handle: o.handle || T().handle(name), name, text: String(o.text), likes: o.likes == null ? rnd().i(40) : o.likes, liked: 0 };
    if (o.look) p.look = o.look; if (o.npc != null) p.npc = o.npc; if (o.promo) p.promo = o.promo; if (o.me) p.me = 1; if (o.city) p.city = 1; if (o.about) p.about = 1;
    so.posts.unshift(p);
    if (so.posts.length > 120) { /* drop the oldest post that is not the player's own (they keep their last 20) */ let mine = 0; for (let i = so.posts.length - 1; i >= 0 && so.posts.length > 120; i--) { const q = so.posts[i]; if (q.me && ++mine <= 20) continue; so.posts.splice(i, 1); } }
    HC.bus.emit('loop', p);
    return p;
  };
  L.feed = () => SO().posts;
  L.like = function (uid) { const p = SO().posts.find((x) => x.uid === uid); if (!p) return; p.liked = p.liked ? 0 : 1; p.likes += p.liked ? 1 : -1; };
  const REPLIES = ['big if true', 'this is the most {city} thing I have read today', 'who asked. (I did. More please.)', 'saving this', 'respect', 'ok but where', 'felt that', 'the Verity provides', 'posting through it, I see', 'you and me both', 'ratio incoming', 'legend behaviour'];
  L.playerPost = function (text) {
    text = String(text || '').trim().slice(0, 180); if (!text) return null;
    const so = SO(), p = L.post({ name: S().player.name, handle: so.handle, text, likes: 0, me: 1 });
    /* reactions arrive over the next couple of hours */
    const n = Math.min(4, Math.floor(Math.log10(so.followers + 10)) + (rnd().chance(0.5) ? 1 : 0));
    for (let i = 0; i < n; i++) so.pend.push({ at: HC.time.min + 8 + rnd().i(140), uid: p.uid, k: i === 0 || rnd().chance(0.6) ? 'like' : 'reply' });
    so.followers += rnd().chance(0.35) ? 1 : 0;
    HC.stat('posts');
    return p;
  };
  const CLOUT = [[0, 'Nobody yet'], [25, 'Local'], [120, 'Familiar face'], [600, 'Neighbourhood name'], [3000, 'Scene regular'], [15000, 'City personality'], [80000, 'Verity famous'], [400000, 'Household name']];
  L.clout = function () { const f = SO().followers; let t = CLOUT[0][1]; for (const c of CLOUT) if (f >= c[0]) t = c[1]; return t; };
  /* branded handle + display name for a promo pool slug */
  let brandBySlug = null;
  function brandFor(slug) {
    if (!brandBySlug) { brandBySlug = {}; const add = (n) => { if (n) brandBySlug[T().slug(n)] = n; }; for (const k in D.brands || {}) add(D.brands[k].name); for (const c of D.corps || []) add(c.name); for (const b of D.banks || []) { add(b.name); add(b.short); } for (const g in D.canon || {}) for (const n of D.canon[g]) add(n); }
    return brandBySlug[slug] || slug.charAt(0).toUpperCase() + slug.slice(1);
  }
  function promoKeys() { return Object.keys(D.socialText || {}).filter((k) => k.indexOf('promo.') === 0); }
  function topicNow() {
    const h = HC.time.hour, k = HC.env.kind, w = [];
    const add = (t, n) => w.push([t, n]);
    add('brag', 2); add('crush', 1.2); add('breakup', 0.6); add('job_new', 0.8); add('car_new', 0.5);
    add('complain_rent', HC.time.dow >= 5 || HC.time.dow === 0 ? 3 : 0.8);
    add('commute', (h >= 6.5 && h < 9.5) || (h >= 16.5 && h < 19) ? 5 : 0.3);
    add('foodpic', (h >= 11.5 && h < 14) || (h >= 18 && h < 21) ? 4 : 0.6);
    add('nightout', h >= 21 || h < 3 ? 5 : 0.2);
    add('gym', h >= 5 && h < 9 ? 3 : 0.6);
    add('weather', k !== 'clear' && k !== 'cloudy' ? 4 : 0.8);
    add('job_lost', 0.4 + (HC.econ && HC.econ.unemployment > 0.07 ? 2 : 0));
    add('city_account', 1.6); add('promo', 2.6);
    return w[rnd().w(w.map((x) => x[1]))][0];
  }
  function ambientPost(topic) {
    topic = topic || topicNow();
    const vars = { district: rnd().pick(DNAMES()), weather: (HC.weather ? HC.weather.name() : 'weather').toLowerCase() };
    if (topic === 'promo') {
      const keys = promoKeys(); if (!keys.length) return null; const key = rnd().pick(keys), slug = key.slice(6), name = brandFor(slug);
      const ptext = T().pick('social.' + key, vars); if (!ptext || recent(ptext)) return null; return L.post({ name, handle: '@' + slug, text: ptext, promo: slug, likes: 40 + rnd().i(900) });
    }
    if (topic === 'city_account') {
      let text = T().pick('social.city_account', vars); if (!text) return null; { const bare = text.replace(/^@\w+:\s*/, ''); if (recent(bare)) return null; }
      let handle = '@PortVerity', name = 'City of Port Verity'; const m = /^(@\w+):\s*/.exec(text);
      if (m) { handle = m[1]; text = text.slice(m[0].length); name = handle.slice(1).replace(/([a-z])([A-Z])/g, '$1 $2'); }
      return L.post({ name, handle, text, city: 1, likes: 5 + rnd().i(120) });
    }
    let text = '';
    for (let tries = 0; tries < 4; tries++) { text = T().pick('social.' + topic, vars); if (!text || !recent(text)) break; text = ''; }
    if (!text) return null;
    const p = person(); return L.post({ name: p.name, look: p.look, npc: p.npc, text });
  }
  function recent(text) { const ps = SO().posts; for (let i = 0; i < ps.length; i++) if (ps[i].text === text) return true; return false; }
  L.ambient = ambientPost;
  function aboutPlayer(good, vars) {
    const text = T().pick('social.player_mention.' + (good ? 'good' : 'bad'), vars); if (!text) return;
    const p = person(); L.post({ name: p.name, look: p.look, npc: p.npc, text, about: 1, likes: 3 + rnd().i(60) });
  }

  /* ====================================================================== calendar */
  const K = (HC.calendar = { providers: [] });
  K.items = function (days) {
    const d0 = HC.time.day, d1 = d0 + (days || 7) - 1, out = [];
    for (const f of K.providers) { let r = null; try { r = f(d0, d1); } catch (e) { r = null; } if (r) for (const it of r) if (it && it.day >= d0 && it.day <= d1 && it.title) out.push(it); }
    out.sort((a, b) => a.day - b.day || (a.min == null ? -1 : a.min) - (b.min == null ? -1 : b.min));
    return out;
  };
  /* built-in providers */
  K.providers.push(function bills() {
    if (!HC.bank || !HC.bank.upcoming) return null;
    return HC.bank.upcoming().map((u) => ({ day: u.day, title: u.label, sub: (u.income ? 'Income ' : 'Due ') + HC.money(u.amount) + (u.sub ? ' · ' + u.sub : ''), kind: u.income ? 'income' : 'bill', app: 'finance' }));
  });
  K.providers.push(function market(d0, d1) {
    if (!HC.market || !HC.market.calendar) return null;
    const pos = safe(() => HC.state.market.pos, {}) || {}, watch = safe(() => HC.state.market.watch, []) || [];
    const out = [];
    for (const e of HC.market.calendar()) {
      if (e.day < d0 || e.day > d1) continue;
      const mine = (pos[e.tk] && pos[e.tk].q > 0) || watch.indexOf(e.tk) >= 0;
      if (e.type === 'earnings') out.push({ day: e.day, min: 16 * 60, title: e.tk + ' reports earnings', sub: mine ? 'You hold or watch this stock' : 'After the closing bell', kind: 'market', app: 'broker', mine });
      else if (mine && pos[e.tk]) out.push({ day: e.day, title: e.tk + ' dividend', sub: HC.money(e.amt * pos[e.tk].q, 'cents') + ' on your shares', kind: 'income', app: 'broker', mine: true });
    }
    /* keep the planner readable: everything you own, plus at most two others a day */
    const per = {}; return out.filter((o) => o.mine || (per[o.day] = (per[o.day] || 0) + 1) <= 2);
  });
  K.providers.push(function weather(d0, d1) {
    const st = HC.state; if (!st.weather || !HC.weather) return null; const out = [], seen = {};
    for (const seg of st.weather.plan) {
      if (seg.t1 < HC.time.min) continue; const day = Math.floor(Math.max(seg.t0, HC.time.min) / 1440); if (day > Math.min(d1, d0 + 2)) break;
      if (seg.k !== 'storm' && seg.k !== 'heavy' && seg.k !== 'snow' && seg.k !== 'fog') continue;
      const key = day + seg.k; if (seen[key]) continue; seen[key] = 1;
      out.push({ day, min: Math.max(seg.t0, day * 1440) % 1440, title: HC.weather.NAMES[seg.k] + ' expected', sub: 'From about ' + HC.time.clock(Math.max(seg.t0, HC.time.min)), kind: 'weather', app: 'weather' });
    }
    return out;
  });
  K.providers.push(function drops() {
    const list = HC.catalog && HC.catalog.drops ? safe(() => HC.catalog.drops(), null) : null; if (!list) return null;
    return list.map((d) => { const p = HC.catalog.get(d.id); return { day: Math.max(d.day, HC.time.day), min: 10 * 60, title: (d.live ? 'On sale: ' : 'Drop: ') + (p ? p.name : 'limited release'), sub: d.left + ' left at ' + d.where, kind: 'drop' }; });
  });
  K.providers.push(function seasons(d0, d1) {
    const out = []; for (let d = d0; d <= d1; d++) { if (d % 28 === 0 && d > 0) out.push({ day: d, title: 'First day of ' + HC.time.SEASONS[Math.floor(d / 28) % 4], sub: 'Year ' + (1 + Math.floor(d / 112)), kind: 'city' }); if (d % 7 === 0) out.push({ day: d, min: 0, title: 'Billing day', sub: 'Rent, loans and card minimums are collected Monday', kind: 'bill', app: 'finance' }); }
    return out;
  });

  /* ====================================================================== system registration */
  function ensure(st) {
    st.msgs = st.msgs || {}; st.msgs.threads = st.msgs.threads || {}; st.msgs.queue = st.msgs.queue || [];
    st.contacts = st.contacts || {};
    st.social = st.social || {}; const so = st.social; so.posts = so.posts || []; so.pend = so.pend || [];
    if (so.followers == null) so.followers = 7 + (st.seed % 9);
    if (!so.handle) so.handle = T().handle((st.player && st.player.name) || 'New Arrival');
  }
  function intro() {
    const st = S(); if (!st || st.flags.msgIntro) return; st.flags.msgIntro = 1;
    const name = (st.player.name || 'guest').split(' ')[0];
    C.add({ id: 'c:starlite', name: 'Starlite Motor Inn', role: 'Front desk · Old Saltgate', b: 'starlite', biz: true, note: 'Your first roof in Port Verity.' });
    M.send('c:starlite', 'Welcome to the Starlite, ' + name + '. Room 104 is yours and the first three nights are paid. After that it is $45 a night at the front desk. Ice machine is broken. It has always been broken.', { noReply: true });
    M.later(55, 'c:starlite', 'Front desk tip: Tidewater Credit Union on Founders St opens an account with no minimum. Employers here pay by direct deposit, and cashing a cheque costs you 3%.', { noReply: true });
    M.later(210, { id: 's:vericell', name: 'VeriCell' }, 'Welcome to VeriCell 5G. Your plan: unlimited texts, limited patience. Maps, Planner and Loop are already on your phone.', { noReply: true, silent: true });
    /* seed the feed so Loop is not empty on day one */
    for (let i = 0; i < 9; i++) { const p = ambientPost(); if (p) p.t = HC.time.min - (i + 1) * (25 + rnd().i(70)); }
    L.post({ name: 'City of Port Verity', handle: '@PortVerity', text: 'Good morning, Port Verity. ' + HC.time.date(null, true) + '. Truth in Trade.', city: 1, likes: 61 });
  }
  HC.reg({
    id: 'messages',
    newGame(st) { ensure(st); },
    migrate(st) { ensure(st); },
    onLoad(st) { ensure(st); if (HC.game && HC.game.started) intro(); },
    tick(min) {
      const st = S(), q = st.msgs.queue;
      if (q.length) for (let i = q.length - 1; i >= 0; i--) if (q[i].at <= min) { const e = q.splice(i, 1)[0]; M.send(e.from, e.text, e.o || undefined); }
      const pend = st.social.pend;
      if (pend.length) for (let i = pend.length - 1; i >= 0; i--) if (pend[i].at <= min) {
        const e = pend.splice(i, 1)[0], p = st.social.posts.find((x) => x.uid === e.uid); if (!p) continue;
        if (e.k === 'like') p.likes += 1 + rnd().i(Math.max(2, Math.round(Math.sqrt(st.social.followers))));
        else { const who2 = person(); (p.replies = p.replies || []).push({ handle: T().handle(who2.name), text: T().fill(rnd().pick(REPLIES)) }); p.likes += 1; if (p.replies.length === 1) HC.notify({ app: 'loop', title: 'Loop', body: 'Someone replied to your post.', kind: 'info', silent: true }); }
      }
    }
  });
  HC.bus.on('start', intro);
  HC.bus.on('intro', intro);

  /* hourly life: ambient posts, the odd spam text, friends checking in, follower drift */
  HC.bus.on('hour', function (h, day) {
    const st = S(); if (!st || !st.social) return;
    const n = h >= 1 && h < 6 ? (rnd().chance(0.3) ? 1 : 0) : rnd().w([2, 4, 3, 1]);
    for (let i = 0; i < n; i++) { const p = ambientPost(); if (p) p.t = HC.time.min - rnd().i(55); }
    /* day-one evening spam, then roughly every other day */
    if (h === 19 && (day === Math.floor((st.player.born || 480) / 1440) || rnd().chance(0.4))) M.send({ id: 's:unknown-number', name: 'Unknown number' }, M.template('spam'), { silent: rnd().chance(0.5) });
    /* a friend checks in */
    if ((h === 11 || h === 18) && rnd().chance(0.3)) {
      let friends = [];
      if (HC.npc && HC.npc.friends) friends = safe(() => HC.npc.friends(), []) || [];
      if (!friends.length) friends = C.list().filter((c) => c.npc != null && HC.npc && HC.npc.rel && (function () { const r = safe(() => HC.npc.rel(c.npc), null); const a = r == null ? 0 : typeof r === 'number' ? r : r.aff != null ? r.aff : r.affinity || 0; return a >= 25; })()).map((c) => c.npc);
      if (friends.length) { const f = rnd().pick(friends); M.send(f.id != null ? f.id : f, M.template(rnd().chance(0.6) ? 'friend.checkin' : 'friend.invite'), {}); }
    }
    if (h === 9) {
      /* followers follow visible success (and notoriety) */
      const so = st.social, pres = HC.player && HC.player.prestige ? safe(() => HC.player.prestige(), 10) : 10;
      const worth = HC.bank && HC.bank.netWorth ? safe(() => HC.bank.netWorth().total, 0) : 0, wanted = st.player.wanted || 0;
      const pull = pres / 25 + Math.log10(Math.max(10, worth)) - 3 + wanted * 2 + (st.stats.posts || 0) * 0.02;
      const d = Math.round(Math.max(-1, pull) * (0.5 + rnd().f()) * (1 + so.followers / 400));
      so.followers = Math.max(0, so.followers + d);
    }
  });
  /* world events echo on Loop */
  HC.bus.on('news', function (n) { if (!S() || !S().social || !n) return; if (n.imp || n.cat === 'city' && rnd().chance(0.25)) L.post({ name: D.city.tv, handle: '@VNN6', text: n.head, city: 1, likes: 20 + rnd().i(300) }); });
  HC.bus.on('weather', function (k, prev) { if (!S() || !S().social || !HC.game || !HC.game.started) return; if (k !== 'clear' && k !== 'cloudy' && k !== prev && rnd().chance(0.8)) ambientPost('weather'); });
  const onCrime = function (what) { if (!S() || !S().social) return; if (rnd().chance(0.6)) { const text = T().pick('social.crime_seen', { district: curDistrict() }); const p = person(); if (text) L.post({ name: p.name, look: p.look, npc: p.npc, text }); } else aboutPlayer(false, { district: curDistrict() }); };
  function curDistrict() { const sp = S().player, m = HC.world && HC.world.city; const d = m && sp.map === 'city' ? safe(() => m.districtAt(sp.x, sp.y), null) : null; return d && D.districts[d] ? D.districts[d].name : rnd().pick(DNAMES()); }
  HC.bus.on('crime', onCrime);
  HC.bus.on('arrest', function () { if (!S() || !S().social) return; aboutPlayer(false, { district: curDistrict() }); S().social.followers += 2 + rnd().i(12); });
  HC.bus.on('purchaseBig', function (o) { if (!S() || !S().social) return; o = o || {}; if (rnd().chance(0.7)) aboutPlayer(true, { product: o.name || 'something expensive', price: HC.money(o.price || 0), item: o.name }); S().social.followers += Math.round(Math.log10(Math.max(10, o.price || 10))); });
  HC.bus.on('hired', function (o) { if (!S() || !S().social) return; if (rnd().chance(0.5)) aboutPlayer(true, { job: (o && (o.title || o.name)) || 'the new job', workplace: (o && o.employer) || 'the new place' }); });
  HC.bus.on('promoted', function (o) { if (!S() || !S().social) return; aboutPlayer(true, { job: (o && (o.title || o.name)) || 'the promotion' }); S().social.followers += 3; });
  HC.bus.on('newHome', function (o) { if (!S() || !S().social) return; aboutPlayer(true, { property: (o && o.name) || 'a new place', district: (o && o.district) || curDistrict() }); S().social.followers += 4; });
  HC.bus.on('newCar', function (o) { if (!S() || !S().social) return; if (rnd().chance(0.6)) aboutPlayer(true, { car: (o && o.name) || 'a new car', product: (o && o.name) || 'a new car' }); S().social.followers += o && o.price > 50000 ? 15 : 2; });
})();
