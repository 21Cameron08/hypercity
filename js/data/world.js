/* HYPERCITY — world bible. The shared canon every content file draws from:
   the city, its districts, its listed companies, banks and marquee brands. */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;

  D.city = {
    name: 'Port Verity', nick: 'the Verity', motto: 'Truth in Trade', founded: 1871,
    history: 'A salt harbour turned cannery town turned money town. The canneries on Saltgate closed in the sixties, ' +
      'the Crown Exchange opened its trading floor in the same decade, and the city has argued about which of the two it really is ever since.',
    currency: '$', area: 'Verity Bay', paper: 'The Verity Ledger', tv: 'VNN 6', metro: 'Verity Metro', carrier: 'VeriCell'
  };

  /* propValue: real-estate multiplier · crime 0..1 · wealth 1..5 · foot/traffic 0..1 (base density) */
  D.districts = {
    downtown:   { id: 'downtown',   name: 'Crown Exchange',   kind: 'Financial District',     color: '#5d86c9', propValue: 2.4, crime: 0.15, wealth: 4, foot: 0.9, traffic: 0.9, lamp: '#dfeaff',
                  blurb: 'Glass, granite and people who walk fast. The trading floor bell still rings at 9:30.' },
    oldtown:    { id: 'oldtown',    name: 'Old Saltgate',     kind: 'Old Town',               color: '#b0603f', propValue: 0.8, crime: 0.35, wealth: 2, foot: 0.6, traffic: 0.45, lamp: '#ffc880',
                  blurb: 'Brick walk-ups over family shops. Everybody knows whose grandfather owned what.' },
    ent:        { id: 'ent',        name: 'The Glow',         kind: 'Entertainment District', color: '#e0509c', propValue: 1.3, crime: 0.45, wealth: 3, foot: 0.7, traffic: 0.6, lamp: '#ff9ad0',
                  blurb: 'Lumen Street by daylight is a hangover. After sunset it is the reason people move here.' },
    industrial: { id: 'industrial', name: 'Rustwater',        kind: 'Industrial District',    color: '#8a8478', propValue: 0.55, crime: 0.55, wealth: 1, foot: 0.3, traffic: 0.55, lamp: '#ffb060',
                  blurb: 'Forklifts, shift horns and the last honest lunch counters in the city.' },
    intl:       { id: 'intl',       name: 'Tradewinds',       kind: 'International District', color: '#e2a03a', propValue: 0.95, crime: 0.25, wealth: 2, foot: 0.8, traffic: 0.4, lamp: '#ffd27a',
                  blurb: 'Forty cuisines in nine blocks, named for the families who came in on the trade ships.' },
    waterfront: { id: 'waterfront', name: 'The Strand',       kind: 'Waterfront',             color: '#3fb6c2', propValue: 1.7, crime: 0.12, wealth: 4, foot: 0.6, traffic: 0.35, lamp: '#fff0c8',
                  blurb: 'Boardwalk, salt air and rents that assume you own a boat.' },
    hills:      { id: 'hills',      name: 'Aurelia Heights',  kind: 'Luxury Hills',           color: '#e8c95a', propValue: 5.5, crime: 0.05, wealth: 5, foot: 0.15, traffic: 0.2, lamp: '#fff6da',
                  blurb: 'Hedges taller than you, gates taller than the hedges. The view is the point.' },
    suburb:     { id: 'suburb',     name: 'Millbrook',        kind: 'Suburbs',                color: '#7fb069', propValue: 1.15, crime: 0.07, wealth: 3, foot: 0.3, traffic: 0.22, lamp: '#ffe9c0',
                  blurb: 'Front gardens, driveways and one strip mall. Twenty minutes from everything, which is the whole idea.' },
    yards:      { id: 'yards',      name: 'The Yards',        kind: 'Arena District',         color: '#c96a3a', propValue: 0.75, crime: 0.3, wealth: 2, foot: 0.3, traffic: 0.3, lamp: '#ffc070',
                  blurb: 'The steel mill that Millbrook was named for, now an arena with the old name still painted on the roof. Quiet all week, then twelve thousand people at once.' }
  };

  /* Listed companies on the Verity Stock Exchange (VSE). sim/market.js adds fundamentals keyed by tk. */
  D.corps = [
    { tk: 'PNGO', name: 'Pingo Systems',            sector: 'Technology',    blurb: 'Phones, tablets and the OS half the city scrolls on.' },
    { tk: 'HLXR', name: 'Helixr Labs',              sector: 'Technology',    blurb: 'Cloud, chips and laptops. Burns cash like it is a feature.' },
    { tk: 'ARCD', name: 'Arcadia Interactive',      sector: 'Entertainment', blurb: 'Maker of the Arcadia Vex console and the arcades on Lumen Street.' },
    { tk: 'KSTL', name: 'Kestrel Motor Works',      sector: 'Automotive',    blurb: 'Sensible cars for sensible money. Built in Rustwater since 1948.' },
    { tk: 'VLNT', name: 'Valenti Automobili',       sector: 'Automotive',    blurb: 'Hand-built supercars. Makes nine hundred a year and regrets each sale.' },
    { tk: 'BRSK', name: 'Brusk Truck & Utility',    sector: 'Automotive',    blurb: 'Pickups, vans and anything with a tow hitch.' },
    { tk: 'FVNB', name: 'First Verity National',    sector: 'Banking',       blurb: 'The city\'s oldest bank. Marble lobby, fees to match.' },
    { tk: 'AURM', name: 'Aurum Private Holdings',   sector: 'Banking',       blurb: 'Private banking for people who never ask the price.' },
    { tk: 'SPIR', name: 'Spire Property Trust',     sector: 'Real Estate',   blurb: 'Owns a third of the Crown Exchange skyline.' },
    { tk: 'HVNR', name: 'Havenrow Residential',     sector: 'Real Estate',   blurb: 'Landlord to forty thousand apartments. Not all of them leak.' },
    { tk: 'FRSH', name: 'FreshWay Markets',         sector: 'Retail',        blurb: 'Supermarkets with a green awning in every district.' },
    { tk: 'PNWS', name: 'Pennywise Stores',         sector: 'Retail',        blurb: 'Discount everything. Does best when times are worst.' },
    { tk: 'SOLV', name: 'Solvane Energy',           sector: 'Energy',        blurb: 'Fuel stations and refineries along the bay.' },
    { tk: 'BRGT', name: 'Brightgrid Utilities',     sector: 'Energy',        blurb: 'Keeps the lights on and sends the bill.' },
    { tk: 'NEON', name: 'Neon Mile Entertainment',  sector: 'Entertainment', blurb: 'Casinos, clubs and venues across The Glow.' },
    { tk: 'STRL', name: 'Starlight Pictures',       sector: 'Entertainment', blurb: 'Studio and cinema chain. Lives and dies by its summer.' },
    { tk: 'HLCY', name: 'Halcyon Hotels & Resorts', sector: 'Hospitality',   blurb: 'Business hotels downtown, resorts on The Strand.' },
    { tk: 'BUNB', name: 'Bun Baron',                sector: 'Hospitality',   blurb: 'Burgers by the million. The crown logo is everywhere.' },
    { tk: 'DRIP', name: 'Drip Theory Coffee',       sector: 'Hospitality',   blurb: 'Third-wave coffee chain that started in a Saltgate garage.' },
    { tk: 'IRNW', name: 'Ironworks Consolidated',   sector: 'Manufacturing', blurb: 'Steel, castings and heavy fabrication.' },
    { tk: 'LHAL', name: 'Longhaul Logistics',       sector: 'Manufacturing', blurb: 'Warehouses, trucks and the port contract.' },
    { tk: 'MASN', name: 'Maison Aurelle',           sector: 'Luxury Goods',  blurb: 'Couture house. A coat costs more than a used car.' },
    { tk: 'VNTR', name: 'Vantier & Fils',           sector: 'Luxury Goods',  blurb: 'Watchmakers and jewellers since 1889.' },
    { tk: 'MRDA', name: 'Meridia Health',           sector: 'Healthcare',    blurb: 'Runs Verity General and insures most of the people in it.' }
  ];

  /* Retail banks. sim/bank.js adds account products + loan terms keyed by id. */
  D.banks = [
    { id: 'fvn',   name: 'First Verity National', short: 'First Verity', color: '#2c5aa0', tk: 'FVNB', blurb: 'Branches everywhere, fees everywhere.' },
    { id: 'tcu',   name: 'Tidewater Credit Union', short: 'Tidewater CU', color: '#2f8a6a', blurb: 'Member-owned. Kind to thin wallets.' },
    { id: 'aurum', name: 'Aurum Private Bank',    short: 'Aurum',        color: '#b8922e', tk: 'AURM', blurb: 'By minimum balance only.' },
    { id: 'ping',  name: 'PingPay',               short: 'PingPay',      color: '#7a4fd0', tk: 'PNGO', blurb: 'App-only bank. No branches, no small talk.' }
  ];

  /* Marquee brands other files should reuse rather than reinvent (catalog + vehicles add many more). */
  D.canon = {
    carMakers: ['Kestrel', 'Brusk', 'Valenti', 'Hoshi', 'Aldermoor', 'Volta', 'Duquesne', 'Rocino', 'Zipp', 'Pedalwerk'],
    fashion: ['Basix', 'Halfpipe', 'KRSH', 'Nightshift Supply', 'Stride', 'Harbor & Thread', 'Castellane', 'Orsini', 'Maison Aurelle', 'Sable & Crown'],
    watches: ['Tikr', 'Marlowe', 'Vantier & Fils'],
    tech: ['Pingo', 'Helixr', 'Arcadia', 'Boomr', 'Lumenix', 'Okto'],
    home: ['Flatpak', 'Nordhaus', 'Atelier Brume'],
    food: ['Bun Baron', 'Drip Theory', 'FreshWay', 'Pennywise', 'Zap! Energy', 'Saltgate Brewing']
  };
})();
