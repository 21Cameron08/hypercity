/* HYPERCITY — inventory, wardrobe and character sheet.  HC.ui.inventory({tab}) opens the modal (key: I).
   Reads HC.inv / HC.catalog / HC.player; optional: HC.art.itemIcon, HC.realestate.atHome(), HC.crime.summary(). */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, ui = HC.ui;
  const SLOTS = [['top', 'Top'], ['outer', 'Outer'], ['bottom', 'Legs'], ['shoes', 'Shoes'], ['hat', 'Hat'], ['eyes', 'Eyes'], ['bag', 'Bag'], ['neck', 'Neck'], ['watch', 'Watch'], ['ring', 'Ring'], ['wrist', 'Wrist'], ['ears', 'Ears'], ['vest', 'Vest'], ['weapon', 'Arm']];
  const TABS = [['all', 'All'], ['wear', 'Wear'], ['food', 'Food'], ['tech', 'Tech'], ['coll', 'Collectibles'], ['tools', 'Tools'], ['other', 'Other']];
  const CAT = { clothing: 'wear', shoes: 'wear', accessory: 'wear', watch: 'wear', jewelry: 'wear', armor: 'wear', food: 'food', drink: 'food', grocery: 'food', electronics: 'tech', collectible: 'coll', tool: 'tools', weapon: 'tools', ammo: 'tools', book: 'tools', health: 'tools' };
  const SKILLS = ['cooking', 'mechanics', 'driving', 'charisma', 'fitness', 'intellect', 'stealth', 'shooting', 'business', 'trading'];
  const RAR = { common: '#8a84a0', uncommon: '#6fdc8c', rare: '#5cb8ff', epic: '#c58cff', legendary: '#ffb52e' };
  const prod = (id) => HC.inv.product(id);
  const tabOf = (pr) => (pr.collect ? 'coll' : CAT[pr.cat] || 'other');

  /* item icon with a safe fallback while art/items.js is absent */
  ui.itemIcon = function (id, scale) {
    let cv = null;
    try { if (HC.art.itemIcon) cv = HC.art.itemIcon(id); } catch (e) { cv = null; }
    if (!cv) { const pr = prod(id) || {}, c = (pr.icon && pr.icon.c) || '#8d99a8', c2 = (pr.icon && pr.icon.c2) || px.shade(c, -0.35); cv = px.cache('icofb:' + c + c2, () => px.sprite(16, 16, (g) => { px.rrect(g, 2, 3, 12, 11, '#16121f', 2); px.rrect(g, 3, 4, 10, 9, c, 1); px.rect(g, 3, 10, 10, 3, c2); px.rect(g, 4, 5, 4, 1, px.shade(c, 0.35)); })); }
    return HC.icon(cv, scale || 2);
  };
  const atHome = () => { try { return !!(HC.realestate && HC.realestate.atHome && HC.realestate.atHome()); } catch (e) { return false; } };

  ui.inventory = function (o) {
    o = o || {};
    const st = HC.state, sp = st.player; sp.storage = sp.storage || [];
    let tab = o.tab || 'all', sel = null, anim = 0, raf = 0, dropArm = null;
    const stageCv = px.mk(16, 24); stageCv.style.width = '96px'; stageCv.style.height = '144px';
    const slotsEl = h('div.inv-slots'), totEl = h('div.inv-tot'), tabsEl = h('div.tabs'), gridEl = h('div.inv-grid'), detEl = h('div.inv-det'), rightBody = h('div.col.grow', { style: { minHeight: '0' } });
    const prest = h('span.pill.acc.pr');
    const left = h('div.inv-l', [h('div.inv-stage', [h('div.nm', sp.name), prest, stageCv]), slotsEl, totEl]);
    const body = h('div.inv', [left, h('div.inv-r', [tabsEl, rightBody])]);
    const ctl = ui.modal({ title: 'Belongings', sub: 'What you carry, wear and know', size: 'xl', body, onClose: () => { cancelAnimationFrame(raf); HC.bus.off('inv', onInv); } });
    ctl.tag = 'inv';
    const onInv = () => { if (!ctl.closed) render(); };
    HC.bus.on('inv', onInv);

    function tick(now) {
      if (ctl.closed) return; raf = requestAnimationFrame(tick);
      const f = Math.floor(now / 150), dir = [0, 2, 3, 1][Math.floor(now / 2400) % 4];
      if (f === anim) return; anim = f;
      const sheet = HC.art.charSheet(HC.player.look()), g = stageCv.g; g.clearRect(0, 0, 16, 24); g.drawImage(sheet.walk[dir][f % 4], 0, 0);
    }
    raf = requestAnimationFrame(tick);

    function list() {
      if (tab === 'storage') return sp.storage;
      return sp.inv.filter((it) => { const pr = prod(it.id); return pr && (tab === 'all' || tabOf(pr) === tab); });
    }
    function render() {
      /* slots */
      slotsEl.textContent = '';
      for (const s of SLOTS) {
        const uid = s[0] === 'weapon' ? sp.weapon : sp.worn[s[0]], it = uid && HC.inv.byUid(uid), pr = it && prod(it.id);
        slotsEl.appendChild(h('button.inv-slot' + (pr ? '.full' : ''), { title: s[1] + (pr ? ': ' + pr.name : ' — empty'), onclick: () => { if (it) { sel = it.uid; if (tab !== 'all' && tab !== 'wear') tab = 'all'; } else tab = s[0] === 'weapon' ? 'tools' : 'wear'; render(); } }, pr ? ui.itemIcon(it.id, 2) : s[1]));
      }
      prest.textContent = 'Style ' + Math.round(HC.player.prestige());
      totEl.textContent = '';
      totEl.appendChild(h('div', [h('span.cap', 'Slots'), h('b', HC.inv.used() + '/' + HC.inv.capacity())]));
      totEl.appendChild(h('div', [h('span.cap', 'Worth'), h('b', HC.money(HC.inv.value(), 'short'))]));
      totEl.appendChild(h('div', [h('span.cap', 'Cash'), h('b', HC.money(sp.cash, 'short'))]));
      /* tabs */
      tabsEl.textContent = '';
      const tabs = TABS.slice(); if (atHome() || sp.storage.length) tabs.push(['storage', 'Storage']); tabs.push(['skills', 'You']);
      for (const t of tabs) { const n = t[0] === 'skills' ? '' : t[0] === 'storage' ? sp.storage.length : t[0] === 'all' ? sp.inv.length : sp.inv.filter((it) => { const pr = prod(it.id); return pr && tabOf(pr) === t[0]; }).length; tabsEl.appendChild(h('button.tab' + (tab === t[0] ? '.on' : ''), { onclick: () => { tab = t[0]; sel = null; render(); } }, t[1] + (n ? ' ' + n : ''))); }
      rightBody.textContent = '';
      if (tab === 'skills') { rightBody.appendChild(sheetView()); return; }
      /* grid */
      gridEl.textContent = ''; const items = list();
      if (!items.find((i) => i.uid === sel)) sel = items.length ? items[0].uid : null;
      if (!items.length) gridEl.appendChild(h('div.empty', { style: { gridColumn: '1/-1' } }, tab === 'storage' ? 'Nothing in storage. Furniture you buy is delivered here.' : 'Nothing here yet. Shops are that way.'));
      for (const it of items) {
        const pr = prod(it.id); if (!pr) continue;
        const worn = HC.inv.isWorn(it.uid) || (sp.weapon === it.uid ? 'weapon' : null);
        gridEl.appendChild(h('button.inv-cell' + (sel === it.uid ? '.on' : ''), { title: pr.name, style: { borderBottomColor: RAR[pr.rarity] || RAR.common }, onclick: () => { sel = it.uid; dropArm = null; render(); }, ondblclick: () => act(it, 'use') }, [ui.itemIcon(it.id, 2), it.q > 1 ? h('span.q', '×' + it.q) : null, worn ? h('i.w') : null, it.stolen ? h('i.h') : null]));
      }
      rightBody.appendChild(gridEl); rightBody.appendChild(detail(items.find((i) => i.uid === sel)));
    }
    function detail(it) {
      detEl.textContent = '';
      const pr = it && prod(it.id);
      if (!pr) { detEl.appendChild(h('div.empty.grow', 'Select an item to see what it is worth and what you can do with it.')); return detEl; }
      const brand = HC.catalog.brandName ? HC.catalog.brandName(pr.brand) : (HC.data.brands && HC.data.brands[pr.brand] && HC.data.brands[pr.brand].name) || pr.brand || '';
      let val = 0; try { val = HC.catalog.value ? HC.catalog.value(it.id, it.cond) : pr.price * (pr.resale || 0.4); } catch (e) { val = pr.price * (pr.resale || 0.4); }
      const slot = HC.inv.slotOf(pr), worn = slot && (slot === 'weapon' ? sp.weapon === it.uid : sp.worn[slot] === it.uid), inStore = tab === 'storage';
      const stats = [];
      if (pr.eat) for (const k of ['hunger', 'energy', 'fun', 'health', 'hygiene', 'stress']) if (pr.eat[k]) stats.push([(pr.eat[k] > 0 ? '+' : '') + pr.eat[k] + ' ' + k, (k === 'stress' ? pr.eat[k] < 0 : pr.eat[k] > 0) ? 'good' : 'bad']);
      if (pr.weapon) { stats.push(['dmg ' + pr.weapon.dmg, '']); if (pr.weapon.mag) stats.push(['mag ' + pr.weapon.mag, '']); stats.push([pr.weapon.legal === false ? 'illegal' : 'licensed', pr.weapon.legal === false ? 'bad' : '']); }
      if (pr.armor) stats.push(['armour ' + pr.armor.def, '']);
      if (pr.use && pr.use.skill) stats.push(['teaches ' + pr.use.skill, 'cy']);
      if (pr.cook) stats.push(['needs ' + pr.cook.needs, '']);
      { const nfo = HC.items && HC.items.info(pr); if (nfo) stats.push([nfo, 'cy']); }
      if (pr.prestige >= 20) stats.push(['style ' + pr.prestige, 'acc']);
      if (pr.quality) stats.push(['quality ' + pr.quality, '']);
      if (it.cond < 100) stats.push(['condition ' + Math.round(it.cond) + '%', it.cond < 40 ? 'bad' : '']);
      if (it.stolen) stats.push(['stolen', 'bad']);
      if (pr.limited) stats.push(['limited', 'vi']);
      const btns = [];
      const B = (label, cls, fn, dis) => btns.push(h('button.btn.sm' + (cls ? '.' + cls : ''), { disabled: !!dis, onclick: fn }, label));
      if (inStore) { if (!pr.furn) B('Take', 'pri', () => move(it, false), HC.inv.free() <= 0 && !pr.stack); }
      else {
        if (pr.eat) B(pr.cat === 'drink' ? 'Drink' : 'Eat', 'pri', () => act(it, 'use'));
        else { const vb = pr.use && pr.use.skill ? 'Study' : HC.items ? HC.items.verb(pr) : pr.use ? 'Use' : null; if (vb) B(vb, 'pri', () => act(it, 'use')); }
        if (slot) B(worn ? (slot === 'weapon' ? 'Holster' : 'Take off') : slot === 'weapon' ? 'Equip' : 'Wear', pr.eat || pr.use ? '' : 'pri', () => act(it, 'use'));
        if (atHome()) B('To storage', '', () => move(it, true));
        B(dropArm === it.uid ? 'Really drop?' : 'Drop', dropArm === it.uid ? 'bad' : 'ghost', () => { if (dropArm === it.uid) { HC.inv.remove(it.uid, 1); dropArm = null; ui.toast('Dropped ' + pr.name); } else { dropArm = it.uid; render(); } });
      }
      detEl.appendChild(h('div.big', ui.itemIcon(it.id, 3)));
      detEl.appendChild(h('div.col.grow', { style: { gap: '3px' } }, [
        h('div.row.sb', [h('div', [h('div.t', { style: { fontWeight: 600, fontSize: '15px' } }, pr.name + (it.q > 1 ? '  ×' + it.q : '')), h('div.xs', [h('span.mut', (brand ? brand + ' · ' : '') + (pr.sub || pr.cat) + ' · '), h('span.rar-' + (pr.rarity || 'common'), pr.rarity || 'common')])]), h('div.right', [h('div.num', HC.money(val)), h('div.xs.dim', 'resale')])]),
        pr.desc ? h('div.sm.mut', pr.desc) : null,
        stats.length ? h('div.stats', stats.map((s) => h('span.pill' + (s[1] ? '.' + s[1] : ''), s[0]))) : null,
        h('div.row', { style: { marginTop: 'auto', paddingTop: '6px', flexWrap: 'wrap' } }, btns)
      ]));
      return detEl;
    }
    function act(it, what) {
      const r = HC.inv.use(it.uid); if (r === true) { /* handled, it opened its own window */ } else if (r) ui.toast(r); else if (what === 'use') ui.toast('Nothing to do with that here.');
      if (!ctl.closed) render();
    }
    function move(it, toStore) {
      const from = toStore ? sp.inv : sp.storage, to = toStore ? sp.storage : sp.inv, pr = prod(it.id), i = from.indexOf(it); if (i < 0) return;
      if (toStore) { const slot = HC.inv.isWorn(it.uid); if (slot) HC.inv.unequip(slot); if (sp.weapon === it.uid) sp.weapon = null; }
      else if (HC.inv.free() <= 0 && !(pr.stack && to.some((x) => x.id === it.id))) { ui.toast('No room in your pockets.', 'bad'); return; }
      const ex = pr.stack ? to.find((x) => x.id === it.id && !x.stolen === !it.stolen) : null;
      from.splice(i, 1); if (ex) ex.q += it.q; else to.push(it);
      HC.bus.emit('inv');
    }
    function sheetView() {
      const n = sp.needs, rows = [];
      const known = SKILLS.concat(Object.keys(sp.skills).filter((k) => !SKILLS.includes(k)));
      for (const k of known) { const lv = HC.player.level(k); rows.push(h('div.sk-row', [h('span', HC.cap(k)), h('div.bar' + (lv >= 7 ? '.good' : ''), h('i', { style: { width: (lv / 10) * 100 + '%' } })), h('span.num.sm.right', 'Lv ' + Math.floor(lv))])); }
      const needRow = (k, label, inv) => h('div.sk-row', [h('span', label), h('div.bar' + ((inv ? n[k] > 70 : n[k] < 25) ? '.bad' : '.cy'), h('i', { style: { width: Math.round(n[k]) + '%' } })), h('span.num.sm.right', Math.round(n[k]) + '%')]);
      let crime = null;
      try { if (HC.crime) { const s = HC.crime.summary ? HC.crime.summary() : null, rec = sp.record || []; crime = h('div.card', [h('div.cap', 'Record'), h('div.sm', { style: { marginTop: '4px' } }, s || (rec.length ? rec.length + ' entr' + (rec.length === 1 ? 'y' : 'ies') + ' on file with Verity Police.' : 'Clean. Verity Police have nothing on you.'))]); } } catch (e) { crime = null; }
      const days = Math.floor((HC.time.min - (sp.born || 0)) / 1440);
      return h('div.scroll.col', { style: { height: '344px', paddingRight: '4px' } }, [
        h('div.grid2', [
          h('div.card', [h('div.cap', 'Skills'), h('div', { style: { marginTop: '4px' } }, rows)]),
          h('div.col', [
            h('div.card', [h('div.cap', 'How you feel'), h('div', { style: { marginTop: '4px' } }, [needRow('hunger', 'Fed'), needRow('energy', 'Rested'), needRow('health', 'Health'), needRow('hygiene', 'Clean'), needRow('fun', 'Fun'), needRow('stress', 'Stress', true)]), h('div.kv.sm', { style: { marginTop: '4px' } }, [h('span', 'Mood'), h('span', Math.round(HC.player.mood()) + ' / 100')])]),
            h('div.card', [h('div.cap', 'Qualifications'), h('div.row.wrap', { style: { marginTop: '6px' } }, sp.quals && sp.quals.length ? sp.quals.map((q) => h('span.pill.cy', String(typeof q === 'string' ? q : q.name || q.id).replace(/_/g, ' '))) : h('span.sm.dim', 'None yet. Verity Community College runs evening courses.'))]),
            crime,
            h('div.card', [h('div.cap', 'Port Verity'), h('div.kv.sm', { style: { marginTop: '4px' } }, [h('span', 'Days in the city'), h('span', days)]), h('div.kv.sm', [h('span', 'Look'), h('span', Math.round(HC.player.prestige()) + ' / 100')])])
          ])
        ])
      ]);
    }
    render();
    return ctl;
  };
})();
