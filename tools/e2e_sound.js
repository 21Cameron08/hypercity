// Dev check: the soundscape director (js/sim/soundscape.js). For each situation it reports what the director
// told the audio engine, which ambience layers are sounding, what music is playing and the measured output
// level (RMS / peak of the master bus), then screenshots the title screen change log.
// usage: node tools/e2e_sound.js [shotDir]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
  await p.goto(url + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), SD = process.argv[2], R = {};
  await p.mouse.click(640, 360); await wait(300);
  R.audio = await ev(() => { HC.audio.init(); const E = HC.audio._engine; if (!E) return { state: HC.audio._state() }; const an = E.ctx.createAnalyser(); an.fftSize = 2048; E.master.connect(an); window.AN = an; window.BUF = new Float32Array(2048); HC.debug.cash(2000); return { state: HC.audio._state(), ready: HC.audio.ready, vol: HC.audio.vol }; });
  const probe = async (name, setup, settle) => {
    await ev(setup); await wait(settle || 1800);
    const lv = []; for (let i = 0; i < 8; i++) { lv.push(await ev(() => { AN.getFloatTimeDomainData(BUF); let s = 0, pk = 0; for (let k = 0; k < BUF.length; k++) { s += BUF[k] * BUF[k]; pk = Math.max(pk, Math.abs(BUF[k])); } return [Math.sqrt(s / BUF.length), pk]; })); await wait(90); }
    const o = await ev(() => { const E = HC.audio._engine, L = {}, q = HC.soundscape.last || {}; for (const k in E.L) if (E.L[k].v > 0.004) L[k] = +E.L[k].v.toFixed(3); const r = (v) => (typeof v === 'number' ? +v.toFixed(2) : v), P2 = {}; for (const k in q) P2[k] = r(q[k]); return { map: HC.world.cur.name || HC.world.cur.id, sent: P2, layers: L, music: HC.soundscape.music, playing: E.mus ? E.mus.style || (E.mus.S && E.mus.name) || true : null }; });
    o.rms = +(lv.reduce((n, x) => n + x[0], 0) / lv.length).toFixed(4); o.peak = +Math.max(...lv.map((x) => x[1])).toFixed(3); R[name] = o;
  };
  const at = (d, hour, wx) => `(() => { if (!HC.world.cur.outdoor) HC.world.exit({ street: true, instant: true }); HC.debug.time(${hour}); HC.debug.weather('${wx}'); const b = HC.world.city.buildings.filter((x) => x.district === '${d}')[2]; HC.player.teleport(b.door.tx * 16 + 8, b.door.ty * 16 + 22); })()`;
  const into = (find, hour, wx) => `(() => { if (!HC.world.cur.outdoor) HC.world.exit({ street: true, instant: true }); HC.debug.time(${hour}); HC.debug.weather('${wx || 'clear'}'); const b = HC.world.city.buildings.find((x) => { const d = x.def; return ${find}; }); HC.world.enter(b.id, null, { instant: true }); })()`;
  await probe('street: Crown Exchange, noon, clear', at('downtown', 12, 'clear'));
  await probe('street: Aurelia Heights, noon, clear', at('hills', 12, 'clear'));
  await probe('street: The Glow, 11pm, clear', at('ent', 23, 'clear'), 2600);
  await probe('street: Rustwater, 10am, clear', at('industrial', 10, 'clear'));
  await probe('dockside by the water, 10am', `(() => { HC.debug.time(10); HC.debug.weather('clear'); const s = HC.world.city.spots.find((q) => q.t === 'dock'); HC.player.teleport(s.x, s.y + 8); })()`);
  await probe('street: Crown Exchange, noon, storm', at('downtown', 12, 'storm'), 5000);
  await probe('cafe during the storm', into(`d.menu === 'cafe'`, 12, 'storm'), 2600);
  await probe('bar, 9pm', into(`d.kind === 'food' && d.menu === 'bar'`, 21), 2600);
  await probe('nightclub, 11pm', into(`d.kind === 'club'`, 23), 2600);
  await probe('grocery shop, noon', into(`d.shop === 'grocery'`, 12), 2600);
  await probe('same shop at 3am during a break-in', `(() => { HC.debug.time(3); HC.under.burg = { b: HC.world.cur.b, name: 'x', tier: 1, end: performance.now() + 1e7, tripped: false, value: 0 }; })()`, 2200);
  R.burgStillOn = await ev(() => !!HC.under.burg); await ev(() => { HC.under.burg = null; });
  await probe('break-in over, shop still shut', `(() => {})()`, 1500);
  await probe('gym', into(`d.kind === 'gym'`, 12), 2600);
  await probe('factory floor', into(`d.kind === 'factory'`, 12), 2200);
  await probe('office', into(`d.kind === 'office'`, 12), 2200);
  await probe('home (rented studio), night', `(() => { if (!HC.world.cur.outdoor) HC.world.exit({ street: true, instant: true }); HC.debug.time(22); HC.debug.weather('clear'); HC.realestate.rent('rust_studio'); HC.world.enter('rustflats', 'unit:rust_studio', { instant: true }); })()`, 2600);
  await probe('driving with the radio on', `(() => { HC.world.exit({ street: true, instant: true }); HC.debug.time(12); const sp = HC.state.player, id = Object.keys(HC.data.vehicles).find((k) => HC.data.vehicles[k].cls === 'used'), pt = HC.traffic.nearestRoadPoint(sp.x, sp.y); const e = HC.traffic.addOwned(id, null, pt.x, pt.y, 1, {}); HC.traffic.enter(HC.traffic.byUid(e.uid)); HC.bus.emit('key', 'reload'); })()`, 2600);
  console.log(JSON.stringify(R, null, 1));
  // title screen: change log, and the title theme is left alone
  await p.goto(url); await wait(1800); await p.locator('#title .tt-log').dispatchEvent('mousedown'); await wait(2500);
  const T = await ev(() => ({ title: HC.ui.titleActive, log: [...document.querySelectorAll('.tt-log-e')].map((x) => x.textContent), sent: HC.soundscape.last, directorMusic: HC.soundscape.music, playing: HC.audio._engine && HC.audio._engine.mus ? HC.audio._engine.mus.style || 'yes' : 'no', entries: (HC.data.changelog || []).length }));
  console.log(JSON.stringify(T, null, 1)); if (SD) await p.screenshot({ path: SD + '/title_log.png' });
  console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no console errors'); await b.close();
})();
