/* HYPERCITY — conversation UI. HC.npc.talk(actor) opens a bottom panel: portrait, who they are, how they feel
   about you, what they say, and what you can say back. Other systems add options through HC.npc.dialogHooks:
     HC.npc.dialogHooks.push((actor, resident) => [{ label, sub, onPick(ctl), danger, keep }])
   ctl = { say(text, mood), close(), refresh(), actor, res }                                                       */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, N = HC.npc, D = HC.data, world = HC.world;
  let open = null;
  const P = () => HC.state.player;
  const firstName = () => (P().name || 'friend').split(' ')[0];
  const charisma = () => HC.player.level('charisma');
  const pick = (key, vars) => (HC.text.has(key) ? HC.text.pick(key, vars) : '...');

  function vars(res) {
    const dn = world.cur && world.cur.outdoor ? world.cur.districtAt(P().x | 0, P().y | 0) : (world.cur && world.cur.district) || res.district;
    const k = HC.env ? HC.env.kind : 'clear';
    return { npc: res.first, player: firstName(), district: (D.districts[dn] || { name: 'town' }).name, job: N.titleOf(res).toLowerCase(), workplace: N.workplaceOf(res) || 'work', weather: HC.weather ? HC.weather.name(k).toLowerCase() : 'weather' };
  }
  function relDay(id) { const r = HC.state.npc.rel[id]; const d = HC.time.day; if (r.day !== d) { r.day = d; r.dc = {}; } return r.dc; }

  function greeting(res) {
    const id = res.id, rel = N.rel(id), tier = N.tier(id), pr = HC.player.prestige(), n = P().needs, v = vars(res);
    if (rel.tags.includes('attacked') || rel.tags.includes('robbed') || tier === 'rival') return [pick(tier === 'rival' ? 'greet.rival' : 'greet.hostile', v), 'angry'];
    if (tier === 'cold') return [pick('greet.hostile', v), 'angry'];
    if ((P().wanted || 0) >= 2) return [pick('react.player.wanted', v), 'scared'];
    if (tier === 'partner') return [pick('greet.partner', v), 'flirty'];
    if (tier === 'close friend') return [pick('greet.close', v), 'happy'];
    if (tier === 'friend') return [pick('greet.friend', v), 'happy'];
    if ((n.hygiene < 18 || (pr < 10 && res.wealth >= 4)) && Math.random() < 0.65) return [pick('greet.shabby', v), 'neutral'];
    if (pr > 66 && (res.traits.includes('status') || res.traits.includes('flashy') || Math.random() < 0.35)) return [pick('greet.rich', v), 'happy'];
    return [pick(rel.met ? 'greet.acquaint' : 'greet.stranger', v), 'neutral'];
  }
  function smallTalk(res) {
    const v = vars(res), pools = [], k = HC.env ? HC.env.kind : 'clear';
    for (const t of res.traits) pools.push('small.' + t, 'small.' + t);
    pools.push('small.job.' + N.familyOf(res), 'small.job.' + N.familyOf(res));
    pools.push('small.district.' + res.district);
    pools.push('small.weather.' + (HC.env && HC.env.temp > 28 ? 'heat' : k === 'heavy' ? 'rain' : k));
    pools.push('small.time.' + HC.text.timeOfDay());
    if (HC.econ) { const ph = HC.econ.phase; pools.push('small.econ.' + (ph === 'recession' ? 'recession' : HC.econ.inflation > 0.05 ? 'inflation' : ph === 'peak' || ph === 'expansion' ? (Math.random() < 0.5 ? 'boom' : 'normal') : 'normal')); }
    const ok = pools.filter((p) => HC.text.has(p));
    return ok.length ? HC.text.pick(ok[(Math.random() * ok.length) | 0], v) : 'Mm.';
  }
  function chance(res, base) {
    const rel = N.rel(res.id), pr = HC.player.prestige(), n = P().needs;
    let p = base + charisma() * 0.045 + rel.aff / 320;
    if (res.traits.includes('status') || res.traits.includes('flashy')) p += (pr - 35) / 260;
    if (n.hygiene < 20) p -= 0.18; if (HC.items) { p += HC.items.charm() * 0.05; if (HC.items.masked()) p -= 0.25; } if (res.traits.includes('cynic')) p -= 0.08; if (res.traits.includes('softhearted')) p += 0.08;
    return HC.clamp(p, 0.08, 0.95);
  }
  const TAGMAP = { food: ['food'], grocery: ['food', 'home'], drink: ['drinks'], book: ['books', 'quiet'], jewelry: ['jewelry', 'luxury'], watch: ['watch'], shoes: ['sneakers', 'clothing'], clothing: ['clothing'], accessory: ['clothing'], electronics: ['tech'], decor: ['art', 'home'], furniture: ['home'], appliance: ['home', 'tech'], tool: ['tools'], health: ['fitness'], collectible: ['games', 'art'], gift: [], weapon: [], contraband: ['nightlife'] };
  function giftScore(res, pr) {
    const tags = new Set((TAGMAP[pr.cat] || []).concat(pr.tags || []));
    const nm = (pr.name + ' ' + (pr.sub || '') + ' ' + (pr.shelf || '')).toLowerCase();
    if (/flower|bouquet|rose|tulip|orchid/.test(nm)) tags.add('flowers'); if (/coffee|espresso|latte/.test(nm)) tags.add('coffee'); if (/vinyl|record|guitar|album/.test(nm)) tags.add('music');
    if (/card|console|game/.test(nm)) tags.add('games'); if (/wine|whisk|beer|champagne|cocktail/.test(nm)) tags.add('drinks'); if (/paint|print|sculpt|canvas/.test(nm)) tags.add('art');
    if (pr.price >= 400 || pr.prestige >= 60) tags.add('luxury'); if (pr.price < 8) tags.add('cheap');
    let s = 0;
    for (const t of res.traits) { const tr = D.traitById && D.traitById[t]; if (!tr) continue; for (const l of tr.likes || []) if (tags.has(l)) s += 2; for (const d of tr.dislikes || []) if (tags.has(d)) s -= 2; }
    s += (Math.log10(Math.max(1, pr.price)) - 1) * (res.traits.includes('frugal') ? 0.4 : 0.9);
    if (pr.gift && pr.gift.v) s += pr.gift.v * 0.6; if (pr.cat === 'gift') s += 1;
    if (pr.contraband || pr.weapon) s -= 3;
    return s;
  }
  function nearestOf(pred) {
    const C = world.city, sp = P(); let px = sp.x, py = sp.y;
    if (sp.inside) { const b = C.bById[sp.inside.b]; if (b) { px = b.door.tx * 16; py = b.door.ty * 16; } }
    let best = null, bd = 1e9; for (const b of C.buildings) { if (!pred(b.def)) continue; const d = Math.hypot(b.door.tx * 16 - px, b.door.ty * 16 - py); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  function waypointTo(b, label) { if (!b) return; P().waypoint = { x: b.door.tx * 16 + 8, y: b.door.ty * 16 + 10, label: label || b.def.name }; HC.ui.toast('Waypoint set: ' + (label || b.def.name), 'good'); }
  const RUMORS = [[/kessler|pawn|back room/i, 'rumor_fence', "Kessler's back room"], [/salvage|chop/i, 'rumor_chopshop', 'the salvage yard after dark'], [/card game|gilded heron|under the heron|heron/i, 'rumor_cardgame', 'a card game under the Gilded Heron'], [/dock|container|green door/i, 'rumor_dock', 'the green-door container at the docks'], [/velvet/i, 'rumor_velvet', 'the Velvet Room'], [/race|lot 44|herons/i, 'rumor_race', 'street racing at Lot 44']];

  /* ---------- the panel ---------- */
  N.talk = function (actor) {
    if (open) return; const res = actor.res;
    if (!res) { N.say(actor, actor.line || '...', 2.4); return; }
    if (actor.down) return;
    const sp = P(); HC.player.face(actor.x, actor.y);
    const dx = sp.x - actor.x, dy = sp.y - actor.y; if (!actor.sit) actor.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    actor.say = null;
    const firstMeet = !N.rel(res.id).met, g = greeting(res); N.meet(res.id);
    const rel = HC.state.npc.rel[res.id]; rel.talks = (rel.talks || 0) + 1; rel.last = HC.time.min;
    HC.bus.emit('npcTalk', res); HC.bus.emit('npcSeen', res);
    HC.ui.pauseCount++; HC.ui.blockCount++;
    const face = h('div.npc-face'), nameEl = h('div.npc-name', res.name), roleEl = h('div.npc-role'), tierEl = h('span.pill'), bar = h('i'), textEl = h('div.npc-text'), opts = h('div.npc-opts');
    const traits = h('div.npc-traits');
    const el = h('div.npc-dlg', [
      h('div.npc-left', [face, h('div.npc-meter', [tierEl, h('div.bar.npc-bar', bar)])]),
      h('div.npc-mid', [h('div.row.sb', [h('div.col', { style: { gap: '1px' } }, [nameEl, roleEl]), h('button.x', { onclick: () => ctl.close(), title: 'Leave (Esc)' }, '×')]), textEl, traits]),
      opts
    ]);
    HC.ui.root().appendChild(el);
    let typing = null, full = '', stack = [], curOpts = [];
    const ctl = {
      actor, res,
      say(text, mood) {
        full = String(text); let i = 0; textEl.textContent = ''; if (typing) clearInterval(typing);
        typing = setInterval(() => { i += 2; textEl.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(typing); typing = null; } }, 22);
        if (mood) setFace(mood);
        HC.audio && HC.audio.sfx('blip', { vol: 0.25 });
      },
      refresh() { header(); menu(); },
      close() {
        if (!open) return; open = null; if (typing) clearInterval(typing); el.remove(); window.removeEventListener('keydown', onKey, true);
        HC.ui.pauseCount--; HC.ui.blockCount--;
      }
    };
    function setFace(mood) { face.textContent = ''; try { face.appendChild(HC.icon(HC.art.portrait(N.lookOf(res), 32, mood || 'neutral'), 3)); } catch (e) { /* art optional */ } }
    function header() {
      const tier = N.tier(res.id), r = N.rel(res.id);
      roleEl.textContent = N.titleOf(res) + (res.work ? ' · ' + N.workplaceOf(res) : '') + ' · lives at ' + (D.buildings[res.home.b] ? D.buildings[res.home.b].name : 'home');
      tierEl.textContent = tier; tierEl.className = 'pill ' + (tier === 'rival' || tier === 'cold' ? 'bad' : tier === 'partner' ? 'vi' : tier === 'friend' || tier === 'close friend' ? 'good' : '');
      bar.style.width = (r.aff + 100) / 2 + '%'; bar.style.background = r.aff < -10 ? 'var(--bad)' : r.aff > 34 ? 'var(--good)' : 'var(--acc)';
      traits.textContent = '';
      if (r.talks >= 2 || tier !== 'stranger') for (const t of res.traits.slice(0, r.talks >= 5 ? 3 : 1)) { const tr = D.traitById && D.traitById[t]; if (tr) traits.appendChild(h('span.pill', { title: tr.desc }, tr.name)); }
    }
    function show(list) {
      curOpts = list.filter(Boolean); opts.textContent = '';
      curOpts.forEach((o, i) => opts.appendChild(h('button.npc-opt' + (o.danger ? '.danger' : '') + (o.disabled ? '.off' : ''), { disabled: !!o.disabled, onclick: () => choose(i) }, [h('span.kbd', String(i + 1)), h('span.grow', [h('span', o.label), o.sub ? h('span.npc-sub', o.sub) : null])])));
    }
    function choose(i) { const o = curOpts[i]; if (!o || o.disabled) return; if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; } HC.audio && HC.audio.sfx('click'); try { o.onPick(ctl); } catch (e) { console.error('[dialog]', e); } if (open && !o.keep) { header(); } }
    function back() { stack.pop(); menu(); }
    function sub(list) { stack.push(1); show(list.concat([{ label: 'Back', onPick: back, keep: true }])); }
    const act = (ms) => { HC.time.advance(ms || 2); };

    function menu() {
      stack = [];
      const id = res.id, r = N.rel(id), tier = N.tier(id), dc = relDay(id), v = vars(res), hostile = tier === 'rival' || tier === 'cold' || r.tags.includes('attacked') || r.tags.includes('robbed');
      const L = [];
      if (hostile) {
        L.push({ label: 'Apologise', sub: dc.sorry ? 'already tried today' : null, disabled: !!dc.sorry, onPick() { dc.sorry = 1; act(); if (Math.random() < chance(res, 0.35)) { N.addRel(id, 10); const rr = HC.state.npc.rel[id]; rr.tags = rr.tags.filter((t) => t !== 'attacked' && t !== 'robbed' && t !== 'insulted'); ctl.say('...Fine. Just watch yourself.', 'neutral'); HC.player.addSkill('charisma', 8); } else { ctl.say(pick('react.insult', v), 'angry'); N.addRel(id, -2); } menu(); } });
      } else {
        L.push({ label: 'Chat', sub: dc.chat >= 3 ? 'running out of things to say' : null, onPick() { dc.chat = (dc.chat || 0) + 1; act(3); const g = dc.chat === 1 ? 3 : dc.chat === 2 ? 2 : dc.chat === 3 ? 1 : 0; if (g) N.addRel(id, g); HC.player.addSkill('charisma', g ? 4 : 1); HC.player.need('fun', 2); ctl.say(smallTalk(res), g ? 'happy' : 'neutral'); menu(); } });
        L.push({ label: 'Ask about...', keep: true, onPick() {
          sub([
            { label: 'Work', sub: 'who is hiring', onPick() { act(); let b = null, own = res.work && res.work.b && D.buildings[res.work.b] && (D.buildings[res.work.b].jobs || []).length ? world.city.bById[res.work.b] : null; if (own && Math.random() < 0.6) b = own; else { const c = world.city.buildings.filter((x) => (x.def.jobs || []).length); b = c[(Math.random() * c.length) | 0]; } ctl.say(pick('ask.job', Object.assign({ biz: b.def.name }, v)), 'neutral'); waypointTo(b); N.remember(id, 'job_lead'); HC.bus.emit('jobLead', b.def.id, id); menu(); } },
            { label: 'Rumours', sub: 'what people are saying', onPick() { act(); if (r.aff < -5) { ctl.say("I don't talk about that with people I don't know.", 'neutral'); menu(); return; } const line = pick('ask.rumor', v); ctl.say(line, 'neutral'); const loose = r.aff >= 8 || res.traits.includes('gossip') || res.traits.includes('schemer') || res.traits.includes('hustler'); if (loose) for (const [re, flag, what] of RUMORS) if (re.test(line) && !HC.state.flags[flag]) { HC.state.flags[flag] = true; HC.ui.toast('Lead noted: ' + what, 'good'); HC.bus.emit('rumor', flag, id); break; } if (dc.rum == null) { dc.rum = 1; N.addRel(id, 1); } menu(); } },
            { label: 'Directions', sub: 'where to find things', keep: true, onPick() {
              const D2 = [['A bank', (d) => d.kind === 'bank'], ['Somewhere to eat', (d) => d.kind === 'food' && d.serve !== 'bar' && world.isOpen(d)], ['Groceries', (d) => /grocery|convenience|discount/.test(d.shop || '')], ['The job centre', (d) => d.id === 'crownplaza'], ['A doctor', (d) => d.kind === 'hospital'], ['A cheap room', (d) => d.kind === 'motel'], ['The police', (d) => d.kind === 'police'], ['The college', (d) => d.kind === 'college']];
              sub(D2.map(([lab, pred]) => ({ label: lab, onPick() { act(); const b = nearestOf(pred); if (!b) { ctl.say("Couldn't tell you, sorry.", 'neutral'); menu(); return; } const G = D.grid; let sj = 0; for (let j = 0; j < G.HY.length; j++) if (G.HY[j] <= b.door.ty) sj = j; ctl.say(HC.text.has('ask.directions') ? HC.text.pick('ask.directions', Object.assign({ place: b.def.name, biz: b.def.name, street: G.streets[sj], district: D.districts[b.district].name }, v, { district: D.districts[b.district].name })) + ' ' + b.def.name + ', on ' + G.streets[sj] + '.' : b.def.name + ' is on ' + G.streets[sj] + '.', 'neutral'); waypointTo(b); menu(); } })));
            } }
          ]);
        } });
        L.push({ label: 'Compliment', disabled: !!dc.comp, sub: dc.comp ? 'once a day' : null, onPick() { dc.comp = 1; act(); if (Math.random() < chance(res, 0.55)) { N.addRel(id, 4); HC.player.addSkill('charisma', 6); ctl.say(pick('react.compliment.good', v), 'happy'); } else { N.addRel(id, -2); HC.player.addSkill('charisma', 2); ctl.say(pick('react.compliment.bad', v), 'neutral'); } menu(); } });
        L.push({ label: 'Tell a joke', disabled: !!dc.joke, sub: dc.joke ? 'once a day' : null, onPick() { dc.joke = 1; act(); const p = chance(res, res.traits.includes('joker') ? 0.65 : 0.45); if (Math.random() < p) { N.addRel(id, 5); HC.player.addSkill('charisma', 7); HC.player.need('fun', 4); ctl.say(pick('react.joke.good', v), 'happy'); } else { N.addRel(id, -3); HC.player.addSkill('charisma', 2); ctl.say(pick('react.joke.bad', v), 'neutral'); } menu(); } });
        if (res.age !== 'old' || P().flirtOld) L.push({ label: 'Flirt', disabled: !!dc.flirt, sub: dc.flirt ? 'once a day' : null, onPick() { dc.flirt = 1; act(); const taken = res.links.partner && r.aff < 60 && tier !== 'partner'; if (taken) { N.addRel(id, -1); ctl.say(pick('react.flirt.taken', v), 'neutral'); } else if (Math.random() < chance(res, res.traits.includes('romantic') ? 0.5 : 0.36)) { N.addRel(id, 6); r.romance = (r.romance || 0) + 1; HC.player.addSkill('charisma', 8); ctl.say(pick('react.flirt.good', v), 'flirty'); } else { N.addRel(id, -5); HC.player.addSkill('charisma', 2); ctl.say(pick('react.flirt.bad', v), 'angry'); } menu(); } });
        if (HC.inv) L.push({ label: 'Give a gift', keep: true, onPick() {
          const items = HC.inv.list().filter((it) => !HC.inv.isWorn(it.uid) && P().weapon !== it.uid).slice(0, 8);
          if (!items.length) { ctl.say('You have nothing on you to give.', null); return; }
          sub(items.map((it) => { const pr = HC.inv.product(it.id); return { label: pr.name, sub: HC.money(pr.price), onPick() { act(); HC.inv.remove(it.uid, 1); let s = giftScore(res, pr); if (dc.gift) s -= 1.5; dc.gift = (dc.gift || 0) + 1; let key, d, mood; if (s >= 3) { key = 'react.gift.love'; d = Math.round(10 + Math.min(12, s * 2)); mood = 'happy'; } else if (s >= 1) { key = 'react.gift.like'; d = 6; mood = 'happy'; } else if (s >= -0.6) { key = 'react.gift.meh'; d = 1; mood = 'neutral'; } else { key = 'react.gift.hate'; d = -5; mood = 'angry'; } N.addRel(id, d, 'gift'); ctl.say(HC.text.pick(key, Object.assign({ gift: pr.name }, v)), mood); HC.bus.emit('gift', id, pr.id, d); menu(); } }; }));
        } });
        const working = N.onShift(res);
        if (tier === 'friend' || tier === 'close friend' || tier === 'partner') L.push({ label: 'Hang out', disabled: !!dc.hang || working, sub: working ? 'they are working' : dc.hang ? 'already today' : null, keep: true, onPick() {
          const go = (lab, cost, fx) => ({ label: lab, sub: cost ? HC.money(cost) : 'free', onPick() { if (cost) { const ok = HC.bank && HC.bank.pay ? HC.bank.pay(cost, { desc: lab + ' with ' + res.first, cat: 'fun' }).ok : P().cash >= cost && ((P().cash -= cost), true); if (!ok) { ctl.say("Maybe when you're not broke.", 'neutral'); menu(); return; } } dc.hang = 1; ctl.close(); HC.time.skip(75); HC.player.applyEffects(fx); N.addRel(id, 6, 'hangout'); HC.ui.toast(HC.text.has('friend.hangout.invite') ? res.first + ': "' + HC.text.pick('friend.hangout.invite', v) + '" — a good hour.' : 'You spent a good hour with ' + res.first + '.', 'good'); HC.bus.emit('hangout', id); } });
          sub([go('Grab a coffee', 9, { fun: 14, stress: -8, energy: 8 }), go('Go for drinks', 26, { fun: 22, stress: -14, energy: -6 }), go('Walk and talk', 0, { fun: 10, stress: -10 })]);
        } });
        if ((r.romance || 0) >= 3 && r.aff >= 40) L.push({ label: tier === 'partner' ? 'Go on a date' : 'Ask on a date', disabled: !!dc.date || working, sub: working ? 'they are working' : dc.date ? 'already today' : null, keep: true, onPick() {
          if (res.links.partner && r.aff < 75 && tier !== 'partner') { dc.date = 1; ctl.say(pick('date.decline', v), 'neutral'); menu(); return; }
          const go = (lab, cost) => ({ label: lab, sub: cost ? HC.money(cost) : 'free', onPick() { if (cost) { const ok = HC.bank && HC.bank.pay ? HC.bank.pay(cost, { desc: 'Date with ' + res.first, cat: 'fun' }).ok : P().cash >= cost && ((P().cash -= cost), true); if (!ok) { ctl.say(pick('date.decline', v), 'neutral'); menu(); return; } } dc.date = 1; const great = Math.random() < HC.clamp(0.45 + charisma() * 0.04 + HC.player.prestige() / 380 + (cost > 50 ? 0.1 : 0), 0.2, 0.92); ctl.close(); HC.time.skip(120); HC.player.applyEffects({ fun: great ? 28 : 10, stress: great ? -18 : -4, hunger: cost > 50 ? 40 : 0 }); N.addRel(id, great ? 10 : 2, 'date'); r.romance = (r.romance || 0) + (great ? 2 : 0); HC.ui.toast(res.first + ': "' + pick(great ? 'date.great' : 'date.flat', v) + '"', great ? 'good' : null); HC.bus.emit('date', id, great); } });
          ctl.say(pick('date.accept', v), 'flirty'); sub([go('Dinner out', 64), go('A film at the Starlight', 30), go('The boardwalk at dusk', 0)]);
        } });
        if (tier !== 'partner' && (r.romance || 0) >= 7 && r.aff >= 75 && !res.links.partnerTaken) L.push({ label: 'Ask to make it official', onPick() { const cur = N.known().find((x) => N.tier(x.id) === 'partner'); if (cur) { ctl.say("Aren't you seeing " + cur.first + '?', 'angry'); N.addRel(id, -8); menu(); return; } N.addRel(id, 5, 'partner'); ctl.say(pick('react.flirt.good', v), 'flirty'); HC.ui.toast(res.first + ' and you are together now.', 'good'); HC.bus.emit('partner', id); HC.news && HC.social && HC.social.post && HC.social.post({ name: res.name, handle: HC.text.handle(res.name), text: 'Off the market. Do not ask.' }); menu(); } });
        if (tier === 'partner') L.push({ label: 'Break up', danger: true, onPick() { const rr = HC.state.npc.rel[id]; rr.tags = rr.tags.filter((t) => t !== 'partner'); rr.romance = 0; N.addRel(id, -45); ctl.say(pick('breakup', v), 'angry'); HC.bus.emit('breakup', id); menu(); } });
      }
      for (const hook of N.dialogHooks) { let extra = null; try { extra = hook(actor, res); } catch (e) { console.error('[dialogHook]', e); } if (extra) for (const o of extra) if (o && L.length < 12) L.push(o); }
      L.push({ label: 'Goodbye', keep: true, onPick() { ctl.close(); } });
      show(L); header();
    }
    function onKey(e) {
      if (!open) return; const k = e.key;
      /* the conversation owns the keyboard while it is open */
      e.stopImmediatePropagation();
      if (k === 'Escape') { e.preventDefault(); if (stack.length) back(); else ctl.close(); return; }
      if (/^[1-9]$/.test(k)) { e.preventDefault(); choose(+k - 1); return; }
      if (k === ' ' || k === 'Enter') { e.preventDefault(); if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; } }
    }
    window.addEventListener('keydown', onKey, true);
    open = ctl;
    setFace(g[1]); ctl.say((firstMeet && !/[.!?]$/.test(g[0]) ? g[0] + '.' : g[0]), g[1]);
    menu();
    return ctl;
  };
  N.dialogOpen = () => !!open;
  N.closeDialog = () => { if (open) open.close(); };
})();
