# Hypercity: Port Verity

A pixel-art city life simulator that runs in the browser. You arrive in Port Verity with $1,000 and a motel
room paid through Thursday. Work, bank, shop, rent, drive, invest, buy a business, or steal — and live with it.

No build step: open `index.html` from any static server (or straight from disk in Chromium). Everything is
drawn in code; there are no image or audio files.

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move (steer when driving) |
| Shift | Run (handbrake when driving) |
| E | Use / talk / enter |
| F | Get in or out of a vehicle |
| Tab or P | Phone |
| I | Belongings and wardrobe |
| M | City map |
| B | Decorate (in a home you rent or own) |
| Q | Draw or holster your weapon |
| Left mouse / Space | Fire or swing (Space throws a punch when unarmed) |
| R | Reload |
| H / R | Horn / radio (driving) |
| Esc | Close or pause |

The game saves to the browser's local storage every two game hours, when you sleep, and from the pause menu.

## Layout

See `ARCHITECTURE.md` for structure and module contracts and `STATUS.md` for what is built and what is not.

- `tools/play.js` loads the game headless, runs a snippet and takes a screenshot (needs Playwright).
- `tools/bundle.js` writes a two-file bundle to `dist/` for hosting as a single page.
