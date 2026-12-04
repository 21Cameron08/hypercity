/* HYPERCITY — the soundscape director. js/sim/audio.js can synthesise district ambience, weather, room tone and
   music, but something has to tell it where the listener is. This does, twice a second:
     HC.audio.ambience({district, indoor, rain, wind, night, traffic, crowd, water})   from the live world
     HC.audio.music(style)                                                             what a venue is playing
   HC.soundscape.last = the parameters last sent (for checks);  HC.soundscape.venueMusic(map) -> {style, vol} | null
   Rules for music: the car radio and the title theme belong to their own modules, so nothing is touched while
   you are in a vehicle or on the title screen. A record you put on at home plays until you leave the room.  */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, world = HC.world, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const SC = (HC.soundscape = { last: null, music: null });
  const P = () => HC.state.player;

  /* ---------- what each kind of place has playing ---------- */
  const MENU = { cafe: ['lofi', 'bossa'], icecream: ['chiptune', 'bossa'], finedining: ['classical'], steakhouse: ['jazz'], countryclub: ['classical'], seafood: ['bossa', 'jazz'], sushi: ['lofi'], bar: ['rock', 'jazz', 'synthwave'], diner: ['rock'], fastfood: ['synthwave'], pizzeria: ['rock', 'jazz'], taqueria: ['bossa'], bbq: ['rock'] };
  const SHOP = { clothing_designer: ['classical', 'bossa'], jewelry: ['classical'], watches: ['classical'], gallery: ['classical'], furniture_lux: ['jazz'], clothing_mid: ['bossa'], clothing_import: ['bossa'], clothing_street: ['synthwave', 'lofi'], shoes: ['synthwave'], music: ['rock', 'jazz', 'lofi'], electronics: ['synthwave'], electronics_vintage: ['chiptune'], collectibles: ['chiptune'], bookstore: ['lofi'], florist: ['bossa'], bakery: ['bossa'], grocery: ['bossa'], intlgrocery: ['bossa'], liquor: ['rock'], thrift: ['lofi'], sporting: ['rock'], pawn: ['radio_talk'], hardware: ['radio_talk'], convenience: ['radio_talk'], discount: ['bossa'], homegoods: ['bossa'], pharmacy: ['radio_talk'], furniture_mid: ['jazz'], furniture_budget: ['radio_talk'] };
  const KIND = { casino: ['jazz'], gym: ['house'], spa: ['classical'], hotel: ['jazz'], barber: ['jazz', 'radio_talk'], tattoo: ['rock'], laundromat: ['radio_talk'], garage: ['rock'], salvage: ['radio_talk'], dealer: ['bossa'], venue: ['rock'], gas: ['radio_talk'], motel: ['radio_talk'], auction: ['classical'] };
  const VOL = { bar: 0.75, venue: 0.85, gym: 0.7, cafe: 0.55, shop: 0.4, quiet: 0.32 };   /* the car radio is 0.5, the title theme 1 */
  SC.venueMusic = function (m) {
    if (!m || m.outdoor || !m.def || m.home || (m.floor && m.floor !== 'main')) return null;
    if ((HC.under && HC.under.burg) || (m.def.hours && world.isOpen && !world.isOpen(m.def))) return null;   /* shut, or broken into: dark and silent */
    const d = m.def, pickOf = (L) => (L && L.length ? L[HC.hash(d.id.length, d.id.charCodeAt(0), d.id.charCodeAt(d.id.length - 1)) % L.length] : null);
    if (m.amb === 'club') return null;                                    /* the club's own beat layer does this */
    if (m.music && m.music !== 'house') return { style: m.music, vol: VOL.bar };   /* a jukebox pick, or a builder's choice */
    let st = null, vol = VOL.shop;
    if (d.kind === 'food') { st = pickOf(MENU[d.menu]); vol = d.serve === 'bar' || d.menu === 'bar' ? VOL.bar : (d.tier || 2) >= 4 ? VOL.quiet + 0.06 : VOL.cafe; }
    else if (d.kind === 'shop') { st = pickOf(SHOP[d.shop]); vol = st === 'radio_talk' ? VOL.quiet : VOL.shop; }
    else { st = pickOf(KIND[d.kind]); vol = d.kind === 'venue' ? VOL.venue : d.kind === 'gym' ? VOL.gym : st === 'radio_talk' ? VOL.quiet : VOL.shop + 0.04; }
    return st ? { style: st, vol } : null;
  };

  /* ---------- how much open water is near the listener ---------- */
  function waterNear(map, x, y) {
    if (!map.outdoor || !map.tile) return 0; const TT = HC.TT; let n = 0, tot = 0;
    for (const r of [56, 120, 200]) for (let k = 0; k < 8; k++) { const a = k * 0.7854, tx = (x + Math.cos(a) * r) >> 4, ty = (y + Math.sin(a) * r) >> 4; tot++; if (tx < 0 || ty < 0 || tx >= map.W || ty >= map.H) continue; if (map.tile[ty * map.W + tx] === TT.WATER) n += r < 60 ? 2 : r < 130 ? 1.2 : 0.7; }
    return clamp(n / (tot * 0.55), 0, 1);
  }

  let acc = 0, lastMap = null, lastBurg = false, mine = null;
  function params() {
    const m = world.cur, p = P(), e = HC.env || {}, out = !!m.outdoor, city = world.city;
    const hr = HC.time.hour, late = hr >= 23 || hr < 5 ? 0.3 : hr >= 20 || hr < 7 ? 0.6 : 1;
    const dn = out ? city.districtAt(p.x, p.y) : m.district || (m.def && m.def.district) || null, dd = D.districts[dn] || {};
    let cars = 0; if (out && HC.traffic && HC.traffic.vehicles) for (const v of HC.traffic.vehicles()) if (v.kind === 'ai' && Math.abs(v.x - p.x) < 280 && Math.abs(v.y - p.y) < 200) cars++;
    let people = 0; try { people = HC.npc && HC.npc.near ? HC.npc.near(p.x, p.y, out ? 170 : 220).filter((a) => !a.down).length : 0; } catch (err) { people = 0; }
    const snow = e.snow > 0.2 ? 0.7 : 1, title = !!HC.ui.titleActive, burg = !!(HC.under && HC.under.burg);
    return {
      district: title ? null : dn, indoor: out ? null : m.home ? 'home' : m.amb || 'shop',
      rain: clamp((e.rain || 0) * 1.6, 0, 1), wind: clamp(((e.wind || 0.2) - 0.2) * 1.15, 0, 1), night: clamp((e.nf || 0) / 0.65, 0, 1),
      traffic: clamp(((dd.traffic == null ? 0.5 : dd.traffic) * 0.42 * late + cars / 8) * snow * (title ? 0.6 : 1), 0, 1),
      crowd: burg ? 0 : clamp(people / (out ? 9 : 7), 0, 1), water: out ? waterNear(m, p.x, p.y) : 0
    };
  }
  function update(dt) {
    const A = HC.audio; if (!A || !A.ambience || !HC.state || !world.cur) return;
    acc += dt; const m = world.cur, changed = m !== lastMap, burg = !!(HC.under && HC.under.burg);
    if (!changed && burg === lastBurg && acc < 0.5) return; acc = 0;
    try { SC.last = params(); A.ambience(SC.last); } catch (e) { console.error('[soundscape]', e); }
    if (HC.ui.titleActive || P().veh) { lastMap = m; lastBurg = burg; mine = null; SC.music = null; return; }
    if (changed || burg !== lastBurg) {                                   /* walked through a door: the room decides */
      const v = SC.venueMusic(m); SC.music = v; mine = v ? v.style : null;
      A.music(v ? v.style : null, v ? { vol: v.vol } : null);
      lastMap = m; lastBurg = burg;
    }
  }
  HC.reg({ id: 'soundscape', onLoad() { lastMap = null; acc = 1; }, update(dt) { update(dt); } });
})();
