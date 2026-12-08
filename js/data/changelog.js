/* HYPERCITY — change log. Newest first. The title screen shows the first three entries.
   Add one entry at the top with every update: { date: 'YYYY-MM-DD', title, notes: [short plain sentences] }.
   Logging began with the Sound & Ambience update; earlier updates are not listed. */
(function () {
  'use strict';
  const HC = (window.HC = window.HC || {}); HC.data = HC.data || {};
  HC.data.changelog = [
    { date: '2026-12-08', title: 'The Yards', notes: [
    'A ninth district on the east edge, past Millbrook Rd: the old steel mill that Millbrook was named for. Fourteen buildings, a metro stop (The Anvil), bus stops and 56 new residents. Existing saves load unchanged.',
    'The Anvil is a 12,000-seat arena. The Verity Tide play at home on Tuesday, Friday and Sunday, there is a concert on Thursday and a fight on Saturday. Doors open at 6 PM. Buy a seat at the box office, or from the tout outside for cash when it has sold out.',
    'Longshot Sportsbook takes slips on the games and fights until 7 PM and pays winners in cash at the window. Results are decided when the event ends, not before.',
    'New work at The Anvil on event nights: concessions crew, box office clerk and team mascot. Security and cleaning jobs are open there too.',
    'Also new: Foundry Lofts (three flats to rent or buy), Coyle\'s Boxing Club, the Tide Practice Facility, Ironside Sports Clinic, the Tide Team Store, Baseline Kicks, The Final Bell, Slag Heap Brewing, Foundry Franks, Yard Mart, The Gantry Hotel and two food carts on Anvil Plaza.' ] },
    { date: '2026-12-06', title: 'Every Counter Checked', notes: [
    'Every interaction screen in the city was opened and pressed by an automated check: shops, counters, back rooms, home furniture, phone apps, conversations and all 40 minigames. It looks for crashes, broken text, payouts of $0 and prices that do not match the money that moves.',
    'A record player at home lifts your mood once an hour. Before this fix every click on a record gave the lift again, for free.',
    'The button for renting a home now shows what you pay today: the deposit plus the first week, not only the weekly rent.',
    'The arcade result screen no longer reads "High score undefined" when a cabinet has no high score yet.' ] },
  { date: '2026-12-04', title: 'Light Fingers', notes: [
    "Kessler's back room pays for stolen goods again. Every sale was paying $0.",
    'Pocketing an item during a break-in now puts it in your inventory. Before this fix it was counted in the haul but never handed over.',
    'A stolen car sold at the salvage counter now leaves your garage list, so it cannot be sold twice.',
    'The first official playstyle guide, The Criminal Guide, is out.' ] },
  { date: '2026-12-04', title: 'Under the Counter', notes: [
    "Kessler's back room now always carries the tools of the trade: the slim jim, the electric pick gun, the relay box, skeleton keycards, a ski mask and a police scanner.",
    'Lock picking is clearer: only the pin that can be set lights its band, and a line under the lock says whether the pin you are on binds or is loose.' ] },
  { date: '2026-12-04', title: 'The East Side', notes: [
    'Tradewinds and The Strand run one avenue further east, with new shops, cafes, a crab shack and more of Seabright Lane.',
    'Past Orchard Ave is Millbrook: a quiet suburb with a strip mall, a diner, a gas station, a green and its own metro stop.',
    '15 more homes on the market, from a $49,000 studio to a $1.65M beach house, and 12 new places to work.',
    'Millbrook is a stop on the dispatch board, and people out there have their own things to say.',
    'Saved games carry over: nothing you own has moved.' ] },
  { date: '2026-12-04', title: 'Sound & Ambience', notes: [
      'Each district has its own background sound: traffic, birds, gulls, machinery, nightlife.',
      'Rain, wind and storms can be heard, and are muffled when you step indoors.',
      'Shops, cafes, bars and gyms play music, and every kind of room has its own tone.',
      'This change log on the title screen.'
    ] }
  ];
})();
