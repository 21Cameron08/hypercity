/* HYPERCITY — catalog core: brand table, product builder, lookup API.
   Load order: catalog_core -> catalog_wear -> catalog_food -> catalog_home -> catalog_misc -> catalog (shops) -> art/items.
   Adding content is one line: see the W / F / E / add helpers on HC.catalogBuild. */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, px = HC.px;
  const B = (D.brands = {});
  const P = (D.products = {});

  /* named colourways shared by every family */
  const COL = {
    black: '#22202a', white: '#f1ede4', grey: '#8d8d96', charcoal: '#3c3b46', ash: '#b9b7b4', silver: '#c9d0d8', stone: '#b0a898',
    navy: '#22305a', blue: '#3f74c9', sky: '#73b7e6', cobalt: '#2a52c4', denim: '#4a6a9a', indigo: '#2c3a6e', ice: '#cfe6f2',
    red: '#d1423f', burgundy: '#7a2436', crimson: '#b0202c', coral: '#ef7a68', orange: '#e2803a', rust: '#a8512e', amber: '#f0b443',
    yellow: '#f6d960', mustard: '#c99a2e', gold: '#e8b830', cream: '#f3e3b3', tan: '#d2b48a', camel: '#b98a52', khaki: '#b8a878', sand: '#dcc591',
    brown: '#6b4a34', espresso: '#3e2a20', walnut: '#7a5232', oak: '#b88a54', birch: '#dcc49a', mahogany: '#6e2f22', ebony: '#2a2422',
    green: '#4f9a52', olive: '#6b7040', forest: '#2f6b47', sage: '#9db08a', lime: '#a8d45a', teal: '#2f9c95', mint: '#8ed6b8', emerald: '#1f8a5a',
    purple: '#7a4fb8', plum: '#5a2a5e', lilac: '#b9a0e0', violet: '#a073e0', pink: '#e56aa8', rose: '#f0a0b4', blush: '#f2c4c0', magenta: '#d43d8f',
    neonpink: '#ff4fa3', neoncyan: '#3ff0ff', neonlime: '#b6ff3d', neonviolet: '#b05cff', rosegold: '#e0a48a', platinum: '#dfe6ea', steel: '#6d7a8c',
    diamond: '#d8f4ff', ruby: '#d0204a', sapphire: '#2848c8', jade: '#3fa87a', onyx: '#18161c', pearl: '#f4f0e8', copper: '#c0703a', bronze: '#9a6a34',
    chrome: '#b8c4d0', graphite: '#4a4c58', bone: '#e3d9c6', wine: '#5e1a2e', peach: '#f4b48a', aqua: '#4fd4e0', slate: '#56607a', terracotta: '#c4683e'
  };
  const cap = (s) => s.replace(/(^|[\s_])([a-z])/g, (m, a, b) => (a ? ' ' : '') + b.toUpperCase());
  const hexOf = (k) => (k[0] === '#' ? k : COL[k] || '#888888');
  const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  /* tidy retail prices */
  function nice(n) {
    if (n < 20) { const f = Math.floor(n), r = n - f; return f + (r < 0.25 ? (f > 0 ? -0.01 : 0.49) : r < 0.75 ? 0.49 : 0.99); }
    if (n < 200) return Math.round(n);
    if (n < 2000) return Math.round(n / 5) * 5;
    if (n < 20000) return Math.round(n / 50) * 50;
    if (n < 200000) return Math.round(n / 500) * 500;
    return Math.round(n / 5000) * 5000;
  }

  function brand(id, name, tier, cats, color, blurb) { B[id] = { id, name, tier, cats: cats.split(','), color, blurb }; }

  const RESALE = { clothing: 0.25, shoes: 0.3, accessory: 0.3, watch: 0.5, jewelry: 0.55, food: 0, drink: 0, grocery: 0, electronics: 0.4, furniture: 0.35, decor: 0.4, appliance: 0.3,
    collectible: 0.85, weapon: 0.5, ammo: 0.3, armor: 0.4, tool: 0.3, book: 0.2, gift: 0.1, health: 0, contraband: 0.7 };
  const STACK = { food: 1, drink: 1, grocery: 1, ammo: 1, health: 1, contraband: 1, gift: 1 };
  const NOPRES = { food: 1, drink: 1, grocery: 1, ammo: 1, health: 1, tool: 1, book: 1, contraband: 1 };
  const OPT = ['wear', 'eat', 'furn', 'weapon', 'armor', 'ammo', 'use', 'collect', 'limited', 'contraband', 'season', 'year', 'cook', 'gift'];

  /* add({name, brand, cat, sub, price, k, c, c2, shelf, ...}) -> product */
  function add(o) {
    const b = B[o.brand]; if (!b) throw new Error('catalog: unknown brand "' + o.brand + '" (' + o.name + ')');
    const id = o.id || slug(o.brand + '_' + o.name);
    if (P[id]) throw new Error('catalog: duplicate id ' + id);
    const tier = o.tier || b.tier, price = o.price, j = (HC.strHash(id) % 11) - 5;
    const c = hexOf(o.c || b.color || 'grey');
    const p = {
      id, name: o.name, brand: o.brand, cat: o.cat, sub: o.sub || o.cat, price, tier,
      quality: o.quality != null ? o.quality : HC.clamp(18 + tier * 15 + j, 1, 100),
      rarity: o.rarity || (o.limited ? (tier >= 4 ? 'epic' : 'rare') : tier >= 5 ? 'rare' : tier >= 4 ? 'uncommon' : 'common'),
      prestige: o.prestige != null ? o.prestige : NOPRES[o.cat] ? 0 : HC.clamp(Math.round(tier * 11 + Math.log10(Math.max(1, price)) * 9 - 12 + (o.limited ? 8 : 0)), 0, 100),
      resale: o.resale != null ? o.resale : Math.min(0.95, (RESALE[o.cat] || 0.3) + (tier >= 5 ? 0.15 : tier >= 4 ? 0.07 : 0) + (o.limited ? 0.2 : 0)),
      desc: o.desc || '', icon: { k: o.k || 'crate', c, c2: hexOf(o.c2 || px.shade(c, -0.3)) },
      shelf: o.shelf || o.sub || o.cat, stack: o.stack != null ? !!o.stack : !!STACK[o.cat], tags: o.tags ? o.tags.slice() : []
    };
    for (const k of OPT) if (o[k] != null) p[k] = o[k];
    if (p.season) p.tags.push(p.season);
    if (p.limited) p.tags.push('limited');
    P[id] = p; byCatIdx = null;
    return p;
  }

  /* parse a colourway token: 'navy' | 'black/white' | 'Harbour_Fog=stone/teal' ; suffixes '@1.5' price multiplier, '!' limited */
  function way(tok) {
    let lim = false, mul = 1;
    if (tok.endsWith('!')) { lim = true; tok = tok.slice(0, -1); }
    const at = tok.indexOf('@'); if (at >= 0) { mul = parseFloat(tok.slice(at + 1)); tok = tok.slice(0, at); }
    let label = null; const eq = tok.indexOf('='); if (eq >= 0) { label = tok.slice(0, eq).replace(/_/g, ' '); tok = tok.slice(eq + 1); }
    const [a, b2] = tok.split('/');
    if (!label) label = cap(a) + (b2 ? ' / ' + cap(b2) : '');
    return { label, c: hexOf(a), c2: b2 ? hexOf(b2) : null, mul, lim };
  }
  const ways = (s) => (Array.isArray(s) ? s : String(s).split(/\s+/).filter(Boolean)).map(way);

  /* ---- wearables: W(brand, name, slot, style, price, 'black white navy', {extra}) ---- */
  const WCAT = { top: 'clothing', outer: 'clothing', bottom: 'clothing', hat: 'clothing', shoes: 'shoes', eyes: 'accessory', bag: 'accessory', watch: 'watch', neck: 'jewelry', ring: 'jewelry', wrist: 'jewelry', ears: 'jewelry' };
  const WSHELF = { top: 'tops', outer: 'outerwear', bottom: 'bottoms', hat: 'headwear', shoes: 'shoes', eyes: 'eyewear', bag: 'bags', watch: 'watches', neck: 'jewelry', ring: 'jewelry', wrist: 'jewelry', ears: 'jewelry' };
  const WICON = { tee: 'tee', shirt: 'shirt', polo: 'shirt', tank: 'tank', sweater: 'sweater', blouse: 'shirt', dress: 'dress', hoodie: 'hoodie', jacket: 'jacket', bomber: 'jacket', blazer: 'suit', coat: 'coat', puffer: 'jacket', suit: 'suit', vest: 'vest',
    jeans: 'pants', slacks: 'pants', shorts: 'shorts', skirt: 'skirt', sweats: 'pants', cargo: 'pants', sneaker: 'sneaker', boot: 'boot', sandal: 'sandal', cap: 'cap', beanie: 'beanie', fedora: 'fedora', bucket: 'bucket',
    shades: 'shades', specs: 'specs', backpack: 'backpack', tote: 'bag', messenger: 'bag' };
  const SLOTICON = { watch: 'watch', neck: 'chain', ring: 'ring', wrist: 'bracelet', ears: 'earrings' };
  function W(brandId, name, slot, s, price, colors, x) {
    x = x || {}; const out = [];
    const list = ways(colors);
    for (const v of list) {
      const wear = { slot, c: v.c }; if (s) wear.s = s; if (v.c2) wear.c2 = v.c2;
      out.push(add(Object.assign({}, x, {
        name: list.length > 1 || x.suffix ? name + ' (' + v.label + ')' : name, brand: brandId, cat: x.cat || WCAT[slot], sub: x.sub || s || slot,
        price: nice(price * v.mul), k: x.k || (slot === 'shoes' && s === 'dress' ? 'dressshoe' : WICON[s] || SLOTICON[slot] || 'tee'), c: v.c, c2: v.c2, shelf: x.shelf || WSHELF[slot],
        wear, limited: x.limited || v.lim || undefined, suffix: undefined
      })));
    }
    return out;
  }

  /* ---- food & drink: E(brand, name, cat, sub, price, icon, colour, [hunger, energy, fun, health, stress, hygiene], mins, {extra}) ---- */
  function E(brandId, name, cat, sub, price, k, c, fx, mins, x) {
    const eat = { hunger: fx[0] || 0, energy: fx[1] || 0, fun: fx[2] || 0, health: fx[3] || 0, stress: fx[4] || 0, hygiene: fx[5] || 0, mins: mins == null ? 10 : mins };
    const [c1, c2] = String(c).split('/');
    return add(Object.assign({ name, brand: brandId, cat, sub, price, k, c: c1, c2, eat }, x || {}));
  }

  /* ---- furniture: F(brand, name, kind, price, 'oak walnut', {func, comfort, fun, v, cat, sub, shelf, desc}) ---- */
  const FK = {
    bed_single: ['beds', 'bed', 'bed'], bed_double: ['beds', 'bed', 'bed'], bed_king: ['beds', 'bed', 'bed'], mattress: ['beds', 'bed', 'bed'], futon: ['beds', 'sofa', 'bed'],
    nightstand: ['storage', 'shelf', null], wardrobe: ['storage', 'wardrobe', 'wardrobe'], dresser: ['storage', 'shelf', 'wardrobe'], bookshelf: ['storage', 'shelf', 'books'], shelf_wall: ['storage', 'shelf', 'display'], safe: ['storage', 'safe', 'safe'], box_pile: ['storage', 'crate', null],
    sofa: ['seating', 'sofa', 'seat'], sofa_l: ['seating', 'sofa', 'seat'], armchair: ['seating', 'chair', 'seat'], chair: ['seating', 'chair', 'seat'], stool: ['seating', 'chair', 'seat'], bench: ['seating', 'chair', 'seat'], bean_bag: ['seating', 'chair', 'seat'], office_chair: ['seating', 'chair', 'seat'],
    table_small: ['tables', 'table', null], table_coffee: ['tables', 'table', null], table_dining: ['tables', 'table', null], table_long: ['tables', 'table', null], crate_table: ['tables', 'crate', null], desk: ['tables', 'desk', null],
    pc_desk: ['entertainment', 'desktop', 'pc'], gaming_rig: ['entertainment', 'desktop', 'pc'], tv_small: ['entertainment', 'tv', 'tv'], tv: ['entertainment', 'tv', 'tv'], tv_wall: ['entertainment', 'tv', 'tv'], home_theater: ['entertainment', 'tv', 'tv'],
    console: ['entertainment', 'console', 'console'], speaker: ['entertainment', 'speaker', 'music'], stereo: ['entertainment', 'speaker', 'music'], arcade_cabinet: ['entertainment', 'arcade', 'game'], pool_table: ['entertainment', 'pooltable', 'game'], pinball: ['entertainment', 'arcade', 'game'], jukebox: ['entertainment', 'arcade', 'music'],
    fridge: ['kitchen', 'fridge', 'fridge'], stove: ['kitchen', 'stove', 'stove'], kitchen_counter: ['kitchen', 'table', null], sink: ['kitchen', 'bath', 'wash'], microwave: ['kitchen', 'microwave', 'stove'], coffee_maker: ['kitchen', 'coffee', 'coffee'], bar_cart: ['kitchen', 'wine', 'relax'], wine_rack: ['kitchen', 'wine', null],
    washer: ['bath', 'washer', 'wash'], toilet: ['bath', 'bath', null], shower: ['bath', 'bath', 'wash'], bathtub: ['bath', 'bath', 'wash'], hot_tub: ['bath', 'bath', 'relax'],
    lamp_floor: ['lighting', 'lamp', null], lamp_table: ['lighting', 'lamp', null], neon_sign: ['lighting', 'neon', null],
    rug: ['decor', 'rug', null], plant_small: ['decor', 'plant', null], plant_tall: ['decor', 'plant', null], poster: ['decor', 'poster', null], mirror: ['decor', 'mirror', null], clock: ['decor', 'clock', null], aquarium: ['decor', 'aquarium', 'relax'], fireplace: ['decor', 'fireplace', 'relax'], fountain_indoor: ['decor', 'fountain', 'relax'],
    painting: ['art', 'painting', null], painting_large: ['art', 'painting', null], sculpture: ['art', 'sculpture', null], statue: ['art', 'sculpture', null],
    display_case: ['display', 'shelf', 'display'], pedestal: ['display', 'sculpture', 'display'], trophy_shelf: ['display', 'trophy', 'display'], sneaker_wall: ['display', 'sneaker', 'display'],
    piano: ['music', 'piano', 'instrument'], guitar_stand: ['music', 'guitar', 'instrument'],
    treadmill: ['fitness', 'weights', 'gym'], weight_bench: ['fitness', 'weights', 'gym'], punching_bag: ['fitness', 'weights', 'gym'], yoga_mat: ['fitness', 'rug', 'gym']
  };
  const FCAT = { art: 'decor', decor: 'decor', lighting: 'furniture', display: 'furniture', kitchen: 'appliance', bath: 'appliance', entertainment: 'electronics', music: 'furniture', fitness: 'furniture' };
  const COMFY = { bed_single: 6, bed_double: 8, bed_king: 10, mattress: 3, futon: 4, sofa: 6, sofa_l: 8, armchair: 6, chair: 2, stool: 1, bench: 2, bean_bag: 4, office_chair: 4, hot_tub: 10, bathtub: 6 };
  const FUN = { tv_small: 4, tv: 7, tv_wall: 9, home_theater: 14, console: 10, pc_desk: 7, gaming_rig: 13, speaker: 3, stereo: 6, arcade_cabinet: 10, pool_table: 10, pinball: 9, jukebox: 7, piano: 8, guitar_stand: 6, aquarium: 4, fireplace: 4, hot_tub: 8, fountain_indoor: 3 };
  function F(brandId, name, kind, price, colors, x) {
    x = x || {}; const out = [], fk = FK[kind]; if (!fk) throw new Error('catalog: unknown furniture kind ' + kind);
    const tier = x.tier || B[brandId].tier, list = ways(colors);
    list.forEach((v, i) => {
      const furn = { kind, c: v.c, c2: v.c2 || px.shade(v.c, -0.3), tier, v: x.v != null ? x.v : i, func: x.func !== undefined ? x.func : fk[2],
        comfort: x.comfort != null ? x.comfort : Math.round((COMFY[kind] || 0) * (0.5 + tier * 0.25)), fun: x.fun != null ? x.fun : Math.round((FUN[kind] || 0) * (0.5 + tier * 0.2)) };
      out.push(add(Object.assign({}, x, {
        name: list.length > 1 ? name + ' (' + v.label + ')' : name, brand: brandId, cat: x.cat || FCAT[fk[0]] || 'furniture', sub: x.sub || kind, price: nice(price * v.mul),
        k: x.k || fk[1], c: v.c, c2: v.c2, shelf: x.shelf || fk[0], furn, limited: x.limited || v.lim || undefined, func: undefined, comfort: undefined, fun: undefined, v: undefined
      })));
    });
    return out;
  }

  HC.catalogBuild = { brand, add, W, E, F, COL, hexOf, nice, slug, ways, FK };

  /* ---------- lookup API ---------- */
  let byCatIdx = null;
  const RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  const RARCOL = { common: '#c9c3d6', uncommon: '#6fdc8c', rare: '#5cb8ff', epic: '#c58cff', legendary: '#ffb52e' };
  const cat = (HC.catalog = HC.catalog || {});
  cat.get = (id) => P[id] || null;
  cat.brand = (id) => B[id] || null;
  cat.brandName = (pid) => { const p = P[pid]; return p && B[p.brand] ? B[p.brand].name : ''; };
  cat.rarities = RAR;
  cat.rarityColor = (r) => RARCOL[r] || RARCOL.common;
  cat.rarityRank = (r) => Math.max(0, RAR.indexOf(r));
  cat.byCat = function (c) {
    if (!byCatIdx) { byCatIdx = {}; for (const id in P) { const p = P[id]; (byCatIdx[p.cat] || (byCatIdx[p.cat] = [])).push(p); } }
    return byCatIdx[c] || [];
  };
  cat.all = () => Object.values(P);
  /* search('aero', {cat, sub, brand, minPrice, maxPrice, rarity, tag, limit}) -> products sorted by relevance then price */
  cat.search = function (q, f) {
    f = f || {}; q = (q || '').toLowerCase().trim(); const words = q ? q.split(/\s+/) : [];
    const src = f.cat ? cat.byCat(f.cat) : Object.values(P), out = [];
    for (const p of src) {
      if (f.sub && p.sub !== f.sub) continue; if (f.brand && p.brand !== f.brand) continue;
      if (f.minPrice != null && p.price < f.minPrice) continue; if (f.maxPrice != null && p.price > f.maxPrice) continue;
      if (f.rarity && p.rarity !== f.rarity) continue; if (f.tag && p.tags.indexOf(f.tag) < 0) continue;
      if (f.legal && (p.contraband || (p.weapon && !p.weapon.legal))) continue;
      let sc = 1;
      if (words.length) {
        const hay = (p.name + ' ' + (B[p.brand] ? B[p.brand].name : '') + ' ' + p.cat + ' ' + p.sub + ' ' + p.tags.join(' ')).toLowerCase(); sc = 0;
        for (const w of words) { const i = hay.indexOf(w); if (i < 0) { sc = 0; break; } sc += i === 0 ? 3 : 1; }
        if (!sc) continue;
      }
      out.push([sc, p]);
    }
    out.sort((a, b) => b[0] - a[0] || a[1].price - b[1].price);
    return out.slice(0, f.limit || 200).map((x) => x[1]);
  };
  cat.count = () => Object.keys(P).length;

  /* ---------- brands ---------- */
  /* fashion */
  brand('basix', 'Basix', 1, 'clothing,shoes', '#8d8d96', 'Plain everything, sold by the stack. Nobody notices it, which is the idea.');
  brand('pennywise', 'Pennywise', 1, 'clothing,grocery,food,homegoods', '#e2803a', 'The orange-tag house brand of Pennywise Stores. It will do.');
  brand('dunmore', 'Dunmore Menswear', 2, 'clothing,shoes', '#3c3b46', 'Two suits for the price of one since 1962. The interview-day standby.');
  brand('halfpipe', 'Halfpipe', 2, 'clothing,shoes', '#2f9c95', 'Skate-shop staples born behind the Rustwater rail yard.');
  brand('stride', 'Stride', 3, 'shoes,clothing', '#d1423f', 'Port Verity\'s running-shoe giant. The Aero line starts fights in queues.');
  brand('volt', 'Volt Athletics', 3, 'shoes,clothing', '#b6ff3d', 'Louder, cheaper and permanently second to Stride — and furious about it.');
  brand('krsh', 'KRSH', 3, 'clothing', '#ff4fa3', 'Streetwear with a waiting list. Pronounced "crush", never explained.');
  brand('nightshift', 'Nightshift Supply', 3, 'clothing', '#2c3a6e', 'Workwear cuts in midnight colours for people who clock in after dark.');
  brand('ironside', 'Ironside Workwear', 2, 'clothing,shoes', '#a8512e', 'Canvas, rivets and steel toes. Outfits half of Rustwater.');
  brand('lark', 'Lark & Finch', 3, 'clothing', '#9db08a', 'Easy linens and wrap dresses from a Strand boutique that grew up.');
  brand('harbor', 'Harbor & Thread', 3, 'clothing,shoes', '#22305a', 'The good-job uniform: oxford shirts, selvedge denim, a sensible peacoat.');
  brand('northpeak', 'Northpeak', 3, 'clothing', '#2f6b47', 'Technical outerwear worn mostly on the commute.');
  brand('roadhouse', 'Roadhouse Leather', 3, 'clothing,shoes', '#3e2a20', 'Heavy hides cut for bikers and people who want to look like bikers.');
  brand('castellane', 'Castellane', 4, 'clothing,shoes,accessory', '#b98a52', 'Quiet premium tailoring. If the label shows, you are wearing it wrong.');
  brand('orsini', 'Orsini', 5, 'clothing,shoes,accessory', '#7a2436', 'Milanese silk, shearling and swagger. Loud money\'s favourite.');
  brand('aurelle', 'Maison Aurelle', 5, 'clothing,accessory,gift', '#e8b830', 'The couture house on Aurelia Heights. A coat costs more than a used car.');
  brand('sable', 'Sable & Crown', 5, 'clothing,shoes,accessory', '#18161c', 'Bespoke tailors to the Crown Exchange since the trading floor opened.');
  brand('tsubame', 'Tsubame Textile', 3, 'clothing', '#2c3a6e', 'Indigo-dyed workwear imported by the bolt and sewn in Tradewinds.');
  brand('marisol', 'Casa Marisol', 2, 'clothing', '#ef7a68', 'Hand-embroidered cottons from a family stall that became a shop.');
  brand('oduya', 'Oduya Prints', 3, 'clothing', '#e2803a', 'Bold wax-print shirts and wraps. You hear them before you see them.');
  brand('silkroad', 'Silk Road Atelier', 4, 'clothing', '#1f8a5a', 'Brocade jackets and silk tailoring, made to order above the tea house.');
  brand('gulls', 'Verity Gulls', 2, 'clothing,collectible,weapon', '#2a52c4', 'Official merchandise of the city\'s long-suffering ball club.');
  brand('lookout', 'Lookout Optics', 2, 'accessory', '#4a4c58', 'Drugstore shades that survive being sat on.');
  brand('vesper', 'Vesper Eyewear', 4, 'accessory', '#5a2a5e', 'Acetate frames hand-polished for people who are photographed often.');
  brand('packrat', 'Packrat', 2, 'accessory', '#6b7040', 'Bags with too many pockets, guaranteed for life.');
  /* watches + jewellery */
  brand('tikr', 'Tikr', 1, 'watch', '#3ff0ff', 'Plastic digital watches. Indestructible, unfashionable, weirdly collectible.');
  brand('marlowe', 'Marlowe', 4, 'watch', '#22305a', 'Honest mechanical watches from a Saltgate workshop. The first "real" watch.');
  brand('vantier', 'Vantier & Fils', 5, 'watch,jewelry', '#e8b830', 'Watchmakers and jewellers since 1889. Prices on request, if you must.');
  brand('glint', 'Glint', 1, 'jewelry', '#f0a0b4', 'Mall-kiosk sparkle. Turns your finger green by Friday.');
  brand('saltsilver', 'Saltgate Silver', 3, 'jewelry', '#c9d0d8', 'Sterling hammered by hand in a former cannery.');
  brand('icehouse', 'ICEHOUSE', 4, 'jewelry', '#d8f4ff', 'Custom chains for rappers, athletes and lottery winners.');
  brand('delacroix', 'Delacroix & Daughters', 4, 'jewelry', '#e0a48a', 'Three generations of fine jewellers on Exchange Row.');
  /* tech */
  brand('pingo', 'Pingo', 4, 'electronics,watch', '#7a4fd0', 'Phones, tablets and the OS half the city scrolls on.');
  brand('helixr', 'Helixr', 4, 'electronics', '#3f74c9', 'Laptops and towers for people who read spec sheets for fun.');
  brand('arcadia', 'Arcadia', 3, 'electronics,collectible', '#ff4fa3', 'Makers of the Vex console and thirty years of coin-op legends.');
  brand('boomr', 'Boomr', 3, 'electronics', '#e2803a', 'Audio with the bass turned up. Subtle is not in the catalogue.');
  brand('lumenix', 'Lumenix', 3, 'electronics', '#4fd4e0', 'Screens. Every size, every wall.');
  brand('okto', 'Okto', 4, 'electronics', '#22202a', 'Cameras with eight-bladed shutters and a devoted cult.');
  brand('kwik', 'Kwikcell', 1, 'electronics', '#a8d45a', 'Prepaid phones and chargers that mostly work.');
  brand('tandem', 'Tandem', 2, 'electronics', '#8d8d96', 'Budget laptops and televisions. Perfectly adequate.');
  /* home */
  brand('flatpak', 'Flatpak', 1, 'furniture,decor', '#f6d960', 'Flat boxes, one allen key, four leftover screws.');
  brand('hearthside', 'Hearthside', 2, 'furniture,decor', '#a8512e', 'Soft, sturdy and slightly dated. Your aunt\'s whole house.');
  brand('nordhaus', 'Nordhaus', 3, 'furniture,decor', '#b88a54', 'Clean lines in real wood. The grown-up apartment starter kit.');
  brand('brume', 'Atelier Brume', 5, 'furniture,decor', '#5a2a5e', 'Furniture as sculpture. Sold by appointment in a room with no price tags.');
  brand('copperline', 'Copperline', 3, 'appliance', '#c0703a', 'Appliances built in Rustwater that outlive their owners.');
  brand('glacio', 'Glacio', 4, 'appliance', '#cfe6f2', 'Professional-grade kitchens for people who order in.');
  brand('dozy', 'Dozy', 2, 'furniture', '#b9a0e0', 'Mattresses in a box. Ninety-night trial, zero salesmen.');
  brand('loomhouse', 'Loomhouse', 3, 'decor', '#c4683e', 'Rugs woven in Tradewinds by the same four families since the fifties.');
  brand('verdant', 'Verdant Nursery', 2, 'decor', '#4f9a52', 'Houseplants raised in the old Saltgate greenhouses.');
  brand('filament', 'Filament', 3, 'furniture,decor', '#f0b443', 'Lighting studio obsessed with warm bulbs and neon tubes.');
  brand('ironpress', 'Ironpress Fitness', 3, 'furniture', '#d1423f', 'Gym-grade steel for spare rooms and garages.');
  brand('halloran', 'Halloran Billiards', 4, 'furniture', '#2f6b47', 'Slate tables levelled by a man who has done nothing else for 40 years.');
  brand('steinmark', 'Steinmark', 5, 'furniture', '#18161c', 'Concert pianos. Each one takes eleven months and one apprentice\'s sanity.');
  brand('stronghold', 'Stronghold Safe Co.', 3, 'furniture', '#4a4c58', 'Safes, vaults and the quiet confidence of half-inch steel.');
  /* food + drink */
  brand('bunbaron', 'Bun Baron', 2, 'food,drink', '#e8b830', 'Burgers by the million under a paper crown.');
  brand('drip', 'Drip Theory', 3, 'drink,food', '#6b4a34', 'Third-wave coffee that started in a Saltgate garage.');
  brand('freshway', 'FreshWay', 2, 'grocery,food,drink', '#4f9a52', 'The green-awning supermarket\'s own label.');
  brand('zap', 'Zap! Energy', 2, 'drink', '#b6ff3d', 'Electric-green cans for double shifts and bad decisions.');
  brand('saltbrew', 'Saltgate Brewing', 3, 'drink', '#c99a2e', 'Lagers and ales from the old No. 4 cannery.');
  brand('verityfarms', 'Verity Farms', 2, 'grocery', '#6fb84f', 'Produce co-op from the valley behind the hills.');
  brand('crumbworks', 'Crumbworks', 2, 'food,grocery', '#d2b48a', 'Commercial bakery. Every corner shop gets the 5 a.m. van.');
  brand('fizzl', 'Fizzl', 1, 'drink', '#d1423f', 'Soda in colours that do not occur in nature.');
  brand('baywater', 'Baywater', 2, 'drink', '#73b7e6', 'Bottled water. Not from the bay, they stress.');
  brand('krinkles', 'Krinkles', 1, 'food', '#f0b443', 'Chips, puffs and things dusted with orange.');
  brand('dulcet', 'Dulcet', 3, 'food,gift', '#6e2f22', 'Chocolatier on Exchange Row. The apology gift of record.');
  brand('oldcannery', 'Old Cannery', 2, 'grocery', '#b0202c', 'Tinned fish and beans under the last surviving cannery label.');
  brand('nonnavera', 'Nonna Vera', 2, 'grocery', '#d1423f', 'Pasta and sauces. Nonna is a trademark; the recipe is real.');
  brand('twpantry', 'Tradewinds Pantry', 2, 'grocery', '#e2a03a', 'Imported staples from forty kitchens, one aisle each.');
  brand('miravel', 'Château Miravel', 5, 'drink', '#5e1a2e', 'Valley estate whose reserve bottles are bought to be looked at.');
  brand('harrow', 'Harrow & Pike', 4, 'drink', '#a8512e', 'Whisky aged in the salt air of Pier 9.');
  brand('local', 'Local Kitchen', 2, 'food,drink', '#e2803a', 'Cooked to order by somebody whose name is over the door.');
  brand('chefstable', 'Chef\'s Table', 5, 'food,drink', '#18161c', 'Tasting-menu cooking. The portions are small on purpose.');
  /* collectibles */
  brand('monstrum', 'Monstrum TCG', 2, 'collectible', '#7a4fb8', 'The creature card game that ate a generation\'s allowance.');
  brand('bayline', 'Bayline Cards', 2, 'collectible', '#2a52c4', 'Verity Gulls trading cards, printed every season since 1958.');
  brand('gloomie', 'Gloomie', 3, 'collectible', '#b9a0e0', 'Sad little vinyl monsters in blind boxes. Adults fight over them.');
  brand('veritymint', 'Port Verity Mint', 3, 'collectible', '#e8b830', 'Commemorative coinage and the occasional famous mistake.');
  brand('starlight', 'Starlight Pictures', 3, 'collectible', '#f6d960', 'Screen-used props and posters from the studio vault.');
  brand('fineart', 'Verity Fine Art', 4, 'decor,collectible', '#f1ede4', 'Works by Port Verity artists, catalogued and authenticated.');
  /* weapons + tools */
  brand('hartwell', 'Hartwell Arms', 3, 'weapon', '#4a4c58', 'Service pistols and carbines. Standard issue for VPD.');
  brand('brandt', 'Brandt & Koenig', 4, 'weapon', '#22202a', 'Precision firearms machined to tolerances nobody needs.');
  brand('corvo', 'Corvo', 2, 'weapon', '#6d7a8c', 'Compact, cheap and everywhere.');
  brand('stryga', 'Stryga Arsenal', 2, 'weapon', '#6b7040', 'Cold-war surplus that arrives in unmarked crates.');
  brand('lancaster', 'Lancaster Repeating', 3, 'weapon', '#7a5232', 'Walnut-and-steel long guns since the harbour guard days.');
  brand('corvid', 'Corvid Blade Co.', 2, 'weapon,tool', '#22202a', 'Knives and edged tools from a Rustwater forge.');
  brand('aegis', 'Aegis Defense', 3, 'armor', '#3c3b46', 'Soft armour and plate carriers.');
  brand('gripwell', 'Gripwell', 2, 'tool', '#e2803a', 'Hardware-store tools with orange handles.');
  brand('torq', 'Torq Pro', 3, 'tool', '#d1423f', 'What the mechanics actually buy.');
  /* books, care, gifts, grey market */
  brand('ledgerpress', 'Ledger Press', 2, 'book', '#2c3a6e', 'Manuals and business titles from the people behind The Verity Ledger.');
  brand('lanternbooks', 'Lantern Books', 2, 'book', '#c4683e', 'Paperback fiction and how-to guides, printed in Tradewinds.');
  brand('meridia', 'Meridia Care', 2, 'health', '#2f9c95', 'Pharmacy brand of Meridia Health.');
  brand('baie', 'Fleur de Baie', 3, 'gift', '#f0a0b4', 'Florist and perfumer on The Strand.');
  brand('nolabel', 'No Label', 1, 'contraband', '#3c3b46', 'It fell off a boat.');
})();
