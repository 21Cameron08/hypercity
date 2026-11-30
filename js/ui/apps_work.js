/* HYPERCITY — "Hirewire": the jobs app (openings, your job, applications, career history, qualification paths).
   Also injects the small stylesheet (classes prefixed job-) used by the employment modals in sim/jobs.js. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, D = HC.data, J = HC.jobs;
  if (!J) return;

  const css = `
  .job-stars { font: 700 20px/1 var(--f-disp); letter-spacing: 3px; color: var(--line); } .job-stars .on { color: var(--acc); }
  .job-quote { border-left: 3px solid var(--acc); padding: 6px 10px; background: var(--bg2); border-radius: 0 6px 6px 0; font-style: italic; color: var(--fg); font-size: 13px; }
  .job-deal { display: flex; flex-direction: column; gap: 18px; align-items: center; justify-content: center; flex: 1; padding: 8px 0; }
  .job-dealer { text-align: center; display: flex; flex-direction: column; gap: 6px; align-items: center; }
  .job-seats { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
  .job-seat { background: #173d2a; border: 2px solid #2f6b47; border-radius: 10px; padding: 10px 12px; min-width: 104px; text-align: center; display: flex; flex-direction: column; gap: 4px; opacity: .6; transition: transform .1s, opacity .1s, border-color .1s; }
  .job-seat.on { opacity: 1; border-color: var(--acc); transform: translateY(-4px); box-shadow: 0 6px 18px rgba(0,0,0,.4); } .job-seat.ok { border-color: var(--good); opacity: .85; } .job-seat.no { border-color: var(--bad); opacity: .85; }
  .job-cardv { width: 24px; height: 32px; border-radius: 4px; background: #f4efe6; color: #16121f; font: 700 13px/32px var(--f-mono); text-align: center; margin: 0 2px; box-shadow: 0 2px 0 rgba(0,0,0,.35); }
  .job-hero { background: linear-gradient(135deg, #1f3a5c, #15121f 80%); border: 1px solid #2f5a8a; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 4px; }
  .job-hero .big { font: 600 19px/1.15 var(--f-disp); letter-spacing: .02em; }
  .job-chips { display: flex; gap: 6px; flex-wrap: wrap; } .job-chip { padding: 4px 9px; border-radius: 99px; border: 1px solid var(--line); background: var(--bg2); font: 600 11px var(--f-body); color: var(--mut); cursor: pointer; } .job-chip.on { background: #1f3a5c; border-color: #4f8fd0; color: #dbeaff; }
  .job-rung { display: grid; grid-template-columns: 18px 1fr auto; gap: 8px; align-items: center; padding: 6px 2px; border-bottom: 1px solid #2a2540; font-size: 13px; } .job-rung:last-child { border-bottom: 0; }
  .job-rung .dot { width: 10px; height: 10px; border-radius: 5px; border: 2px solid var(--line); margin-left: 3px; } .job-rung.cur .dot { background: var(--acc); border-color: var(--acc); } .job-rung.past .dot { background: var(--good); border-color: var(--good); }
  .job-req { display: flex; gap: 8px; align-items: baseline; font-size: 13px; padding: 2px 0; } .job-req b { width: 14px; text-align: center; }
  .job-tier { font: 600 9px/1.5 var(--f-mono); letter-spacing: .1em; text-transform: uppercase; padding: 1px 6px; border-radius: 4px; }
  .job-tier.entry { background: #2a2540; color: var(--mut); } .job-tier.skilled { background: #123c44; color: var(--acc2); } .job-tier.pro { background: #46330f; color: var(--acc); }
  `;
  document.head.appendChild(h('style', { text: css }));

  const dist = (def) => (def && D.districts[def.district] ? D.districts[def.district].name : '');
  const tierTag = (t) => h('span.job-tier.' + t, t === 'pro' ? 'professional' : t);
  function waypoint(b, label) { const bb = HC.world.city.bById[b]; if (!bb) return; HC.state.player.waypoint = { x: bb.door.tx * 16 + 8, y: bb.door.ty * 16 + 8, label }; HC.ui.toast('Waypoint set: ' + label, 'good'); }
  const TABS = [['open', 'Openings'], ['mine', 'My job'], ['apps', 'Applied'], ['career', 'Career'], ['paths', 'Paths']];

  function render(view, ctx) {
    if (ctx.view === 'job') return jobView(view, ctx);
    const tab = ctx.params.tab || (J.current() ? 'mine' : 'open');
    view.appendChild(h('div.tabs', TABS.map((t) => h('button.tab' + (t[0] === tab ? '.on' : ''), { onclick: () => ctx.replace('main', Object.assign({}, ctx.params, { tab: t[0] })) }, t[1]))));
    ({ open: openings, mine, apps, career, paths })[tab](view, ctx);
  }

  function openings(view, ctx) {
    const f = ctx.params, tier = f.tier || 'all', qual = !!f.qual;
    const set = (o) => ctx.replace('main', Object.assign({}, f, o));
    view.appendChild(h('div.job-chips', [['all', 'All'], ['entry', 'Entry'], ['skilled', 'Skilled'], ['pro', 'Professional']].map((t) => h('span.job-chip' + (tier === t[0] ? '.on' : ''), { onclick: () => set({ tier: t[0] }) }, t[1])).concat([h('span.job-chip' + (qual ? '.on' : ''), { onclick: () => set({ qual: !qual }) }, 'I qualify')])));
    const cur = J.current();
    let rows = J.openings().map((o) => ({ o, job: D.jobs[o.job], ok: J.requirementsMet(o.job).ok, pay: J.payRate(o.job, 0).perShift }));
    rows = rows.filter((r) => (tier === 'all' || r.job.tier === tier) && (!qual || r.ok) && !(cur && cur.key === r.o.key && cur.id === r.o.job));
    rows.sort((a, b) => (b.o.hiring && b.ok ? 1 : 0) - (a.o.hiring && a.ok ? 1 : 0) || (b.o.hiring ? 1 : 0) - (a.o.hiring ? 1 : 0) || b.pay - a.pay);
    const nHiring = rows.filter((r) => r.o.hiring).length;
    view.appendChild(h('div.xs.mut', nHiring + ' roles hiring this week across Port Verity' + (HC.econ && HC.econ.unemployment > 0.085 ? ' — a tight market.' : '.')));
    const list = h('div.list');
    for (const r of rows.slice(0, 80)) {
      list.appendChild(h('div.li.click', { style: r.o.hiring ? null : { opacity: 0.5 }, onclick: () => ctx.push('job', { key: r.o.key, job: r.o.job }) }, [
        h('div.grow', [h('div.t', r.job.ladder[0].title), h('div.s', r.o.emp.name + ' · ' + dist(r.o.emp.def)), h('div.row', { style: { gap: '5px', marginTop: '3px' } }, [tierTag(r.job.tier), r.o.hiring ? null : h('span.pill', 'no openings'), r.ok ? null : h('span.pill.bad', 'not qualified')])]),
        h('div.col', { style: { alignItems: 'flex-end', gap: '1px' } }, [h('div.num.sm.acc', J.fmtPay(r.o.job, 0)), h('div.xs.mut', '~' + HC.money(Math.round(r.pay)) + ' / shift')])
      ]));
    }
    if (!rows.length) list.appendChild(h('div.empty', 'No roles match those filters.'));
    view.appendChild(list);
  }

  function jobView(view, ctx) {
    const e = J.emp(ctx.params.key), job = D.jobs[ctx.params.job]; if (!e || !job) { view.appendChild(h('div.empty', 'This listing has gone.')); return; }
    ctx.title(job.ladder[0].title);
    const cur = J.current(), mine = cur && cur.key === e.key && cur.id === job.id, can = J.canApply(e.key, job.id), reqs = J.reqList(job.id);
    const app = HC.state.jobs.apps.find((a) => a.key === e.key && a.job === job.id && (a.status === 'sent' || a.status === 'invite'));
    view.appendChild(h('div.job-hero', [h('div.row.sb', [tierTag(job.tier), h('span.xs.mut', dist(e.def))]), h('div.big', job.ladder[0].title), h('div.sm', e.name), h('div.sm.mut', job.desc)]));
    view.appendChild(h('div.card', [h('div.cap', 'Career ladder'), h('div', { style: { marginTop: '4px' } }, job.ladder.map((r, i) => h('div.job-rung' + (mine && i === cur.level ? '.cur' : mine && i < cur.level ? '.past' : ''), [h('i.dot'), h('div', [h('div', r.title), r.shifts ? h('div.xs.mut', 'next step after ' + r.shifts + ' shifts and a solid record') : h('div.xs.mut', 'top of the ladder')]), h('div.num', J.fmtPay(job.id, i))])))]));
    const sh1 = J.payRate(job.id, 0).perShift, shTop = J.payRate(job.id, job.ladder.length - 1).perShift;
    view.appendChild(h('div.card', [h('div.cap', 'The work'), h('div.kv', [h('span', 'Shift'), h('span', job.hours + ' hours')]), h('div.kv', [h('span', 'Clock in'), h('span', J.windowText(job))]), h('div.kv', [h('span', 'Days'), h('span', J.daysText(job))]), h('div.kv', [h('span', 'Weekly minimum'), h('span', job.min + ' shifts')]), h('div.kv', [h('span', 'Per shift'), h('span', HC.money(Math.round(sh1)) + ' → ' + HC.money(Math.round(shTop)))]), job.tips ? h('div.xs.acc', 'Plus cash tips that follow your rating.') : null, job.commission ? h('div.xs.acc', 'Plus commission on what you close.') : null]));
    view.appendChild(h('div.card', [h('div.cap', 'Requirements'), reqs.length ? h('div', { style: { marginTop: '4px' } }, reqs.map((r) => h('div.job-req', [h('b.' + (r.ok ? 'pos' : 'neg'), r.ok ? '✓' : '✗'), h('span', r.label)]))) : h('div.sm.mut', { style: { marginTop: '4px' } }, 'None. Turn up clean and on time.')]));
    view.appendChild(h('div.card', [h('div.cap', 'Employer'), h('div.kv', [h('span', e.def.name), h('span', HC.world.isOpen(e.def) ? 'open now' : 'closed now')]), h('div.kv', [h('span', 'Hours'), h('span', e.def.hours[0] === 0 && e.def.hours[1] >= 24 ? '24 hours' : HC.world.fmtHour(e.def.hours[0]) + ' – ' + HC.world.fmtHour(e.def.hours[1]))])]));
    view.appendChild(h('div.row', [h('button.btn.grow', { onclick: () => waypoint(e.b, e.def.name) }, 'Set waypoint'),
      mine ? h('button.btn.bad.grow', { onclick: () => J.quit() }, 'Quit')
        : h('button.btn.pri.grow', { disabled: !!app || !J.requirementsMet(job.id).ok, onclick: () => { if (J.applyByPhone(e.key, job.id)) ctx.refresh(); } }, app ? (app.status === 'invite' ? 'Interview invited' : 'Applied') : 'Apply')]));
    view.appendChild(h('div.xs.mut.center', mine ? 'This is your job.' : app && app.status === 'invite' ? 'They want to meet you. Ask for the manager in person.' : can.ok ? 'Apply here and wait for a reply, or walk in and ask for the manager.' : can.why));
  }

  function mine(view, ctx) {
    const c = J.current();
    if (!c) { view.appendChild(h('div.empty', [h('div', 'You are not employed.'), h('div.xs', { style: { marginTop: '6px' } }, 'Browse Openings, or walk into any business and ask at the manager\'s desk. Crownline Staffing in One Crown Plaza pays cash for day labour.')])); return; }
    const job = D.jobs[c.id], name = J.empName(c.b, c.floor), st = J.shiftState(), rung = job.ladder[c.level], exp = HC.state.jobs.exp[c.id] || 0;
    view.appendChild(h('div.job-hero', [h('div.row.sb', [tierTag(job.tier), h('span.xs.mut', 'since ' + HC.time.date(c.hiredDay))]), h('div.big', rung.title), h('div.sm', name), h('div.num.acc', J.fmtPay(c.id, c.level) + ' · ~' + HC.money(Math.round(J.payRate(c.id, c.level).perShift)) + ' per shift')]));
    view.appendChild(h('div.card' + (st.ok ? '.hl' : ''), [h('div.cap', 'Next shift'), h('div', { style: { marginTop: '3px' } }, J.onShift() ? 'You are on shift right now.' : st.ok ? 'You can clock in now.' : st.why), h('div.xs.mut', 'Clock in ' + J.windowText(job) + ' · ' + J.daysText(job) + ' · ' + job.hours + ' h')]));
    const bar = (label, v, max, cls, txt) => h('div.col', { style: { gap: '3px' } }, [h('div.row.sb.xs', [h('span.mut', label), h('span.num', txt)]), h('div.bar' + (cls ? '.' + cls : ''), h('i', { style: { width: HC.clamp((v / max) * 100, 0, 100) + '%' } }))]);
    const card = h('div.card', { style: { display: 'flex', flexDirection: 'column', gap: '9px' } }, [
      bar('This week', c.weekShifts, job.min, c.weekShifts >= job.min ? 'good' : '', c.weekShifts + ' / ' + job.min + ' shifts'),
      bar('Performance', c.perf, 1, c.perf >= 0.6 ? 'good' : 'bad', Math.round(c.perf * 100) + '%'),
      c.level < job.ladder.length - 1 ? bar('Promotion to ' + job.ladder[c.level + 1].title, exp, rung.shifts, 'cy', Math.min(exp, rung.shifts) + ' / ' + rung.shifts + ' shifts') : h('div.xs.acc', 'Top of the ladder.'),
      c.warns ? h('div.sm.neg', 'Written warnings: ' + c.warns + ' of 3') : h('div.xs.mut', 'No warnings on file.')
    ]);
    view.appendChild(card);
    view.appendChild(h('div.row', [h('button.btn.grow', { onclick: () => waypoint(c.b, D.buildings[c.b].name) }, 'Go to work'), h('button.btn.grow', { onclick: () => ctx.push('job', { key: c.key, job: c.id }) }, 'Details'), h('button.btn.bad', { onclick: () => J.quit() }, 'Quit')]));
  }

  function apps(view) {
    const a = HC.state.jobs.apps, PILL = { sent: ['', 'awaiting reply'], invite: ['good', 'interview invited'], rejected: ['bad', 'declined'], hired: ['acc', 'hired'], expired: ['', 'expired'] };
    if (!a.length) { view.appendChild(h('div.empty', 'No applications yet. Apply from any listing; replies arrive by message within a few hours.')); return; }
    view.appendChild(h('div.list', a.map((x) => { const e = J.emp(x.key), job = D.jobs[x.job], p = PILL[x.status] || PILL.sent; return h('div.li', [h('div.grow', [h('div.t', job ? job.ladder[0].title : x.job), h('div.s', (e ? e.name : '') + ' · ' + HC.time.ago(x.t))]), h('span.pill' + (p[0] ? '.' + p[0] : ''), p[1]), x.status === 'invite' && e ? h('button.btn.sm', { onclick: () => waypoint(e.b, e.def.name) }, 'Go') : null]); })));
  }

  function career(view) {
    const s = HC.state.jobs, earned = Object.keys(s.earned).map((k) => [k, s.earned[k]]).sort((a, b) => b[1] - a[1]);
    view.appendChild(h('div.job-hero', [h('div.cap', 'Lifetime earnings from work'), h('div.big.num', HC.money(Math.round(s.total || 0))), h('div.xs.mut', (HC.state.stats.shifts || 0) + ' shifts worked')]));
    if (earned.length) view.appendChild(h('div.card', [h('div.cap', 'By employer')].concat(earned.slice(0, 10).map((e) => h('div.kv', [h('span', e[0]), h('span', HC.money(Math.round(e[1])))])))));
    const exp = Object.keys(s.exp).filter((k) => D.jobs[k]).sort((a, b) => s.exp[b] - s.exp[a]);
    if (exp.length) view.appendChild(h('div.card', [h('div.cap', 'Experience')].concat(exp.map((k) => h('div.kv', [h('span', D.jobs[k].name), h('span', s.exp[k] + ' shifts')])))));
    view.appendChild(h('div.cap', 'History'));
    view.appendChild(s.history.length ? h('div.list', s.history.map((x) => h('div.li', [h('div.grow', [h('div.t', x.title), h('div.s', x.employer + ' · ' + HC.time.date(x.from) + ' – ' + HC.time.date(x.to) + ' · ' + x.shifts + ' shifts')]), h('span.pill' + (x.fired ? '.bad' : ''), x.fired ? 'let go' : x.reason === 'quit' ? 'resigned' : 'moved on')]))) : h('div.empty', 'Your work history will build up here.'));
  }

  function paths(view) {
    view.appendChild(h('div.sm.mut', 'Qualifications are earned at Verity Community College on Canal St. Certificates take days; degrees take weeks and real money, and nothing else gets you above the fourth floor.'));
    view.appendChild(h('button.btn.wide', { onclick: () => waypoint('college', 'Verity Community College') }, 'Set waypoint to the college'));
    const open = Object.values(D.jobs).filter((j) => !(j.requires && j.requires.quals && j.requires.quals.length)).sort((a, b) => J.payRate(a.id, 0).perShift - J.payRate(b.id, 0).perShift);
    view.appendChild(h('div.card', [h('div.row.sb', [h('div.h2', 'No paperwork needed'), h('span.pill.good', 'open to you')]), h('div.xs.mut', { style: { margin: '4px 0' } }, open.map((j) => j.name).join(' · '))]));
    for (const p of J.paths()) {
      const jobs = p.jobs.map((id) => D.jobs[id]);
      view.appendChild(h('div.card', [h('div.row.sb', [h('div.h2', p.name), h('span.pill' + (p.have ? '.good' : ''), p.have ? 'earned' : 'not yet')]),
        h('div', { style: { marginTop: '4px' } }, jobs.map((j) => h('div.kv', [h('span', j.name), h('span', J.fmtPay(j.id, 0) + ' → ' + J.fmtPay(j.id, j.ladder.length - 1))])))]));
    }
  }

  HC.phone.register({
    id: 'jobs', name: 'Hirewire', icon: 'work', color: '#2f6fb8', order: 30,
    badge() { const s = HC.state && HC.state.jobs; if (!s) return 0; return s.apps.filter((a) => a.status === 'invite').length + (J.current() && J.shiftState().ok ? 1 : 0); },
    render
  });
})();
