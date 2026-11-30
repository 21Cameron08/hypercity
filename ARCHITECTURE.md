# Hypercity — architecture

Browser game, no build step. Classic `<script>` files loaded in order from `index.html`; everything hangs off
one global, `window.HC`. The city is drawn on a single low-resolution `<canvas>` scaled up with nearest-neighbour;
menus, the phone and minigames are DOM built with `HC.h` and the classes in `css/ui.css`.

```
js/core/boot.js     HC namespace, event bus, RNG, clock (HC.time), news/notify, state lifecycle, HC.h
js/core/pixel.js    HC.px pixel-art toolkit + master palette + 3x5 bitmap font
js/data/*.js        static definitions (world bible, catalog, vehicles, jobs, city layout, text pools)
js/art/*.js         procedural sprite generators (characters, buildings, props, furniture, vehicles, item icons)
js/world/*.js       city builder, collision, pathfinding, interiors, renderer, lighting, weather FX
js/sim/*.js         systems: player, npc, traffic, economy, bank, market, jobs, crime, realestate, business, events
js/ui/*.js          kit (toast/modal/phone shell), HUD, phone apps, shop, dialogs, minigames
js/game.js          main loop, input, save/load
```

## Conventions

- Wrap each file in an IIFE with `'use strict'`. Never assume another file's internals; use the contracts below.
- Units: world pixels; `HC.TILE = 16`. Directions: `0` south (facing camera), `1` west, `2` east, `3` north.
- Money is dollars as JS numbers; round to cents on write.
- Time: `HC.time.min` total game minutes; `HC.time.day/hour/dow/week/season/year`; 7-day weeks (day 0 = Monday),
  28-day seasons, 112-day years. One real second = one game minute. Bills and rent run **weekly**.
- Systems register with `HC.reg({id, newGame(state), migrate(state), onLoad(state), update(dt), tick(min)})`.
  `newGame` adds default sub-state (plain JSON only — it is the save file). `onLoad` rebuilds caches.
- Bus events: `minute(min)`, `hour(h, day)`, `day(day)`, `week(week)`, `season(s)`, `skip(mins)`, `news(item)`,
  `notify(item)`, `money(tx)`, plus system-specific ones documented where they are emitted.
- `HC.news.post({cat, head, body, tk})` and `HC.notify({app, title, body, kind})` are the only ways to reach the
  player's News app and notification tray.
- UI: `HC.ui.toast/modal/confirm/alert/choose/amount`, `HC.ui.icon(name, colour, scale)`; phone apps via
  `HC.phone.register({id, name, icon, color, order, live, badge(), render(view, ctx)})`.
- All art goes through `HC.px` and the master palette `HC.px.PAL`; sprites are cached canvases. No image files.
- No `alert/confirm/prompt`, no network, `localStorage` only inside try/catch.

## State (the save file)

```
state = { v, seed, time:{min}, news:[], notifs:[], flags:{}, stats:{},
  player:{ name, look, worn, x, y, dir, map, needs, cash, inv, skills, quals, ... }   sim/player.js
  bank:{...}  market:{...}  econ:{...}                                                 sim/bank|market|economy.js
  catalog:{...}                                                                        data/catalog.js
  ... one key per system, created in that system's newGame() }
```

## Contracts

### Characters (`art/chars.js`)
`look = { skin:0..5, hair:0..11, hc:0..11, body:0|1, top:{s,c,c2}, outer:{s,c,c2}|null, bot:{s,c}, shoe:{s,c},
hat:{s,c}|null, eyes:{s,c}|null, bag:{s,c}|null, neck:{c}|null, watch:{c}|null }`

Wearable products carry `wear:{slot, s, c, c2}`:

| slot | styles `s` |
|---|---|
| top | tee, shirt, polo, tank, sweater, blouse, dress |
| outer | hoodie, jacket, bomber, blazer, coat, puffer, suit, vest |
| bottom | jeans, slacks, shorts, skirt, sweats, cargo |
| shoes | sneaker, boot, dress, sandal |
| hat | cap, beanie, fedora, bucket |
| eyes | shades, specs |
| bag | backpack, tote, messenger |
| neck, watch, ring, wrist, ears | (colour only) |

