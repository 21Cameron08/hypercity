# Hypercity — build status and resume notes

Work was paused part-way through the first build. **The game is not playable yet**: there is no world
builder, renderer, player, or main loop. What exists is the foundation, the city layout data, the building
art, and a set of content/system modules written against the contracts in `ARCHITECTURE.md`.

Read `ARCHITECTURE.md` first (structure + contracts), then this file (what is done, what is next, and the
design decisions that are not yet visible in code).

## Done

| Area | Files | State |
|---|---|---|
| Core | `js/core/boot.js`, `js/core/pixel.js` | Namespace, bus, RNG, clock, news/notify, state lifecycle, pixel toolkit + 3x5 font. Used by everything below. |
| UI kit | `css/ui.css`, `js/ui/kit.js` | Toasts, modals, pixel icons, phone shell + app registry. Not yet exercised inside the real game. |
| Minigame shell | `js/ui/minigames.js` | Framework only (`def` / `start`, timer, score). |
| Furniture registry | `js/art/furn.js` | `defFurn` / `furn` with caching, rotation, frames, glow. |
| World bible | `js/data/world.js` | City, 7 districts, 24 listed companies, 4 banks, canon brands. |
| City layout | `js/data/city.js` | 8 avenues x 7 streets, 42 blocks, 131 buildings with kinds, shop/menu types, hours, jobs. Block widths were summed by hand, not yet validated by code. |
| Building art | `js/art/buildings.js` | 30 facade styles, roofs with props, day sprite + evening/late/sign glow maps. Reviewed visually (contact sheets). |

Parallel builders were working on the modules below when the pause came; see **Builder modules** for the
state each one reported.

## Not started (in the order planned)

1. `js/world/city.js` — turn `data/city.js` into tiles, 8px collision grid, doors, props, parking, the road
   graph (lanes, intersections, lights), crosswalks, metro stations, estates/parks/markets.
2. `js/world/render.js` — camera, cached 256px ground chunks, y-sorted draw list, lighting, weather FX.
3. `js/game.js` + `js/sim/player.js` — loop, input, movement/collision, interaction, save/load, title + character creation.
4. `js/world/interiors.js` — interior templates per building kind (shop, food, bank, office/tower floors,
   apartment lobby + units, hotel, garage, club, casino ...) built from the furniture registry.
5. `js/sim/npc.js` — ~450 persistent residents, schedules, A* on walkable tiles, interior staffing, dialogue, relationships.
6. `js/sim/traffic.js` — lane-following traffic with lights, parked cars, player vehicles.
7. Jobs, shopping/inventory UI, real estate + furniture placement, business ownership, crime/police/combat,
   events/news, remaining phone apps (maps, messages, contacts, jobs, real estate, shopping, vehicles,
   food delivery, news, calendar, weather, social, business), HUD, pause/settings.
8. Integration test pass against the spec's section 27 checklist; publish.

`index.html` only loads boot, pixel, world, kit so far — add script tags as modules are integrated.

## Design decisions not yet in code

**Projection.** Oblique 3/4: every building faces south. Sprite = headroom + roof (footprint depth) + facade;
its bottom edge sits on the footprint's south edge. Depth-sort everything by base y. A building in front of
the player that overlaps them on screen is drawn translucent (foreground occlusion).

**Street geometry (tiles).** Avenue corridor, 4 wide: walk, lane south, lane north, walk. Street corridor,
6 tall: walk, walk, parking, lane west, lane east, walk. Right-hand traffic. Crosswalks line up with the
sidewalk rows/columns at each intersection. `D.grid.cutV` removes avenue segments (merged blocks).
South of Strand Dr: 4 rows boardwalk, 4 beach, then water (docks instead of beach under the industrial blocks).

**Night pipeline.** (1) scene in day colours; (2) light canvas = ambient colour + additive light sprites,
multiplied over the scene; (3) emissive canvas built in the same depth order — each drawn object first erases
its silhouette (`destination-out`), then draws its glow — composited on top plus a cheap downscaled bloom.
Wet-pavement reflections are flipped glow strips drawn into the emissive canvas *before* the objects, so
objects occlude them. Buildings switch `glowA` (evening) / `glowB` (late night) by hour and show `glowS`
(two frames, for flicker/chase) while open.

