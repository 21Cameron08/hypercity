const { chromium } = require('playwright');
(async () => {
  const R = '/home/user/hypercity';
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.setContent('<canvas id="game"></canvas><div id="ui"></div>');
  for (const f of ['js/core/boot.js', 'js/core/pixel.js', 'js/ui/kit.js', 'js/ui/minigames.js', 'js/ui/mg_service.js']) await p.addScriptTag({ path: R + '/' + f });
  const out = await p.evaluate(async () => {
    HC.ui.init(); HC.newState(); const res = {};
    for (const t of Object.keys(HC.minigames.defs)) {
      try { let got = null; HC.minigames.start(t, { level: 3, secs: 0.4 }, (r) => { got = r; }); await new Promise((r) => setTimeout(r, 1300)); res[t] = got ? 'ok score=' + got.score.toFixed(2) : 'no-callback'; } catch (e) { res[t] = 'ERR ' + e.message; }
    }
    return res;
  });
  console.log(JSON.stringify(out, null, 1)); console.log('errors:', errs.length, errs.slice(0, 8).join('\n'));
  await b.close();
})();
