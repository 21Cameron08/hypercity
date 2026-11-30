const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/h.html');
  const out = await p.evaluate(async () => {
    const res = {}; const types = ['ledger', 'code', 'analyst', 'loans', 'legal', 'triage', 'manage', 'trade', 'dispatch', 'exam'];
    res.defs = Object.keys(HC.minigames.defs);
    // every exam template must produce a valid question, 20 rolls each
    let bad = []; const r = HC.RNG(7);
    for (const s in HC.minigames._office.EXAMS) { const pool = HC.minigames._office.EXAMS[s]; res['n_' + s] = pool.length; pool.forEach((f, i) => { for (let k = 0; k < 20; k++) { try { const q = f(r); if (q.type === 'mc' && (q.a.length !== 4 || new Set(q.a.map(String)).size !== 4)) bad.push(s + '#' + i + ' dup/len ' + JSON.stringify(q.a)); if (!q.q) bad.push(s + '#' + i + ' noq'); } catch (e) { bad.push(s + '#' + i + ' ' + e.message); } } }); }
    res.bad = bad.slice(0, 12); res.badCount = bad.length;
    // each game starts at levels 1,3,5 and survives 400ms
    for (const t of types) for (const lv of [1, 3, 5]) { await new Promise((ok) => { let done = false; HC.minigames.start(t, { level: lv, secs: 30, subject: 'law' }, (rr) => { res[t + lv] = +rr.score.toFixed(2); if (!done) { done = true; ok(); } }); setTimeout(() => { if (HC.minigames.active) HC.minigames.active.end(false); }, 400); }); }
    return res;
  });
  console.log(JSON.stringify(out)); console.log('ERRORS', errs.length, errs.slice(0, 8).join(' | '));
  await b.close();
})();
