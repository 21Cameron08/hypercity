const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto('file://' + __dirname + '/harness.html');
  const r = await page.evaluate(async () => {
    const res = {};
    const run = async (label, p, n) => { const pk = []; for (let k = 0; k < n; k++) { const r = await T.render(3, (e) => e.setAmbience(p, true), { tick: 0.1 }); const d = r.buf.getChannelData(0); let m = 0, at = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); at = i; } pk.push(m.toFixed(3) + '@' + (at / 44100).toFixed(3)); } res[label] = pk; };
    await run('home only (no district)', { indoor: 'home' }, 6);
    await run('home downtown traffic', { district: 'downtown', indoor: 'home', traffic: 0.5 }, 6);
    await run('office downtown', { district: 'downtown', indoor: 'office', traffic: 0.5 }, 6);
    await run('outdoor downtown', { district: 'downtown', traffic: 0.5 }, 6);
    return res;
  });
  console.log(JSON.stringify(r, null, 1)); await b.close();
})();
