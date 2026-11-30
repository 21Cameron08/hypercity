/* HYPERCITY — writing, part 1 of 4: text engine, names, nicknames, personality traits.
   LOAD ORDER: text_core.js, then text_dialogue.js, text_news.js, text_flavor.js (any order after core).

   HC.text.fill(str, vars)            replace {token}s. Unknown tokens fall back to sensible defaults — never leaves a brace.
   HC.text.pick(keyOrArray, vars, rng) random filled line. key is a dotted pool key looked up in HC.data.dialogue, or
                                       prefixed: 'social.brag', 'msg.landlord.rent_due', 'flavor.tips', 'news.biz_open'.
                                       News pools return {head, body} (both filled). Pass an HC.RNG for determinism;
                                       without one, the same line is never served twice in a row from a pool.
   HC.text.pool(key)                   the raw array (or [] if missing).   HC.text.has(key)
   HC.text.timeOfDay(hour?)            'morning' | 'afternoon' | 'evening' | 'night'
   HC.text.name(rng, g?)               -> {first, last, g:'f'|'m'|'n', full}
   HC.text.handle(fullName, rng)       -> '@marisol.v' style Loop username
   HC.text.nick(rng)                   -> underworld street name

   Pools are FLAT objects keyed by dotted strings: HC.data.dialogue['greet.stranger'] = [ ... ].  */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;
  const W = (s) => s.trim().split(/\s+/).map((x) => x.replace(/_/g, ' '));
  const T = (HC.text = {});
  /* L`...` : one line per row. Shared by the other text files. */
  T.L = (s) => (Array.isArray(s) ? s[0] : s).split('\n').map((x) => x.trim()).filter(Boolean);
  /* N`head | body` rows -> [{head, body}] */
  T.N = (s) => T.L(s).map((r) => { const i = r.indexOf(' | '); return i < 0 ? { head: r, body: '' } : { head: r.slice(0, i).trim(), body: r.slice(i + 3).trim() }; });

  T.timeOfDay = function (h) { h = h == null ? (HC.state ? HC.time.hour : 9) : h; return h >= 5 && h < 12 ? 'morning' : h < 17 && h >= 12 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night'; };
  const DEF = {
    city: () => (D.city && D.city.name) || 'Port Verity', nick: () => (D.city && D.city.nick) || 'the Verity',
    paper: () => (D.city && D.city.paper) || 'The Verity Ledger', tv: () => (D.city && D.city.tv) || 'VNN 6', metro: () => (D.city && D.city.metro) || 'Verity Metro',
    player: () => (HC.state && HC.state.player && HC.state.player.name) || 'friend',
    time: () => T.timeOfDay(), day: () => (HC.state ? HC.time.DAYS_LONG[HC.time.dow] : 'Saturday'),
    weather: 'weather', npc: 'someone', npc2: 'a neighbour', district: 'the neighbourhood', street: 'Lumen Street', job: 'work', workplace: 'work',
    biz: 'a place round the corner', owner: 'the owner', place: 'it', brand: 'the brand', product: 'the new release', price: '$99', amount: '$1,000',
    pct: '3%', team: 'the Herons', rival: 'the Ironclads', score: '24-17', celeb: 'a famous face', corp: 'a local firm', tk: 'VSE', venue: 'the Foghorn Room',
    event: 'the festival', property: 'a hillside estate', band: 'Low Tide Choir', movie: 'Salt on the Glass', count: 'a dozen', line: 'the Bay Line',
    handle: '@verity.local', gift: 'this', item: 'the goods', crew: 'the crew', car: 'a Kestrel Finch', rent: '$280', hours: 'an hour', address: 'the usual place', bank: 'your bank', balance: '$12.40', shift: '9:00 AM'
  };
  T.defaults = DEF;
  T.fill = function (str, vars) {
    if (str == null) return '';
    return String(str).replace(/\{(\w+)\}/g, (m, k) => {
      let v = vars && vars[k];
      if (v == null) { v = DEF[k]; if (typeof v === 'function') v = v(); }
      return v == null ? '' : String(v);
    });
  };
  const SRC = { social: 'socialText', msg: 'msgText', flavor: 'flavor', news: 'newsText' };
  T.pool = function (key) {
    if (Array.isArray(key)) return key;
    let p = D.dialogue && D.dialogue[key]; if (p) return p;
    const i = key.indexOf('.');
    if (i > 0) {
      const src = D[SRC[key.slice(0, i)]], rest = key.slice(i + 1);
      if (src) {
        if (Array.isArray(src[rest])) return src[rest];
        let o = src; for (const part of rest.split('.')) o = o && o[part];   /* nested: flavor.billboards.kestrel */
        if (Array.isArray(o)) return o;
      }
    }
    for (const s in SRC) { const src = D[SRC[s]]; if (src && Array.isArray(src[key])) return src[key]; }
    return [];
  };
  T.has = (key) => T.pool(key).length > 0;
  const lastPick = new Map();
  T.pick = function (key, vars, rng) {
    const p = T.pool(key); if (!p.length) return '';
    let i;
    if (rng) i = rng.i(p.length);
    else { i = Math.floor(Math.random() * p.length); if (p.length > 1 && lastPick.get(p) === i) i = (i + 1) % p.length; lastPick.set(p, i); }
    const v = p[i];
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = typeof v[k] === 'string' ? T.fill(v[k], vars) : v[k]; return o; }
    return T.fill(v, vars);
  };
  T.name = function (rng, g) {
    rng = rng || HC.rng; const N = D.names;
    if (!g) { const r = rng.f(); g = r < 0.47 ? 'f' : r < 0.94 ? 'm' : 'n'; }
    const first = rng.f() < 0.08 ? rng.pick(N.first.n) : rng.pick(N.first[g]), last = rng.pick(N.last);
    return { first, last, g, full: first + ' ' + last };
  };
  T.handle = function (full, rng) {
    rng = rng || HC.rng; const p = String(full).toLowerCase().replace(/[^a-z \-]/g, '').split(/[ \-]+/).filter(Boolean);
    const f = p[0] || 'verity', l = p[p.length - 1] || 'local', n = rng.i(90) + 10;
    const forms = [f + '.' + l[0], f + '_' + l, f[0] + l, f + n, l + '.' + f, 'its' + f, f + 'in' + 'pv', 'the.real.' + f, f + '_' + rng.pick(['saltgate', 'onlumen', 'rustwater', 'strand', 'verity', 'tradewinds', 'pv', 'bayside'])];
    return '@' + rng.pick(forms);
  };
  T.nick = (rng) => (rng || HC.rng).pick(D.nicknames);

  /* ---------------- names ---------------- */
  D.names = {
    first: {
      f: W(`Aaliyah Abena Adaeze Adriana Agnes Aiko Aisha Alejandra Alma Amara Amelia Amina Ana Anika Anjali Annika Antonia Anya Aroha Astrid
        Ayesha Beatriz Bianca Birgit Bridget Camila Carmen Catalina Celeste Chiamaka Chloe Chiara Claire Clementine Daniela Daphne Deja Delphine Diana Dolores
        Eleni Elif Elena Eloise Esperanza Esther Fatima Farah Fernanda Fiona Florence Freya Gabriela Giulia Grace Greta Gwen Hana Hannah Harriet
        Helga Hye-jin Ifeoma Imani Ines Ingrid Irene Isabel Ivana Jamila Jasmine Jia Joanna Josephine Joy Juana Julia Kalani Kamala Katarzyna
        Keiko Kemi Kiara Kirra Lakshmi Laila Lani Lara Latoya Leila Lena Leticia Lin Lola Lorraine Lucia Luz Lydia Madhu Mahina
        Mai Malia Marcela Margot Maria Marisol Marta Maya Mei Mercy Mina Minh-anh Mira Miriam Moana Monique Nadia Naledi Naomi Natasha
        Nayeli Neha Ngozi Nia Nicole Nina Noor Nora Odette Olga Olivia Oluchi Paloma Parisa Patrice Paulina Pearl Penelope Petra Priya
        Rachel Rania Renata Rosa Rosalind Roxanne Ruth Sabine Sadia Saoirse Sakura Salma Samira Sana Sandra Selin Shabnam Shanice Shirin Simone
        Sina Siobhan Sofia Soo-ah Stella Sunita Svetlana Tamar Tanisha Tatiana Thandi Thuy Valentina Vera Veronika Victoria Wanjiru Wei Winnie Xiomara
        Yara Yasmin Yuki Yuna Zainab Zara Zofia Zuri Ottilie Mirembe Halima Ximena Bronwyn Dagny`),
      m: W(`Aarav Abdi Adebayo Adrian Ahmed Akio Alasdair Alejandro Alexei Ali Amadou Amir Anders Andre Angelo Anton Arjun Armando Arturo Asher
        Ayodele Babajide Baptiste Bashir Benedict Bilal Bogdan Boris Bruno Caleb Carlos Cedric Cesar Chidi Cormac Cyrus Dae-ho Damian Daniel Darius
        Darnell Davide Deepak Demetrius Desmond Diego Dmitri Dominic Eamon Edgar Eduardo Elias Emeka Emil Enrique Enzo Ephraim Esteban Ewan Fabio
        Faisal Farid Felipe Felix Finn Francisco Gareth Gaspard Giorgos Giovanni Goran Gustavo Hamza Hao Harold Haruto Hassan Hector Henrik Hiroshi
        Hugo Ibrahim Idris Ignacio Ikaika Isaac Ivan Jabari Jamal Javier Jerome Jin Joaquin Jomo Jonas Jorge Jun Kareem Kaveh Kazuo
        Keanu Kelechi Kenji Khalil Kofi Kwame Lars Laszlo Leandro Leon Liam Lorenzo Luca Luis Maceo Malik Manuel Marco Marcus Mateo
        Matthias Mehmet Miguel Milan Minh Mohammed Musa Nasir Nathaniel Nikolai Nnamdi Noah Obinna Omar Orlando Oscar Otis Pablo Paolo Pavel
        Pedro Percival Rafael Rahul Rajesh Ramon Rashid Raul Reggie Reza Ricardo Rohan Roland Ruben Rustam Samir Santiago Sebastian Sergei Seung-woo
        Silas Sione Stefan Sunil Tadeusz Takeshi Tariq Tavita Teodor Thabo Theo Tomas Tunde Ulises Viktor Vikram Vincent Walter Wei-jun Wendell
        Xavier Yusuf Zoran Osvaldo Lachlan Tevita Ignatius Bartholomew Kwabena Yevgeni`),
      n: W(`Alex Ari Ash Avery Blair Cam Casey Charlie Dakota Dana Devon Drew Eden Ellis Emerson Finley Frankie Gray Harper Indigo
        Jamie Jesse Jordan Jules Kai Kit Lane Lee Linden Lux Max Micah Morgan Noel Nico Oakley Parker Phoenix Quinn Reese
        Remy Riley River Robin Rowan Sage Sam Sasha Shay Sky Sol Tatum Taylor Toby Val Wren`)
    },
    last: W(`Abara Abdullah Acheampong Adeyemi Aguilar Ahn Akhtar Alvarez Amari Andersson Antonelli Aoki Appiah Aquino Arslan Asante Ashworth Bajwa Balogun Banerjee
      Baptiste Barzani Bautista Becker Bello Bergstrom Bianchi Blackwood Boateng Bose Bragg Brennan Cabrera Callahan Campos Cardoso Castellanos Castillo Cavanagh Chanda
      Chatterjee Chen Chikwanha Cho Chowdhury Clarke Cohen Contreras Costa Cruz Da_Silva Dang Dasgupta De_Luca Delacroix Demir Desai Diallo Dimitrov Dlamini
      Doyle Drummond Dubois Duarte Eze Fagerlund Falcone Farouk Fernandez Ferreira Fitzgerald Flores Fofanah Fontaine Fujimoto Gallagher Garcia Gebre Georgiou Ghosh
      Goldberg Gomez Gonzaga Grabowski Greene Guerrero Gupta Gutierrez Haddad Halloran Hamid Han Hargrove Hashemi Hayashi Hendricks Hernandez Hoang Holloway Horvat
      Hosseini Hussain Ibarra Ifeanyi Igwe Ishikawa Ivanov Iyer Jablonski Jackson Jankowski Jaramillo Jeong Johansson Joshi Jovanovic Kahale Kamara Kang Kapoor
      Karimi Kaya Keane Kekoa Khan Kim Kimura Kipkemboi Klein Kobayashi Kovac Kowalski Krishnan Kruger Kurosawa Kwon Lambert Larsen Leblanc Lefebvre
      Li Lim Lindqvist Liu Lopez Lund MacAllister Madrigal Mahlangu Maldonado Malik Mancini Marchetti Markovic Marquez Martel Matsuda Mbeki Mensah Mercer
      Meyer Mishra Mohammadi Molina Montoya Moreau Moretti Morita Mukherjee Mwangi Nair Nakamura Navarro Ndlovu Nel Ngata Nguyen Nikolaidis Noorani Novak
      Nwosu Nyambura Oduya Okafor Okonkwo Olawale Oliveira Olsen Omondi O'Rourke Ortega Osei Otieno Ozturk Pacheco Paek Palmer Pandey Papadakis Park
      Patel Paredes Pereira Petrov Pham Phiri Popescu Prasad Quigley Quintero Rahman Ramirez Rao Rasmussen Reddy Reyes Ricci Rinaldi Rivera Rojas
      Romano Rosales Rossi Roux Rubio Sadeghi Saito Salazar Sandoval Santos Sarkar Sato Schmidt Schwartz Sepulveda Shah Sharma Shevchenko Shin Silva
      Singh Sithole Sokolov Solberg Soto Stavros Suarez Sullivan Suzuki Takahashi Tamura Tanaka Tavares Tembo Thackeray Tiwari Torres Tran Tupou Uchida
      Umeh Valdez Van_Dijk Vargas Vasquez Vega Verma Villanueva Volkov Vu Wachira Wainwright Walker Wang Watanabe Weiss Whitlock Williams Wojcik Wong
      Wu Yamamoto Yang Yildiz Yoon Yusuf Zamora Zapata Zhang Zhou Zielinski Zulu Abernathy Okeke Lindahl Tuilagi Marsh Pellegrino Hale Quist`)
  };
  D.nicknames = ['Two-Tone', 'Ledger', 'Brine', 'Switch', 'Dutch', 'Fathom', 'Halfday', 'Kettle', 'Loose Change', 'Matchbook', 'Nines', 'Oyster', 'Penny Black',
    'Quiet Tom', 'Radio', 'Salt', 'Tallow', 'Uptown', 'Velvet', 'Whisper', 'Yardbird', 'Zipper', 'Ballast', 'Crowbar', 'Dimes', 'Echo', 'Ferry', 'Gasket', 'Hush',
    'Inkwell', 'Jackpot', 'Knuckles', 'Lamplight', 'Mooring', 'Needle', 'Odds', 'Pilot', 'Quarter-Tank', 'Rivet', 'Socket', 'Tin Roof', 'Undertow', 'Vinegar', 'Wick',
    'Low Tide', 'Second Shift', 'The Notary', 'Auntie', 'Cashmere', 'Deadbolt', 'Egret', 'Foghorn', 'Greenlight', 'Half-Past', 'Idle', 'Jitney', 'Keel', 'Lockjaw',
    'Mittens', 'Nightcap', 'Overdraft', 'Paperweight', 'Receipt', 'Sixpence', 'Turnstile', 'Big Tuesday', 'The Accountant', 'Gull', 'Slow Clap', 'Mr. Thursday'];

  /* ---------------- personality traits ----------------
     Tag vocabulary (shared with product cats/shelves + activities): */
  D.traitTags = ['food', 'coffee', 'books', 'jewelry', 'watch', 'sneakers', 'flowers', 'cars', 'art', 'music', 'drinks', 'tech', 'fitness', 'games',
    'luxury', 'cheap', 'nightlife', 'quiet', 'clothing', 'collectible', 'sweets', 'tools', 'plants', 'home', 'gambling', 'outdoors'];
  const tr = (id, name, desc, likes, dislikes) => ({ id, name, desc, likes: likes.split(' '), dislikes: dislikes.split(' ') });
  D.traits = [
    tr('frugal', 'Frugal', 'Knows the price of everything and resents most of it.', 'cheap food home tools', 'luxury jewelry nightlife gambling'),
    tr('flashy', 'Flashy', 'If nobody saw it, it did not happen.', 'luxury jewelry watch sneakers cars clothing', 'cheap quiet books'),
    tr('bookish', 'Bookish', 'Has opinions about translations.', 'books coffee quiet art', 'nightlife gambling fitness'),
    tr('gossip', 'Gossip', 'The neighbourhood newsletter, unprinted.', 'coffee drinks sweets flowers', 'quiet tools'),
    tr('hustler', 'Hustler', 'Three side gigs and a pitch for a fourth.', 'tech watch coffee cars', 'quiet plants'),
    tr('homebody', 'Homebody', 'Their couch has a dent with their name on it.', 'home plants food quiet games', 'nightlife gambling outdoors'),
    tr('romantic', 'Romantic', 'Still believes in handwritten notes.', 'flowers jewelry music sweets art', 'cheap tools'),
    tr('cynic', 'Cynic', 'Assumes the worst and is often on time for it.', 'drinks books quiet coffee', 'flowers luxury sweets'),
    tr('gearhead', 'Gearhead', 'Can identify an engine by its cough.', 'cars tools tech', 'flowers art jewelry'),
    tr('foodie', 'Foodie', 'Plans the day around the next meal.', 'food sweets drinks coffee', 'cheap fitness'),
    tr('gymrat', 'Gym Rat', 'Counts protein, reps and little else.', 'fitness sneakers outdoors food', 'sweets drinks gambling'),
    tr('nightowl', 'Night Owl', 'Peaks at 1 AM. Do not call before noon.', 'nightlife music drinks coffee games', 'quiet outdoors plants'),
    tr('status', 'Status-Seeker', 'Reads labels before reading people.', 'luxury watch jewelry clothing cars art', 'cheap tools'),
    tr('softhearted', 'Soft-Hearted', 'Feeds every stray on the block.', 'flowers plants sweets books food', 'gambling luxury'),
    tr('hothead', 'Hothead', 'Zero to shouting in under a block.', 'fitness cars drinks games', 'quiet books flowers'),
    tr('schemer', 'Schemer', 'Always working an angle you cannot see yet.', 'watch tech gambling drinks luxury', 'cheap plants'),
    tr('artist', 'Artist', 'Sees the city as an unfinished canvas.', 'art music books coffee plants', 'luxury gambling tools'),
    tr('techie', 'Techie', 'Has a spreadsheet for their spreadsheets.', 'tech games coffee collectible', 'outdoors flowers jewelry'),
    tr('gambler', 'Gambler', 'Due for a win. Has been for years.', 'gambling drinks nightlife watch', 'quiet books plants'),
    tr('oldtimer', 'Old-Timer', 'Remembers when Saltgate smelled like fish and money.', 'quiet books food drinks tools', 'tech nightlife luxury'),
    tr('workaholic', 'Workaholic', 'Considers lunch a scheduling error.', 'coffee tech watch quiet', 'nightlife games gambling'),
    tr('dreamer', 'Dreamer', 'One big idea away from everything changing.', 'books art music outdoors', 'tools cheap'),
    tr('joker', 'Joker', 'Will not let a silence go unpunished.', 'games drinks food nightlife sweets', 'quiet luxury'),
    tr('outdoorsy', 'Outdoorsy', 'Would rather be on the bay.', 'outdoors fitness plants food', 'nightlife tech gambling')
  ];
  D.traitById = {}; for (const t of D.traits) D.traitById[t.id] = t;
  D.dialogue = D.dialogue || {}; D.newsText = D.newsText || {}; D.socialText = D.socialText || {}; D.msgText = D.msgText || {}; D.flavor = D.flavor || {};
})();
