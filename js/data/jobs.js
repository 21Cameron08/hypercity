/* HYPERCITY — job definitions. Every id used in data/city.js `jobs:[...]` (plus taxi) is defined here.

   HC.data.jobs[id] = {
     id, name, tier:'entry'|'skilled'|'pro', family (interview question family), desc,
     ladder: [{title, pay, type:'hour'|'salary', shifts (total shifts in this job needed to reach the NEXT rung)}],
     hours (per shift), window:[h0, h1] (clock-in allowed between these hours; may wrap midnight), days:[0..6] (0 = Mon),
     min (shifts per week or you get a warning),
     requires: {quals:[ids], skills:{k: level}, cleanRecord, prestige, exp:{job|tier, shifts}},
     work: {mode:'minigame'|'world', game | task, alt:[games rotated by day], lvl (base difficulty), secs},
     tips (fraction of base pay earned as cash tips at a perfect score), commission (same, for sales/broker work),
     uniform (art uniform name), traits (what the interviewer wants), drain:{energy, stress, hygiene, fun}, skillXp:{skill: xp}
   }
   Salaried pay per shift = annual / 80.  All pay is multiplied by HC.econ.wages at pay time.                          */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;
  const J = (D.jobs = {});
  const WEEK = [0, 1, 2, 3, 4], ALL = [0, 1, 2, 3, 4, 5, 6];
  const lad = (type, rows) => rows.map((r) => ({ title: r[0], pay: r[1], type, shifts: r[2] || 0 }));
  function job(id, name, tier, family, o) {
    J[id] = Object.assign({ id, name, tier, family, hours: tier === 'pro' ? 8 : 6, window: [6, 18], days: ALL, min: tier === 'entry' ? 3 : 4, requires: {}, tips: 0, commission: 0, traits: [], drain: { energy: 6, stress: 6 }, skillXp: {} }, o);
  }

  /* ---------------- entry level ---------------- */
  job('fastfood', 'Fast-food crew', 'entry', 'service', {
    desc: 'Build burgers to the ticket at Bun Baron. The fryer timer does not care how you feel.',
    ladder: lad('hour', [['Crew Member', 12.5, 4], ['Crew Trainer', 14, 10], ['Shift Lead', 16.5, 20], ['Assistant Manager', 20.5]]),
    window: [6, 21], work: { mode: 'minigame', game: 'orders', lvl: 1, secs: 55 }, uniform: 'bunbaron', traits: ['punctual', 'friendly'],
    drain: { energy: 9, stress: 9, hygiene: 10 }, skillXp: { cooking: 14 }
  });
  job('server', 'Restaurant server', 'entry', 'service', {
    desc: 'Run plates from the pass to the right table before the guests start looking at their watches. Lives on tips.',
    ladder: lad('hour', [['Server', 11, 4], ['Senior Server', 13, 10], ['Head Waiter', 16, 22], ["Maitre d'", 21.5]]),
    window: [10, 21], work: { mode: 'world', task: 'serve', game: 'serve', lvl: 1, secs: 70 }, tips: 0.75, uniform: 'server', traits: ['friendly', 'calm'],
    drain: { energy: 10, stress: 8, hygiene: 5 }, skillXp: { charisma: 12 }
  });
  job('cashier', 'Cashier', 'entry', 'service', {
    desc: 'Scan, bag, count change. The queue is always exactly one person longer than your patience.',
    ladder: lad('hour', [['Cashier', 13, 4], ['Senior Cashier', 14.5, 10], ['Head Cashier', 17, 20], ['Front-End Supervisor', 21]]),
    window: [6, 20], work: { mode: 'minigame', game: 'register', lvl: 1, secs: 55 }, uniform: 'freshway', traits: ['honest', 'punctual'],
    drain: { energy: 6, stress: 8 }, skillXp: { charisma: 6, intellect: 6 }
  });
  job('stocker', 'Shelf stocker', 'entry', 'trade', {
    desc: 'Carry cases from the back to the shelf that needs them. Honest, repetitive, quiet.',
    ladder: lad('hour', [['Stocker', 13.5, 4], ['Senior Stocker', 15, 10], ['Receiving Lead', 17.5, 20], ['Stock Supervisor', 21]]),
    window: [5, 19], work: { mode: 'world', task: 'haul', game: 'stock', lvl: 1, secs: 65 }, uniform: 'freshway', traits: ['reliable', 'hardworking'],
    drain: { energy: 12, stress: 4, hygiene: 6 }, skillXp: { fitness: 12 }
  });
  job('retail', 'Retail associate', 'entry', 'sales', {
    desc: 'Fold, face, ring up and occasionally talk someone into the nicer one.',
    ladder: lad('hour', [['Sales Associate', 13.5, 4], ['Senior Associate', 15.5, 10], ['Keyholder', 18.5, 20], ['Store Manager', 25]]),
    window: [9, 19], work: { mode: 'minigame', game: 'register', alt: ['register', 'stock', 'sales'], lvl: 1, secs: 55 }, commission: 0.15, traits: ['friendly', 'stylish'],
    drain: { energy: 6, stress: 6 }, skillXp: { charisma: 10 }
  });
  job('barista', 'Barista', 'entry', 'service', {
    desc: 'Pull shots and steam milk to order. Regulars tip; tourists photograph the latte art and leave.',
    ladder: lad('hour', [['Barista', 13, 4], ['Senior Barista', 14.5, 10], ['Shift Supervisor', 17, 20], ['Cafe Manager', 22.5]]),
    window: [5, 17], work: { mode: 'minigame', game: 'orders', lvl: 1, secs: 55 }, tips: 0.4, uniform: 'drip', traits: ['friendly', 'fast'],
    drain: { energy: 7, stress: 7, hygiene: 4 }, skillXp: { cooking: 8, charisma: 6 }
  });
  job('courier', 'Delivery cyclist', 'entry', 'driving', {
    desc: 'Parcels on your back, doors across the district, a clock that never stops. Tips for speed.',
    ladder: lad('hour', [['Rider', 12, 4], ['Senior Rider', 14, 10], ['Route Captain', 17.5]]),
    window: [7, 18], work: { mode: 'world', task: 'courier', game: 'dispatch', lvl: 1, secs: 150 }, tips: 0.6, uniform: 'courier', traits: ['fast', 'reliable'],
    drain: { energy: 14, stress: 5, hygiene: 10 }, skillXp: { fitness: 16, driving: 4 }
  });
  job('warehouse', 'Warehouse worker', 'entry', 'trade', {
    desc: 'Pick pallets at Longhaul and get them to the right bay. Steel toes recommended.',
    ladder: lad('hour', [['Picker', 15, 4], ['Forklift Operator', 17.5, 10], ['Team Lead', 21, 20], ['Shift Supervisor', 26.5]]),
    window: [5, 22], work: { mode: 'world', task: 'haul', game: 'sort', lvl: 1, secs: 70 }, uniform: 'warehouse', traits: ['reliable', 'strong'],
    drain: { energy: 14, stress: 5, hygiene: 9 }, skillXp: { fitness: 16 }
  });
  /* The Anvil: shifts only on the nights something is on (Tue, Thu, Fri, Sat, Sun) */
  const EVENT_NIGHTS = [1, 3, 4, 5, 6];
  job('concessions', 'Concessions crew', 'entry', 'service', {
    desc: 'Burgers, pretzels and beer in plastic cups at The Anvil. The whole queue arrives at half-time.',
    ladder: lad('hour', [['Stand Crew', 13.5, 4], ['Stand Lead', 15.5, 10], ['Concourse Supervisor', 19, 20], ['Concessions Manager', 24]]),
    hours: 5, window: [16, 20], days: EVENT_NIGHTS, min: 2, work: { mode: 'minigame', game: 'orders', lvl: 1, secs: 55 }, tips: 0.25, uniform: 'bunbaron', traits: ['punctual', 'friendly'],
    drain: { energy: 9, stress: 9, hygiene: 9 }, skillXp: { cooking: 10, charisma: 4 }
  });
  job('boxoffice', 'Box office clerk', 'entry', 'service', {
    desc: 'Sell the seats, count the float, and tell four hundred people a night that it is sold out.',
    ladder: lad('hour', [['Ticket Clerk', 14.5, 4], ['Senior Clerk', 16.5, 10], ['Box Office Lead', 20, 20], ['Box Office Manager', 26]]),
    hours: 5, window: [15, 19], days: EVENT_NIGHTS, min: 2, work: { mode: 'minigame', game: 'register', lvl: 1, secs: 55 }, uniform: 'teller', traits: ['honest', 'calm'],
    drain: { energy: 6, stress: 9 }, skillXp: { charisma: 8, intellect: 4 }
  });
  job('mascot', 'Team mascot', 'entry', 'service', {
    desc: 'Six kilos of foam, no peripheral vision, twelve thousand people watching. Game nights only.',
    ladder: lad('hour', [['Mascot Understudy', 15, 4], ['Tug the Tide', 18.5, 10], ['Head Mascot', 24, 20], ['Director of Fan Experience', 31]]),
    hours: 4, window: [17, 19], days: [1, 4, 6], min: 1, work: { mode: 'minigame', game: 'lz_dance', lvl: 1, secs: 45 }, tips: 0.1, traits: ['friendly', 'energetic'],
    drain: { energy: 15, stress: 4, hygiene: 14 }, skillXp: { fitness: 12, charisma: 10 }
  });
  job('janitor', 'Janitor', 'entry', 'service', {
    desc: 'Mop what everyone else walks past. You will know this building better than the people who own it.',
    ladder: lad('hour', [['Cleaner', 13, 4], ['Custodian', 15, 10], ['Head Custodian', 18, 20], ['Facilities Supervisor', 23]]),
    window: [5, 23], work: { mode: 'world', task: 'mop', game: 'clean', lvl: 1, secs: 65 }, uniform: 'janitor', traits: ['reliable', 'thorough'],
    drain: { energy: 10, stress: 3, hygiene: 14 }, skillXp: { fitness: 8 }
  });
  job('valet', 'Parking attendant', 'entry', 'driving', {
    desc: 'Other people\'s cars, other people\'s hurry. Scratch nothing.',
    ladder: lad('hour', [['Attendant', 12.5, 4], ['Senior Attendant', 14.5, 10], ['Lot Supervisor', 18.5]]),
    window: [6, 22], work: { mode: 'minigame', game: 'valet', lvl: 1, secs: 60 }, tips: 0.5, uniform: 'valet', traits: ['careful', 'polite'],
    drain: { energy: 7, stress: 7 }, skillXp: { driving: 14 }
  });
  job('factory', 'Factory operator', 'entry', 'trade', {
    desc: 'Feed the line at Ironworks and keep your fingers. Shift horn at six.',
    ladder: lad('hour', [['Line Operator', 16, 4], ['Machine Operator', 18.5, 10], ['Line Lead', 22.5, 20], ['Shift Foreman', 29]]),
    hours: 8, window: [5, 22], work: { mode: 'minigame', game: 'sort', alt: ['sort', 'build'], lvl: 2, secs: 60 }, uniform: 'warehouse', traits: ['reliable', 'careful'],
    drain: { energy: 14, stress: 7, hygiene: 12 }, skillXp: { fitness: 10, mechanics: 6 }
  });
  job('cook', 'Line cook', 'entry', 'service', {
    desc: 'Tickets in, plates out, burns on both forearms. The first step toward a chef\'s jacket.',
    ladder: lad('hour', [['Prep Cook', 14, 4], ['Line Cook', 16.5, 10], ['Lead Cook', 20.5]]),
    window: [6, 22], work: { mode: 'minigame', game: 'orders', lvl: 2, secs: 60 }, uniform: 'chef', traits: ['fast', 'calm'],
    drain: { energy: 11, stress: 10, hygiene: 10 }, skillXp: { cooking: 20 }
  });

  /* ---------------- skilled ---------------- */
  job('taxi', 'Taxi driver', 'skilled', 'driving', {
    desc: 'A Verity Cab out of the Rustwater yard. Meter, radio, strangers with opinions.',
    ladder: lad('hour', [['Driver', 14.5, 5], ['Senior Driver', 17, 12], ['Owner-Operator', 21]]),
    window: [5, 23], requires: { skills: { driving: 1 } }, work: { mode: 'world', task: 'taxi', game: 'dispatch', lvl: 2, secs: 170 }, tips: 0.9, traits: ['polite', 'careful'],
    drain: { energy: 8, stress: 8 }, skillXp: { driving: 22, charisma: 4 }
  });
  job('mechanic', 'Mechanic', 'skilled', 'trade', {
    desc: 'Listen to the symptoms, test before you replace, bill for the hour. Gomez does not tolerate guessing.',
    ladder: lad('hour', [['Apprentice Mechanic', 22, 5], ['Mechanic', 28, 12], ['Senior Mechanic', 35.5, 24], ['Shop Foreman', 44]]),
    hours: 8, window: [7, 12], days: [0, 1, 2, 3, 4, 5], requires: { quals: ['cert_mechanic'] }, work: { mode: 'minigame', game: 'repair', lvl: 2, secs: 70 }, uniform: 'mechanic', traits: ['methodical', 'honest'],
    drain: { energy: 11, stress: 6, hygiene: 14 }, skillXp: { mechanics: 26 }
  });
  job('construction', 'Construction worker', 'skilled', 'trade', {
    desc: 'Rivets, beams and weather. Hardhat is building half the skyline and wants it done by Friday.',
    ladder: lad('hour', [['Labourer', 21, 5], ['Carpenter', 26.5, 12], ['Crew Lead', 33.5, 24], ['Site Foreman', 43]]),
    hours: 8, window: [6, 10], days: [0, 1, 2, 3, 4, 5], requires: { skills: { fitness: 1 } }, work: { mode: 'minigame', game: 'build', lvl: 2, secs: 65 }, uniform: 'construction', traits: ['strong', 'careful'],
    drain: { energy: 16, stress: 6, hygiene: 14 }, skillXp: { fitness: 18, mechanics: 6 }
  });
  job('electrician', 'Electrician', 'skilled', 'trade', {
    desc: 'Keep Ironworks powered without becoming part of the circuit.',
    ladder: lad('hour', [['Apprentice Electrician', 24, 5], ['Journeyman', 32, 12], ['Master Electrician', 41, 24], ['Chief Electrician', 48]]),
    hours: 8, window: [6, 14], requires: { quals: ['cert_electric'] }, work: { mode: 'minigame', game: 'wiring', lvl: 2, secs: 70 }, uniform: 'construction', traits: ['careful', 'methodical'],
    drain: { energy: 10, stress: 8, hygiene: 8 }, skillXp: { mechanics: 20, intellect: 8 }
  });
  job('trucker', 'Truck driver', 'skilled', 'driving', {
    desc: 'A Longhaul rig, a manifest, and every traffic light in Port Verity.',
    ladder: lad('hour', [['Driver', 25, 5], ['Route Driver', 30, 12], ['Senior Driver', 36, 24], ['Fleet Lead', 44.5]]),
    hours: 8, window: [5, 16], requires: { quals: ['cdl'] }, work: { mode: 'world', task: 'truck', game: 'dispatch', lvl: 2, secs: 180 }, uniform: 'warehouse', traits: ['reliable', 'careful'],
    drain: { energy: 9, stress: 7 }, skillXp: { driving: 26 }
  });
  job('chef', 'Chef', 'skilled', 'service', {
    desc: 'Multi-stage plates, sear windows measured in seconds, and a dining room that paid to be impressed.',
    ladder: lad('hour', [['Commis Chef', 23, 5], ['Chef de Partie', 29.5, 12], ['Sous Chef', 37.5, 24], ['Head Chef', 49]]),
    hours: 8, window: [10, 18], requires: { quals: ['cert_food'], exp: { job: 'cook', shifts: 6 } }, work: { mode: 'minigame', game: 'orders', lvl: 3, secs: 70 }, uniform: 'chef', traits: ['calm', 'precise'],
    drain: { energy: 12, stress: 12, hygiene: 9 }, skillXp: { cooking: 30 }
  });
  job('bartender', 'Bartender', 'skilled', 'service', {
    desc: 'Know the specs, read the room, cut people off kindly. The tips are the job.',
    ladder: lad('hour', [['Bartender', 16, 5], ['Senior Bartender', 19, 12], ['Head Bartender', 24, 24], ['Bar Manager', 31]]),
    window: [14, 23], requires: { quals: ['cert_bar'] }, work: { mode: 'minigame', game: 'orders', lvl: 2, secs: 60 }, tips: 1.1, uniform: 'bartender', traits: ['friendly', 'calm'],
    drain: { energy: 9, stress: 8, hygiene: 5 }, skillXp: { charisma: 16, cooking: 6 }
  });
  job('guard', 'Security guard', 'skilled', 'security', {
    desc: 'Watch the feeds. Most nights nothing happens, which is the point.',
    ladder: lad('hour', [['Security Officer', 22, 5], ['Senior Officer', 26, 12], ['Shift Sergeant', 31.5, 24], ['Head of Security', 39]]),
    hours: 8, window: [6, 23], requires: { quals: ['cert_security'], cleanRecord: true }, work: { mode: 'minigame', game: 'cctv', lvl: 2, secs: 65 }, uniform: 'guard', traits: ['alert', 'honest'],
    drain: { energy: 7, stress: 6 }, skillXp: { intellect: 8, fitness: 6 }
  });
  job('dealer_casino', 'Casino dealer', 'skilled', 'service', {
    desc: 'Deal clean, pay right, smile at the cameras. The Gilded Heron counts every chip twice.',
    ladder: lad('hour', [['Dealer', 20, 5], ['Senior Dealer', 24.5, 12], ['Pit Boss', 34, 24], ['Floor Manager', 46]]),
    hours: 8, window: [12, 23], requires: { cleanRecord: true, skills: { charisma: 1 } }, work: { mode: 'minigame', game: 'deal', lvl: 2, secs: 60 }, tips: 0.6, uniform: 'dealer', traits: ['honest', 'calm'],
    drain: { energy: 7, stress: 9 }, skillXp: { charisma: 12, intellect: 10 }
  });
  job('realtor', 'Real-estate agent', 'skilled', 'sales', {
    desc: 'Match people to square footage they can almost afford. Commission on every close.',
    ladder: lad('hour', [['Agent', 24, 5], ['Senior Agent', 30, 12], ['Broker', 40, 24], ['Managing Broker', 53]]),
    hours: 8, window: [8, 12], days: [0, 1, 2, 3, 4, 5], requires: { quals: ['lic_realestate'] }, work: { mode: 'minigame', game: 'sales', lvl: 2, secs: 65 }, commission: 1.2, uniform: 'suit_exec', traits: ['persuasive', 'friendly'],
    drain: { energy: 6, stress: 9 }, skillXp: { charisma: 20, business: 10 }
  });
  job('salesperson', 'Salesperson', 'skilled', 'sales', {
    desc: 'Listen for what they need, then sell them that. Showroom floor, commission plan, quarterly target.',
    ladder: lad('hour', [['Sales Consultant', 18, 5], ['Senior Consultant', 22.5, 12], ['Sales Lead', 28.5, 24], ['Sales Manager', 39]]),
    hours: 8, window: [9, 13], requires: { skills: { charisma: 2 } }, work: { mode: 'minigame', game: 'sales', lvl: 2, secs: 65 }, commission: 0.9, traits: ['persuasive', 'stylish'],
    drain: { energy: 6, stress: 8 }, skillXp: { charisma: 22, business: 6 }
  });

  /* ---------------- professional ---------------- */
  const OFFICE = { hours: 8, window: [7, 11], days: WEEK, min: 4, uniform: 'suit_exec' };
  job('accountant', 'Accountant', 'pro', 'office', Object.assign({}, OFFICE, {
    desc: 'Reconcile the ledger against the statement until they agree or someone confesses.',
    ladder: lad('salary', [['Junior Accountant', 58000, 6], ['Accountant', 82000, 14], ['Senior Accountant', 115000, 26], ['Controller', 165000, 42], ['Partner', 240000]]),
    requires: { quals: ['deg_accounting'] }, work: { mode: 'minigame', game: 'ledger', lvl: 1, secs: 70 }, traits: ['thorough', 'honest'],
    drain: { energy: 6, stress: 10 }, skillXp: { intellect: 20, business: 12 }
  }));
  job('developer', 'Software developer', 'pro', 'office', Object.assign({}, OFFICE, {
    desc: 'Find the line that is wrong. Ship before the stand-up. Free cereal.', window: [8, 12], uniform: null,
    ladder: lad('salary', [['Junior Developer', 78000, 6], ['Developer', 115000, 14], ['Senior Developer', 160000, 26], ['Staff Engineer', 215000, 42], ['Principal Engineer', 290000]]),
    requires: { quals: ['deg_compsci'] }, work: { mode: 'minigame', game: 'code', lvl: 1, secs: 70 }, traits: ['curious', 'methodical'],
    drain: { energy: 6, stress: 9 }, skillXp: { intellect: 26 }
  }));
  job('analyst', 'Financial analyst', 'pro', 'finance', Object.assign({}, OFFICE, {
    desc: 'Read the one-pager, set the target, defend the rating. Northlight pays for being right early.',
    ladder: lad('salary', [['Analyst', 85000, 6], ['Associate', 130000, 14], ['Vice President', 190000, 26], ['Director', 280000, 42], ['Managing Director', 420000]]),
    requires: { quals: ['deg_finance'] }, work: { mode: 'minigame', game: 'analyst', lvl: 1, secs: 70 }, traits: ['analytical', 'driven'],
    drain: { energy: 7, stress: 12 }, skillXp: { trading: 24, intellect: 12 }
  }));
  job('banker', 'Banker', 'pro', 'finance', Object.assign({}, OFFICE, {
    desc: 'Approve, decline or counter by the policy book, and spot the forged payslip.', window: [8, 10],
    ladder: lad('salary', [['Loan Officer', 62000, 6], ['Relationship Manager', 90000, 14], ['Branch Manager', 135000, 28], ['Regional Director', 200000]]),
    requires: { quals: ['deg_finance'], cleanRecord: true }, work: { mode: 'minigame', game: 'loans', lvl: 1, secs: 70 }, traits: ['honest', 'careful'],
    drain: { energy: 6, stress: 9 }, skillXp: { business: 18, intellect: 10, charisma: 6 }
  }));
  job('lawyer', 'Lawyer', 'pro', 'legal', Object.assign({}, OFFICE, {
    desc: 'Build the argument from the brief, object on time, know when to settle.',
    ladder: lad('salary', [['Associate', 110000, 8], ['Senior Associate', 165000, 18], ['Counsel', 230000, 34], ['Partner', 380000]]),
    requires: { quals: ['deg_law'], cleanRecord: true }, work: { mode: 'minigame', game: 'legal', lvl: 2, secs: 75 }, traits: ['sharp', 'persuasive'],
    drain: { energy: 8, stress: 13 }, skillXp: { intellect: 22, charisma: 12 }
  }));
  job('doctor', 'Doctor', 'pro', 'medical', {
    desc: 'Triage the waiting room at Verity General. Vitals, two tests, a call you have to stand behind.',
    ladder: lad('salary', [['Resident', 95000, 8], ['Attending Physician', 210000, 20], ['Senior Attending', 290000, 36], ['Chief of Medicine', 420000]]),
    hours: 8, window: [6, 20], days: ALL, min: 4, requires: { quals: ['deg_medicine'], cleanRecord: true }, work: { mode: 'minigame', game: 'triage', lvl: 2, secs: 75 }, uniform: 'doctor', traits: ['calm', 'caring'],
    drain: { energy: 12, stress: 13, hygiene: 5 }, skillXp: { intellect: 26 }
  });
  job('manager', 'Corporate manager', 'pro', 'management', Object.assign({}, OFFICE, {
    desc: 'Assign the week, absorb the interruptions, deliver without burning the team down.',
    ladder: lad('salary', [['Team Manager', 95000, 8], ['Senior Manager', 135000, 18], ['Director', 190000, 32], ['Vice President', 260000]]),
    requires: { quals: ['deg_business'], exp: { tier: 'skilled+', shifts: 10 } }, work: { mode: 'minigame', game: 'manage', lvl: 2, secs: 75 }, traits: ['organised', 'fair'],
    drain: { energy: 7, stress: 12 }, skillXp: { business: 26, charisma: 10 }
  }));
  job('executive', 'Business executive', 'pro', 'management', Object.assign({}, OFFICE, {
    desc: 'The top floor of Spire Tower. Allocate the budget, answer the board, own the number.', window: [7, 11],
    ladder: lad('salary', [['Vice President', 280000, 10], ['Senior Vice President', 380000, 24], ['Chief Operating Officer', 500000, 42], ['Chief Executive Officer', 650000]]),
    requires: { quals: ['deg_business'], exp: { job: 'manager', shifts: 20 }, prestige: 55, cleanRecord: true }, work: { mode: 'minigame', game: 'manage', lvl: 5, secs: 80 }, traits: ['decisive', 'driven'],
    drain: { energy: 8, stress: 15 }, skillXp: { business: 34, charisma: 12 }
  }));
  job('broker', 'Investment broker', 'pro', 'finance', Object.assign({}, OFFICE, {
    desc: 'Client orders against a live tape on the Exchange floor. Best execution or an awkward phone call.', window: [8, 10], hours: 7,
    ladder: lad('salary', [['Junior Broker', 70000, 6], ['Broker', 110000, 14], ['Senior Broker', 170000, 28], ['Partner', 260000]]),
    requires: { quals: ['deg_finance'], cleanRecord: true }, work: { mode: 'minigame', game: 'trade', lvl: 1, secs: 70 }, commission: 0.5, traits: ['fast', 'driven'],
    drain: { energy: 8, stress: 14 }, skillXp: { trading: 30, charisma: 6 }
  }));

  /* which qualification is which (HC.edu may overwrite with its own table) */
  D.qualNames = Object.assign({
    cert_food: 'Culinary certificate', cert_bar: 'Bartending licence', cert_security: 'Security licence', cert_mechanic: 'Automotive technician certificate',
    cert_electric: 'Electrician licence', cdl: 'Commercial driving licence', lic_realestate: 'Real-estate licence', deg_accounting: 'Accounting degree',
    deg_compsci: 'Computer science degree', deg_finance: 'Finance degree', deg_business: 'Business degree', deg_law: 'Law degree', deg_medicine: 'Medical degree'
  }, D.qualNames || {});
  /* employers that hire for jobs their building data does not list */
  D.jobExtra = { longhaul: ['taxi'] };
})();
