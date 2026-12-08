/* HYPERCITY — employment + careers.
   state.jobs = { cur:{id, b, floor, key, level, shifts, perf, streak, warns, hiredDay, weekShifts, lastShiftDay},
                  history:[], apps:[], exp:{jobId: shifts}, cool:{empKey: day}, earned:{empName: $}, total, gig:{day,n}, labour:{day,n}, fired:{empKey: day} }

   HC.jobs
     defs · employers() · openings(b?, floor?) · current() · title() · onShift() · hud()
     requirementsMet(jobId, level?) -> {ok, missing:[..]} · reqList(jobId) -> [{label, ok}] · payRate(jobId, level) -> {type, rate, perShift, perHour}
     applyUI(spot) (manager's desk) · clockIn(spot) · quit() · applyByPhone(empKey, jobId) · schedule(day0, day1)
     freelanceUI() · depotUI() · counsellorUI()
   Bus: 'hired'({job, b, floor, title}) 'fired'({job, reason}) 'quit' 'promoted'({job, level, title}) 'shiftStart'({job}) 'shiftEnd'({job, pay, score})
   Spots handled: HC.act.hire, HC.act.clock; services: HC.svc.jobs (Crownline), depot (Longhaul board), valet, publicpc.            */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, h = HC.h, world = HC.world, px = HC.px, T = 16;
  const J = (HC.jobs = { defs: D.jobs });
  const S = () => HC.state.jobs;
  const P = () => HC.state.player;
  const wages = () => (HC.econ && HC.econ.wages) || 1;
  const $ = (n) => HC.money(Math.round(n));
  const TIERLVL = { entry: 1, skilled: 2, pro: 4 };
  let shift = null, task = null, EMP = null;

  /* ====================================================================== employers + openings */
  J.employers = function () {
    if (EMP) return EMP; EMP = [];
    for (const def of Object.values(D.buildings)) {
      const extra = (D.jobExtra && D.jobExtra[def.id]) || [];
      const jobs = (def.jobs || []).concat(extra).filter((j) => D.jobs[j]);
      if (jobs.length) EMP.push({ key: def.id, b: def.id, floor: null, name: def.name, jobs, def });
      for (const f of def.floors || []) { const fj = (f.jobs || []).filter((j) => D.jobs[j]); if (fj.length) EMP.push({ key: def.id + ':' + f.id, b: def.id, floor: f.id, name: f.name, jobs: fj, def }); }
    }
    return EMP;
  };
  J.emp = (key) => J.employers().find((e) => e.key === key) || null;
  const keyOf = (b, floor) => b + (floor ? ':' + floor : '');
  J.empName = (b, floor) => { const e = J.emp(keyOf(b, floor)) || J.emp(b); return e ? e.name : (D.buildings[b] ? D.buildings[b].name : 'the company'); };
  /* is this employer hiring for this role this week? deterministic, fewer openings when unemployment is high */
  J.hiring = function (key, jobId, week) {
    week = week == null ? HC.time.week : week; const job = D.jobs[jobId]; if (!job) return false;
    if (week === 0 && job.tier === 'entry') return true;
    const un = (HC.econ && HC.econ.unemployment) || 0.05;
    const p = HC.clamp({ entry: 0.9, skilled: 0.78, pro: 0.66 }[job.tier] - Math.max(0, un - 0.05) * 5, 0.25, 0.97);
    return HC.rand01(HC.strHash(key + '/' + jobId), week, 7) < p;
  };
  /* -> [{job, key, b, floor, emp, hiring}] */
  J.openings = function (b, floor) {
    const out = [];
    for (const e of J.employers()) { if (b && (e.b !== b || (floor !== undefined && (e.floor || null) !== (floor || null)))) continue; for (const j of e.jobs) out.push({ job: j, key: e.key, b: e.b, floor: e.floor, emp: e, hiring: J.hiring(e.key, j) }); }
    return out;
  };

  /* ====================================================================== pay + requirements */
  J.payRate = function (jobId, level) {
    const job = D.jobs[jobId]; if (!job) return null; const r = job.ladder[HC.clamp(level | 0, 0, job.ladder.length - 1)], w = wages();
    const perShift = r.type === 'hour' ? r.pay * job.hours * w : (r.pay / 80) * w;
    return { type: r.type, rate: r.pay * w, perShift, perHour: perShift / job.hours, title: r.title };
  };
  J.fmtPay = function (jobId, level) { const p = J.payRate(jobId, level); return p.type === 'hour' ? HC.money(Math.round(p.rate * 20) / 20, 'cents') + '/hr' : $(Math.round(p.rate / 500) * 500) + '/yr'; };
  J.windowText = (job) => world.fmtHour(job.window[0]) + ' – ' + world.fmtHour(job.window[1]);
  J.daysText = (job) => (job.days.length === 7 ? 'Any day' : job.days.length === 5 && job.days[4] === 4 ? 'Mon – Fri' : job.days.length === 6 ? 'Mon – Sat' : job.days.map((d) => HC.time.DAYS[d]).join(' '));
  const hasQual = (id) => (P().quals || []).some((q) => q === id || (q && q.id === id));
  function recordList() { const r = P().record; if (Array.isArray(r)) return r; if (r && Array.isArray(r.list)) return r.list; if (r && Array.isArray(r.entries)) return r.entries; if (HC.crime && HC.crime.record) { try { const x = HC.crime.record(); if (Array.isArray(x)) return x; } catch (e) { /* ignore */ } } return []; }
  J.record = function () { const l = recordList(); const serious = l.filter((e) => /theft|robb|burgl|assault|violen|shoplift|murder|gta|vehicle|weapon|heist|fraud/i.test(String((e && (e.type || e.crime || e.k || e.name)) || e))).length; return { any: l.length, serious }; };
  const expOf = (jobId) => (S().exp[jobId] || 0);
  function expTier(min) { let n = 0; for (const k in S().exp) { const jd = D.jobs[k]; if (jd && (jd.tier === 'pro' || (min === 'skilled+' && jd.tier === 'skilled'))) n += S().exp[k]; } return n; }
  /* -> [{label, ok}] human-readable requirement checklist */
  J.reqList = function (jobId) {
    const job = D.jobs[jobId], rq = job.requires || {}, out = [];
    for (const q of rq.quals || []) out.push({ label: D.qualNames[q] || q, ok: hasQual(q), qual: q });
    for (const k in rq.skills || {}) out.push({ label: HC.cap(k) + ' level ' + rq.skills[k], ok: HC.player.level(k) >= rq.skills[k] });
    if (rq.exp) { if (rq.exp.job) out.push({ label: rq.exp.shifts + ' shifts as ' + D.jobs[rq.exp.job].name.toLowerCase(), ok: expOf(rq.exp.job) >= rq.exp.shifts }); else out.push({ label: rq.exp.shifts + ' shifts of ' + (rq.exp.tier === 'pro' ? 'professional' : 'skilled or professional') + ' experience', ok: expTier(rq.exp.tier) >= rq.exp.shifts }); }
    if (rq.prestige) out.push({ label: 'Look the part (style ' + rq.prestige + '+)', ok: HC.player.prestige() >= rq.prestige });
    if (rq.cleanRecord) out.push({ label: 'Clean background check', ok: J.record().serious === 0 });
    return out;
  };
  J.requirementsMet = function (jobId) { const l = J.reqList(jobId), missing = l.filter((r) => !r.ok).map((r) => r.label); return { ok: !missing.length, missing }; };

  /* ====================================================================== state */
  HC.reg({
    id: 'jobs',
    newGame(st) { st.jobs = { cur: null, history: [], apps: [], exp: {}, cool: {}, earned: {}, total: 0, gig: { day: -1, n: 0 }, labour: { day: -1, n: 0 }, fired: {} }; },
    migrate(st) { if (!st.jobs) this.newGame(st); const s = st.jobs; for (const k of ['exp', 'cool', 'earned', 'fired']) s[k] = s[k] || {}; s.apps = s.apps || []; s.history = s.history || []; s.gig = s.gig || { day: -1, n: 0 }; s.labour = s.labour || { day: -1, n: 0 }; },
    onLoad() {
      shift = null; task = null;
      if (HC.calendar && HC.calendar.providers && !J._cal) { J._cal = true; HC.calendar.providers.push((d0, d1) => J.schedule(d0, d1)); }
      if (HC.npc && HC.npc.dialogHooks && !J._hook) { J._hook = true; HC.npc.dialogHooks.push(npcHook); }
      if (!J._door) { J._door = true; world.doorRules.push((def) => { const c = S() && S().cur; if (c && c.b === def.id && !world.isOpen(def)) { const job = D.jobs[c.id]; if (HC.time.between((job.window[0] + 23) % 24, (job.window[1] + 1) % 24)) return true; } return undefined; }); }
    },
    tick(min) { appsTick(min); },
    update(dt) { if (task) taskUpdate(dt); },
    draw(R, map) { if (task) taskDraw(R, map); }
  });
  function npcHook(actor, res) {
    try { const w = res && res.work; if (!w || !w.b) return null; const ops = J.openings(w.b, w.floor || undefined); if (!ops.length) return null; return [{ label: 'Ask about work here', sub: J.empName(w.b, w.floor), onPick: () => J.applyUI({ b: w.b, floor: w.floor || null }) }]; } catch (e) { return null; }
  }

  J.current = () => (S() ? S().cur : null);
  J.title = function () { const c = J.current(); return c ? D.jobs[c.id].ladder[c.level].title : null; };
  J.onShift = () => !!shift;

  /* ====================================================================== hiring */
  function startLevel(job) { const e = expOf(job.id) * 0.75; let l = 0; while (l < job.ladder.length - 2 && job.ladder[l].shifts && e >= job.ladder[l].shifts) l++; return Math.min(l, 2); }
  function invite(key, jobId) { return S().apps.find((a) => a.key === key && a.job === jobId && a.status === 'invite' && HC.time.day <= a.until); }
  J.canApply = function (key, jobId) {
    const s = S(), req = J.requirementsMet(jobId), inv = invite(key, jobId);
    if (s.cur && s.cur.key === key && s.cur.id === jobId) return { ok: false, why: 'You work here.' };
    if (!req.ok) return { ok: false, why: 'Missing: ' + req.missing.join(', ') };
    if (!inv && s.cool[key + '/' + jobId] > HC.time.day) return { ok: false, why: 'They asked you to try again ' + (s.cool[key + '/' + jobId] - HC.time.day === 1 ? 'tomorrow' : 'in ' + (s.cool[key + '/' + jobId] - HC.time.day) + ' days') + '.' };
    if (!inv && !J.hiring(key, jobId)) return { ok: false, why: 'No openings this week.' };
    return { ok: true, invite: !!inv };
  };
  function interview(e, jobId, done) {
    const job = D.jobs[jobId], rec = J.record(), inv = invite(e.key, jobId), s = S();
    const fresh = P().buffs && P().buffs.fresh ? 10 : 0, hyg = P().needs.hygiene < 25 ? -20 : 0;
    const cha = HC.clamp(HC.player.level('charisma') * 10 * (rec.any ? 0.6 : 1), 0, 100);
    const pre = HC.clamp(HC.player.prestige() + fresh + hyg + (inv ? 15 : 0) - (s.fired[e.key] ? 20 : 0) - (Object.keys(s.fired).length ? 6 : 0), 0, 100);
    HC.hud && HC.hud.setVisible && HC.hud.setVisible(false);
    HC.minigames.start('interview', { title: 'Interview — ' + job.ladder[0].title + ' at ' + e.name, level: jobId === 'executive' ? 5 : TIERLVL[job.tier], secs: 70, job: job.ladder[0].title, employer: e.name, traits: job.traits, charisma: cha, prestige: pre, family: job.family, quitLabel: 'Walk out' }, (res) => {
      HC.hud && HC.hud.setVisible && HC.hud.setVisible(true);
      HC.time.skip(25);
      done(!!(res.done && res.stats && res.stats.hired), res);
    });
  }
  function hire(e, jobId) {
    const s = S(), job = D.jobs[jobId];
    if (s.cur) leave('left for ' + e.name);
    const level = startLevel(job);
    s.cur = { id: jobId, b: e.b, floor: e.floor, key: e.key, level, shifts: 0, perf: 0.6, streak: 0, warns: 0, hiredDay: HC.time.day, weekShifts: 0, lastShiftDay: -1 };
    for (const a of s.apps) if (a.key === e.key && a.job === jobId && a.status !== 'hired') a.status = 'hired';
    const title = job.ladder[level].title;
    HC.bus.emit('hired', { job: jobId, b: e.b, floor: e.floor, title, employer: e.name });
    HC.hud && HC.hud.banner && HC.hud.banner('Hired', title + ' — ' + e.name);
    HC.audio && HC.audio.sfx('levelup');
    if (HC.contacts) HC.contacts.add({ id: 'emp:' + e.key, name: e.name, role: 'Employer', b: e.b, biz: true, note: 'You work here as ' + title + '.' });
    if (HC.msg) HC.msg.send(e.name, tmpl('hr.offer', { job: title, workplace: e.name, day: 'tomorrow', shift: J.windowText(job) }) || ('Welcome aboard, ' + title + '.'), { silent: false });
    HC.stat('jobsHeld');
    return s.cur;
  }
  function tmpl(key, vars) { try { return HC.msg && HC.msg.template ? HC.msg.template(key, Object.assign({ player: P().name.split(' ')[0] }, vars)) : null; } catch (e) { return null; } }
  function bark(key, vars) { try { return HC.text.pick(key, Object.assign({ player: P().name.split(' ')[0] }, vars)); } catch (e) { return ''; } }
  function leave(reason, fired) {
    const s = S(), c = s.cur; if (!c) return; const job = D.jobs[c.id];
    s.history.unshift({ id: c.id, b: c.b, floor: c.floor, key: c.key, employer: J.empName(c.b, c.floor), title: job.ladder[c.level].title, from: c.hiredDay, to: HC.time.day, shifts: c.shifts, perf: +c.perf.toFixed(2), reason, fired: !!fired });
    if (s.history.length > 30) s.history.length = 30;
    s.cool[c.key + '/' + c.id] = HC.time.day + (fired ? 14 : 4); if (fired) s.fired[c.key] = HC.time.day;
    s.cur = null; if (shift) abortShift();
  }
  J.quit = function () {
    const c = J.current(); if (!c) return; const name = J.empName(c.b, c.floor);
    HC.ui.confirm('Quit your job?', 'You will stop working as <b>' + J.title() + '</b> at ' + name + '. They will not rehire you for a few days.', () => { leave('quit'); HC.bus.emit('quit', {}); HC.ui.toast('You handed in your notice at ' + name + '.'); }, 'Quit', 'bad');
  };
  function fire(reason) {
    const c = J.current(); if (!c) return; const name = J.empName(c.b, c.floor), job = c.id;
    leave(reason, true); HC.bus.emit('fired', { job, reason, employer: name });
    HC.ui.alert('You have been let go', '<p>' + (bark('bark.boss.fire', { job: D.jobs[job].name, workplace: name }) || 'This is not working out.') + '</p><p class="mut sm">' + name + ' ended your employment: ' + reason + '. The reference will follow you for a while.</p>');
    HC.player.need('stress', 18); HC.audio && HC.audio.sfx('error');
  }

  /* the manager's desk */
  J.applyUI = function (spot) {
    const b = spot.b, floor = spot.floor || null, s = S();
    let ops = J.openings(b, spot.floor === undefined && !spot.jobs ? undefined : floor);
    if (spot.jobs && spot.jobs.length) { const allow = spot.jobs.concat((D.jobExtra && D.jobExtra[b]) || []); ops = ops.filter((o) => allow.includes(o.job)); }
    const name = J.empName(b, floor);
    if (!ops.length) { HC.ui.toast(name + ' is not taking on staff.'); return; }
    const body = h('div.col');
    const ctl = HC.ui.modal({ title: name, sub: 'Staff & hiring', size: 'wide', body, buttons: [{ label: 'Close', cls: 'ghost' }] });
    const here = s.cur && s.cur.b === b && (s.cur.floor || null) === floor;
    if (here) {
      const c = s.cur, job = D.jobs[c.id], w = shiftState();
      body.appendChild(h('div.card.hl', [h('div.row.sb', [h('div', [h('div.cap', 'Your position'), h('div.h2', job.ladder[c.level].title)]), h('div.num.acc', J.fmtPay(c.id, c.level))]),
        h('div.sm.mut', { style: { marginTop: '6px' } }, 'Shifts: clock in ' + J.windowText(job) + ', ' + J.daysText(job) + ' · ' + job.hours + ' h · at least ' + job.min + ' a week.'),
        h('div.sm', { style: { marginTop: '4px' } }, w.ok ? 'You can clock in now at the time clock.' : w.why),
        h('div.row', { style: { marginTop: '8px' } }, [h('button.btn.bad.sm', { onclick: () => { ctl.close(); J.quit(); } }, 'Hand in notice')])]));
    }
    for (const o of ops) {
      if (here && s.cur.id === o.job) continue;
      const job = D.jobs[o.job], can = J.canApply(o.key, o.job), reqs = J.reqList(o.job);
      body.appendChild(h('div.card', [
        h('div.row.sb.top', [h('div.grow', [h('div.h2', job.ladder[0].title), h('div.sm.mut', job.desc)]), h('div.col', { style: { alignItems: 'flex-end', gap: '2px' } }, [h('div.num.acc', J.fmtPay(o.job, 0)), h('div.xs.mut', 'up to ' + J.fmtPay(o.job, job.ladder.length - 1))])]),
        h('div.row.wrap', { style: { marginTop: '6px' } }, [h('span.pill', job.hours + ' h shifts'), h('span.pill', J.windowText(job)), h('span.pill', J.daysText(job)), job.tips ? h('span.pill.acc', 'tips') : null, job.commission ? h('span.pill.acc', 'commission') : null].concat(reqs.map((r) => h('span.pill.' + (r.ok ? 'good' : 'bad'), (r.ok ? '✓ ' : '✗ ') + r.label)))),
        h('div.row.sb', { style: { marginTop: '8px' } }, [h('div.sm.' + (can.ok ? 'pos' : 'mut'), can.ok ? (can.invite ? 'They are expecting you.' : 'Hiring now.') : can.why),
          h('button.btn.pri', { disabled: !can.ok, onclick: () => { ctl.close(); const go = () => interview(o.emp, o.job, (ok, res) => afterInterview(o, ok, res)); if (s.cur) HC.ui.confirm('Change jobs?', 'If they hire you, you will leave <b>' + J.title() + '</b> at ' + J.empName(s.cur.b, s.cur.floor) + '.', go, 'Interview'); else go(); } }, 'Interview now')])
      ]));
    }
  };
  function afterInterview(o, ok, res) {
    const s = S(), job = D.jobs[o.job];
    if (ok) { hire(o.emp, o.job); HC.ui.alert('You got the job', '<p><b>' + job.ladder[S().cur.level].title + '</b> at ' + o.emp.name + ', ' + J.fmtPay(o.job, S().cur.level) + '.</p><p class="sm mut">Clock in at the staff time clock between ' + J.windowText(job) + ' (' + J.daysText(job) + '). Work at least ' + job.min + ' shifts a week. Pay goes to your bank account by direct deposit' + (HC.bank.primary && HC.bank.primary() ? '.' : ' — without one, you are paid by paper cheque and lose 3% cashing it.') + '</p>'); return; }
    s.cool[o.key + '/' + o.job] = HC.time.day + 2;
    const mood = res && res.stats ? res.stats.mood : 0;
    HC.ui.alert('Not this time', '<p>' + (res && !res.done ? 'You walked out of the interview.' : mood >= 50 ? 'It was close. They went with someone else.' : 'The interview did not go well.') + '</p><p class="sm mut">Sharper answers, cleaner clothes and a little charm all move the needle. You can try ' + o.emp.name + ' again in two days.</p>');
    if (HC.msg) HC.msg.later ? HC.msg.later(90, o.emp.name, tmpl('hr.reject', { job: job.ladder[0].title, workplace: o.emp.name }) || 'We went with another candidate.') : 0;
  }
  HC.act.hire = (spot) => J.applyUI(spot);

  /* ---------- phone applications ---------- */
  J.applyByPhone = function (key, jobId) {
    const s = S(), e = J.emp(key); if (!e) return false;
    if (s.apps.some((a) => a.key === key && a.job === jobId && (a.status === 'sent' || a.status === 'invite'))) { HC.ui.toast('You already applied there.'); return false; }
    s.apps.unshift({ uid: HC.uid('a'), job: jobId, key, b: e.b, floor: e.floor, t: HC.time.min, replyAt: HC.time.min + 120 + Math.floor(HC.rng.f() * 600), status: 'sent' });
    if (s.apps.length > 24) s.apps.length = 24;
    HC.ui.toast('Application sent to ' + e.name + '.', 'good'); return true;
  };
  function appsTick(min) {
    const s = S(); if (!s || !s.apps.length || min % 10) return;
    for (const a of s.apps) {
      if (a.status === 'invite' && HC.time.day > a.until) a.status = 'expired';
      if (a.status !== 'sent' || min < a.replyAt) continue;
      const e = J.emp(a.key), job = D.jobs[a.job]; if (!e || !job) { a.status = 'expired'; continue; }
      const ok = J.requirementsMet(a.job).ok && J.hiring(a.key, a.job) && !(s.cool[a.key + '/' + a.job] > HC.time.day);
      a.status = ok ? 'invite' : 'rejected'; a.until = HC.time.day + 3;
      const text = tmpl(ok ? 'hr.interview' : 'hr.reject', { job: job.ladder[0].title, workplace: e.name }) || (ok ? 'Come in for an interview.' : 'We have gone with another candidate.');
      if (HC.msg) HC.msg.send(e.name, text, {}); else HC.notify({ app: 'jobs', title: e.name, body: text, kind: ok ? 'good' : 'info' });
    }
  }

  /* ====================================================================== shifts */
  function shiftState() {
    const c = J.current(); if (!c) return { ok: false, why: 'You do not work here.' };
    const job = D.jobs[c.id];
    if (shift) return { ok: false, why: 'You are already on shift.' };
    if (c.lastShiftDay === HC.time.day) return { ok: false, why: 'You have already worked today. Next shift tomorrow.' };
    if (!job.days.includes(HC.time.dow)) return { ok: false, why: 'No shifts today (' + J.daysText(job) + ').' };
    if (!HC.time.between(job.window[0], job.window[1])) return { ok: false, why: 'Shifts start between ' + J.windowText(job) + '.' };
    return { ok: true };
  }
  J.shiftState = shiftState;
  J.clockIn = function (spot) {
    const c = J.current();
    if (!c || c.b !== spot.b || (spot.floor !== undefined && (c.floor || null) !== (spot.floor || null) && c.floor)) { HC.ui.toast('Staff only. Ask at the desk about work.'); HC.audio && HC.audio.sfx('lock_fail'); return; }
    const st = shiftState(); if (!st.ok) { HC.ui.toast(st.why); return; }
    const n = P().needs; if (n.energy < 8) { HC.ui.toast('You are too exhausted to work a shift.', 'bad'); return; }
    startShift();
  };
  HC.act.clock = (spot) => J.clockIn(spot);
  function startShift() {
    const c = J.current(), job = D.jobs[c.id];
    shift = { job, c, startMin: HC.time.min, level: c.level };
    if (job.uniform) { HC.player.uniform = uniformFor(job, c); HC.player.refreshLook(); }
    HC.audio && HC.audio.sfx('stamp');
    HC.bus.emit('shiftStart', { job: c.id, b: c.b });
    runWork({ job, level: c.level, b: c.b, floor: c.floor, name: J.empName(c.b, c.floor) }, (res) => finishShift(res));
  }
  function uniformFor(job, c) { const d = D.buildings[c.b] || {}; if (job.id === 'cashier' || job.id === 'stocker') return d.shop === 'discount' ? 'pennywise' : 'freshway'; if (job.id === 'barista' && !/drip/.test(c.b)) return 'server'; return job.uniform; }
  function abortShift() { if (task) endTask(true); shift = null; HC.player.uniform = null; HC.player.carry = null; HC.player.refreshLook(); }

  /* choose minigame + cfg for a job at an employer */
  const MENU_BOOK = { fastfood: 'burger', cafe: 'coffee', bar: 'cocktail', club: 'cocktail', countryclub: 'cocktail', diner: 'diner', noodle: 'noodle', dumpling: 'noodle', curry: 'noodle', pizzeria: 'pizza', taqueria: 'diner', bbq: 'diner', sushi: 'gourmet', seafood: 'gourmet', steakhouse: 'gourmet', finedining: 'gourmet' };
  function gameFor(spec) {
    const job = spec.job, w = job.work, def = D.buildings[spec.b] || {}, lvl = HC.clamp((w.lvl || 1) + spec.level, 1, 5);
    let game = w.alt ? w.alt[HC.time.day % w.alt.length] : w.game; const cfg = { level: lvl, secs: w.secs || 60 };
    if (w.mode === 'world') { game = w.game; cfg.secs = 60; }
    if (game === 'orders') cfg.recipes = job.id === 'concessions' ? 'burger' : job.id === 'bartender' ? 'cocktail' : job.id === 'chef' ? 'gourmet' : job.id === 'barista' ? 'coffee' : MENU_BOOK[def.menu] || 'diner';
    if (game === 'register') cfg.store = /grocery/.test(def.shop || '') ? 'grocery' : /discount|convenience/.test(def.shop || '') || def.kind === 'gas' ? 'discount' : 'retail';
    if (game === 'sales') cfg.goods = def.kind === 'dealer' ? 'cars' : job.id === 'realtor' || /furniture|homegoods/.test(def.shop || '') ? 'homes' : /electronics/.test(def.shop || '') ? 'electronics' : 'fashion';
    if (game === 'loans') cfg.bank = def.bank || 'fvn';
    if (game === 'ledger') cfg.firm = spec.name;
    if (game === 'dispatch') cfg.mode = job.id === 'taxi' ? 'taxi' : 'freight';
    if (!HC.minigames.defs[game]) game = 'register';
    cfg.title = job.ladder[Math.min(spec.level, job.ladder.length - 1)].title + ' — ' + spec.name;
    return { game, cfg };
  }
  /* run the hands-on part of a shift or gig; cb({score, done, stats, tips}) */
  function runWork(spec, cb) {
    const w = spec.job.work;
    if (w.mode === 'world' && startTask(spec.task || w.task, spec, cb)) return;
    const g = gameFor(spec);
    HC.hud && HC.hud.setVisible && HC.hud.setVisible(false);
    HC.minigames.start(g.game, g.cfg, (res) => { HC.hud && HC.hud.setVisible && HC.hud.setVisible(true); cb({ score: res.score, done: res.done, stats: res.stats || {}, tips: (res.stats && res.stats.tips) || 0 }); });
  }

  function finishShift(res) {
    const c = shift.c, job = shift.job, s = S(), score = HC.clamp(res.score || 0, 0, 1), name = J.empName(c.b, c.floor);
    /* the rest of the working day passes */
    const left = Math.max(0, job.hours * 60 - (HC.time.min - shift.startMin));
    HC.player.busy = 3; if (left > 0) HC.time.skip(left); HC.player.busy = 0;
    const n = P().needs, dr = job.drain || {};
    HC.player.need('energy', -(dr.energy || 0)); HC.player.need('stress', (dr.stress || 0) * (1.3 - score * 0.6)); HC.player.need('hygiene', -(dr.hygiene || 0)); HC.player.need('fun', -(dr.fun || 4));
    n.energy = Math.max(n.energy, 4); n.hunger = Math.max(n.hunger, 3);
    /* money */
    const rate = J.payRate(c.id, c.level), frac = res.done === false ? 0.6 : 1;
    const base = rate.perShift * frac, bonus = score >= 0.9 && frac === 1 ? base * 0.1 : 0;
    const st = res.stats || {}, cf = st.commission == null ? score : st.commission <= 1 ? st.commission : score;
    const commission = job.commission ? rate.perShift * job.commission * cf * (0.25 + 0.15 * c.level) * 2 : 0;
    const hourly = rate.type === 'hour' ? rate.perShift : job.hours * 16 * wages();
    const tips = (job.tips ? hourly * job.tips * score * (0.7 + HC.rng.f() * 0.5) : 0) + (res.tips || 0);
    const gross = Math.round((base + bonus + commission) * 100) / 100;
    const e = HC.bank.earn(gross, { desc: 'Payroll — ' + name, cat: 'wages', to: 'bank' }) || {};
    if (tips > 0.5) HC.bank.earn(Math.round(tips * 100) / 100, { desc: 'Tips — ' + name, cat: 'tips', to: 'cash' });
    const net = gross - (e.fee || 0) + (tips > 0.5 ? tips : 0);
    s.earned[name] = Math.round(((s.earned[name] || 0) + net) * 100) / 100; s.total = Math.round(((s.total || 0) + net) * 100) / 100;
    /* record + progression */
    c.shifts++; c.weekShifts++; c.lastShiftDay = HC.time.day; s.exp[c.id] = (s.exp[c.id] || 0) + 1;
    c.perf = c.shifts === 1 ? score : c.perf * 0.68 + score * 0.32;
    if (score >= 0.75) c.streak++; else c.streak = 0;
    let xpTxt = [];
    for (const k in job.skillXp) { const xp = Math.round(job.skillXp[k] * (0.5 + score)); HC.player.addSkill(k, xp); xpTxt.push('+' + xp + ' ' + k); }
    let note = '', warned = false, promoted = null;
    if (score < 0.35) { c.warns++; warned = true; note = bark('bark.boss.warn', { job: job.name, workplace: name }) || 'That was not good enough.'; }
    else if (score >= 0.8) { note = bark('bark.boss.praise', { job: job.name, workplace: name }) || 'Good shift.'; if (HC.npc && HC.npc.staffOf && HC.npc.addRel) { try { for (const r of (HC.npc.staffOf(c.b) || []).slice(0, 4)) HC.npc.addRel(r.id || r, 2, 'good shift together'); } catch (er) { /* npc system not ready */ } } }
    if (c.streak >= 5 && c.warns > 0) { c.warns--; c.streak = 0; }
    const rung = job.ladder[c.level];
    if (!warned && c.level < job.ladder.length - 1 && rung.shifts && s.exp[c.id] >= rung.shifts && c.perf >= 0.6) {
      c.level++; promoted = job.ladder[c.level].title; note = bark('bark.boss.promote', { job: promoted, workplace: name }) || 'You have earned this.';
      HC.bus.emit('promoted', { job: c.id, level: c.level, title: promoted, employer: name });
    }
    HC.player.uniform = null; HC.player.carry = null; HC.player.refreshLook();
    HC.stat('shifts'); HC.bus.emit('shiftEnd', { job: c.id, pay: net, score, employer: name });
    const fired = c.warns >= 3; shift = null;
    summary({ title: (promoted ? 'Promoted — ' : 'Shift complete — ') + rung.title, name, score, lines: [[rate.type === 'hour' ? job.hours + ' h × ' + HC.money(rate.rate, 'cents') : 'Salary (1/80 of ' + $(rate.rate) + ')', base], bonus ? ['Performance bonus', bonus] : null, commission ? ['Commission', commission] : null, e.fee ? ['Cheque-cashing fee (no bank account)', -e.fee] : null, tips > 0.5 ? ['Tips (cash)', tips] : null], net, note, xp: xpTxt.join(' · '), early: frac < 1, warned, warns: c.warns, promoted, promoPay: promoted ? J.fmtPay(c.id, c.level) : null, next: promoted || c.level >= job.ladder.length - 1 ? null : { need: rung.shifts, have: s.exp[c.id], perf: c.perf }, paidTo: e.src === 'cash' ? 'cash (paper cheque)' : 'your bank account', after: fired ? () => fire('three written warnings') : promoted ? () => { HC.hud && HC.hud.banner && HC.hud.banner('Promoted', promoted + ' — ' + name); HC.audio && HC.audio.sfx('levelup'); } : null });
  }
  function stars(score) { const n = Math.max(0, Math.min(5, Math.round(score * 5))); return h('div.job-stars', [h('span.on', '★'.repeat(n)), h('span', '★'.repeat(5 - n))]); }
  function summary(o) {
    const body = [h('div.row.sb', [stars(o.score), h('div.num.mut', Math.round(o.score * 100) + '% rating')]),
      h('div.card', o.lines.filter(Boolean).map((l) => h('div.kv', [h('span', l[0]), h('span' + (l[1] < 0 ? '.neg' : ''), HC.money(l[1], 'cents'))])).concat([h('div.sep'), h('div.kv', [h('b', 'Take-home'), h('b.acc', HC.money(o.net, 'cents'))]), o.paidTo ? h('div.xs.mut', 'Wages paid to ' + o.paidTo + '.') : null])),
      o.note ? h('div.job-quote', '“' + o.note + '”') : null,
      o.early ? h('div.sm.neg', 'You stopped early and were paid for part of the shift.') : null,
      o.warned ? h('div.sm.neg', 'Written warning ' + o.warns + ' of 3.') : null,
      o.promoted ? h('div.card.hl', [h('div.cap', 'New title'), h('div.h2', o.promoted), h('div.sm.acc', 'Now paying ' + o.promoPay)]) : null,
      o.next ? h('div.col', { style: { gap: '3px' } }, [h('div.row.sb.xs.mut', [h('span', 'Next promotion'), h('span', Math.min(o.next.have, o.next.need) + ' / ' + o.next.need + ' shifts' + (o.next.perf < 0.6 ? ' · needs a better record' : ''))]), h('div.bar.good', h('i', { style: { width: Math.min(100, (o.next.have / o.next.need) * 100) + '%' } }))]) : null,
      o.xp ? h('div.xs.mut', o.xp) : null];
    HC.audio && HC.audio.sfx('cash');
    HC.ui.modal({ title: o.title, sub: o.name + ' · ' + HC.time.stamp(), body, buttons: [{ label: 'Clock out', cls: 'pri' }], onClose: o.after || undefined });
  }

  /* weekly minimum */
  HC.bus.on('week', (wk) => {
    const s = S(), c = s && s.cur; if (!c) return; const job = D.jobs[c.id];
    if (Math.floor(c.hiredDay / 7) < wk - 1 || (Math.floor(c.hiredDay / 7) === wk - 1 && c.hiredDay % 7 <= 2)) {
      if (c.weekShifts < job.min) {
        c.warns++; const name = J.empName(c.b, c.floor);
        if (HC.msg) HC.msg.send(name, tmpl('boss.late', { job: job.name, workplace: name }) || 'You missed shifts last week.', {});
        HC.notify({ app: 'jobs', title: 'Missed shifts', body: 'You worked ' + c.weekShifts + ' of ' + job.min + ' required shifts at ' + name + '. Warning ' + c.warns + ' of 3.', kind: 'bad' });
        if (c.warns >= 3) { c.weekShifts = 0; fire('missing too many shifts'); return; }
      } else if (c.weekShifts >= job.min + 1 && HC.msg && HC.rng.chance(0.5)) HC.msg.send(J.empName(c.b, c.floor), tmpl('boss.praise', {}) || 'Good week.', {});
    }
    c.weekShifts = 0;
  });

  /* calendar provider */
  J.schedule = function (d0, d1) {
    const c = J.current(), out = []; if (!c) return out; const job = D.jobs[c.id], name = J.empName(c.b, c.floor);
    for (let d = d0; d <= d1; d++) { if (!job.days.includes(d % 7)) continue; if (d === HC.time.day && c.lastShiftDay === d) continue; out.push({ day: d, min: job.window[0] * 60, title: 'Shift — ' + job.ladder[c.level].title, sub: 'Clock in ' + J.windowText(job) + ' at ' + name, kind: 'work', app: 'jobs' }); }
    const sun = d0 + ((6 - (d0 % 7) + 7) % 7); if (sun <= d1) out.push({ day: sun, min: 23 * 60, title: 'Weekly minimum: ' + c.weekShifts + ' / ' + job.min + ' shifts', sub: name, kind: 'work', app: 'jobs' });
    return out;
  };

  /* ====================================================================== in-world tasks */
  const plate = () => px.cache('job:plate', () => px.sprite(10, 7, (g) => { px.ellipse(g, 5, 4, 5, 2.6, '#f4efe6'); px.ellipse(g, 5, 4, 3.4, 1.6, '#cfc4ad'); px.ellipse(g, 5, 3, 2.4, 1.4, '#d1423f'); px.pix(g, 4, 2, '#6fb84f'); px.pix(g, 6, 3, '#f6d960'); }));
  const box = () => px.cache('job:box', () => px.sprite(10, 9, (g) => { px.box(g, 0, 1, 10, 8, '#c99a5e', '#6b4a34'); px.rect(g, 1, 2, 8, 2, '#dcb37a'); px.rect(g, 4, 1, 2, 8, '#e3d9c6'); px.pix(g, 7, 6, '#16121f'); }));
  const parcel = () => px.cache('job:parcel', () => px.sprite(9, 8, (g) => { px.box(g, 0, 0, 9, 8, '#d2b48a', '#6b4a34'); px.rect(g, 1, 3, 7, 1, '#3f74c9'); px.rect(g, 4, 1, 1, 6, '#3f74c9'); }));
  const near = (a, x, y, r) => Math.hypot(a.x - x, a.y - y) < r;
  function freeTile(map, tries) {
    for (let i = 0; i < (tries || 60); i++) { const tx = 1 + HC.rng.i(map.W - 2), ty = 4 + HC.rng.i(map.H - 6), x = tx * T + 8, y = ty * T + 9; if (map.solid[ty * map.W + tx]) continue; if (world.blocked(map, x - 5, y - 5, 10, 7)) continue; if (map.entry && Math.hypot(map.entry.x - x, map.entry.y - y) < 20) continue; return { x, y }; }
    return null;
  }
  function doorPt(bid) { const b = world.city.bById[bid]; return b ? { x: b.door.tx * T + 8, y: b.door.ty * T + 8, name: b.def.name, b } : null; }
  function cityStops(from, n, minD, maxD) {
    const all = world.city.buildings.filter((b) => { const d = Math.hypot(b.door.tx * T - from.x, b.door.ty * T - from.y); return d > minD && d < maxD; });
    HC.rng.shuffle(all); const pick = all.slice(0, n).map((b) => doorPt(b.id));
    /* nearest-neighbour order */
    const out = []; let cur = from; while (pick.length) { let bi = 0, bd = 1e12; pick.forEach((p, i) => { const d = Math.hypot(p.x - cur.x, p.y - cur.y); if (d < bd) { bd = d; bi = i; } }); cur = pick.splice(bi, 1)[0]; out.push(cur); }
    return out;
  }
  function startTask(kind, spec, cb) {
    const map = world.cur, lv = spec.level || 0, TR = HC.traffic;
    const t = { kind, spec, cb, t: 0, done: 0, tips: 0, q: 0, mapId: map.id, title: spec.job.ladder[Math.min(lv, spec.job.ladder.length - 1)].title, msgT: 0 };
    if (kind === 'serve') {
      if (!map.pass || !map.tables || map.tables.length < 2) return false;
      Object.assign(t, { target: Math.min(12, 8 + lv), limit: 80, orders: [], spawnT: 1, carrying: null, verb: 'plates served' });
    } else if (kind === 'haul') {
      const src = map.pallets && map.pallets.length ? map.pallets : (() => { const p = []; for (let i = 0; i < 2; i++) { const f = freeTile(map); if (f && f.y < map.ph * 0.45) p.push(f); } if (!p.length) { const f = freeTile(map); if (f) p.push(f); } return p; })();
      const drops = map.drops && map.drops.length ? map.drops : (map.browse || []).filter((d) => !world.blocked(map, d.x - 4, d.y - 4, 8, 5));
      if (!src.length || drops.length < 2) return false;
      Object.assign(t, { target: Math.min(11, 7 + lv), limit: 80, src, drops, dest: null, carrying: false, verb: 'cases moved' });
    } else if (kind === 'mop') {
      Object.assign(t, { target: Math.min(13, 8 + lv), limit: 72, spills: [], spawned: 0, verb: 'messes cleaned' });
      for (let i = 0; i < 4; i++) addSpill(t, map);
      if (t.spills.length < 2) return false;
    } else if (kind === 'courier') {
      const from = doorPt(spec.b) || { x: P().x, y: P().y };
      const stops = cityStops(from, Math.min(6, 4 + lv), 60, 760); if (stops.length < 3) return false;
      Object.assign(t, { target: stops.length, limit: 165, stops, outdoor: true, verb: 'parcels delivered', legT: 0 });
      if (TR && TR.spawn && TR.freeSpotNear) { try { const s = TR.freeSpotNear(from.x, from.y + 30); t.veh = TR.spawn('pw_kurier', s.x, s.y, { dir: s.dir, job: true }); } catch (e) { t.veh = null; } }
      HC.ui.toast(t.veh ? 'Parcels loaded. A courier bike is waiting outside — [F] to ride.' : 'Parcels loaded. Head outside and follow the marker.', 'good');
    } else if (kind === 'truck' || kind === 'taxi') {
      if (!TR || !TR.spawn || !TR.nearestRoadPoint) return false;
      const from = doorPt(spec.b) || { x: P().x, y: P().y };
      let s; try { s = TR.freeSpotNear ? TR.freeSpotNear(from.x, from.y + 30) : TR.nearestRoadPoint(from.x, from.y); t.veh = TR.spawn(kind === 'truck' ? 's_truck' : 's_taxi', s.x, s.y, { dir: s.dir, job: true }); } catch (e) { return false; }
      if (!t.veh) return false;
      const road = (p) => { const r = TR.nearestRoadPoint(p.x, p.y); return { x: r.x, y: r.y, name: p.name }; };
      const stops = [];
      if (kind === 'truck') { for (const p of cityStops(from, Math.min(4, 2 + (lv > 1 ? 1 : 0) + (lv > 2 ? 1 : 0)), 300, 2200)) stops.push(Object.assign(road(p), { label: 'Deliver to ' + p.name })); stops.push(Object.assign(road(from), { label: 'Return to the depot', name: 'Depot' })); }
      else { const n = 3 + (lv > 0 ? 1 : 0); let cur = from; for (let i = 0; i < n; i++) { const a = cityStops(cur, 1, 150, 900)[0], b2 = a && cityStops(a, 1, 350, 1700)[0]; if (!a || !b2) break; stops.push(Object.assign(road(a), { label: 'Pick up at ' + a.name, pick: true })); stops.push(Object.assign(road(b2), { label: 'Drop off at ' + b2.name, fare: (4 + Math.hypot(a.x - b2.x, a.y - b2.y) / 34) * wages() })); cur = b2; } }
      if (stops.length < 2) { TR.remove(t.veh); return false; }
      Object.assign(t, { target: stops.length, limit: kind === 'truck' ? 200 : 190, stops, outdoor: true, drive: true, verb: kind === 'truck' ? 'stops made' : 'stops made', legT: 0 });
      HC.ui.toast((kind === 'truck' ? 'Your rig' : 'Your cab') + ' is parked outside. [F] to get in, then follow the marker.', 'good');
    } else return false;
    task = t; setWaypoint(); return true;
  }
  function addSpill(t, map) { const f = freeTile(map); if (!f) return; t.spills.push({ x: f.x, y: f.y, hp: 1, v: HC.rng.i(3) }); t.spawned++; }
  function curStop() { return task && task.stops ? task.stops[task.done] : null; }
  function setWaypoint() { const s = curStop(); if (s) P().waypoint = { x: s.x, y: s.y, label: s.label || s.name }; }
  function taskUpdate(dt) {
    const t = task, sp = P(), map = world.cur; t.t += dt; t.msgT -= dt;
    if (!t.outdoor && map.id !== t.mapId) { HC.ui.toast('You walked off the job.', 'bad'); endTask(false, true); return; }
    if (t.kind === 'serve') {
      t.spawnT -= dt; if (t.spawnT <= 0 && t.orders.length < 3 && t.done + t.orders.length + (t.carrying ? 1 : 0) < t.target + 2) { const free = map.tables.filter((tb) => !t.orders.some((o) => o.tbl === tb) && !(t.carrying && t.carrying.tbl === tb)); if (free.length) { t.orders.push({ tbl: free[HC.rng.i(free.length)], age: 0 }); HC.audio && HC.audio.sfx('tick'); } t.spawnT = Math.max(2.6, 4.6 - t.spec.level * 0.4); }
      for (const o of t.orders) o.age += dt; if (t.carrying) t.carrying.age += dt;
      if (!t.carrying && t.orders.length && near(map.pass, sp.x, sp.y, 22)) { t.carrying = t.orders.shift(); HC.player.carry = { img: plate() }; HC.audio && HC.audio.sfx('click'); }
      else if (t.carrying && near(t.carrying.tbl, sp.x, sp.y, 26)) { const ql = HC.clamp(1 - (t.carrying.age - 8) / 22, 0, 1); t.q += ql; t.tips += ql * 3.2 * wages(); t.done++; t.carrying = null; HC.player.carry = null; HC.audio && HC.audio.sfx('good'); }
    } else if (t.kind === 'haul') {
      if (!t.carrying) { for (const s of t.src) if (near(s, sp.x, sp.y, 20)) { t.carrying = true; t.dest = t.drops[HC.rng.i(t.drops.length)]; HC.player.carry = { img: box() }; HC.audio && HC.audio.sfx('click'); break; } }
      else if (near(t.dest, sp.x, sp.y, 20)) { t.carrying = false; t.dest = null; HC.player.carry = null; t.done++; t.q++; HC.player.need('energy', -0.5); HC.audio && HC.audio.sfx('good'); }
    } else if (t.kind === 'mop') {
      for (let i = t.spills.length - 1; i >= 0; i--) { const s = t.spills[i]; if (near(s, sp.x, sp.y, 12)) { s.hp -= dt * 1.5; if (t.msgT <= 0) { HC.audio && HC.audio.sfx('step_wet', { vol: 0.5 }); t.msgT = 0.25; } if (s.hp <= 0) { t.spills.splice(i, 1); t.done++; t.q++; HC.audio && HC.audio.sfx('good'); if (t.spawned < t.target) addSpill(t, map); } } }
      if (t.spills.length < 3 && t.spawned < t.target && HC.rng.chance(dt * 0.4)) addSpill(t, map);
    } else if (t.stops) {
      t.legT += dt; const s = curStop();
      if (s && map.outdoor) {
        const inVeh = !t.drive || (HC.traffic.playerVeh && HC.traffic.playerVeh() === t.veh);
        if (!sp.waypoint || sp.waypoint.x !== s.x || sp.waypoint.y !== s.y) setWaypoint();
        if (near(s, sp.x, sp.y, t.drive ? 46 : sp.veh ? 40 : 22) && inVeh && (!t.drive || Math.hypot(t.veh.vx || 0, t.veh.vy || 0) < 70)) {
          const ql = HC.clamp(1.25 - t.legT / (t.drive ? 55 : 34), 0.2, 1); t.q += ql; t.done++; t.legT = 0;
          if (s.fare) { t.tips += s.fare * (0.55 + 0.45 * ql); HC.ui.toast('Fare paid: ' + HC.money(s.fare, 'cents'), 'money'); }
          else if (t.kind === 'courier') t.tips += ql * 2.5 * wages();
          HC.audio && HC.audio.sfx(s.pick ? 'car_door' : 'good');
          if (t.done < t.target) { setWaypoint(); HC.hud && HC.hud.flash && HC.hud.flash(curStop().label || ('Next: ' + curStop().name)); }
        }
      }
      if (t.drive && t.veh && (t.veh.cond <= 0 || t.veh.dead)) { HC.ui.toast('The vehicle is wrecked.', 'bad'); endTask(false, true); return; }
    }
    if (t.done >= t.target) { endTask(false); return; }
    if (t.t >= t.limit) { HC.ui.toast('Shift time is up.'); endTask(false); }
  }
  function endTask(silent, walked) {
    const t = task; if (!t) return; task = null;
    HC.player.carry = null; if (t.stops) P().waypoint = null;
    if (t.veh && HC.traffic && HC.traffic.remove) { try { HC.traffic.remove(t.veh); } catch (e) { /* ignore */ } }
    if (silent) return;
    const frac = HC.clamp(t.done / t.target, 0, 1), ql = t.done ? HC.clamp(t.q / t.done, 0, 1) : 0;
    const score = HC.clamp(frac * (0.72 + 0.28 * ql) * (walked ? 0.6 : 1), 0, 1);
    t.cb({ score, done: !walked, stats: { done: t.done, target: t.target }, tips: t.tips });
  }
  function arrow(g, x, y, col) { const b = Math.round(Math.sin(HC.render.t * 6) * 2); g.fillStyle = '#16121f'; g.fillRect(x - 4, y - 9 + b, 9, 5); g.fillRect(x - 3, y - 4 + b, 7, 1); g.fillRect(x - 2, y - 3 + b, 5, 1); g.fillRect(x - 1, y - 2 + b, 3, 1); g.fillStyle = col || '#ffb52e'; g.fillRect(x - 3, y - 8 + b, 7, 3); g.fillRect(x - 2, y - 5 + b, 5, 1); g.fillRect(x - 1, y - 4 + b, 3, 1); g.fillRect(x, y - 3 + b, 1, 1); }
  function ring(R, x, y, r, col) { R.addFn(-1e7, (g, cx, cy) => { const a = 0.35 + 0.25 * Math.sin(R.t * 5); g.fillStyle = px.rgba(col || '#ffb52e', a); for (let k = 0; k < 20; k++) { const an = (k / 20) * 6.283; g.fillRect(Math.round(x - cx + Math.cos(an) * r), Math.round(y - cy + Math.sin(an) * r * 0.5), 1, 1); } }); }
  function taskDraw(R, map) {
    const t = task; if (!t) return;
    const mark = (p, col, r) => { ring(R, p.x, p.y, r || 12, col); R.over((g, cx, cy) => arrow(g, Math.round(p.x - cx), Math.round(p.y - cy) - 16, col)); };
    if (t.kind === 'serve' && map.id === t.mapId) {
      for (const o of t.orders) R.over((g, cx, cy) => { const x = Math.round(o.tbl.x - cx), y = Math.round(o.tbl.y - cy) - 26; g.fillStyle = '#16121f'; g.fillRect(x - 4, y - 1, 9, 9); g.fillStyle = o.age > 18 ? '#ff6464' : '#f4efe6'; g.fillRect(x - 3, y, 7, 7); g.fillStyle = '#16121f'; g.fillRect(x, y + 1, 1, 3); g.fillRect(x, y + 5, 1, 1); });
      if (t.carrying) mark(t.carrying.tbl, '#62d68c', 14); else if (t.orders.length) mark(map.pass, '#ffb52e', 12);
    } else if (t.kind === 'haul' && map.id === t.mapId) {
      if (t.carrying && t.dest) mark(t.dest, '#62d68c', 11); else for (const s of t.src) mark(s, '#ffb52e', 10);
    } else if (t.kind === 'mop' && map.id === t.mapId) {
      for (const s of t.spills) R.addFn(-1e6, (g, cx, cy) => { const x = Math.round(s.x - cx), y = Math.round(s.y - cy), a = 0.25 + 0.5 * s.hp; g.fillStyle = px.rgba(['#5a7a9a', '#7a6a3a', '#8a4a5a'][s.v], a); g.fillRect(x - 5, y - 2, 10, 4); g.fillRect(x - 3, y - 3, 7, 6); g.fillRect(x + 3, y + 1, 4, 2); g.fillStyle = px.rgba('#dfeaf2', a * 0.7); g.fillRect(x - 2, y - 2, 3, 1); });
    } else if (t.stops && map.outdoor) { const s = curStop(); if (s) mark(s, s.pick ? '#3fe0e8' : '#ffb52e', t.drive ? 22 : 12); }
  }
  J.hud = function () {
    const t = task; if (!t) return null;
    const left = Math.max(0, Math.ceil(t.limit - t.t)), mm = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    let sub = t.done + ' / ' + t.target + ' ' + t.verb + ' · ' + mm;
    if (t.stops) { const s = curStop(); if (s) sub = (s.label || ('Deliver to ' + s.name)) + ' · ' + t.done + '/' + t.target + ' · ' + mm; }
    else if (t.kind === 'serve') sub = (t.carrying ? 'Take the plate to the marked table' : t.orders.length ? 'Pick up at the pass' : 'Waiting for orders') + ' · ' + t.done + '/' + t.target + ' · ' + mm;
    else if (t.kind === 'haul') sub = (t.carrying ? 'Carry it to the marked spot' : 'Grab a case') + ' · ' + t.done + '/' + t.target + ' · ' + mm;
    return { title: (t.spec.gig ? 'Gig — ' : 'On shift — ') + t.title, sub, progress: t.done / t.target };
  };

  /* ====================================================================== card dealing minigame ('deal') */
  HC.minigames.def('deal', {
    name: 'Blackjack Table', help: 'Settle each hand against the dealer: pay winners, take losers, push ties. Busts always lose.',
    setup(ctx) {
      const r = ctx.rng, L = ctx.level, el = ctx.el; ctx.cfg.target = Math.round(ctx.secs / (3.3 - L * 0.3));
      const acts = L >= 3 ? ['Pay', 'Take', 'Push', 'Pay 3:2'] : ['Pay', 'Take', 'Push'];
      const tableEl = h('div.job-deal'), btns = h('div.row', { style: { justifyContent: 'center', gap: '10px' } });
      el.appendChild(tableEl); el.appendChild(btns);
      let hands = [], dealer = 0, dealerCards = [], idx = 0, lock = false;
      const card = (v) => h('div.job-cardv', String(v));
      const split = (tot, n) => { const out = []; let rem = tot; for (let i = 0; i < n - 1; i++) { const lo = Math.max(2, rem - 10 * (n - 1 - i)), hi = Math.min(10, rem - 2 * (n - 1 - i)); const v = lo + r.i(Math.max(1, hi - lo + 1)); out.push(v); rem -= v; } out.push(rem); return out.map((v) => (v === 10 ? r.pick(['10', 'J', 'Q', 'K']) : v)); };
      const cardsFor = (tot) => split(tot, tot > 20 ? 3 : r.pick([2, 3]));
      const right = (hd) => { if (hd.tot > 21) return 1; if (hd.bj && dealer !== 21) return L >= 3 ? 3 : 0; if (dealer > 21) return 0; return hd.tot > dealer ? 0 : hd.tot < dealer ? 1 : 2; };
      function deal() {
        dealer = r.pick([17, 18, 19, 20, 21, 22, 23, 24, 18, 19]); dealerCards = cardsFor(dealer); const n = Math.min(4, 2 + (L >= 2 ? 1 : 0) + (L >= 4 ? 1 : 0)); hands = [];
        for (let i = 0; i < n; i++) { const bj = L >= 3 && r.chance(0.14); const tot = bj ? 21 : r.pick([14, 16, 17, 18, 19, 20, 21, 22, 23, 25, 19, 20, 18]); hands.push({ tot, bj, cards: bj ? ['A', r.pick(['K', 'Q', 'J', '10'])] : cardsFor(tot), bet: r.pick([5, 10, 25, 50, 100]) * (L >= 4 ? 5 : 1), res: null }); }
        idx = 0; paint();
      }
      function paint() {
        tableEl.textContent = '';
        tableEl.appendChild(h('div.job-dealer', [h('div.cap', 'Dealer'), h('div.row', { style: { justifyContent: 'center' } }, dealerCards.map(card)), h('div.num.' + (dealer > 21 ? 'neg' : 'acc'), dealer > 21 ? 'BUST ' + dealer : String(dealer))]));
        tableEl.appendChild(h('div.job-seats', hands.map((hd, i) => h('div.job-seat' + (i === idx ? '.on' : '') + (hd.res === true ? '.ok' : hd.res === false ? '.no' : ''), [h('div.row', { style: { justifyContent: 'center' } }, hd.cards.map(card)), h('div.num', hd.tot > 21 ? 'bust' : hd.bj ? 'blackjack' : String(hd.tot)), h('div.xs.mut', 'bet ' + HC.money(hd.bet))]))));
      }
      function choose(a) {
        if (lock || idx >= hands.length) return; const hd = hands[idx], ok = right(hd) === a; hd.res = ok; ctx.tally(ok); idx++;
        if (idx >= hands.length) { lock = true; paint(); setTimeout(() => { lock = false; if (ctx.timeLeft > 0) deal(); }, 420); } else paint();
      }
      acts.forEach((a, i) => btns.appendChild(h('button.btn.big', { onclick: () => choose(i) }, [h('span.kbd', String(i + 1)), ' ' + a])));
      ctx.onKey((k) => { const i = '1234'.indexOf(k); if (i >= 0 && i < acts.length) choose(i); });
      ctx.dbg = { answer: () => (idx < hands.length ? right(hands[idx]) : -1), choose };
      deal();
    }
  });

  /* ====================================================================== independent income */
  function gigCard(o) { return h('div.card', [h('div.row.sb.top', [h('div.grow', [h('div.h2', o.title), h('div.sm.mut', o.desc)]), h('div.num.acc', o.pay)]), h('div.row.sb', { style: { marginTop: '8px' } }, [h('div.xs.mut', o.note || ''), h('button.btn.pri.sm', { disabled: !!o.disabled, onclick: o.go }, o.btn || 'Start')])]); }
  function dayCount(k, max) { const s = S()[k]; if (s.day !== HC.time.day) { s.day = HC.time.day; s.n = 0; } return { n: s.n, left: max - s.n, use: () => { s.n++; } }; }
  function payGig(amount, desc, to, hours, score, extra) {
    amount = Math.round(amount * 100) / 100;
    const e = HC.bank.earn(amount, { desc, cat: to === 'cash' ? 'tips' : 'wages', to }) || {};
    S().total = (S().total || 0) + amount - (e.fee || 0); S().earned[extra && extra.name ? extra.name : 'Gigs'] = (S().earned[extra && extra.name ? extra.name : 'Gigs'] || 0) + amount - (e.fee || 0);
    HC.bus.emit('gigEnd', { pay: amount, score });
    summary({ title: 'Gig done', name: desc, score, lines: [[hours + ' h of work', amount], e.fee ? ['Cheque-cashing fee (no bank account)', -e.fee] : null], net: amount - (e.fee || 0), note: '', paidTo: to === 'cash' || e.src === 'cash' ? 'cash' : 'your bank account', xp: extra && extra.xp ? extra.xp : '' });
  }
  /* freelance gigs at a computer */
  J.freelanceUI = function () {
    const dc = dayCount('gig', 3), lv = HC.player.level('intellect'), fee = (38 + lv * 16 + HC.player.level('business') * 5) * wages();
    const body = h('div.col', [h('div.sm.mut', 'Gigs Online pays per job, by transfer. Up to three a day; harder gigs pay a higher rate, and sharper minds get better clients.'),
      gigCard({ title: 'Take a freelance gig', desc: 'Pick from today\'s board: logo colours, invoice entry, bug triage or proofreading. About two hours.', pay: '~' + $(fee) + ' – ' + $(fee * 1.9), note: dc.left + ' of 3 left today', disabled: dc.left <= 0, go: () => { ctl.close(); dc.use(); HC.hud && HC.hud.setVisible && HC.hud.setVisible(false); HC.minigames.start('freelance', { level: HC.clamp(1 + Math.floor(lv / 2), 1, 5), secs: 55, title: 'Gigs Online' }, (res) => { HC.hud && HC.hud.setVisible && HC.hud.setVisible(true); HC.player.busy = 3; HC.time.skip(120); HC.player.busy = 0; const mult = (res.stats && res.stats.payout) || 0.5 + res.score; HC.player.addSkill('intellect', Math.round(10 + res.score * 12)); HC.player.need('stress', 4); payGig(fee * mult * (res.done ? 1 : 0.5), 'Gigs Online', 'bank', 2, res.score, { xp: '+intellect' }); }); } })]);
    const ctl = HC.ui.modal({ title: 'Gigs Online', sub: 'Freelance marketplace', body, buttons: [{ label: 'Close', cls: 'ghost' }] });
  };
  HC.svc.publicpc = () => HC.ui.choose('Public computer', [{ label: 'Gigs Online', sub: 'Freelance work for pay', onPick: () => J.freelanceUI() }, { label: 'Hirewire', sub: 'Browse job openings', onPick: () => HC.phone.open('jobs') }]);
  /* one-off runs from the Longhaul dispatch board */
  J.depotUI = function () {
    const dc = dayCount('labour', 2), w = wages(), TR = HC.traffic;
    const run = (kind, jobId, pay) => { ctl.close(); dc.use(); const job = D.jobs[jobId], start = HC.time.min; const spec = { job, level: 0, b: 'longhaul', name: 'Longhaul contract', gig: true, task: kind }; const done = (res) => { HC.player.busy = 3; const left = 180 - (HC.time.min - start); if (left > 0) HC.time.skip(left); HC.player.busy = 0; HC.player.need('energy', -8); payGig(pay * (0.4 + 0.6 * res.score) + (res.tips || 0), 'Longhaul delivery contract', 'cash', 3, res.score, { name: 'Longhaul contracts' }); }; if (!startTask(kind, spec, done)) { const g = gameFor(Object.assign({}, spec, { job: Object.assign({}, job, { work: { mode: 'minigame', game: 'dispatch', lvl: 1, secs: 60 } }) })); HC.minigames.start(g.game, Object.assign(g.cfg, { title: 'Dispatch desk — Longhaul' }), (r2) => done({ score: r2.score, tips: 0 })); } };
    const body = h('div.col', [h('div.sm.mut', 'One-off contract runs, paid in cash when the last drop is signed for. Two per day.'),
      gigCard({ title: 'Parcel run', desc: 'Four to six doorstep drops around Rustwater and Old Saltgate, on foot or by bike.', pay: $(46 * w) + ' + tips', note: dc.left + ' of 2 left today', disabled: dc.left <= 0, go: () => run('courier', 'courier', 46 * w) }),
      gigCard({ title: 'Van haul', desc: 'Drive a Longhaul truck to two or three businesses and bring it back in one piece.', pay: $(120 * w), note: TR && TR.spawn ? 'Driving skill helps' : 'Desk dispatch today', disabled: dc.left <= 0, go: () => run('truck', 'trucker', 120 * w) })]);
    const ctl = HC.ui.modal({ title: 'Dispatch board', sub: 'Longhaul Logistics', body, buttons: [{ label: 'Close', cls: 'ghost' }] });
  };
  HC.svc.depot = () => J.depotUI();
  HC.svc.valet = (s) => J.applyUI({ b: s.b || 'parking', jobs: ['valet'] });
  /* Crownline Staffing */
  J.counsellorUI = function () {
    const dc = dayCount('labour', 2), w = wages();
    const labour = (game, title, desc, pay, cfg) => gigCard({ title, desc, pay: $(pay) + ' cash', note: dc.left + ' of 2 left today', disabled: dc.left <= 0, go: () => { ctl.close(); dc.use(); HC.hud && HC.hud.setVisible && HC.hud.setVisible(false); HC.minigames.start(game, Object.assign({ level: 1, secs: 45, title: 'Day labour — ' + title }, cfg || {}), (res) => { HC.hud && HC.hud.setVisible && HC.hud.setVisible(true); HC.player.busy = 3; HC.time.skip(180); HC.player.busy = 0; HC.player.need('energy', -10); HC.player.need('hygiene', -8); payGig(pay * (0.5 + 0.5 * res.score) * (res.done ? 1 : 0.6), 'Crownline day labour', 'cash', 3, res.score, { name: 'Day labour' }); }); } });
    const taxi = J.openings('longhaul').find((o) => o.job === 'taxi'), can = taxi && J.canApply(taxi.key, 'taxi');
    const hot = J.openings().filter((o) => o.hiring && J.requirementsMet(o.job).ok && !(S().cur && S().cur.key === o.key && S().cur.id === o.job)).sort((a, b2) => J.payRate(b2.job, 0).perShift - J.payRate(a.job, 0).perShift).slice(0, 8);
    const body = h('div.col', [
      h('div.cap', 'Cash today'), labour('clean', 'Office clean-up', 'Three hours with a mop in a Crown Exchange lobby.', 38 * w), labour('stock', 'Stockroom shift', 'Unload and face shelves for a shop that is short today.', 44 * w), labour('sort', 'Parcel sorting', 'Cover a gap on the Longhaul belt.', 41 * w),
      h('div.cap', { style: { marginTop: '6px' } }, 'We place drivers'),
      taxi ? h('div.card', [h('div.row.sb', [h('div', [h('div.h2', 'Taxi driver — Verity Cab'), h('div.sm.mut', 'Cab collected at the Longhaul yard in Rustwater. Clock in there.')]), h('div.num.acc', J.fmtPay('taxi', 0) + ' + fares')]), h('div.row.sb', { style: { marginTop: '8px' } }, [h('div.sm.' + (can.ok ? 'pos' : 'mut'), can.ok ? 'Hiring now.' : can.why), h('button.btn.pri.sm', { disabled: !can.ok, onclick: () => { ctl.close(); interview(taxi.emp, 'taxi', (ok, res) => afterInterview(taxi, ok, res)); } }, 'Interview now')])]) : null,
      h('div.cap', { style: { marginTop: '6px' } }, 'Best openings you qualify for'),
      h('div.list', hot.length ? hot.map((o) => h('div.li', [h('div.grow', [h('div.t', D.jobs[o.job].ladder[0].title), h('div.s', o.emp.name + ' · ' + (HC.data.districts[o.emp.def.district] ? HC.data.districts[o.emp.def.district].name : ''))]), h('div.num.sm', J.fmtPay(o.job, 0)), h('button.btn.sm', { onclick: () => { const b2 = world.city.bById[o.b]; if (b2) { P().waypoint = { x: b2.door.tx * T + 8, y: b2.door.ty * T + 8, label: o.emp.def.name }; HC.ui.toast('Waypoint set: ' + o.emp.def.name, 'good'); } } }, 'Go')])) : [h('div.empty', 'Nothing matches right now. A qualification opens most doors.')]),
      h('div.cap', { style: { marginTop: '6px' } }, 'Advice'), h('div.sm.mut', 'Certificates from Verity Community College (Old Saltgate) unlock the trades in weeks: mechanic, electrician, bartender, security, a CDL for trucks. Degrees take longer and cost more, and they are the only way onto the upper floors of Crown Exchange. Open the Hirewire app and tap Paths to see what unlocks what.')
    ]);
    const ctl = HC.ui.modal({ title: 'Crownline Staffing', sub: 'Job counsellor', size: 'wide', body, buttons: [{ label: 'Close', cls: 'ghost' }] });
  };
  HC.svc.jobs = () => J.counsellorUI();

  /* which jobs each qualification opens (for the app + counsellor) */
  J.paths = function () {
    const m = {}; for (const j of Object.values(D.jobs)) for (const q of (j.requires && j.requires.quals) || []) (m[q] = m[q] || []).push(j.id);
    return Object.keys(D.qualNames).map((q) => ({ qual: q, name: D.qualNames[q], have: hasQual(q), jobs: m[q] || [] }));
  };
  J.debug = { get shift() { return shift; }, get task() { return task; }, hire: (key, jobId) => hire(J.emp(key), jobId), start: startShift, finish: (score) => { if (task) { task.done = Math.round(task.target * score); task.q = task.done; endTask(false); } } };
})();
