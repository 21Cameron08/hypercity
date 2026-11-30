# Hypercity — build status and resume notes

Read `ARCHITECTURE.md` first (structure + contracts), then this file.

## State of the prototype

The game boots to a title screen, creates a character and drops the player into Port Verity. Working and
checked in a real browser (`node tools/play.js out.png "<js>"` loads `index.html?quick=1` headless):

- City: 8 avenues x 7 streets, 131 buildings, seven districts, day/night lighting, weather, wet-street
  reflections, seasonal vegetation (`js/world/city.js`, `ground.js`, `render.js`, `js/sim/weather.js`).
- Interiors: every door leads to a templated interior (`js/world/interiors.js`); shops, restaurants, bank,
  casino, club, offices, lobbies with lifts, homes.
- Player, needs, inventory, interaction targeting (`js/sim/player.js`, `inventory.js`).
- Housing: motel start, renting, buying with a mortgage, sleeping, furniture placement with B
  (`js/sim/realestate.js`).
- Crime first pass: shoplifting, pickpocketing, car theft, fencing, punches, wanted level, police stops,
  fines, jail, record (`js/sim/crime.js`). No firearms combat yet.
- Finance: economy, four banks, cards, loans, credit score, stock market, Bank / Tradewise / Ledger apps.
- HUD, inventory screen, pause/settings, map, title + character creator; phone apps for maps, messages,
  contacts, news, weather, calendar, social, settings, housing.
- Content: 1,876 products, 93 brands, 70 vehicles, 3,688 lines of text, 28 minigames, procedural audio,
  character/prop/furniture/vehicle art.

In progress when this file was last updated (parallel builders, each owning its own files):

| Module | Files |
|---|---|
| Traffic + vehicle gameplay | `js/sim/traffic.js`, `js/ui/vehicles_ui.js` |
| People (residents, schedules, dialogue) | `js/world/nav.js`, `js/sim/npc.js`, `js/ui/dialog.js` |
| Shopping + food + delivery apps | `js/ui/shop.js`, `js/ui/apps_life.js` |
| Services + leisure (college, clinic, casino, arcade, metro ...) | `js/sim/services.js`, `js/ui/leisure.js` |
| Jobs + careers | `js/data/jobs.js`, `js/sim/jobs.js`, `js/ui/apps_work.js` |

## Not built

- Business ownership (`js/sim/business.js` is an empty placeholder) and its phone app.
- World event engine and first-steps guidance (`js/sim/events.js` empty).
- Weapons/firearms combat, burglary, heists, crews, street racing.
- Rental income from owned property, tenants, property managers.
- `js/ui/build.js`, `js/ui/apps_biz` are placeholders (build mode lives in `realestate.js`).

## Conventions worth knowing

- Spots: `map.spots` entries `{t, x, y, r, label}` are handled by `HC.act[t]`; service desks dispatch through
  `HC.svc[spot.svc]`. Extra interactables register a function in `HC.interactors`.
- Interiors are built by `TPL.<kind>` in `interiors.js`; special floors by `world.floorBuilders.<prefix>`;
  `world.doorRules` can veto or reroute a door.
- All money goes through `HC.bank.pay / earn / bill / checkoutUI`.
- `tools/bundle.js` writes `dist/` (one JS, one CSS, a body-only page) for publishing as a hosted page.
- Test harnesses from the builders are under `tools/harness/` (absolute paths to `/home/user/hypercity`).
