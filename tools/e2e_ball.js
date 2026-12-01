// Dev check: streetball — a shoot-around driven by real key presses, then a match against a local where the test
// plays offence (walk in, jump shot) and stands still on defence.  usage: node tools/e2e_ball.js [shotDir]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), S = process.argv[2], R = {};
  const shot = (n) => (S ? p.screenshot({ path: S + '/' + n }) : null);
  const SP = [[0, 20], [-30, 24], [30, 24], [0, 42], [-42, 42], [42, 42], [0, 64]];
  await ev(() => { HC.debug.time(13); HC.debug.weather('clear'); HC.debug.cash(500); const a = HC.world.city.areas.find((q) => q.k === 'court' && q.sport); window.CT = a; HC.player.teleport(a.hoop.x, a.hoop.y + 30); });
  await wait(400); await p.mouse.click(640, 360);
  R.prompt = await ev(() => { const sp = HC.state.player; let c = null; for (const f of HC.interactors) { const x = f(HC.world.cur, sp.x, sp.y); if (x && x.verb === 'Play') c = x; } if (!c) return null; c.go(); const m = HC.ui.topModal(), t = m.el.textContent.slice(0, 220); m.close(); return t; });
  // --- shoot-around: 14 shots with real Space presses, hold time varied a little around the top of the jump
  await ev(() => HC.sport.start('practice')); await wait(500);
  for (let i = 0; i < 14; i++) {
    const on = await ev((SP) => { const pr = HC.sport.prac; if (!pr) return false; const s = SP[pr.i]; HC.player.teleport(CT.hoop.x + s[0], CT.hoop.y + 5 + s[1]); return true; }, SP); if (!on) break;
    await wait(250); await p.keyboard.down(' '); await wait(560 + (i % 3) * 25); await p.keyboard.up(' ');
    for (let k = 0; k < 40; k++) { await wait(150); if (await ev(() => !HC.sport.on || (HC.sport.ball.st === 'held' && !HC.sport.prac.wait > 0 && HC.sport.prac.wait <= 0))) break; }
  }
  await wait(600); R.practice = await ev(() => { const m = HC.ui.topModal(), t = m ? m.el.textContent : null; if (m) m.close(); return { result: t, on: HC.sport.on, st: Object.assign({}, HC.state.sport) }; });
  // --- match against Junie for $20
  R.cash0 = await ev(() => HC.state.player.cash);
  await ev(() => HC.sport.start('match', { id: 'junie', name: 'Junie', short: 'Junie', stake: 20, skill: 0.44, line: 'x' })); await wait(1200); await shot('ball_match0.png');
  const log = []; let frames = 0;
  for (let i = 0; i < 260 && (await ev(() => HC.sport.on)); i++) {
    const s = await ev(() => { const m = HC.sport.match, b = HC.sport.ball; return m ? { ph: m.phase, mine: m.off && m.off.who === 'p', held: b.st === 'held', d: Math.round(Math.hypot(HC.state.player.x - CT.hoop.x, HC.state.player.y - CT.hoop.y - 5)), sc: m.score.join('-') } : null; }); if (!s) break;
    if (s.ph === 'live' && s.mine && s.held) {
      if (s.d > 34) { await p.keyboard.down('w'); await p.keyboard.down('Shift'); await wait(260); await p.keyboard.up('w'); await p.keyboard.up('Shift'); if (frames++ === 1) await shot('ball_drive.png'); }
      else { await p.keyboard.down(' '); await wait(585); if (frames++ < 6) await shot('ball_jump' + frames + '.png'); await p.keyboard.up(' '); await wait(900); }
    } else { if (s.ph === 'live' && !s.mine && frames++ % 9 === 0) await shot('ball_def' + frames + '.png'); await wait(200); }
    if (!log.length || log[log.length - 1] !== s.sc) log.push(s.sc);
  }
  await wait(500);
  R.match = await ev(() => { const m = HC.ui.topModal(), t = m ? m.el.textContent : null; if (m) m.close(); return { result: t, on: HC.sport.on, st: Object.assign({}, HC.state.sport), cash: HC.state.player.cash, pose: HC.player.pose, frozen: HC.player.frozen, opp: HC.npc.customs.filter((a) => !a.gone).map((a) => a.name) }; });
  R.scores = log;
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? [...new Set(errs)].slice(0, 6).join('\n') : 'ok'); await b.close();
})();
