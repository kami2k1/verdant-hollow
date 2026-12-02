# Verdant Hollow

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/kami2k1/verdant-hollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/kami2k1/verdant-hollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A pocket gardening game: plant seeds in 24 beds, water them with your can,
harvest at dusk, and sell the crop. Six crops grow on different schedules —
tomatoes, carrots, strawberries, sunflowers, corn and pumpkins — each loving
one season and hating another, so what you plant now is a real choice against
what the season rewards. Soil moisture carries between days, rain waters
everything, weeds sprout on empty beds, and every day ends with a summary of
what grew, ripened and thirsted.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` and its ES modules play straight
from static files in a desktop browser. Sounds are synthesized with WebAudio.

## Play

- Click a plot with the Hand to plant the selected seed or harvest a ripe crop.
- Watering Can (key 2) waters a plot; Shovel (key 3) clears it.
- Keys 4–9 pick a seed; shift-click a seed row in the shop to buy more.
- Enter or the End Day button ends the day: crops drink and grow overnight.
- `?shot=cover|plant|harvest|seasons` loads a fixed demo garden (used for the
  screenshots in `screenshots/`).

## Layout

- `game/` — the playable game (`index.html`, `styles.css`, `src/`)
- `game/src/config.js` — crops, seasons, prices, tools
- `game/src/world.js` — garden state and the day rules
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesized sounds
- `game/src/shots.js` — fixed demo gardens for screenshots
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — 4 real renders of the game

---

<sub>Entered on [make.fun](https://make.fun/?ref=linh-ang&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
