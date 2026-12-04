// Dev check: the east side is present everywhere the rest of the city is — the dispatch board, the websites,
// search, street chatter, small talk, transit, the map legend. usage: node tools/e2e_blend.js [shotDir]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?quick=1'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), SD = process.argv[2], R = {};
  await ev(() => { HC.debug.cash(5000); HC.debug.time(13); HC.debug.weather('clear'); });
  // websites, read the way a player would: open the browser and type
  await ev(() => HC.web.open()); await wait(300);
  const go = async (u) => { await p.click('.wb-addr', { clickCount: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type(u, { delay: 4 }); await p.keyboard.press('Enter'); await wait(250); return ev(() => HC.web.page().textContent); };
  const has = (t, words) => Object.fromEntries(words.map((w) => [w, t.includes(w)]));
  R.gov = has(await go('portverity.gov/districts'), ['Millbrook', 'Tradewinds']);
  R.wikiCity = has(await go('veritypedia.pv/wiki/port_verity'), ['eight districts', 'Millbrook']);
  const wk = await go('veritypedia.pv/wiki/suburb'); R.wikiMillbrook = { len: wk.length, text: wk.slice(0, 260), ...has(wk, ['FreshWay Millbrook', 'The Griddle', 'Orchard Court']) };
  R.wikiTradewinds = has(await go('veritypedia.pv/wiki/intl'), ['Spice Gate Market', 'Tandoor Lane', 'nine blocks']);
  R.wikiStrand = has(await go('veritypedia.pv/wiki/waterfront'), ['The Crab Shack', 'Fathom Bait & Tackle']);
  R.rateEat = has(await go('rateverity.pv/eat'), ['The Griddle', 'Dough Brothers Pizza', 'The Crab Shack', 'Baobab Coffee Roasters', 'Millbrook']);
  R.rateShop = has(await go('rateverity.pv/shop'), ['Millbrook Hardware & Garden', 'Spice Gate Market', 'Low Tide Liquor']);
  R.rooms = has(await go('harborlist.pv/rooms'), ['Lotus Garden', 'Orchard Court', 'Millbrook']);
  R.undertow = await (async () => { await ev(() => { HC.state.under = HC.state.under || {}; }); const t = await go('undertow.pv'); return { len: t.length, millbrook: t.includes('Millbrook'), gated: /not for you|nothing here|come back/i.test(t) }; })();
  await p.click('.wb-btn[title="Home"]'); await wait(200); await p.click('.bc-in'); await p.keyboard.type('millbrook'); await p.keyboard.press('Enter'); await wait(300);
  R.searchMillbrook = await ev(() => [...document.querySelectorAll('.bc-hit .bc-url')].map((x) => x.textContent));
  await ev(() => { while (HC.ui.topModal()) HC.ui.topModal().close(); });
  // words: street chatter and small talk exist for the district; transit names it; map legend lists it
  R.words = await ev(() => { const T = HC.text, r = HC.npc.residents.find((x) => x.district === 'suburb'); return { ambient: T.has('ambient.suburb'), small: T.has('small.district.suburb'), sampleAmbient: T.pick('ambient.suburb', {}), sampleSmall: T.pick('small.district.suburb', {}), aMillbrookResident: r ? r.name + ' — ' + HC.npc.titleOf(r) + ', lives at ' + HC.data.buildings[r.home.b].name : null, residentsByDistrict: HC.npc.residents.reduce((o, x) => { o[x.district] = (o[x.district] || 0) + 1; return o; }, {}) }; });
  R.transit = await ev(() => { const C = HC.world.city, st = C.spots.find((s) => s.t === 'metro' && s.district === 'suburb'); HC.act.metro(C.spots.find((s) => s.t === 'metro' && s.district === 'downtown')); const m = HC.ui.topModal(), opts = m ? [...m.el.querySelectorAll('.li .t')].map((x) => x.textContent) : []; while (HC.ui.topModal()) HC.ui.topModal().close(); const bus = C.spots.find((s) => s.t === 'bus' && s.x > HC.data.grid.coreW * 16); HC.act.bus(C.spots.find((s) => s.t === 'bus' && Math.abs(s.y - bus.y) < 4 && s.x < 1500)); const m2 = HC.ui.topModal(), o2 = m2 ? [...m2.el.querySelectorAll('.li .t')].map((x) => x.textContent) : []; while (HC.ui.topModal()) HC.ui.topModal().close(); return { station: st && st.name, metroFromDowntown: opts, busAlongStreet: o2 }; });
  R.homesApp = await ev(() => { const L = HC.realestate.listings().map((id) => HC.data.properties[id]); const by = {}; for (const pr of L) { const d = HC.data.districts[HC.data.buildings[pr.b].district].name; by[d] = (by[d] || 0) + 1; } return by; });
  // dispatch board: eight stops; Millbrook is reached by a click on its node and by key 8
  await ev(() => { while (HC.ui.topModal()) HC.ui.topModal().close(); HC.minigames.start('dispatch', { title: 'Dispatch test', level: 2, secs: 90, mode: 'taxi' }, () => {}); }); await wait(900);
  R.dispatchBefore = await ev(() => ({ canvas: !!document.querySelector('canvas.mgo-map'), buttons: [...document.querySelectorAll('.modal button')].map((x) => x.textContent).slice(0, 6) }));
  if (!R.dispatchBefore.canvas) { const btn = await p.$('.modal button.primary, .modal .btn.primary, .modal button'); if (btn) { await btn.click(); await wait(4500); } }
  R.dispatch = await ev(() => { const cv = document.querySelector('canvas.mgo-map'); if (!cv) return { canvas: false }; return { canvas: true, hint: [...document.querySelectorAll('.mgo-main .xs')].map((x) => x.textContent).join(' '), fares: [...document.querySelectorAll('.mgo-main .li .s')].map((x) => x.textContent), clock: document.querySelector('.mgo-big').textContent }; });
  if (R.dispatch.canvas) {
    const box = await (await p.$('canvas.mgo-map')).boundingBox(); await p.mouse.click(box.x + (382 / 430) * box.width, box.y + (184 / 318) * box.height); await wait(300);
    R.dispatch.afterClickOnMillbrook = await ev(() => document.querySelector('.mgo-big').textContent);
    await p.keyboard.press('3'); await wait(250); const c3 = await ev(() => document.querySelector('.mgo-big').textContent); await p.keyboard.press('8'); await wait(250);
    R.dispatch.afterKeys3then8 = [c3, await ev(() => document.querySelector('.mgo-big').textContent)];
    if (SD) await p.screenshot({ path: SD + '/blend_dispatch.png' });
  }
  console.log(JSON.stringify(R, null, 1)); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no console errors'); await b.close();
})();
