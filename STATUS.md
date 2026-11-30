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

(filled in below from each builder's report at the pause)
