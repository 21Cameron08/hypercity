// Dev helper: load the game in headless Chromium, run a snippet, screenshot, report console errors.
// usage: node tools/play.js out.png "js to eval" [width height] [waitMs] [urlQuery]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, js, w, h, wait, query] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +w || 1440, height: +h || 810 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?' + (query || 'quick=1'));
  await p.waitForTimeout(1500);
  if (js) { const r = await p.evaluate(js); if (r !== undefined) console.log('eval:', JSON.stringify(r)); }
  await p.waitForTimeout(+wait || 900);
  if (out && out !== '-') await p.screenshot({ path: out });
  console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n') : 'ok');
  await b.close();
})();
