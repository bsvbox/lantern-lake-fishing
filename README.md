# Lantern Lake

[![make.fun](https://img.shields.io/badge/make.fun-best--fishing--game-blue)](https://make.fun/c/best-fishing-game-20261213-1200)

A complete, original fishing game that runs in a desktop browser from static
files, with no network requests and no build step. One dock on a pine-shore
lake, twelve fish species, three spots, and a day that ends when the lanterns
are lit.

![The fight](screenshots/2-fight.jpg)

## How to play

Open `game/index.html` in Chrome (or serve the folder: `node serve.ts`, then
http://localhost:8080).

- **Hold SPACE or the mouse** to charge the cast, release to throw the line.
- Watch the float. A nibble teases; when **!** pops, strike fast with SPACE
  or a click.
- **Hold to reel.** Tension climbs while you reel and while the fish runs;
  ease off to give line. Red tension snaps the line, too much distance lets
  the fish shake free, and a tired fish (or zero distance) lands in the net.
- **Keys 1 / 2 / 3** choose the spot: The Shallows, the Reedbed, or the Deep
  Lantern water where the legendaries cruise.
- **B** opens the dockside shop and catch log: buy bait, upgrade the rod for
  calmer tension, or fit a lantern lure so rare fish notice you.
- Every cast costs one bait. The day clock runs dawn to dusk in about three
  minutes; at dusk the log shows what the day was worth, and a new day begins.

Twelve species from Pebble Minnow to the Starfall Sturgeon, each with its own
weight range, coin value, stamina and pull. The sky, sun and water follow the
day; the dock lanterns light up as dusk falls. All art is drawn in canvas code
and all sound is synthesized with WebAudio — no assets, no libraries.

## Layout

- `game/index.html` + `game/src/` — the game (`main.js` logic, `render.js`
  drawing, `fish.js` species and spots, `audio.js` synth sound). Append
  `?shot=cast|fight|catch|shop&seed=7` for the deterministic screenshot scenes.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game's own code in headless Chrome.

## License

MIT — see `LICENSE`.
