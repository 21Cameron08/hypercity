/* HYPERCITY — inventory: what the player carries, wears and keeps in storage.
   state.player.inv     = [{uid, id, q, cond, stolen}]        pockets + bag (slot-limited)
   state.player.worn    = {slot: uid}
   state.player.storage = [{uid, id, q, cond}]                 furniture + overflow kept at home (unlimited)
   Stackable products merge; everything else is one entry per unit. */
(function () {
  'use strict';
  const HC = window.HC;
  const inv = (HC.inv = {});
  const P = () => HC.state.player;
  const prod = (id) => (HC.catalog && HC.catalog.get ? HC.catalog.get(id) : HC.data.products[id]);
  inv.product = prod;
  inv.byUid = function (uid) { if (!uid) return null; const p = P(); return p.inv.find((i) => i.uid === uid) || (p.storage || []).find((i) => i.uid === uid) || null; };
  inv.count = (id) => P().inv.reduce((n, i) => n + (i.id === id ? i.q : 0), 0);
  inv.has = (id) => inv.count(id) > 0;
  inv.hasTag = (tag) => P().inv.some((i) => { const pr = prod(i.id); return pr && pr.tags && pr.tags.includes(tag); });
  inv.list = (fn) => (fn ? P().inv.filter((i) => fn(prod(i.id), i)) : P().inv);
  /* carrying capacity in slots: pockets + whatever bag is worn */
  inv.capacity = function () { const w = P().worn.bag && inv.byUid(P().worn.bag); const pr = w && prod(w.id); const s = pr && pr.wear && pr.wear.s; return 20 + (s === 'backpack' ? 14 : s === 'messenger' ? 9 : s === 'tote' ? 7 : 0); };
  inv.used = () => P().inv.length;
  inv.free = () => inv.capacity() - inv.used();
  inv.isWorn = (uid) => { const w = P().worn; for (const k in w) if (w[k] === uid) return k; return null; };
  /* add(id, q, {cond, stolen, silent, toStorage}) -> true if everything fit (overflow goes to home storage) */
  inv.add = function (id, q, o) {
    const pr = prod(id); if (!pr) { console.warn('inv.add: unknown product', id); return false; }
    q = q || 1; o = o || {}; const p = P(); p.storage = p.storage || [];
    const big = !!pr.furn || o.toStorage;
    let fit = true;
    for (let n = 0; n < q; n++) {
      const list = big || inv.free() <= 0 && !(pr.stack && p.inv.some((i) => i.id === id && !i.stolen === !o.stolen)) ? p.storage : p.inv;
      if (list === p.storage && !big) fit = false;
      const ex = pr.stack ? list.find((i) => i.id === id && !i.stolen === !o.stolen) : null;
      if (ex) ex.q++; else list.push({ uid: HC.uid('i'), id, q: 1, cond: o.cond == null ? 100 : o.cond, stolen: o.stolen ? 1 : 0 });
    }
    if (!o.silent) HC.bus.emit('invAdd', id, q, big);
    HC.bus.emit('inv');
    return fit;
  };
  inv.remove = function (uid, q) {
    const p = P(); for (const list of [p.inv, p.storage || []]) { const i = list.findIndex((x) => x.uid === uid); if (i < 0) continue; const it = list[i]; q = q || it.q; it.q -= q; if (it.q <= 0) { list.splice(i, 1); const slot = inv.isWorn(uid); if (slot) { delete p.worn[slot]; HC.player.refreshLook(); } } HC.bus.emit('inv'); return true; }
    return false;
  };
  inv.removeId = function (id, q) { q = q || 1; const p = P(); for (let i = p.inv.length - 1; i >= 0 && q > 0; i--) if (p.inv[i].id === id) { const t = Math.min(q, p.inv[i].q); inv.remove(p.inv[i].uid, t); q -= t; } return q <= 0; };
  /* wearables */
  const SLOT = { top: 'top', outer: 'outer', bottom: 'bottom', shoes: 'shoes', hat: 'hat', eyes: 'eyes', bag: 'bag', neck: 'neck', watch: 'watch', ring: 'ring', wrist: 'wrist', ears: 'ears', vest: 'vest' };
  inv.slotOf = function (pr) { if (!pr) return null; if (pr.wear && SLOT[pr.wear.slot]) return pr.wear.slot; if (pr.armor) return 'vest'; if (pr.weapon) return 'weapon'; return null; };
  inv.equip = function (uid) {
    const it = inv.byUid(uid), pr = it && prod(it.id), slot = inv.slotOf(pr); if (!slot) return false;
    const p = P(); if (slot === 'weapon') { p.weapon = uid; HC.bus.emit('inv'); return true; }
    p.worn[slot] = uid; HC.player.refreshLook(); HC.bus.emit('inv'); HC.bus.emit('outfit'); return true;
  };
  inv.unequip = function (slot) { const p = P(); if (slot === 'weapon') p.weapon = null; else delete p.worn[slot]; HC.player.refreshLook(); HC.bus.emit('inv'); HC.bus.emit('outfit'); };
  /* use(uid): eat / drink / read / heal / equip. returns a short result string or null */
  inv.use = function (uid) {
    const it = inv.byUid(uid), pr = it && prod(it.id); if (!pr) return null;
    const PL = HC.player;
    if (pr.eat) {
      if (pr.cook) return 'Needs a ' + pr.cook.needs + ' at home.';
      PL.applyEffects(pr.eat); inv.remove(uid, 1); HC.audio && HC.audio.sfx(pr.cat === 'drink' ? 'drink' : 'eat'); HC.stat('eaten');
      HC.bus.emit('ate', pr); return 'You had ' + pr.name + '.';
    }
    if (pr.use) {
      const u = pr.use;
      if (u.skill) { PL.addSkill(u.skill, u.xp || 40); inv.remove(uid, 1); HC.time.skip(u.mins || 60); return 'You studied ' + pr.name + '.'; }
      if (u.health || u.hygiene || u.energy || u.stress || u.fun) { PL.applyEffects(u); inv.remove(uid, 1); HC.audio && HC.audio.sfx('good'); return 'Used ' + pr.name + '.'; }
    }
    if (inv.slotOf(pr)) { const slot = inv.slotOf(pr); if ((slot === 'weapon' ? P().weapon : P().worn[slot]) === uid) { inv.unequip(slot); return 'Removed ' + pr.name + '.'; } inv.equip(uid); return (slot === 'weapon' ? 'Equipped ' : 'Now wearing ') + pr.name + '.'; }
    return null;
  };
  inv.value = function () { let v = 0; const p = P(); for (const it of p.inv.concat(p.storage || [])) { const pr = prod(it.id); if (pr) v += (HC.catalog && HC.catalog.value ? HC.catalog.value(it.id, it.cond) : pr.price * (pr.resale || 0.4)) * it.q; } return v; };
  HC.reg({
    id: 'inventory',
    newGame(st) { st.player.inv = st.player.inv || []; st.player.storage = st.player.storage || []; st.player.worn = st.player.worn || {}; st.player.weapon = null; },
    onLoad(st) { if (HC.finance) HC.finance.assets.push({ id: 'items', label: 'Belongings', value: () => inv.value() }); }
  });
})();
