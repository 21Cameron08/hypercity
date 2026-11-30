/* HYPERCITY — catalog: collectibles, weapons, ammo, armour, tools, books, health, gifts, contraband. */
(function () {
  'use strict';
  const HC = window.HC, { add, brand, W, F, nice, ways } = HC.catalogBuild;
  brand('saltwax', 'Saltwax Records', 2, 'collectible', '#22202a', 'Pressing plant and label in a Saltgate basement. Smells of hot vinyl.');

  /* ================= TRADING CARDS ================= */
  /* pull: can come out of the named pack (HC.catalog.openPack). Older / graded cards are never pulled. */
  const card = (b, set, name, price, rar, c, x) => add(Object.assign({ brand: b, name, cat: 'collectible', sub: 'cards', price, k: 'card', c, shelf: 'cards', rarity: rar, collect: { set }, stack: price < 20, tier: rar === 'legendary' ? 5 : rar === 'epic' ? 4 : rar === 'rare' ? 3 : 2 }, x || {}));
  const mon = (name, price, rar, c, x) => card('monstrum', 'cards_monstrum', name, price, rar, c, Object.assign(price <= 600 ? { tags: ['pull:monstrum'] } : {}, x || {}));
  add({ brand: 'monstrum', name: 'Booster Pack: Tidecallers', cat: 'collectible', sub: 'cards', price: 4.99, k: 'cardpack', c: 'teal', c2: 'purple', shelf: 'cards', stack: true, use: { pack: 'monstrum', n: 3 }, desc: 'Three cards. One of them might be the one. It will not be the one.' });
  add({ brand: 'monstrum', name: 'Booster Pack: Neon Abyss', cat: 'collectible', sub: 'cards', price: 5.49, k: 'cardpack', c: 'neonpink', c2: 'indigo', shelf: 'cards', stack: true, use: { pack: 'monstrum', n: 3 } });
  add({ brand: 'monstrum', name: 'Neon Abyss Elite Tin', cat: 'collectible', sub: 'cards', price: 45, k: 'tin', c: 'neonviolet', c2: 'black', shelf: 'cards', stack: true, use: { pack: 'monstrum', n: 30 } });
  [['Mudlet', 0.5, 'brown'], ['Sparkit', 0.5, 'yellow'], ['Gullwing', 0.75, 'sky'], ['Pebblor', 0.5, 'stone'], ['Driftkin', 0.75, 'teal'], ['Mossback', 0.5, 'green'], ['Zapfly', 1, 'lime'], ['Cindersnap', 1, 'orange']].forEach((n) => mon(n[0], n[1], 'common', n[2]));
  [['Tidewyrm', 4, 'cobalt'], ['Emberjack', 5, 'crimson'], ['Thornback', 4, 'forest'], ['Voltigre', 9, 'amber'], ['Gloomoth', 7, 'plum'], ['Frostfang', 12, 'ice']].forEach((n) => mon(n[0], n[1], 'uncommon', n[2]));
  [['Leviathan of the Bay', 60, 'navy'], ['Sodium Phoenix', 95, 'amber'], ['Neon Hydra', 45, 'neonpink'], ['Rust Golem', 30, 'rust'], ['Aurelian Griffin', 140, 'gold']].forEach((n) => mon(n[0], n[1], 'rare', n[2]));
  mon('Holo Leviathan of the Bay', 420, 'epic', 'navy', { c2: 'neoncyan' }); mon('Holo Sodium Phoenix', 580, 'epic', 'amber', { c2: 'neonpink' });
  mon('Shadowless Krakenlord', 3400, 'epic', 'plum', { c2: 'silver', year: 1999 }); mon('Gold Star Voltigre', 1900, 'epic', 'gold', { c2: 'amber' });
  mon('Misprint "Upside-Down Mudlet"', 12500, 'legendary', 'brown', { c2: 'white', year: 1999, desc: 'A printing error on sheet 14. Forty-one confirmed.' });
  mon('1st Edition Holo Krakenlord (Gem 10)', 85000, 'legendary', 'plum', { c2: 'gold', year: 1999, desc: 'The card. Slabbed, graded, and stared at through bulletproof glass.' });
  mon('Trophy Card "No. 1 Tidecaller"', 240000, 'legendary', 'gold', { c2: 'cobalt', year: 2001, desc: 'Handed to the winner of the first world championship. Seven exist.' });
  add({ brand: 'monstrum', name: 'Tidecallers Booster Box', cat: 'collectible', sub: 'cards', price: 110, k: 'boxfood', c: 'teal', c2: 'purple', shelf: 'cards', collect: { set: 'cards_monstrum' }, use: { pack: 'monstrum', n: 72 } });
  add({ brand: 'monstrum', name: 'Base Set Booster Box (sealed, 1999)', cat: 'collectible', sub: 'cards', price: 38000, k: 'boxfood', c: 'purple', c2: 'gold', shelf: 'cards', tier: 5, rarity: 'legendary', year: 1999, collect: { set: 'cards_monstrum' }, desc: 'Thirty-six unopened packs. Everyone who owns one has thought about it.' });
  const gul = (name, price, rar, c, x) => card('bayline', 'cards_gulls', name, price, rar, c, Object.assign(price <= 50 ? { tags: ['pull:gulls'] } : {}, x || {}));
  add({ brand: 'bayline', name: 'Bayline Series Pack', cat: 'collectible', sub: 'cards', price: 3.49, k: 'cardpack', c: 'cobalt', c2: 'white', shelf: 'cards', stack: true, use: { pack: 'gulls', n: 4 }, desc: 'Still comes with a stick of gum. Do not eat the gum.' });
  [['Bench Player', 0.25, 'grey'], ['Bullpen Arm', 0.25, 'sky'], ['Utility Infielder', 0.4, 'stone'], ['Team Checklist', 0.25, 'white']].forEach((n) => gul(n[0], n[1], 'common', n[2]));
  gul('All-Star: Marco "The Anchor" Ruiz', 18, 'uncommon', 'cobalt'); gul('Rookie: Dez Calloway', 45, 'rare', 'cobalt', { c2: 'gold' });
  gul("1971 Team Photo", 320, 'rare', 'cream', { year: 1971 }); gul('Signed Rookie Auto /25: Dez Calloway', 1800, 'epic', 'gold', { c2: 'cobalt' });
  gul('1964 Error Card "GULS"', 2800, 'epic', 'cream', { year: 1964, desc: 'Somebody at the print shop had one job.' }); gul('1958 Bayline #1 Lou Hartigan', 9500, 'epic', 'tan', { year: 1958 });
  gul('1958 Complete Set', 64000, 'legendary', 'tan', { c2: 'cobalt', year: 1958, k: 'boxfood', desc: 'All 132 cards from the first Bayline printing, in the original wax-paper sleeves.' });

  /* ================= COINS + BULLION ================= */
  const coin = (name, price, rar, c, year, desc, x) => add(Object.assign({ brand: 'veritymint', name, cat: 'collectible', sub: 'coins', price, k: 'coin', c, shelf: 'coins', rarity: rar, year, desc: desc || '', collect: { set: 'coins' }, tier: rar === 'legendary' ? 5 : rar === 'epic' ? 4 : 3 }, x || {}));
  coin('Silver Round 1oz', 32, 'common', 'silver', null, '', { collect: { set: 'gold' }, resale: 0.93, stack: true });
  coin('Harbour Dollar (silver proof)', 48, 'common', 'silver'); coin('Proof Set', 120, 'uncommon', 'silver', null, '', { k: 'boxfood' });
  coin('1943 Steel Gull Cent', 95, 'uncommon', 'steel', 1943); coin('1889 Salt Penny', 340, 'rare', 'copper', 1889);
  coin('Centennial Gold Sovereign', 2600, 'rare', 'gold', 1971); coin('Double-Die Exchange Quarter', 4200, 'rare', 'silver', 1964, 'Struck twice the week the trading floor opened.');
  coin('1871 Founding Token', 7800, 'epic', 'bronze', 1871, 'Paid to the first dockworkers in lieu of wages. Redeemable for salt.');
  coin('1929 "Crash Nickel"', 14500, 'epic', 'steel', 1929, 'Off-centre strike. The mint operator had other things on his mind that Tuesday.');
  coin('1871 Port Verity Double Eagle', 185000, 'legendary', 'gold', 1871, 'Twelve were struck from the first gold through the harbour. Nine are in museums.');
  coin('Gold Bar 1oz', 2150, 'uncommon', 'gold', null, 'Wealth you can drop on your foot.', { k: 'goldbar', collect: { set: 'gold' }, resale: 0.95, stack: true });
  coin('Gold Bar 10oz', 21000, 'rare', 'gold', null, '', { k: 'goldbar', collect: { set: 'gold' }, resale: 0.95, stack: true });
  coin('Gold Kilobar', 68000, 'epic', 'gold', null, 'Fits in a coat pocket. Ruins the coat.', { k: 'goldbar', collect: { set: 'gold' }, resale: 0.95, stack: true });

  /* ================= MEMORABILIA ================= */
  const mem = (b, name, price, k, c, rar, year, desc, x) => add(Object.assign({ brand: b, name, cat: 'collectible', sub: 'memorabilia', price, k, c, shelf: 'memorabilia', rarity: rar, year, desc: desc || '', collect: { set: 'memorabilia' }, tier: rar === 'legendary' ? 5 : rar === 'epic' ? 4 : rar === 'rare' ? 3 : 2 }, x || {}));
  mem('gulls', 'Bobblehead: Gus the Gull', 25, 'toy', 'cobalt', 'common'); mem('gulls', 'Championship Ring Replica', 120, 'ring', 'gold', 'common');
  mem('gulls', '1964 Pennant', 180, 'pennant', 'cobalt', 'uncommon', 1964); mem('gulls', 'Signed Baseball (Dez Calloway)', 280, 'ball', 'white', 'uncommon');
  mem('gulls', 'Signed Bat (Marco Ruiz)', 650, 'bat', 'oak', 'rare'); mem('gulls', 'Game-Worn Jersey #9 Hartigan (1958)', 42000, 'tee', 'cream', 'legendary', 1958, 'Grass stain on the left elbow from the catch that won the pennant.', { c2: 'cobalt' });
  mem('starlight', 'Lobby Card Set', 140, 'poster', 'amber', 'common'); mem('starlight', 'Signed Script "Midnight on Lumen"', 1900, 'book', 'cream', 'rare');
  mem('starlight', 'Clapperboard "Harbor Lights"', 3400, 'film', 'black', 'rare', 1974); mem('starlight', 'Costume: "The Long Shift" Coveralls', 5200, 'suit', 'denim', 'rare');
  mem('starlight', 'Prop Revolver "Neon Requiem"', 8500, 'revolver', 'silver', 'epic', 1988, 'Non-firing. The most famous gun in Port Verity never shot anything.');
  mem('starlight', 'Golden Lamp Statuette (1967)', 96000, 'trophy', 'gold', 'legendary', 1967, 'Best Picture, 1967. How it left the studio vault is a matter of some dispute.');
  mem('saltwax', 'Setlist, Final Show 1989', 900, 'pass', 'cream', 'rare', 1989); mem('saltwax', 'First Pressing "Saltgate Sessions"', 2200, 'vinyl', 'amber', 'epic', 1979);
  mem('saltwax', 'Signed LP: The Sodium Lamps', 480, 'vinyl', 'amber', 'uncommon');
  mem('ledgerpress', 'Opening Bell (replica)', 350, 'bell', 'gold', 'uncommon'); mem('ledgerpress', 'Trading Floor Jacket (1964)', 4800, 'jacket', 'cobalt', 'rare', 1964, 'Badge 0041. Ink stains on both cuffs.');
  mem('ledgerpress', 'Metro Token Collection', 75, 'coin', 'bronze', 'common'); mem('ledgerpress', 'Cannery No. 4 Enamel Sign', 620, 'poster', 'crimson', 'uncommon', 1931);
  mem('ledgerpress', "Mayor's Key to the City (1957)", 15000, 'key', 'gold', 'epic', 1957);
  mem('lanternbooks', 'Captain Verity #100', 40, 'magazine', 'cobalt', 'common'); mem('lanternbooks', 'Harbor Knights #1 Variant', 220, 'magazine', 'crimson', 'uncommon');
  mem('lanternbooks', 'Captain Verity #1 (1962)', 18500, 'magazine', 'yellow', 'epic', 1962, 'First appearance. Ten cents on the cover.');
  mem('lanternbooks', 'First Edition "The Cannery Girls" (signed)', 4200, 'book', 'burgundy', 'rare', 1961);
  /* records (playable on a stereo) */
  [['The Sodium Lamps — "Streetlight Hymns"', 24, 'amber'], ['Night Herons — "After Hours"', 22, 'indigo'], ['Ines & the Tide — "Low Water"', 26, 'teal'], ['DJ Kessler — "Lumen Mile Mix"', 20, 'neonpink'],
    ['Verity Symphony — "Bay Suite"', 28, 'cream'], ['Los Tradewinds — "Mercado"', 24, 'orange'], ['Rustwater Brass — "Shift Horn"', 22, 'rust'], ['Marrow — "Money Town"', 30, 'gold']]
    .forEach((n) => add({ brand: 'saltwax', name: n[0], cat: 'collectible', sub: 'vinyl', price: n[1], k: 'vinyl', c: n[2], shelf: 'vinyl', use: { fun: 8, stress: -4, needs: 'music' }, resale: 0.5 }));

  /* ================= DESIGNER TOYS ================= */
  const toy = (name, price, rar, c, x) => add(Object.assign({ brand: 'gloomie', name, cat: 'collectible', sub: 'toys', price, k: 'toy', c, shelf: 'toys', rarity: rar, collect: { set: 'toys' }, tier: rar === 'legendary' ? 5 : rar === 'epic' ? 4 : 3 }, x || {}));
  add({ brand: 'gloomie', name: 'Blind Box: Series 1', cat: 'collectible', sub: 'toys', price: 16, k: 'gift', c: 'lilac', c2: 'black', shelf: 'toys', stack: true, use: { pack: 'gloomie', n: 1 }, desc: 'You will get Fret. Everyone gets Fret.' });
  [['Mopey', 'sky'], ['Sulk', 'lilac'], ['Dread', 'charcoal'], ['Whimper', 'blush'], ['Bleak', 'ash'], ['Fret', 'mint']].forEach((n) => toy('Gloomie: ' + n[0], 14, 'common', n[1], { tags: ['pull:gloomie'] }));
  toy('Gloomie: Glow-in-the-Dark Mopey', 180, 'rare', 'neonlime', { tags: ['pull:gloomie'], desc: 'The chase figure. One in every 144 boxes.' });
  toy('Gloomie: Chrome Sulk', 650, 'epic', 'chrome'); toy('Gloomie x KRSH "Bruise" Mopey', 1200, 'epic', 'purple', { limited: true, c2: 'black' });
  toy('Gloomie 1000% Mopey (70cm)', 2400, 'epic', 'sky', { furn: { kind: 'sculpture', c: '#73b7e6', c2: '#22202a', tier: 4, v: 7, func: null, comfort: 0, fun: 0 } });
  toy('Gloomie x Maison Aurelle Gold Dread', 28000, 'legendary', 'gold', { limited: true, desc: 'Gold-plated despair in a monogrammed trunk.' });
  toy('Artist Proof "First Gloomie"', 75000, 'legendary', 'cream', { desc: 'Hand-painted by the creator at her kitchen table. The eyes are slightly uneven.' });

  /* ================= WEAPONS ================= */
  /* weapon: dmg per hit (target health 100), rate = attacks/sec, range px, spread degrees, mag, ammo kind, legal, noise 0..1 (witness radius) */
  const WSET = { collect: { set: 'weapons' } };
  const wp = (b, name, sub, price, k, c, w, x) => add(Object.assign({ brand: b, name, cat: 'weapon', sub, price, k, c, shelf: sub === 'melee' ? 'melee' : sub === 'pistol' || sub === 'smg' ? 'handguns' : 'longguns',
    weapon: Object.assign({ type: sub, dmg: 10, rate: 1, range: 20, spread: 0, mag: 0, ammo: null, legal: true, noise: 0.1 }, w) }, x || {}));
  const ml = (b, name, price, k, c, dmg, rate, range, x, w) => wp(b, name, 'melee', price, k, c, Object.assign({ dmg, rate, range, noise: 0.1 }, w || {}), x);
  ml('nolabel', 'Lead Pipe', 5, 'pipe', 'steel', 24, 1.1, 22, { desc: 'Found, not bought. But here we are.' });
  ml('gripwell', 'Tire Iron', 18, 'crowbar', 'graphite', 20, 1.3, 20);
  ml('gulls', 'Slugger Baseball Bat', 35, 'bat', 'oak', 22, 1.4, 24, { desc: 'Official Gulls lumber. Has seen more parking lots than ballparks.' });
  ml('corvid', 'Folding Knife', 28, 'knife', 'steel', 18, 2.2, 16); ml('corvid', 'Bowie Knife', 85, 'knife', 'walnut', 28, 1.9, 18);
  ml('corvid', 'Machete', 45, 'sword', 'graphite', 34, 1.2, 24); ml('corvid', 'Butterfly Knife', 60, 'knife', 'gold', 20, 2.6, 16, null, { legal: false });
  ml('nolabel', 'Brass Knuckles', 40, 'knuckles', 'gold', 16, 2.5, 12, null, { legal: false });
  ml('hartwell', 'Telescopic Baton', 55, 'pipe', 'black', 20, 1.8, 22);
  ml('aegis', 'Pepper Spray', 22, 'spray', 'red', 4, 1.5, 34, { tags: ['stun'], desc: 'Aim downwind. Learn this before you need it.' });
  ml('aegis', 'Stun Baton', 180, 'pipe', 'cobalt', 12, 1.4, 22, { tags: ['stun'] });
  ml('lancaster', 'Cavalry Sabre (1871)', 6800, 'sword', 'silver', 38, 1.3, 26, Object.assign({ rarity: 'epic', year: 1871, tier: 4 }, WSET));
  ml('silkroad', 'Ceremonial Katana "Morning Tide"', 12500, 'sword', 'pearl', 45, 1.3, 26, Object.assign({ rarity: 'epic', c2: 'crimson', desc: 'Folded steel, ray-skin grip. Sold with a stand and a stern conversation.' }, WSET));
  const gun = (b, name, sub, price, k, c, dmg, rate, range, spread, mag, ammo, x, w) => wp(b, name, sub, price, k, c, Object.assign({ dmg, rate, range, spread, mag, ammo, noise: sub === 'pistol' ? 0.7 : sub === 'smg' ? 0.85 : 1 }, w || {}), x);
  const NO = { legal: false };
  gun('corvo', 'Corvo P-380 Pocket', 'pistol', 280, 'pistol', 'steel', 14, 3, 150, 7, 6, '9mm', { desc: 'Fits in a boot. Jams in a boot.' });
  gun('corvo', 'Corvo C9', 'pistol', 390, 'pistol', 'black', 17, 3.2, 180, 6, 10, '9mm');
  ways('black Two-Tone=silver/black Desert=tan/black').forEach((v) => gun('hartwell', 'Warden M9 (' + v.label + ')', 'pistol', 620, 'pistol', v.c, 20, 3.5, 210, 4, 15, '9mm', { c2: v.c2, desc: 'Standard issue for the VPD. Boring in the way you want a pistol to be.' }));
  gun('hartwell', 'Marshal .45', 'pistol', 890, 'pistol', 'graphite', 30, 2.6, 200, 4.5, 8, '.45');
  gun('lancaster', 'Harbor Guard Revolver', 'pistol', 540, 'revolver', 'steel', 34, 1.6, 210, 3.5, 6, '.45', { c2: 'walnut' });
  gun('brandt', 'BK Prazision 9', 'pistol', 1650, 'pistol', 'onyx', 22, 4, 240, 2.5, 17, '9mm', { desc: 'Tolerances measured in microns. The manual is 140 pages.' });
  gun('stryga', 'Stryga Makar', 'pistol', 220, 'pistol', 'olive', 16, 3, 160, 7, 8, '9mm', null, NO);
  gun('nolabel', 'Ghost Pistol', 'pistol', 450, 'pistol', 'grey', 18, 3.2, 180, 6, 12, '9mm', { desc: 'No serial, no paperwork, no history. That is the product.' }, NO);
  gun('corvo', 'Suppressed C9', 'pistol', 1400, 'pistol', 'black', 16, 3.2, 170, 6, 10, '9mm', { c2: 'graphite' }, { legal: false, noise: 0.2 });
  gun('hartwell', 'Centennial Warden (gold-plated)', 'pistol', 18500, 'pistol', 'gold', 20, 3.5, 210, 4, 15, '9mm', Object.assign({ rarity: 'epic', tier: 5, desc: 'One hundred made for the city centennial. Ninety-nine have never been fired.' }, WSET));
  gun('brandt', 'BK Meisterwerk (engraved)', 'pistol', 24000, 'pistol', 'silver', 24, 4, 250, 2, 17, '9mm', Object.assign({ rarity: 'epic', tier: 5, c2: 'gold' }, WSET));
  gun('lancaster', '1871 Harbor Guard Revolver (antique)', 'pistol', 46000, 'revolver', 'bronze', 30, 1.2, 180, 5, 6, '.45', Object.assign({ rarity: 'legendary', tier: 5, year: 1871, c2: 'walnut', desc: 'Carried by the first harbour constable. Still loads. Please do not.' }, WSET));
  gun('nolabel', 'Spitfire Machine Pistol', 'smg', 1200, 'smg', 'grey', 11, 14, 150, 13, 32, '9mm', null, NO);
  gun('stryga', 'Vz. Hornet', 'smg', 1800, 'smg', 'olive', 13, 11, 170, 9, 30, '9mm', null, NO);
  gun('hartwell', 'Patrol SMG-9', 'smg', 2600, 'smg', 'black', 15, 10, 190, 6, 30, '9mm', null, NO);
  gun('lancaster', 'Model 12 Pump', 'shotgun', 480, 'shotgun', 'walnut', 68, 1.1, 120, 16, 5, '12ga');
  gun('lancaster', 'Coach Gun', 'shotgun', 620, 'shotgun', 'oak', 80, 1.8, 110, 18, 2, '12ga');
  gun('brandt', 'BK Auto-12', 'shotgun', 1900, 'shotgun', 'black', 60, 2.4, 130, 13, 8, '12ga');
  gun('nolabel', 'Sawed-Off', 'shotgun', 350, 'shotgun', 'brown', 85, 1.8, 70, 28, 2, '12ga', { desc: 'Subtle as a brick.' }, NO);
  gun('lancaster', 'Regatta Over-Under (engraved)', 'shotgun', 32000, 'shotgun', 'mahogany', 78, 1.8, 130, 14, 2, '12ga', Object.assign({ rarity: 'epic', tier: 5, c2: 'gold' }, WSET));
  gun('lancaster', 'Ranger .30 Bolt-Action', 'rifle', 720, 'rifle', 'walnut', 75, 0.8, 420, 1, 5, 'rifle');
  gun('lancaster', "Saltgate '94 Lever Action", 'rifle', 880, 'rifle', 'oak', 55, 1.6, 340, 2, 8, 'rifle');
  gun('hartwell', 'Patrol Carbine', 'rifle', 1450, 'rifle', 'black', 32, 5, 340, 3, 20, 'rifle');
  gun('brandt', 'BK Marksman', 'rifle', 4800, 'rifle', 'graphite', 95, 0.7, 520, 0.5, 5, 'rifle');
  gun('stryga', 'Volk AR', 'rifle', 2400, 'rifle', 'olive', 34, 9, 320, 5, 30, 'rifle', { c2: 'walnut' }, NO);
  gun('brandt', 'BK-17 Battle Rifle', 'rifle', 6500, 'rifle', 'onyx', 40, 8, 380, 3.5, 25, 'rifle', null, NO);
  const am = (b, name, price, kind, n, c, x) => add(Object.assign({ brand: b, name, cat: 'ammo', sub: kind, price, k: 'ammo', c, shelf: 'ammo', ammo: { kind, n } }, x || {}));
  am('hartwell', '9mm Box (50)', 22, '9mm', 50, 'gold'); am('brandt', 'Match 9mm (50)', 45, '9mm', 50, 'silver'); am('hartwell', '.45 Box (50)', 32, '.45', 50, 'copper');
  am('lancaster', '12ga Shells (25)', 18, '12ga', 25, 'red'); am('lancaster', 'Rifle Rounds (20)', 28, 'rifle', 20, 'bronze');
  am('nolabel', 'Loose 9mm (30)', 20, '9mm', 30, 'gold', { tags: ['illegal'], desc: 'In a sandwich bag. No questions.' });
  const ar = (b, name, price, def, c, x) => add(Object.assign({ brand: b, name, cat: 'armor', sub: 'vest', price, k: 'armor', c, shelf: 'armor', armor: { def } }, x || {}));
  ar('aegis', 'Stab Vest', 180, 15, 'charcoal'); ar('aegis', 'Concealable Kevlar Vest', 650, 30, 'black'); ar('aegis', 'Tactical Plate Carrier', 1900, 50, 'olive');
  ar('nolabel', 'Surplus Heavy Armour', 4500, 70, 'graphite', { tags: ['illegal'], desc: 'Stencilled numbers have been ground off. Weighs as much as a child.' });

  /* ================= TOOLS ================= */
  const tl = (b, name, price, k, c, tags, x) => add(Object.assign({ brand: b, name, cat: 'tool', sub: 'tool', price, k, c, shelf: 'tools', tags: tags || [] }, x || {}));
  tl('gripwell', 'Locksmith Practice Set', 45, 'lockpick', 'steel', ['lockpick'], { use: { lockpick: 1 }, desc: '"For hobbyists." The cashier does not ask what hobby.' });
  tl('torq', 'Pro Tension Pick Set', 220, 'lockpick', 'graphite', ['lockpick'], { use: { lockpick: 2 } });
  tl('nolabel', 'Electric Pick Gun', 900, 'lockpick', 'black', ['lockpick', 'illegal'], { use: { lockpick: 3 } });
  tl('gripwell', 'Crowbar', 24, 'crowbar', 'red', ['crowbar', 'burglary'], { weapon: { type: 'melee', dmg: 22, rate: 1.2, range: 22, spread: 0, mag: 0, ammo: null, legal: true, noise: 0.15 } });
  tl('gripwell', 'Bolt Cutters', 55, 'cutters', 'orange', ['cutters', 'burglary']);
  tl('gripwell', 'Toolkit (42-piece)', 65, 'toolbox', 'orange', ['toolkit'], { use: { repair: 1 } });
  tl('torq', 'Master Mechanic Set', 480, 'toolbox', 'red', ['toolkit'], { use: { repair: 2 } });
  tl('gripwell', 'Flashlight', 14, 'flashlight', 'yellow', ['flashlight']); tl('torq', 'Tactical Flashlight', 85, 'flashlight', 'black', ['flashlight']);
  tl('gripwell', 'Fuel Can (5L, full)', 32, 'fuelcan', 'red', ['fuelcan'], { use: { fuel: 5 }, stack: true });
  tl('torq', 'Vehicle Repair Kit', 120, 'wrench', 'red', ['repairkit'], { use: { vehicleRepair: 25 }, stack: true });
  tl('gripwell', 'Tire Patch Kit', 15, 'wrench', 'grey', ['repairkit'], { use: { vehicleRepair: 8 }, stack: true });
  tl('gripwell', 'Jumper Cables', 28, 'cutters', 'red', ['cables']); tl('gripwell', 'Duct Tape', 5, 'tape', 'silver', [], { stack: true, k: 'ducttape' });
  tl('gripwell', 'Padlock', 9, 'padlock', 'gold', ['lock']); tl('gripwell', 'Bike Lock', 22, 'padlock', 'black', ['lock', 'bikelock']);
  tl('ironside', 'Work Gloves', 12, 'gloves', 'tan', ['gloves']); tl('corvid', 'Multitool', 48, 'knife', 'red', ['toolkit'], { use: { repair: 1 } });
  tl('okto', 'Binoculars', 140, 'binoculars', 'black', ['scout']); tl('packrat', 'Duffel Bag', 45, 'duffel', 'black', ['duffel'], { use: { carry: 10 } });
  tl('gripwell', 'Bay Tackle Rod & Reel', 60, 'rod', 'teal', ['fishing'], { desc: 'The snapper bite best off Pier 9 at dawn. Allegedly.' });
  ['Black=black', 'Chrome=silver', 'Hot_Pink=neonpink', 'Cobalt=cobalt'].forEach((s) => { const v = ways(s)[0]; tl('gripwell', 'Spray Paint (' + v.label + ')', 7, 'spray', v.c, ['graffiti'], { stack: true }); });
  tl('nolabel', 'Slim Jim', 60, 'crowbar', 'steel', ['carjack', 'illegal'], { use: { carjack: 1 } });
  tl('nolabel', 'Signal Relay Box', 1800, 'radio', 'black', ['carjack', 'illegal'], { use: { carjack: 3 }, desc: 'Convinces a car that its key is nearby. The car is very trusting.' });
  tl('nolabel', 'Police Scanner', 350, 'radio', 'graphite', ['scanner', 'illegal'], { use: { scanner: 1 } });
  W('nolabel', 'Ski Mask', 'hat', 'beanie', 15, 'black', { cat: 'tool', shelf: 'tools', tags: ['mask'], k: 'mask', desc: 'It is not even cold out.' });

  /* ================= BOOKS ================= */
  const SK = {
    cooking: ['lanternbooks', 'Knife Skills & Other Miracles', 'The Saltgate Kitchen', 'Sauce: A Masterclass', 'orange'],
    mechanics: ['ledgerpress', 'Your Kestrel and You', 'Torque: Engines Explained', 'The Complete Shop Manual', 'graphite'],
    driving: ['ledgerpress', 'Rules of the Road: Port Verity Edition', 'Heel & Toe', 'Racecraft', 'red'],
    charisma: ['lanternbooks', 'How to Talk to Absolutely Anyone', 'The Closer', 'Presence', 'pink'],
    fitness: ['lanternbooks', 'Couch to Boardwalk 5K', 'Iron Basics', "The Athlete's Year", 'lime'],
    intellect: ['ledgerpress', 'Logic Puzzles for the Commute', 'A Short History of Everything Else', "The Autodidact's Library", 'purple'],
    stealth: ['lanternbooks', 'The Quiet Art of Not Being Noticed', "Locks: A Hobbyist's Guide", 'Shadow Work', 'charcoal'],
    shooting: ['lanternbooks', 'Range Safety & Marksmanship', 'Practical Pistol', 'The Long Shot', 'olive'],
    business: ['ledgerpress', 'Lemonade to Leverage', 'Margins', "The Founder's Ledger", 'navy'],
    trading: ['ledgerpress', 'Stocks for the Rest of Us', 'Reading the Tape', 'The Verity Exchange Bible', 'forest']
  };
  const LV = [[25, 40, 2, 'I'], [60, 90, 3, 'II'], [180, 200, 4, 'III']];
  for (const sk in SK) LV.forEach((lv, i) => add({ brand: SK[sk][0], name: SK[sk][i + 1], cat: 'book', sub: sk, price: lv[0], k: 'book', c: SK[sk][4], shelf: 'books', tier: lv[2], use: { skill: sk, xp: lv[1], level: i + 1, mins: 120 + i * 60 }, tags: ['skillbook'], desc: HC.cap(sk) + ' ' + lv[3] + '. Read once to learn; rereading teaches nothing new.' }));
  const bk = (b, name, price, k, c, use, x) => add(Object.assign({ brand: b, name, cat: 'book', sub: 'leisure', price, k, c, shelf: 'books', use }, x || {}));
  bk('lanternbooks', '"The Cannery Girls"', 9, 'book', 'burgundy', { fun: 14, stress: -10, mins: 90 }); bk('lanternbooks', '"Fog Over Pier 9"', 9, 'book', 'slate', { fun: 14, stress: -10, mins: 90 });
  bk('lanternbooks', '"Neon Requiem" (novelisation)', 8, 'book', 'neonpink', { fun: 12, stress: -8, mins: 90 }); bk('lanternbooks', '"Tide Tables" (poems)', 12, 'book', 'teal', { fun: 8, stress: -16, mins: 60 });
  bk('lanternbooks', 'Captain Verity Omnibus', 24, 'magazine', 'cobalt', { fun: 20, stress: -10, mins: 120 });
  bk('lanternbooks', 'Forty Kitchens of Tradewinds', 32, 'book', 'orange', { skill: 'cooking', xp: 60, mins: 120 }, { tags: ['skillbook'] });
  bk('ledgerpress', 'The Verity Ledger', 1.5, 'magazine', 'cream', { news: 1, fun: 2, mins: 15 }, { stack: true, sub: 'periodical', desc: 'Today\'s paper. Markets on page 4, the crossword on 31.' });
  bk('ledgerpress', 'Exchange Weekly', 6, 'magazine', 'forest', { skill: 'trading', xp: 5, mins: 30 }, { stack: true, sub: 'periodical' });
  bk('lanternbooks', 'Glow Magazine', 5, 'magazine', 'neonpink', { fun: 6, stress: -3, mins: 20 }, { stack: true, sub: 'periodical' });
  bk('ledgerpress', 'Crossword Collection', 6, 'magazine', 'white', { skill: 'intellect', xp: 8, fun: 4, mins: 45 }, { stack: true });
  bk('ledgerpress', 'Port Verity Street Atlas', 14, 'book', 'sky', { map: 1 });
  bk('harbor', 'Leather Journal', 42, 'book', 'brown', { stress: -8, mins: 20 }, { tags: ['giftable'] });

  /* ================= HEALTH + HYGIENE ================= */
  const hl = (b, name, price, k, c, use, x) => add(Object.assign({ brand: b, name, cat: 'health', sub: use.hygiene ? 'hygiene' : 'medical', price, k, c, shelf: use.hygiene ? 'hygiene' : 'medical', use }, x || {}));
  hl('meridia', 'Bandage Roll', 4, 'bandage', 'white', { health: 10 }); hl('meridia', 'First Aid Kit', 24, 'medkit', 'white', { health: 35 });
  hl('meridia', 'Trauma Medkit', 95, 'medkit', 'red', { health: 80 }, { tier: 3 }); hl('meridia', 'Dolorex Painkillers', 8, 'pills', 'red', { health: 8, stress: -6 });
  hl('meridia', 'Daily Vitamins', 12, 'pills', 'orange', { health: 4, energy: 3 }); hl('meridia', 'Cold & Flu Syrup', 9, 'bottle', 'purple', { health: 12, energy: -5 });
  hl('meridia', 'Sleep Aid', 11, 'pills', 'indigo', { sleep: 1, stress: -5 }); hl('meridia', 'Antacid', 5, 'pills', 'pink', { health: 3 });
  hl('meridia', 'StayUp Caffeine Tabs', 7, 'pills', 'yellow', { energy: 20, stress: 5 }); hl('meridia', 'Calm Gummies', 13, 'pills', 'mint', { stress: -15 });
  hl('meridia', 'Sunscreen', 9, 'bottle', 'yellow', { health: 2 }, { season: 'summer' });
  hl('meridia', 'Bar Soap', 2, 'soap', 'mint', { hygiene: 20 }); hl('meridia', 'Hygiene Kit', 14, 'soap', 'sky', { hygiene: 60 }, { k: 'medkit', c2: 'sky' });
  hl('meridia', 'Deodorant', 5, 'spray', 'sky', { hygiene: 15 }); hl('meridia', 'Toothbrush & Paste', 4, 'toothbrush', 'cobalt', { hygiene: 12 });
  hl('meridia', 'Shampoo', 6, 'bottle', 'teal', { hygiene: 18 }); hl('meridia', 'Hand Sanitiser', 3, 'bottle', 'ice', { hygiene: 8 });
  hl('baie', 'Bath Bomb Set', 18, 'soap', 'pink', { hygiene: 25, stress: -12, needs: 'wash' }, { tags: ['giftable'] });
  hl('aurelle', 'La Creme Skincare Set', 320, 'perfume', 'pearl', { hygiene: 40, stress: -10 }, { tags: ['giftable'], prestige: 40 });
  hl('ironpress', 'Protein Powder', 38, 'jar', 'black', { health: 3, skill: 'fitness', xp: 5 }, { sub: 'medical' });

  /* ================= GIFTS ================= */
  /* gift.v = how much the average recipient appreciates it (affinity points before personal taste) */
  const gf = (b, name, price, k, c, x) => add(Object.assign({ brand: b, name, cat: 'gift', sub: 'gift', price, k, c, shelf: 'gifts', tags: ['giftable'], gift: { v: Math.round(4 + Math.log10(price) * 7) } }, x || {}));
  gf('baie', 'Corner-Shop Carnations', 8, 'flowers', 'pink', { sub: 'flowers', shelf: 'flowers' }); gf('baie', 'Mixed Bouquet', 24, 'flowers', 'yellow', { sub: 'flowers', shelf: 'flowers', c2: 'pink' });
  gf('baie', 'Dozen Red Roses', 55, 'flowers', 'crimson', { sub: 'flowers', shelf: 'flowers', tags: ['giftable', 'romantic'] }); gf('baie', 'Peony Bouquet', 85, 'flowers', 'blush', { sub: 'flowers', shelf: 'flowers', season: 'spring' });
  gf('baie', 'Orchid Arrangement', 140, 'flowers', 'magenta', { sub: 'flowers', shelf: 'flowers' });
  gf('baie', 'Grand Rose Tower (100 stems)', 650, 'flowers', 'crimson', { sub: 'flowers', shelf: 'flowers', c2: 'gold', tier: 4, tags: ['giftable', 'romantic'], desc: 'Arrives with two delivery people and a visible effect on the room.' });
  ['Salt_Air=sky', 'Night_Jasmine=plum', 'Fig_&_Cedar=sage'].forEach((s) => { const v = ways(s)[0]; gf('baie', 'Eau de Baie (' + v.label + ')', 78, 'perfume', v.c, { sub: 'perfume', use: { hygiene: 6, charm: 1 } }); });
  gf('orsini', 'Orsini Rosso Parfum', 220, 'perfume', 'crimson', { sub: 'perfume', c2: 'gold', use: { hygiene: 8, charm: 2 } });
  gf('aurelle', 'Aurelle No. 9 Parfum', 340, 'perfume', 'gold', { sub: 'perfume', c2: 'pearl', use: { hygiene: 8, charm: 3 }, desc: 'Smells like a lobby you are not allowed in.' });
  gf('pennywise', 'Xtreme Body Spray', 6, 'spray', 'cobalt', { sub: 'perfume', use: { hygiene: 6 }, desc: 'Every middle-school hallway, bottled.' });
  gf('dulcet', 'Truffle Box (9)', 22, 'chocolate', 'mahogany', { c2: 'gold' }); gf('dulcet', 'Heart Box', 30, 'chocolate', 'crimson', { c2: 'gold', tags: ['giftable', 'romantic'] });
  gf('dulcet', 'Truffle Box (36)', 68, 'chocolate', 'mahogany', { c2: 'gold' }); gf('dulcet', 'Grand Assortment', 150, 'chocolate', 'espresso', { c2: 'gold' });
  gf('dulcet', 'Luxury Hamper', 480, 'gift', 'gold', { c2: 'mahogany', tier: 4 });
  gf('pennywise', 'Teddy Bear', 15, 'teddy', 'tan'); gf('pennywise', 'Giant Teddy', 80, 'teddy', 'brown'); gf('gulls', 'Plush Gus the Gull', 20, 'teddy', 'white', { c2: 'cobalt' });
  ['Birthday=yellow', 'Sorry=sky', 'Congrats=lime', 'Thinking_of_You=rose'].forEach((s) => { const v = ways(s)[0]; gf('lanternbooks', 'Greeting Card (' + v.label + ')', 4, 'card', v.c, { stack: true }); });
  ['Sea_Salt=ice', 'Fireside=rust', 'Fig=plum'].forEach((s) => { const v = ways(s)[0]; gf('nordhaus', 'Scented Candle (' + v.label + ')', 28, 'candle', v.c, { use: { stress: -8 } }); });
  gf('freshway', 'Gift Basket', 60, 'gift', 'green', { c2: 'tan' }); gf('pennywise', 'Balloon Bunch', 12, 'balloon', 'red');
  gf('ledgerpress', 'Snow Globe: Port Verity', 16, 'globe', 'sky'); gf('sable', 'Engraved Pen', 280, 'pen', 'onyx', { c2: 'gold' });

  /* ================= CONTRABAND (fictional, abstract trade goods) ================= */
  const cb = (name, price, k, c, desc, x) => add(Object.assign({ brand: 'nolabel', name, cat: 'contraband', sub: 'contraband', price, k, c, shelf: 'contraband', contraband: true, desc: desc || '', collect: { set: 'contraband' }, resale: 0.7,
    rarity: price >= 15000 ? 'epic' : price >= 1500 ? 'rare' : price >= 300 ? 'uncommon' : 'common' }, x || {}));
  cb('Bay Moonshine (jar)', 45, 'jar', 'ice', 'Distilled somewhere under Pier 9. Also strips paint.', { eat: { hunger: 0, energy: -10, fun: 12, health: -8, stress: -18, hygiene: 0, mins: 10 } });
  cb('Forged Parking Permits', 60, 'pass', 'green'); cb('Cloned Metro Passes (20)', 90, 'pass', 'cobalt', 'Unlimited rides on somebody else\'s account.');
  cb('Untaxed Cigarette Cartons', 110, 'boxfood', 'crimson'); cb('Bootleg Vex Chips (10)', 120, 'chip', 'neonlime', 'Every Vex game ever made, on a board the size of a stamp.');
  cb('Pirated Starlight Reels', 150, 'film', 'black', 'Next summer\'s blockbuster, this spring.'); cb('Unlicensed Fireworks Crate', 260, 'firework', 'red');
  cb('Blank Licence Plates', 280, 'pass', 'white'); cb('Stolen Copper Spool', 340, 'spool', 'copper'); cb('Smuggled Cigars (box)', 380, 'cigar', 'brown', 'Hand-rolled, sea-freighted, never declared.');
  cb('Counterfeit "Sac Aurelia"', 450, 'bag', 'black', 'The stitching is wrong if you know. Almost nobody knows.', { c2: 'gold' });
  cb('Knockoff Aeros (case)', 520, 'sneaker', 'white', '', { c2: 'red' });
  W('nolabel', 'Fake Vantier Octave', 'watch', null, 600, 'silver/navy', { cat: 'contraband', sub: 'contraband', shelf: 'contraband', contraband: true, collect: { set: 'contraband' }, resale: 0.7, rarity: 'uncommon', prestige: 30, quality: 12, desc: 'Ticks. A real Octave sweeps. Keep your sleeve down.' });
  cb('Unstamped Caviar', 700, 'tin', 'onyx', '', { c2: 'gold' }); cb('Diverted Medical Supplies', 1100, 'medkit', 'white');
  cb('Counterfeit Casino Chips', 1500, 'coin', 'crimson', 'Good enough for the Gilded Heron\'s floor. Not for its cameras.'); cb('Skeleton Keycards', 2000, 'pass', 'graphite', '', { tags: ['lockpick'], use: { lockpick: 2 } });
  cb('Hot Jewellery Lot', 2400, 'gem', 'diamond', 'Settings already melted. Stones only.'); cb('Grey-Market Pingo Batch', 3200, 'phone', 'black');
  cb('Forged Canvas "after Vossberg"', 9000, 'painting', 'ash', 'Would fool a buyer. Would not fool Vossberg.'); cb('Uncut Gem Parcel', 18000, 'gem', 'emerald');
  cb('Unregistered Bearer Bonds', 60000, 'pass', 'cream', 'Whoever holds them owns them. That is the whole problem.', { c2: 'gold' });
})();
