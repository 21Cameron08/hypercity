/* HYPERCITY — vehicle catalog. Every drivable thing in Port Verity, from a rusted three-speed to a nine-off Valenti.
   HC.data.vehicles[id] = { id, name, maker, cls, year, price, top, accel, brake, handling, fuelCap, econ, seats,
                            prestige, colors:[hex], desc, traffic, service, electric, body:{...art params} }
   Units: top px/s (player walks 72, runs 115) · accel/brake px/s² · handling 0..1 · fuelCap litres (0 = pedal power;
   electric models use the same field as charge) · econ litres per 1000 px · traffic = relative ambient frequency.
   body: art parameters consumed by js/art/vehicles.js (profile type, lengths, heights, trim flags). */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;

  /* factory paint chips */
  const P = {
    white: '#e9e6dc', pearl: '#f2efe9', silver: '#b9c0c9', grey: '#6a6f7a', gunmetal: '#454a57', black: '#24232d',
    red: '#c23a34', crimson: '#9c1f2c', maroon: '#6f2732', orange: '#d9722e', yellow: '#e2b93b', gold: '#c9a13a',
    cream: '#e8dcba', beige: '#c9b48c', brown: '#74523a', green: '#3d7a4c', british: '#1f4d3a', olive: '#6a7040',
    lime: '#9acb3f', teal: '#2f8f8a', sky: '#6aa6d6', blue: '#3564b4', navy: '#27365f', purple: '#6b45a8',
    violet: '#8f5fd0', pink: '#d9679f', rosso: '#d42b2b', giallo: '#f0c21e', azzurro: '#2f8fe0', verde: '#2fa35a',
    arancio: '#f07a1e', viola: '#7a2fb8', champagne: '#d6c7a1', midnight: '#1b2140', burgundy: '#5a1f2b', mint: '#9ad6bd',
    taxi: '#e8b820', primer: '#8d8c88', rust: '#8a5a3a'
  };
  D.vehiclePaints = P;

  /* body presets: t = profile type. L = side-on length px, W = collision width px (footprint depth side-on / width end-on).
     hood/roof/belt/trunk = heights px. hl hood length, ws windscreen run, rl roof length, rw rear-window run. */
  const B = {
    hatch:   { t: 'hatch',  L: 26, W: 13, hood: 6, roof: 10,  hl: 6,  ws: 3, rl: 11, rw: 3, tum: 1, gloss: 1 },
    sedan:   { t: 'sedan',  L: 30, W: 13, hood: 6, roof: 10,  hl: 8,  ws: 3, rl: 9,  rw: 4, tum: 1, gloss: 1 },
    wagon:   { t: 'wagon',  L: 31, W: 13, hood: 6, roof: 10,  hl: 8,  ws: 3, rl: 15, rw: 2, tum: 1, gloss: 1 },
    coupe:   { t: 'coupe',  L: 30, W: 14, hood: 6, roof: 9,  hl: 11, ws: 4, rl: 5,  rw: 6, tum: 2, gloss: 2 },
    saloon:  { t: 'sedan',  L: 34, W: 14, hood: 7, roof: 11, hl: 11, ws: 3, rl: 10, rw: 4, tum: 1, gloss: 2, chromeBelt: 1 },
    suv:     { t: 'suv',    L: 31, W: 14, hood: 8, roof: 13, hl: 8,  ws: 3, rl: 16, rw: 2, tum: 1, gloss: 1, big: 1 },
    pickup:  { t: 'pickup', L: 33, W: 14, hood: 8, roof: 12, hl: 8,  ws: 3, rl: 7, tum: 1, gloss: 1, big: 1 },
    van:     { t: 'van',    L: 32, W: 14, hood: 7, roof: 14, belt: 8, hl: 3, ws: 3, tum: 0, gloss: 0, big: 1 },
    wedge:   { t: 'wedge',  L: 32, W: 15, hood: 5, roof: 8,  belt: 6, hl: 10, ws: 5, rl: 4, tum: 2, gloss: 2, low: 1, bodyBump: 1 },
    classic: { t: 'classic', L: 34, W: 14, hood: 7, roof: 10, hl: 13, ws: 2, rl: 6, rw: 3, tum: 1, gloss: 2, chrome: 1, chromeBelt: 1 },
    bus:     { t: 'bus',    L: 44, W: 15, hood: 7, roof: 16, belt: 7, tum: 0, gloss: 0, big: 1 },
    truck:   { t: 'truck',  L: 42, W: 15, hood: 8, roof: 13, belt: 8, box: 17, hl: 4, ws: 2, rl: 5, tum: 0, gloss: 0, big: 1 },
    bicycle: { t: 'bicycle', L: 16, W: 6 },
    scooter: { t: 'scooter', L: 18, W: 7 },
    moto:    { t: 'moto',   L: 22, W: 7 }
  };
  const body = (preset, over) => Object.assign({}, B[preset], over || {});

  /* class defaults: brake, fuelCap, econ, seats */
  const CD = {
    bicycle: [260, 0, 0, 1], scooter: [240, 6, 0.12, 2], motorcycle: [330, 15, 0.2, 2], used: [230, 45, 0.5, 5],
    economy: [270, 42, 0.3, 5], sedan: [300, 58, 0.4, 5], pickup: [280, 90, 0.62, 5], suv: [290, 80, 0.58, 7],
    sports: [400, 60, 0.55, 2], luxury: [360, 85, 0.6, 5], super: [480, 80, 0.8, 2], classic: [250, 70, 0.75, 4],
    van: [250, 80, 0.55, 3], truck: [220, 150, 0.85, 3], bus: [200, 220, 0.9, 40], taxi: [300, 60, 0.4, 5],
    police: [380, 70, 0.5, 5], ambulance: [280, 90, 0.6, 4], garbage: [200, 180, 0.9, 3]
  };

  const V = (D.vehicles = {});
  /* add(id, name, maker, cls, year, price, top, accel, handling, prestige, colours, traffic, desc, body, extra) */
  function add(id, name, maker, cls, year, price, top, accel, handling, prestige, colors, traffic, desc, bodyP, extra) {
    const cd = CD[cls];
    V[id] = Object.assign({
      id, name, maker, cls, year, price, top, accel, brake: cd[0], handling, fuelCap: cd[1], econ: cd[2], seats: cd[3],
      prestige, colors: colors.map((c) => P[c] || c), desc, traffic, service: false, body: bodyP
    }, extra || {});
  }

  /* ---------------- Pedalwerk bicycles ---------------- */
  add('pw_rustler', 'Rustler 3-Speed', 'Pedalwerk', 'bicycle', 1994, 120, 122, 60, 0.82, 1, ['rust', 'olive', 'navy'], 3,
    'Somebody\'s uncle rode it to the cannery. The bell still works; the brakes mostly do.', body('bicycle', { v: 'city', worn: 1 }));
  add('pw_bordstein', 'Bordstein BMX', 'Pedalwerk', 'bicycle', 2029, 290, 126, 85, 0.95, 4, ['lime', 'black', 'orange'], 2,
    'Twenty-inch wheels and no gears. Built for stair sets and bad decisions.', body('bicycle', { v: 'bmx', L: 14 }));
  add('pw_stadtrad', 'Stadtrad 7', 'Pedalwerk', 'bicycle', 2031, 380, 134, 70, 0.88, 5, ['teal', 'cream', 'red', 'grey'], 5,
    'Seven gears, a rack and mudguards. The sensible shoes of bicycles.', body('bicycle', { v: 'city', rack: 1 }));
  add('pw_kurier', 'Kurier Fixed', 'Pedalwerk', 'bicycle', 2030, 640, 142, 90, 0.9, 9, ['white', 'black', 'pink', 'yellow'], 3,
    'One gear, no freewheel. Every delivery rider in Crown Exchange has one or wants one.', body('bicycle', { v: 'road' }));
  add('pw_windschnitt', 'Windschnitt Carbon', 'Pedalwerk', 'bicycle', 2031, 2400, 156, 105, 0.93, 22, ['black', 'rosso', 'azzurro'], 1,
    'Six point eight kilos of wind-tunnel carbon. Costs more than most of the cars it overtakes.', body('bicycle', { v: 'road', aero: 1 }));

  /* ---------------- Zipp scooters ---------------- */
  add('zipp_fifty', 'Zipp Fifty', 'Zipp', 'scooter', 2027, 900, 150, 80, 0.8, 3, ['red', 'cream', 'sky', 'black'], 4,
    'Forty-nine cc of two-stroke optimism. Sounds like an angry hairdryer.', body('scooter', {}));
  add('zipp_dolce', 'Zipp Dolce 125', 'Zipp', 'scooter', 2030, 2100, 166, 105, 0.84, 8, ['mint', 'cream', 'maroon', 'navy'], 3,
    'Round headlamp, chrome mirrors, basket optional. Tradewinds runs on these.', body('scooter', { v: 'retro', chrome: 1 }));
  add('zipp_volte', 'Zipp Volt-E', 'Zipp', 'scooter', 2031, 3400, 176, 150, 0.86, 11, ['white', 'lime', 'black'], 2,
    'Silent, instant torque, plugs into a wall socket. The battery is the seat.', body('scooter', { v: 'maxi', L: 19 }), { electric: true, fuelCap: 8, econ: 0.06 });

  /* ---------------- Rocino motorcycles ---------------- */
  add('roc_mulo', 'Rocino Mulo 250', 'Rocino', 'motorcycle', 2028, 3800, 215, 150, 0.8, 9, ['olive', 'orange', 'white'], 2,
    'A farm bike that moved to the city. Will start in any weather, out of spite.', body('moto', { v: 'dirt' }));
  add('roc_strada', 'Rocino Strada 650', 'Rocino', 'motorcycle', 2030, 8900, 270, 205, 0.85, 20, ['red', 'black', 'silver'], 3,
    'The honest middleweight. Commutes all week, canyons on Sunday.', body('moto', { v: 'standard' }));
  add('roc_furore', 'Rocino Furore RR', 'Rocino', 'motorcycle', 2031, 19500, 345, 285, 0.9, 38, ['rosso', 'white', 'azzurro'], 1,
    'Full fairing, clip-ons, a riding position designed by a chiropractor\'s accountant.', body('moto', { v: 'sport' }));
  add('roc_barone', 'Rocino Barone 1200', 'Rocino', 'motorcycle', 2029, 24000, 285, 190, 0.7, 44, ['black', 'burgundy', 'midnight'], 1,
    'Long, low and mostly chrome. You do not ride it so much as preside over it.', body('moto', { v: 'cruiser', L: 24, chrome: 1 }));
  add('roc_diavolo', 'Rocino Diavolo V4 Corsa', 'Rocino', 'motorcycle', 2031, 46000, 405, 300, 0.93, 62, ['rosso', 'black'], 0.3,
    'Two hundred and fourteen horsepower and winglets. The dealer makes you sign something.', body('moto', { v: 'sport', wing: 1, L: 23 }));

  /* ---------------- Used lot (cls 'used') ---------------- */
  add('u_finch98', '\'98 Kestrel Finch', 'Kestrel', 'used', 1998, 1800, 172, 62, 0.5, 1, ['beige', 'maroon', 'teal', 'primer'], 5,
    'Three owners, two colours, one working window. Runs on habit.', body('hatch', { L: 25, gloss: 0, boxy: 1 }));
  add('u_pico03', '\'03 Hoshi Pico', 'Hoshi', 'used', 2003, 2600, 180, 70, 0.56, 2, ['silver', 'sky', 'white', 'red'], 6,
    'Four hundred thousand kilometres and counting. It will outlive you.', body('hatch', { L: 24, roof: 11, gloss: 0 }));
  add('u_merlin05', '\'05 Kestrel Merlin Estate', 'Kestrel', 'used', 2005, 3200, 186, 68, 0.52, 3, ['green', 'navy', 'beige', 'grey'], 5,
    'Ex family wagon. Smells faintly of dog and crayons.', body('wagon', { gloss: 0, rack: 1 }));
  add('u_mule01', '\'01 Brusk Mule', 'Brusk', 'used', 2001, 3900, 178, 66, 0.44, 3, ['white', 'red', 'brown', 'primer'], 4,
    'Single-cab work truck. The bed has hauled everything and shows it.', body('pickup', { L: 31, rl: 5, gloss: 0, boxy: 1 }));
  add('u_caravel02', '\'02 Brusk Caravel', 'Brusk', 'used', 2002, 4500, 170, 58, 0.4, 2, ['white', 'grey', 'beige'], 3,
    'Retired plumber\'s van. Ladder rack included, plumber not.', body('van', { rack: 1, win: 0 }));
  add('u_lumen07', '\'07 Hoshi Lumen', 'Hoshi', 'used', 2007, 5400, 196, 78, 0.6, 4, ['silver', 'blue', 'black', 'white'], 6,
    'Full service history in a neat plastic folder. The sensible used buy.', body('sedan', { L: 28, hl: 7, gloss: 0 }));
  add('u_regent99', '\'99 Aldermoor Regent', 'Aldermoor', 'used', 1999, 6800, 205, 80, 0.5, 14, ['british', 'burgundy', 'midnight', 'champagne'], 1,
    'Walnut dash, sagging headliner, a V8 that drinks like its first owner. Faded money.', body('saloon', { gloss: 1 }));

  /* ---------------- Economy ---------------- */
  add('k_finch', 'Kestrel Finch', 'Kestrel', 'economy', 2031, 14900, 208, 100, 0.66, 8, ['white', 'red', 'sky', 'silver', 'yellow'], 9,
    'The cheapest new car in Port Verity. Honest, light, and louder than you expect above ninety.', body('hatch', { L: 25 }));
  add('h_pico', 'Hoshi Pico', 'Hoshi', 'economy', 2031, 15800, 212, 104, 0.72, 9, ['mint', 'white', 'orange', 'grey', 'pink'], 9,
    'Tiny outside, clever inside. Parks in spaces other cars only read about.', body('hatch', { L: 24, roof: 11, hl: 5, rl: 11 }));
  add('k_sparrow', 'Kestrel Sparrow', 'Kestrel', 'economy', 2031, 17400, 216, 108, 0.68, 10, ['blue', 'silver', 'black', 'red'], 8,
    'A Finch with a boot and ideas above its station.', body('sedan', { L: 28, hl: 7, rl: 9, rw: 3 }));
  add('h_lumen', 'Hoshi Lumen', 'Hoshi', 'economy', 2031, 18900, 220, 112, 0.74, 12, ['silver', 'navy', 'white', 'crimson', 'teal'], 8,
    'The car your accountant recommends. Nothing ever goes wrong with it.', body('hatch', { L: 27, hl: 7, rl: 11, rw: 3 }));
  add('v_spark', 'Volta Spark', 'Volta', 'economy', 2031, 23500, 224, 150, 0.76, 16, ['lime', 'white', 'sky', 'black'], 5,
    'City electric with a turning circle like a shopping trolley. Charges overnight.', body('hatch', { L: 25, roof: 11, hl: 5, ws: 4, rl: 11, ev: 1, roofC: '#24232d' }), { electric: true, fuelCap: 40, econ: 0.16 });

  /* ---------------- Sedans & family ---------------- */
  add('k_merlin', 'Kestrel Merlin', 'Kestrel', 'sedan', 2031, 27900, 240, 122, 0.7, 20, ['silver', 'black', 'white', 'navy', 'crimson'], 10,
    'The default car. Fleet managers buy them by the hundred; so does the taxi authority.', body('sedan', {}));
  add('h_sora', 'Hoshi Sora', 'Hoshi', 'sedan', 2031, 31500, 246, 128, 0.76, 24, ['pearl', 'gunmetal', 'blue', 'crimson'], 8,
    'Quiet, quick enough, and built like a bank vault door.', body('sedan', { L: 31, hl: 9, rw: 5 }));
  add('k_harrier', 'Kestrel Harrier Estate', 'Kestrel', 'sedan', 2031, 34000, 238, 118, 0.68, 22, ['green', 'grey', 'white', 'navy'], 6,
    'Swallows a wardrobe with the seats down. Roof rails standard.', body('wagon', { L: 32, rack: 1 }));
  add('v_arc', 'Volta Arc', 'Volta', 'sedan', 2031, 46500, 262, 190, 0.8, 34, ['white', 'midnight', 'silver', 'crimson'], 5,
    'Electric fastback with a glass roof. Silent enough to hear your own opinions.', body('coupe', { L: 31, W: 13, hl: 9, ws: 4, rl: 7, rw: 7, gloss: 2, ev: 1, glassRoof: 1 }), { electric: true, fuelCap: 75, econ: 0.2 });
  add('a_wren', 'Aldermoor Wren', 'Aldermoor', 'sedan', 2031, 47900, 252, 135, 0.74, 38, ['british', 'silver', 'black', 'champagne'], 3,
    'The smallest Aldermoor. Still has a clock that ticks.', body('sedan', { L: 31, hl: 9, gloss: 2, chromeBelt: 1, chrome: 1 }));

  /* ---------------- Pickups ---------------- */
  add('h_tanuki', 'Hoshi Tanuki', 'Hoshi', 'pickup', 2031, 32500, 222, 108, 0.62, 16, ['orange', 'white', 'grey', 'olive'], 4,
    'Compact pickup that fits a parking garage. Beloved by gardeners and surfers.', body('pickup', { L: 30, hood: 7, roof: 11, rl: 7 }));
  add('b_hauler', 'Brusk Hauler', 'Brusk', 'pickup', 2031, 36000, 228, 112, 0.55, 20, ['red', 'white', 'black', 'blue', 'silver'], 7,
    'The truck Rustwater is built on. Half the city\'s contractors are making payments on one.', body('pickup', {}));
  add('b_longhorn', 'Brusk Hauler HD Longhorn', 'Brusk', 'pickup', 2031, 58000, 232, 120, 0.5, 30, ['black', 'maroon', 'white', 'gunmetal'], 3,
    'Crew cab, dual rear wheels, chrome everything. Tows a house if asked nicely.', body('pickup', { L: 34, W: 15, hood: 9, roof: 13, rl: 10, chrome: 1, dually: 1, gloss: 2 }));

  /* ---------------- SUVs ---------------- */
  add('k_osprey', 'Kestrel Osprey', 'Kestrel', 'suv', 2031, 38500, 232, 114, 0.62, 24, ['silver', 'white', 'navy', 'green', 'black'], 8,
    'School run on weekdays, garden centre at weekends. Seven seats, forty cupholders.', body('suv', { L: 30, hood: 7, roof: 12 }));
  add('b_boulder', 'Brusk Boulder', 'Brusk', 'suv', 2031, 62000, 236, 118, 0.56, 36, ['olive', 'black', 'white', 'orange'], 4,
    'Body-on-frame, locking diffs, a spare wheel on the back door. Has never seen mud.', body('suv', { boxy: 1, rack: 1, spare: 1 }));
  add('v_summit', 'Volta Summit', 'Volta', 'suv', 2031, 84000, 256, 180, 0.7, 48, ['pearl', 'midnight', 'gunmetal', 'teal'], 3,
    'Three-row electric with a panoramic roof and the acceleration of a dropped piano.', body('suv', { L: 32, hood: 7, roof: 12, ws: 4, gloss: 2, ev: 1, glassRoof: 1 }), { electric: true, fuelCap: 100, econ: 0.26 });
  add('a_highmoor', 'Aldermoor Highmoor', 'Aldermoor', 'suv', 2031, 94000, 250, 140, 0.64, 56, ['british', 'black', 'champagne', 'burgundy'], 2,
    'A country estate on wheels. The tailgate folds into a picnic bench.', body('suv', { L: 33, W: 15, gloss: 2, chrome: 1, chromeBelt: 1, roofC: '#24232d' }));

  /* ---------------- Sports ---------------- */
  add('h_kaze', 'Hoshi Kaze', 'Hoshi', 'sports', 2031, 55000, 300, 200, 0.9, 42, ['red', 'white', 'blue', 'yellow', 'gunmetal'], 3,
    'Small, light roadster with a manual box. More fun at sixty than most cars at double.', body('coupe', { L: 27, hl: 10, ws: 3, rl: 4, rw: 4, soft: 1 }));
  add('k_goshawk', 'Kestrel Goshawk GT', 'Kestrel', 'sports', 2031, 68000, 318, 225, 0.74, 46, ['orange', 'black', 'blue', 'crimson', 'lime'], 3,
    'Five litres of V8 and a long bonnet to keep it in. Rustwater\'s idea of a sports car.', body('coupe', { L: 32, hl: 13, rl: 5, rw: 6, stripe: '#24232d', scoop: 1 }));
  add('v_pulse', 'Volta Pulse', 'Volta', 'sports', 2031, 98000, 332, 280, 0.88, 55, ['azzurro', 'white', 'black', 'lime'], 2,
    'Electric coupe that launches hard enough to rearrange your breakfast.', body('coupe', { L: 30, hl: 9, ws: 5, rl: 5, rw: 7, ev: 1, glassRoof: 1 }), { electric: true, fuelCap: 80, econ: 0.24 });
  add('a_swift', 'Aldermoor Swift', 'Aldermoor', 'sports', 2031, 128000, 338, 240, 0.86, 64, ['british', 'silver', 'midnight', 'burgundy'], 1.5,
    'A gentleman\'s express. Twelve cylinders, two seats, room for exactly one weekend bag.', body('coupe', { L: 32, hl: 13, rl: 5, rw: 6, chromeBelt: 1, chrome: 1 }));
  add('val_piccola', 'Valenti Piccola', 'Valenti', 'sports', 2031, 158000, 352, 265, 0.92, 72, ['rosso', 'giallo', 'white', 'azzurro'], 1,
    'The "small" Valenti. Mid-engined, shrill, and the cheapest way into the owners\' club.', body('wedge', { L: 29, W: 14, hl: 9, ws: 4, rl: 4 }));

  /* ---------------- Luxury ---------------- */
  add('a_regent', 'Aldermoor Regent', 'Aldermoor', 'luxury', 2031, 118000, 268, 150, 0.68, 68, ['black', 'british', 'silver', 'burgundy', 'champagne'], 2,
    'The boardroom saloon. Lambswool rugs, a fridge, and doors that close like a bank.', body('saloon', {}));
  add('v_meridian', 'Volta Meridian', 'Volta', 'luxury', 2031, 142000, 290, 230, 0.78, 70, ['pearl', 'midnight', 'gunmetal'], 1.5,
    'Flagship electric limousine. The rear seats recline further than your first apartment allowed.', body('saloon', { hl: 9, ws: 5, rl: 10, rw: 6, chromeBelt: 0, ev: 1, glassRoof: 1 }), { electric: true, fuelCap: 110, econ: 0.24 });
  add('b_citadel', 'Brusk Citadel', 'Brusk', 'luxury', 2031, 210000, 246, 130, 0.52, 74, ['black', 'gunmetal', 'white'], 1,
    'Armoured luxury SUV. Run-flat tyres, tinted glass, and a waiting list of people who will not say why.', body('suv', { L: 34, W: 15, hood: 9, roof: 14, boxy: 1, gloss: 2, tint: 1, chrome: 1 }), { seats: 7, armor: 60 });
  add('a_sovereign', 'Aldermoor Sovereign LWB', 'Aldermoor', 'luxury', 2031, 265000, 276, 160, 0.64, 84, ['black', 'midnight', 'burgundy', 'champagne'], 0.8,
    'Long wheelbase, two-tone paint, a starlight headliner. You sit in the back of this one.', body('saloon', { L: 36, hl: 11, rl: 12, rw: 4, roofC: '#b9c0c9', hoodOrn: 1, chrome: 1 }));
  add('a_ghostlight', 'Aldermoor Ghostlight', 'Aldermoor', 'luxury', 2031, 385000, 318, 215, 0.8, 90, ['silver', 'british', 'midnight', 'pearl'], 0.4,
    'Coachbuilt grand tourer. Each one takes six months and at least one argument about leather.', body('coupe', { L: 34, hl: 15, ws: 3, rl: 5, rw: 7, chromeBelt: 1, chrome: 1, hoodOrn: 1 }), { seats: 4 });
  add('a_balmoral', 'Aldermoor Balmoral Limousine', 'Aldermoor', 'luxury', 2030, 420000, 250, 120, 0.45, 92, ['black', 'pearl'], 0.3,
    'Six doors and a partition. Hired for weddings, owned by people who are never late because nothing starts without them.', body('saloon', { L: 42, hl: 11, rl: 20, rw: 4, hoodOrn: 1, chrome: 1, limo: 1, tint: 1 }), { seats: 8 });

  /* ---------------- Supercars ---------------- */
  add('val_furia', 'Valenti Furia', 'Valenti', 'super', 2031, 295000, 400, 290, 0.93, 86, ['rosso', 'giallo', 'black', 'white', 'azzurro'], 0.6,
    'V10 behind your head, eight thousand five hundred rpm. The one on the bedroom posters.', body('wedge', {}));
  add('val_notte', 'Valenti Notte', 'Valenti', 'super', 2031, 480000, 414, 300, 0.94, 91, ['black', 'viola', 'midnight', 'verde'], 0.3,
    'The Furia\'s evil sibling. Matte paint, exposed carbon, and a wing you can read from orbit.', body('wedge', { spoiler: 2, vents: 1, rim: '#24232d' }));
  add('val_tempesta', 'Valenti Tempesta SV', 'Valenti', 'super', 2031, 890000, 426, 300, 0.95, 95, ['arancio', 'verde', 'giallo', 'white'], 0.15,
    'Twelve cylinders, scissor doors, a roof scoop. Sets off car alarms by idling.', body('wedge', { L: 34, hl: 11, scoop: 1, spoiler: 1, vents: 1, rim: '#c9a13a' }));
  add('v_zeroone', 'Volta Zero-One', 'Volta', 'super', 2031, 1450000, 440, 300, 0.96, 96, ['pearl', 'azzurro', 'black'], 0.1,
    'Four motors, nineteen hundred horsepower. The fastest thing in the city makes no sound at all.', body('wedge', { L: 33, hl: 9, ws: 6, rl: 5, ev: 1, glassRoof: 1, rim: '#3fe0e8', spoiler: 1 }), { electric: true, fuelCap: 120, econ: 0.4 });
  add('val_imperatore', 'Valenti Imperatore', 'Valenti', 'super', 2031, 2400000, 436, 300, 0.95, 98, ['rosso', 'black', 'gold'], 0.06,
    'Hybrid V12 hypercar. Valenti chooses the buyers; the buyers say thank you.', body('wedge', { L: 34, W: 15, hl: 11, ws: 5, rl: 4, spoiler: 2, vents: 1, stripe: '#e9e6dc', rim: '#c9a13a' }));
  add('val_fulmine', 'Valenti Fulmine "Uno di Nove"', 'Valenti', 'super', 2031, 3200000, 440, 300, 0.97, 100, ['viola', 'rosso', 'white'], 0.02,
    'One of nine. Open cockpit, no windscreen, no excuses. Eight are in vaults. One is for sale.', body('wedge', { L: 33, hl: 12, ws: 2, rl: 3, roof: 7, open: 1, vents: 1, stripe: '#f0c21e', rim: '#24232d' }));

  /* ---------------- Classics & collectibles ---------------- */
  add('c_kaze74', '\'74 Hoshi Kaze Mk1', 'Hoshi', 'classic', 1974, 60000, 250, 130, 0.78, 58, ['orange', 'white', 'yellow', 'green'], 0.3,
    'The original pocket sports car. Pop-up lamps, wooden wheel, weighs less than its owner\'s wallet.', body('coupe', { L: 26, W: 13, hl: 10, ws: 3, rl: 4, rw: 5, gloss: 1, chrome: 1 }), { seats: 2 });
  add('c_goshawk69', '\'69 Kestrel Goshawk R/T', 'Kestrel', 'classic', 1969, 74000, 285, 190, 0.55, 62, ['orange', 'black', 'purple', 'lime'], 0.3,
    'Big-block muscle with a shaker hood. Goes in a straight line like a thrown brick.', body('classic', { L: 33, hl: 13, ws: 3, rl: 6, rw: 6, stripe: '#24232d', scoop: 1, fast: 1 }));
  add('c_riviera63', '\'63 Duquesne Riviera Convertible', 'Duquesne', 'classic', 1963, 96000, 240, 105, 0.48, 66, ['sky', 'cream', 'red', 'mint'], 0.25,
    'Top down on The Strand at sunset. This is what the brochure promised your grandparents.', body('classic', { open: 1, rl: 6, fins: 1, white: 1 }));
  add('c_marauder67', '\'67 Duquesne Marauder', 'Duquesne', 'classic', 1967, 185000, 300, 200, 0.58, 76, ['black', 'crimson', 'british', 'gold'], 0.15,
    'The last great Duquesne before the receivers came. Seven litres, hidden headlamps.', body('classic', { L: 34, hl: 14, ws: 3, rl: 6, rw: 6, fast: 1, scoop: 1 }));
  add('c_starliner59', '\'59 Duquesne Starliner', 'Duquesne', 'classic', 1959, 420000, 232, 95, 0.4, 84, ['pink', 'sky', 'cream', 'mint', 'red'], 0.1,
    'Tail fins you could land a plane on and enough chrome to blind a district.', body('classic', { L: 37, hl: 13, rl: 7, rw: 3, fins: 2, roofC: '#e9e6dc', white: 1 }));
  add('c_silverdawn55', '\'55 Aldermoor Silver Dawn', 'Aldermoor', 'classic', 1955, 1200000, 226, 90, 0.42, 92, ['silver', 'champagne', 'british'], 0.04,
    'Hand-formed aluminium over an ash frame. Every surviving car has a name and a biography.', body('classic', { L: 35, hl: 14, rl: 6, rw: 4, hoodOrn: 1, roofC: '#24232d', pontoon: 1 }));
  add('c_strale71', '\'71 Valenti Strale', 'Valenti', 'classic', 1971, 2900000, 372, 230, 0.8, 97, ['rosso', 'giallo', 'azzurro'], 0.02,
    'The wedge that started it all. Thirty-one built; auction houses keep a list of who has them.', body('wedge', { L: 31, W: 14, hl: 11, ws: 4, rl: 4, gloss: 2, louvres: 1, rim: '#c9a13a', bodyBump: 0, chrome: 1 }), { seats: 2 });
  add('c_phaeton38', '\'38 Duquesne Imperial Phaeton', 'Duquesne', 'classic', 1938, 8500000, 205, 70, 0.34, 100, ['burgundy', 'midnight', 'cream'], 0.01,
    'Coachbuilt for a shipping baron who never collected it. The most valuable automobile in Port Verity.', body('classic', { L: 38, hl: 17, ws: 2, rl: 6, rw: 3, hood: 8, roof: 11, hoodOrn: 1, open: 1, pontoon: 1, spare: 1, white: 1 }));

  /* ---------------- Service & commercial (service:true) ---------------- */
  const svc = (o) => Object.assign({ service: true }, o || {});
  add('s_taxi', 'Kestrel Merlin Cab', 'Kestrel', 'taxi', 2030, 29500, 238, 120, 0.7, 6, ['taxi'], 7,
    'Verity Yellow Cab. The meter starts at $3.20 and so does the conversation.', body('sedan', { sign: 'taxi', checker: 1 }), svc());
  add('s_police', 'Kestrel Merlin Interceptor', 'Kestrel', 'police', 2031, 52000, 330, 240, 0.84, 10, ['white'], 1.5,
    'Verity Police Department pursuit sedan. Faster than it looks, and it looks like trouble.', body('sedan', { bar: 'police', livery: [{ t: 'VPD', c: '#22305a' }], twoTone: '#22305a', push: 1 }), svc());
  add('s_police_suv', 'Kestrel Osprey Patrol', 'Kestrel', 'police', 2031, 61000, 290, 190, 0.68, 10, ['white'], 0.6,
    'VPD supervisor unit. Carries the cones, the coffee and the bad news.', body('suv', { L: 30, hood: 7, roof: 12, bar: 'police', livery: [{ t: 'VPD', c: '#22305a' }], twoTone: '#22305a' }), svc());
  add('s_ambulance', 'Brusk Caravel Ambulance', 'Brusk', 'ambulance', 2030, 98000, 262, 150, 0.56, 8, ['white'], 0.5,
    'Meridia Health emergency unit. If you can hear it, move over.', body('van', { L: 34, bar: 'amb', boxed: 1, boxC: '#f2efe9', band: '#d1423f', cross: 1, win: 0 }), svc());
  add('s_van', 'Brusk Caravel Cargo', 'Brusk', 'van', 2031, 34000, 212, 96, 0.5, 6, ['white', 'silver', 'navy'], 5,
    'The delivery van. A sliding door, a bulkhead and ten cubic metres of somebody else\'s parcels.', body('van', { win: 0, livery: [{ t: 'LHAL', c: '#ffb52e', bg: '#27365f' }, { t: 'FRSH', c: '#ffffff', bg: '#3d7a4c' }, { t: 'BARON', c: '#f0c21e', bg: '#c23a34' }, { t: 'DRIP', c: '#efe8d8', bg: '#74523a' }, { t: 'PING', c: '#ffffff', bg: '#7a4fd0' }, null] }), svc());
  add('s_truck', 'Brusk Dray 7.5t', 'Brusk', 'truck', 2030, 72000, 196, 70, 0.38, 5, ['white', 'red', 'blue'], 3,
    'Box truck with a tail lift. Needs a commercial licence and a wide turning berth.', body('truck', { livery: [{ t: 'LONGHAUL', c: '#ffb52e', bg: '#27365f' }, { t: 'FRESHWAY', c: '#ffffff', bg: '#3d7a4c' }, { t: 'PENNYWISE', c: '#f0c21e', bg: '#6b45a8' }, { t: 'IRONWORKS', c: '#e9e6dc', bg: '#454a57' }, null] }), svc());
  add('s_bus', 'Brusk Metroliner', 'Brusk', 'bus', 2029, 310000, 188, 60, 0.34, 6, ['teal'], 2.5,
    'Verity Metro city bus. Kneels at the kerb, sighs at every stop.', body('bus', { band: '#e8dcba', dest: 1 }), svc());
  add('s_garbage', 'Brusk Scavenger', 'Brusk', 'garbage', 2028, 185000, 170, 55, 0.3, 2, ['green'], 0.8,
    'City sanitation packer. Works Old Saltgate at 5 AM whether you are asleep or not.', body('truck', { L: 40, hopper: 1, boxC: '#3d7a4c', livery: [{ t: 'CITY', c: '#e9e6dc' }] }), svc());

  /* ---------------- class metadata ----------------
     insure: weekly premium as a fraction of vehicle value · upkeep: weekly maintenance as a fraction of value
     license: 'none' | 'moto' | 'car' | 'cdl' · dealer: which showroom type stocks the class */
  D.vehicleClasses = {
    bicycle:    { name: 'Bicycle',        insure: 0,       upkeep: 0.002,  license: 'none', dealer: 'bike' },
    scooter:    { name: 'Scooter',        insure: 0.0010,  upkeep: 0.0015, license: 'none', dealer: 'moto' },
    motorcycle: { name: 'Motorcycle',     insure: 0.0022,  upkeep: 0.0014, license: 'moto', dealer: 'moto' },
    used:       { name: 'Used Car',       insure: 0.0030,  upkeep: 0.0050, license: 'car',  dealer: 'used' },
    economy:    { name: 'Economy Car',    insure: 0.0012,  upkeep: 0.0008, license: 'car',  dealer: 'new' },
    sedan:      { name: 'Sedan',          insure: 0.0012,  upkeep: 0.0008, license: 'car',  dealer: 'new' },
    pickup:     { name: 'Pickup Truck',   insure: 0.0013,  upkeep: 0.0010, license: 'car',  dealer: 'new' },
    suv:        { name: 'SUV',            insure: 0.0013,  upkeep: 0.0010, license: 'car',  dealer: 'new' },
    sports:     { name: 'Sports Car',     insure: 0.0018,  upkeep: 0.0012, license: 'car',  dealer: 'new' },
    luxury:     { name: 'Luxury Vehicle', insure: 0.0015,  upkeep: 0.0012, license: 'car',  dealer: 'exotic' },
    super:      { name: 'Supercar',       insure: 0.0022,  upkeep: 0.0016, license: 'car',  dealer: 'exotic' },
    classic:    { name: 'Collector Car',  insure: 0.0008,  upkeep: 0.0010, license: 'car',  dealer: 'auction' },
    van:        { name: 'Cargo Van',      insure: 0.0014,  upkeep: 0.0010, license: 'car',  dealer: 'fleet' },
    truck:      { name: 'Box Truck',      insure: 0.0016,  upkeep: 0.0012, license: 'cdl',  dealer: 'fleet' },
    bus:        { name: 'Bus',            insure: 0.0016,  upkeep: 0.0012, license: 'cdl',  dealer: null },
    taxi:       { name: 'Taxi',           insure: 0.0020,  upkeep: 0.0012, license: 'car',  dealer: null },
    police:     { name: 'Police Vehicle', insure: 0,       upkeep: 0,      license: 'car',  dealer: null },
    ambulance:  { name: 'Ambulance',      insure: 0,       upkeep: 0,      license: 'car',  dealer: null },
    garbage:    { name: 'Refuse Truck',   insure: 0,       upkeep: 0,      license: 'cdl',  dealer: null }
  };

  /* ---------------- customisation ----------------
     effect: top/accel/brake are multipliers, handling/prestige are added. art: flag understood by HC.art.vehicle
     via o.mods ({tint:true, spoiler:true, rims:'#hex', stripe:'#hex', underglow:'#hex'}); 'colour' = respray (new colour arg).
     price: flat dollars, or pct of the model's list price with a floor (use HC.data.vehicleModPrice(mod, model)). */
  const CARS = ['used', 'economy', 'sedan', 'pickup', 'suv', 'sports', 'luxury', 'super', 'classic', 'van'];
  const MOTOR = CARS.concat(['scooter', 'motorcycle']);
  D.vehicleMods = [
    { id: 'respray',    name: 'Full Respray',        desc: 'Any factory colour, baked and polished.',             pct: 0.02,  min: 400,  effect: { prestige: 1 }, art: 'colour', classes: MOTOR.concat(['bicycle']) },
    { id: 'tint',       name: 'Window Tint',         desc: 'Limo-dark glass. Privacy and a little menace.',       price: 350,             effect: { prestige: 2 }, art: 'tint', classes: CARS },
    { id: 'rims',       name: 'Alloy Wheels',        desc: 'Forged rims in chrome, black, gold or body colour.',  pct: 0.015, min: 900,  effect: { prestige: 4, handling: 0.01 }, art: 'rims', options: ['#d8dee6', '#24232d', '#c9a13a', '#d1423f', '#3fe0e8'], classes: CARS },
    { id: 'stripe',     name: 'Racing Stripes',      desc: 'Twin stripes nose to tail.',                           price: 600,             effect: { prestige: 2 }, art: 'stripe', options: ['#e9e6dc', '#24232d', '#d42b2b', '#f0c21e', '#2f8fe0'], classes: CARS },
    { id: 'spoiler',    name: 'Rear Wing',           desc: 'Downforce you can see from the next block.',          price: 1400,            effect: { handling: 0.03, prestige: 3 }, art: 'spoiler', classes: ['used', 'economy', 'sedan', 'sports', 'luxury', 'super', 'classic'] },
    { id: 'underglow',  name: 'Underglow Kit',       desc: 'Neon tubes under the sills. The Glow approves.',      price: 1100,            effect: { prestige: 3 }, art: 'underglow', options: ['#3ff0ff', '#ff4fa3', '#b6ff3d', '#b05cff', '#ffb52e'], classes: CARS },
    { id: 'turbo',      name: 'Stage 2 Turbo',       desc: 'More boost, bigger intercooler, shorter engine life.', pct: 0.06,  min: 2500, effect: { top: 1.08, accel: 1.18 }, classes: CARS },
    { id: 'exhaust',    name: 'Performance Exhaust', desc: 'Louder, a touch quicker, unpopular at 2 AM.',         pct: 0.012, min: 700,  effect: { accel: 1.05, prestige: 1 }, noise: 1.4, classes: MOTOR },
    { id: 'suspension', name: 'Coilover Suspension', desc: 'Lower, stiffer, sharper turn-in.',                    pct: 0.02,  min: 1200, effect: { handling: 0.06 }, classes: CARS },
    { id: 'brakes',     name: 'Big Brake Kit',       desc: 'Six-pot calipers. Stops like hitting a wall.',        pct: 0.018, min: 1100, effect: { brake: 1.3 }, classes: MOTOR },
    { id: 'tune',       name: 'ECU Remap',           desc: 'A laptop, an hour, and a quietly voided warranty.',   pct: 0.01,  min: 500,  effect: { top: 1.03, accel: 1.07 }, classes: MOTOR },
    { id: 'armor',      name: 'Armour Plating',      desc: 'Ballistic panels and run-flats. Heavy.',              pct: 0.12,  min: 18000, effect: { accel: 0.9, handling: -0.04, prestige: 2 }, armor: 50, classes: ['sedan', 'suv', 'luxury', 'pickup', 'van'] }
  ];
  D.vehicleModPrice = function (mod, model) {
    if (typeof mod === 'string') mod = D.vehicleMods.find((m) => m.id === mod);
    if (typeof model === 'string') model = V[model];
    if (!mod) return 0;
    if (mod.price != null) return mod.price;
    return Math.round(Math.max(mod.min || 0, (model ? model.price : 0) * mod.pct) / 50) * 50;
  };
  /* effective stats for an owned vehicle: HC.data.vehicleStats(modelId, {mods:[ids], cond}) */
  D.vehicleStats = function (modelId, own) {
    const m = V[modelId]; if (!m) return null;
    const s = { top: m.top, accel: m.accel, brake: m.brake, handling: m.handling, prestige: m.prestige };
    const mods = (own && own.mods) || [];
    for (const id of Array.isArray(mods) ? mods : Object.keys(mods)) {
      const md = D.vehicleMods.find((x) => x.id === id); if (!md) continue; const e = md.effect || {};
      if (e.top) s.top *= e.top; if (e.accel) s.accel *= e.accel; if (e.brake) s.brake *= e.brake;
      if (e.handling) s.handling += e.handling; if (e.prestige) s.prestige += e.prestige;
    }
    const cond = own && own.cond != null ? own.cond : 100, k = 0.72 + 0.28 * Math.min(1, cond / 80);
    s.top *= k; s.accel *= k; s.handling = Math.max(0.2, Math.min(0.99, s.handling * (0.85 + 0.15 * Math.min(1, cond / 70))));
    s.prestige = Math.max(0, Math.min(100, Math.round(s.prestige * (0.4 + 0.6 * cond / 100))));
    return s;
  };
  /* models a showroom type sells: 'bike' | 'moto' | 'used' | 'new' | 'exotic' | 'auction' | 'fleet' */
  D.vehiclesFor = function (dealer) {
    return Object.values(V).filter((m) => (D.vehicleClasses[m.cls] || {}).dealer === dealer && (!m.service || dealer === 'fleet')).sort((a, b) => a.price - b.price);
  };
})();
