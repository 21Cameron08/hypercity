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
    const upd = () => { ctx.raw = pts; ctx.setScore(Math.max(0, pts) / Math.max(den, 1e-6)); };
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
      function den() { S.den(Math.max(3, served + expired)); }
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
      const S = scorer(ctx, ctx.secs * lv(ctx, [1.6, 1.35, 1.1, 1.07, 1.05]));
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
        if (phase === 'scan') side.appendChild(h('div.row', [h('button.btn.pri', { onclick: scan }, ['Scan ', kbd('Space')]), h('span.xs.mut', store === 'retail' ? 'Tagged goods need detagging before they scan' : 'Loose goods need a PLU · age-restricted items need ID')]));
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

  /* ======================================================================
     3. SERVE — restaurant floor (canvas). stats.tips = dollars earned in tips.
     ====================================================================== */
  MG.def('serve', {
    name: 'Floor', help: 'Walk to raised hands to take orders, run plates from the pass, collect the bill. Two plates max.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 716, H = 372;
      const cv = h('canvas.mgs-cv', { width: W, height: H }); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.xs.mut', [kbd('WASD'), ' / ', kbd('←↑→↓'), ' walk · or click a table / the pass · service is automatic when you arrive']));
      const xs = [110, 275, 440, 605], ys = [158, 288], n = 3 + L, tables = [];
      for (let i = 0; i < n; i++) tables.push({ id: i + 1, x: xs[i % 4], y: ys[(i / 4) | 0], st: 'empty', t: r.fr(0, 3), pat: 0, max: 1, sat: 0, guests: [] });
      const w = { x: 358, y: 90, tx: null, ty: null, carry: [], face: 1, step: 0 }, held = {}, pass = [];
      let pts = 0, lost = 0, tips = 0, seatT = 0.5, flashT = [];
      ctx.stats.tips = 0;
      const score = () => ctx.setScore(pts / Math.max(6, pts + 3 * lost));
      const say = (t, text, col) => flashT.push({ x: t.x, y: t.y - 44, text, col, a: 1.2 });
      function seat() {
        const free = tables.filter((t) => t.st === 'empty' && t.t <= 0); if (!free.length) return;
        const t = pick(r, free); t.st = 'order'; t.max = t.pat = 17 - L; t.sat = 0;
        t.guests = []; const k = r.r(2, 4); for (let i = 0; i < k; i++) t.guests.push(pick(r, [P.red, P.blue, P.green, P.purple, P.orange, P.teal, P.pink, P.amber]));
        ctx.sfx('tick');
      }
      function leave(t) { lost++; t.st = 'empty'; t.t = 3; say(t, 'LEFT!', P.neonRed); ctx.flash('bad'); ctx.sfx('error'); let i = pass.indexOf(t.id); if (i >= 0) pass.splice(i, 1); i = w.carry.indexOf(t.id); if (i >= 0) w.carry.splice(i, 1); score(); }
      function good(t, text) { pts++; t.sat += t.pat / t.max; say(t, text, P.neonLime); ctx.sfx('good'); score(); }
      function interact() {
        if (w.y < 84 && Math.abs(w.x - 358) < 130) while (w.carry.length < 2 && pass.length) { w.carry.push(pass.shift()); ctx.sfx('click'); }
        for (const t of tables) {
          if (Math.hypot(w.x - t.x, w.y - (t.y + 30)) > 30) continue;
          if (t.st === 'order') { good(t, 'ORDER IN'); t.st = 'cook'; t.t = r.fr(3.2, 5.2); t.max = t.pat = 21 - L * 1.2; }
          else if (t.st === 'food' && w.carry.includes(t.id)) { w.carry.splice(w.carry.indexOf(t.id), 1); good(t, 'ENJOY'); t.st = 'eat'; t.t = r.fr(3, 4.5); }
          else if (t.st === 'pay') {
            const tip = Math.round((2 + L * 0.7) * t.guests.length * 0.5 * clamp((t.sat + t.pat / t.max) / 3 + 0.15, 0.1, 1) * 100) / 100;
            tips += tip; ctx.stats.tips = Math.round(tips * 100) / 100; pts++; say(t, '+$' + tip.toFixed(2), P.neonAmber); ctx.sfx('cash'); ctx.flash('good');
            t.st = 'empty'; t.t = r.fr(2, 4); ctx.stats.tables = (ctx.stats.tables || 0) + 1; score();
          }
        }
      }
      const keymap = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' };
      ctx.onKey((k) => { if (keymap[k]) { held[keymap[k]] = true; w.tx = null; } });
      const ku = (e) => { const m = keymap[e.key.toLowerCase()]; if (m) held[m] = false; };
      window.addEventListener('keyup', ku, true); ctx.onEnd(() => window.removeEventListener('keyup', ku, true));
      cv.addEventListener('mousedown', (e) => {
        const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height;
        const t = tables.find((q) => Math.hypot(q.x - x, q.y - y) < 52);
        if (t) { w.tx = t.x; w.ty = t.y + 32; } else if (y < 70) { w.tx = clamp(x, 250, 466); w.ty = 74; } else { w.tx = x; w.ty = y; }
      });
      ctx.onTick((dt) => {
        seatT -= dt; if (seatT <= 0) { seat(); seatT = (7.0 - L * 0.6) * r.fr(0.75, 1.25); }
        let dx = (held.r ? 1 : 0) - (held.l ? 1 : 0), dy = (held.d ? 1 : 0) - (held.u ? 1 : 0);
        if (!dx && !dy && w.tx != null) { const ex = w.tx - w.x, ey = w.ty - w.y, d = Math.hypot(ex, ey); if (d < 4) w.tx = null; else { dx = ex / d; dy = ey / d; } }
        if (dx || dy) { const m = Math.hypot(dx, dy), sp = 215; w.x = clamp(w.x + dx / m * sp * dt, 14, W - 14); w.y = clamp(w.y + dy / m * sp * dt, 66, H - 10); w.step += dt * 9; if (dx) w.face = dx > 0 ? 1 : -1; }
        for (const t of tables) {
          if (t.st === 'empty') { t.t -= dt; continue; }
          if (t.st === 'eat') { t.t -= dt; if (t.t <= 0) { t.st = 'pay'; t.max = t.pat = 14 - L * 0.8; } continue; }
          if (t.st === 'cook') { t.t -= dt; if (t.t <= 0) { t.st = 'food'; pass.push(t.id); ctx.sfx('tick'); } }
          t.pat -= dt; if (t.pat <= 0) leave(t);
        }
        interact(); draw(dt);
      });
      function draw(dt) {
        px.rect(g, 0, 0, W, H, '#4a3226'); for (let y = 0, k = 0; y < H; y += 24, k++) { px.rect(g, 0, y, W, 1, '#3d2a20'); for (let x = (k % 2) * 36 - 36, j = 0; x < W; x += 72, j++) { px.rect(g, x, y + 1, 1, 23, '#3d2a20'); if ((j + k) % 3 === 0) px.rect(g, x + 1, y + 1, 71, 23, '#523a2c'); } }
        px.rect(g, 0, 0, W, 58, '#2a2440'); px.rect(g, 228, 18, 260, 40, '#6d7a8c'); px.rect(g, 228, 52, 260, 6, '#465063'); px.rect(g, 228, 18, 260, 3, '#b8c4d0');
        px.text(g, 'KITCHEN PASS', 312, 6, P.neonAmber, { scale: 2 });
        pass.forEach((id, i) => { const x = 262 + i * 40; px.ellipse(g, x, 38, 14, 8, '#f4efe6'); px.ellipse(g, x, 37, 8, 4, P.orange); px.text(g, String(id), x - 3, 24, '#16121f', { scale: 2, bold: true }); });
        const ents = tables.map((t) => ({ y: t.y, t })).concat([{ y: w.y - 30, w: 1 }]).sort((a, b) => a.y - b.y);
        for (const e of ents) {
          if (e.w) { drawWaiter(); continue; }
          const t = e.t;
          px.ellipse(g, t.x, t.y + 22, 30, 9, 'rgba(0,0,0,.3)');
          t.guests.forEach((c, i) => { if (t.st === 'empty') return; const a = (i / t.guests.length) * 6.283 + 0.6, gx = t.x + Math.cos(a) * 32, gy = t.y + Math.sin(a) * 16 - 4; px.rect(g, gx - 6, gy, 12, 12, c); px.circle(g, gx, gy - 4, 6, pick(HC.RNG(t.id * 7 + i), P.skin)); });
          px.ellipse(g, t.x, t.y, 28, 18, '#cfc4ad'); px.ellipse(g, t.x, t.y - 3, 28, 18, '#f4efe6');
          px.text(g, String(t.id), t.x - 3, t.y - 8, '#9a968f', { scale: 2, bold: true });
          if (t.st === 'eat' || t.st === 'pay') { px.ellipse(g, t.x - 10, t.y - 2, 7, 4, '#e3d9c6'); px.ellipse(g, t.x + 10, t.y - 4, 7, 4, '#e3d9c6'); if (t.st === 'eat') { px.ellipse(g, t.x - 10, t.y - 3, 4, 2, P.orange); px.ellipse(g, t.x + 10, t.y - 5, 4, 2, P.green); } }
          if (t.st !== 'empty' && t.st !== 'eat') {
            const b = t.st === 'order' ? ['!', P.neonAmber] : t.st === 'cook' ? ['...', '#9c95b3'] : t.st === 'food' ? ['#' + t.id, P.neonCyan] : ['$', P.neonLime];
            const bw = px.textW(b[0], { scale: 2 }) + 10, bob = t.st === 'cook' ? 0 : Math.round(Math.sin(performance.now() / 160 + t.id) * 2);
            px.rect(g, t.x - bw / 2, t.y - 50 + bob, bw, 18, '#16121f'); px.rect(g, t.x - bw / 2 + 1, t.y - 49 + bob, bw - 2, 16, b[1]); px.text(g, b[0], Math.round(t.x - bw / 2 + 5), t.y - 46 + bob, '#16121f', { scale: 2 });
            const f = clamp(t.pat / t.max, 0, 1); px.rect(g, t.x - 20, t.y + 24, 40, 4, '#16121f'); px.rect(g, t.x - 20, t.y + 24, Math.round(40 * f), 4, f > 0.5 ? P.green : f > 0.25 ? P.amber : P.red);
          }
        }
        for (const f of flashT) { f.a -= dt; f.y -= dt * 22; px.text(g, f.text, Math.round(f.x - px.textW(f.text, { scale: 2 }) / 2), Math.round(f.y), f.col, { scale: 2, shadow: '#16121f' }); }
        flashT = flashT.filter((f) => f.a > 0);
      }
      function drawWaiter() {
        const x = Math.round(w.x), y = Math.round(w.y), bob = (Math.floor(w.step) & 1);
        px.ellipse(g, x, y, 10, 4, 'rgba(0,0,0,.35)');
        px.rect(g, x - 6, y - 12 + bob, 5, 12 - bob, '#16121f'); px.rect(g, x + 1, y - 12 - bob + 1, 5, 11 + bob, '#16121f');
        px.rect(g, x - 8, y - 28, 16, 17, '#f4efe6'); px.rect(g, x - 8, y - 28, 5, 17, '#2a2440'); px.rect(g, x + 3, y - 28, 5, 17, '#2a2440'); px.rect(g, x - 1, y - 27, 2, 3, P.red);
        px.circle(g, x, y - 34, 7, P.skin[2]); px.rect(g, x - 7, y - 42, 14, 5, P.hair[1]);
        w.carry.forEach((id, i) => { const cx = x + (i ? 16 : -16), cy = y - 40; px.rect(g, cx - 1, cy, 2, 12, P.skin[2]); px.ellipse(g, cx, cy, 11, 5, '#f4efe6'); px.ellipse(g, cx, cy - 1, 6, 3, P.orange); px.text(g, String(id), cx - 3, cy - 14, P.neonCyan, { scale: 2, shadow: '#16121f' }); });
      }
      ctx.dbg = { tables, w, pass, get lost() { return lost; }, W, H, cv };
    }
  });

  /* ======================================================================
     4. SORT — parcel belt (Longhaul Logistics)
     ====================================================================== */
  const DIST = [['CX', 'Crown Exchange', '#5d86c9'], ['OS', 'Old Saltgate', '#b0603f'], ['GL', 'The Glow', '#e0509c'], ['RW', 'Rustwater', '#8a8478'], ['TW', 'Tradewinds', '#e2a03a'], ['ST', 'The Strand', '#3fb6c2'], ['AH', 'Aurelia Heights', '#e8c95a']];
  MG.def('sort', {
    name: 'Sort line', help: 'Route the lead parcel into its district chute before it runs off the belt.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, BW = 716;
      const chutes = DIST.slice(0, lv(ctx, [3, 4, 5, 6, 7])).map((d, i) => ({ key: String(i + 1), code: d[0], name: d[1], col: d[2] }));
      if (L >= 3) chutes.push({ key: 'f', code: 'FR', name: 'Fragile', col: '#ff6464' });
      if (L >= 4) chutes.push({ key: 'o', code: 'OV', name: 'Oversize', col: '#b78cff' });
      let parcels = [], hits = 0, wrong = 0, missed = 0, gap = 0, nid = 0;
      ctx.status('Longhaul Logistics, Rustwater hub — number keys pick the chute' + (L >= 3 ? '; fragile and oversize parcels have their own lanes.' : '.'));
      const belt = h('div.mgs-conv', h('div.mgs-convend'));
      const row = h('div.mgs-chutes', chutes.map((c) => { c.el = h('button.mg-tile.mgs-chute', { 'data-key': c.key, style: { borderBottomColor: c.col }, onclick: () => route(c.key) }, [kbd(c.key.toUpperCase()), h('b', { style: { color: c.col } }, c.code), h('div.xs.mut', c.name)]); return c.el; }));
      ctx.el.appendChild(belt); ctx.el.appendChild(row);
      const score = () => ctx.setScore((hits - 0.5 * wrong) / Math.max(4, hits + wrong + missed));
      function spawn() {
        const d = r.i(chutes.filter((c) => c.key >= '1' && c.key <= '9').length), frag = L >= 3 && r.chance(0.16), over = !frag && L >= 4 && r.chance(0.14);
        const D = DIST[d], want = frag ? 'f' : over ? 'o' : String(d + 1);
        const p = { id: nid++, x: -70, want, w: over ? 86 : 58 };
        p.el = h('div.mgs-parcel' + (over ? '.over' : ''), { 'data-want': want, style: { width: p.w + 'px' } }, [L <= 3 ? h('i.stripe', { style: { background: D[2] } }) : null, h('b.num', L <= 2 ? D[0] : D[0] + '-' + r.r(100, 999)), L <= 2 ? h('span.xs', D[1]) : null, frag ? h('em', 'FRAGILE') : null, over ? h('em.ov', 'OVERSIZE') : null]);
        belt.appendChild(p.el); parcels.push(p); gap = (150 - L * 9) * r.fr(0.85, 1.35) + (over ? 30 : 0);
      }
      function route(key) {
        const p = parcels[0]; if (!p) return;
        const c = chutes.find((q) => q.key === key); if (!c) return;
        parcels.shift(); const ok = p.want === key;
        if (ok) { hits++; ctx.flash('good'); ctx.sfx('good'); } else { wrong++; ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, 'Mis-sort!', 'bad'); }
        c.el.classList.remove('ok', 'no'); void c.el.offsetWidth; c.el.classList.add(ok ? 'ok' : 'no'); setTimeout(() => c.el.classList.remove('ok', 'no'), 300);
        p.el.classList.add('drop'); setTimeout(() => p.el.remove(), 260); score(); mark();
      }
      const mark = () => parcels.forEach((p, i) => p.el.classList.toggle('lead', i === 0));
      ctx.onKey((k) => route(k));
      ctx.onTick((dt) => {
        const sp = (60 + 13 * L) * (1 + 0.35 * (1 - ctx.timeLeft / ctx.secs)), mv = sp * dt;
        gap -= mv; if (gap <= 0) { spawn(); mark(); }
        for (const p of parcels) { p.x += mv; p.el.style.transform = 'translateX(' + Math.round(p.x) + 'px)'; }
        while (parcels.length && parcels[0].x > BW - 96) { const p = parcels.shift(); missed++; p.el.classList.add('fall'); setTimeout(() => p.el.remove(), 300); ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, 'Off the belt!', 'bad'); score(); mark(); }
      });
      ctx.dbg = { get parcels() { return parcels; }, chutes };
    }
  });

  /* ======================================================================
     5. STOCK — shelf planogram
     ====================================================================== */
  MG.def('stock', {
    name: 'Stocking', help: 'Put each box from the cart into its facing. Fix messy facings. Wrong shelf costs time.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, seen = {};
      const pool = GOODS.grocery.concat(GOODS.discount).filter((g) => (seen[g[0]] ? false : (seen[g[0]] = true)));
      const dims = lv(ctx, [[2, 4], [2, 5], [3, 5], [3, 6], [4, 6]]), S = scorer(ctx, ctx.secs * lv(ctx, [1.4, 1.3, 1.15, 1.05, 0.95]));
      let bay = [], cart = [], cur = { r: 0, c: 0 }, lock = 0, aisle = r.r(3, 9), bays = 0;
      const shelf = h('div.mgs-shelf', { style: { gridTemplateColumns: 'repeat(' + dims[1] + ', 1fr)' } }), hand = h('div.mgs-hand'), title = h('span.cap', '');
      const bin = h('button.btn.sm', { 'data-act': 'toss', onclick: toss }, ['Back stock ', kbd('B')]);
      ctx.el.appendChild(h('div.row.top.grow', [h('div.col.grow', [title, shelf]), h('div.col', { style: { width: '150px' } }, [h('span.cap', 'Cart'), hand, L >= 3 ? bin : null, h('div.xs.mut', [kbd('←↑→↓'), ' move ', kbd('Space'), ' place'])])]));
      function newBay() {
        const ps = r.shuffle(pool.slice()); bay = []; cart = [];
        for (let i = 0; i < dims[0] * dims[1]; i++) { const f = { p: ps[i], need: r.r(1, L >= 3 ? 3 : 2), have: 0, messy: false }; bay.push(f); for (let k = 0; k < f.need; k++) cart.push(f.p); }
        if (L >= 3) for (let k = 0; k < 1 + L; k++) cart.push(Object.assign(ps[dims[0] * dims[1] + k].slice(), { decoy: true }));
        r.shuffle(cart); aisle++; title.textContent = 'Aisle ' + aisle + ' — bay ' + (bays + 1); draw();
      }
      function draw() {
        shelf.textContent = '';
        bay.forEach((f, i) => {
          const slots = []; for (let k = 0; k < f.need; k++) slots.push(h('span' + (k < f.have ? '' : '.ghost'), ic(f.p[1], f.p[2], null, 2)));
          shelf.appendChild(h('button.mgs-face2' + (i === cur.r * dims[1] + cur.c ? '.cur' : '') + (f.messy ? '.messy' : '') + (f.have >= f.need ? '.full' : ''), { 'data-i': i, 'data-name': f.p[0], onclick: () => { cur = { r: (i / dims[1]) | 0, c: i % dims[1] }; place(); } }, [h('div.row', { style: { gap: '2px', justifyContent: 'center' } }, slots), h('div.xs', f.p[0])]));
        });
        hand.textContent = '';
        if (cart[0]) hand.appendChild(h('div.mgs-inhand', { 'data-name': cart[0][0], 'data-decoy': cart[0].decoy ? '1' : '' }, [ic(cart[0][1], cart[0][2], null, 4), h('b.sm', cart[0][0])]));
        hand.appendChild(h('div.row.wrap', { style: { gap: '3px' } }, cart.slice(1, 7).map((p) => ic(p[1], p[2], null, 2))));
        hand.appendChild(h('div.xs.mut', cart.length + ' left'));
      }
      function check() { if (!cart.length && bay.every((f) => f.have >= f.need && !f.messy)) { bays++; ctx.stats.bays = bays; S.hit(1); pop(ctx.el, 'Bay faced up!', 'good'); newBay(); } }
      function wrongMove(msg) { S.miss(0.5); lock = 0.7; pop(ctx.el, msg, 'bad'); }
      function place() {
        if (lock > 0) return; const f = bay[cur.r * dims[1] + cur.c];
        if (f.messy) { f.messy = false; S.add(0.5); ctx.sfx('click'); draw(); check(); return; }
        const p = cart[0]; if (!p) { draw(); return; }
        if (p.decoy || p[0] !== f.p[0] || f.have >= f.need) { wrongMove('Wrong facing!'); draw(); return; }
        f.have++; cart.shift(); S.hit(1, true); ctx.sfx('click');
        if (L >= 2 && r.chance(0.1 + 0.03 * L)) { const o = bay.filter((q) => q.have > 0 && !q.messy && q !== f); if (o.length) pick(r, o).messy = true; }
        draw(); check();
      }
      function toss() { if (lock > 0 || !cart[0]) return; if (cart[0].decoy) { cart.shift(); S.hit(1, true); ctx.sfx('click'); draw(); check(); } else wrongMove('That belongs here!'); }
      ctx.onKey((k) => {
        if (k === 'arrowleft') cur.c = (cur.c + dims[1] - 1) % dims[1]; else if (k === 'arrowright') cur.c = (cur.c + 1) % dims[1];
        else if (k === 'arrowup') cur.r = (cur.r + dims[0] - 1) % dims[0]; else if (k === 'arrowdown') cur.r = (cur.r + 1) % dims[0];
        else if (k === ' ' || k === 'enter') { place(); return; } else if (k === 'b') { toss(); return; } else return;
        draw();
      });
      ctx.onTick((dt) => { if (lock > 0) { lock -= dt; shelf.classList.toggle('locked', lock > 0); } });
      ctx.dbg = { get bay() { return bay; }, get cart() { return cart; }, dims, get lock() { return lock; } };
      newBay();
    }
  });

  /* ======================================================================
     6. CLEAN — janitor rounds
     ====================================================================== */
  Object.assign(SH, {
    puddle(g, c) { px.ellipse(g, 6, 7, 5.5, 3.2, c); px.ellipse(g, 4, 6, 2, 1, px.shade(c, 0.5)); px.pix(g, 9, 4, c); },
    trash(g) { px.circle(g, 4, 7, 3, '#e3d9c6'); px.pix(g, 3, 6, '#9a968f'); px.pix(g, 5, 8, '#9a968f'); px.rrect(g, 7, 4, 4, 6, '#d1423f', 1); px.rect(g, 7, 6, 4, 1, '#f4efe6'); },
    grime(g, c) { px.speckle(g, 1, 2, 10, 9, c, 0.5, 7); px.speckle(g, 3, 4, 6, 5, px.shade(c, -0.4), 0.5, 3); },
    mop(g) { px.line(g, 10, 1, 5, 8, '#a67444'); px.rect(g, 1, 8, 8, 3, '#e3d9c6'); px.rect(g, 2, 9, 1, 2, '#9a968f'); px.rect(g, 5, 9, 1, 2, '#9a968f'); },
    spray(g, c) { px.rect(g, 4, 5, 5, 6, c); px.rect(g, 5, 2, 3, 3, '#2a2440'); px.rect(g, 8, 2, 2, 1, '#2a2440'); px.rect(g, 5, 7, 3, 2, '#f4efe6'); },
    sack(g, c) { px.rrect(g, 2, 4, 8, 7, c, 2); px.rect(g, 5, 2, 2, 2, c); px.rect(g, 4, 4, 4, 1, px.shade(c, -0.4)); px.pix(g, 4, 6, px.shade(c, 0.4)); }
  });
  const TOOLS = [['Mop', 'mop', '#e3d9c6', 'spills'], ['Bag', 'sack', '#8d8a84', 'litter'], ['Spray', 'spray', '#3fb6c2', 'grime']];
  const MESS = [['puddle', '#4a94bf'], ['trash', '#e3d9c6'], ['grime', '#6b4a34']];
  MG.def('clean', {
    name: 'Rounds', help: 'Walk the floor and clear every mess with the right tool before someone complains.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, GW = 14, GH = 7, CS = 48;
      const desk = (x, y) => x % 3 === 1 && y % 2 === 1 && HC.rand01(x, y, seed) < 0.75;
      const seed = r.i(9999), messes = new Map();
      let pos = { x: 0, y: 0 }, tool = 0, busy = 0, path = [], stepT = 0, cleaned = 0, complaints = 0, smears = 0, spawnT = 0;
      const floor = h('div.mgs-floor', { style: { width: GW * CS + 'px', height: GH * CS + 'px' } });
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) floor.appendChild(h('div.mgs-cell' + (desk(x, y) ? '.desk' : ''), { 'data-x': x, 'data-y': y, style: { left: x * CS + 'px', top: y * CS + 'px' }, onclick: () => goTo(x, y) }));
      const jan = h('div.mgs-jan', [HC.icon(px.cache('mgs:jan', () => px.sprite(12, 16, (g) => { px.ellipse(g, 6, 15, 4, 1, 'rgba(0,0,0,.4)'); px.rect(g, 3, 6, 6, 6, '#3f74c9'); px.rect(g, 3, 12, 2, 3, '#2b4a86'); px.rect(g, 7, 12, 2, 3, '#2b4a86'); px.rect(g, 4, 2, 4, 4, P.skin[3]); px.rect(g, 3, 1, 6, 2, '#2b4a86'); px.rect(g, 5, 7, 2, 2, '#f6d960'); })), 3), h('span.tool')]);
      floor.appendChild(jan);
      const toolBtns = TOOLS.map((t, i) => h('button.mg-tile.mgs-tool', { 'data-tool': i, onclick: () => setTool(i) }, [ic(t[1], t[2], null, 2), ' ' + t[0] + ' ', kbd(String(i + 1)), h('span.xs.mut', ' ' + t[3])]));
      ctx.el.appendChild(h('div.row', toolBtns.concat([h('span.xs.mut.grow.right', [kbd('WASD'), ' / click to walk'])])));
      ctx.el.appendChild(floor);
      const score = () => ctx.setScore((cleaned - 0.5 * complaints - 0.25 * smears) / Math.max(5, cleaned + complaints));
      const key = (x, y) => x + ',' + y, ok = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && !desk(x, y);
      function place() { jan.style.transform = 'translate(' + (pos.x * CS + 6) + 'px,' + (pos.y * CS - 6) + 'px)'; }
      function setTool(i) { tool = i; toolBtns.forEach((b, j) => b.classList.toggle('on', j === i)); jan.lastChild.textContent = ''; jan.lastChild.appendChild(ic(TOOLS[i][1], TOOLS[i][2], null, 2)); tryClean(); }
      function addMess(x, y, type) {
        if (!ok(x, y) || messes.has(key(x, y)) || (x === pos.x && y === pos.y)) return;
        const m = { x, y, type, age: 0, late: false, smeared: false }; m.el = h('div.mgs-mess', { 'data-type': type, style: { left: x * CS + 'px', top: y * CS + 'px' } }, ic(MESS[type][0], MESS[type][1], null, 3));
        floor.insertBefore(m.el, jan); messes.set(key(x, y), m);
      }
      function spawn() {
        if (messes.size >= 5 + L) return; const x = r.i(GW), y = r.i(GH), type = r.i(3);
        if (L >= 4 && r.chance(0.35)) { const dx = r.chance(0.5) ? 1 : 0; for (let i = 0; i < 3; i++) addMess(x + dx * i, y + (1 - dx) * i, 2); } else addMess(x, y, type);
      }
      function tryClean() {
        const m = messes.get(key(pos.x, pos.y)); if (!m || busy > 0) return;
        if (m.type === tool) { busy = 0.26; jan.classList.add('scrub'); ctx.sfx(tool === 2 ? 'pour' : 'click'); m.cleaning = true; }
        else if (!m.smeared) { m.smeared = true; smears++; m.el.classList.add('smear'); ctx.flash('bad'); ctx.sfx('error'); pop(floor, 'Wrong tool!', 'bad', pos.x * CS, pos.y * CS - 10); score(); }
      }
      function move(dx, dy) { if (busy > 0) return false; const x = pos.x + dx, y = pos.y + dy; if (!ok(x, y)) return false; pos = { x, y }; place(); tryClean(); return true; }
      function goTo(tx, ty) {
        if (!ok(tx, ty)) return; const prev = new Map([[key(pos.x, pos.y), null]]), q = [[pos.x, pos.y]];
        while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (ok(nx, ny) && !prev.has(key(nx, ny))) { prev.set(key(nx, ny), [x, y]); q.push([nx, ny]); } } }
        path = []; let c = [tx, ty]; if (!prev.has(key(tx, ty))) return; while (prev.get(key(c[0], c[1]))) { path.unshift(c); c = prev.get(key(c[0], c[1])); }
      }
      ctx.onKey((k) => {
        const d = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k];
        if (d) { path = []; move(d[0], d[1]); } else if (k === '1' || k === '2' || k === '3') setTool(+k - 1); else if (k === ' ') tryClean();
      });
      ctx.onTick((dt) => {
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = (2.7 - 0.3 * L) * r.fr(0.7, 1.3); }
        if (busy > 0) { busy -= dt; if (busy <= 0) { jan.classList.remove('scrub'); const m = messes.get(key(pos.x, pos.y)); if (m && m.cleaning) { m.el.remove(); messes.delete(key(pos.x, pos.y)); cleaned++; ctx.stats.cleaned = cleaned; ctx.flash('good'); ctx.sfx('good'); score(); } } }
        else if (path.length) { stepT -= dt; if (stepT <= 0) { const c = path.shift(); stepT = 0.085; if (!move(c[0] - pos.x, c[1] - pos.y)) path = []; } }
        for (const m of messes.values()) { m.age += dt; if (!m.late && m.age > 15 - L) { m.late = true; complaints++; m.el.classList.add('late'); ctx.flash('bad'); ctx.sfx('error'); pop(floor, 'Complaint!', 'bad', m.x * CS, m.y * CS - 10); score(); } }
      });
      ctx.dbg = { messes, get pos() { return pos; }, get tool() { return tool; }, get busy() { return busy; }, ok, GW, GH };
      for (let i = 0; i < 3; i++) spawn(); place(); setTool(0);
    }
  });

  /* ======================================================================
     7. REPAIR — mechanic's bay: read the complaint, run tests, replace the part
     ====================================================================== */
  const R_TESTS = [['voff', 'Multimeter — battery at rest', '12.6 V'], ['vrun', 'Charging test — engine running', '14.2 V'], ['start', 'Starter draw', '150 A, healthy'], ['fuel', 'Fuel pressure', '45 psi'], ['scan', 'OBD scan', 'No codes stored'], ['spark', 'Spark check', 'Strong blue spark'], ['cool', 'Coolant level', 'Full'], ['temp', 'Temp probe', '88°C, both hoses hot'], ['belt', 'Belt inspection', 'Tight, no cracks'], ['brake', 'Brake inspection', 'Pads 8 mm']];
  const R_PARTS = [['battery', 'Battery'], ['alt', 'Alternator'], ['starter', 'Starter'], ['plugs', 'Spark plugs'], ['pump', 'Fuel pump'], ['inj', 'Injectors'], ['rad', 'Radiator'], ['stat', 'Thermostat'], ['belt', 'Drive belt'], ['pads', 'Brake pads']];
  const R_SIG = {
    battery: { voff: '10.4 V', start: 'No reading — supply too low' }, alt: { voff: '11.8 V', vrun: '12.0 V, not charging', scan: 'P0562 system voltage low' },
    starter: { start: '0 A — dead spot', vrun: 'Engine will not crank' }, plugs: { scan: 'P0300 random misfire', spark: 'Weak orange spark' },
    pump: { fuel: '12 psi', scan: 'P0087 rail pressure low' }, inj: { scan: 'P0172 running rich' },
    rad: { scan: 'P0217 overheat', cool: 'Low — crust on the core', temp: '118°C' }, stat: { scan: 'P0217 overheat', temp: '116°C, upper hose cold' },
    belt: { vrun: '12.9 V, flickering', scan: 'P0562 system voltage low', temp: '101°C, pump slipping', belt: 'Glazed and cracked' }, pads: { brake: 'Pads 1 mm — metal on metal' }
  };
  const R_SAY = [['Turn the key and it just clicks.', ['battery', 'starter'], 1], ['It cranks and cranks but never catches.', ['pump', 'plugs'], 1], ['Died on the Bayline with the battery light on.', ['alt', 'belt'], 1], ['Temperature needle goes straight to red.', ['rad', 'stat', 'belt'], 1], ['Idles rough and stinks of fuel.', ['inj', 'plugs'], 1], ['Gutless and drinking fuel lately.', ['inj', 'pump', 'plugs'], 1], ['Horrible screech. You’ll hear it.', ['belt', 'pads'], 1], ['Headlights go dim at every red light.', ['alt', 'battery', 'belt'], 1],
    ['Check-engine light came on. That’s all I know.', ['plugs', 'inj', 'pump', 'alt', 'rad', 'stat', 'belt'], 3], ['It’s just not right. You’re the mechanic.', ['battery', 'alt', 'starter', 'plugs', 'pump', 'inj', 'rad', 'stat', 'belt', 'pads'], 3]];
  const R_CARS = ['’14 Kestrel Finch', '’09 Hoshi Pico', '’17 Brusk Hauler', '’21 Kestrel Merlin', '’11 Hoshi Lumen', '’19 Brusk Boulder', '’06 Kestrel Sparrow', '’16 Hoshi Lumen', '’12 Brusk Hauler'];
  const R_MANUAL = ['Rest volts under 11 = battery · about 11.8 = something is not charging it', 'Running volts 12.0 flat = alternator · flickering = belt slip', 'P0562 = alternator or belt · P0217 = radiator or thermostat', 'Overheat + low coolant = radiator · cold upper hose = thermostat', 'P0300 + weak spark = plugs · P0172 = injectors · P0087 / low psi = pump', 'No codes at all? Think battery, starter or brakes'];
  const QW = 'qwertyuiop';
  MG.def('repair', {
    name: 'Service bay', help: 'Read the complaint, spend your tests wisely, then replace the faulty part.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, S = scorer(ctx, ctx.secs / lv(ctx, [10, 10, 11, 12, 12]));
      let car = null, busy = 0, busyDur = 1, after = null, cars = 0;
      const card = h('div.mgs-car'), log = h('div.mgs-log'), prog = h('i');
      const tBtns = R_TESTS.map((t, i) => h('button.mg-tile.mgs-rb', { 'data-test': t[0], onclick: () => test(i) }, [kbd(String((i + 1) % 10)), ' ' + t[1]]));
      const pBtns = R_PARTS.map((p, i) => h('button.mg-tile.mgs-rb', { 'data-part': p[0], onclick: () => replace(i) }, [kbd(QW[i].toUpperCase()), ' ' + p[1]]));
      ctx.el.appendChild(h('div.mgs-repair', [
        h('div.col', [card, h('span.cap', 'Readings'), log, h('div.bar.cy', prog)]),
        h('div.col', [h('span.cap', 'Run a test'), h('div.mgs-rgrid', tBtns)]),
        h('div.col', [h('span.cap', 'Replace a part'), h('div.mgs-rgrid', pBtns)])
      ]));
      ctx.el.appendChild(h('div.mgs-manual', [h('span.cap', 'Shop manual'), ...R_MANUAL.map((m) => h('div.xs.mut', m))]));
      function next() {
        const pool = R_SAY.filter((c) => c[2] <= L), c = pick(r, pool), f1 = pick(r, c[1]); let faults = [f1], say = c[0];
        if (L >= 4 && r.chance(0.35)) {
          const f2 = ['plugs', 'inj', 'pump'].includes(f1) && r.chance(0.5) ? pick(r, ['rad', 'stat']) : 'pads';
          if (f2 !== f1) { faults.push(f2); say += ' ' + pick(r, R_SAY.filter((x) => x[2] === 1 && x[1].includes(f2)))[0]; }
        }
        car = { name: pick(r, R_CARS), col: pick(r, [P.red, P.blue, P.silver, P.green, P.amber, P.navy]), faults, fixed: [], say, tests: lv(ctx, [4, 3, 3, 3, 3]) + (faults.length > 1 ? 2 : 0), ran: {} };
        draw(); log.textContent = ''; tBtns.forEach((b) => b.classList.remove('on')); pBtns.forEach((b) => b.classList.remove('ok', 'no'));
      }
      function draw() {
        card.textContent = '';
        card.appendChild(h('div.row', [HC.icon(px.cache('mgs:car' + car.col, () => px.sprite(28, 14, (g) => { px.rrect(g, 1, 6, 26, 6, car.col, 2); px.rrect(g, 7, 1, 13, 6, car.col, 2); px.rect(g, 9, 3, 4, 3, P.glassL); px.rect(g, 14, 3, 4, 3, P.glassL); px.circle(g, 7, 12, 2.5, P.ink); px.circle(g, 21, 12, 2.5, P.ink); px.pix(g, 26, 8, P.yellow); px.pix(g, 1, 8, P.red); })), 3), h('div.col', { style: { gap: '2px' } }, [h('b', car.name), h('span.xs.mut', 'Tests left: ' + car.tests + (car.faults.length > 1 ? ' · two faults' : ''))])]));
        card.appendChild(h('div.mgs-say', '“' + car.say + '”'));
      }
      function start(dur, fn) { busy = busyDur = dur; after = fn; ctx.el.classList.add('mgs-busy'); }
      function test(i) {
        if (busy > 0 || !car) return; const t = R_TESTS[i];
        if (car.ran[t[0]]) return;
        if (car.tests <= 0) { pop(ctx.el, 'No bay time left — make the call', 'bad'); ctx.sfx('error'); return; }
        car.tests--; car.ran[t[0]] = true; tBtns[i].classList.add('on'); ctx.sfx('drill'); draw();
        start(0.7, () => {
          const ab = car.faults.filter((f) => !car.fixed.includes(f) && R_SIG[f][t[0]]).map((f) => R_SIG[f][t[0]]);
          log.appendChild(h('div.kv.xs' + (ab.length ? '.abn' : ''), { 'data-test': t[0], 'data-abn': ab.length ? '1' : '' }, [h('span', t[1].split(' —')[0]), h('span', ab.length ? ab.join(' + ') : t[2])])); log.scrollTop = 1e4;
        });
      }
      function replace(i) {
        if (busy > 0 || !car) return; const p = R_PARTS[i][0]; ctx.sfx('drill');
        start(1.2, () => {
          if (car.faults.includes(p) && !car.fixed.includes(p)) {
            car.fixed.push(p); pBtns[i].classList.add('ok');
            if (car.fixed.length === car.faults.length) { cars++; ctx.stats.cars = cars; S.hit(1); ctx.sfx('cash'); pop(ctx.el, 'Fixed — next car!', 'good'); car = null; setTimeout(() => { if (ctx.timeLeft > 0) next(); }, 350); }
            else { S.add(0.3); ctx.flash('good'); pop(ctx.el, 'One down — still not right', 'good'); }
          } else { S.miss(0.4); pBtns[i].classList.add('no'); pop(ctx.el, 'That wasn’t it', 'bad'); }
        });
      }
      ctx.onKey((k) => { if (/^[0-9]$/.test(k)) test((+k + 9) % 10); else { const i = QW.indexOf(k); if (i >= 0 && k.length === 1) replace(i); } });
      ctx.onTick((dt) => { if (busy > 0) { busy -= dt; prog.style.width = (1 - Math.max(0, busy) / busyDur) * 100 + '%'; if (busy <= 0) { ctx.el.classList.remove('mgs-busy'); prog.style.width = '0%'; const f = after; after = null; f && f(); } } });
      ctx.dbg = { get car() { return car; }, get busy() { return busy; } };
      next();
    }
  });

  /* ======================================================================
     8. WIRING — rotate the runs so the breaker feeds every outlet, no live loose ends
     ====================================================================== */
  const DIRS = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  MG.def('wiring', {
    name: 'Panel work', help: 'Rotate the cable runs until every outlet is live and no powered end is left hanging.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, dim = lv(ctx, [[4, 3], [5, 3], [5, 4], [6, 4], [7, 5]]), C = dim[0], R = dim[1], N = C * R, CS = 64;
      const cv = h('canvas.mgs-cv', { width: C * CS, height: R * CS, style: { width: C * CS + 'px', height: R * CS + 'px', alignSelf: 'center' } }); const g = cv.getContext('2d');
      ctx.el.appendChild(h('div.xs.mut', ['Click to rotate (right-click: other way) · ', kbd('←↑→↓'), ' move · ', kbd('Space'), ' rotate · ', kbd('Q'), ' back']));
      ctx.el.appendChild(cv);
      const target = ctx.secs / (N * 0.7 + 2);
      let mask, src, leaves, powered, open, cur = 0, solved = 0, init = 0, hold = 0;
      const rot = (m) => ((m << 1) & 15) | (m >> 3);
      function gen() {
        mask = new Array(N).fill(0); src = r.i(N); const seen = new Set([src]), act = [src];
        while (act.length) {
          const i = r.chance(0.6) ? act[act.length - 1] : act[r.i(act.length)], x = i % C, y = (i / C) | 0, opts = [];
          for (const d of DIRS) { const nx = x + d[0], ny = y + d[1], j = ny * C + nx; if (nx >= 0 && ny >= 0 && nx < C && ny < R && !seen.has(j)) opts.push([j, d]); }
          if (!opts.length) { act.splice(act.indexOf(i), 1); continue; }
          const o = pick(r, opts); mask[i] |= o[1][2]; mask[o[0]] |= o[1][3]; seen.add(o[0]); act.push(o[0]);
        }
        leaves = []; for (let i = 0; i < N; i++) if (i !== src && [1, 2, 4, 8].includes(mask[i])) leaves.push(i);
        do { for (let i = 0; i < N; i++) for (let k = r.i(4); k > 0; k--) mask[i] = rot(mask[i]); trace(); } while (isSolved());
        init = leaves.filter((i) => powered[i]).length; cur = src;
      }
      function trace() {
        powered = new Array(N).fill(false); open = new Array(N).fill(0); powered[src] = true; const q = [src];
        while (q.length) {
          const i = q.shift(), x = i % C, y = (i / C) | 0;
          for (const d of DIRS) {
            if (!(mask[i] & d[2])) continue; const nx = x + d[0], ny = y + d[1], j = ny * C + nx;
            if (nx < 0 || ny < 0 || nx >= C || ny >= R || !(mask[j] & d[3])) { open[i] |= d[2]; continue; }
            if (!powered[j]) { powered[j] = true; q.push(j); }
          }
        }
      }
      const isSolved = () => leaves.every((i) => powered[i]) && !open.some((o) => o);
      function upd() {
        const now = leaves.filter((i) => powered[i]).length, prog = clamp((now - init) / Math.max(1, leaves.length - init), 0, 1);
        ctx.raw = solved + 0.6 * (hold > 0 ? 0 : prog); ctx.setScore(ctx.raw / target);
      }
      function turn(i, back) {
        if (hold > 0) return; mask[i] = rot(mask[i]); if (back) { mask[i] = rot(rot(mask[i])); }
        ctx.sfx('click'); trace();
        if (isSolved()) { solved++; ctx.stats.panels = solved; ctx.flash('good'); ctx.sfx('unlock'); pop(ctx.el, 'Panel live!', 'good'); hold = 0.6; }
        upd(); draw();
      }
      function draw() {
        px.rect(g, 0, 0, C * CS, R * CS, '#0d0b16');
        for (let i = 0; i < N; i++) {
          const x = (i % C) * CS, y = ((i / C) | 0) * CS, on = powered[i], col = on ? '#ffb52e' : '#6b5a48', cx = x + CS / 2, cy = y + CS / 2;
          px.rect(g, x + 1, y + 1, CS - 2, CS - 2, '#1e1a2c'); px.frame(g, x + 1, y + 1, CS - 2, CS - 2, i === cur ? '#3fe0e8' : '#29243b');
          if (i === cur) px.frame(g, x + 2, y + 2, CS - 4, CS - 4, '#3fe0e8');
          if (mask[i] & 1) px.rect(g, cx - 4, y + 1, 8, CS / 2, col); if (mask[i] & 4) px.rect(g, cx - 4, cy, 8, CS / 2 - 1, col);
          if (mask[i] & 2) px.rect(g, cx, cy - 4, CS / 2 - 1, 8, col); if (mask[i] & 8) px.rect(g, x + 1, cy - 4, CS / 2, 8, col);
          if (on) { if (mask[i] & 1) px.rect(g, cx - 1, y + 1, 2, CS / 2, '#fff4d6'); if (mask[i] & 4) px.rect(g, cx - 1, cy, 2, CS / 2 - 1, '#fff4d6'); if (mask[i] & 2) px.rect(g, cx, cy - 1, CS / 2 - 1, 2, '#fff4d6'); if (mask[i] & 8) px.rect(g, x + 1, cy - 1, CS / 2, 2, '#fff4d6'); }
          px.rect(g, cx - 6, cy - 6, 12, 12, col);
          for (const d of DIRS) if (open[i] & d[2]) px.rect(g, cx + d[0] * 27 - 4, cy + d[1] * 27 - 4, 8, 8, '#ff4444');
          if (i === src) { px.box(g, cx - 14, cy - 16, 28, 32, '#465063', '#16121f'); px.rect(g, cx - 9, cy - 11, 18, 8, '#16121f'); px.rect(g, cx - 3, cy + 1, 6, 10, '#ff4444'); px.text(g, 'ON', cx - 7, cy - 10, '#b6ff3d', { scale: 2 }); }
          else if (leaves.includes(i)) { px.box(g, cx - 12, cy - 12, 24, 24, on ? '#f4efe6' : '#8d8a84', '#16121f'); px.rect(g, cx - 6, cy - 6, 3, 7, '#16121f'); px.rect(g, cx + 3, cy - 6, 3, 7, '#16121f'); px.rect(g, cx - 2, cy + 4, 4, 4, on ? '#62d68c' : '#16121f'); }
        }
      }
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('mousedown', (e) => { const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * C), y = Math.floor((e.clientY - b.top) / b.height * R); if (x < 0 || y < 0 || x >= C || y >= R) return; cur = y * C + x; turn(cur, e.button === 2 || e.shiftKey); });
      ctx.onKey((k) => {
        const x = cur % C, y = (cur / C) | 0;
        if (k === 'arrowleft' || k === 'a') cur = y * C + (x + C - 1) % C; else if (k === 'arrowright' || k === 'd') cur = y * C + (x + 1) % C;
        else if (k === 'arrowup' || k === 'w') cur = ((y + R - 1) % R) * C + x; else if (k === 'arrowdown' || k === 's') cur = ((y + 1) % R) * C + x;
        else if (k === ' ' || k === 'e' || k === 'enter') { turn(cur, false); return; } else if (k === 'q') { turn(cur, true); return; } else return;
        draw();
      });
      ctx.onTick((dt) => { if (hold > 0) { hold -= dt; if (hold <= 0) { gen(); upd(); draw(); } } });
      ctx.dbg = { get mask() { return mask; }, get src() { return src; }, get cur() { return cur; }, get hold() { return hold; }, C, R, isSolved: () => isSolved(), rot, get powered() { return powered; }, get open() { return open; }, get leaves() { return leaves; } };
      gen(); upd(); draw();
    }
  });

  /* ======================================================================
     9. BUILD — set the beam, nudge it true, drive the rivets
     ====================================================================== */
  MG.def('build', {
    name: 'Steel crew', help: 'Drop the beam on the columns, nudge it true, then drive each rivet in the green.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 716, H = 336, cx = W / 2;
      const cv = h('canvas.mgs-cv', { width: W, height: H }); const g = cv.getContext('2d');
      const hint = h('div.xs.mut');
      ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.row', [h('button.btn.sm', { 'data-k': 'arrowleft', onclick: () => key('arrowleft') }, '◀'), h('button.btn.sm.pri', { 'data-k': ' ', onclick: () => key(' ') }, ['Strike ', kbd('Space')]), h('button.btn.sm', { 'data-k': 'arrowright', onclick: () => key('arrowright') }, '▶'), hint]));
      const S = scorer(ctx, ctx.secs * lv(ctx, [1.0, 1.05, 1.1, 1.18, 1.25]));
      let phase = 'drop', ph = r.fr(0, 6), floor = 0, combo = 0, best = 0, seq = [], si = 0, riv = 0, rivN = 0, m = 0, mdir = 1, zc = 0.5, off = 0, msg = null, shake = 0;
      const A = 170, zoneHW = 0.115 - 0.012 * L;
      const note = (text, col) => { msg = { text, col, a: 0.8 }; };
      function award(q) {           /* q: 1 perfect, 0.6 good, 0 miss */
        if (q <= 0) { combo = 0; S.miss(0.25); note('MISS', P.neonRed); shake = 0.2; return; }
        combo++; best = Math.max(best, combo); ctx.stats.combo = best;
        S.hit(q * (1 + Math.min(combo, 10) * 0.05), true); ctx.sfx(q >= 1 ? 'good' : 'click'); if (q >= 1) ctx.flash('good');
        note(q >= 1 ? 'PERFECT x' + combo : 'GOOD', q >= 1 ? P.neonLime : P.neonAmber);
      }
      function setPhase(p) {
        phase = p;
        if (p === 'drop') { hint.textContent = 'Drop the beam when it lines up with the columns.'; }
        if (p === 'nudge') { const n = 1 + Math.ceil(L / 2) + (floor % 2); seq = []; for (let i = 0; i < n; i++) seq.push(r.chance(0.5) ? 'arrowleft' : 'arrowright'); si = 0; hint.textContent = 'Nudge it true — follow the arrows.'; }
        if (p === 'rivet') { rivN = 2 + Math.ceil(L / 2); riv = 0; zc = r.fr(0.18, 0.82); m = 0; hint.textContent = 'Strike each rivet inside the green.'; }
      }
      function key(k) {
        if (phase === 'drop' && (k === ' ' || k === 'arrowdown')) {
          const err = Math.abs(Math.sin(ph) * A);
          if (err <= 9) { award(1); off = 0; setPhase('nudge'); } else if (err <= 26) { award(0.6); off = Math.sin(ph) * A; setPhase('nudge'); } else award(0);
        } else if (phase === 'nudge' && (k === 'arrowleft' || k === 'arrowright')) {
          if (k === seq[si]) { si++; ctx.sfx('click'); S.add(0.3); off *= 0.4; if (si >= seq.length) { off = 0; setPhase('rivet'); } } else award(0);
        } else if (phase === 'rivet' && k === ' ') {
          const e = Math.abs(m - zc);
          if (e < zoneHW * 0.38) award(1); else if (e < zoneHW) award(0.6); else { award(0); return; }
          ctx.sfx('drill'); riv++; zc = r.fr(0.18, 0.82);
          if (riv >= rivN) { floor++; ctx.stats.floors = floor; ph = r.fr(0, 6); setPhase('drop'); }
        }
      }
      ctx.onKey((k) => key(k));
      cv.addEventListener('mousedown', () => key(' '));
      ctx.onTick((dt) => {
        if (phase === 'drop') ph += dt * (1.5 + 0.32 * L + floor * 0.04);
        if (phase === 'rivet') { m += mdir * dt * (0.85 + 0.2 * L); if (m > 1) { m = 1; mdir = -1; } if (m < 0) { m = 0; mdir = 1; } }
        if (msg) { msg.a -= dt; if (msg.a <= 0) msg = null; } if (shake > 0) shake -= dt;
        draw();
      });
      function draw() {
        const sx = shake > 0 ? Math.round(Math.sin(performance.now() / 20) * 3) : 0;
        px.bands(g, 0, 0, W, H, ['#22305a', '#3b3f7a', '#7a4f8a', '#c9705a', '#e8a05a']);
        for (let i = 0; i < 14; i++) { const bh = 30 + HC.rand01(i, 3, 1) * 70; px.rect(g, i * 54 - 10, H - 46 - bh, 44, bh, '#2a2440'); for (let wy = 0; wy < bh - 8; wy += 9) for (let wx = 5; wx < 38; wx += 9) if (HC.rand01(i, wx, wy) < 0.4) px.rect(g, i * 54 - 10 + wx, H - 42 - bh + wy, 4, 4, '#f6d960'); }
        px.rect(g, 0, H - 46, W, 46, '#3b3a45'); px.rect(g, 0, H - 46, W, 3, '#6d7a8c');
        const baseY = H - 46, fh = 44, show = Math.min(floor, 4);
        for (let f = 0; f <= show; f++) {
          const y = baseY - f * fh;
          px.rect(g, cx - 96 + sx, y - fh, 10, fh, '#a2513d'); px.rect(g, cx + 86 + sx, y - fh, 10, fh, '#a2513d'); px.rect(g, cx - 96 + sx, y - fh, 3, fh, '#d1423f');
          if (f < show) { px.rect(g, cx - 104 + sx, y - fh - 8, 208, 10, '#a2513d'); px.rect(g, cx - 104 + sx, y - fh - 8, 208, 3, '#d1423f'); for (let k = 0; k < 6; k++) px.rect(g, cx - 92 + k * 36 + sx, y - fh - 5, 3, 3, '#f4efe6'); }
        }
        const top = baseY - (show + 1) * fh - 8, bx = cx + (phase === 'drop' ? Math.sin(ph) * A : off), by = phase === 'drop' ? top - 46 : top;
        px.rect(g, 0, 8, W, 6, '#f0b443'); for (let x = 0; x < W; x += 24) px.rect(g, x, 8, 12, 6, '#16121f');
        px.rect(g, Math.round(bx) - 1, 14, 2, by - 14, '#16121f'); px.rect(g, Math.round(bx) - 5, by - 6, 10, 6, '#f0b443');
        px.rect(g, Math.round(bx) - 104, by, 208, 10, '#a2513d'); px.rect(g, Math.round(bx) - 104, by, 208, 3, '#d1423f');
        if (phase === 'drop') { px.rect(g, cx - 104, top, 208, 10, 'rgba(255,255,255,.14)'); px.frame(g, cx - 104, top, 208, 10, 'rgba(255,255,255,.5)'); }
        if (phase === 'rivet') for (let k = 0; k < rivN; k++) px.rect(g, cx - 92 + k * Math.floor(180 / Math.max(1, rivN - 1)) - 1, by + 3, 5, 5, k < riv ? '#f4efe6' : k === riv ? '#3ff0ff' : '#4a3226');
        if (phase === 'nudge') seq.forEach((k, i) => { const x = cx - seq.length * 22 + i * 44, y = top - 44, col = i < si ? '#62d68c' : i === si ? '#ffb52e' : '#6c6585'; px.rect(g, x, y, 36, 30, '#16121f'); px.frame(g, x, y, 36, 30, col); px.text(g, k === 'arrowleft' ? '<' : '>', x + 13, y + 8, col, { scale: 3 }); });
        if (phase === 'rivet') {
          const gx = cx - 220, gw = 440, gy = H - 34;
          px.rect(g, gx - 3, gy - 3, gw + 6, 26, '#16121f'); px.rect(g, gx, gy, gw, 20, '#47202a');
          px.rect(g, gx + Math.round((zc - zoneHW) * gw), gy, Math.round(zoneHW * 2 * gw), 20, '#2f8a55'); px.rect(g, gx + Math.round((zc - zoneHW * 0.38) * gw), gy, Math.round(zoneHW * 0.76 * gw), 20, '#b6ff3d');
          px.rect(g, gx + Math.round(m * gw) - 2, gy - 6, 4, 32, '#f4efe6');
        }
        px.text(g, 'FLOOR ' + (floor + 1), 12, 24, '#f4efe6', { scale: 2, shadow: '#16121f' }); if (combo > 1) px.text(g, 'COMBO ' + combo, 12, 40, P.neonAmber, { scale: 2, shadow: '#16121f' });
        if (msg) px.textC(g, msg.text, cx, 60, msg.col, { scale: 3, shadow: '#16121f' });
      }
      ctx.dbg = { get phase() { return phase; }, get err() { return Math.abs(Math.sin(ph) * A); }, get seq() { return seq; }, get si() { return si; }, get m() { return m; }, get zc() { return zc; }, zoneHW };
      setPhase('drop');
    }
  });

  /* ======================================================================
     10. CCTV — spot the lift on the camera wall
     ====================================================================== */
  MG.def('cctv', {
    name: 'Camera room', help: 'Flag the feed the moment someone pockets stock or works the staff door. False alarms cost you.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 716, H = 378, n = L >= 3 ? 9 : 6, cols = 3, rows = n / 3, fw = Math.floor(W / cols), fh = Math.floor(H / rows);
      const cv = h('canvas.mgs-cv', { width: W, height: H }); const g = cv.getContext('2d'); ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.xs.mut', ['Click a feed or press ', kbd('1'), '–', kbd(String(n)), ' to flag it. Shoppers who look around and tuck stock into a jacket are lifting; a basket is fine.']));
      const D = 3.5 - 0.3 * L, GR = 0.8, AISLE = ['AISLE 2', 'AISLE 5', 'TILLS', 'ELECTRICAL', 'STOCK DOOR', 'ENTRANCE', 'AISLE 9', 'CHILLERS', 'LOADING'];
      const feeds = [];
      for (let i = 0; i < n; i++) {
        const figs = []; for (let k = 0; k < r.r(2, 3); k++) figs.push({ x: r.fr(20, fw - 50), dir: r.chance(0.5) ? 1 : -1, sp: r.fr(16, 30), col: pick(r, ['#9cc4dc', '#8ed6b8', '#c9d0d8', '#73b7e6', '#e3d9c6']), st: 'walk', t: r.fr(1, 5), staff: false });
        if (L >= 4 && r.chance(0.5)) figs.push({ x: r.fr(20, fw - 60), dir: 1, sp: 22, col: '#f0b443', st: 'walk', t: r.fr(2, 6), staff: true });
        feeds.push({ i, figs, inc: null, tag: null, tagT: 0, stat: 0, statT: r.fr(3, 10) });
      }
      let hits = 0, falseA = 0, missed = 0, incT = 2.2, decT = 3.5, lock = 0;
      const score = () => ctx.setScore((hits - 0.5 * falseA) / Math.max(3, hits + missed));
      function begin(f, type) {
        const fig = pick(r, f.figs.filter((q) => q.st === 'walk' && (type === 'staffdoor' ? q.staff : !q.staff))); if (!fig) return false;
        if (type === 'door' || type === 'staffdoor') { fig.st = 'todoor'; fig.goal = type; fig.dir = 1; } else { fig.st = type; fig.t = D; }
        if (type === 'steal') f.inc = { fig, t: 0, flagged: false };
        return true;
      }
      function flag(i) {
        if (lock > 0) return; const f = feeds[i]; if (!f) return;
        if (f.inc && f.inc.flagged) return;
        if (f.inc) { f.inc.flagged = true; hits++; f.tag = ['FLAGGED', '#62d68c']; f.tagT = 1.1; f.inc.fig.st = 'caught'; f.inc.fig.t = 1.4; ctx.flash('good'); ctx.sfx('good'); }
        else { falseA++; f.tag = ['FALSE ALARM', '#ff6464']; f.tagT = 0.9; lock = 0.45; ctx.flash('bad'); ctx.sfx('error'); }
        score();
      }
      cv.addEventListener('mousedown', (e) => { const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * cols), y = Math.floor((e.clientY - b.top) / b.height * rows); flag(y * cols + x); });
      ctx.onKey((k) => { if (/^[1-9]$/.test(k)) flag(+k - 1); });
      ctx.onTick((dt) => {
        if (lock > 0) lock -= dt;
        incT -= dt; if (incT <= 0) { const free = feeds.filter((f) => !f.inc); if (free.length && begin(pick(r, free), r.chance(0.3) ? 'door' : 'steal')) incT = (5.2 - 0.55 * L) * r.fr(0.7, 1.3); else incT = 0.5; }
        if (L >= 3) { decT -= dt; if (decT <= 0) { const free = feeds.filter((f) => !f.inc); if (free.length) begin(pick(r, free), L >= 4 && r.chance(0.35) ? 'staffdoor' : 'legit'); decT = (5.5 - 0.5 * L) * r.fr(0.7, 1.3); } }
        for (const f of feeds) {
          if (f.tagT > 0) f.tagT -= dt;
          if (L >= 4) { f.statT -= dt; if (f.statT <= 0) { f.stat = r.fr(0.4, 1.0); f.statT = r.fr(5, 12) / (L - 2); } if (f.stat > 0) f.stat -= dt; }
          for (const q of f.figs) {
            if (q.st === 'walk') { q.x += q.dir * q.sp * dt; if (q.x < 12) q.dir = 1; if (q.x > fw - 52) q.dir = -1; q.t -= dt; if (q.t <= 0) { q.st = 'browse'; q.t = r.fr(0.8, 1.6); } }
            else if (q.st === 'todoor') { q.x += q.sp * 1.6 * dt; if (q.x >= fw - 34) { q.x = fw - 34; q.st = q.goal; q.t = q.goal === 'door' ? D : 1.2; if (q.goal === 'door') f.inc = { fig: q, t: 0, flagged: false }; } }
            else { q.t -= dt; if (q.t <= 0) { const was = q.st; q.st = 'walk'; q.t = r.fr(2, 6); if (was === 'steal' || was === 'door' || was === 'staffdoor') { q.dir = -1; } } }
          }
          if (f.inc) { f.inc.t += dt; if (f.inc.t > D + GR) { if (!f.inc.flagged) { missed++; f.tag = ['MISSED', '#ff6464']; f.tagT = 1.1; ctx.flash('bad'); ctx.sfx('error'); score(); } f.inc = null; } else if (f.inc.flagged && f.inc.fig.st === 'walk') f.inc = null; }
        }
        draw();
      });
      function fig(q, ox, oy, t) {
        const x = Math.round(ox + q.x), y = oy, walk = q.st === 'walk' || q.st === 'todoor', leg = walk ? (Math.floor(t * 6 + q.x * 0.1) & 1) : 0;
        const caught = q.st === 'caught' && (Math.floor(t * 8) & 1), col = caught ? '#ff6464' : q.col, f = q.st === 'steal' ? 1 - q.t / D : q.st === 'legit' ? 1 - q.t / D : 0;
        const look = q.st === 'steal' && f < 0.36 ? ((Math.floor(t * 5) & 1) ? 2 : -2) : 0;
        px.rect(g, x - 3 + (leg ? 1 : 0), y - 10, 3, 10, col); px.rect(g, x + 1 - (leg ? 1 : 0), y - 10, 3, 10, col);
        px.rect(g, x - 4, y - 24, 9, 14, col); if (q.staff) px.rect(g, x - 4, y - 20, 9, 4, '#16121f');
        px.circle(g, x + look, y - 29, 4, col);
        if (!q.staff) { px.frame(g, x + 6, y - 14, 8, 7, col); px.rect(g, x + 5, y - 17, 1, 4, col); }       /* basket */
        if (q.st === 'browse' || ((q.st === 'steal' || q.st === 'legit') && f < 0.72)) px.rect(g, x + 4, y - 30, 2, 9, col);       /* arm up to shelf */
        if (q.st === 'steal' || q.st === 'legit') {
          if (f > 0.36 && f < 0.72) px.rect(g, x + 4, y - 33, 4, 4, '#f6d960');
          else if (f >= 0.72 && f < 0.95) { if (q.st === 'steal') px.rect(g, x - 1, y - 20, 4, 4, '#f6d960'); else px.rect(g, x + 8, y - 13, 4, 4, '#f6d960'); }
        }
        if (q.st === 'door' || q.st === 'staffdoor') px.rect(g, x + 5, y - 20, 7, 2, col);
      }
      function draw() {
        const t = performance.now() / 1000;
        px.rect(g, 0, 0, W, H, '#08070d');
        feeds.forEach((f) => {
          const ox = (f.i % cols) * fw + 3, oy = Math.floor(f.i / cols) * fh + 3, w = fw - 6, hh = fh - 6, fl = oy + hh - 12;
          g.save(); g.beginPath(); g.rect(ox, oy, w, hh); g.clip();
          px.rect(g, ox, oy, w, hh, '#12303a'); px.rect(g, ox, fl, w, 12, '#0e2530');
          if (f.stat > 0) { for (let k = 0; k < 260; k++) px.rect(g, ox + Math.random() * w, oy + Math.random() * hh, 3, 1, Math.random() < 0.5 ? '#9cc4dc' : '#16121f'); }
          else {
            for (let s = 0; s < 3; s++) { const sx = ox + 10 + s * Math.floor((w - 60) / 3), sw = Math.floor((w - 60) / 3) - 8, sy = fl - 62; px.rect(g, sx, sy, sw, 34, '#1b4654'); for (let k = 0; k < sw - 6; k += 7) { px.rect(g, sx + 3 + k, sy + 3, 5, 6, HC.rand01(f.i, s, k) < 0.5 ? '#3c7f8c' : '#2c6470'); px.rect(g, sx + 3 + k, sy + 14, 5, 6, '#2c6470'); px.rect(g, sx + 3 + k, sy + 25, 5, 6, HC.rand01(f.i, k, s) < 0.4 ? '#3c7f8c' : '#24525e'); } }
            const rat = f.figs.some((q) => q.st === 'door') ? Math.round(Math.sin(t * 40)) : 0, openD = f.figs.some((q) => q.st === 'staffdoor');
            px.rect(g, ox + w - 30 + rat, fl - 46, 22, 46, openD ? '#08171c' : '#1b4654'); px.frame(g, ox + w - 30 + rat, fl - 46, 22, 46, '#3c7f8c'); px.rect(g, ox + w - 27 + rat, fl - 24, 3, 3, '#9cc4dc'); px.text(g, 'STAFF', ox + w - 29, fl - 54, '#3c7f8c');
            f.figs.slice().sort((a, b) => a.x - b.x).forEach((q) => fig(q, ox, fl + 2, t));
          }
          for (let y = oy; y < oy + hh; y += 3) px.rect(g, ox, y, w, 1, 'rgba(0,0,0,.22)');
          px.text(g, 'CAM ' + (f.i + 1) + ' ' + AISLE[f.i], ox + 5, oy + 5, '#9cc4dc', { shadow: '#08070d' }); if (Math.floor(t * 1.5) & 1) px.rect(g, ox + w - 9, oy + 5, 4, 4, '#ff4444');
          if (f.tagT > 0) { px.frame(g, ox, oy, w, hh, f.tag[1]); px.frame(g, ox + 1, oy + 1, w - 2, hh - 2, f.tag[1]); px.textC(g, f.tag[0], ox + w / 2, oy + hh / 2 - 5, f.tag[1], { scale: 2, shadow: '#08070d' }); }
          g.restore();
        });
      }
      ctx.dbg = { feeds, get hits() { return hits; }, get missed() { return missed; }, cols, rows, W, H };
    }
  });

  /* ======================================================================
     11. VALET — two-deep bays, colour zones, owners who want their car back now
     ====================================================================== */
  const ZONES = [['A', '#ffb52e'], ['B', '#3fe0e8'], ['C', '#b78cff']], ZCOL = [0, 0, 0, 1, 1, 1, 2, 2];
  const VCOL = [['red', '#d1423f'], ['blue', '#3f74c9'], ['silver', '#c9d0d8'], ['green', '#4f9a52'], ['black', '#2a2440'], ['gold', '#e8b830'], ['white', '#f4efe6'], ['teal', '#2f9c95']];
  const VMAKE = ['Kestrel', 'Hoshi', 'Brusk', 'Volta', 'Aldermoor'];
  MG.def('valet', {
    name: 'Valet stand', help: 'Park arrivals in their colour zone, long stays at the back. Bring cars back before owners lose patience.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, CW = 62, CH = 50, OX = 76, COLS = 8;
      const lot = h('div.mgs-lot', { style: { width: OX * 2 + COLS * CW + 'px', height: CH * 5 + 'px' } }), reqRow = h('div.mgs-reqs');
      ctx.el.appendChild(h('div.xs.mut', ['Click a car, then a bay or the exit · ', kbd('←↑→↓'), ' + ', kbd('Space'), ' · a back bay is only reachable while the bay in front is empty']));
      ctx.el.appendChild(reqRow); ctx.el.appendChild(lot);
      const cellEl = {};
      for (let c = 0; c < COLS; c++) for (const rr of [0, 1, 3, 4]) { const z = ZONES[ZCOL[c]]; cellEl[c + ',' + rr] = h('div.mgs-bay', { 'data-c': c, 'data-r': rr, style: { left: OX + c * CW + 'px', top: rr * CH + 'px', borderColor: px.rgba(z[1], 0.55) }, onclick: () => { cur = { c, r: rr }; clickBay(c, rr); } }, rr === 0 || rr === 4 ? h('span', { style: { color: z[1] } }, z[0]) : null); lot.appendChild(cellEl[c + ',' + rr]); }
      lot.appendChild(h('div.mgs-lane', { style: { left: OX + 'px', top: 2 * CH + 'px', width: COLS * CW + 'px', height: CH + 'px' } }));
      lot.appendChild(h('div.mgs-gate.in', { style: { top: 2 * CH + 'px' }, onclick: () => { cur = { c: -1, r: 2 }; if (queue[0]) select(queue[0]); } }, 'IN'));
      const exitEl = h('div.mgs-gate.out', { style: { top: 2 * CH + 'px', left: OX + COLS * CW + 'px' }, 'data-exit': 1, onclick: () => { cur = { c: COLS, r: 2 }; clickExit(); } }, 'EXIT'); lot.appendChild(exitEl);
      const curEl = h('div.mgs-vcur'); lot.appendChild(curEl);
      let cars = [], queue = [], sel = null, cur = { c: -1, r: 2 }, lock = 0, now = 0, arrT = 1, pts = 0, resolved = 0, nid = r.r(10, 40);
      const at = (c, rr) => cars.find((v) => v.where === 'bay' && v.c === c && v.r === rr);
      const front = (rr) => (rr === 0 ? 1 : rr === 4 ? 3 : null);
      const reach = (c, rr) => !at(c, rr) && (front(rr) == null || !at(c, front(rr)));
      const movable = (v) => v.where === 'queue' ? queue[0] === v : front(v.r) == null || !at(v.c, front(v.r));
      const score = () => ctx.setScore(pts / Math.max(4, resolved));
      function mk(where) {
        const col = pick(r, VCOL), v = { id: nid++, col, make: pick(r, VMAKE), zone: L >= 2 ? r.i(3) : null, stay: r.chance(0.5) ? 'S' : 'L', where, c: 0, r: 0, due: 0, req: null };
        v.el = h('div.mgs-vcar', { 'data-id': v.id, style: { background: col[1], color: px.lum(col[1]) > 0.55 ? '#16121f' : '#f4efe6' }, onclick: (e) => { e.stopPropagation(); clickCar(v); } }, [h('b.num', '#' + v.id), h('i', { style: { background: v.zone == null ? '#6c6585' : ZONES[v.zone][1] } }, (v.zone == null ? '' : ZONES[v.zone][0]) + (v.stay === 'S' ? ' 15m' : ' DAY'))]);
        lot.appendChild(v.el); cars.push(v); return v;
      }
      function place() {
        cars.forEach((v) => {
          let x, y; if (v.where === 'queue') { const i = queue.indexOf(v); x = 6; y = (2 + i) * CH; } else if (v.where === 'gone') { x = OX * 2 + COLS * CW + 20; y = 2 * CH; } else { x = OX + v.c * CW; y = v.r * CH; }
          v.el.style.transform = 'translate(' + (x + 6) + 'px,' + (y + 8) + 'px)'; v.el.classList.toggle('sel', v === sel); v.el.classList.toggle('req', !!v.req); v.el.classList.toggle('late', !!(v.req && v.req.late));
        });
        const cx = cur.c < 0 ? 0 : cur.c >= COLS ? OX + COLS * CW : OX + cur.c * CW, w = cur.c < 0 || cur.c >= COLS ? OX : CW;
        curEl.style.transform = 'translate(' + cx + 'px,' + cur.r * CH + 'px)'; curEl.style.width = w + 'px';
        reqRow.textContent = ''; reqRow.appendChild(h('span.cap', 'Owners waiting'));
        cars.filter((v) => v.req).forEach((v) => reqRow.appendChild(h('div.mgs-req' + (v.req.late ? '.late' : ''), { 'data-id': v.id }, [h('b.num', '#' + v.id), ' ' + v.col[0] + ' ' + v.make, h('div.bar' + (v.req.late ? '.bad' : '.cy'), h('i', { style: { width: clamp(v.req.pat / v.req.max, 0, 1) * 100 + '%' } }))])));
        if (!cars.some((v) => v.req)) reqRow.appendChild(h('span.xs.dim', 'nobody yet'));
      }
      function select(v) { if (!movable(v)) { pop(lot, 'Blocked in!', 'bad', OX + v.c * CW, v.r * CH); ctx.sfx('error'); return; } sel = v; ctx.sfx('click'); place(); }
      function clickCar(v) { if (lock > 0 || v.where === 'gone') return; if (v.where === 'bay') cur = { c: v.c, r: v.r }; select(v); }
      function clickBay(c, rr) {
        if (lock > 0) return; const o = at(c, rr); if (o) { clickCar(o); return; }
        if (!sel) return; if (!reach(c, rr)) { pop(lot, 'Can’t get in there', 'bad', OX + c * CW, rr * CH); ctx.sfx('error'); return; }
        const v = sel; sel = null; lock = 0.35;
        if (v.where === 'queue') {
          queue.shift(); v.where = 'bay'; resolved++; const okZone = v.zone == null || ZCOL[c] === v.zone;
          pts += okZone ? 1 : 0.4; if (okZone) { ctx.flash('good'); ctx.sfx('good'); } else { ctx.flash('bad'); ctx.sfx('error'); pop(lot, 'Wrong zone', 'bad', OX + c * CW, rr * CH); }
          v.due = now + (v.stay === 'S' ? r.fr(9, 17) : r.fr(28, 50)); ctx.stats.parked = (ctx.stats.parked || 0) + 1;
        } else ctx.sfx('click');
        v.c = c; v.r = rr; score(); place();
      }
      function clickExit() {
        if (lock > 0 || !sel) return; const v = sel;
        if (!v.req) { pop(lot, 'Nobody asked for #' + v.id, 'bad', OX + COLS * CW - 60, 2 * CH); ctx.sfx('error'); return; }
        sel = null; lock = 0.35; v.where = 'gone'; if (v.req.late) pts += 0.3; else { pts += 1; resolved++; } v.req = null;
        ctx.stats.returned = (ctx.stats.returned || 0) + 1; ctx.flash('good'); ctx.sfx('cash'); setTimeout(() => { v.el.remove(); cars = cars.filter((q) => q !== v); }, 400); score(); place();
      }
      ctx.onKey((k) => {
        if (k === 'arrowleft' || k === 'a') cur.c = Math.max(-1, cur.c - 1); else if (k === 'arrowright' || k === 'd') cur.c = Math.min(COLS, cur.c + 1);
        else if (k === 'arrowup' || k === 'w') cur.r = Math.max(0, cur.r - 1); else if (k === 'arrowdown' || k === 's') cur.r = Math.min(4, cur.r + 1);
        else if (k === ' ' || k === 'enter') {
          if (cur.c < 0) { if (queue[0]) select(queue[0]); } else if (cur.c >= COLS) clickExit(); else if (cur.r !== 2) clickBay(cur.c, cur.r);
          return;
        } else return;
        if (cur.c < 0 || cur.c >= COLS) cur.r = 2; place();
      });
      ctx.onTick((dt) => {
        now += dt; if (lock > 0) lock -= dt; let dirty = false;
        arrT -= dt; if (arrT <= 0) {
          arrT = (6.4 - 0.65 * L) * r.fr(0.75, 1.3);
          if (queue.length >= 3) { resolved++; ctx.flash('bad'); ctx.sfx('error'); pop(lot, 'Queue full — drove off!', 'bad', 4, CH); score(); }
          else { const v = mk('queue'); queue.push(v); if (!sel && queue[0] === v) sel = v; dirty = true; ctx.sfx('tick'); }
        }
        for (const v of cars) {
          if (v.where === 'bay' && !v.req && now >= v.due) { v.req = { max: 16 - L, pat: 16 - L, late: false }; dirty = true; ctx.sfx('tick'); }
          if (v.req) { v.req.pat -= dt; if (!v.req.late && v.req.pat <= 0) { v.req.late = true; resolved++; ctx.flash('bad'); ctx.sfx('error'); score(); } dirty = true; }
        }
        if (dirty) place();
      });
      const bays = []; for (let c = 0; c < COLS; c++) for (const rr of [0, 4, 1, 3]) bays.push([c, rr]);
      r.shuffle(bays).filter((b) => L >= 3 || b[1] === 0 || b[1] === 4).slice(0, 2 + 2 * L).forEach((b) => { const v = mk('bay'); v.c = b[0]; v.r = b[1]; v.zone = ZCOL[b[0]]; v.due = r.fr(7, 50); });
      ctx.dbg = { get cars() { return cars; }, get queue() { return queue; }, get sel() { return sel; }, get lock() { return lock; }, at, reach, movable, ZCOL, COLS };
      place();
    }
  });

  /* ======================================================================
     12. SALES — read the customer, pick the fit, land the pitch
     cfg.goods: 'cars' | 'homes' | 'electronics' | 'fashion'     stats.commission 0..1, stats.sales
     ====================================================================== */
  /* tag: [label, stated need, hinted need, product feature, pitch line] */
  const SALES = {
    cars: {
      title: 'Showroom floor', unit: '', price: [14000, 78000],
      names: ['Kestrel Finch', 'Kestrel Merlin', 'Kestrel Osprey', 'Hoshi Pico', 'Hoshi Lumen', 'Brusk Hauler', 'Brusk Boulder', 'Volta Arc', 'Aldermoor Regent', 'Kestrel Sparrow GT'],
      use: [['Family', 'It has to fit the whole family.', 'Three kids and a dog. You do the maths.', 'Seven seats, third row folds flat', 'Let me show you the crash ratings and the third row.'],
        ['Commuter', 'It’s for the daily commute.', 'Forty minutes each way on the Bayline.', 'Sips fuel, parks anywhere', 'This one costs about a coffee a day to run.'],
        ['Work', 'I need it for hauling.', 'I run a landscaping crew out of Rustwater.', 'Tows three tonnes, full-size bed', 'Hitch it up — it will pull your trailer loaded.'],
        ['Weekend', 'It’s a weekend toy.', 'Something for Sunday runs up to Aurelia Heights.', 'Two seats and a loud exhaust', 'Take the hill road with the roof down. You’ll see.']],
      style: [['Sensible', 'Nothing flashy.', 'I don’t need the neighbours talking.', 'Plain trim, five-year warranty', 'Five years of warranty and nothing to go wrong.'],
        ['Sporty', 'I want it to feel quick.', 'My last car bored me to tears.', 'Sport suspension, paddle shift', 'Put your foot down on the on-ramp. Go on.'],
        ['Plush', 'I want real comfort.', 'My back isn’t what it was.', 'Heated leather, hushed cabin', 'Sit in it. Close the door. Hear that? Nothing.'],
        ['Electric', 'I want to go electric.', 'My daughter says petrol is embarrassing.', 'Fully electric, 400 km range', 'Plug it in at home and never visit Solvane again.']]
    },
    homes: {
      title: 'Viewings', unit: '/wk', price: [240, 2600],
      names: ['Saltgate walk-up 3B', 'Strand Tower 14F', 'Tradewinds loft', 'Crown Exchange condo', 'Rustwater conversion', 'Lumen Street flat', 'Harbour Row terrace', 'Aurelia garden flat', 'Cannery Lofts 2A', 'Bayline studio'],
      use: [['Solo', 'It’s just me.', 'Me and one suitcase, honestly.', 'Studio, everything within reach', 'One room, no wasted rent on space you won’t use.'],
        ['Couple', 'It’s for two of us.', 'We keep tripping over each other where we are.', 'One bedroom, two can cook', 'Room for two without a fight over the wardrobe.'],
        ['Family', 'We need room for kids.', 'Two kids and one on the way.', 'Three bedrooms, school on the block', 'The school is a four-minute walk. I timed it.'],
        ['Home office', 'I work from home.', 'My desk is currently an ironing board.', 'Spare room with north light', 'That second room gets light all day — your office.']],
      style: [['Quiet', 'It has to be quiet.', 'I’m on nights. I sleep at noon.', 'Courtyard side, double glazing', 'Stand here a second. You can hear the clock.'],
        ['Lively', 'I want to be in the middle of it.', 'I moved here for the noise.', 'Right above Lumen Street', 'Step outside and you’re already out for the night.'],
        ['View', 'I want a view of the bay.', 'I need to see water or I go strange.', 'Bay-facing balcony', 'Come to the balcony — that’s the whole bay.'],
        ['Character', 'I want a place with history.', 'New builds feel like hotel rooms to me.', '1920s brick, original floors', 'Those are the original cannery floorboards.']]
    },
    electronics: {
      title: 'Tech counter', unit: '', price: [180, 3200],
      names: ['Arcadia Vex', 'Helixr Book 14', 'Helixr Tower X', 'Boomr Stack', 'Okto M2', 'Pingo P1 Max', 'Lumenix 55', 'Boomr Buds', 'Pingo Slate', 'Okto Pocket'],
      use: [['Gaming', 'It’s for gaming.', 'My squad says my frame rate is a crime.', 'Fast panel, big graphics chip', 'It holds 120 frames in everything Arcadia ships.'],
        ['Work', 'It’s for work.', 'Spreadsheets. So many spreadsheets.', 'All-day battery, good keyboard', 'A full shift on one charge, and the keys feel right.'],
        ['Music', 'I mostly care about sound.', 'I have four hundred records.', 'Studio-tuned audio', 'Play something you know well. You’ll hear new parts.'],
        ['Photo', 'It’s for photography.', 'I shoot the harbour at dawn.', 'Big sensor, sharp optics', 'Look at the detail it pulls out of the shadows.']],
      style: [['Budget', 'Cheapest that does the job.', 'I just need it to work, alright?', 'No frills, last year’s model', 'Same guts as the new one for a third less.'],
        ['Premium', 'I want the best one.', 'I buy once and I buy right.', 'Flagship build, metal shell', 'This is the one the reviewers keep for themselves.'],
        ['Portable', 'I need to carry it everywhere.', 'I live out of a backpack.', 'Under a kilo, fits a jacket pocket', 'Pick it up. That’s it. That’s the weight.'],
        ['Simple', 'It has to be dead simple.', 'It’s for my mother. She fears buttons.', 'One button, big text mode', 'One button. She cannot get lost in it.']]
    },
    fashion: {
      title: 'Shop floor', unit: '', price: [40, 2400],
      names: ['Basix overshirt', 'Halfpipe set', 'KRSH bomber', 'Harbor & Thread suit', 'Castellane coat', 'Maison Aurelle gown', 'Stride Aero kit', 'Nightshift two-piece', 'Orsini blazer', 'Sable & Crown tux'],
      use: [['Office', 'Something for the office.', 'New job at the Crown Exchange on Monday.', 'Sharp enough for a boardroom', 'Walk into that meeting in this and they’ll listen.'],
        ['Night out', 'Something for a night out.', 'Friday. The Glow. I need to be seen.', 'Built for low light and loud rooms', 'Under the neon on Lumen Street this is unreal.'],
        ['Training', 'Something to train in.', 'I signed up for the bay 10K, God help me.', 'Breathes, stretches, wicks', 'It moves with you and dries before you’re home.'],
        ['Wedding', 'It’s for a wedding.', 'My sister is finally doing it.', 'Formal cut, photographs well', 'You’ll be in those photos for forty years.']],
      style: [['Classic', 'Keep it classic.', 'I want to wear it in ten years.', 'Timeless cut, navy or charcoal', 'This cut hasn’t dated since your grandfather.'],
        ['Loud', 'I want to stand out.', 'Beige makes me ill.', 'Bold colour, statement print', 'Nobody forgets the person who wore this.'],
        ['Minimal', 'Clean and minimal.', 'No logos. I’m not a billboard.', 'No logos, clean lines', 'No logo anywhere. Just the line of it.'],
        ['Luxe', 'I want real luxury.', 'I want to feel the money.', 'Hand-finished, silk lined', 'Feel that lining. Finished by hand in the atelier.']]
    }
  };
  MG.def('sales', {
    name: 'Selling', help: 'Listen to what they need, show the one that fits, then lead with what matters most to them.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, G = SALES[ctx.cfg.goods] || SALES.cars, nOpt = lv(ctx, [3, 3, 4, 4, 5]);
      const target = ctx.secs / lv(ctx, [8, 9, 10, 11, 11.5]); let pts = 0, sales = 0, c = null, stage = 'pick', lockT = 0;
      ctx.stats.commission = 0; ctx.stats.sales = 0;
      const face = h('div.mgs-cust'), bubble = h('div.mgs-bubble.big'), mood = h('div.mgs-mood'), opts = h('div.mgs-opts');
      ctx.status(G.title + ' — number keys pick, A/B/C pitch.');
      ctx.el.appendChild(h('div.row.top', [h('div.col', { style: { alignItems: 'center', width: '84px' } }, [face, mood]), bubble])); ctx.el.appendChild(opts);
      const money = (n) => HC.money(n) + G.unit, upd = () => { ctx.raw = pts; ctx.setScore(pts / target); ctx.stats.commission = Math.round(clamp(pts / target, 0, 1) * 100) / 100; ctx.stats.sales = sales; };
      const price = (f) => { const p = G.price[0] * Math.pow(G.price[1] / G.price[0], f); const m = p > 5000 ? 500 : p > 500 ? 50 : 10; return Math.round(p / m) * m; };
      function next() {
        const u = r.i(4), s = r.i(4), budget = price(r.fr(0.3, 0.85)), names = r.shuffle(G.names.slice());
        const o = [{ u, s, p: budget * r.fr(0.82, 0.98), fit: true }, { u, s: (s + r.r(1, 3)) % 4, p: budget * r.fr(0.7, 0.97) }, { u: (u + r.r(1, 3)) % 4, s, p: budget * r.fr(0.7, 0.97) }, { u, s, p: budget * r.fr(1.15, 1.45) }, { u: (u + r.r(1, 3)) % 4, s: (s + r.r(1, 3)) % 4, p: budget * r.fr(0.5, 0.8) }].slice(0, nOpt);
        o.forEach((x, i) => { x.name = names[i]; const m = x.p > 5000 ? 500 : x.p > 500 ? 50 : 10; x.p = Math.max(m, Math.round(x.p / m) * m); if (!x.fit && x.p <= budget && x.u === u && x.s === s) x.p = budget + m * 3; });
        const prio = r.chance(0.5) ? 'u' : 's', hint = (L >= 3 ? 2 : 1), say = (tag) => tag[L >= 4 || (L >= 2 && r.chance(0.5)) ? hint : 1];
        const parts = [say(G.use[u]), say(G.style[s])]; if (prio === 's') parts.reverse();
        const bud = L >= 3 ? pick(r, ['I’ve got about ' + money(budget) + ' to play with.', money(budget) + ' is my ceiling.']) : 'Budget is ' + money(budget) + ', tops.';
        c = { u, s, budget, opts: r.shuffle(o), mood: 3, prio, text: parts[1] + ' ' + bud + ' ' + (L >= 4 ? '' : 'But above all: ') + parts[0], seed: r.i(1e6) };
        stage = 'pick'; lockT = 0.7; draw();
      }
      function drawFace() {
        const R2 = HC.RNG(c.seed), skin = pick(R2, P.skin), hair = pick(R2, P.hair), shirt = pick(R2, [P.red, P.blue, P.teal, P.purple, P.navy, P.green, P.orange]);
        face.textContent = ''; face.appendChild(HC.icon(px.sprite(16, 16, (g) => {
          px.rect(g, 2, 12, 12, 4, shirt); px.rect(g, 6, 10, 4, 3, skin); px.rrect(g, 4, 3, 8, 8, skin, 1); px.rect(g, 3, 2, 10, 3, hair); px.rect(g, 3, 4, 1, 3, hair); px.rect(g, 12, 4, 1, 3, hair);
          px.pix(g, 6, 6, P.ink); px.pix(g, 9, 6, P.ink); const m = c.mood;
          if (m >= 3) { px.rect(g, 6, 8, 4, 1, P.ink); px.pix(g, 5, 7, P.ink); px.pix(g, 10, 7, P.ink); } else if (m === 2) px.rect(g, 6, 8, 4, 1, P.ink); else { px.rect(g, 6, 8, 4, 1, P.ink); px.pix(g, 5, 9, P.ink); px.pix(g, 10, 9, P.ink); px.pix(g, 5, 5, P.ink); px.pix(g, 10, 5, P.ink); }
        }), 5));
        mood.textContent = ''; for (let i = 0; i < 3; i++) mood.appendChild(HC.ui.icon('heart', i < c.mood ? '#ff6464' : '#3a3452', 1));
      }
      function draw() {
        drawFace(); bubble.textContent = '“' + c.text + '”'; opts.textContent = '';
        if (stage === 'pick') {
          opts.className = 'mgs-opts';
          c.opts.forEach((o, i) => opts.appendChild(h('button.mg-tile.mgs-prod' + (o.dead ? '.no' : ''), { disabled: !!o.dead, 'data-i': i, 'data-u': o.u, 'data-s': o.s, 'data-p': o.p, onclick: () => choose(i) }, [h('div.row.sb', [h('b', o.name), kbd(String(i + 1))]), h('div.num.acc', money(o.p)), L <= 2 ? h('div.row', [h('span.pill.cy', G.use[o.u][0]), h('span.pill.vi', G.style[o.s][0])]) : null, h('div.xs.mut', G.use[o.u][3]), h('div.xs.mut', G.style[o.s][3])])));
        } else {
          opts.className = 'mgs-opts pitch';
          c.pitch.forEach((p, i) => opts.appendChild(h('button.mg-tile.mgs-pitch' + (p.dead ? '.no' : ''), { disabled: !!p.dead, 'data-i': i, 'data-q': p.q, onclick: () => pitch(i) }, [kbd('ABC'[i]), ' “' + p.t + '”'])));
        }
      }
      function lose(msg) { c.mood--; lockT = 1.4; pts = Math.max(0, pts - (c.mood <= 0 ? 1 : 0.6)); upd(); ctx.flash('bad'); ctx.sfx('error'); if (c.mood <= 0) { pop(ctx.el, 'Walked out', 'bad'); c = null; setTimeout(() => ctx.timeLeft > 0 && next(), 350); return true; } pop(ctx.el, msg, 'bad'); return false; }
      function choose(i) {
        if (!c || stage !== 'pick' || lockT > 0) return; const o = c.opts[i]; if (!o || o.dead) return;
        if (o.fit) {
          stage = 'pitch'; const u = c.u, s = c.s, wu = (u + r.r(1, 3)) % 4;
          c.pitch = r.shuffle([{ t: (c.prio === 'u' ? G.use[u] : G.style[s])[4], q: 1 }, { t: (c.prio === 'u' ? G.style[s] : G.use[u])[4], q: 0.6 }, { t: G.use[wu][4], q: 0 }]);
          ctx.sfx('click'); draw();
        } else { o.dead = true; if (!lose(o.p > c.budget ? 'Too dear for me.' : 'That’s not what I asked for.')) draw(); }
      }
      function pitch(i) {
        if (!c || stage !== 'pitch' || lockT > 0) return; const p = c.pitch[i]; if (!p || p.dead) return;
        if (p.q > 0) { sales++; pts += p.q * [0, 0.15, 0.4, 1][c.mood]; ctx.flash('good'); ctx.sfx('cash'); pop(ctx.el, p.q >= 1 && c.mood >= 3 ? 'Sold — full commission!' : 'Sold', 'good'); upd(); c = null; setTimeout(() => ctx.timeLeft > 0 && next(), 350); }
        else { p.dead = true; if (!lose('…that’s not really my thing.')) draw(); }
      }
      ctx.onKey((k) => { if (/^[1-5]$/.test(k)) choose(+k - 1); else if (k === 'a' || k === 'b' || k === 'c') pitch('abc'.indexOf(k)); });
      ctx.onTick((dt) => { if (lockT > 0) { lockT -= dt; opts.classList.toggle('wait', lockT > 0); } });
      ctx.dbg = { get c() { return c; }, get stage() { return stage; } };
      next();
    }
  });

  /* ======================================================================
     13. LOCKPICK — abstract pin-setting. cfg.locks (default 1). stats: noise 0..1, opened, broken
     ====================================================================== */
  MG.def('lockpick', {
    name: 'Lock', help: 'Only one pin will take at a time. Step along the pins until one trembles and its band lights up, then set it while the bar is inside the band. Setting a loose pin drops them all.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, N = lv(ctx, [3, 4, 5, 5, 6]), locks = ctx.cfg.locks || 1, maxDmg = lv(ctx, [6, 5, 5, 4, 4]), hw = 0.125 - 0.013 * L;
      let pins, order, step, sel = 0, t = 0, noise = 0, dmg = 0, done = 0, over = false;
      ctx.stats.noise = 0; ctx.stats.opened = false; ctx.stats.broken = false;
      const row = h('div.mgs-pins'), info = h('div.row.sb'), nb = h('i'), db = h('div.row', { style: { gap: '3px' } });
      ctx.el.appendChild(h('div.xs.mut', [kbd('←'), kbd('→'), ' try each pin · ', kbd('Space'), ' set · only the pin that trembles can be set']));
      ctx.el.appendChild(row); ctx.el.appendChild(h('div.row', [h('span.cap', 'Noise'), h('div.bar.bad.grow', nb), h('span.cap', 'Pick'), db, h('button.btn.pri', { 'data-act': 'set', onclick: () => set() }, ['Set ', kbd('Space')])])); ctx.el.appendChild(info);
      function fresh() {
        pins = []; order = r.shuffle([...Array(N).keys()]); step = 0; row.textContent = '';
        for (let i = 0; i < N; i++) { const p = { z: r.fr(0.2, 0.8), sp: r.fr(0.9, 1.5) + L * 0.14, ph: r.fr(0, 6), set: false }; p.mark = h('b'); p.el = h('div.mgs-pin', { 'data-i': i, onclick: () => { if (sel === i) set(); else { sel = i; draw(); } } }, [h('i.zone', { style: { top: (p.z - hw) * 100 + '%', height: hw * 200 + '%' } }), p.mark, h('span.num', String(i + 1))]); pins.push(p); row.appendChild(p.el); }
        draw();
      }
      const posOf = (p) => 0.5 + 0.5 * Math.sin(p.ph + t * p.sp * 2.2);
      function draw() {
        pins.forEach((p, i) => { p.el.classList.toggle('sel', i === sel); p.el.classList.toggle('set', p.set); p.el.classList.toggle('bind', i === sel && !p.set && order[step] === i); });
        nb.style.width = noise * 100 + '%'; db.textContent = ''; for (let i = 0; i < maxDmg; i++) db.appendChild(h('span.mgs-dmg' + (i < maxDmg - dmg ? '' : '.gone')));
        info.textContent = ''; info.appendChild(h('span.xs.mut', 'Lock ' + Math.min(done + 1, locks) + ' of ' + locks + ' · ' + step + '/' + N + ' pins set'));
        { const p = pins[sel], bind = !p.set && order[step] === sel; info.appendChild(h('span.mgs-pinhint' + (p.set ? '.set' : bind ? '.bind' : ''), p.set ? 'Pin ' + (sel + 1) + ' is set' : bind ? 'Pin ' + (sel + 1) + ' binds: press Space while the bar is in the band' : 'Pin ' + (sel + 1) + ' is loose. Try another pin')); }
        if (!over) ctx.setScore(((done + step / N) / locks) * 0.5);
      }
      function hurt(n) { noise = clamp(noise + n, 0, 1); dmg++; ctx.stats.noise = noise; ctx.flash('bad'); ctx.sfx('error'); if (dmg >= maxDmg) { over = true; ctx.stats.broken = true; pop(ctx.el, 'Pick snapped!', 'bad'); const sc = ((done + step / N) / locks) * 0.15; setTimeout(() => ctx.finish(sc), 500); } }
      function set() {
        if (over) return; const p = pins[sel]; if (p.set) return;
        if (order[step] !== sel) { const step0 = step; pins.forEach((q) => { q.set = false; }); step = 0; hurt(0.16); pop(ctx.el, step0 ? 'Loose pin: all pins dropped' : 'Loose pin: that one will not set yet', 'bad'); draw(); return; }
        if (Math.abs(posOf(p) - p.z) > hw + 0.016) { hurt(0.1);   /* the bar is 6px tall: touching the band counts */ pop(ctx.el, 'Slipped', 'bad'); draw(); return; }
        p.set = true; step++; ctx.sfx('click'); ctx.flash('good');
        if (step >= N) { done++; ctx.sfx('unlock'); if (done >= locks) { over = true; ctx.stats.opened = true; pop(ctx.el, 'Open', 'good'); const sc = clamp(1 - 0.45 * noise, 0.3, 1); draw(); setTimeout(() => ctx.finish(sc), 500); return; } fresh(); }
        draw();
      }
      ctx.onKey((k) => { if (k === 'arrowleft' || k === 'a') { sel = (sel + N - 1) % N; draw(); } else if (k === 'arrowright' || k === 'd') { sel = (sel + 1) % N; draw(); } else if (/^[1-9]$/.test(k) && +k <= N) { sel = +k - 1; draw(); } else if (k === ' ' || k === 'arrowup' || k === 'enter') set(); });
      ctx.onTick((dt) => { t += dt; pins.forEach((p, i) => { if (p.set) p.mark.style.top = p.z * 100 + '%'; else if (i === sel) p.mark.style.top = posOf(p) * 100 + '%'; else p.mark.style.top = '96%'; }); });
      ctx.dbg = { get pins() { return pins; }, get order() { return order; }, get step() { return step; }, get sel() { return sel; }, posOf, hw, get over() { return over; } };
      fresh();
    }
  });

  /* ======================================================================
     14. SAFECRACK — feel for the numbers. stats: noise 0..1, opened
     ====================================================================== */
  MG.def('safecrack', {
    name: 'Safe', help: 'Turn the dial the way the plate says and watch the contact meter. Lock each number in when it peaks.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, M = 60, n = L >= 4 ? 4 : 3, range = lv(ctx, [12, 10, 9, 8, 7]);
      const tg = []; for (let i = 0; i < n; i++) { let v; do { v = r.i(M); } while (tg.some((q) => Math.abs(q - v) < 6)); tg.push(v); }
      let v = r.i(M), idx = 0, lastDir = 0, noise = 0, over = false, scr = 0, clicked = false;
      ctx.stats.noise = 0; ctx.stats.opened = false;
      const cv = h('canvas.mgs-cv', { width: 300, height: 300, style: { width: '300px', height: '300px' } }), g = cv.getContext('2d');
      const meter = h('div.mgs-meter'), bars = []; for (let i = 0; i < 14; i++) { const b = h('i'); bars.push(b); meter.appendChild(b); }
      const plate = h('div.mgs-plate'), slots = h('div.row'), nb = h('i');
      ctx.el.appendChild(h('div.row.top', [cv, h('div.col.grow', [plate, h('span.cap', 'Contact'), meter, h('span.cap', 'Combination'), slots, h('div.row', [h('span.cap', 'Noise'), h('div.bar.bad.grow', nb)]),
        h('div.row', [h('button.btn', { 'data-k': 'arrowleft', onclick: () => turn(-1) }, ['⟲ ', kbd('←')]), h('button.btn', { 'data-k': 'arrowright', onclick: () => turn(1) }, [kbd('→'), ' ⟳']), h('button.btn.pri', { 'data-act': 'try', onclick: () => tryIt() }, ['Lock in ', kbd('Space')])]),
        h('div.xs.mut', ['Hold ', kbd('Shift'), ' to spin five at a time. The meter only reads while you turn the right way.'])])]));
      const want = () => (idx % 2 === 0 ? 1 : -1), dist = () => { const d = Math.abs(v - tg[idx]) % M; return Math.min(d, M - d); };
      function draw() {
        g.clearRect(0, 0, 300, 300); g.fillStyle = '#29243b'; g.beginPath(); g.arc(150, 150, 146, 0, 6.3); g.fill(); g.fillStyle = '#6d7a8c'; g.beginPath(); g.arc(150, 150, 132, 0, 6.3); g.fill(); g.fillStyle = '#16121f'; g.beginPath(); g.arc(150, 150, 120, 0, 6.3); g.fill();
        g.save(); g.translate(150, 150); g.rotate(-v / M * 6.2832); g.font = '600 13px ui-monospace, monospace'; g.textAlign = 'center';
        for (let i = 0; i < M; i++) { g.save(); g.rotate(i / M * 6.2832); g.fillStyle = i % 5 ? '#6c6585' : '#efe8d8'; g.fillRect(-1, -118, 2, i % 5 ? 8 : 14); if (i % 5 === 0) g.fillText(String(i), 0, -90); g.restore(); }
        g.restore(); g.fillStyle = '#465063'; g.beginPath(); g.arc(150, 150, 54, 0, 6.3); g.fill(); g.fillStyle = '#b8c4d0'; g.beginPath(); g.arc(150, 150, 40, 0, 6.3); g.fill();
        g.fillStyle = '#ffb52e'; g.beginPath(); g.moveTo(150, 34); g.lineTo(142, 12); g.lineTo(158, 12); g.fill();
        g.fillStyle = '#16121f'; g.font = '700 22px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(String(v), 150, 158);
        plate.textContent = over ? 'OPEN' : 'Number ' + (idx + 1) + ' of ' + n + ' — turn ' + (want() > 0 ? 'RIGHT ⟳' : 'LEFT ⟲'); plate.dataset.want = want();
        const live = lastDir === want() && scr <= 0, s = live ? clamp(1 - dist() / range, 0, 1) : 0, jit = L >= 4 ? (Math.random() - 0.5) * 0.16 : 0, lit = Math.round(clamp(s + (s > 0 && s < 1 ? jit : 0), 0, 1) * 14);
        bars.forEach((b, i) => { b.className = i < lit ? (lit >= 14 ? 'pk' : 'on') : ''; }); meter.dataset.s = s.toFixed(2);
        slots.textContent = ''; for (let i = 0; i < n; i++) slots.appendChild(h('span.mgs-slot.num' + (i < idx ? '.ok' : i === idx ? '.cur' : ''), i < idx ? String(tg[i]) : '••'));
        nb.style.width = noise * 100 + '%';
      }
      function turn(d, big) {
        if (over) return; v = ((v + d * (big ? 5 : 1)) % M + M) % M; lastDir = d; ctx.sfx('tick');
        if (dist() === 0 && d === want()) { if (!clicked) { clicked = true; ctx.sfx('click'); } } else clicked = false;
        draw();
      }
      function tryIt() {
        if (over) return;
        if (dist() === 0 && lastDir === want()) {
          idx++; ctx.flash('good'); ctx.sfx('unlock'); lastDir = 0;
          if (idx >= n) { over = true; ctx.stats.opened = true; pop(ctx.el, 'Bolt thrown', 'good'); draw(); const sc = clamp(1 - 0.45 * noise, 0.3, 1); setTimeout(() => ctx.finish(sc), 500); return; }
          ctx.setScore(idx / n * 0.5);
        } else { noise = clamp(noise + 0.2, 0, 1); ctx.stats.noise = noise; scr = 0.6; ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, 'Clunk', 'bad'); }
        draw();
      }
      ctx.onKey((k, ev) => { if (k === 'arrowleft' || k === 'a') turn(-1, ev.shiftKey); else if (k === 'arrowright' || k === 'd') turn(1, ev.shiftKey); else if (k === ' ' || k === 'enter') tryIt(); });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); turn(e.deltaY > 0 ? 1 : -1); }, { passive: false });
      cv.addEventListener('mousedown', (e) => { const b = cv.getBoundingClientRect(); turn(e.clientX - b.left > b.width / 2 ? 1 : -1, e.shiftKey); });
      ctx.onTick((dt) => { if (scr > 0) { scr -= dt; if (scr <= 0) draw(); } else if (L >= 4) draw(); });
      ctx.dbg = { tg, get v() { return v; }, get idx() { return idx; }, want, dist, get over() { return over; }, M };
      draw();
    }
  });

  /* ======================================================================
     15. HOTWIRE — copy the spark order, bridge the matching pair. stats: alarm, started
     ====================================================================== */
  const WIRES = [['red', '#ff4444'], ['amber', '#ffb52e'], ['lime', '#b6ff3d'], ['cyan', '#3ff0ff'], ['violet', '#b05cff'], ['pink', '#ff4fa3'], ['white', '#f4efe6']];
  MG.def('hotwire', {
    name: 'Ignition', help: 'Watch the order the leads spark, repeat it, then bridge the two leads that match the tag.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, W = 4 + Math.ceil(L / 2), stages = L >= 3 ? 3 : 2, strikesMax = L >= 4 ? 1 : 2;
      let stage = 0, kind = 'seq', seq = [], inp = 0, showing = true, showT = 0.7, showI = -1, strikes = 0, over = false, pair = null, picked = [];
      ctx.stats.alarm = false; ctx.stats.started = false;
      const title = h('div.h2'), loom = h('div.mgs-loom'), tagEl = h('div.row'), st = h('div.row');
      ctx.el.appendChild(h('div.row.sb', [title, st])); ctx.el.appendChild(tagEl); ctx.el.appendChild(loom);
      ctx.el.appendChild(h('div.xs.mut', ['Number keys ', kbd('1'), '–', kbd(String(W)), ' touch a lead · ', kbd('R'), ' replays the order']));
      let leads = [];
      function build() {
        loom.textContent = ''; leads = [];
        for (let i = 0; i < W; i++) { const w = { col: WIRES[i], stripes: kind === 'pair' ? pair.leads[i] : 0 }; w.el = h('button.mgs-wire', { 'data-i': i, 'data-stripes': w.stripes, onclick: () => touch(i) }, [h('i', Array.from({ length: w.stripes }, () => h('em'))), kbd(String(i + 1))]); w.el.style.setProperty('--wc', w.col[1]); leads.push(w); loom.appendChild(w.el); }
      }
      function begin() {
        kind = stage === 1 ? 'pair' : 'seq'; inp = 0; picked = [];
        if (kind === 'seq') { const len = 3 + Math.ceil(L / 2) + (stage === 2 ? 1 : 0); seq = []; for (let i = 0; i < len; i++) { let w; do { w = r.i(W); } while (w === seq[i - 1]); seq.push(w); } showing = true; showI = -1; showT = 0.6; title.textContent = 'Stage ' + (stage + 1) + '/' + stages + ' — watch the spark order'; tagEl.textContent = ''; }
        else { const leadsS = []; for (let i = 0; i < W; i++) leadsS.push(r.r(1, 3)); const a = r.i(W); let b; do { b = r.i(W); } while (b === a); const s = r.r(1, 3); leadsS[a] = s; leadsS[b] = s; for (let i = 0; i < W; i++) if (i !== a && i !== b && leadsS[i] === s) leadsS[i] = (s % 3) + 1;
          /* guarantee uniqueness of the pair: only a and b carry s stripes */
          pair = { a, b, s, leads: leadsS }; title.textContent = 'Stage ' + (stage + 1) + '/' + stages + ' — bridge the matching pair'; tagEl.textContent = ''; tagEl.appendChild(h('span.cap', 'Tag says')); tagEl.appendChild(h('span.mgs-tag', { 'data-s': s }, [h('i', Array.from({ length: s }, () => h('em'))), ' two leads with ' + s + (s === 1 ? ' band' : ' bands')])); showing = false; }
        build(); drawSt();
      }
      function drawSt() { st.textContent = ''; for (let i = 0; i < strikesMax; i++) st.appendChild(h('span.mgs-dmg' + (i < strikesMax - strikes ? '' : '.gone'))); ctx.setScore(over ? ctx.score : stage / stages * 0.4); }
      function fail() {
        strikes++; ctx.flash('bad'); ctx.sfx('error'); drawSt();
        if (strikes >= strikesMax) { over = true; ctx.stats.alarm = true; pop(ctx.el, 'ALARM!', 'bad'); const sc = stage / stages * 0.15; setTimeout(() => ctx.finish(sc), 500); return; }
        pop(ctx.el, 'Spark! Careful…', 'bad'); inp = 0; picked = []; leads.forEach((w) => w.el.classList.remove('on')); if (kind === 'seq') { showing = true; showI = -1; showT = 0.5; }
      }
      function nextStage() {
        stage++; ctx.flash('good'); ctx.sfx('good');
        if (stage >= stages) { over = true; ctx.stats.started = true; pop(ctx.el, 'Engine turns over', 'good'); ctx.sfx('unlock'); const sc = clamp(0.6 + 0.4 * (ctx.timeLeft / ctx.secs) - 0.15 * strikes, 0.3, 1); setTimeout(() => ctx.finish(sc), 500); return; }
        begin();
      }
      function touch(i) {
        if (over || showing || i >= W) return; const w = leads[i]; ctx.sfx('click');
        w.el.classList.remove('zap'); void w.el.offsetWidth; w.el.classList.add('zap'); setTimeout(() => w.el.classList.remove('zap'), 240);
        if (kind === 'seq') { if (seq[inp] === i) { inp++; if (inp >= seq.length) nextStage(); } else fail(); }
        else { if (picked.includes(i)) return; picked.push(i); w.el.classList.add('on'); if (picked.length === 2) { if (picked.includes(pair.a) && picked.includes(pair.b)) nextStage(); else fail(); } }
      }
      ctx.onKey((k) => { if (/^[1-9]$/.test(k)) touch(+k - 1); else if (k === 'r' && kind === 'seq' && !showing && !over) { showing = true; showI = -1; showT = 0.3; inp = 0; } });
      ctx.onTick((dt) => {
        if (!showing || over) return; showT -= dt; if (showT > 0) return;
        leads.forEach((w) => w.el.classList.remove('lit')); showI++;
        if (showI >= seq.length) { showing = false; title.textContent = 'Stage ' + (stage + 1) + '/' + stages + ' — your turn'; return; }
        const w = leads[seq[showI]]; void w.el.offsetWidth; w.el.classList.add('lit'); ctx.sfx('tick'); showT = Math.max(0.24, 0.62 - L * 0.07);
      });
      ctx.dbg = { get kind() { return kind; }, get seq() { return seq; }, get inp() { return inp; }, get showing() { return showing; }, get pair() { return pair; }, get over() { return over; }, W };
      begin();
    }
  });

  /* ======================================================================
     16. PICKPOCKET — work only while they look away. stats: caught, grabs, loot 0..1
     ====================================================================== */
  MG.def('pickpocket', {
    name: 'Light fingers', help: 'Hold to work the pocket only while their attention is elsewhere. Let go the moment it swings back.',
    setup(ctx) {
      const L = ctx.level, r = ctx.rng, N = 2 + Math.ceil(L / 2), aw = 0.26 + 0.025 * L, need = 0.6 + 0.08 * L, ITEMS = ['coat button', 'wallet', 'phone', 'watch clasp', 'keys'];
      let a = 0.1, goal = 0.8, pause = 0, pk = 0.5, prog = 0, grabs = 0, susp = 0, peak = 0, holding = false, over = false, sp = 0.3;
      ctx.stats.caught = false; ctx.stats.grabs = 0; ctx.stats.loot = 0;
      const eye = h('div.mgs-eye'), mark = h('div.mgs-pk'), bar = h('div.mgs-att', [eye, mark]), pb = h('i'), sb = h('i'), what = h('b'), fig = h('div.mgs-mark');
      const btn = h('button.btn.pri.big', { 'data-act': 'lift' }, ['Hold to lift ', kbd('Space')]);
      ctx.el.appendChild(h('div.row.top', [fig, h('div.col.grow', [h('div.row.sb', [h('span', ['Working the ', what]), h('span.xs.mut', 'red = where they are looking · the notch is your hand')]), bar, h('div.row', [h('span.cap', 'Lift'), h('div.bar.good.grow', pb)]), h('div.row', [h('span.cap', 'Suspicion'), h('div.bar.bad.grow', sb)]), btn])]));
      fig.appendChild(HC.icon(px.sprite(16, 24, (g) => { px.ellipse(g, 8, 23, 6, 1, 'rgba(0,0,0,.4)'); px.rect(g, 4, 9, 8, 9, P.navy); px.rect(g, 5, 18, 2, 5, P.ink); px.rect(g, 9, 18, 2, 5, P.ink); px.rrect(g, 5, 2, 6, 7, P.skin[1], 1); px.rect(g, 5, 1, 6, 3, P.hair[2]); px.rect(g, 10, 12, 3, 3, P.brown); }), 6)); const head = h('i.look'); fig.appendChild(head);
      function target() { pk = r.fr(0.15, 0.85); mark.style.left = pk * 100 + '%'; what.textContent = ITEMS[grabs % ITEMS.length]; prog = 0; }
      const covered = () => Math.abs(a - pk) < aw / 2, near = () => Math.abs(a - pk) < aw / 2 + 0.07;
      function setHold(v) { if (over) return; holding = v; btn.classList.toggle('on', v); }
      const kd = (k) => { if (k === ' ') setHold(true); }, ku = (e) => { if (e.key === ' ') setHold(false); }, mu = () => setHold(false);
      ctx.onKey(kd); window.addEventListener('keyup', ku, true); window.addEventListener('mouseup', mu, true); btn.addEventListener('mousedown', () => setHold(true));
      ctx.onEnd(() => { window.removeEventListener('keyup', ku, true); window.removeEventListener('mouseup', mu, true); });
      ctx.onTick((dt) => {
        if (over) return;
        if (pause > 0) pause -= dt; else { const d = goal - a, stp = sp * dt; if (Math.abs(d) <= stp) { a = goal; goal = r.fr(aw / 2, 1 - aw / 2); if (L >= 2 && r.chance(0.2 + 0.06 * L)) goal = clamp(pk + r.fr(-0.1, 0.1), aw / 2, 1 - aw / 2); pause = r.fr(0.15, 0.9) / (1 + L * 0.12); sp = r.fr(0.26, 0.42) + 0.07 * L; } else a += Math.sign(d) * stp; }
        if (holding) { if (covered()) susp += dt * 2.4; else if (near()) { susp += dt * 0.45; prog += dt / need; } else prog += dt / need; } else susp = Math.max(0, susp - dt * 0.07);
        peak = Math.max(peak, susp);
        if (susp >= 1) { over = true; ctx.stats.caught = true; ctx.flash('bad'); ctx.sfx('error'); pop(ctx.el, '“Hey! Thief!”', 'bad'); const sc = grabs / N * 0.25; setTimeout(() => ctx.finish(sc), 500); return; }
        if (prog >= 1) { grabs++; ctx.stats.grabs = grabs; ctx.stats.loot = grabs / N; ctx.flash('good'); ctx.sfx('good'); pop(ctx.el, 'Got the ' + ITEMS[(grabs - 1) % ITEMS.length], 'good'); if (grabs >= N) { over = true; const sc = clamp(1 - 0.4 * peak, 0.4, 1); setTimeout(() => ctx.finish(sc), 500); return; } target(); }
        ctx.setScore((grabs + Math.min(prog, 1) * 0.5) / N * clamp(1 - 0.4 * peak, 0.4, 1) * 0.8);
        eye.style.left = (a - aw / 2) * 100 + '%'; eye.style.width = aw * 100 + '%'; pb.style.width = clamp(prog, 0, 1) * 100 + '%'; sb.style.width = clamp(susp, 0, 1) * 100 + '%';
        head.style.transform = 'translateX(' + Math.round((a - 0.5) * 22) + 'px)'; bar.classList.toggle('hot', holding && covered());
      });
      ctx.dbg = { get a() { return a; }, get pk() { return pk; }, aw, covered, near, get over() { return over; }, get holding() { return holding; } };
      target();
    }
  });
})();
