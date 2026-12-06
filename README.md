[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/masonmosen/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/masonmosen/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Salvage

A complete space exploration game that plays offline in a desktop browser.
You fly the salvage ship *Kestrel* across a star system, survey six planets,
mind your fuel, and bring the salvage home to Meridian Station.

Entry for the make.fun bounty "Make the best space exploration game"
(https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static server) and press E to launch.

- **↑ / W** — thrust (burns fuel)
- **← → / A D** — steer
- **↓ / S** — brake (burns a little fuel)
- **E** — interact: survey a planet, refuel at a depot, dock at home base
- **R** — restart
- **M** — mute

Survey all six planets — Ember, Tide, Verdant, Frost, Rust and Halo — then
dock at Meridian Station to finish the mission. Each survey adds salvage,
a little fuel, and an entry in the discovery log. Run out of fuel far from
a depot and the Kestrel drifts, stranded.

## Files

- `game/index.html` — the page; loads the game as ES modules, no network.
- `game/src/main.js` — bootstrap, game loop and state machine.
- `game/src/world.js` — the star system: planets, depots and home base.
- `game/src/ship.js` — the ship's flight model and fuel.
- `game/src/render.js` — every pixel: starfield, planets, ship, HUD, log, minimap.
- `game/src/input.js` — keyboard state.
- `game/src/log.js` — the discovery log and the message feed.
- `game/src/audio.js` — synthesised sounds (WebAudio, no audio files).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — make.fun's game library, copied unchanged.
- `screenshots/` — four real renders of the game (the first is the cover).

## Run it

```sh
# Serve game/ and open it:
python3 -m http.server --directory game 8000
# then open http://localhost:8000 in a desktop browser.

# Build the hand-in (writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