### Products (`data/catalog.js`, `HC.data.products[id]`)
```
{ id, name, brand, cat, sub, price, quality:1..100, rarity:'common'|'uncommon'|'rare'|'epic'|'legendary',
  prestige:0..100, resale:0..1, desc, icon:{k, c, c2}, shelf, stack:bool, tags:[],
  wear?, eat?:{hunger, energy, fun, health, stress, hygiene, mins}, furn?:{kind, c, c2, tier, v, func, comfort, fun},
  weapon?:{type:'melee'|'pistol'|'smg'|'shotgun'|'rifle', dmg, rate, range, spread, mag, ammo, legal, noise},
  armor?:{def}, ammo?:{kind, n}, use?:{...}, collect?:{set}, limited?:bool, contraband?:bool }
```
`cat`: clothing, shoes, accessory, watch, jewelry, food, drink, grocery, electronics, furniture, decor, appliance,
collectible, weapon, ammo, armor, tool, book, gift, health, contraband.

`HC.catalog`: `get(id)`, `stock(shopKey, shopType, tier)` → live `[{id, price, was, qty, shelf}]`,
`take(shopKey, id, q)`, `menu(type)`, `value(id, cond)` (current resale), `buyback(shopType, id, cond)`,
`shelves(shopType)`, `search(q, filters)`; `HC.art.itemIcon(id)` → 16×16 canvas.

### Furniture & fixtures (`art/furn.js` registry)
`HC.art.defFurn(kind, def)` / `HC.art.furn(kind, o)` — see the header of `js/art/furn.js`.

### Vehicles (`data/vehicles.js`, `art/vehicles.js`)
`HC.data.vehicles[id] = { id, name, maker, cls, year, price, top, accel, brake, handling:0..1, fuelCap, econ,
seats, prestige, colors:[hex], desc, service?:bool, traffic:weight, body:{...} }`

`HC.art.vehicle(modelId, colour, dir, o)` → `{ img, glow, fw, fh, lights:{head:[[x,y]], tail:[[x,y]]}, seat:{x,y} }`.
The footprint `fw×fh` is the collision box; the image is drawn with its bottom edge on the footprint's bottom edge,
horizontally centred.

### Money (`sim/bank.js`)
```
HC.bank.pay(amount, {desc, cat, method})   -> {ok, method, reason}     method: 'auto'|'cash'|'debit'|'credit'|'card:<id>'|'acct:<id>'
HC.bank.options(amount)                    -> [{id, label, sub, avail, ok}]   payment sources for a checkout
HC.bank.earn(amount, {desc, cat, to})      -> to: 'cash' | 'bank' (direct deposit; falls back to cash)
HC.bank.bill(amount, {desc, cat})          -> mandatory charge; unpaid part becomes arrears + credit damage
HC.bank.liquid()   HC.bank.canAfford(n)    HC.bank.score()
HC.bank.quotes(kind, amount, weeks, o)     -> loan offers [{bank, apr, payment, weeks, ok, reason}]
HC.bank.borrow(quote, {desc, collateral})  -> loan
HC.bank.netWorth()                         -> {cash, bank, invest, assets:{label:value}, debt, total}
HC.finance.assets.push({id, label, value()})   HC.finance.debts.push({id, label, value()})
```
Every movement of money goes through these so the ledger, cash-flow history and credit score stay consistent.
Categories (`cat`): wages, tips, business, rent_income, dividends, invest, sale, gift, crime, other (income);
housing, utilities, food, shopping, transport, vehicle, health, fun, education, debt, tax, fees, legal, business,
invest, other (expense).

### Economy & market (`sim/economy.js`, `sim/market.js`)
`HC.econ`: `cpi` (price level, 1.0 at start), `wages`, `confidence` 0..1, `unemployment` 0..1, `growth`, `rate`
(base interest), `phase`, `prop[districtId]` (property index, 1.0 at start), `demand(sector)`.

`HC.market`: `price(tk)`, `quote(tk)`, `history(tk, n)`, `isOpen()`, `order({tk, side, qty, type, limit})`,
`positions()`, `value()`, `nudge(tk, pct, reason)` (other systems push news-driven shocks).

### Minigames (`ui/minigames.js`)
`HC.minigames.def(type, {name, help, setup(ctx)})`, `HC.minigames.start(type, cfg, cb)` — see file header.

### Audio (`sim/audio.js`)
`HC.audio.sfx(name)`, `HC.audio.ambience({...})`, `HC.audio.music(style|null)`, `HC.audio.setVolume({...})`.
