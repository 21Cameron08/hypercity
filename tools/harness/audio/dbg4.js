const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto('file://' + __dirname + '/harness.html');
  const r = await page.evaluate(async () => {
    const res = {};
    const run = async (label, mod, fire) => { const pk = []; for (let k = 0; k < 4; k++) { const oc = new OfflineAudioContext(2, 44100 * 2, 44100); const e = new HC.audio._Engine(oc, true); mod(e, oc); oc.suspend(1).then(() => { fire(e, oc.currentTime); oc.resume(); }); const buf = await oc.startRendering(); const d = buf.getChannelData(0); let m = 0, at = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); at = i; } pk.push(m.toFixed(3) + '@' + (at / 44100).toFixed(4)); } res[label] = pk; };
    const tickTone = (e, t) => e.tone({ t: t + 0.03, f: 2600, dur: 0.012, vol: 0.02, dst: e.evIn, pan: 0.4 });
    await run('tone pan -> evIn', () => {}, tickTone);
    await run('tone nopan -> evIn', () => {}, (e, t) => e.tone({ t: t + 0.03, f: 2600, dur: 0.012, vol: 0.02, dst: e.evIn }));
    await run('tone pan, no compressor', (e) => { e.master.disconnect(); e.master.connect(e.post); }, tickTone);
    await run('tone pan -> sfxBus', () => {}, (e, t) => e.tone({ t: t + 0.03, f: 2600, dur: 0.012, vol: 0.02, pan: 0.4 }));
    await run('longer tone dur .1', () => {}, (e, t) => e.tone({ t: t + 0.03, f: 2600, dur: 0.1, vol: 0.02, dst: e.evIn }));
    await run('tone 2nd after warm', (e, oc) => { e.tone({ t: 0.2, f: 2600, dur: 0.012, vol: 0.02, dst: e.evIn }); }, (e, t) => e.tone({ t: t + 0.03, f: 2600, dur: 0.012, vol: 0.02, dst: e.evIn }));
    return res;
  });
  console.log(JSON.stringify(r, null, 1)); await b.close();
})();
