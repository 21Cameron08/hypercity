/* HYPERCITY — hands-on work: service, trade and street minigames.
   Registers with the framework in js/ui/minigames.js:
     orders register serve sort stock clean repair wiring build cctv valet sales   (jobs)
     lockpick safecrack hotwire pickpocket                                       (crime)
   Every game exposes ctx.dbg (live state) so automated tests can play it through the DOM. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, MG = HC.minigames, P = px.PAL, clamp = HC.clamp;

  /* ---------- shared helpers ---------- */
  const kbd = (k) => h('span.kbd', k);
  const lv = (ctx, arr) => arr[ctx.level - 1];
  /* points-based scorer. s.den(n) sets the denominator (tasks resolved / target). */
  function scorer(ctx, target) {
    let pts = 0, den = target || 1;
    const upd = () => ctx.setScore(Math.max(0, pts) / Math.max(den, 1e-6));
    const s = {
      get pts() { return pts; },
      den(v) { den = v; upd(); },
      add(n) { pts += n; upd(); },
      hit(n, quiet) { pts += n == null ? 1 : n; upd(); if (!quiet) { ctx.flash('good'); ctx.sfx('good'); } },
      miss(n, quiet) { pts = Math.max(0, pts - (n == null ? 0.5 : n)); upd(); if (!quiet) { ctx.flash('bad'); ctx.sfx('error'); } }
    };
    return s;
  }
  /* floating feedback text inside a positioned parent */
  function pop(parent, text, cls, x, y) {
    const e = h('div.mgs-pop' + (cls ? '.' + cls : ''), { style: { left: (x == null ? 50 : x) + (x == null ? '%' : 'px'), top: (y == null ? 40 : y) + (y == null ? '%' : 'px') } }, text);
    parent.appendChild(e); setTimeout(() => e.remove(), 900);
  }
  const fmt = (n) => '$' + n.toFixed(2);
  const pick = (r, a) => a[r.i(a.length)];

  /* ---------- tiny pixel icons (12x12) ---------- */
  const SH = {
    bun(g, c, c2) { px.ellipse(g, 6, 6, 5.5, 3.5, c); px.rect(g, 1, 6, 10, 4, c); px.rect(g, 1, 9, 10, 1, px.shade(c, -0.3)); c2 = c2 || '#f3e3b3'; px.pix(g, 4, 4, c2); px.pix(g, 7, 3, c2); px.pix(g, 8, 5, c2); },
    slab(g, c) { px.rrect(g, 1, 4, 10, 4, c, 1); px.rect(g, 2, 4, 8, 1, px.shade(c, 0.3)); px.rect(g, 2, 7, 8, 1, px.shade(c, -0.3)); },
    wavy(g, c) { for (let x = 1; x < 11; x++) px.rect(g, x, 4 + ((x >> 1) & 1), 1, 4, c); for (let x = 1; x < 11; x += 2) px.pix(g, x, 5, px.shade(c, 0.35)); },
    disc(g, c, c2) { px.circle(g, 6, 6, 4.5, c); if (c2) px.circle(g, 6, 6, 2, c2); px.pix(g, 4, 3, px.shade(c, 0.4)); },
    cup(g, c, c2) { px.rect(g, 3, 3, 6, 8, c); px.rect(g, 3, 6, 6, 2, px.shade(c, -0.25)); px.rect(g, 2, 2, 8, 2, c2 || '#f4efe6'); px.rect(g, 4, 10, 4, 1, px.shade(c, -0.4)); },
    mug(g, c, c2) { px.rect(g, 2, 4, 6, 6, c); px.rect(g, 8, 5, 2, 1, c); px.rect(g, 9, 6, 1, 2, c); px.rect(g, 8, 8, 2, 1, c); px.rect(g, 3, 4, 4, 1, c2 || '#4a3226'); px.rect(g, 2, 9, 6, 1, px.shade(c, -0.3)); },
    bottle(g, c, c2) { px.rect(g, 5, 1, 2, 3, c2 || px.shade(c, -0.3)); px.rect(g, 4, 4, 4, 7, c); px.rect(g, 4, 6, 4, 2, '#f4efe6'); px.rect(g, 4, 4, 1, 7, px.shade(c, 0.3)); },
    drop(g, c) { px.pix(g, 6, 2, c); px.rect(g, 5, 3, 2, 2, c); px.ellipse(g, 6, 7.5, 3, 3, c); px.pix(g, 5, 6, px.shade(c, 0.5)); },
    bowl(g, c, c2) { px.ellipse(g, 6, 5, 5, 2, c2 || '#f0b443'); px.rect(g, 1, 6, 10, 2, c); px.rect(g, 2, 8, 8, 1, c); px.rect(g, 3, 9, 6, 1, px.shade(c, -0.3)); },
    cube(g, c) { px.box(g, 2, 3, 5, 5, c, px.shade(c, -0.35)); px.box(g, 6, 5, 4, 5, px.shade(c, 0.2), px.shade(c, -0.35)); },
    leaf(g, c) { px.ellipse(g, 6, 6, 4.5, 2.5, c); px.line(g, 2, 8, 10, 4, px.shade(c, -0.35)); },
    flame(g, c) { px.ellipse(g, 6, 7.5, 3, 3.5, c); px.rect(g, 5, 2, 2, 3, c); px.ellipse(g, 6, 8.5, 1.5, 2, '#f6d960'); },
    box(g, c, c2) { px.box(g, 2, 2, 8, 9, c, px.shade(c, -0.4)); px.rect(g, 3, 5, 6, 3, c2 || '#f4efe6'); },
    strips(g, c) { for (let i = 0; i < 5; i++) px.rect(g, 1 + i * 2, 2 + (i % 2), 2, 8, i % 2 ? px.shade(c, -0.2) : c); },
    pan(g, c) { px.ellipse(g, 5, 6, 4.5, 3.5, '#465063'); px.ellipse(g, 5, 6, 3, 2.2, c); px.rect(g, 9, 6, 3, 1, '#2a2440'); },
    plate(g, c) { px.ellipse(g, 6, 7, 5.5, 3, '#f4efe6'); px.ellipse(g, 6, 7, 3.5, 1.8, '#cfc4ad'); if (c) px.ellipse(g, 6, 6, 2.5, 1.5, c); },
    wedge(g, c, c2) { for (let y = 0; y < 8; y++) px.rect(g, 6 - Math.floor(y * 0.6), 2 + y, Math.floor(y * 1.2) + 1, 1, c); px.rect(g, 1, 9, 10, 1, c2 || px.shade(c, -0.3)); },
    can(g, c, c2) { px.rrect(g, 3, 2, 6, 9, c, 1); px.rect(g, 3, 5, 6, 2, c2 || '#f4efe6'); px.rect(g, 4, 2, 4, 1, '#c9d0d8'); },
    shaker(g, c) { c = c || '#b8c4d0'; px.rect(g, 4, 1, 4, 2, px.shade(c, -0.25)); px.rect(g, 3, 3, 6, 8, c); px.rect(g, 3, 3, 1, 8, px.shade(c, 0.4)); },
    bag(g, c, c2) { px.rect(g, 2, 4, 8, 7, c); px.frame(g, 4, 1, 4, 4, px.shade(c, -0.4)); px.rect(g, 4, 6, 4, 2, c2 || '#f4efe6'); },
    loaf(g, c) { px.rrect(g, 1, 4, 10, 6, c, 2); px.rect(g, 3, 5, 1, 2, px.shade(c, 0.4)); px.rect(g, 6, 5, 1, 2, px.shade(c, 0.4)); px.rect(g, 9, 5, 1, 2, px.shade(c, 0.4)); },
    egg(g, c) { px.ellipse(g, 6, 6, 4.5, 3.2, '#f4efe6'); px.circle(g, 6, 6, 1.6, c || '#f0b443'); },
    fish(g, c) { px.ellipse(g, 5, 6, 4, 2.2, c); px.rect(g, 9, 4, 1, 5, c); px.rect(g, 10, 3, 1, 7, c); px.pix(g, 3, 5, '#16121f'); },
    glass(g, c) { px.rect(g, 3, 2, 6, 6, '#9cc4dc'); px.rect(g, 4, 3, 4, 4, c); px.rect(g, 5, 8, 2, 2, '#9cc4dc'); px.rect(g, 3, 10, 6, 1, '#9cc4dc'); },
    shirt(g, c) { px.rect(g, 3, 3, 6, 8, c); px.rect(g, 1, 3, 2, 3, c); px.rect(g, 9, 3, 2, 3, c); px.rect(g, 5, 3, 2, 1, px.shade(c, -0.4)); },
    shoe(g, c, c2) { px.rect(g, 2, 5, 4, 4, c); px.rect(g, 2, 7, 9, 2, c); px.rect(g, 2, 9, 9, 1, c2 || '#f4efe6'); },
    gadget(g, c, c2) { px.rrect(g, 3, 1, 6, 10, c, 1); px.rect(g, 4, 2, 4, 7, c2 || '#3ff0ff'); },
    steak(g, c) { px.ellipse(g, 6, 6, 5, 3.5, c); px.ellipse(g, 7, 6, 2, 1.5, px.shade(c, 0.35)); px.pix(g, 3, 5, '#f4efe6'); px.pix(g, 3, 6, '#f4efe6'); },
    herb(g, c) { px.rect(g, 6, 5, 1, 6, px.shade(c, -0.3)); px.ellipse(g, 4, 4, 2, 1.5, c); px.ellipse(g, 8, 5, 2, 1.5, c); px.ellipse(g, 6, 2, 1.5, 1.5, c); },
    ticket(g, c) { px.rect(g, 2, 3, 8, 6, c); px.rect(g, 3, 5, 6, 1, '#16121f'); px.rect(g, 3, 7, 4, 1, '#16121f'); }
  };
  function icv(shape, c, c2) {
    return px.cache('mgs:' + shape + c + (c2 || ''), () => px.sprite(12, 12, (g) => { (SH[shape] || SH.box)(g, c, c2); }));
  }
  const ic = (shape, c, c2, s) => HC.icon(icv(shape, c, c2), s || 2);

  /* ======================================================================
     1. ORDERS — kitchen / bar ticket rail
     cfg.recipes: 'burger' | 'coffee' | 'cocktail' | 'diner' | 'noodle' | 'pizza' | 'gourmet'
     ====================================================================== */
  /* ing: key -> [label, shape, colour, colour2, cookSeconds?]   recipes: [name, minLevel, 'step step ...'] */
  const BOOKS = {
    burger: {
      title: 'Bun Baron — grill line', serve: 'Bag it',
      ing: { bun: ['Bun', 'bun', '#c99a5e'], patty: ['Patty', 'slab', '#6b4a34'], cheese: ['Cheese', 'slab', '#f0b443'], lettuce: ['Lettuce', 'wavy', '#6fb84f'], tomato: ['Tomato', 'disc', '#d1423f', '#e2803a'], onion: ['Onion', 'disc', '#e3d9c6', '#a073e0'], sauce: ['Baron sauce', 'drop', '#e2803a'], bacon: ['Bacon', 'strips', '#8f2b3a'], pickle: ['Pickle', 'disc', '#4f9a52', '#a8d45a'], fries: ['Fries', 'strips', '#f6d960', null, 1.6], soda: ['Soda', 'cup', '#d1423f'] },
      recipes: [['Classic Baron', 1, 'bun patty cheese bun'], ['Garden Baron', 1, 'bun patty lettuce tomato bun'], ['Kid Crown', 1, 'bun patty bun soda'], ['Double Crown', 2, 'bun patty cheese patty cheese bun'], ['Baron Deluxe', 2, 'bun patty cheese lettuce tomato sauce bun'], ['Smokehouse', 3, 'bun patty bacon cheese onion sauce bun'], ['Crown Combo', 3, 'bun patty cheese pickle bun fries soda'], ['The Regent', 4, 'bun patty cheese bacon patty lettuce tomato sauce bun'], ['Royal Feast', 5, 'bun patty bacon cheese pickle onion sauce bun fries soda']]
    },
    coffee: {
      title: 'Drip Theory — bar', serve: 'Call it out',
      ing: { cup: ['Cup', 'cup', '#f4efe6', '#6b4a34'], shot: ['Pull shot', 'mug', '#f4efe6', '#4a3226', 1.5], milk: ['Steamed milk', 'bottle', '#f4efe6', '#73b7e6'], foam: ['Foam', 'disc', '#f4efe6', '#e3d9c6'], water: ['Hot water', 'drop', '#73b7e6'], ice: ['Ice', 'cube', '#9cc4dc'], vanilla: ['Vanilla', 'bottle', '#f3e3b3', '#a67444'], caramel: ['Caramel', 'drop', '#c99a5e'], choc: ['Chocolate', 'slab', '#4a3226'], oat: ['Oat milk', 'box', '#d2b48a'], lid: ['Lid', 'disc', '#16121f', '#3a3452'] },
      recipes: [['Espresso', 1, 'cup shot'], ['Americano', 1, 'cup shot water lid'], ['Latte', 1, 'cup shot milk lid'], ['Cappuccino', 2, 'cup shot milk foam lid'], ['Iced Latte', 2, 'cup ice shot milk lid'], ['Vanilla Latte', 3, 'cup vanilla shot milk lid'], ['Mocha', 3, 'cup choc shot milk foam lid'], ['Oat Flat White', 4, 'cup shot shot oat lid'], ['Caramel Cloud', 4, 'cup ice caramel shot milk foam lid'], ['Saltgate Special', 5, 'cup vanilla caramel shot shot oat foam lid']]
    },
    cocktail: {
      title: 'Behind the bar', serve: 'Slide it over',
      ing: { glass: ['Glass', 'glass', '#33506e'], ice: ['Ice', 'cube', '#9cc4dc'], rum: ['Rum', 'bottle', '#a67444'], gin: ['Gin', 'bottle', '#8ed6b8'], whisky: ['Rye', 'bottle', '#a2513d'], vodka: ['Vodka', 'bottle', '#c9d0d8'], lime: ['Lime', 'wedge', '#a8d45a', '#4f9a52'], mint: ['Mint', 'herb', '#6fb84f'], syrup: ['Syrup', 'drop', '#f3e3b3'], soda: ['Soda', 'can', '#73b7e6'], bitters: ['Bitters', 'bottle', '#8f2b3a'], shake: ['Shake', 'shaker', '#b8c4d0', null, 1.3] },
      recipes: [['Rye on the Rocks', 1, 'glass ice whisky'], ['Gin Fizz', 1, 'glass ice gin soda'], ['Lime Rickey', 1, 'glass ice vodka lime soda'], ['Daiquiri', 2, 'rum lime syrup shake glass'], ['Harbour Mule', 2, 'glass ice vodka lime soda mint'], ['Mojito', 3, 'glass mint lime syrup rum ice soda'], ['Old Saltgate', 3, 'glass syrup bitters whisky ice'], ['Southside', 4, 'gin lime syrup mint shake glass'], ['Glow Sour', 4, 'whisky lime syrup bitters shake glass ice'], ['Verity Iced Tea', 5, 'glass ice vodka gin rum lime syrup soda mint']]
    },
    diner: {
      title: 'Lunch counter — griddle', serve: 'Order up',
      ing: { plate: ['Plate', 'plate', null], egg: ['Fried egg', 'egg', '#f0b443', null, 1.6], bacon: ['Bacon', 'strips', '#8f2b3a'], toast: ['Toast', 'loaf', '#c99a5e'], hash: ['Hash browns', 'slab', '#e2803a'], cake: ['Pancake', 'disc', '#d2b48a', '#c99a5e', 1.8], syrup: ['Syrup', 'drop', '#a67444'], sausage: ['Sausage', 'slab', '#a2513d'], beans: ['Beans', 'bowl', '#f4efe6', '#a2513d'], coffee: ['Coffee', 'mug', '#f4efe6'], pie: ['Pie slice', 'wedge', '#e2803a', '#c99a5e'] },
      recipes: [['Two Eggs & Toast', 1, 'plate egg egg toast'], ['Short Stack', 1, 'plate cake cake syrup'], ['Coffee & Pie', 1, 'plate pie coffee'], ['Shift Starter', 2, 'plate egg bacon toast coffee'], ['Hash Plate', 2, 'plate hash egg sausage'], ['Rustwater Full', 3, 'plate egg bacon sausage beans toast'], ['Stack & Bacon', 3, 'plate cake cake bacon syrup coffee'], ['Dockhand', 4, 'plate hash egg egg sausage beans toast coffee'], ['The Foreman', 5, 'plate cake egg bacon sausage hash beans toast syrup coffee']]
    },
    noodle: {
      title: 'Noodle bar — pass', serve: 'Send it',
      ing: { bowl: ['Bowl', 'bowl', '#d1423f', '#16121f'], noodles: ['Boil noodles', 'strips', '#f3e3b3', null, 1.8], broth: ['Broth', 'drop', '#e2803a'], pork: ['Pork', 'slab', '#a2513d'], egg: ['Soft egg', 'egg', '#e2803a'], greens: ['Greens', 'leaf', '#6fb84f'], scallion: ['Scallion', 'herb', '#a8d45a'], chili: ['Chili oil', 'drop', '#d1423f'], tofu: ['Tofu', 'cube', '#f4efe6'], corn: ['Corn', 'disc', '#f6d960'], nori: ['Nori', 'slab', '#2f6b47'] },
      recipes: [['House Bowl', 1, 'bowl noodles broth scallion'], ['Pork Bowl', 1, 'bowl noodles broth pork'], ['Green Bowl', 2, 'bowl noodles broth tofu greens'], ['Egg Drop', 2, 'bowl noodles broth egg scallion'], ['Tradewinds', 3, 'bowl noodles broth pork egg nori'], ['Fire Bowl', 3, 'bowl noodles broth chili pork scallion'], ['Garden Miso', 4, 'bowl noodles broth tofu corn greens nori'], ['The Works', 5, 'bowl noodles broth pork egg corn greens nori chili scallion']]
    },
    pizza: {
      title: 'Pizzeria — make line', serve: 'Box it',
      ing: { dough: ['Dough', 'disc', '#f3e3b3'], sauce: ['Sauce', 'drop', '#d1423f'], cheese: ['Mozzarella', 'cube', '#f4efe6'], pep: ['Pepperoni', 'disc', '#a2513d', '#d1423f'], mush: ['Mushroom', 'disc', '#d2b48a', '#6b4a34'], basil: ['Basil', 'leaf', '#4f9a52'], olive: ['Olives', 'disc', '#16121f', '#3a3452'], pepper: ['Peppers', 'wavy', '#4f9a52'], ham: ['Ham', 'slab', '#f0a0b4'], pine: ['Pineapple', 'cube', '#f6d960'], oven: ['Oven', 'flame', '#e2803a', null, 2.4] },
      recipes: [['Margherita', 1, 'dough sauce cheese oven basil'], ['Pepperoni', 1, 'dough sauce cheese pep oven'], ['Funghi', 2, 'dough sauce cheese mush oven'], ['Saltgate', 2, 'dough sauce cheese ham mush oven'], ['Garden', 3, 'dough sauce cheese pepper olive mush oven basil'], ['Bay Breeze', 3, 'dough sauce cheese ham pine oven'], ['Meat Dock', 4, 'dough sauce cheese pep ham pep oven'], ['Everything', 5, 'dough sauce cheese pep mush pepper olive ham oven basil']]
    },
    gourmet: {
      title: 'Fine dining — the pass', serve: 'Service!',
      ing: { plate: ['Warm plate', 'plate', null], sear: ['Sear steak', 'steak', '#a2513d', null, 2.2], fish: ['Pan fish', 'fish', '#9cc4dc', null, 1.8], rest: ['Rest', 'pan', '#6b4a34', null, 1.4], puree: ['Purée', 'drop', '#f3e3b3'], jus: ['Reduce jus', 'drop', '#4a3226', null, 1.6], veg: ['Veg', 'leaf', '#6fb84f'], butter: ['Butter', 'cube', '#f6d960'], herb: ['Herbs', 'herb', '#4f9a52'], salt: ['Flake salt', 'cube', '#f4efe6'], wipe: ['Wipe rim', 'ticket', '#f4efe6'] },
      recipes: [['Bay Halibut', 1, 'plate puree fish herb wipe'], ['Ribeye', 1, 'plate sear rest salt wipe'], ['Garden Plate', 2, 'plate puree veg butter herb wipe'], ['Steak & Jus', 2, 'plate sear rest jus salt wipe'], ['Halibut Beurre', 3, 'plate puree fish butter veg herb wipe'], ['Surf & Turf', 4, 'plate sear fish rest jus veg salt wipe'], ['Chef’s Table', 5, 'plate puree sear rest fish jus butter veg herb salt wipe']]
    }
  };
  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'q', 'w', 'e'];
  MG.def('orders', {
    name: 'Line', help: 'Build each ticket in order, then serve it. A wrong step spoils the order.',
    setup(ctx) {
      const book = BOOKS[ctx.cfg.recipes] || BOOKS.burger, L = ctx.level, r = ctx.rng;
      const recipes = book.recipes.filter((x) => x[1] <= L && x[1] >= L - 3).map((x) => ({ name: x[0], steps: x[2].split(' ') }));
      const used = Object.keys(book.ing).filter((k) => recipes.some((rc) => rc.steps.includes(k)));
      const keyOf = {}; used.forEach((k, i) => { keyOf[k] = KEYS[i]; });
      const S = scorer(ctx, 1), maxT = 2 + Math.ceil(L / 2), spawnEvery = 6.6 - L * 0.7;
      let tickets = [], active = null, served = 0, expired = 0, mistakes = 0, spawnT = 0, nid = 1;
      ctx.status(book.title + ' — keys pick ingredients, Space serves, ← → switch ticket.');
      const rail = h('div.mgs-rail'), tray = h('div.mgs-tray'), station = h('div.mgs-station');
      const serveBtn = h('button.btn.pri', { onclick: () => serve() }, [book.serve + ' ', kbd('Space')]);
      ctx.el.appendChild(rail); ctx.el.appendChild(h('div.row', [h('span.cap', 'On the board'), tray, serveBtn])); ctx.el.appendChild(station);
      used.forEach((k) => {
        const g = book.ing[k];
        station.appendChild(h('button.mg-tile.mgs-ing', { 'data-k': k, onclick: () => press(k) }, [ic(g[1], g[2] || '#f4efe6', g[3], 3), h('div.xs', g[0]), kbd(keyOf[k].toUpperCase())]));
      });
      function spawn() {
        const rc = pick(r, recipes), cook = rc.steps.reduce((a, k) => a + (book.ing[k][4] || 0), 0);
        const t = { id: nid++, name: rc.name, steps: rc.steps, i: 0, cook: null, pat: 10 + rc.steps.length * 1.7 + cook - L * 0.6 }; t.max = t.pat;
        t.bar = h('i'); t.gauge = h('div.mgs-cook', { hidden: true }, [h('b'), h('i')]);
        t.stepEls = rc.steps.map((k) => { const g = book.ing[k]; return h('span.mgs-step', { 'data-k': k, title: g[0] }, ic(g[1], g[2] || '#f4efe6', g[3], 2)); });
        t.el = h('div.mgs-ticket', { 'data-id': t.id, onclick: () => select(t) }, [h('div.row.sb', [h('b.sm', '#' + t.id + ' ' + rc.name)]), h('div.mgs-steps', t.stepEls), t.gauge, h('div.bar.cy', t.bar)]);
        rail.appendChild(t.el); tickets.push(t); if (!active) select(t); ctx.sfx('tick');
      }
      function select(t) { active = t; tickets.forEach((x) => x.el.classList.toggle('on', x === t)); drawTray(); }
      function drawTray() {
        tray.textContent = ''; if (!active) return;
        for (let i = 0; i < active.i; i++) { const g = book.ing[active.steps[i]]; tray.appendChild(ic(g[1], g[2] || '#f4efe6', g[3], 2)); }
        tickets.forEach((t) => { t.stepEls.forEach((e, i) => { e.classList.toggle('done', i < t.i); e.classList.toggle('next', i === t.i); }); t.el.classList.toggle('ready', t.i >= t.steps.length); });
      }
      function den() { S.den(Math.max(1, served + expired)); }
      function spoil(t, why) { mistakes++; t.i = 0; t.cook = null; t.gauge.hidden = true; S.miss(0.34); den(); pop(ctx.el, why || 'Spoiled!', 'bad'); t.el.classList.remove('shake'); void t.el.offsetWidth; t.el.classList.add('shake'); drawTray(); }
      function advance(t) { t.i++; ctx.sfx('click'); drawTray(); }
      function press(k) {
        const t = active; if (!t) return;
        if (t.cook) {            /* pulling a timed step */
          if (k !== t.steps[t.i]) { spoil(t, 'Wrong move!'); return; }
          const f = t.cook.t / t.cook.dur;
          if (f < 0.55) spoil(t, 'Underdone!'); else { t.cook = null; t.gauge.hidden = true; ctx.sfx('sizzle'); advance(t); }
          return;
        }
        if (t.i >= t.steps.length) { spoil(t, 'Over-built!'); return; }
        if (k !== t.steps[t.i]) { spoil(t); return; }
        const cook = book.ing[k][4];
        if (cook) {
          t.cook = { t: 0, dur: cook * (1.15 - L * 0.03) }; t.gauge.hidden = false; ctx.sfx(k === 'shake' ? 'pour' : 'sizzle');
          const other = tickets.find((x) => x !== t && !x.cook && x.i < x.steps.length); if (other) select(other);
        } else advance(t);
      }
      function serve() {
        const t = active; if (!t) return;
        if (t.cook) { press(t.steps[t.i]); return; }
        if (t.i < t.steps.length) { spoil(t, 'Not finished!'); return; }
        served++; S.hit(1); den(); ctx.sfx('cash'); pop(ctx.el, 'Served!', 'good'); remove(t);
      }
      function remove(t) { t.el.remove(); tickets = tickets.filter((x) => x !== t); if (active === t) { active = null; if (tickets[0]) select(tickets.find((x) => !x.cook) || tickets[0]); else drawTray(); } }
      ctx.onKey((k, ev) => {
        if (k === ' ' || k === 'enter') serve();
        else if (k === 'arrowright' || k === 'arrowleft' || k === 'tab') { ev.preventDefault(); if (tickets.length) { const i = tickets.indexOf(active); select(tickets[(i + (k === 'arrowleft' ? tickets.length - 1 : 1)) % tickets.length]); } }
        else { const ing = used.find((u) => keyOf[u] === k); if (ing) press(ing); }
      });
      ctx.onTick((dt) => {
        spawnT -= dt; if (spawnT <= 0 && tickets.length < maxT) { spawn(); spawnT = spawnEvery * r.fr(0.8, 1.2); }
        for (const t of tickets.slice()) {
          t.pat -= dt; t.bar.style.width = clamp(t.pat / t.max, 0, 1) * 100 + '%'; t.el.classList.toggle('late', t.pat < t.max * 0.25);
          if (t.cook) { t.cook.t += dt; const f = t.cook.t / t.cook.dur; t.gauge.lastChild.style.left = Math.min(f, 1.05) / 1.05 * 100 + '%'; t.gauge.classList.toggle('go', f >= 0.55 && f <= 1); if (f > 1) spoil(t, 'Burnt!'); }
          if (t.pat <= 0) { expired++; S.miss(0, false); den(); pop(ctx.el, 'Walked out!', 'bad'); remove(t); }
        }
      });
      ctx.dbg = { get tickets() { return tickets; }, get active() { return active; }, keyOf, book, get served() { return served; } };
    }
  });

  /* ======================================================================
     2. REGISTER — cashier. cfg.store: 'grocery' (FreshWay) | 'discount' (Pennywise) | 'retail'
     ====================================================================== */
  /* [name, shape, colour, price, kind]  kind: n normal · p produce (PLU) · a age-restricted · t security tag */
  const GOODS = {
    grocery: [['Milk', 'box', '#73b7e6', 2.5, 'n'], ['Bread', 'loaf', '#c99a5e', 3, 'n'], ['Eggs', 'box', '#f3e3b3', 4.25, 'n'], ['Cereal', 'box', '#e2803a', 4.5, 'n'], ['Zap! Energy', 'can', '#b6ff3d', 2.75, 'n'], ['Noodle cup', 'cup', '#d1423f', 1.5, 'n'], ['Coffee beans', 'bag', '#6b4a34', 8.5, 'n'], ['Soap', 'box', '#8ed6b8', 2.25, 'n'], ['Chips', 'bag', '#f0b443', 2, 'n'], ['Frozen pizza', 'box', '#a2513d', 6.75, 'n'],
      ['Bananas', 'wedge', '#f6d960', 1.25, 'p'], ['Apples', 'disc', '#d1423f', 2, 'p'], ['Limes', 'disc', '#a8d45a', 1.5, 'p'], ['Tomatoes', 'disc', '#e2803a', 2.75, 'p'], ['Onions', 'disc', '#e3d9c6', 1.75, 'p'], ['Lettuce', 'wavy', '#6fb84f', 2.25, 'p'],
      ['Saltgate Lager', 'bottle', '#a67444', 9.5, 'a'], ['Bay Red wine', 'bottle', '#8f2b3a', 14, 'a']],
    discount: [['Socks 3-pk', 'box', '#c9d0d8', 3, 'n'], ['Dish soap', 'bottle', '#4fd4e0', 1.5, 'n'], ['Candles', 'box', '#f0a0b4', 2, 'n'], ['Batteries', 'box', '#f0b443', 4, 'n'], ['Mystery snack', 'bag', '#a073e0', 1, 'n'], ['Tinned beans', 'can', '#a2513d', 0.75, 'n'], ['Mop head', 'box', '#8d8a84', 3.5, 'n'], ['Instant coffee', 'can', '#6b4a34', 2.5, 'n'], ['Zap! Energy', 'can', '#b6ff3d', 2, 'n'], ['Phone cable', 'box', '#3f74c9', 3, 'n'],
      ['Loose candy', 'disc', '#e56aa8', 1.25, 'p'], ['Peanuts', 'bowl', '#d2b48a', 1.5, 'p'], ['Potatoes', 'disc', '#a67444', 2, 'p'], ['Carrots', 'wedge', '#e2803a', 1, 'p'],
      ['Scratch ticket', 'ticket', '#f6d960', 5, 'a'], ['Boxed wine', 'box', '#8f2b3a', 8, 'a']],
    retail: [['Basix tee', 'shirt', '#c9d0d8', 12, 'n'], ['Halfpipe cap', 'disc', '#3f74c9', 18, 'n'], ['Gift card', 'ticket', '#f0b443', 25, 'n'], ['Phone case', 'gadget', '#e56aa8', 15, 'n'], ['Socks', 'box', '#8ed6b8', 8, 'n'], ['Tote bag', 'bag', '#d2b48a', 14, 'n'], ['Belt', 'slab', '#6b4a34', 22, 'n'],
      ['KRSH hoodie', 'shirt', '#7a4fb8', 68, 't'], ['Stride Aero', 'shoe', '#d1423f', 95, 't'], ['Boomr buds', 'gadget', '#16121f', 79, 't'], ['Harbor jacket', 'shirt', '#22305a', 140, 't'], ['Castellane scarf', 'wavy', '#a2513d', 120, 't']]
  };
  const STORE = { grocery: 'FreshWay Markets — lane 3', discount: 'Pennywise — till 2', retail: 'Sales floor — register' };
  const DENOMS = [[20, '$20', 'a'], [10, '$10', 's'], [5, '$5', 'd'], [1, '$1', 'f'], [0.25, '25¢', 'g'], [0.1, '10¢', 'h'], [0.05, '5¢', 'j'], [0.01, '1¢', 'k']];
  MG.def('register', {
    name: 'Register', help: 'Scan the basket, handle the awkward items, take payment and count the change.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, store = GOODS[ctx.cfg.store] ? ctx.cfg.store : 'grocery', goods = GOODS[store];
      const S = scorer(ctx, ctx.secs * (1.0 - 0.06 * L));
      const normal = goods.filter((g) => g[4] === 'n'), special = goods.filter((g) => g[4] !== 'n');
      const plu = {}; goods.filter((g) => g[4] === 'p').forEach((g) => { let c; do { c = L >= 3 ? r.r(100, 999) : r.r(11, 99); } while (Object.values(plu).includes(c)); plu[g[0]] = String(c); });
      const year = 2031; let cust = null, phase = 'idle', entry = '', given = 0, done = 0, lock = 0;
      ctx.status(STORE[store] + ' — Space scans the next item.');
      const belt = h('div.mgs-belt'), receipt = h('div.mgs-receipt.num'), side = h('div.mgs-side'), bubble = h('div.mgs-bubble', '');
      ctx.el.appendChild(h('div.mgs-reg', [h('div.col.grow', [h('div.row', [h('div.mgs-face'), bubble]), belt, side]), h('div.col', { style: { width: '190px' } }, [h('span.cap', 'Receipt'), receipt, Object.keys(plu).length ? h('div.mgs-plu', [h('div.cap', 'PLU card'), ...Object.keys(plu).map((n) => h('div.kv.xs', [h('span', n), h('span', plu[n])]))]) : null])]));
      function next() {
        const n = r.r(2 + Math.ceil(L / 2), 3 + L), items = [];
        for (let i = 0; i < n; i++) { const g = r.chance(0.12 + L * 0.05) && special.length ? pick(r, special) : pick(r, normal); items.push({ g, scanned: false, gone: false }); }
        const born = r.chance(0.4) ? r.r(year - 20, year - 16) : r.r(year - 60, year - 21);
        cust = { items, total: 0, born, cash: r.chance(L >= 2 ? 0.55 : 0.4), card: pick(r, ['Debit', 'Credit', 'Tap']) };
        phase = 'scan'; entry = ''; given = 0; draw(); say(pick(r, ['Hi there.', 'Morning.', 'Just these.', 'In a rush, sorry.', 'Got a bag?', 'How’s your shift?']));
      }
      const say = (t) => { bubble.textContent = t; };
      const cur = () => cust && cust.items.find((it) => !it.scanned && !it.gone);
      function draw() {
        belt.textContent = ''; receipt.textContent = ''; side.textContent = '';
        cust.items.forEach((it, i) => { belt.appendChild(h('button.mgs-item' + (it.scanned ? '.done' : '') + (it.gone ? '.gone' : '') + (it === cur() ? '.cur' : ''), { 'data-i': i, 'data-kind': it.g[4], onclick: () => { if (it === cur()) scan(); } }, [ic(it.g[1], it.g[2], null, 3), h('div.xs', it.g[0])])); });
        cust.items.filter((it) => it.scanned).forEach((it) => receipt.appendChild(h('div.kv.xs', [h('span', it.g[0]), h('span', fmt(it.g[3]))])));
        receipt.appendChild(h('div.kv', [h('b', 'TOTAL'), h('b', fmt(cust.total))]));
        if (phase === 'scan') side.appendChild(h('div.row', [h('button.btn.pri', { onclick: scan }, ['Scan ', kbd('Space')]), h('span.xs.mut', 'Produce needs a PLU · alcohol needs ID' + (store === 'retail' ? ' · tagged goods need detagging' : ''))]));
        if (phase === 'plu') side.appendChild(h('div.row.wrap', [h('b', 'PLU for ' + cur().g[0] + ':'), h('span.mgs-entry.num', { id: 'mgs-entry' }, entry || '_'), ...'1234567890'.split('').map((d) => h('button.btn.sm', { 'data-d': d, onclick: () => digit(d) }, d)), h('button.btn.sm.ghost', { onclick: () => { entry = ''; draw(); } }, 'Clear')]));
        if (phase === 'tag') side.appendChild(h('div.row', [h('b', cur().g[0] + ' has a security tag.'), h('button.btn.pri', { 'data-act': 'detag', onclick: () => act('x') }, ['Detag ', kbd('X')])]));
        if (phase === 'age') side.appendChild(h('div.row.wrap', [h('div.mgs-id', [h('div.cap', 'Port Verity ID'), h('div.num', { 'data-born': cust.born }, 'Born ' + cust.born)]), h('div.xs.mut', L <= 2 ? '21+ means born ' + (year - 21) + ' or earlier.' : '21+ only. This year is ' + year + '.'), h('button.btn.good', { 'data-act': 'sell', onclick: () => act('y') }, ['Sell ', kbd('Y')]), h('button.btn.bad', { 'data-act': 'refuse', onclick: () => act('n') }, ['Refuse ', kbd('N')])]));
        if (phase === 'pay' && !cust.cash) side.appendChild(h('div.row', ['Debit', 'Credit', 'Tap'].map((c) => h('button.btn', { 'data-card': c, onclick: () => card(c) }, [c + ' ', kbd(c[0])]))));
        if (phase === 'pay' && cust.cash) {
          const due = Math.round((cust.tender - cust.total) * 100) / 100;
          side.appendChild(h('div.col', [h('div.row.wrap', [h('span', ['Tendered ', h('b.num', { 'data-tender': cust.tender }, fmt(cust.tender))]), L <= 3 ? h('span', ['· Change due ', h('b.num.acc', fmt(due))]) : h('span.mut.xs', '· work out the change'), h('span', ['· In hand ', h('b.num', { id: 'mgs-given' }, fmt(given))])]),
            h('div.row.wrap', [...DENOMS.map((d) => h('button.btn.sm', { 'data-den': d[0], onclick: () => coin(d[0]) }, [d[1] + ' ', kbd(d[2].toUpperCase())])), h('button.btn.sm.ghost', { onclick: () => { given = 0; draw(); } }, ['Reset ', kbd('⌫')]), h('button.btn.sm.pri', { 'data-act': 'give', onclick: give }, ['Hand over ', kbd('Enter')])])]));
        }
      }
      function bad(msg, n) { S.miss(n == null ? 1 : n); say(msg); lock = 0.5; }
      function ring(it) { it.scanned = true; cust.total = Math.round((cust.total + it.g[3]) * 100) / 100; S.hit(1, true); ctx.sfx('scan'); ctx.flash('good'); after(); }
      function after() {
        if (!cur()) {
          phase = 'pay';
          if (cust.total === 0) { say('Fine, I’ll go elsewhere.'); done++; S.hit(1, true); setTimeout(next, 250); return; }
          if (cust.cash) { const t = cust.total; cust.tender = pick(r, [Math.ceil(t / 5) * 5, Math.ceil(t / 10) * 10, Math.ceil(t / 20) * 20, Math.ceil(t)].filter((v) => v >= t)); say('Here’s ' + fmt(cust.tender) + '.'); }
          else say(cust.card === 'Tap' ? 'I’ll tap.' : cust.card + ', please.');
        } else phase = 'scan';
        draw();
      }
      function scan() {
        if (lock > 0 || phase !== 'scan') return; const it = cur(); if (!it) return;
        const k = it.g[4];
        if (k === 'p') { phase = 'plu'; entry = ''; draw(); } else if (k === 'a') { phase = 'age'; draw(); } else if (k === 't') { phase = 'tag'; draw(); } else ring(it);
      }
      function digit(d) {
        if (phase !== 'plu') return; entry += d; const want = plu[cur().g[0]];
        if (entry.length >= want.length) { if (entry === want) ring(cur()); else { entry = ''; bad('That’s not the right code…', 0.7); draw(); } } else draw();
      }
      function act(k) {
        if (lock > 0) return;
        if (phase === 'tag' && k === 'x') { ctx.sfx('click'); S.add(0.5); ring(cur()); }
        else if (phase === 'age' && (k === 'y' || k === 'n')) {
          const ok = cust.born <= year - 21, it = cur();
          if (k === 'y' && ok) { S.add(0.5); ring(it); }
          else if (k === 'n' && !ok) { it.gone = true; S.hit(1.5); say('Worth a try.'); after(); }
          else if (k === 'y') { it.scanned = true; cust.total = Math.round((cust.total + it.g[3]) * 100) / 100; bad('Manager saw that. They’re under 21!', 2); after(); }
          else { it.gone = true; bad('I’m forty-three! Unbelievable.', 1); after(); }
        }
      }
      function card(c) { if (lock > 0 || phase !== 'pay' || cust.cash) return; if (c === cust.card) finish(); else bad('No — ' + cust.card + '.', 0.7); }
      function coin(v) { if (phase !== 'pay' || !cust.cash) return; given = Math.round((given + v) * 100) / 100; ctx.sfx('click'); const e = document.getElementById('mgs-given'); if (e) e.textContent = fmt(given); }
      function give() {
        if (lock > 0 || phase !== 'pay' || !cust.cash) return; const due = Math.round((cust.tender - cust.total) * 100) / 100;
        if (Math.abs(given - due) < 0.005) finish(); else { bad(given < due ? 'You’ve short-changed me.' : 'Till’s going to be short…', 1); given = 0; draw(); }
      }
      function finish() { done++; S.hit(2, true); ctx.flash('good'); ctx.sfx('cash'); pop(ctx.el, 'Next!', 'good'); ctx.stats.customers = done; phase = 'idle'; setTimeout(() => { if (ctx.timeLeft > 0) next(); }, 250); }
      ctx.onKey((k) => {
        if (phase === 'scan' && k === ' ') scan();
        else if (phase === 'plu' && /^[0-9]$/.test(k)) digit(k);
        else if (phase === 'plu' && k === 'backspace') { entry = ''; draw(); }
        else if (phase === 'tag' || phase === 'age') act(k);
        else if (phase === 'pay' && !cust.cash) { const c = ['Debit', 'Credit', 'Tap'].find((x) => x[0].toLowerCase() === k); if (c) card(c); }
        else if (phase === 'pay') { const d = DENOMS.find((x) => x[2] === k); if (d) coin(d[0]); else if (k === 'enter') give(); else if (k === 'backspace') { given = 0; draw(); } }
      });
      ctx.onTick((dt) => { if (lock > 0) lock -= dt; });
      ctx.dbg = { get cust() { return cust; }, get phase() { return phase; }, plu, year, cur };
      next();
    }
  });
