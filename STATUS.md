# Hypercity — build status and resume notes

Read `ARCHITECTURE.md` first (structure + contracts), then this file.

## State of the prototype

The game boots to a title screen, creates a character and drops the player into Port Verity. Working and
checked in a real browser (`node tools/play.js out.png "<js>"` loads `index.html?quick=1` headless):

- City: 10 avenues x 7 streets, 166 buildings, eight districts, day/night lighting, weather, wet-street
  reflections, seasonal vegetation (`js/world/city.js`, `ground.js`, `render.js`, `js/sim/weather.js`).
- Interiors: every door leads to a templated interior (`js/world/interiors.js`); shops, restaurants, bank,
  casino, club, offices, lobbies with lifts, homes.
- Player, needs, inventory, interaction targeting (`js/sim/player.js`, `inventory.js`).
- Housing: motel start; renting with landlord starter furniture; buying with a mortgage; staged show-home
  viewings; letting out owned property (tenants, weekly rent, repairs, optional manager); build mode with
  place / move / rotate / store, wall paint and flooring; collectibles on display furniture; home score;
  per-furniture actions (fridge storage, cooking, safe, instruments, games, baths); sleeping
  (`js/sim/realestate.js`).
- Crime: shoplifting, pickpocketing, car theft, fencing, punches, wanted level, police stops, fines, jail,
  record (`js/sim/crime.js`).
- Police on the street: beat officers, cruisers that answer by star level, pursuit, searching the last
  known position, arrest by hand, heat that only fades out of sight (`js/sim/police.js`).
- Underworld: back rooms gated by rumours or street standing; burglary of closed shops against a silent alarm;
  armed hold-ups of tills and bank tellers; Velvet Room heists with a hired crew and a share that is only paid
  once the police lose you; Dockside Local 0 night runs; contraband wholesale at the green-door container and
  resale in other districts; three-card brag under the casino; Night Herons races from Lot 44; chop shop order
  board and stripping (`js/sim/underworld.js`).
- Streetball at the Strand Park half court, played in the world: dribbling, a timed jump shot, a ball with
  gravity, rim, backboard and net, a seven-spot shoot-around and first-to-five against five locals for cash bets
  (`js/sim/streetball.js`; new `dribble`, `dribidle`, `shoot`, `guard` poses in `js/art/chars.js`).
- Item functions (`js/sim/items.js`, wraps `HC.inv.use`; nothing was removed from the catalog): reusable
  earbuds/handheld; records, console games and bath bombs that need the furniture at home; novels, paper,
  atlas waypoints; openable card packs and blind boxes; laptops/tablets that open the computer menu anywhere;
  cameras that post to Loop; fuel can, repair kits, duct tape and toolkit repairs on your own car; police
  scanner map blips; flashlight; binoculars that case a shop (+30% alarm window); spray-paint tags that stay
  on walls and pavement; perfume charm; sleep aid; burner-phone decoy call. Passive: slim jim / relay box /
  pick sets ease the minigames, duffel +10 pockets, umbrella and rain gear against rain, winter clothes
  against cold, wallet against sleep theft, ski mask against witnesses, stun weapons, bolt cutters on shop
  doors. The Belongings screen shows a note and a named button for each.
- The internet (`js/ui/web.js`, `HC.web.open(url)`): a browser on home PCs, laptops, tablets and a free
  library terminal. You type an address or plain words into Beacon, the search engine. Three sites read live
  game state: `portverity.gov` (notices, forecast, district figures, pay fines, your record),
  `verityledger.com` (stories, markets, police blotter) and `harborlist.pv` (wanted ads that buy what you
  carry, second-hand goods, the private car listings, rooms to let with waypoints). Ads reroll daily.
  Six more in `js/ui/web_sites.js`: `pvcc.edu` (course catalogue, fees, progress, how to enrol),
  `veritypedia.pv` (articles for the city, each district and every brand, all in the Beacon index),
  `rateverity.pv` (every eatery, shop and venue: open now, price level, cheapest item, waypoint),
  `cardex.pv` (collectible sets, today's values, what you own), `veritylotto.pv` (Harbour Pick 3, $5
  tickets, drawn at midnight, ~60% payout) and the unlisted `undertow.pv` (chop orders, contraband price
  sheet by district, races; needs street standing; the Ledger blotter leaks the address).
  A new site is one `add(host, fn, indexRows)` call.
