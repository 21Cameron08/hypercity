const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto('file://' + __dirname + '/harness.html');
  const r = await page.evaluate(async () => {
    const r = await T.render(3, (e) => e.setAmbience({ indoor: 'home' }, true), { tick: 0.1 });
    const d = r.buf.getChannelData(0), d1 = r.buf.getChannelData(1); const seg = (t0) => { const o = []; for (let i = Math.floor(t0 * 44100); i < Math.floor(t0 * 44100) + 900; i += 30) { let m = 0; for (let j = 0; j < 30; j++) m = Math.max(m, Math.abs(d[i + j]), Math.abs(d1[i + j])); o.push(+m.toFixed(3)); } return o.join(' '); };
    return { a: seg(1.028), b: seg(2.028) };
  });
  console.log(r.a); console.log(r.b); await b.close();
})();
