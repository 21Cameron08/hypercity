const { chromium } = require('playwright');
(async () => {
  const [name, kinds, night, extra] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1, viewport: { width: 1220, height: 800 } });
  let errs = 0; p.on('console', (m) => { if (m.type() === 'error') { errs++; console.log('CONSOLE ERROR:', m.text()); } }); p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR:', e.message); });
  const S = '/tmp/claude-0/-home-user-hypercity/1b6f4ad0-1be7-52ab-9c01-a74a31d025db/scratchpad/props';
  await p.goto('file://' + S + '/sheet.html?kinds=' + (kinds || '') + '&night=' + (night || 0) + (extra || ''));
  await p.waitForFunction('window.DONE', null, { timeout: 15000 });
  const el = await p.$('#c'); await el.screenshot({ path: S + '/' + name + '.png' });
  const sz = await p.evaluate(() => [document.getElementById('c').width, document.getElementById('c').height]);
  console.log(name, sz.join('x'), 'errors:', errs);
  await b.close(); process.exit(errs ? 1 : 0);
})();
