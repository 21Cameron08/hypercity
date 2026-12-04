/* HYPERCITY — catalog runtime: shop types, live store stock, resale values, collectible indices, limited drops.
   Loaded after every catalog_*.js data file. State lives in state.catalog (see newGame). */
(function () {
  'use strict';
  const HC = window.HC, P = HC.data.products, B = HC.data.brands, cat = HC.catalog, nice = HC.catalogBuild.nice;
  const cpi = () => (HC.econ && HC.econ.cpi) || 1;
  const conf = () => (HC.econ && HC.econ.confidence != null ? HC.econ.confidence : 0.55);
  const has = (p, t) => p.tags.indexOf(t) >= 0;
  const inn = (v, list) => list.indexOf(v) >= 0;
  const legal = (p) => !p.contraband && !(p.weapon && !p.weapon.legal) && !has(p, 'illegal');
  const isWear = (p) => !!p.wear && inn(p.cat, ['clothing', 'shoes', 'accessory']);
  const softGoods = (p) => inn(p.cat, ['clothing', 'shoes', 'accessory']);
  const kind = (p) => (p.furn ? p.furn.kind : '');
  const EDIBLE = ['food', 'drink', 'grocery'];
  const GROC = ['produce', 'dairy', 'meat', 'pantry', 'frozen', 'deli', 'snacks', 'drinks'];

  const LABEL = { tops: 'Tops', outerwear: 'Jackets & Coats', bottoms: 'Bottoms', headwear: 'Hats', shoes: 'Shoes', eyewear: 'Eyewear', bags: 'Bags', accessories: 'Accessories', watches: 'Watches', jewelry: 'Jewellery',
    menu: 'Menu', bakery: 'Fresh Baked', produce: 'Produce', dairy: 'Dairy', meat: 'Meat & Fish', pantry: 'Pantry', frozen: 'Frozen', deli: 'Deli & Ready Meals', snacks: 'Snacks', drinks: 'Drinks', alcohol: 'Beer, Wine & Spirits',
    beds: 'Beds', storage: 'Storage', seating: 'Seating', tables: 'Tables & Desks', kitchen: 'Kitchen', display: 'Display', lighting: 'Lighting', decor: 'Decor', art: 'Art', entertainment: 'Home Entertainment', bath: 'Bath & Laundry',
    music: 'Instruments', fitness: 'Fitness', phones: 'Phones', computers: 'Computers', audio: 'Audio', cameras: 'Cameras', gaming: 'Gaming', vintage: 'Vintage Tech', cards: 'Trading Cards', coins: 'Coins & Bullion',
    memorabilia: 'Memorabilia', vinyl: 'Records', toys: 'Designer Toys', melee: 'Blades & Blunt', handguns: 'Handguns', longguns: 'Long Guns', ammo: 'Ammunition', armor: 'Body Armour', tools: 'Tools', books: 'Books',
    medical: 'Pharmacy', hygiene: 'Personal Care', flowers: 'Flowers', gifts: 'Gifts', contraband: 'Under the Counter' };

  const STREET = ['halfpipe', 'krsh', 'nightshift', 'stride', 'volt', 'gulls', 'packrat', 'lookout'];
  const MID = ['harbor', 'lark', 'dunmore', 'northpeak', 'roadhouse', 'ironside', 'packrat', 'lookout'];
  const DES = ['castellane', 'orsini', 'aurelle', 'sable', 'vesper', 'silkroad'];
  const capBy = (t, caps) => caps[HC.clamp(t, 1, 5) - 1];

  /* where(p, tier) decides membership · size = SKUs on the floor · markup · restockDays · sale = weekly sale chance
     used(p) => sold second-hand with a condition · buys = {cats | '*', rate, stolen, contraband} for selling to the shop */
  const T = (cat.shopTypes = {
    grocery: { name: 'Supermarket', size: 90, markup: 1, restockDays: 1, sale: 0.12, shelves: GROC.concat(['alcohol']),
      where: (p, t) => (inn(p.shelf, GROC) && !has(p, 'import') && p.tier <= t + 2) || (p.shelf === 'alcohol' && p.price < capBy(t, [14, 20, 30, 90, 450]) && !has(p, 'import')) },
    convenience: { name: 'Corner Store', size: 60, markup: 1.25, restockDays: 1, sale: 0.04, shelves: ['snacks', 'drinks', 'deli', 'pantry', 'alcohol', 'medical', 'hygiene', 'tools', 'books'],
      where: (p) => (inn(p.shelf, ['snacks', 'drinks', 'deli']) && !has(p, 'import') && p.price < 12) || (p.shelf === 'pantry' && p.price < 3.5 && !has(p, 'import')) || (p.shelf === 'alcohol' && p.price < 15) ||
        (p.cat === 'health' && p.price < 10) || p.sub === 'periodical' || inn(p.id, ['basix_compact_umbrella', 'kwik_fast_charger', 'kwik_wired_earbuds', 'gripwell_flashlight', 'gripwell_duct_tape', 'kwik_kwikcell_flip', 'lookout_wayfinder_shades_black']) },
    intlgrocery: { name: 'International Grocer', size: 60, markup: 1, restockDays: 1, sale: 0.08, shelves: ['produce', 'pantry', 'dairy', 'frozen', 'snacks', 'drinks', 'alcohol', 'decor'],
      where: (p) => (has(p, 'import') && inn(p.cat, EDIBLE)) || (p.brand === 'verityfarms' && p.shelf === 'produce') || p.id === 'twpantry_lucky_cat' },
    bakery: { name: 'Bakery', size: 30, markup: 1, restockDays: 1, sale: 0.05, shelves: ['bakery'], shelfOf: () => 'bakery',
      where: (p) => inn(p.id, HC.data.menus.bakery) || (p.brand === 'crumbworks') },
    liquor: { name: 'Liquor Store', size: 30, markup: 1.05, restockDays: 3, sale: 0.08, shelves: ['alcohol'],
      where: (p, t) => p.shelf === 'alcohol' && p.price < capBy(t, [60, 250, 1200, 6000, 1e9]) && (t < 4 || p.price > 8) },
    pharmacy: { name: 'Pharmacy', size: 50, markup: 1.1, restockDays: 2, sale: 0.08, shelves: ['medical', 'hygiene', 'snacks', 'drinks', 'gifts'],
      where: (p) => (p.cat === 'health' && p.price < 400) || (p.shelf === 'snacks' && p.price < 3 && !has(p, 'import')) || inn(p.brand, ['baywater']) || (p.brand === 'stride' && p.shelf === 'drinks') ||
        (p.cat === 'gift' && (p.icon.k === 'card' || p.sub === 'perfume' && p.price < 100 || p.icon.k === 'candle')) },
    thrift: { name: 'Thrift Store', size: 55, markup: 1, restockDays: 2, used: true, buys: { cats: ['clothing', 'shoes', 'accessory', 'book', 'furniture', 'decor'], rate: 0.45 },
      where: (p) => (softGoods(p) && (p.tier <= 3 || HC.strHash(p.id) % 9 === 0) && p.price < 2500) || (p.furn && p.tier <= 2 && !p.collect && p.price < 400) || (p.cat === 'book' && p.sub === 'leisure') || p.sub === 'vinyl' || kind(p) === 'poster' },
    clothing_street: { name: 'Streetwear Shop', size: 70, markup: 1, restockDays: 3, sale: 0.12, shelves: ['tops', 'outerwear', 'bottoms', 'headwear', 'shoes', 'eyewear', 'bags'],
      where: (p, t) => isWear(p) && (inn(p.brand, STREET) || (t <= 2 && p.brand === 'basix')) },
    clothing_mid: { name: 'Clothing Store', size: 80, markup: 1, restockDays: 3, sale: 0.14, shelves: ['tops', 'outerwear', 'bottoms', 'headwear', 'shoes', 'eyewear', 'bags', 'accessories'],
      where: (p, t) => softGoods(p) && !has(p, 'import') && (inn(p.brand, MID) || (t <= 2 && p.brand === 'basix') || (t >= 4 && p.brand === 'castellane')) },
    clothing_designer: { name: 'Designer Boutique', size: 60, markup: 1, restockDays: 7, sale: 0.03, shelves: ['tops', 'outerwear', 'bottoms', 'headwear', 'shoes', 'eyewear', 'bags', 'accessories'],
      where: (p, t) => softGoods(p) && (inn(p.brand, DES) || (t <= 3 && p.brand === 'harbor' && p.price > 150)) && (t >= 4 || p.tier <= 4) },
    clothing_import: { name: 'Import Clothier', size: 45, markup: 1, restockDays: 4, sale: 0.08, shelves: ['tops', 'outerwear', 'bottoms'],
      where: (p) => isWear(p) && has(p, 'import') },
    shoes: { name: 'Shoe Store', size: 45, markup: 1, restockDays: 3, sale: 0.12, shelves: ['shoes'],
      where: (p, t) => p.cat === 'shoes' && p.tier >= capBy(t, [1, 1, 2, 3, 3]) && p.tier <= capBy(t, [2, 3, 4, 5, 5]) },
    jewelry: { name: 'Jeweller', size: 40, markup: 1, restockDays: 7, sale: 0.03, shelves: ['jewelry', 'watches', 'accessories'], buys: { cats: ['jewelry', 'watch'], rate: 0.7 },
      where: (p, t) => (p.cat === 'jewelry' && p.tier >= capBy(t, [1, 1, 3, 3, 4]) && p.tier <= capBy(t, [1, 3, 4, 4, 5]) && p.price < capBy(t, [100, 500, 15000, 100000, 1e9])) ||
        (t >= 5 && p.cat === 'watch' && inn(p.brand, ['vantier', 'icehouse']) && !p.year) || (t >= 4 && p.sub === 'cufflinks') },
    watches: { name: 'Watch Dealer', size: 30, markup: 1, restockDays: 7, sale: 0.03, shelves: ['watches'], buys: { cats: ['watch'], rate: 0.75 },
      where: (p, t) => p.cat === 'watch' && p.price >= capBy(t, [0, 0, 150, 400, 1400]) && p.price < capBy(t, [300, 1600, 6000, 60000, 1e9]) && (t >= 4 || !p.year) },
    electronics: { name: 'Electronics Store', size: 70, markup: 1, restockDays: 3, sale: 0.12, shelves: ['phones', 'computers', 'audio', 'cameras', 'gaming', 'entertainment'],
      where: (p, t) => p.cat === 'electronics' && p.sub !== 'vintage' && !p.collect && p.price < capBy(t, [450, 1600, 5000, 20000, 1e9]) },
    electronics_vintage: { name: 'Vintage Tech & Repair', size: 30, markup: 1, restockDays: 3, used: (p) => !p.collect, shelves: ['vintage', 'phones', 'computers', 'audio', 'gaming', 'entertainment'], buys: { cats: ['electronics'], rate: 0.55 },
      where: (p) => p.sub === 'vintage' || (p.collect && p.collect.set === 'vintage') || (p.cat === 'electronics' && p.tier <= 3 && p.price < 700 && HC.strHash(p.id) % 3 === 0) },
    furniture_budget: { name: 'Budget Furniture', size: 90, markup: 1, restockDays: 4, sale: 0.15, shelves: ['beds', 'seating', 'tables', 'storage', 'kitchen', 'bath', 'lighting', 'decor', 'art', 'display', 'entertainment'],
      where: (p) => p.furn && p.tier <= 2 && !p.collect && p.cat !== 'collectible' },
    furniture_mid: { name: 'Furniture Showroom', size: 100, markup: 1, restockDays: 5, sale: 0.1, shelves: ['beds', 'seating', 'tables', 'storage', 'kitchen', 'bath', 'lighting', 'decor', 'display', 'entertainment', 'music', 'fitness'],
      where: (p) => p.furn && (p.tier === 3 || (p.tier === 4 && p.price < 10000) || (p.tier === 2 && p.price > 200)) && !p.collect && p.cat !== 'collectible' && p.brand !== 'fineart' },
    furniture_lux: { name: 'Design Atelier', size: 70, markup: 1, restockDays: 7, sale: 0.02, shelves: ['beds', 'seating', 'tables', 'storage', 'kitchen', 'bath', 'lighting', 'decor', 'display', 'entertainment', 'music'],
      where: (p) => p.furn && p.tier >= 4 && !p.collect && p.cat !== 'collectible' && p.brand !== 'fineart' },
    homegoods: { name: 'Home Goods', size: 70, markup: 1, restockDays: 3, sale: 0.14, shelves: ['decor', 'lighting', 'kitchen', 'display', 'storage', 'art', 'gifts'],
      where: (p) => (p.furn && !p.collect && p.tier <= 3 && (inn(p.shelf, ['decor', 'lighting']) || (p.shelf === 'kitchen' && p.price < 300) || (p.shelf === 'display' && p.price < 500) || (p.shelf === 'storage' && p.price < 150) || (p.shelf === 'art' && p.price < 100))) || p.icon.k === 'candle' },
    pawn: { name: 'Pawn Shop', size: 50, markup: 1, restockDays: 2, used: true, limitedOK: true, shelves: ['watches', 'jewelry', 'phones', 'computers', 'audio', 'cameras', 'gaming', 'vintage', 'music', 'tools', 'melee', 'handguns', 'longguns', 'cards', 'coins', 'memorabilia', 'toys', 'bags'], buys: { cats: '*', rate: 0.5 },
      where: (p) => legal(p) && ((p.cat === 'electronics' && p.price > 40) || (p.cat === 'watch' && p.price < 40000) || (p.cat === 'jewelry' && p.price < 30000) || p.cat === 'tool' || (p.cat === 'collectible' && p.price > 15 && p.price < 6000 && !(p.use && p.use.pack)) ||
        (p.cat === 'weapon' && p.price < 900 && !p.collect) || p.shelf === 'music' && p.price < 6000 || (p.shelf === 'bags' && p.tier >= 3 && p.price < 4000) || (p.cat === 'shoes' && p.collect)) },
    bookstore: { name: 'Bookshop', size: 70, markup: 1, restockDays: 5, sale: 0.08, shelves: ['books', 'memorabilia', 'decor', 'gifts'],
      where: (p) => p.cat === 'book' || kind(p) === 'poster' || (p.brand === 'lanternbooks' && p.cat === 'collectible' && p.price < 500) || (p.cat === 'gift' && p.icon.k === 'card') },
    discount: { name: 'Discount Store', size: 90, markup: 0.94, restockDays: 2, sale: 0.2,
      where: (p, t) => legal(p) && !p.collect && (inn(p.brand, ['pennywise', 'kwik']) || (p.brand === 'basix') || (p.brand === 'flatpak' && p.price < 40) || (p.brand === 'krinkles') || (p.brand === 'fizzl') ||
        (p.price < 7 && inn(p.cat, ['health', 'tool']) ) || (p.brand === 'oldcannery') || (p.cat === 'gift' && p.price < 16)) },
    weapons: { name: 'Gun Shop', size: 60, markup: 1, restockDays: 5, sale: 0.04, shelves: ['handguns', 'longguns', 'melee', 'ammo', 'armor', 'tools'], buys: { cats: ['weapon', 'ammo', 'armor'], rate: 0.6 },
      where: (p, t) => legal(p) && ((p.cat === 'weapon' && (!p.collect || t >= 4) && !inn(p.brand, ['nolabel'])) || p.cat === 'ammo' || p.cat === 'armor' || p.id === 'torq_tactical_flashlight' || p.id === 'okto_binoculars') },
    sporting: { name: 'Sporting Goods', size: 70, markup: 1, restockDays: 3, sale: 0.12, shelves: ['shoes', 'tops', 'outerwear', 'bottoms', 'headwear', 'bags', 'fitness', 'melee', 'tools', 'drinks', 'snacks'],
      where: (p) => !p.limited && ((inn(p.brand, ['stride', 'volt', 'northpeak']) && (isWear(p) || EDIBLE.indexOf(p.cat) >= 0)) || p.brand === 'ironpress' || p.shelf === 'fitness' || (p.brand === 'gulls' && (isWear(p) || p.icon.k === 'bat')) ||
        inn(p.id, ['gripwell_bay_tackle_rod_reel', 'okto_binoculars', 'aegis_pepper_spray', 'okto_okto_go_action_cam_black_orange', 'packrat_duffel_bag'])) },
    hardware: { name: 'Hardware Store', size: 60, markup: 1, restockDays: 4, sale: 0.08, shelves: ['tools', 'melee', 'outerwear', 'bottoms', 'shoes', 'headwear', 'storage', 'lighting'],
      where: (p) => legal(p) && ((p.cat === 'tool' && !has(p, 'mask')) || p.brand === 'ironside' || p.id === 'gripwell_tire_iron' || p.id === 'pennywise_moving_boxes' || (p.brand === 'flatpak' && p.shelf === 'lighting') || p.id === 'stronghold_home_safe_s1') },
    collectibles: { name: 'Collectibles Shop', size: 60, markup: 1, restockDays: 3, sale: 0, shelves: ['cards', 'toys', 'coins', 'memorabilia', 'gaming'], buys: { cats: ['collectible'], rate: 0.75 },
      where: (p, t) => (p.cat === 'collectible' && p.sub !== 'vinyl' && p.price < capBy(t, [120, 900, 6000, 70000, 1e9]) && (t < 5 || p.price > 3)) || (t <= 3 && p.sub === 'gaming' && p.icon.k === 'gamecart') },
    gallery: { name: 'Art Gallery', size: 40, markup: 1, restockDays: 7, sale: 0, shelves: ['art', 'display'], buys: { cats: ['decor'], rate: 0.8, only: (p) => has(p, 'art') },
      where: (p, t) => ((has(p, 'art') || inn(kind(p), ['sculpture', 'statue'])) && p.brand !== 'pennywise' && p.brand !== 'gloomie' && p.price < capBy(t, [800, 3000, 30000, 400000, 1e9]) && p.price >= capBy(t, [0, 0, 30, 800, 2000])) || (t >= 3 && kind(p) === 'pedestal') },
    music: { name: 'Music Shop', size: 55, markup: 1, restockDays: 4, sale: 0.08, shelves: ['vinyl', 'music', 'audio', 'entertainment', 'memorabilia', 'decor'],
      where: (p, t) => p.sub === 'vinyl' || (p.shelf === 'music' && (p.price < 6000 || t >= 4) && (!p.collect || t >= 5)) || (inn(kind(p), ['speaker', 'stereo', 'jukebox']) && !p.collect) || p.shelf === 'audio' && p.brand === 'boomr' && !p.limited ||
        (p.brand === 'saltwax' && p.price < capBy(t, [100, 600, 1000, 3000, 1e9])) || (kind(p) === 'poster' && p.brand === 'lanternbooks') },
    florist: { name: 'Florist', size: 40, markup: 1, restockDays: 1, sale: 0.05, shelves: ['flowers', 'decor', 'gifts'],
      where: (p, t) => p.sub === 'flowers' || (inn(kind(p), ['plant_small', 'plant_tall']) && p.brand === 'verdant' && (p.price < 1000 || t >= 4)) || (p.cat === 'gift' && inn(p.icon.k, ['card', 'candle', 'chocolate', 'teddy', 'balloon']) && p.price < 100) },
    department: { name: 'Department Store', size: 130, markup: 1.03, restockDays: 4, sale: 0.15, shelves: ['tops', 'outerwear', 'bottoms', 'headwear', 'shoes', 'eyewear', 'bags', 'accessories', 'watches', 'jewelry', 'audio', 'phones', 'decor', 'lighting', 'kitchen', 'gifts', 'hygiene'],
      where: (p, t) => !p.limited && legal(p) && ((softGoods(p) && !has(p, 'import') && p.tier >= 2 && p.tier <= Math.min(4, t + 1) && p.price < 3000 && !inn(p.brand, ['krsh', 'nightshift', 'halfpipe', 'ironside'])) || (p.cat === 'watch' && p.price < 5000 && !p.year) ||
        (p.cat === 'jewelry' && p.tier <= 3) || (p.furn && !p.collect && p.tier >= 2 && p.tier <= 3 && inn(p.shelf, ['decor', 'lighting']) ) || (p.shelf === 'kitchen' && p.price < 300 && p.tier >= 2) || (inn(p.shelf, ['audio', 'phones']) && p.price < 1500 && p.tier >= 3) ||
        (p.cat === 'gift' && p.sub !== 'flowers') || (p.cat === 'health' && p.price > 100)) },
    blackmarket: { name: 'Black Market', size: 36, markup: 1, restockDays: 2, sale: 0, limitedOK: true, staple: (p) => (p.tags || []).some((g) => g === 'lockpick' || g === 'carjack' || g === 'mask' || g === 'scanner'),   /* the tools of the trade are always in */ shelves: ['contraband', 'handguns', 'longguns', 'melee', 'ammo', 'armor', 'tools', 'watches', 'jewelry'], buys: { cats: '*', rate: 0.55, stolen: true, contraband: 0.9 },
      where: (p) => p.contraband || (p.weapon && !p.weapon.legal) || has(p, 'illegal') || p.cat === 'ammo' || (p.cat === 'armor') || has(p, 'mask') ||
        (inn(p.cat, ['watch', 'jewelry']) && p.tier >= 4 && p.price > 2000 && p.price < 120000 && HC.strHash(p.id) % 4 === 0),
      hot: (p) => !p.contraband && legal(p) && inn(p.cat, ['watch', 'jewelry']) },
    online: { name: 'Crate (online)', size: 180, markup: 1.04, restockDays: 1, sale: 0.1,
      where: (p) => legal(p) && !p.limited && ((softGoods(p) && p.tier <= 4) || (p.cat === 'electronics' && p.sub !== 'vintage' && !p.collect) || (p.furn && !p.collect && p.brand !== 'fineart' && p.tier <= 4 && p.price < 12000) || inn(p.cat, ['book', 'tool', 'health', 'gift']) ||
        (p.cat === 'watch' && p.price < 6000 && !p.year) || (p.cat === 'jewelry' && p.price < 3000) || (p.use && p.use.pack) || p.sub === 'vinyl') }
  });

  /* ---------- state ---------- */
  const SETS = { cards_monstrum: [0.035, 0.0008, 1], cards_gulls: [0.02, 0.0004, 0.6], sneakers: [0.03, 0.0006, 1.2], watches: [0.012, 0.0006, 1], art: [0.01, 0.0008, 0.8], coins: [0.008, 0.0004, 0.2],
    gold: [0.007, 0.0003, -0.8], memorabilia: [0.012, 0.0005, 0.6], toys: [0.04, 0.0005, 1.2], vintage: [0.015, 0.0007, 0.6], wine: [0.008, 0.0006, 0.5], weapons: [0.006, 0.0003, 0.2], contraband: [0.06, 0, -0.5] };
  cat.sets = Object.keys(SETS);
  const SETNAME = { cards_monstrum: 'Monstrum cards', cards_gulls: 'Gulls cards', sneakers: 'Sneakers', watches: 'Vintage watches', art: 'Fine art', coins: 'Rare coins', gold: 'Bullion', memorabilia: 'Memorabilia', toys: 'Designer toys', vintage: 'Vintage tech', wine: 'Wine & spirits', weapons: 'Collector arms', contraband: 'Street goods' };
  cat.setName = (s) => SETNAME[s] || s;
  const S = () => HC.state && HC.state.catalog;
  function fresh() { const idx = {}, hist = {}; for (const s in SETS) { idx[s] = 1; hist[s] = [1]; } return { shops: {}, idx, hist, hype: {}, drops: [], dropLog: [], dropWeek: -1 }; }
  HC.reg({
    id: 'catalog',
    newGame(st) { st.catalog = fresh(); genDrops(0); },
    migrate(st) { const f = fresh(); st.catalog = st.catalog || f; for (const k in f) if (st.catalog[k] == null) st.catalog[k] = f[k]; for (const s in SETS) if (st.catalog.idx[s] == null) { st.catalog.idx[s] = 1; st.catalog.hist[s] = [1]; } },
    onLoad() { live.clear(); if (S() && S().dropWeek < HC.time.week) genDrops(HC.time.week); }
  });
  cat.index = (set) => { const s = S(); return (s && s.idx[set]) || 1; };
  cat.indexHistory = (set) => { const s = S(); return (s && s.hist[set]) || [1]; };
  const hype = (id) => { const s = S(); return (s && s.hype[id]) || 1; };
  const mult = (p) => (p.collect ? cat.index(p.collect.set) * hype(p.id) : 1);

  /* ---------- values ---------- */
  /* what the item is worth second-hand right now (cond 0..100, default mint) */
  cat.value = function (id, cond) {
    const p = P[id]; if (!p) return 0; cond = cond == null ? 100 : HC.clamp(cond, 0, 100);
    const rs = p.limited && p.collect ? Math.max(p.resale, 0.9) : p.resale;
    const v = p.price * cpi() * rs * (0.35 + 0.65 * cond / 100) * mult(p);
    return v < 20 ? Math.round(v * 100) / 100 : Math.round(v);
  };
  /* what this kind of shop pays the player. o = {stolen:true} */
  cat.buyback = function (shopType, id, cond, o) {
    const t = T[shopType], p = P[id]; if (!t || !t.buys || !p) return 0; const b = t.buys;
    if (EDIBLE.indexOf(p.cat) >= 0 && !p.collect && !p.contraband) return 0;
    if (p.contraband) return b.contraband ? Math.floor(cat.value(id, cond) * b.contraband) : 0;
    if (o && o.stolen && !b.stolen) return 0;
    if (b.cats !== '*' && b.cats.indexOf(p.cat) < 0) return 0;
    if (b.only && !b.only(p)) return 0;
    if (!b.stolen && !legal(p)) return 0;
    return Math.floor(cat.value(id, cond) * b.rate);
  };
  /* street price of contraband in a district today: buy low in one, sell high in another */
  cat.contrabandPrice = function (id, district, day) {
    const p = P[id]; if (!p) return 0; day = day == null ? HC.time.day : day;
    return nice(p.price * cpi() * cat.index('contraband') * (0.65 + 0.7 * HC.rand01(HC.strHash(id), HC.strHash(district || 'x'), day)));
  };
  /* retail list price today (no shop markup) */
  cat.listPrice = (id) => { const p = P[id]; return p ? nice(p.price * cpi() * mult(p)) : 0; };

  /* ---------- stock ---------- */
  const pools = new Map(), live = new Map();
  function poolFor(type, tier) {
    const k = type + '|' + tier; let a = pools.get(k); if (a) return a;
    const t = T[type]; a = [];
    for (const id in P) { const p = P[id]; if (p.limited && !t.limitedOK) continue; if (t.where(p, tier)) a.push(p); }
    pools.set(k, a); return a;
  }
  function shopState(key) { const s = S(); return s.shops[key] || (s.shops[key] = { cyc: -1, sold: {}, extra: [] }); }
  const QTY = [[5, 12, 40], [30, 6, 20], [200, 3, 10], [2000, 1, 4], [20000, 1, 2], [Infinity, 1, 1]];
  const OFF = [10, 15, 20, 25, 30, 40];
  function usedPrice(p, cond) { return nice(Math.max(cat.value(p.id, cond) * 1.5, p.price * cpi() * 0.06)); }
  function build(key, type, tier) {
    const t = T[type], st = shopState(key), day = HC.time.day, cyc = Math.floor(day / t.restockDays), week = Math.floor(day / 7);
    if (st.cyc !== cyc) { st.cyc = cyc; st.sold = {}; }
    const hk = HC.strHash(key), pool = poolFor(type, tier), want = Math.min(pool.length, t.size);
    const scored = pool.map((p) => { const h = HC.strHash(p.id); return [Math.min(HC.rand01(hk, h, 1) / 0.7, HC.rand01(hk, h, cyc + 77) / 0.3), p, h]; }).sort((a, b) => a[0] - b[0]);
    const chosen = scored.slice(0, want), seen = {};
    for (const c of chosen) { const sh = t.shelfOf ? t.shelfOf(c[1]) : c[1].shelf; seen[sh] = (seen[sh] || 0) + 1; }
    for (let i = want; i < scored.length; i++) { const sh = t.shelfOf ? t.shelfOf(scored[i][1]) : scored[i][1].shelf; if ((seen[sh] || 0) < 2) { chosen.push(scored[i]); seen[sh] = (seen[sh] || 0) + 1; } }
    if (t.staple) for (const sc of scored) if (t.staple(sc[1]) && chosen.indexOf(sc) < 0) chosen.push(sc);        /* lines this kind of shop never runs out of range on */
    const mk = typeof t.markup === 'function' ? t.markup(tier) : t.markup, c = cpi(), arr = [];
    for (const [, p, h] of chosen) {
      const used = t.used === true || (t.used && t.used(p)), hot = !!(t.hot && t.hot(p));
      const e = { id: p.id, price: 0, was: null, qty: 1, shelf: t.shelfOf ? t.shelfOf(p) : p.shelf };
      if (used) { e.cond = 35 + Math.floor(HC.rand01(hk, h, cyc + 5) * 56); e.price = usedPrice(p, e.cond); }
      else {
        const base = p.price * c * mult(p) * mk * (hot ? 0.8 : 1);
        let off = 0;
        if (t.sale && p.resale < 0.5 && !p.collect && HC.rand01(hk, h, week + 1000) < t.sale) off = OFF[Math.floor(HC.rand01(hk, h, week + 2000) * OFF.length)];
        e.price = nice(base * (1 - off / 100)); if (off) { e.was = nice(base); e.off = off; }
        const q = QTY.find((r) => p.price < r[0]); e.qty = q[1] + Math.floor(HC.rand01(hk, h, cyc + 9) * (q[2] - q[1] + 1));
        if (HC.rand01(hk, h, cyc + 13) < 0.05) e.qty = 0;                      /* shortage: on the shelf label, not on the shelf */
        if (hot) { e.hot = true; e.qty = 1; }
      }
      e.qty = Math.max(0, e.qty - (st.sold[p.id] || 0));
      arr.push(e);
    }
    /* things players sold here go back on the floor for a while */
    st.extra = st.extra.filter((x) => day - x.day <= 10 && P[x.id]);
    for (const x of st.extra) arr.push({ id: x.id, price: usedPrice(P[x.id], x.cond), was: null, qty: 1, shelf: P[x.id].shelf, cond: x.cond, extra: x.uid });
    /* live limited drops for this kind of shop */
    for (const d of S().drops) if (d.shopType === type && d.day <= day && day < d.day + 3 && d.left > 0 && P[d.id]) arr.push({ id: d.id, price: nice(P[d.id].price * c), was: null, qty: d.left, shelf: P[d.id].shelf, drop: d.uid, limit: 1 });
    const ord = t.shelves || []; const oi = (s) => { const i = ord.indexOf(s); return i < 0 ? 99 : i; };
    arr.sort((a, b) => oi(a.shelf) - oi(b.shelf) || (a.drop ? -1 : 0) - (b.drop ? -1 : 0) || P[a.id].price - P[b.id].price);
    return arr;
  }
  /* live stock list for one shop. shopKey = stable unique id of the store (e.g. building id). */
  cat.stock = function (shopKey, shopType, tier) {
    if (!T[shopType] || !S()) return [];
    tier = HC.clamp(tier | 0 || 2, 1, 5);
    const stamp = shopType + '|' + tier + '|' + HC.time.day + '|' + S().drops.length;
    let l = live.get(shopKey);
    if (!l || l.stamp !== stamp) { l = { stamp, type: shopType, arr: build(shopKey, shopType, tier) }; live.set(shopKey, l); }
    return l.arr;
  };
  /* remove q units after a purchase or theft. entry = the stock row (needed for second-hand / drop rows). -> true if it was available */
  cat.take = function (shopKey, id, q, entry) {
    const l = live.get(shopKey); if (!l || !S()) return false; q = q || 1;
    const e = entry && l.arr.indexOf(entry) >= 0 ? entry : l.arr.find((x) => x.id === id && x.qty >= q); if (!e || e.qty < q) return false;
    const st = shopState(shopKey); e.qty -= q;
    if (e.drop) {
      const d = S().drops.find((x) => x.uid === e.drop);
      if (d) { d.left = Math.max(0, d.left - q); if (d.left === 0) { d.done = 1; S().hype[id] = 1.4 + HC.rng.f() * 0.7; HC.news.post({ cat: 'culture', head: P[id].name + ' sells out', body: 'The ' + B[P[id].brand].name + ' release is gone. Resale listings are already climbing.' }); } }
    } else if (e.extra) { st.extra = st.extra.filter((x) => x.uid !== e.extra); l.arr.splice(l.arr.indexOf(e), 1); }
    else st.sold[id] = (st.sold[id] || 0) + q;
    return true;
  };
  /* the player sells an item to a shop: returns the payout (0 = not interested) and puts the item on that shop's floor */
  cat.sellTo = function (shopKey, shopType, id, cond, o) {
    const pay = cat.buyback(shopType, id, cond, o); if (pay <= 0 || !S()) return 0;
    const p = P[id];
    if (!p.contraband && !(o && o.stolen)) { const st = shopState(shopKey), x = { uid: HC.uid('x'), id, cond: cond == null ? 100 : cond, day: HC.time.day }; st.extra.push(x); if (st.extra.length > 14) st.extra.shift(); const l = live.get(shopKey); if (l) l.arr.push({ id, price: usedPrice(p, x.cond), was: null, qty: 1, shelf: p.shelf, cond: x.cond, extra: x.uid }); }
    return pay;
  };
  /* ordered shelves actually present in this kind of shop: [{key, label}] (declared order first, then anything else stocked) */
  cat.shelves = function (shopType, tier) {
    const t = T[shopType]; if (!t) return [];
    const seen = {}, extra = [];
    for (const p of poolFor(shopType, HC.clamp(tier | 0 || 2, 1, 5))) { const s = t.shelfOf ? t.shelfOf(p) : p.shelf; if (!seen[s]) { seen[s] = 1; extra.push(s); } }
    for (const d of (S() ? S().drops : [])) if (d.shopType === shopType && P[d.id] && !seen[P[d.id].shelf]) { seen[P[d.id].shelf] = 1; extra.push(P[d.id].shelf); }
    const keys = (t.shelves || []).filter((k) => seen[k]).concat(extra.filter((k) => !t.shelves || t.shelves.indexOf(k) < 0));
    return keys.map((k) => ({ key: k, label: LABEL[k] || HC.cap(k) }));
  };
  cat.shelfLabel = (k) => LABEL[k] || HC.cap(k);
  cat.pool = (type, tier) => poolFor(type, tier || 2).slice();

  /* ---------- blind packs ---------- */
  /* openPack(packProductId) -> [productId...] ; weight 1/price so the expected value sits well under the pack price */
  cat.openPack = function (packId, rng) {
    const pk = P[packId]; if (!pk || !pk.use || !pk.use.pack) return [];
    rng = rng || HC.rng; const tag = 'pull:' + pk.use.pack, pool = [], w = [];
    for (const id in P) if (has(P[id], tag)) { pool.push(id); w.push(1 / P[id].price); }
    const out = []; for (let i = 0; i < (pk.use.n || 1); i++) out.push(pool[rng.w(w)]);
    return out;
  };

  /* ---------- limited drops ---------- */
  function dropShop(p) {
    if (p.cat === 'shoes') return 'shoes'; if (p.cat === 'watch') return 'watches'; if (p.cat === 'jewelry') return 'jewelry';
    if (p.cat === 'collectible') return 'collectibles'; if (p.cat === 'electronics') return 'electronics'; if (p.shelf === 'alcohol') return 'liquor';
    if (softGoods(p)) return p.tier >= 4 ? 'clothing_designer' : 'clothing_street';
    return 'department';
  }
  const DROPWHERE = { shoes: 'shoe stores', watches: 'watch dealers', jewelry: 'jewellers', collectibles: 'collectibles shops', electronics: 'electronics stores', liquor: 'liquor stores', clothing_designer: 'designer boutiques', clothing_street: 'streetwear shops', department: 'department stores' };
  function genDrops(week) {
    const s = S(); if (!s || s.dropWeek >= week) return; s.dropWeek = week;
    const r = HC.RNG((HC.state.seed ^ (week * 9973 + 17)) >>> 0), day0 = week * 7;
    s.drops = s.drops.filter((d) => d.day + 3 > HC.time.day);
    let pool = Object.values(P).filter((p) => p.limited && !p.contraband && s.dropLog.indexOf(p.id) < 0);
    if (pool.length < 4) { s.dropLog = []; pool = Object.values(P).filter((p) => p.limited && !p.contraband); }
    const n = 2 + (r.chance(0.5) ? 1 : 0);
    for (let i = 0; i < n && pool.length; i++) {
      const p = pool.splice(r.i(pool.length), 1)[0];
      const qty = p.tier >= 5 || p.price > 5000 ? r.r(2, 4) : p.price > 800 ? r.r(3, 6) : r.r(6, 14);
      s.drops.push({ uid: HC.uid('d'), day: day0 + r.r(week === 0 ? 2 : 1, 6), shopType: dropShop(p), id: p.id, qty, left: qty, told: 0 });
      s.dropLog.push(p.id); if (s.dropLog.length > 24) s.dropLog.shift();
    }
    s.drops.sort((a, b) => a.day - b.day);
  }
  /* upcoming + live drops: [{day, shopType, where, id, qty, left, live}] */
  cat.drops = function () { const s = S(); if (!s) return []; const day = HC.time.day; return s.drops.filter((d) => d.day + 3 > day).map((d) => Object.assign({ where: DROPWHERE[d.shopType] || d.shopType, live: d.day <= day && d.left > 0 }, d)); };

  HC.bus.on('day', (day) => {
    const s = S(); if (!s) return;
    /* collectible indices: slow drift + noise + mood of the economy, mean-reverting around trend */
    const cf = conf();
    for (const k in SETS) {
      const [vol, drift, beta] = SETS[k], trend = Math.exp(drift * day), cur = s.idx[k] || 1;
      const g = (HC.rng.f() + HC.rng.f() + HC.rng.f() + HC.rng.f() - 2) * 1.73;
      const next = cur * Math.exp(drift + (cf - 0.55) * 0.01 * beta + vol * g - 0.02 * Math.log(cur / trend));
      s.idx[k] = HC.clamp(next, 0.3, 8); const hh = s.hist[k] || (s.hist[k] = []); hh.push(Math.round(s.idx[k] * 1000) / 1000); if (hh.length > 60) hh.shift();
    }
    for (const id in s.hype) { s.hype[id] = 1.1 + (s.hype[id] - 1.1) * 0.985; }
    /* drop announcements */
    for (const d of s.drops) {
      const p = P[d.id]; if (!p) continue; const where = DROPWHERE[d.shopType] || 'select stores', bn = B[p.brand].name;
      if (d.day === day + 1 && d.told < 1) { d.told = 1; HC.news.post({ cat: 'culture', head: 'Drop alert: ' + p.name + ' lands tomorrow', body: bn + ' releases ' + d.qty + ' units through ' + where + ' at ' + HC.money(nice(p.price * cpi())) + '. One per customer.' }); HC.notify({ app: 'shop', title: 'Dropping tomorrow', body: bn + ' — ' + p.name + ' (' + d.qty + ' units, ' + where + ')' }); }
      if (d.day === day && d.told < 2) { d.told = 2; HC.notify({ app: 'shop', title: 'Out now', body: p.name + ' is live at ' + where + '. ' + d.left + ' left.', kind: 'good' }); }
    }
    /* other shoppers exist: live drops thin out overnight, and a release that is gone starts trading above retail */
    for (const d of s.drops) {
      if (d.day < day && d.left > 0 && day < d.day + 3) d.left = Math.floor(d.left * 0.45);
      if ((d.left === 0 || day >= d.day + 3) && d.day <= day && !d.done) { d.done = 1; d.left = 0; if (!s.hype[d.id]) s.hype[d.id] = 1.3 + HC.rng.f() * 0.6; }
    }
    if (day % 7 === 0) genDrops(day / 7);
  });
  cat.fmtCond = (c) => (c == null ? 'New' : c >= 90 ? 'Mint' : c >= 75 ? 'Excellent' : c >= 55 ? 'Good' : c >= 35 ? 'Worn' : 'Rough');
})();