**NPCs.** Persistent residents generated deterministically from the seed (only relationship deltas are
saved). Outdoors they follow precomputed paths (cheap), so all of them can be simulated; only visible ones
are drawn. Entering a building populates it with the residents who work there or are visiting. Long trips use
the Verity Metro (also the player's fast travel).

**Time and money.** 1 real second = 1 game minute. Rent and bills are weekly. Shifts run a minigame or
in-world task, then skip the clock and pay by direct deposit. Salaried jobs pay annual / 80 per shift.

**Shops are physical.** Pick items off shelves into a basket, pay at the register (checkout modal from
`HC.bank.checkoutUI`); walking out with an unpaid basket is shoplifting.

**Delivery.** The game is meant to be published as a multi-file Artifact (page without doctype/head/body,
scripts as supporting files) as well as running from `index.html`.

## Builder modules

State of each content module at the pause, as reported by its builder. None of these are in `index.html`
yet. Every script in the repo passes `node --check`. The test harnesses each builder used are saved under
`tools/harness/<name>/` (they load the repo scripts by absolute `file:///home/user/hypercity/...` paths and
are driven with Playwright; adjust the paths if the checkout lives elsewhere).

| Module | Files (load order) | Verified | Still to do |
|---|---|---|---|
| Audio | `js/sim/audio.js` | Complete. 64 sfx, ambience (7 districts x 14 interiors), 10 music styles, engine, siren; offline-render test suite passes, no node leaks. | Tune by ear; nobody has listened to it. |
| Workplace fixtures | `js/art/furn_work.js` | All 89 kinds drawn and reviewed on contact sheets. | Second art pass on `cable_spool`, `lathe`, forklift end views. |
| Characters | `js/art/chars.js` | All poses generate for 300 random looks; hair sheet (18 styles) reviewed. | Visual review of clothing, uniforms, special poses, portraits. Known: side-view arm reads as a dark stripe; mohawk/bun side views. |
| Vehicles | `js/data/vehicles.js`, `js/art/vehicles.js` | 62 purchasable + 8 service models render in 4 directions with damage/mods, no errors. | Art has had one review pass (economy/used/sedan only) and was re-proportioned afterwards without being viewed. Sports/luxury/super/classic/service/two-wheelers never viewed. `o.open` ignored. |
| Shop fixtures | `js/art/furn_shop.js` | All 76 kinds register and draw without errors. | No contact sheet has been looked at: expect misaligned glow layers. String variant names, colour overrides, non-default scalable sizes unexercised. |
| Home furniture | `js/art/furn_home.js` | 67 of 84 kinds drawn; sleep/seating/tables/work reviewed at overview zoom. | Not drawn: `display_case`, `pedestal`, `trophy_shelf`, `sneaker_wall`, `piano`, `guitar_stand`, `arcade_cabinet`, `pool_table`, `pinball`, `jukebox`, `bar_cart`, `wine_rack`, `hot_tub`, `treadmill`, `weight_bench`, `punching_bag`, `yoga_mat` (they return the `_missing` placeholder). Media/kitchen/bath/decor unreviewed. |
| Catalog | `js/data/catalog_core.js`, `catalog_wear.js`, `catalog_food.js`, `catalog_home.js` | 92 brands, 1,580 products, 23 menus; loads in Node, ids unique, prices $0.49 to $2.5M. | Missing files: `catalog_misc.js` (collectibles, weapons, ammo, armor, tools, books, health, gifts, contraband), `catalog.js` (shop types, stock, take, shelves, value, buyback, drops, `state.catalog`), `js/art/items.js` (item icons; ~110 icon kinds referenced). Nothing run in a browser. |
| Finance | `js/sim/economy.js`, `js/sim/bank.js`, `js/sim/market.js`, `js/ui/app_bank.js`, `css/finance.css` | Economy cycles over 224 days; market pre-sim + sessions/earnings/dividends; one scripted bank + brokerage run conserves money to the cent and survives a save round-trip. | `js/ui/app_broker.js` and `js/ui/app_finance.js` are empty. `branchUI`, `atmUI`, `checkoutUI`, `deskUI` never opened. Default/repo/bankruptcy paths and the randomised 200-day soak not run. |
| Office minigames | `css/mg_office.css`, `js/ui/mg_office.js` | 10 games start at levels 1/3/5 with no errors; idle scores 0; exam templates (13 subjects x 15) roll cleanly. | `interview` and `freelance` not written. No game has been played by a bot or looked at; score calibration unproven. |
| Service minigames | `js/ui/mg_service.js` | 16 games register and set up without errors; idle scores 0. | `css/mg_service.css` does not exist, so the games are unstyled and absolutely-positioned pieces will not lay out. Two known `cctv` bugs (re-flagging counts as a false alarm; thief's basket vanishes early). No play-testing. |
| Writing | `js/data/text_core.js`, `text_dialogue.js`, `text_dialogue2.js`, `text_news.js`, `text_social.js` | 3,140 lines validated in Node: names, 24 traits, 140 dialogue pools, 43 news types, social, messages. Pools are flat objects keyed by dotted strings. | `js/data/text_flavor.js` (graffiti, billboards, band/movie names, tips, timeline) not written; `HC.data.flavor` is empty. A few pools under the minimum count. |
| Street props | `js/art/props.js` | 136 kinds render without errors. Vegetation (4 seasons), street furniture, alleys and construction reviewed on contact sheets; lamps checked at night. | Unviewed: waterfront/park, Aurelia Heights and animal kinds, most glow overlays. Known defects: `billboard_small` headline unreadable, `bike_rack` bikes are blobs, `tree_palm` fronds short, garbled micro-text on mailbox/newspaper box/ATM/crane, `hedge` top edge. |

Integration notes the builders flagged:

- **Finance wiring.** Tellers call `HC.bank.branchUI(bankId)`, ATMs `HC.bank.atmUI(bankId)`, the brokerage desk
  `HC.market.deskUI()`, every purchase `HC.bank.checkoutUI({...})`. Listen for the `repo` bus event; call
  `HC.bank.settleSale(type, id, gross)` when selling something with a lien. A game year is 16 weeks, so
  rates accrue at rate/16 per week. `pay()` never splits across sources; `bill()` does.
- **Catalog.** Placeable items are identified by a `furn` field, not by `cat` (TVs and fridges sit under
  electronics/appliance). Groceries may carry `cook:{needs, mins}`. `eat.stress` is negative for relief.
- **Vehicles.** Draw with `drawImage(img, x - img.width/2, y + fh/2 - img.height)`. Mod `top/accel/brake`
  are multipliers; `handling/prestige` additive. Classes carry a `dealer` field.
- **Characters.** `look.hair` runs 0..17. Sheets are lazy per pose; `idle[dir][1]` is the blink frame.
- **Fixtures.** `door_inner`, `vault_door`, `holding_cell` use frame 1 as the open state (pick by state, do
  not auto-animate). Several rotation meanings are kind-specific; see the header of `furn_work.js`.
- **Audio.** Call `HC.audio.ambience({...})` about twice a second; the module reads no game state itself.
- **Props.** The anchor is the front-centre of the ground contact. Sprites carry no shadows; each def has a
  `shadow` hint for the ground pass. `metro_entrance` is two parts (`metro_stairs` flat + upright, linked by
  `def.under`) with `def.enter` as the trigger zone. `traffic_light`: `o.v` is the facing, the frame is the
  red/yellow/green state. `gate_estate` and `barrier_arm` have open frames and `def.solidOpen`. Animals face
  right; flip for left. `tools/harness/props/build.sh` regenerates `props.js` from the `p1..p4.js` parts and
  would overwrite direct edits; the same applies to `tools/harness/mgservice/p1..p4.js`.
