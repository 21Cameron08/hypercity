/* HYPERCITY — the map of Port Verity as data.
   A street grid (10 avenues x 7 streets), 54 blocks, and every building in them.
   world/city.js turns this into tiles, collision, doors, props and the road graph.

   Geometry (tiles):
     avenue corridor (N-S), 4 wide:  [walk][lane south][lane north][walk]
     street corridor (E-W), 6 tall:  [walk][walk][parking][lane west][lane east][walk]
   Every building faces SOUTH onto the 2-tile sidewalk of the street below its block.            */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;

  const colW = [26, 26, 28, 28, 26, 26, 24, 24, 26, 28];   // columns 7-8 are the east side, column 9 is The Yards (both added later; see CORE)
  const CORE = 7;                                       // columns of the original city: residents of these are generated first, so they never change
  const rowH = [12, 11, 9, 9, 9, 9];
  const VX = [3]; for (let i = 0; i < colW.length; i++) VX.push(VX[i] + 4 + colW[i]);          // avenue left edges
  const HY = [2]; for (let r = 0; r < rowH.length; r++) HY.push(HY[r] + 6 + rowH[r]);          // street top edges
  const W = VX[VX.length - 1] + 4 + 3;
  const SHORE = HY[HY.length - 1] + 6;      // first boardwalk row
  const H = SHORE + 4 + 4 + 11;             // boardwalk 4, beach 4, water 11

  D.grid = {
    W, H, VX, HY, colW, rowH, SHORE, coreCols: CORE, coreW: VX[CORE] + 4 + 3,
    eastW: VX[9] + 4 + 3,                 // width of the map before The Yards was added: residents of the east side are generated inside it
    yardsX: VX[9] + 4,                    // first tile column of The Yards
    avenues: ['Westerly Ave', 'Hawthorne Ave', 'Pilchard Ave', 'Mercer Ave', 'Bellwether Ave', 'Tradewinds Ave', 'Lantern Ave', 'Bayview Ave', 'Orchard Ave', 'Millbrook Rd', 'Gantry Rd'],
    streets: ['Ridgeline Dr', 'Crown St', 'Founders St', 'Canal St', 'Lumen St', 'Foundry St', 'Strand Dr'],
    /* district of each block [row][col] */
    districts: [
      ['hills', 'hills', 'hills', 'downtown', 'downtown', 'downtown', 'intl', 'intl', 'suburb', 'yards'],
      ['hills', 'hills', 'downtown', 'downtown', 'downtown', 'intl', 'intl', 'intl', 'suburb', 'yards'],
      ['oldtown', 'oldtown', 'downtown', 'downtown', 'ent', 'intl', 'intl', 'intl', 'suburb', 'yards'],
      ['oldtown', 'oldtown', 'oldtown', 'ent', 'ent', 'ent', 'intl', 'suburb', 'suburb', 'yards'],
      ['industrial', 'industrial', 'oldtown', 'ent', 'ent', 'waterfront', 'waterfront', 'waterfront', 'suburb', 'yards'],
      ['industrial', 'industrial', 'industrial', 'waterfront', 'waterfront', 'waterfront', 'waterfront', 'waterfront', 'waterfront', 'yards']
    ],
    /* avenue segments that do not exist: [avenueIndex, blockRow] (merges the two blocks beside it) */
    cutV: [[1, 0], [1, 5]]
  };

  /* ---------- buildings ----------
     B(id, name, kind, w, floors, style, opts)
     kind drives interior + gameplay (see world/interiors.js). opts:
       d depth (default 5) · c wall colour · c2 trim · aw awning colour · sign text · neon colour
       shop: catalog shop type · menu: food menu type · tier 1..5 · hours [open, close] (0,24 = always)
       bank · dealer · jobs:[job ids] · units:[property ids] · floors:[{id,name,kind,...}] for towers        */
  const BL = (D.buildings = {});
  function B(id, name, kind, w, f, style, o) {
    BL[id] = Object.assign({ id, name, kind, w, d: f <= 4 ? 4 : 5, f, style, tier: 2, hours: [8, 20] }, o || {});
  }
  const ALWAYS = [0, 24];

  /* ===== Aurelia Heights ===== */
  B('hawthorne', 'Hawthorne Manor', 'mansion', 12, 3, 'mansion_stone', { d: 6, c: '#8d8778', c2: '#3d4a3a', tier: 5, prop: 'hawthorne' });
  B('solenne', 'Villa Solenne', 'mansion', 13, 2, 'mansion_modern', { d: 6, c: '#ece6da', c2: '#2c3440', tier: 5, prop: 'solenne' });
  B('obsidian', 'The Obsidian', 'mansion', 12, 3, 'mansion_modern', { d: 6, c: '#2b2d38', c2: '#c9a45a', tier: 5, prop: 'obsidian' });
  B('sterling', 'Sterling Estate', 'mansion', 12, 3, 'mansion_classic', { d: 6, c: '#efe9df', c2: '#8a7a55', tier: 5, prop: 'sterling' });
  B('faro', 'Casa del Faro', 'mansion', 11, 2, 'mansion_med', { d: 6, c: '#f0d9b0', c2: '#b5553a', tier: 5, prop: 'faro' });
  B('countryclub', 'Aurelia Country Club', 'countryclub', 16, 2, 'mansion_classic', { d: 6, c: '#f3efe6', c2: '#2f6b47', tier: 5, sign: 'AURELIA C.C.', menu: 'countryclub', hours: [7, 23], jobs: ['server', 'bartender'] });
  B('valenti', 'Valenti & Aldermoor of Aurelia', 'dealer', 9, 2, 'showroom', { c: '#1d1d26', c2: '#d1423f', tier: 5, sign: 'VALENTI', dealer: 'exotic', hours: [10, 19], jobs: ['salesperson'] });
  B('lucien', 'Maison Lucien', 'food', 5, 2, 'luxshop', { c: '#2a2433', c2: '#c9a45a', tier: 5, menu: 'finedining', serve: 'table', hours: [17, 24], sign: 'LUCIEN', jobs: ['chef', 'server'] });
  B('sablecrown', 'Sable & Crown', 'shop', 5, 2, 'luxshop', { c: '#151419', c2: '#e8b830', tier: 5, shop: 'clothing_designer', hours: [10, 19], sign: 'SABLE & CROWN', jobs: ['retail'] });

  /* ===== Crown Exchange ===== */
  B('spireres', 'Spire Residences', 'apt', 8, 12, 'glass', { d: 6, c: '#4d7da3', c2: '#d8e6ee', tier: 5, sign: 'SPIRE RESIDENCES', units: ['spire_12a', 'spire_19c', 'spire_ph'], hours: ALWAYS });
  B('crownplaza', 'One Crown Plaza', 'tower', 9, 14, 'corp', { d: 6, c: '#6f7890', c2: '#c9a45a', tier: 4, sign: 'ONE CROWN PLAZA', hours: [7, 21],
    floors: [{ id: 'brannigan', name: 'Brannigan Pryce Accounting', kind: 'office', jobs: ['accountant'], n: 6 }, { id: 'hargrove', name: 'Hargrove & Lyle LLP', kind: 'office', jobs: ['lawyer'], n: 11, law: true },
      { id: 'northlight', name: 'Northlight Capital', kind: 'office', jobs: ['analyst'], n: 14, fin: true }, { id: 'crownline', name: 'Crownline Staffing', kind: 'jobcenter', n: 2 }] });
  B('aurum', 'Aurum Private Bank', 'bank', 8, 5, 'bankc', { d: 6, c: '#d9d2c2', c2: '#b8922e', tier: 5, bank: 'aurum', sign: 'AURUM', hours: [10, 16], jobs: ['banker'] });
  B('vse', 'Verity Stock Exchange', 'broker', 11, 5, 'bankc', { d: 6, c: '#cfc8ba', c2: '#2c5aa0', tier: 4, sign: 'VERITY STOCK EXCHANGE', hours: [8, 18], jobs: ['broker', 'janitor'] });
  B('helixr', 'Helixr Labs', 'office', 8, 11, 'glass', { d: 6, c: '#3d8f96', c2: '#b6ffe6', tier: 4, sign: 'HELIXR', hours: [8, 20], jobs: ['developer', 'janitor'], corp: 'HLXR' });
  B('drip1', 'Drip Theory Coffee', 'food', 5, 2, 'shopfront', { c: '#3a2e28', c2: '#e2803a', aw: '#e2803a', menu: 'cafe', serve: 'counter', hours: [6, 20], sign: 'DRIP THEORY', jobs: ['barista'], corp: 'DRIP' });
  B('halcyon', 'Halcyon Grand Hotel', 'hotel', 10, 10, 'hotel', { d: 6, c: '#b8a488', c2: '#7a2e3a', tier: 4, sign: 'HALCYON GRAND', hours: ALWAYS, rate: 240, jobs: ['janitor', 'guard'], corp: 'HLCY' });
  B('cormorant', 'Le Cormorant', 'food', 6, 2, 'luxshop', { c: '#1f2a33', c2: '#d8c9a0', tier: 5, menu: 'steakhouse', serve: 'table', hours: [12, 23], sign: 'LE CORMORANT', jobs: ['chef', 'server'] });
  B('crownfit', 'Crown Fitness', 'gym', 7, 3, 'corp', { c: '#3a3f4f', c2: '#ffb52e', tier: 4, sign: 'CROWN FITNESS', hours: [5, 23], fee: 25 });
  B('cityhall', 'Port Verity City Hall', 'cityhall', 11, 3, 'civic', { d: 6, c: '#d6cfbf', c2: '#4f7f6f', tier: 3, sign: 'CITY HALL', hours: [9, 17], dome: true, jobs: ['manager'] });
  B('hospital', 'Verity General Hospital', 'hospital', 12, 6, 'hospital', { d: 6, c: '#e6e9ee', c2: '#d1423f', tier: 3, sign: 'VERITY GENERAL', hours: ALWAYS, jobs: ['doctor', 'janitor'], corp: 'MRDA' });
  B('fvn', 'First Verity National', 'bank', 9, 5, 'bankc', { d: 6, c: '#cdc6b6', c2: '#2c5aa0', tier: 3, bank: 'fvn', sign: 'FIRST VERITY', hours: [9, 17], jobs: ['banker', 'guard'], corp: 'FVNB' });
  B('maison', 'Maison Aurelle', 'shop', 6, 3, 'luxshop', { c: '#f1ece2', c2: '#16121f', tier: 5, shop: 'clothing_designer', hours: [10, 20], sign: 'MAISON AURELLE', jobs: ['retail'], corp: 'MASN' });
  B('vantier', 'Vantier & Fils', 'shop', 5, 3, 'luxshop', { c: '#1c2a26', c2: '#c9a45a', tier: 5, shop: 'watches', hours: [10, 19], sign: 'VANTIER', jobs: ['salesperson'], corp: 'VNTR' });
  B('castellane', 'Castellane', 'shop', 6, 4, 'deco', { c: '#b9ab94', c2: '#22305a', aw: '#22305a', tier: 4, shop: 'clothing_mid', hours: [9, 20], sign: 'CASTELLANE', jobs: ['retail'] });
  B('spiretower', 'Spire Tower', 'tower', 9, 13, 'glass', { d: 6, c: '#35618f', c2: '#9fd0ea', tier: 5, sign: 'SPIRE', hours: [7, 21],
    floors: [{ id: 'spirerealty', name: 'Spire Realty Group', kind: 'realtor', jobs: ['realtor'], n: 3 }, { id: 'spirehq', name: 'Spire Property Trust', kind: 'office', jobs: ['manager', 'executive'], n: 22, exec: true }] });
  B('pingo', 'Pingo Store', 'shop', 7, 2, 'showroom', { c: '#eef1f4', c2: '#7a4fd0', tier: 4, shop: 'electronics', hours: [9, 21], sign: 'PINGO', jobs: ['retail'], corp: 'PNGO' });
  B('bun1', 'Bun Baron', 'food', 6, 1, 'fastfood', { c: '#d1423f', c2: '#f6d960', menu: 'fastfood', serve: 'counter', hours: [6, 24], sign: 'BUN BARON', jobs: ['fastfood'], corp: 'BUNB' });
  B('parking', 'Crown Plaza Parking', 'parking', 9, 4, 'garage', { c: '#7f7e86', c2: '#f0b443', sign: 'PARK', hours: ALWAYS, jobs: ['valet'] });
  B('crownmotors', 'Crown Motors', 'dealer', 10, 2, 'showroom', { c: '#e8eaee', c2: '#2b4a86', tier: 3, sign: 'CROWN MOTORS', dealer: 'new', hours: [9, 19], jobs: ['salesperson'], corp: 'KSTL' });
  B('freshway', 'FreshWay Market', 'shop', 8, 2, 'bigbox', { c: '#e9e4d6', c2: '#4f9a52', aw: '#4f9a52', shop: 'grocery', tier: 3, hours: [6, 23], sign: 'FRESHWAY', jobs: ['cashier', 'stocker'], corp: 'FRSH' });
  B('vpd', 'VPD Central Precinct', 'police', 9, 4, 'civic', { c: '#9aa3b0', c2: '#22305a', sign: 'VERITY POLICE', hours: ALWAYS });
  B('vnn', 'VNN Tower', 'office', 7, 9, 'corp', { c: '#4a4f66', c2: '#ff4444', tier: 3, sign: 'VNN 6', hours: [6, 24], jobs: ['janitor', 'guard'], antenna: true });
  B('giltroom', 'The Gilt Room', 'food', 5, 2, 'luxshop', { c: '#231a22', c2: '#e8b830', tier: 4, menu: 'bar', serve: 'bar', hours: [16, 26], sign: 'THE GILT ROOM', neon: '#ffb52e', jobs: ['bartender'] });
  B('brume', 'Atelier Brume', 'shop', 5, 3, 'luxshop', { c: '#d9d3c7', c2: '#5b4a3a', tier: 5, shop: 'furniture_lux', hours: [10, 19], sign: 'ATELIER BRUME', jobs: ['salesperson'] });

  /* ===== Old Saltgate ===== */
  B('saltarms', 'Saltgate Arms', 'apt', 7, 5, 'tenement', { c: '#93503c', c2: '#e3d9c6', tier: 1, units: ['saltarms_2b', 'saltarms_4d', 'saltarms_5a'], hours: ALWAYS });
  B('okafor', "Okafor's Market", 'shop', 6, 3, 'shopfront', { c: '#a2513d', c2: '#f6d960', aw: '#4f9a52', shop: 'grocery', tier: 1, hours: [7, 22], sign: "OKAFOR'S MARKET", jobs: ['cashier'] });
  B('sals', "Sal's Barber Shop", 'barber', 4, 3, 'shopfront', { c: '#7a3a30', c2: '#f4efe6', aw: '#d1423f', hours: [8, 18], sign: "SAL'S", fee: 18 });
  B('kessler', "Kessler's Pawn", 'shop', 6, 3, 'shopfront', { c: '#6b4a34', c2: '#f0b443', aw: '#2f6b47', shop: 'pawn', hours: [9, 21], sign: 'PAWN', neon: '#ff4444', back: 'fence' });
  B('tidewater', 'Tidewater Credit Union', 'bank', 7, 3, 'brick', { c: '#8a5a44', c2: '#2f8a6a', bank: 'tcu', sign: 'TIDEWATER C.U.', hours: [9, 17], jobs: ['banker'] });
  B('dogeared', 'Dog-Eared Books', 'shop', 5, 3, 'shopfront', { c: '#5d6b4a', c2: '#f3e3b3', aw: '#7a3a30', shop: 'bookstore', hours: [9, 20], sign: 'DOG-EARED BOOKS' });
  B('marchetti', "Marchetti's", 'food', 6, 3, 'shopfront', { c: '#9a4a38', c2: '#f4efe6', aw: '#2f6b47', menu: 'pizzeria', serve: 'table', hours: [11, 23], sign: "MARCHETTI'S", jobs: ['server', 'chef'] });
  B('harrow', 'Harrow Street Walk-up', 'apt', 6, 4, 'tenement', { c: '#7f4a3c', c2: '#cfc4ad', tier: 1, units: ['harrow_share', 'harrow_3f'], hours: ALWAYS });
  B('starlite', 'Starlite Motor Inn', 'motel', 11, 2, 'motel', { c: '#d8c9a0', c2: '#3fb6c2', sign: 'STARLITE', neon: '#3ff0ff', hours: ALWAYS, rate: 45 });
  B('dorys', "Dory's Diner", 'food', 6, 1, 'diner', { c: '#c9d0d8', c2: '#d1423f', menu: 'diner', serve: 'table', hours: [5, 23], sign: "DORY'S DINER", neon: '#ff4fa3', jobs: ['server', 'cook'] });
  B('suds', 'Suds & Duds', 'laundromat', 4, 2, 'shopfront', { c: '#6f8fa8', c2: '#f4efe6', aw: '#3f74c9', hours: [6, 23], sign: 'SUDS & DUDS', fee: 6 });
  B('brassanchor', 'The Brass Anchor', 'food', 6, 3, 'shopfront', { c: '#4a3226', c2: '#e8b830', aw: '#22305a', menu: 'bar', serve: 'bar', hours: [14, 26], sign: 'THE BRASS ANCHOR', neon: '#ffb52e', jobs: ['bartender'] });
  B('thrift', 'Second Chance Thrift', 'shop', 6, 2, 'shopfront', { c: '#8f7a5a', c2: '#e56aa8', aw: '#7a4fb8', shop: 'thrift', hours: [9, 19], sign: 'SECOND CHANCE', jobs: ['retail'] });
  B('fitzroy', "Fitzroy's Liquor", 'shop', 4, 2, 'shopfront', { c: '#5a3a3a', c2: '#f6d960', aw: '#8f2b3a', shop: 'liquor', hours: [10, 24], sign: 'LIQUOR', neon: '#b6ff3d' });
  B('pilchard', 'Pilchard Court', 'apt', 8, 4, 'brownstone', { c: '#6f4a3a', c2: '#d2b48a', tier: 2, units: ['pilchard_1b', 'pilchard_2b'], hours: ALWAYS });
  B('college', 'Verity Community College', 'college', 11, 3, 'civic', { c: '#8f5a44', c2: '#e3d9c6', sign: 'VERITY COMMUNITY COLLEGE', hours: [8, 21] });
  B('library', 'Saltgate Library', 'library', 7, 2, 'civic', { c: '#bcb09a', c2: '#5d6b4a', sign: 'LIBRARY', hours: [9, 20] });
  B('gus', "Gus's Gym", 'gym', 7, 2, 'brick', { c: '#7a3a30', c2: '#16121f', sign: "GUS'S GYM", hours: [6, 22], fee: 8, tier: 1 });
  B('cannery', 'Cannery Lofts', 'apt', 9, 4, 'factory', { c: '#8a4f3c', c2: '#2a2440', tier: 3, units: ['cannery_loft2', 'cannery_loft5'], hours: ALWAYS, sign: 'CANNERY LOFTS' });
  B('hoyt', 'Hoyt Hardware', 'shop', 5, 2, 'shopfront', { c: '#7a6a4a', c2: '#d1423f', aw: '#d1423f', shop: 'hardware', hours: [7, 19], sign: 'HOYT HARDWARE' });
  B('macks', "Mack's Guns & Tackle", 'shop', 5, 2, 'shopfront', { c: '#4f5a44', c2: '#e3d9c6', aw: '#3d4a3a', shop: 'weapons', hours: [9, 19], sign: "MACK'S GUNS" });
  B('cratediggers', 'Crate Diggers Records', 'shop', 4, 2, 'shopfront', { c: '#3a2a4a', c2: '#ff4fa3', aw: '#16121f', shop: 'music', hours: [11, 21], sign: 'RECORDS', neon: '#ff4fa3' });
  B('rosies', "Rosie's Flowers", 'shop', 3, 2, 'shopfront', { c: '#c98a9a', c2: '#f4efe6', aw: '#e56aa8', shop: 'florist', hours: [8, 18], sign: "ROSIE'S" });

  /* ===== The Glow ===== */
  B('cinema', 'Starlight Cinema', 'cinema', 9, 3, 'marquee', { c: '#3a2440', c2: '#f6d960', sign: 'STARLIGHT', neon: '#ffb52e', hours: [11, 26], fee: 14, jobs: ['retail'], corp: 'STRL' });
  B('pixelpalace', 'Pixel Palace', 'arcade', 6, 2, 'neon', { c: '#1f1a3a', c2: '#3ff0ff', sign: 'PIXEL PALACE', neon: '#3ff0ff', hours: [10, 26], corp: 'ARCD' });
  B('cardhouse', 'Cardhouse Collectibles', 'shop', 4, 2, 'shopfront', { c: '#3f4a6a', c2: '#f6d960', aw: '#7a4fb8', shop: 'collectibles', hours: [11, 21], sign: 'CARDHOUSE' });
  B('solesupply', 'Sole Supply', 'shop', 5, 2, 'neon', { c: '#eeeeee', c2: '#ff4444', tier: 4, shop: 'shoes', hours: [11, 21], sign: 'SOLE SUPPLY', neon: '#ff4444', jobs: ['retail'] });
  B('casino', 'The Gilded Heron', 'casino', 14, 5, 'casino', { d: 6, c: '#3a1a2a', c2: '#e8b830', tier: 4, sign: 'THE GILDED HERON', neon: '#ffb52e', hours: ALWAYS, jobs: ['dealer_casino', 'guard', 'bartender'], corp: 'NEON', back: 'cardgame' });
  B('lumen', 'Hotel Lumen', 'hotel', 7, 7, 'hotel', { c: '#4a3a5a', c2: '#ff4fa3', tier: 3, sign: 'HOTEL LUMEN', neon: '#ff4fa3', hours: ALWAYS, rate: 120 });
  B('zapmart', 'Zap Mart 24/7', 'shop', 5, 1, 'fastfood', { c: '#f0b443', c2: '#16121f', shop: 'convenience', hours: ALWAYS, sign: 'ZAP MART', neon: '#b6ff3d', jobs: ['cashier'] });
  B('volt', 'VOLT', 'club', 8, 3, 'neon', { c: '#16121f', c2: '#b05cff', tier: 3, sign: 'VOLT', neon: '#b05cff', hours: [21, 29], menu: 'club', fee: 20, jobs: ['bartender', 'guard'], corp: 'NEON' });
  B('noodle', 'Midnight Noodle', 'food', 5, 2, 'neon', { c: '#2a2a3a', c2: '#ff4444', menu: 'noodle', serve: 'counter', hours: [17, 29], sign: 'MIDNIGHT NOODLE', neon: '#ff4444', jobs: ['cook'] });
  B('inkwell', 'Inkwell Tattoo', 'tattoo', 4, 2, 'neon', { c: '#1c1c1c', c2: '#3ff0ff', sign: 'INKWELL', neon: '#3ff0ff', hours: [12, 26], fee: 180 });
  B('krsh', 'KRSH', 'shop', 6, 2, 'neon', { c: '#101014', c2: '#b6ff3d', tier: 3, shop: 'clothing_street', hours: [11, 22], sign: 'KRSH', neon: '#b6ff3d', jobs: ['retail'] });
  B('foghorn', 'The Foghorn', 'venue', 9, 3, 'marquee', { c: '#2a3040', c2: '#ff4fa3', sign: 'THE FOGHORN', neon: '#ff4fa3', hours: [18, 27], fee: 25, menu: 'bar', jobs: ['bartender', 'guard'] });
  B('velvet', 'The Velvet Room', 'food', 5, 2, 'neon', { c: '#3a1024', c2: '#ff4fa3', tier: 4, menu: 'bar', serve: 'bar', hours: [19, 28], sign: 'VELVET ROOM', neon: '#ff4fa3', back: 'crew_velvet' });
  B('neonslice', 'Neon Slice', 'food', 5, 2, 'neon', { c: '#2a1a1a', c2: '#ffb52e', menu: 'pizzeria', serve: 'counter', hours: [11, 28], sign: 'NEON SLICE', neon: '#ffb52e', jobs: ['cook'] });
  B('glowapts', 'Glow Apartments', 'apt', 6, 6, 'tenement', { c: '#5a4a6a', c2: '#e3d9c6', tier: 2, units: ['glow_studio', 'glow_1b'], hours: ALWAYS });
  B('boomr', 'Boomr Sound', 'shop', 6, 2, 'neon', { c: '#20242e', c2: '#ffb52e', shop: 'electronics', tier: 2, hours: [10, 22], sign: 'BOOMR', neon: '#ffb52e', jobs: ['retail'] });
  B('taqueria', 'Taqueria El Faro', 'food', 5, 1, 'shopfront', { c: '#e2a03a', c2: '#2f9c95', aw: '#d1423f', menu: 'taqueria', serve: 'counter', hours: [10, 27], sign: 'EL FARO', jobs: ['cook'] });
  B('bun2', 'Bun Baron Lumen St', 'food', 6, 1, 'fastfood', { c: '#d1423f', c2: '#f6d960', menu: 'fastfood', serve: 'counter', hours: ALWAYS, sign: 'BUN BARON', jobs: ['fastfood'], corp: 'BUNB' });
  B('drip2', 'Drip Theory Lumen', 'food', 5, 2, 'shopfront', { c: '#3a2e28', c2: '#e2803a', aw: '#e2803a', menu: 'cafe', serve: 'counter', hours: [7, 24], sign: 'DRIP THEORY', jobs: ['barista'], corp: 'DRIP' });
  B('laughtrack', 'The Laugh Track', 'food', 4, 2, 'neon', { c: '#2a2a40', c2: '#f6d960', menu: 'bar', serve: 'bar', hours: [18, 26], sign: 'LAUGH TRACK', neon: '#f6d960' });
  B('arcadia', 'Arcadia Interactive', 'office', 8, 5, 'corp', { c: '#2f2a4a', c2: '#3ff0ff', tier: 3, sign: 'ARCADIA', neon: '#3ff0ff', hours: [9, 22], jobs: ['developer'], corp: 'ARCD' });
  B('karaoke', 'Kiss-Kiss Karaoke', 'food', 5, 2, 'neon', { c: '#40203a', c2: '#ff4fa3', menu: 'bar', serve: 'bar', hours: [18, 28], sign: 'KARAOKE', neon: '#ff4fa3', fun: 30 });
  B('nightowl', 'Night Owl Diner', 'food', 5, 1, 'diner', { c: '#b8c4d0', c2: '#3f74c9', menu: 'diner', serve: 'table', hours: ALWAYS, sign: 'NIGHT OWL', neon: '#3ff0ff', jobs: ['server', 'cook'] });

  /* ===== Tradewinds ===== */
  B('lanterncourt', 'Lantern Court', 'apt', 7, 4, 'intl', { c: '#c9785a', c2: '#2f9c95', tier: 2, units: ['lantern_studio', 'lantern_2b'], hours: ALWAYS });
  B('goldencarp', 'Golden Carp Supermarket', 'shop', 10, 2, 'intl', { c: '#d1423f', c2: '#e8b830', aw: '#e8b830', shop: 'intlgrocery', hours: [7, 22], sign: 'GOLDEN CARP', jobs: ['cashier', 'stocker'] });
  B('harmony', 'Harmony Herbs & Pharmacy', 'shop', 5, 2, 'intl', { c: '#4f9a52', c2: '#f4efe6', aw: '#2f6b47', shop: 'pharmacy', hours: [8, 21], sign: 'HARMONY' });
  B('malin', "Ma Lin's Dumplings", 'food', 5, 2, 'intl', { c: '#b5553a', c2: '#f6d960', aw: '#d1423f', menu: 'dumpling', serve: 'counter', hours: [10, 23], sign: "MA LIN'S", jobs: ['cook'] });
  B('saffron', 'Saffron House', 'food', 5, 2, 'intl', { c: '#e2803a', c2: '#7a4fb8', aw: '#7a4fb8', menu: 'curry', serve: 'table', hours: [11, 23], sign: 'SAFFRON HOUSE', jobs: ['server', 'chef'] });
  B('silkroad', 'Silk Road Imports', 'shop', 6, 3, 'intl', { c: '#2f9c95', c2: '#f3e3b3', aw: '#d43d8f', shop: 'clothing_import', hours: [10, 20], sign: 'SILK ROAD IMPORTS', jobs: ['retail'] });
  B('mirza', 'Mirza Jewelers', 'shop', 4, 2, 'intl', { c: '#22305a', c2: '#e8b830', aw: '#e8b830', shop: 'jewelry', tier: 3, hours: [10, 19], sign: 'MIRZA' });
  B('sakana', 'Sakana Sushi', 'food', 4, 2, 'intl', { c: '#2a2433', c2: '#f4efe6', aw: '#22305a', menu: 'sushi', serve: 'counter', tier: 3, hours: [11, 22], sign: 'SAKANA', jobs: ['chef'] });
  B('jaderabbit', 'Jade Rabbit Tea House', 'food', 6, 2, 'intl', { c: '#5fa88a', c2: '#f3e3b3', aw: '#2f6b47', menu: 'cafe', serve: 'counter', hours: [8, 21], sign: 'JADE RABBIT', jobs: ['barista'] });
  B('circuit', 'Circuit Bazaar', 'shop', 6, 2, 'intl', { c: '#3f74c9', c2: '#f6d960', aw: '#f0b443', shop: 'electronics_vintage', hours: [10, 21], sign: 'CIRCUIT BAZAAR', neon: '#3ff0ff' });
  B('petrovic', 'Petrovic Bakery', 'shop', 4, 2, 'intl', { c: '#f3e3b3', c2: '#a2513d', aw: '#a2513d', shop: 'bakery', hours: [5, 18], sign: 'PETROVIC' });
  B('seoulsmoke', 'Seoul Smoke BBQ', 'food', 6, 2, 'intl', { c: '#3a2a2a', c2: '#ff4444', aw: '#16121f', menu: 'bbq', serve: 'table', hours: [16, 26], sign: 'SEOUL SMOKE', neon: '#ff4444', jobs: ['server', 'cook'] });
  B('monsoon', 'Monsoon Apartments', 'apt', 8, 5, 'intl', { c: '#7fa8a0', c2: '#f3e3b3', tier: 2, units: ['monsoon_1b', 'monsoon_share'], hours: ALWAYS });
  B('teak', 'Teak & Tide Furniture', 'shop', 8, 2, 'intl', { c: '#8a6a48', c2: '#f3e3b3', aw: '#2f9c95', shop: 'furniture_mid', hours: [10, 20], sign: 'TEAK & TIDE', jobs: ['salesperson'] });
  B('quyen', "Quyen's Noodle House", 'food', 5, 2, 'intl', { c: '#6fb84f', c2: '#f4efe6', aw: '#2f6b47', menu: 'noodle', serve: 'table', hours: [9, 22], sign: "QUYEN'S", jobs: ['server'] });
  B('efua', "Mama Efua's Kitchen", 'food', 5, 2, 'intl', { c: '#d9a84e', c2: '#2f6b47', aw: '#b5553a', menu: 'curry', serve: 'counter', hours: [11, 22], sign: "MAMA EFUA'S", jobs: ['cook'] });
  B('kofi', "Kofi's Cuts", 'barber', 4, 2, 'intl', { c: '#3a3a4a', c2: '#e8b830', aw: '#d1423f', hours: [9, 20], sign: "KOFI'S CUTS", fee: 22 });
  B('terrace', 'Tradewinds Terrace', 'apt', 8, 4, 'intl', { c: '#e0b07a', c2: '#b5553a', tier: 3, units: ['terrace_2b'], hours: ALWAYS });
  B('sultan', "Sultan's Sweets", 'shop', 4, 2, 'intl', { c: '#7a4fb8', c2: '#f6d960', aw: '#f6d960', shop: 'bakery', hours: [8, 22], sign: "SULTAN'S" });
  B('omar', "Omar's Corner Store", 'shop', 4, 2, 'intl', { c: '#b8c4d0', c2: '#d1423f', aw: '#3f74c9', shop: 'convenience', hours: [6, 25], sign: "OMAR'S" });

  /* ===== Rustwater ===== */
  B('ironworks', 'Ironworks Consolidated', 'factory', 13, 3, 'factory', { d: 6, c: '#7a4a3a', c2: '#3b3a45', sign: 'IRONWORKS', hours: ALWAYS, jobs: ['factory', 'electrician'], corp: 'IRNW' });
  B('lunchpail', 'The Lunch Pail', 'food', 5, 1, 'diner', { c: '#a8a090', c2: '#e2803a', menu: 'diner', serve: 'counter', hours: [4, 20], sign: 'LUNCH PAIL', jobs: ['cook'] });
  B('local0', 'Dockside Local 0', 'hall', 4, 2, 'brick', { c: '#5a4a44', c2: '#f0b443', sign: 'LOCAL 0', hours: [8, 24], back: 'crew_dock' });
  B('gomez', 'Gomez & Daughters Auto', 'garage', 9, 1, 'garage', { c: '#5a6a7a', c2: '#f6d960', sign: 'GOMEZ & DAUGHTERS', hours: [7, 19], jobs: ['mechanic'] });
  B('honestabe', "Honest Abe's Used Cars", 'dealer', 4, 1, 'shack', { c: '#e3d9c6', c2: '#d1423f', sign: 'HONEST ABE', dealer: 'used', hours: [9, 20], jobs: ['salesperson'], lot: 6 });
  B('solvane', 'Solvane', 'gas', 6, 1, 'gas', { c: '#f4efe6', c2: '#e2803a', shop: 'convenience', sign: 'SOLVANE', hours: ALWAYS, jobs: ['cashier'], corp: 'SOLV' });
  B('longhaul', 'Longhaul Logistics', 'warehouse', 18, 3, 'warehouse', { d: 6, c: '#6d7a8c', c2: '#f0b443', sign: 'LONGHAUL LOGISTICS', hours: ALWAYS, jobs: ['warehouse', 'trucker', 'courier'], corp: 'LHAL' });
  B('salvage', 'Rustwater Salvage', 'salvage', 4, 1, 'shack', { c: '#7a6a5a', c2: '#a8781e', sign: 'SALVAGE', hours: [7, 19], back: 'chopshop', lot: 8 });
  B('storesafe', 'StoreSafe Self Storage', 'storage', 9, 2, 'warehouse', { c: '#e2803a', c2: '#f4efe6', sign: 'STORESAFE', hours: ALWAYS, fee: 40 });
  B('rustflats', 'Rustwater Flats', 'apt', 7, 4, 'tenement', { c: '#6a5a50', c2: '#a8a090', tier: 1, units: ['rust_studio', 'rust_share'], hours: ALWAYS });
  B('pennywise', 'Pennywise', 'shop', 8, 1, 'bigbox', { c: '#f6d960', c2: '#d1423f', shop: 'discount', tier: 1, hours: [7, 23], sign: 'PENNYWISE', jobs: ['cashier', 'stocker'], corp: 'PNWS' });
  B('flatpak', 'Flatpak', 'shop', 8, 2, 'bigbox', { c: '#3f74c9', c2: '#f6d960', shop: 'furniture_budget', tier: 1, hours: [9, 21], sign: 'FLATPAK', jobs: ['retail'] });
  B('spoke', 'Spoke & Sprocket', 'dealer', 5, 2, 'garage', { c: '#3a4a3a', c2: '#e2803a', sign: 'SPOKE & SPROCKET', dealer: 'moto', hours: [9, 19] });
  B('hardhat', 'Hardhat Construction Co.', 'construction', 3, 2, 'shack', { c: '#f0b443', c2: '#16121f', sign: 'HARDHAT', hours: [6, 18], jobs: ['construction'] });

  /* ===== The Strand ===== */
  B('marinavista', 'Marina Vista', 'apt', 8, 6, 'modern', { c: '#e9e4da', c2: '#3fb6c2', tier: 4, units: ['marina_1b', 'marina_2b'], hours: ALWAYS, sign: 'MARINA VISTA' });
  B('harborthread', 'Harbor & Thread', 'shop', 6, 2, 'beach', { c: '#dfe9ee', c2: '#22305a', aw: '#22305a', shop: 'clothing_mid', tier: 3, hours: [9, 20], sign: 'HARBOR & THREAD', jobs: ['retail'] });
  B('nordhaus', 'Nordhaus Home', 'shop', 6, 2, 'modern', { c: '#f1ece2', c2: '#a67444', shop: 'homegoods', tier: 3, hours: [10, 20], sign: 'NORDHAUS', jobs: ['salesperson'] });
  B('tidepool', 'Tide Pool Cafe', 'food', 4, 1, 'beach', { c: '#8ed6b8', c2: '#f4efe6', aw: '#3fb6c2', menu: 'cafe', serve: 'counter', hours: [6, 19], sign: 'TIDE POOL', jobs: ['barista'] });
  B('cottage1', '12 Seabright Lane', 'house', 6, 2, 'house', { c: '#e8d9b8', c2: '#3f74c9', tier: 3, prop: 'seabright12' });
  B('cottage2', '14 Seabright Lane', 'house', 6, 2, 'house', { c: '#c9dfe6', c2: '#b5553a', tier: 3, prop: 'seabright14' });
  B('cottage3', '16 Seabright Lane', 'house', 6, 2, 'house', { c: '#f0c9b8', c2: '#2f6b47', tier: 3, prop: 'seabright16' });
  B('resort', 'Halcyon Bay Resort', 'hotel', 12, 6, 'modern', { d: 6, c: '#f3efe6', c2: '#2f9c95', tier: 5, sign: 'HALCYON BAY', hours: ALWAYS, rate: 380, jobs: ['janitor', 'bartender'], corp: 'HLCY' });
  B('saltline', 'The Saltline', 'food', 7, 2, 'beach', { c: '#3d6a8a', c2: '#f4efe6', aw: '#f4efe6', tier: 4, menu: 'seafood', serve: 'table', hours: [11, 23], sign: 'THE SALTLINE', jobs: ['server', 'chef'] });
  B('wavecrest', 'Wavecrest Spa', 'spa', 6, 2, 'modern', { c: '#e6ded0', c2: '#8ed6b8', tier: 4, sign: 'WAVECREST SPA', hours: [9, 21], fee: 95 });
  B('breakwater', 'The Breakwater', 'apt', 9, 11, 'glass', { d: 6, c: '#4a8a9a', c2: '#e8f4f0', tier: 5, sign: 'THE BREAKWATER', units: ['break_2b', 'break_ph'], hours: ALWAYS });
  B('verdigris', 'Gallery Verdigris', 'shop', 6, 2, 'modern', { c: '#f4f1ea', c2: '#2f9c95', shop: 'gallery', tier: 5, hours: [10, 19], sign: 'VERDIGRIS' });
  B('hallams', "Hallam's Auctions", 'auction', 5, 3, 'deco', { c: '#a89a80', c2: '#7a2e3a', aw: '#7a2e3a', tier: 5, sign: "HALLAM'S", hours: [10, 20] });
  B('driftwood', 'Driftwood Creamery', 'food', 4, 1, 'beach', { c: '#f0a0b4', c2: '#f4efe6', aw: '#e56aa8', menu: 'icecream', serve: 'counter', hours: [10, 22], sign: 'DRIFTWOOD' });
  B('tideline', 'Tideline Condos', 'apt', 8, 5, 'modern', { c: '#dfe6e9', c2: '#e2803a', tier: 4, units: ['tideline_2b'], hours: ALWAYS, sign: 'TIDELINE' });
  B('surfsport', 'Strand Surf & Sport', 'shop', 6, 2, 'beach', { c: '#f6d960', c2: '#3f74c9', aw: '#3f74c9', shop: 'sporting', hours: [8, 20], sign: 'SURF & SPORT' });
  B('bluepeter', 'Blue Peter Marina Club', 'food', 7, 2, 'beach', { c: '#22305a', c2: '#f4efe6', aw: '#d1423f', tier: 4, menu: 'bar', serve: 'bar', hours: [11, 25], sign: 'BLUE PETER', jobs: ['bartender'] });

  /* ===== The east side: Tradewinds and The Strand run on for one more avenue, then thin out into Millbrook =====
     Everything here carries x: 1. New addresses must keep that flag and their blocks must stay at the END of
     D.blocks, so the original city (and everyone living in it) is generated exactly as it always was. */
  const X = (o) => Object.assign({ x: 1 }, o);
  /* Tradewinds, east of Bayview Ave */
  B('spicegate', 'Spice Gate Market', 'shop', 7, 2, 'intl', X({ c: '#b5553a', c2: '#f6d960', aw: '#e2803a', shop: 'intlgrocery', hours: [7, 22], sign: 'SPICE GATE', jobs: ['cashier', 'stocker'] }));
  B('lotus', 'Lotus Garden Apartments', 'apt', 8, 4, 'intl', X({ c: '#d9a84e', c2: '#2f6b47', tier: 2, units: ['lotus_studio', 'lotus_2b'], hours: ALWAYS }));
  B('baobab', 'Baobab Coffee Roasters', 'food', 5, 2, 'intl', X({ c: '#4a3428', c2: '#f3e3b3', aw: '#d9a84e', menu: 'cafe', serve: 'counter', hours: [6, 20], sign: 'BAOBAB', jobs: ['barista'] }));
  B('tandoor', 'Tandoor Lane', 'food', 5, 2, 'intl', X({ c: '#a2513d', c2: '#f6d960', aw: '#7a4fb8', menu: 'curry', serve: 'table', hours: [11, 23], sign: 'TANDOOR LANE', jobs: ['server', 'chef'] }));
  B('needle', 'Golden Needle Tailors', 'shop', 5, 2, 'intl', X({ c: '#22305a', c2: '#e8b830', aw: '#d1423f', shop: 'clothing_import', hours: [10, 19], sign: 'GOLDEN NEEDLE', jobs: ['retail'] }));
  B('anatolia', 'Anatolia Home & Kilim', 'shop', 6, 2, 'intl', X({ c: '#2f9c95', c2: '#f3e3b3', aw: '#b5553a', shop: 'homegoods', hours: [10, 20], sign: 'ANATOLIA', jobs: ['retail'] }));
  B('washwell', 'Washwell Laundry', 'laundromat', 5, 2, 'shopfront', X({ c: '#8fb4c9', c2: '#f4efe6', aw: '#2f9c95', hours: [6, 23], sign: 'WASHWELL', fee: 6 }));
  B('bayviewrx', 'Bayview Family Pharmacy', 'shop', 5, 2, 'shopfront', X({ c: '#e6e9ee', c2: '#4f9a52', aw: '#4f9a52', shop: 'pharmacy', hours: [8, 21], sign: 'BAYVIEW Rx' }));
  B('empanada', 'Casa Empanada', 'food', 5, 2, 'intl', X({ c: '#e2803a', c2: '#2f6b47', aw: '#f6d960', menu: 'taqueria', serve: 'counter', hours: [10, 22], sign: 'CASA EMPANADA', jobs: ['cook'] }));
  /* Orchard Row: where the shops stop and the front gardens start */
  B('orchard2', '2 Orchard Row', 'house', 6, 2, 'house', X({ c: '#d8c9a0', c2: '#7a3a30', tier: 2, prop: 'orchard2' }));
  B('orchard4', '4 Orchard Row', 'house', 6, 2, 'house', X({ c: '#b8c4d0', c2: '#3d4a3a', tier: 2, prop: 'orchard4' }));
  B('orchard6', '6 Orchard Row', 'house', 6, 2, 'house', X({ c: '#e0b07a', c2: '#22305a', tier: 2, prop: 'orchard6' }));
  /* The Strand, east end */
  B('cottage4', '18 Seabright Lane', 'house', 6, 2, 'house', X({ c: '#f4efe6', c2: '#3f74c9', tier: 3, prop: 'seabright18' }));
  B('cottage5', '20 Seabright Lane', 'house', 6, 2, 'house', X({ c: '#f6e0a0', c2: '#2f9c95', tier: 3, prop: 'seabright20' }));
  B('fathom', 'Fathom Bait & Tackle', 'shop', 6, 1, 'beach', X({ c: '#7fa8a0', c2: '#f4efe6', aw: '#22305a', shop: 'sporting', hours: [6, 19], sign: 'FATHOM' }));
  B('crabshack', 'The Crab Shack', 'food', 7, 1, 'beach', X({ c: '#d1423f', c2: '#f4efe6', aw: '#f4efe6', menu: 'seafood', serve: 'counter', hours: [11, 22], sign: 'CRAB SHACK', jobs: ['cook', 'server'] }));
  B('lowtide', 'Low Tide Liquor', 'shop', 5, 1, 'beach', X({ c: '#3d6a8a', c2: '#f6d960', aw: '#f6d960', shop: 'liquor', hours: [10, 24], sign: 'LOW TIDE' }));
  /* Millbrook */
  B('maple1', '1 Maple Court', 'house', 6, 2, 'house', X({ c: '#f4efe6', c2: '#4f5a44', tier: 3, prop: 'maple1' }));
  B('maple3', '3 Maple Court', 'house', 6, 2, 'house', X({ c: '#c9d6c0', c2: '#7a3a30', tier: 3, prop: 'maple3' }));
  B('maple5', '5 Maple Court', 'house', 6, 2, 'house', X({ c: '#e8d0b8', c2: '#3a3f4f', tier: 3, prop: 'maple5' }));
  B('maple7', '7 Maple Court', 'house', 6, 2, 'house', X({ c: '#b8c9d8', c2: '#22305a', tier: 3, prop: 'maple7' }));
  B('maple9', '9 Maple Court', 'house', 6, 2, 'house', X({ c: '#f0d9b0', c2: '#2f6b47', tier: 3, prop: 'maple9' }));
  B('freshway2', 'FreshWay Millbrook', 'shop', 8, 1, 'bigbox', X({ c: '#e9e4d6', c2: '#4f9a52', aw: '#4f9a52', shop: 'grocery', tier: 3, hours: [6, 23], sign: 'FRESHWAY', jobs: ['cashier', 'stocker'], corp: 'FRSH' }));
  B('doughbros', 'Dough Brothers Pizza', 'food', 5, 1, 'shopfront', X({ c: '#a2513d', c2: '#f4efe6', aw: '#2f6b47', menu: 'pizzeria', serve: 'counter', hours: [11, 23], sign: 'DOUGH BROS', jobs: ['cook'] }));
  B('sundaybest', 'Sunday Best Barbers', 'barber', 4, 1, 'shopfront', X({ c: '#3a3f4f', c2: '#f4efe6', aw: '#d1423f', hours: [8, 18], sign: 'SUNDAY BEST', fee: 20 }));
  B('solvane2', 'Solvane Millbrook', 'gas', 6, 1, 'gas', X({ c: '#f4efe6', c2: '#e2803a', shop: 'convenience', sign: 'SOLVANE', hours: ALWAYS, jobs: ['cashier'], corp: 'SOLV' }));
  B('griddle', 'The Griddle', 'food', 5, 1, 'diner', X({ c: '#c9d0d8', c2: '#3f74c9', menu: 'diner', serve: 'table', hours: [6, 22], sign: 'THE GRIDDLE', neon: '#3ff0ff', jobs: ['server', 'cook'] }));
  B('millhard', 'Millbrook Hardware & Garden', 'shop', 7, 1, 'bigbox', X({ c: '#d8c9a0', c2: '#b5553a', aw: '#b5553a', shop: 'hardware', hours: [7, 20], sign: 'MILLBROOK HARDWARE', jobs: ['retail'] }));
  B('orchardct', 'Orchard Court', 'apt', 7, 3, 'modern', X({ c: '#e6ded0', c2: '#7fa8a0', tier: 3, units: ['orchardct_1b', 'orchardct_2b'], hours: ALWAYS }));
  B('wren2', '2 Wren Close', 'house', 6, 2, 'house', X({ c: '#e6e9ee', c2: '#7a2e3a', tier: 3, prop: 'wren2' }));
  B('wren4', '4 Wren Close', 'house', 6, 2, 'house', X({ c: '#d9cdb0', c2: '#2c3440', tier: 3, prop: 'wren4' }));
  B('wren6', '6 Wren Close', 'house', 6, 2, 'house', X({ c: '#f4efe6', c2: '#22305a', tier: 4, prop: 'wren6' }));
  B('tern1', '1 Tern Point', 'house', 6, 2, 'house', X({ c: '#dfe6e9', c2: '#3f74c9', tier: 4, prop: 'tern1' }));
  B('tern3', '3 Tern Point', 'house', 6, 2, 'house', X({ c: '#f4efe6', c2: '#e2803a', tier: 4, prop: 'tern3' }));
  B('tern5', '5 Tern Point', 'house', 6, 2, 'house', X({ c: '#f3e3b3', c2: '#2f9c95', tier: 4, prop: 'tern5' }));

  /* ===== The Yards: the old Millbrook steel mill and its rail yard, east of Millbrook Rd, rebuilt around an arena =====
     Everything here carries x: 2 and its blocks come after the east side's, for the same reason (see CORE). */
  const Y = (o) => Object.assign({ x: 2 }, o);
  B('anvil', 'The Anvil', 'arena', 22, 4, 'arena', Y({ d: 7, c: '#565c6b', c2: '#ffb52e', tier: 3, sign: 'THE ANVIL', neon: '#ffb52e', hours: [10, 23], jobs: ['concessions', 'boxoffice', 'mascot', 'guard', 'janitor'] }));
  B('tidehq', 'Tide Practice Facility', 'gym', 9, 2, 'corp', Y({ c: '#2b4a86', c2: '#ffb52e', tier: 3, sign: 'VERITY TIDE', hours: [6, 22], fee: 18 }));
  B('ironside', 'Ironside Sports Clinic', 'hospital', 7, 2, 'corp', Y({ c: '#e6e9ee', c2: '#2f9c95', tier: 3, sign: 'IRONSIDE CLINIC', hours: [7, 22] }));
  B('tideshop', 'Tide Team Store', 'shop', 6, 1, 'showroom', Y({ c: '#3f74c9', c2: '#ffb52e', aw: '#ffb52e', tier: 3, shop: 'sporting', hours: [10, 22], sign: 'TIDE STORE', jobs: ['retail'] }));
  B('longshot', 'Longshot Sportsbook', 'sportsbook', 7, 2, 'neon', Y({ c: '#16241c', c2: '#b6ff3d', sign: 'LONGSHOT', neon: '#b6ff3d', hours: [10, 26], menu: 'bar', jobs: ['bartender'] }));
  B('finalbell', 'The Final Bell', 'food', 6, 2, 'brick', Y({ c: '#6b3a2e', c2: '#f0b443', aw: '#8f2b3a', menu: 'bar', serve: 'bar', hours: [12, 26], sign: 'THE FINAL BELL', neon: '#ff4444', jobs: ['bartender'] }));
  B('coyles', "Coyle's Boxing Club", 'gym', 7, 2, 'brick', Y({ c: '#5a3a30', c2: '#d1423f', tier: 1, sign: "COYLE'S BOXING", hours: [6, 22], fee: 10 }));
  B('marlowe', 'Marlowe Sports Management', 'office', 5, 3, 'deco', Y({ c: '#9a8f7a', c2: '#22305a', tier: 3, sign: 'MARLOWE', hours: [9, 18] }));
  B('foundryfranks', 'Foundry Franks', 'food', 5, 1, 'diner', Y({ c: '#b8b0a0', c2: '#d1423f', menu: 'fastfood', serve: 'counter', hours: [10, 24], sign: 'FOUNDRY FRANKS', neon: '#ffb52e', jobs: ['fastfood'] }));
  B('yardmart', 'Yard Mart', 'shop', 5, 1, 'fastfood', Y({ c: '#3d6a8a', c2: '#f6d960', shop: 'convenience', hours: [6, 26], sign: 'YARD MART', jobs: ['cashier'] }));
  B('foundrylofts', 'Foundry Lofts', 'apt', 9, 5, 'factory', Y({ c: '#7a4a3a', c2: '#2a2440', tier: 2, units: ['foundry_studio', 'foundry_1b', 'foundry_loft'], hours: ALWAYS, sign: 'FOUNDRY LOFTS' }));
  B('baseline', 'Baseline Kicks', 'shop', 5, 2, 'neon', Y({ c: '#f4efe6', c2: '#3f74c9', tier: 3, shop: 'shoes', hours: [11, 21], sign: 'BASELINE', neon: '#3ff0ff', jobs: ['retail'] }));
  B('gantry', 'The Gantry Hotel', 'hotel', 8, 6, 'hotel', Y({ c: '#6d7a8c', c2: '#ffb52e', tier: 2, sign: 'THE GANTRY', neon: '#ffb52e', hours: ALWAYS, rate: 85 }));
  B('slagheap', 'Slag Heap Brewing', 'food', 7, 2, 'factory', Y({ c: '#8a5a44', c2: '#e8b830', menu: 'bar', serve: 'bar', hours: [15, 25], sign: 'SLAG HEAP BREWING', jobs: ['bartender'] }));

  /* ---------- blocks ----------
     lots are placed left to right along the block's south edge.
       'id'                  building (door on its south face)
       n                     gap of n tiles (alley / passage to the back lane)
       {k:kind, w, ...}      open feature: lot (parking), plaza, park, market, site (construction), yard (fenced),
                             carlot (used cars), scrap, trucks, court
       {b:'id', lot:n, back:m, deco:[...]}   estate: building centred on a private lot n wide, set back m tiles   */
  D.blocks = [
    /* row 0 */
    { c: 0, r: 0, span: 2, lots: [{ b: 'hawthorne', lot: 18, back: 3, deco: ['fountain', 'garage', 'garden'] }, { b: 'solenne', lot: 19, back: 3, deco: ['pool', 'garage'] }, { b: 'obsidian', lot: 19, back: 3, deco: ['pool', 'helipad', 'garage'] }] },
    { c: 2, r: 0, lots: [{ b: 'countryclub', lot: 28, back: 3, deco: ['tennis', 'green', 'fountain'] }] },
    { c: 3, r: 0, lots: ['spireres', 1, 'crownplaza', 1, 'aurum'] },
    { c: 4, r: 0, lots: ['vse', 1, 'helixr', 1, 'drip1'] },
    { c: 5, r: 0, lots: ['halcyon', 1, 'cormorant', 1, 'crownfit'] },
    { c: 6, r: 0, lots: ['lanterncourt', 1, 'goldencarp', 'harmony'] },
    /* row 1 */
    { c: 0, r: 1, lots: [{ b: 'sterling', lot: 14, back: 3, deco: ['fountain', 'pool', 'garage'] }, { k: 'plaza', w: 3, deco: ['metro'] }, 'valenti'] },
    { c: 1, r: 1, lots: [{ b: 'faro', lot: 15, back: 3, deco: ['pool', 'garden'] }, 'lucien', 1, 'sablecrown'] },
    { c: 2, r: 1, lots: ['cityhall', { k: 'plaza', w: 5, name: 'Founders Plaza', deco: ['statue', 'metro'] }, 'hospital'] },
    { c: 3, r: 1, lots: ['fvn', 1, 'maison', 'vantier', 1, 'castellane'] },
    { c: 4, r: 1, lots: ['spiretower', 1, 'pingo', { k: 'plaza', w: 3, deco: ['sculpture'] }, 'bun1'] },
    { c: 5, r: 1, lots: ['malin', 'saffron', 1, 'silkroad', 1, 'mirza', 'sakana'] },
    { c: 6, r: 1, lots: [{ k: 'market', w: 17, name: 'Tradewinds Night Market' }, 1, 'jaderabbit'] },
    /* row 2 */
    { c: 0, r: 2, lots: ['saltarms', 1, 'okafor', 'sals', 1, 'kessler'] },
    { c: 1, r: 2, lots: ['tidewater', 'dogeared', 1, 'marchetti', 1, 'harrow'] },
    { c: 2, r: 2, lots: ['parking', 'crownmotors', 1, 'freshway'] },
    { c: 3, r: 2, lots: ['vpd', 1, 'vnn', 1, 'giltroom', 'brume'] },
    { c: 4, r: 2, lots: ['cinema', 'pixelpalace', 1, 'cardhouse', 'solesupply', { k: 'plaza', w: 1 }] },
    { c: 5, r: 2, lots: ['circuit', 'petrovic', 1, 'seoulsmoke', 1, 'monsoon'] },
    { c: 6, r: 2, lots: ['teak', 1, 'quyen', 'efua', 1, 'kofi'] },
    /* row 3 */
    { c: 0, r: 3, lots: ['starlite', { k: 'lot', w: 4 }, 'dorys', 1, 'suds'] },
    { c: 1, r: 3, lots: ['brassanchor', 1, 'thrift', 'fitzroy', 1, 'pilchard'] },
    { c: 2, r: 3, lots: ['college', { k: 'plaza', w: 2, deco: ['metro'] }, 'library', 1, 'gus'] },
    { c: 3, r: 3, lots: ['casino', 1, 'lumen', 1, 'zapmart'] },
    { c: 4, r: 3, lots: ['volt', 1, 'noodle', 'inkwell', 1, 'krsh', { k: 'plaza', w: 1 }] },
    { c: 5, r: 3, lots: ['foghorn', 'velvet', 1, 'neonslice', 'glowapts'] },
    { c: 6, r: 3, lots: ['terrace', { k: 'plaza', w: 7, name: 'Compass Square', deco: ['fountain', 'metro'] }, 'sultan', 1, 'omar'] },
    /* row 4 */
    { c: 0, r: 4, lots: ['ironworks', { k: 'yard', w: 3 }, 'lunchpail', 1, 'local0'] },
    { c: 1, r: 4, lots: ['gomez', 1, { k: 'carlot', w: 6 }, 'honestabe', { b: 'solvane', lot: 6, back: 4, deco: ['pumps'] }] },
    { c: 2, r: 4, lots: ['cannery', 1, 'hoyt', 'macks', 1, 'cratediggers', 'rosies'] },
    { c: 3, r: 4, lots: ['boomr', 'taqueria', 1, 'bun2', 1, 'drip2', 'laughtrack'] },
    { c: 4, r: 4, lots: [{ k: 'lot', w: 8, name: 'Lot 44', deco: ['metro'] }, 'arcadia', 'karaoke', 'nightowl'] },
    { c: 5, r: 4, lots: ['marinavista', 1, 'harborthread', 'nordhaus', 1, 'tidepool'] },
    { c: 6, r: 4, lots: [{ b: 'cottage1', lot: 8, back: 2, deco: ['garden'] }, { b: 'cottage2', lot: 8, back: 2, deco: ['garden'] }, { b: 'cottage3', lot: 8, back: 2, deco: ['garden'] }] },
    /* row 5 */
    { c: 0, r: 5, span: 2, lots: ['longhaul', { k: 'trucks', w: 8, deco: ['metro'] }, { k: 'scrap', w: 8 }, 'salvage', 1, 'storesafe', 1, 'rustflats'] },
    { c: 2, r: 5, lots: ['pennywise', 'flatpak', 'spoke', 'hardhat', { k: 'site', w: 4 }] },
    { c: 3, r: 5, lots: ['resort', 1, 'saltline', 1, 'wavecrest'] },
    { c: 4, r: 5, lots: [{ k: 'park', w: 26, name: 'Strand Park', deco: ['metro'] }] },
    { c: 5, r: 5, lots: ['breakwater', 1, 'verdigris', 'hallams', 'driftwood'] },
    { c: 6, r: 5, lots: ['tideline', 1, 'surfsport', 1, 'bluepeter'] },
    /* ---- the east side (keep these last) ---- */
    { c: 7, r: 0, lots: ['spicegate', 1, 'lotus', 1, 'baobab'] },
    { c: 7, r: 1, lots: ['tandoor', 'needle', 1, 'anatolia', 1, 'washwell'] },
    { c: 7, r: 2, lots: ['bayviewrx', 1, 'empanada', 1, { k: 'green', w: 11, name: 'Bayview Green', sign: 'BAYVIEW|GREEN' }] },
    { c: 7, r: 3, lots: [{ b: 'orchard2', lot: 8, back: 2, deco: ['garden'] }, { b: 'orchard4', lot: 8, back: 2, deco: ['garden'] }, { b: 'orchard6', lot: 8, back: 2, deco: ['garden'] }] },
    { c: 7, r: 4, lots: [{ b: 'cottage4', lot: 8, back: 2, deco: ['garden'] }, { b: 'cottage5', lot: 8, back: 2, deco: ['garden'] }, 1, 'fathom'] },
    { c: 7, r: 5, lots: ['crabshack', 1, { k: 'lot', w: 8, name: 'Beach parking' }, 1, 'lowtide'] },
    { c: 8, r: 0, lots: [{ b: 'maple1', lot: 8, back: 3, deco: ['garden', 'garage'] }, { b: 'maple3', lot: 8, back: 3, deco: ['garden'] }, { b: 'maple5', lot: 8, back: 3, deco: ['garage', 'garden'] }] },
    { c: 8, r: 1, lots: [{ k: 'green', w: 12, name: 'Millbrook Green', sign: 'THE|GREEN', deco: ['metro', 'play'] }, { b: 'maple7', lot: 7, back: 3, deco: ['garden'] }, { b: 'maple9', lot: 7, back: 3, deco: ['garden'] }] },
    { c: 8, r: 2, lots: ['freshway2', 'doughbros', 'sundaybest', { k: 'lot', w: 8, name: 'Millbrook Plaza parking' }] },
    { c: 8, r: 3, lots: [{ b: 'solvane2', lot: 6, back: 4, deco: ['pumps'] }, 'griddle', 1, 'millhard', 'orchardct'] },
    { c: 8, r: 4, lots: [{ b: 'wren2', lot: 8, back: 2, deco: ['garden'] }, { b: 'wren4', lot: 8, back: 2, deco: ['garden', 'garage'] }, { b: 'wren6', lot: 9, back: 2, deco: ['pool', 'garage'] }] },
    { c: 8, r: 5, lots: [{ b: 'tern1', lot: 8, back: 2, deco: ['garden'] }, { b: 'tern3', lot: 8, back: 2, deco: ['garden', 'garage'] }, { b: 'tern5', lot: 9, back: 2, deco: ['pool', 'garage'] }] },
    /* ---- The Yards (keep these after the east side) ---- */
    { c: 9, r: 0, lots: [{ k: 'plaza', w: 3, name: 'Anvil Plaza', deco: ['metro', 'carts'] }, 'anvil', { k: 'plaza', w: 3 }] },
    { c: 9, r: 1, lots: ['tidehq', 1, 'ironside', 1, 'tideshop', { k: 'plaza', w: 2 }] },
    { c: 9, r: 2, lots: [{ k: 'lot', w: 10, name: 'Anvil parking' }, 1, 'longshot', 1, 'finalbell'] },
    { c: 9, r: 3, lots: ['coyles', 1, 'marlowe', 1, 'foundryfranks', 'yardmart'] },
    { c: 9, r: 4, lots: [{ k: 'cage', w: 9, name: 'The Cage' }, 'foundrylofts', 1, 'baseline'] },
    { c: 9, r: 5, lots: ['gantry', 1, { k: 'site', w: 5 }, { k: 'yard', w: 4 }, 'slagheap'] }
  ];

  /* Verity Metro stations are placed by world/city.js where a block lists deco 'metro'; these give them names. */
  D.metroNames = { downtown: 'Founders Plaza', oldtown: 'Saltgate', ent: 'Lumen Street', intl: 'Compass Square', waterfront: 'Strand Park', industrial: 'Rustwater Yard', hills: 'Aurelia Gate', suburb: 'Millbrook', yards: 'The Anvil' };
})();