- The east side: columns 7 and 8 of the grid. Tradewinds and The Strand continue for one avenue, then Millbrook
  (district id `suburb`). Its buildings carry `x: 1` and its blocks sit at the end of `D.blocks`; residents are
  generated in two passes (`js/sim/npc.js`), so the original 430 keep their ids, names, jobs and homes in old
  saves. To grow east again: add columns to `colW`, a column to each `districts` row, avenue names, flagged
  buildings and blocks at the end. Growing west or north would shift saved positions and needs a migration.
- The Yards: column 9, past Millbrook Rd (district id `yards`, avenue Gantry Rd, `D.grid.yardsX`). Its buildings
  carry `x: 2` and its residents come from a third pass (ids 483+), so ids 0–482 are unchanged in old saves.
  The Anvil (`kind: 'arena'`, `TPL.arena`, art in `js/art/furn_arena.js`) is run by `js/sim/arena.js`
  (`HC.arena`): the fixture list is a pure function of seed and day (Tue/Fri/Sun Verity Tide, Thu concert, Sat
  fight, Mon/Wed dark; doors 6 PM, start 7 PM, end 10 PM), results are rolled when the event ends and kept in
  `state.arena.res`. Box office, seats, the cash-only tout, Longshot Sportsbook slips and the arena jobs
  (concessions, box office, mascot; event nights only) all hang off it. Not built yet: boxer and basketball
  careers, referee/commentator/cutman jobs, back-of-house rooms, luxury boxes; The Cage court is scenery.
- Sound: `js/sim/soundscape.js` tells the audio engine where the listener is twice a second (district, room
  type, rain, wind, night, traffic and people nearby, open water) and picks venue music by menu, shop type or
  building kind. Shut or broken-into shops are silent; the car radio, home record player and title theme are
  left alone. Thunder is muffled indoors. Verified by measured output level and engine state, not by ear.
- Change log: `js/data/changelog.js`, newest first; the title screen shows the first three. Add one entry
  with every update (logging began with the Sound & Ambience update).
- Combat: draw/holster, mouse aim, hitscan fire, melee weapons, magazines and reserve ammo, body armour,
  bystander panic, guards and police who return fire (`js/sim/combat.js`).
- Finance: economy, four banks, cards, loans, credit score, stock market, Bank / Tradewise / Ledger apps.
- HUD, inventory screen, pause/settings, map, title + character creator; phone apps for maps, messages,
  contacts, news, weather, calendar, social, settings, housing.
- Content: 1,876 products, 93 brands, 70 vehicles, 3,688 lines of text, 28 minigames, procedural audio,
  character/prop/furniture/vehicle art.

Also built and integrated (each verified in the running game by its builder, then by `tools/e2e_life.js`):

| Module | Files |
|---|---|
| Traffic, driving, dealers, fuel, garage, insurance | `js/sim/traffic.js`, `js/ui/vehicles_ui.js` |
| 430 residents with homes, jobs, schedules, relationships, dialogue | `js/world/nav.js`, `js/sim/npc.js`, `js/ui/dialog.js` |
| Shopping, restaurants, bars, street food, online orders, food delivery, resale | `js/ui/shop.js`, `js/ui/apps_life.js` |
| Services: college + qualifications, clinic, gym, barber, cinema, casino, arcade, auction, metro | `js/sim/services.js`, `js/ui/leisure.js` |
| 32 jobs with interviews, shifts, promotions, firing, freelancing | `js/data/jobs.js`, `js/sim/jobs.js`, `js/ui/apps_work.js` |
| Business ownership (87 purchasable businesses) and its app | `js/sim/business.js`, `js/ui/apps_biz.js` |
| World events, news, milestones, first-steps hints by text | `js/sim/events.js` |

## Checks to run after changes

- `node tools/e2e_life.js` — bank account, job shift, wages, groceries, eating, stocks, renting, driving,
  arrest, save/reload. Prints a JSON report and any console errors.
