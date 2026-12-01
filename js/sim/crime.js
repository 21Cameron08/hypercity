/* HYPERCITY — crime and consequences (compact first pass): shoplifting, pickpocketing, car theft, fencing,
   assault, witnesses, wanted level, police stops, fines, jail, criminal record.
   state.crime = { record:[{t, kind, value}], fines, banned:{shopKey: untilDay}, cool }   state.player.wanted 0..5 */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, world = HC.world;
  const C = (HC.crime = {});
  const S = () => HC.state.crime, P = () => HC.state.player;
  HC.reg({
    id: 'crime',
    newGame(st) { st.crime = { record: [], fines: 0, banned: {}, cool: 0, heatT: 0 }; st.player.wanted = 0; st.player.record = st.crime.record; },
    onLoad(st) { if (!st.crime) st.crime = { record: [], fines: 0, banned: {}, cool: 0, heatT: 0 }; st.player.record = st.crime.record; },
    tick() {
      const p = P(), s = S(); if (!p.wanted || HC.player.busy || HC.player.sleeping) return;
      s.heatT = (s.heatT || 0) + 1;
      const inside = !!p.inside, home = HC.realestate && HC.realestate.atHome();
      if (s.heatT > (home ? 45 : 100)) { s.heatT = 0; p.wanted = Math.max(0, p.wanted - 1); if (!p.wanted) HC.ui.toast('The heat has died down.', 'good'); return; }
      /* a patrol finds you: likelier outdoors, with more stars */
      if (p.wanted >= 3 || (HC.combat && HC.combat.isDrawn())) return;   /* at three stars armed officers come in person (combat.js) */
      if (!HC.ui.blocking() && Math.random() < (inside ? 0.004 : 0.016) * p.wanted) stop();
    }
  });
  C.summary = () => { const r = S().record; return r.length ? r.length + ' offence(s) on record' + (S().fines ? ' · ' + HC.money(S().fines) + ' in unpaid fines' : '') : 'Clean record'; };
  C.weaponHud = () => null;
  C.violent = () => S().record.some((r) => r.kind === 'assault' || r.kind === 'robbery');
  /* commit(kind, {value, sev, x, y, quiet}) -> true if someone saw it */
  C.commit = function (kind, o) {
    o = o || {}; const p = P(), x = o.x == null ? p.x : o.x, y = o.y == null ? p.y : o.y;
    let wit = 0; try { wit = HC.npc && HC.npc.witnesses ? HC.npc.witnesses(x, y, 90).length : 1; } catch (e) { wit = 1; }
    const seen = o.seen != null ? o.seen : Math.random() < HC.clamp((o.quiet ? 0.05 : 0.25) + wit * 0.2 - HC.player.level('stealth') * 0.03, 0.03, 0.97);
    HC.stat('crimes'); HC.bus.emit('crime', { kind, seen, value: o.value || 0 });
    if (seen) { p.wanted = Math.min(5, p.wanted + (o.sev || 1)); S().heatT = 0; S().pending = (S().pending || []).concat([{ kind, value: o.value || 0 }]); HC.ui.toast('Someone saw that. Police are looking for you.', 'bad'); HC.audio && HC.audio.sfx('siren_chirp'); try { HC.npc && HC.npc.scare && HC.npc.scare(x, y, 70, kind); } catch (e) { /* optional */ } }
    else HC.player.addSkill('stealth', 14);
    return seen;
  };
  function stop() {
    const p = P(), s = S(), pend = s.pending || [], fine = Math.round(120 * p.wanted + pend.reduce((n, c) => n + c.value * 1.5, 0));
    HC.audio && HC.audio.sfx('siren_chirp');
    const arrest = (extra) => {
      const stars = p.wanted + (extra || 0), total = Math.round(fine * (extra ? 1.5 : 1));
      for (const c of pend.length ? pend : [{ kind: 'evading', value: 0 }]) s.record.push({ t: HC.time.min, kind: c.kind, type: c.kind, value: c.value });
      const stolen = p.inv.filter((i) => i.stolen); for (const it of stolen) HC.inv.remove(it.uid);
      const r = HC.bank.pay(total, { desc: 'Court fine — Port Verity', cat: 'legal' }); let jail = stars >= 3 ? stars * 8 : 0;
      if (!r.ok) { jail += 12; s.fines += Math.round(total / 2); }
      p.wanted = 0; s.pending = []; if (p.veh && HC.traffic && HC.traffic.exit) try { HC.traffic.exit(); } catch (e) { /* optional */ }
      if (jail) { HC.time.skip(jail * 60); p.needs.hygiene = 10; p.needs.fun = 5; p.needs.energy = 60; p.needs.hunger = 40; }
      const b = world.city.bById.vpd; if (p.inside) world.exit({ street: true, instant: true }); HC.player.teleport(b.door.tx * 16 + 8, b.door.ty * 16 + 10);
      HC.bus.emit('arrest', { fine: total, jail, stolen: stolen.length });
      HC.ui.alert('Booked at VPD Central', (r.ok ? 'You paid a <b>' + HC.money(total) + '</b> fine.' : 'You could not pay the fine: ' + HC.money(Math.round(total / 2)) + ' is now owed to the court and you sat it out in a cell.') + (jail ? '<br>Time served: <b>' + jail + ' hours</b>.' : '') + (stolen.length ? '<br>Confiscated: ' + stolen.length + ' stolen item(s).' : '') + '<br><span class="mut sm">It is on your record now. Banks, law firms and security work check records.</span>');
    };
    HC.ui.modal({ title: 'Verity Police — stop right there', closable: false, body: h('div', { html: 'An officer has recognised you. Wanted level: <b>' + '★'.repeat(p.wanted) + '</b><br>Expected fine about <b>' + HC.money(fine) + '</b>.' }), buttons: [
      { label: 'Run for it', cls: 'bad', onClick: () => { const ok = Math.random() < 0.3 + HC.player.level('fitness') * 0.05 - p.wanted * 0.05 && p.needs.energy > 25; p.needs.energy = Math.max(0, p.needs.energy - 25); if (ok) { s.heatT = 0; HC.ui.toast('You lost them in the alleys. For now.', 'good'); HC.player.addSkill('fitness', 10); } else arrest(1); } },
      { label: 'Surrender', cls: 'pri', onClick: () => arrest(0) }] });
  }
  C.policeStop = stop;

  /* shoplifting: called by the shop UI when leaving with unpaid goods, or pocketing an item */
  C.shoplift = function (o) {
    const value = o.value || 0, staff = HC.npc && HC.npc.staffOf ? 1 : 1;
    const seen = Math.random() < HC.clamp(0.45 + value / 1500 + staff * 0.1 - HC.player.level('stealth') * 0.06, 0.08, 0.95);
    if (o.take) o.take({ stolen: true });
    else { for (const it of o.items || []) HC.inv.add(it.id, it.q || 1, { stolen: true, silent: true }); if (HC.catalog && HC.catalog.take) for (const it of o.items || []) try { HC.catalog.take(o.shop, it.id, it.q || 1, it.row); } catch (e) { /* optional */ } }
    P().basket = [];
    if (C.commit('theft', { value, seen, sev: value > 400 ? 2 : 1 })) { S().banned[o.shop] = HC.time.day + 3; HC.ui.toast('The clerk shouts after you. You are barred from this shop for three days.', 'bad'); } else HC.ui.toast('You walk out with ' + HC.money(value) + ' of goods. Nobody noticed.', 'good');
    return true;
  };
  C.pocket = function (spot, row) { return C.shoplift({ shop: spot.shop, b: spot.b, items: [{ id: row.id, q: 1, row }], value: row.price }); };
  world.doorRules.push((def) => { const b = S().banned[def.id]; if (b && HC.time.day < b) { HC.ui.toast('You are barred from ' + def.name + ' until ' + HC.time.date(b) + '.', 'bad'); return false; } });

  /* pickpocketing through the dialogue menu */
  HC.bus.on('boot', () => {
    if (HC.npc && HC.npc.dialogHooks) HC.npc.dialogHooks.push((actor, res) => [{ label: 'Pick their pocket', sub: 'Stealth ' + Math.floor(HC.player.level('stealth')), danger: true, onPick: () => {
      HC.minigames.start('pickpocket', { level: HC.clamp(1 + ((res && res.wealth) || 2) - Math.floor(HC.player.level('stealth') / 3), 1, 5), secs: 25, title: 'Pickpocket' }, (r) => {
        const caught = (r.stats && r.stats.caught) || r.score < 0.3, loot = Math.round((8 + Math.random() * 40) * ((res && res.wealth) || 2) * (0.5 + r.score));
        if (!caught) { HC.bank.earn(loot, { desc: 'Lifted wallet', cat: 'crime', to: 'cash' }); HC.ui.toast('You lifted ' + HC.money(loot) + '.', 'money'); C.commit('pickpocket', { value: loot, quiet: true }); }
        else { C.commit('pickpocket', { value: loot, seen: true }); if (res && HC.npc.addRel) { HC.npc.addRel(res.id, -35, 'robbed'); } }
      }); } }]);
  });
  /* car theft: the traffic module calls this when the player tries a locked car */
  C.tryStealCar = function (v) {
    const m = HC.data.vehicles[v.model] || {};
    HC.minigames.start('hotwire', { level: HC.clamp(Math.ceil((m.prestige || 20) / 22), 1, 5), secs: 20, title: 'Hotwire — ' + (m.name || 'car') }, (r) => {
      if (r.score >= 0.5 && !(r.stats && r.stats.alarm)) { try { HC.traffic.take(v); HC.traffic.enter(v); } catch (e) { /* optional */ } C.commit('car theft', { value: m.price || 2000, sev: 2, x: v.x, y: v.y }); }
      else { HC.audio && HC.audio.sfx('alarm'); C.commit('attempted car theft', { value: 200, seen: true, x: v.x, y: v.y }); }
    });
  };
  /* car theft (fallback prompt when the traffic module offers none) */
  HC.interactors.push(function (map, px, py) {
    if (!map.outdoor || !HC.traffic || !HC.traffic.nearest || P().veh || HC.traffic.enter) return null;
    let v = null; try { v = HC.traffic.nearest(px, py, 20); } catch (e) { return null; }
    if (!v || v.owned || v.player || v.stolen || v.moving || v.ai || v.job || v.sale) return null;
    return { x: v.x, y: v.y, r: 22, prio: -6, label: 'Break into this car', verb: 'Steal', go: () => HC.minigames.start('hotwire', { level: HC.clamp(Math.ceil(((HC.data.vehicles[v.model] || {}).prestige || 20) / 22), 1, 5), secs: 20, title: 'Hotwire' }, (r) => {
      if (r.score >= 0.5 && !(r.stats && r.stats.alarm)) { try { HC.traffic.take(v); } catch (e) { /* optional */ } C.commit('car theft', { value: (HC.data.vehicles[v.model] || {}).price || 2000, sev: 2, x: v.x, y: v.y }); HC.ui.toast('It is running. Press F to get in.', 'good'); }
      else { HC.audio && HC.audio.sfx('alarm'); C.commit('attempted car theft', { value: 200, seen: true, x: v.x, y: v.y }); }
    }) };
  });
  /* the fence in Kessler's back room, the chop shop behind the salvage yard */
  HC.act.back = function (s) {
    if (s.back === 'fence') {
      const hot = P().inv.filter((i) => i.stolen);
      const under = () => (HC.act.stall ? HC.act.stall({ t: 'stall', shop: 'blackmarket', key: 'blk_kessler', b: 'kessler', label: 'Under the counter' }) : HC.ui.toast('"Nothing in today."'));
      if (!hot.length) return HC.ui.choose('The back room', [{ label: 'See what is under the counter', sub: 'Unlicensed hardware and things without receipts', onPick: under }], { sub: '"Come back when you have something that needs a new home."' });
      return HC.ui.choose('The back room', [{ label: 'See what is under the counter', sub: 'Unlicensed hardware and things without receipts', onPick: under }].concat( hot.map((it) => { const pr = HC.inv.product(it.id), v = Math.max(1, Math.round((HC.catalog.value ? HC.catalog.value(it.id, it.cond) : pr.price * 0.4) * 0.45)); return { label: pr.name, sub: 'No questions asked', right: HC.money(v * it.q), onPick: () => { HC.inv.remove(it.uid); HC.bank.earn(v * it.q, { desc: 'Cash from Kessler', cat: 'crime', to: 'cash' }); HC.ui.toast('+' + HC.money(v * it.q) + ' cash', 'money'); } }; })), { sub: 'Kessler buys what the front counter cannot.' });
    }
    if (s.back === 'chopshop') { const v = HC.traffic && HC.traffic.playerLast && HC.traffic.playerLast(); return HC.ui.toast(v && v.stolen ? 'Drive it round the back and talk to the scrap counter.' : '"We strip cars here. Bring one that is not yours."'); }
    HC.ui.toast('The door stays shut. Whoever is behind it does not know you yet.');
  };
  HC.svc.salvage = function () {
    const st = HC.state.vehicles || []; const hot = st.filter((v) => v.stolen);
    if (!hot.length) return HC.ui.toast('"Scrap prices are on the board. Got a car to get rid of?"');
    HC.ui.choose('Rustwater Salvage', hot.map((v) => { const m = HC.data.vehicles[v.model], val = Math.round(m.price * 0.18 * ((v.cond || 60) / 100)); return { label: m.name, sub: 'Stripped for parts tonight', right: HC.money(val), onPick: () => { try { HC.traffic.remove ? HC.traffic.remove(v) : st.splice(st.indexOf(v), 1); } catch (e) { st.splice(st.indexOf(v), 1); } if (P().veh === v.uid) P().veh = null; HC.bank.earn(val, { desc: 'Chop shop', cat: 'crime', to: 'cash' }); HC.ui.toast('+' + HC.money(val) + ' cash', 'money'); } }; }));
  };
  /* fines desk */
  HC.svc.police = HC.svc.city_fines = function () {
    const s = S(); if (!s.fines) return HC.ui.alert('Records desk', C.summary() + '.');
    HC.ui.confirm('Outstanding fines', 'You owe the court <b>' + HC.money(s.fines) + '</b>.', () => { const r = HC.bank.pay(s.fines, { desc: 'Court fines', cat: 'legal' }); if (r.ok) { s.fines = 0; HC.ui.toast('Fines cleared.', 'good'); } else HC.ui.toast('You cannot cover it.', 'bad'); }, 'Pay now');
  };
  /* throwing a punch (Space) */
  HC.bus.on('key', (k) => {
    if (k !== 'attack' || !HC.game.started || HC.ui.blocking() || P().veh || HC.player.busy || (HC.combat && HC.combat.isDrawn())) return;
    const p = P(); HC.player.pose = { k: 'punch', f: 1 }; HC.player.busy = 0.3; setTimeout(() => { HC.player.pose = null; }, 260); HC.audio && HC.audio.sfx('swing');
    if (!HC.npc || !HC.npc.nearest) return; let a = null; try { a = HC.npc.nearest(p.x + [0, -12, 12, 0][p.dir], p.y + [10, 0, 0, -12][p.dir], 16); } catch (e) { return; }
    if (!a) return; HC.audio && HC.audio.sfx('punch'); HC.npc.hurt(a, 12 + HC.player.level('fitness') * 3, 'player'); HC.render.shake = 3; C.commit('assault', { sev: 2, x: a.x, y: a.y });
  });
})();
