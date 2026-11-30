const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message)); page.on('console', (m) => m.type() === 'error' && console.log('CERR', m.text()));
  await page.goto('file://' + __dirname + '/harness.html');
  const r = await page.evaluate(async () => {
    const out = [];
    for (let k = 0; k < 4; k++) {
      const r = await T.render(6, (e) => e.setAmbience({ district: 'downtown', indoor: 'home', crowd: 0.5, traffic: 0.5 }, true), { tick: 0.1 });
      const d = r.buf.getChannelData(0); let pk = 0, at = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > pk) { pk = Math.abs(d[i]); at = i; }
      const win = []; for (let s = 0; s < 6; s += 0.5) win.push(+T.measure(r.buf, s, s + 0.5).peak.toFixed(3));
      out.push({ pk: +pk.toFixed(3), at: +(at / 44100).toFixed(3), win });
    }
    // layers alone
    const solo = {};
    for (const p of [{ indoor: 'home' }, { district: 'downtown', traffic: 0.5 }, {}]) { const r = await T.render(5, (e) => e.setAmbience(p, true), {}); solo[JSON.stringify(p)] = [T.measure(r.buf, 0, 0.4).peak.toFixed(3), T.measure(r.buf, 0.5).peak.toFixed(3), T.measure(r.buf, 0.5).rms.toFixed(4)]; }
    return { out, solo };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
