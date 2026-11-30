/* HYPERCITY — vehicle services + UI: showrooms, the used lot, fuel, the garage, insurance and the Wheels phone app.
   HC.traffic.dealerUI(kind, {focus, x, y})   kind: 'new' | 'used' | 'exotic' | 'moto' | 'fleet'
   HC.traffic.fuelUI()        HC.traffic.garageUI()        phone app id 'vehicles' ("Wheels")                     */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, TR = HC.traffic, D = HC.data, V = D.vehicles;
  if (!TR) return;
  const $ = HC.money;
  const css = `
.veh-wrap{display:grid;grid-template-columns:minmax(210px,300px) 1fr;gap:12px;min-height:0}
@media(max-width:720px){.veh-wrap{grid-template-columns:1fr}}
.veh-list{display:flex;flex-direction:column;gap:6px;max-height:56vh;overflow-y:auto;padding-right:4px}
.veh-row{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg2);cursor:pointer;min-width:0}
.veh-row:hover{background:var(--bg3)} .veh-row.on{border-color:var(--acc);background:#33270f}
.veh-row .nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.veh-thumb{width:76px;height:40px;display:grid;place-items:center;flex:none;background:#3d3c47;border-radius:4px;overflow:hidden}
.veh-stage{height:150px;display:grid;place-items:center;border-radius:8px;background:linear-gradient(#2b2a36 0 62%,#3d3c47 62% 100%);border:1px solid var(--line);position:relative;overflow:hidden}
.veh-stage::after{content:"";position:absolute;left:8%;right:8%;top:62%;height:2px;background:repeating-linear-gradient(90deg,#d9b23a 0 14px,transparent 14px 28px);opacity:.5}
.veh-stage canvas{position:relative;z-index:1}
.veh-stat{display:grid;grid-template-columns:92px 1fr 44px;gap:8px;align-items:center;font-size:12px}
.veh-sw{width:22px;height:22px;border-radius:5px;border:2px solid var(--line);cursor:pointer;padding:0}
.veh-sw.on{border-color:var(--fg);box-shadow:0 0 0 2px var(--acc)}
.veh-tag{font:600 10px var(--f-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.veh-gauge{height:10px;border-radius:5px;background:var(--ink);overflow:hidden;border:1px solid var(--line)} .veh-gauge>i{display:block;height:100%;background:linear-gradient(90deg,#ff6464,#ffcf5a 35%,#62d68c 70%)}
`;
  document.head.appendChild(h('style', { text: css }));

  const cpi = () => (HC.econ && HC.econ.cpi ? HC.econ.cpi : 1);
  const listPrice = (m) => { const p = m.price * cpi(), q = p < 2000 ? 5 : p < 20000 ? 50 : 100; return Math.round(p / q) * q; };
  const icon = (model, color, scale, o) => HC.icon(HC.art.vehicleIcon(model, color, o), scale || 2);
  const condWord = (c) => (c >= 90 ? 'Excellent' : c >= 75 ? 'Good' : c >= 55 ? 'Fair' : c >= 35 ? 'Rough' : c >= 15 ? 'Poor' : 'Scrap');
  const artMods = (mods) => (mods ? { tint: !!mods.tint, spoiler: !!mods.spoiler, rims: typeof mods.rims === 'string' ? mods.rims : null, stripe: typeof mods.stripe === 'string' ? mods.stripe : null, underglow: typeof mods.underglow === 'string' ? mods.underglow : null } : null);
  function stat(label, v01, txt, cls) { return h('div.veh-stat', [h('span.mut', label), h('div.bar' + (cls ? '.' + cls : ''), h('i', { style: { width: Math.round(HC.clamp(v01, 0, 1) * 100) + '%' } })), h('span.num.right', txt)]); }
  function statBlock(m, st) {
    st = st || m;
    const rows = [stat('Top speed', st.top / 440, Math.round(st.top * 0.28) + ' mph'), stat('Acceleration', st.accel / 300, Math.round(st.accel)), stat('Handling', st.handling, Math.round(st.handling * 100)), stat('Prestige', (st.prestige || 0) / 100, Math.round(st.prestige || 0), 'cy')];
    if (m.fuelCap) rows.push(stat(m.electric ? 'Range' : 'Range', Math.min(1, m.fuelCap / m.econ / 320), Math.round(m.fuelCap / m.econ / 10) + ' km'));
    return h('div.col', { style: { gap: '5px' } }, rows);
  }
  /* where is the customer standing, in city coordinates? */
  function anchor(o) {
    if (o && o.x != null) return { x: o.x, y: o.y };
    const sp = HC.state.player, city = HC.world.city;
    if (HC.world.cur !== city) { const b = city.bById[sp.inside] || (sp.inside && city.bById[String(sp.inside).split(':')[0]]); if (b) return { x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 8 }; if (sp.cityX != null) return { x: sp.cityX, y: sp.cityY }; }
    return { x: sp.x, y: sp.y };
  }
  function deliver(model, color, o, extra) {
    const a = anchor(o), s = TR.freeSpotNear(a.x, a.y), sz = HC.art.vehicleSize(model, s.dir);
    const v = TR.addOwned(model, color, s.x, s.y - (sz.fh < 10 ? 3 : 0), s.dir, extra);
    HC.state.player.waypoint = { x: v.x, y: v.y, label: v.m.name };
    return v;
  }
  const DEALERS = {
    new: { name: 'Crown Motors', sub: 'Kestrel · Hoshi · Brusk · Volta — authorised dealer', pools: ['new'] },
    used: { name: "Honest Abe's Used Cars", sub: 'Every car sold as seen. Abe is mostly honest.', pools: [] },
    exotic: { name: 'Valenti & Aldermoor of Aurelia', sub: 'By appointment, or by walking in looking like you belong.', pools: ['exotic'], classics: 2 },
    moto: { name: 'Spoke & Sprocket', sub: 'Two wheels, with or without an engine.', pools: ['bike', 'moto'] },
    fleet: { name: 'Brusk Fleet Sales', sub: 'Vans and trucks for people with work to do.', pools: ['fleet'] }
  };

  /* ---------- showroom ---------- */
  TR.dealerUI = function (kind, o) {
    o = o || {}; const dl = DEALERS[kind] || DEALERS.new, used = kind === 'used';
    let items = [];
    if (used) items = TR.vehicles().filter((v) => v.kind === 'sale').map((v) => ({ m: v.m, lot: v, price: Math.round(v.sale.price * cpi() / 50) * 50, cond: v.cond, color: v.color }));
    else {
      for (const p of dl.pools) for (const m of D.vehiclesFor(p)) items.push({ m, price: listPrice(m), cond: 100, color: m.colors[0] });
      if (dl.classics) { const cl = D.vehiclesFor('auction'), wk = HC.time.week; for (let k = 0; k < dl.classics; k++) { const m = cl[HC.hash(wk, k, 808) % cl.length]; if (!items.some((i) => i.m === m)) items.push({ m, price: listPrice(m), cond: 82 + HC.hash(wk, k, 5) % 15, color: m.colors[HC.hash(wk, k, 9) % m.colors.length], consign: true }); } }
      items.sort((a, b) => a.price - b.price);
    }
    let sel = o.focus ? items.find((i) => i.lot === o.focus) || items[0] : items[0], tab = 'buy', trade = null;
    const body = h('div.col');
    const ctl = HC.ui.modal({ title: dl.name, sub: dl.sub, size: 'xl', body, buttons: [{ label: 'Leave', cls: 'ghost' }] });
    const mine = () => HC.state.vehicles.filter((e) => !e.stolen);
    function draw() {
      body.textContent = '';
      body.appendChild(h('div.tabs', [h('button.tab' + (tab === 'buy' ? '.on' : ''), { onclick: () => { tab = 'buy'; draw(); } }, used ? 'On the lot' : 'Showroom'), h('button.tab' + (tab === 'sell' ? '.on' : ''), { onclick: () => { tab = 'sell'; draw(); } }, 'Sell or trade in')]));
      if (tab === 'sell') return drawSell();
      if (!items.length) { body.appendChild(h('div.empty', used ? 'The lot is empty this week. Abe says a transporter is due Monday.' : 'Nothing in stock.')); return; }
      const list = h('div.veh-list', items.map((it) => h('div.veh-row' + (it === sel ? '.on' : ''), { onclick: () => { sel = it; draw(); } }, [
        h('div.veh-thumb', icon(it.m.id, it.color, 2, { cond: it.cond })),
        h('div.grow', [h('div.nm', it.m.name), h('div.xs.mut', it.m.year + ' · ' + (D.vehicleClasses[it.m.cls] || {}).name + (used ? ' · ' + condWord(it.cond) : it.consign ? ' · consignment' : ''))]),
        h('div.num.sm', $(it.price, 'short'))
      ])));
      const m = sel.m, st = D.vehicleStats(m.id, { cond: sel.cond });
      const sw = !used && !sel.consign ? h('div.row.wrap', m.colors.map((c) => h('button.veh-sw' + (c === sel.color ? '.on' : ''), { style: { background: c }, title: 'Colour', onclick: () => { sel.color = c; draw(); } }))) : null;
      const tr = trade && TR.byUid(trade), tv = tr ? Math.round(TR.value(tr) * 0.9) : 0, due = Math.max(0, sel.price - tv);
      const ownedList = mine().filter((e) => !(HC.bank.loansOn && HC.bank.loansOn('vehicle', e.uid).length));
      const tsel = ownedList.length ? h('select.inp', { id: 'veh-trade', onchange: (e) => { trade = e.target.value || null; draw(); } }, [h('option', { value: '' }, 'No trade-in')].concat(ownedList.map((e) => h('option', { value: e.uid, selected: e.uid === trade }, V[e.model].name + ' — ' + $(Math.round(TR.value(e) * 0.9)))))) : null;
      const cls = D.vehicleClasses[m.cls] || {};
      const detail = h('div.col', [
        h('div.veh-stage', icon(m.id, sel.color, 5, { cond: sel.cond })),
        h('div.row.sb.top', [h('div', [h('div.h1', m.name), h('div.sm.mut', m.maker + ' · ' + m.year + ' · ' + cls.name + (m.electric ? ' · electric' : '') + ' · ' + m.seats + (m.seats > 1 ? ' seats' : ' seat'))]), h('div.right', [h('div.h1.acc', $(sel.price)), used ? h('div.xs.mut', 'New: ' + $(listPrice(m))) : null])]),
        h('div.sm', m.desc),
        used || sel.consign ? h('div.row', [h('span.pill' + (sel.cond >= 70 ? '.good' : sel.cond >= 45 ? '.acc' : '.bad'), condWord(sel.cond) + ' · ' + Math.round(sel.cond) + '%'), h('span.xs.mut', used ? 'Sold as seen. Gomez & Daughters on Foundry St can fix what Abe did not.' : 'Collector consignment, this week only.')]) : null,
        statBlock(m, st), sw,
        tsel ? h('div.row', [h('span.veh-tag', 'Trade-in'), tsel]) : null,
        h('div.row.sb', [h('div.xs.mut', 'Insurance about ' + $(Math.round(sel.price * (cls.insure || 0) * 100) / 100, 'cents') + '/wk' + (sel.price >= 3000 ? ' · finance available' : '')), h('button.btn.pri.big', { onclick: () => buy(sel, tr, tv, due) }, tv ? 'Buy — ' + $(due) + ' after trade' : 'Buy — ' + $(sel.price))])
      ]);
      body.appendChild(h('div.veh-wrap', [list, detail]));
      const on = list.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function drawSell() {
      const es = HC.state.vehicles;
      if (!es.length) { body.appendChild(h('div.empty', 'You do not own a vehicle to sell.')); return; }
      body.appendChild(h('div.list', es.map((e) => {
        const m = V[e.model], offer = Math.round(TR.value(e) * (used ? 0.86 : 0.92)), lien = HC.bank.loansOn ? HC.bank.loansOn('vehicle', e.uid).reduce((s, l) => s + l.bal, 0) : 0;
        return h('div.li', [h('div.veh-thumb', icon(e.model, e.color, 2, { cond: e.cond, mods: artMods(e.mods) })), h('div.grow', [h('div.t', m.name), h('div.s', condWord(e.cond) + ' · ' + e.plate + (lien ? ' · lien ' + $(lien) : '') + (e.stolen ? ' · no papers' : ''))]),
          e.stolen ? h('span.pill.bad', 'Hot') : h('button.btn.sm', { onclick: () => HC.ui.confirm('Sell ' + m.name + '?', dl.name + ' will pay <b>' + $(offer) + '</b>' + (lien ? '. ' + $(Math.min(lien, offer)) + ' goes straight to the lender.' : '.'), () => { TR.sell(e.uid, { rate: used ? 0.86 : 0.92 }); draw(); }, 'Sell') }, 'Sell — ' + $(offer))]);
      })));
      body.appendChild(h('div.xs.mut', 'Trading in against a purchase gets you a little less cash but saves a trip: pick it on the showroom tab.'));
    }
    function buy(it, tr, tv, due) {
      const m = it.m, uid = HC.uid('v');
      const finish = (method, info) => {
        if (tr) { const e = tr.e; TR.remove(tr); if (tv > it.price) HC.bank.earn(tv - it.price, { desc: 'Trade-in balance — ' + V[e.model].name, cat: 'sale', to: 'bank' }); }
        let v;
        if (it.lot) { HC.state.vehSold[it.lot.sale.key] = 1; const lv = it.lot; TR.remove(lv); v = TR.addOwned(m.id, lv.color, lv.x, lv.y, lv.dir, { uid, cond: lv.cond, fuel: m.fuelCap * 0.3, plate: lv.plate, paid: it.price }); HC.state.player.waypoint = { x: v.x, y: v.y, label: m.name }; }
        else v = deliver(m.id, it.color, o, { uid, cond: it.cond, paid: it.price, fuel: m.fuelCap * (m.fuelCap ? 0.5 : 1) });
        ctl.close(); HC.stat('vehiclesBought');
        if (HC.audio) HC.audio.sfx('buy');
        HC.ui.alert('The keys are yours', '<b>' + m.name + '</b> ' + (it.lot ? 'is waiting on the lot where you saw it.' : 'has been brought round and parked on the street outside.') + '<br><span class="mut sm">Press <span class="kbd">F</span> next to it to drive. It is marked on your map.' + (method === 'finance' ? ' Payments come out every Monday.' : '') + ' Insure it from the Wheels app.</span>');
        HC.bus.emit('vehBought', v, it.price);
      };
      if (due <= 0) { HC.ui.confirm('Straight swap', 'Your trade-in covers the ' + m.name + '. ' + (tv > it.price ? 'You get ' + $(tv - it.price) + ' back.' : ''), () => finish('trade'), 'Swap'); return; }
      const lines = [{ name: m.name + ' (' + m.year + ')', price: it.price }]; if (tv) lines.push({ name: 'Trade-in: ' + tr.m.name, price: -tv });
      HC.bank.checkoutUI({ title: 'Buy ' + m.name, sub: dl.name, lines, total: due, cat: 'vehicle', desc: m.name, allowFinance: due >= 3000 ? { kind: 'auto', collateral: { type: 'vehicle', id: uid, value: it.price } } : null, onPaid: finish });
    }
    draw(); return ctl;
  };

  /* ---------- fuel ---------- */
  TR.fuelPrice = (m) => Math.round((m && m.electric ? 0.42 : 1.62) * cpi() * 100) / 100;
  TR.fuelUI = function () {
    const sp = HC.state.player;
    let v = TR.playerVeh() || TR.nearest(sp.x, sp.y, 70, (q) => (q.kind === 'own' || q.kind === 'job') && q.m.fuelCap > 0);
    if (!v) { HC.ui.toast('Bring a vehicle up to the pump first.', 'bad'); return null; }
    const m = v.m; if (!m.fuelCap) { HC.ui.toast('A ' + m.name + ' runs on legs.', 'bad'); return null; }
    const ppl = TR.fuelPrice(m), room = Math.max(0, m.fuelCap - v.fuel), unit = m.electric ? 'kWh' : 'L';
    if (room < 0.3) { HC.ui.toast(m.electric ? 'Battery is already full.' : 'Tank is already full.'); return null; }
    let amt = room;
    const out = h('div.h1.acc', ''), gauge = h('i'), lab = h('span.num', '');
    const upd = () => { out.textContent = $(Math.round(amt * ppl * 100) / 100, 'cents'); gauge.style.width = Math.round((v.fuel + amt) / m.fuelCap * 100) + '%'; lab.textContent = amt.toFixed(1) + ' ' + unit; };
    const sl = h('input', { type: 'range', min: 0.5, max: Math.max(0.5, room), step: 0.5, value: room, id: 'veh-fuel', style: { width: '100%' }, oninput: (e) => { amt = +e.target.value; upd(); } });
    const body = [h('div.row', [h('div.veh-thumb', icon(v.model, v.color, 2, { cond: v.cond })), h('div.grow', [h('div.t', { style: { fontWeight: 600 } }, m.name), h('div.xs.mut', (m.electric ? 'Fast charge ' : 'Regular unleaded ') + $(ppl, 'cents') + ' / ' + unit)])]),
      h('div.veh-gauge', gauge), h('div.kv', [h('span', m.electric ? 'Charge' : 'Fuel to add'), lab]), sl, h('div.row.sb', [h('span.mut', 'Total'), out])];
    const ctl = HC.ui.modal({ title: 'Solvane — Pump ' + (1 + (HC.hash(sp.x | 0, 3, 1) % 4)), sub: 'Pay at the pump', body, buttons: [{ label: 'Cancel', cls: 'ghost' }, { label: m.electric ? 'Charge' : 'Fill', cls: 'pri', keep: true, onClick: (c) => {
      const cost = Math.round(amt * ppl * 100) / 100, r = HC.bank.pay(cost, { desc: 'Solvane — ' + (m.electric ? 'charging' : 'fuel'), cat: 'transport' });
      if (!r.ok) { HC.ui.toast(r.reason || 'Payment declined', 'bad'); return; }
      v.fuel = Math.min(m.fuelCap, v.fuel + amt); if (v.e) v.e.fuel = v.fuel; c.close(); if (HC.audio) HC.audio.sfx('pour'); HC.ui.toast((m.electric ? 'Charged ' : 'Pumped ') + amt.toFixed(1) + ' ' + unit + ' for ' + $(cost, 'cents'), 'money'); HC.time.skip(3);
    } }] });
    upd(); return ctl;
  };

  /* ---------- garage: repairs, mods, respray ---------- */
  TR.repairCost = function (e) { const m = V[e.model]; return e.cond >= 99.5 ? 0 : Math.max(35, Math.round((100 - e.cond) / 100 * listPrice(m) * 0.11 / 5) * 5); };
  TR.garageUI = function (o) {
    o = o || {}; const sp = HC.state.player; const es = HC.state.vehicles;
    if (!es.length) { HC.ui.alert('Gomez & Daughters Auto', 'Nothing of yours to work on. Bring a vehicle and we will look at it.'); return null; }
    const drv = TR.playerVeh(); let cur = (drv && drv.e) || es.slice().sort((a, b) => Math.hypot(a.x - anchor(o).x, a.y - anchor(o).y) - Math.hypot(b.x - anchor(o).x, b.y - anchor(o).y))[0];
    const body = h('div.col'); let preview = null;
    const ctl = HC.ui.modal({ title: 'Gomez & Daughters Auto', sub: 'Repairs · performance · paint', size: 'xl', body, buttons: [{ label: 'Done', cls: 'ghost' }] });
    const pay = (cost, desc, fn) => { const r = HC.bank.pay(cost, { desc: 'Gomez & Daughters — ' + desc, cat: 'vehicle' }); if (!r.ok) { HC.ui.toast(r.reason || 'Payment declined', 'bad'); return; } fn(); const v = TR.byUid(cur.uid); if (v) TR.refresh(v); if (HC.audio) HC.audio.sfx('wrench'); HC.ui.toast(desc + ' — ' + $(cost), 'money'); preview = null; draw(); };
    const leftEl = h('div.col'), rightEl = h('div.veh-list', { style: { maxHeight: '62vh' }, onmouseleave: () => { if (preview) { preview = null; drawLeft(); } } });
    body.appendChild(h('div.veh-wrap', { style: { gridTemplateColumns: 'minmax(260px,1fr) minmax(260px,1fr)' } }, [leftEl, rightEl]));
    const show = (pv) => { preview = pv; drawLeft(); };
    function drawLeft() {
      leftEl.textContent = ''; const m = V[cur.model], mods = cur.mods || (cur.mods = {});
      const pm = preview ? Object.assign({}, mods, preview.mods || {}) : mods, pc = preview && preview.color ? preview.color : cur.color;
      const st = D.vehicleStats(m.id, { mods: pm, cond: cur.cond }), rc = TR.repairCost(cur);
      const pick = es.length > 1 ? h('select.inp', { id: 'veh-gar', onchange: (e) => { cur = es.find((x) => x.uid === e.target.value) || cur; preview = null; draw(); } }, es.map((e) => h('option', { value: e.uid, selected: e === cur }, V[e.model].name + ' · ' + e.plate))) : null;
      [pick, h('div.veh-stage', icon(m.id, pc, 5, { cond: cur.cond, mods: artMods(pm) })), h('div.row.sb', [h('div', [h('div.h2', m.name), h('div.xs.mut', (cur.plate || '—') + ' · ' + condWord(cur.cond) + ' (' + Math.round(cur.cond) + '%)')]), preview ? h('span.pill.acc', 'Preview') : null]), statBlock(m, st),
        h('div.card.row.sb', [h('div', [h('div.t', { style: { fontWeight: 600 } }, 'Bodywork & mechanical repair'), h('div.xs.mut', rc ? 'Back to showroom condition.' : 'Nothing to fix. She is clean.')]), h('button.btn' + (rc ? '.pri' : ''), { disabled: !rc, onclick: () => pay(rc, 'full repair', () => { cur.cond = 100; }) }, rc ? 'Repair — ' + $(rc) : 'No damage')])].forEach((n) => n && leftEl.appendChild(n));
    }
    function draw() {
      drawLeft(); const sc = rightEl.scrollTop; rightEl.textContent = ''; const m = V[cur.model], mods = cur.mods || (cur.mods = {});
      for (const md of D.vehicleMods) {
        if (!md.classes.includes(m.cls)) continue;
        const cost = D.vehicleModPrice(md, m), have = !!mods[md.id] && md.id !== 'respray';
        const opts = md.id === 'respray' ? Object.values(D.vehiclePaints).filter((c, i, a) => a.indexOf(c) === i).slice(0, 40) : md.options;
        const eff = md.effect || {}, fx = []; if (eff.top) fx.push('+' + Math.round((eff.top - 1) * 100) + '% top'); if (eff.accel) fx.push((eff.accel > 1 ? '+' : '') + Math.round((eff.accel - 1) * 100) + '% accel'); if (eff.brake) fx.push('+' + Math.round((eff.brake - 1) * 100) + '% brakes'); if (eff.handling) fx.push((eff.handling > 0 ? '+' : '') + Math.round(eff.handling * 100) + ' handling'); if (eff.prestige) fx.push('+' + eff.prestige + ' prestige');
        const apply = (val) => pay(cost, md.name, () => { if (md.id === 'respray') cur.color = val; else mods[md.id] = val == null ? true : val; });
        const swatches = opts ? h('div.row.wrap', { style: { gap: '4px' } }, opts.map((c) => h('button.veh-sw' + ((md.id === 'respray' ? cur.color : mods[md.id]) === c ? '.on' : ''), { style: { background: c, width: '18px', height: '18px' }, title: 'Preview', onmouseenter: () => show(md.id === 'respray' ? { color: c } : { mods: { [md.id]: c } }), onclick: () => HC.ui.confirm(md.name, 'Fit this for <b>' + $(cost) + '</b>?', () => apply(c), 'Fit it') }))) : null;
        rightEl.appendChild(h('div.card.col', { style: { gap: '5px' } }, [h('div.row.sb', [h('div.grow', [h('div.t', { style: { fontWeight: 600 } }, md.name), h('div.xs.mut', md.desc)]), have && !opts ? h('span.pill.good', 'Fitted') : !opts ? h('button.btn.sm', { onmouseenter: () => show({ mods: { [md.id]: true } }), onclick: () => apply(true) }, $(cost)) : h('span.num.sm', $(cost))]), fx.length ? h('div.xs.acc2', fx.join(' · ')) : null, swatches, have && opts ? h('div.xs.pos', 'Fitted — pick another to change it') : null]));
      }
      rightEl.scrollTop = sc;
    }
    draw(); return ctl;
  };

  /* ---------- insurance helpers ---------- */
  TR.claim = function (uid) {
    const e = HC.state.vehicles.find((x) => x.uid === uid); if (!e || !e.insured || e.stolen) return false;
    const ded = Math.max(250, Math.round(TR.value(e) * 0.05 / 10) * 10), r = HC.bank.pay(ded, { desc: 'Harbour Mutual — claim deductible', cat: 'vehicle' });
    if (!r.ok) { HC.ui.toast(r.reason || 'Cannot cover the deductible', 'bad'); return false; }
    e.cond = 92; const v = TR.byUid(uid); if (v) TR.refresh(v); HC.ui.toast('Claim approved. Repaired for a ' + $(ded) + ' deductible.', 'good'); return true;
  };

  /* ---------- private-sale marketplace ---------- */
  const CLAIMS = [[85, 'Like new, garage kept'], [70, 'Runs great, no issues'], [55, 'Daily driver, a few marks'], [40, 'Needs a little love'], [0, 'Project car, sold as is']];
  function market() {
    const st = HC.state, day = HC.time.day;
    if (!st.vehMarket || st.vehMarket.day !== day) {
      const rng = HC.RNG(((st.seed | 0) ^ (day * 7919 + 13)) >>> 0), items = [];
      const pools = [D.vehiclesFor('used'), D.vehiclesFor('new'), D.vehiclesFor('moto').concat(D.vehiclesFor('bike')), D.vehiclesFor('exotic').filter((m) => m.price < 300000), D.vehiclesFor('auction').filter((m) => m.price < 200000)];
      const pw = [4, 3, 2.2, 0.5, 0.3];
      const names = D.names ? D.names : null;
      for (let k = 0; k < 6; k++) {
        const pool = pools[rng.w(pw)]; if (!pool.length) continue; const m = rng.pick(pool);
        const cond = Math.round(m.cls === 'used' ? rng.r(22, 80) : rng.r(35, 96)), said = HC.clamp(cond + rng.r(-6, 26), 20, 99);
        const weeks = m.cls === 'used' || m.cls === 'classic' ? 0 : rng.r(8, 120);
        const fair = TR.value({ model: m.id, cond, bought: day - weeks * 7, mods: null });
        const fairSaid = TR.value({ model: m.id, cond: said, bought: day - weeks * 7, mods: null });
        const first = names ? rng.pick(names.first[rng.chance(0.5) ? 'f' : 'm']) : 'Sam', last = names ? rng.pick(names.last) : 'Reyes';
        items.push({ model: m.id, color: rng.pick(m.colors), cond, said, ask: Math.max(60, Math.round(fairSaid * rng.fr(0.74, 0.93) / 10) * 10), fair, seller: first + ' ' + last[0] + '.', claim: CLAIMS.find((c) => said >= c[0])[1], dist: rng.pick(Object.values(D.districts)).name, sold: false });
      }
      st.vehMarket = { day, items };
    }
    return st.vehMarket.items;
  }
  TR.market = market;

  /* ---------- phone: Wheels ---------- */
  HC.phone.register({
    id: 'vehicles', name: 'Wheels', icon: 'car', color: '#c2572e', order: 34,
    badge() { return (HC.state.vehicles || []).filter((e) => e.cond < 25 || (V[e.model].fuelCap && e.fuel < V[e.model].fuelCap * 0.1)).length; },
    render(view, ctx) {
      const st = HC.state, tab = ctx.view === 'market' ? 'market' : ctx.view === 'car' ? 'car' : 'main';
      if (tab === 'car') return carView(view, ctx);
      view.appendChild(h('div.tabs', [h('button.tab' + (tab === 'main' ? '.on' : ''), { onclick: () => ctx.replace('main') }, 'My garage'), h('button.tab' + (tab === 'market' ? '.on' : ''), { onclick: () => ctx.replace('market') }, 'Marketplace')]));
      if (tab === 'main') {
        const es = st.vehicles;
        if (!es.length) { view.appendChild(h('div.empty', [h('div', 'No wheels yet.'), h('div.xs', { style: { marginTop: '6px' } }, 'A used bicycle from Spoke & Sprocket costs less than a week of bus fares. Crown Motors finances anything over $3,000.')])); return; }
        let prem = 0; for (const e of es) if (e.insured && !e.stolen) prem += TR.premium(e);
        view.appendChild(h('div.card.row.sb', [h('div', [h('div.cap', 'Fleet value'), h('div.h1', $(es.reduce((s, e) => s + (e.stolen ? 0 : TR.value(e)), 0)))]), h('div.right', [h('div.cap', 'Insurance'), h('div.num', $(prem, 'cents') + '/wk')])]));
        for (const e of es) {
          const m = V[e.model], drvn = st.player.veh === e.uid;
          view.appendChild(h('div.card.click.col', { style: { gap: '6px' }, onclick: () => ctx.push('car', { uid: e.uid }) }, [
            h('div.row', [h('div.veh-thumb', icon(e.model, e.color, 2, { cond: e.cond, mods: artMods(e.mods) })), h('div.grow', [h('div.t', { style: { fontWeight: 600 } }, m.name), h('div.xs.mut', e.plate + ' · ' + (drvn ? 'you are driving it' : HC.world.city ? HC.data.districts[HC.world.city.districtAt(e.x, e.y)].name : ''))]), e.stolen ? h('span.pill.bad', 'Stolen') : e.insured ? h('span.pill.good', 'Insured') : h('span.pill', 'Uninsured')]),
            h('div.grid2', [h('div', [h('div.cap', 'Condition'), h('div.bar' + (e.cond < 35 ? '.bad' : '.good'), h('i', { style: { width: e.cond + '%' } }))]), m.fuelCap ? h('div', [h('div.cap', m.electric ? 'Charge' : 'Fuel'), h('div.bar.cy', h('i', { style: { width: Math.round(e.fuel / m.fuelCap * 100) + '%' } }))]) : h('div', [h('div.cap', 'Power'), h('div.xs.mut', 'You')])])
          ]));
        }
      } else {
        view.appendChild(h('div.xs.mut', 'Private sellers across Port Verity. Listings change daily. You are buying sight unseen: what arrives is what it is.'));
        const items = market();
        items.forEach((it) => {
          const m = V[it.model];
          view.appendChild(h('div.card.col', { style: { gap: '6px', opacity: it.sold ? 0.5 : 1 } }, [
            h('div.row', [h('div.veh-thumb', icon(it.model, it.color, 2, { cond: it.said })), h('div.grow', [h('div.t', { style: { fontWeight: 600 } }, m.name), h('div.xs.mut', m.year + ' · ' + it.seller + ' · ' + it.dist)]), h('div.num', $(it.ask))]),
            h('div.sm', '"' + it.claim + '."'),
            h('div.row.sb', [h('span.xs.mut', 'New ' + $(listPrice(m), 'short')), it.sold ? h('span.pill', 'Sold') : h('button.btn.sm.pri', { onclick: () => HC.bank.checkoutUI({ title: m.name, sub: 'Private sale — ' + it.seller, lines: [{ name: m.name + ' (' + m.year + ')', price: it.ask }], total: it.ask, cat: 'vehicle', desc: m.name + ' (private sale)', onPaid: () => {
              it.sold = true; const v = deliver(it.model, it.color, null, { cond: it.cond, paid: it.ask, fuel: m.fuelCap * 0.25 });
              const gap = it.said - it.cond; HC.notify({ app: 'vehicles', title: m.name + ' delivered', body: 'Parked nearby. On inspection it is in ' + condWord(it.cond).toLowerCase() + ' condition (' + it.cond + '%).' + (gap > 12 ? ' Not quite as described.' : gap < -2 ? ' Better than advertised.' : ''), kind: gap > 12 ? 'bad' : 'good' });
              HC.ui.toast(m.name + ' is parked nearby. Marked on your map.', 'good'); ctx.refresh();
            } }) }, 'Buy')])
          ]));
        });
      }
    }
  });
  function carView(view, ctx) {
    const e = HC.state.vehicles.find((x) => x.uid === ctx.params.uid); if (!e) { ctx.back(); return; }
    const m = V[e.model], st = D.vehicleStats(m.id, { mods: e.mods || {}, cond: e.cond }), cls = D.vehicleClasses[m.cls] || {}, prem = TR.premium(e);
    ctx.title(m.name);
    view.appendChild(h('div.veh-stage', { style: { height: '110px' } }, icon(e.model, e.color, 4, { cond: e.cond, mods: artMods(e.mods) })));
    view.appendChild(h('div.card', [h('div.kv', [h('span', 'Plate'), h('span', e.plate)]), h('div.kv', [h('span', 'Condition'), h('span', condWord(e.cond) + ' ' + Math.round(e.cond) + '%')]), m.fuelCap ? h('div.kv', [h('span', m.electric ? 'Charge' : 'Fuel'), h('span', e.fuel.toFixed(1) + ' / ' + m.fuelCap + (m.electric ? ' kWh' : ' L'))]) : null, h('div.kv', [h('span', 'Market value'), h('span', e.stolen ? '—' : $(TR.value(e)))]), h('div.kv', [h('span', 'Mods'), h('span', Object.keys(e.mods || {}).length || 'None')])]));
    view.appendChild(h('div.card', statBlock(m, st)));
    view.appendChild(h('button.btn.wide', { onclick: () => { HC.state.player.waypoint = { x: e.x, y: e.y, label: m.name }; HC.ui.toast('Marked on your map.'); HC.phone.hide(); } }, 'Find my ' + (m.cls === 'bicycle' ? 'bike' : 'vehicle')));
    if (e.stolen) view.appendChild(h('div.note.sm', 'No papers. It cannot be insured or sold to a dealer, and the plate is on a list somewhere.'));
    else if (cls.insure) {
      view.appendChild(h('div.card.col', [h('div.row.sb', [h('div', [h('div.t', { style: { fontWeight: 600 } }, 'Harbour Mutual cover'), h('div.xs.mut', $(prem, 'cents') + ' every Monday · pays 90% of value on a total loss')]), h('button.btn.sm' + (e.insured ? '.bad' : '.good'), { onclick: () => { e.insured = !e.insured; HC.ui.toast(e.insured ? 'Cover starts now.' : 'Policy cancelled.'); ctx.refresh(); } }, e.insured ? 'Cancel' : 'Insure')]),
        e.insured && e.cond < 60 ? h('button.btn.sm', { onclick: () => { TR.claim(e.uid); ctx.refresh(); } }, 'File a repair claim (deductible ' + $(Math.max(250, Math.round(TR.value(e) * 0.05 / 10) * 10)) + ')') : null]));
    }
    if (!e.stolen) view.appendChild(h('div.xs.mut.center', 'Sell at any dealer, or trade it in against your next one.'));
  }
})();