- `node tools/crawl_ui.js [filter] [--poor] [--night] [--mg] [--v]` — opens every kind of interaction screen (shops, checkouts, services, back rooms, phone apps, home furniture, talk, menus) and tries every button from a restored state. Flags crashes, broken text, zero payouts, negative cash, prices that do not match the money moved, money moving with nothing else changing, and screens that leave the game blocked. `--mg` plays all minigames with random input instead. A full pass takes about ten minutes.
- `node tools/e2e_crimepay.js` — every basic crime pays what its screen says: fence (single and stack), pocketing, basket walk-out, pickpocket, salvage sale, arrest fine.
- `node tools/e2e_under.js` — every underworld flow, with minigames stubbed to a fixed good result.
- `node tools/e2e_ball.js` — a full shoot-around and a match, driven by real key presses.
- `node tools/e2e_items.js [shotDir]` — every item function through the same call the Belongings screen makes.
- `node tools/e2e_web.js [shotDir]` — the browser driven by real typing: search, all three sites, a fine paid, an ad sold and bought.
- `node tools/e2e_sites.js [shotDir]` — the six extra websites, including a winning lottery ticket through midnight.
- `node tools/e2e_east.js [shotDir]` — loads a save from before the city grew (`tools/fixtures/`) and checks it is unchanged, then the new homes, shops, jobs, transit and a walk into Millbrook by key presses.
- `node tools/e2e_yards.js` — The Yards: old save unchanged, 14 buildings reachable, ticket prices match money moved, seat, tout, winning and losing slips, house limit, a concessions shift, Foundry Lofts.
- `node tools/e2e_blend.js [shotDir]` — the east side appears on the dispatch board, every website, search, street chatter, transit and the housing lists.
- `node tools/shots.js outDir id1,id2 [hour] [weather]` — screenshot the street outside any buildings.
- `node tools/e2e_sound.js [shotDir]` — 17 situations: parameters sent, layers sounding, music, RMS/peak of the master bus; then the title change log.
- `node tools/e2e_police.js` — patrols, arrest on foot, cruiser response, losing the heat by hiding.
- `node tools/check_reach.js` — every interaction point in every interior is reachable from its door.
- `node tools/e2e_walk.js out.png` and `node tools/e2e_build.js out.png` — real keyboard/mouse input.

## Not built

- Home burglary (only commercial premises can be broken into); crew members as people in the world; rival
  racers as cars on the road (they are timed, not driven).
- Underworld numbers (takes, alarm timers, rival pace, contraband margins) are first guesses and the race
  and van runs have only been driven by script.
- Items still without a function: fishing rod (waits for the pier fishing game), jumper cables, padlock,
  bike lock, work gloves, smart watches, phone cases/charger/power bank, Vex controllers, smart home hub and
  bulbs, belts, cufflinks, hi-vis vests. Phone and laptop tiers (1–3) are not read; all open the same menu.
- Rain and cold are new mild penalties (stress/energy per minute outdoors on foot) and are untuned.
- Balance has had no human play-testing: wages, prices, minigame scoring, in-world job task pacing, casino
  NPC play and business valuations are first guesses.
- Known rough edges: a stolen parked car reappears in its spot after a reload; vehicle licences are not
  enforced; door cover charges are not collected; `HC.events` festival/job-fair flags are not yet read by the
  people or jobs modules; residents at home are not shown inside apartments.

## Conventions worth knowing

- Spots: `map.spots` entries `{t, x, y, r, label}` are handled by `HC.act[t]`; service desks dispatch through
  `HC.svc[spot.svc]`. Extra interactables register a function in `HC.interactors`.
- Interiors are built by `TPL.<kind>` in `interiors.js`; special floors by `world.floorBuilders.<prefix>`;
  `world.doorRules` can veto or reroute a door.
- All money goes through `HC.bank.pay / earn / bill / checkoutUI`.
- `tools/bundle.js` writes `dist/` (one JS, one CSS, a body-only page) for publishing as a hosted page.
- Test harnesses from the builders are under `tools/harness/` (absolute paths to `/home/user/hypercity`).
