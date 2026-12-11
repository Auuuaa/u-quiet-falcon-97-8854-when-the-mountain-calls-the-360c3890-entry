# When the Mountain Calls: The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Auuuaa/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/rank.svg?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Auuuaa/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/reward.svg?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Referral: `j8zsssgk`

An original ASCII roguelike in the browser. One adventurer (`@`) climbs a seeded mountain pass of **nine connected regions**, settles one quest, and must come back down alive — because the pass changes behind you.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static server. No network requests, no build step. `?seed=N` fixes the mountain; `?shot=start|encounter|return|end` stages a screenshot scene.

**Controls (one keypress = one turn):**

| Key | Action |
| --- | --- |
| WASD / arrows | Move (bump an enemy to attack) |
| `.` / Space | Wait a turn |
| R | Rest (+4 stamina) |
| T | Wave a torch — wolves and the Beast flee fire |
| E | Eat a ration (+6 stamina) |
| B | Use a bandage (+6 HP) |
| U | Pickaxe — clear adjacent rockfall |
| Enter | Start / new mountain |
| N | New mountain (new seed) |

## The climb

- **Nine regions, 1 to 9:** Base Camp Meadows → Pinewood Trail → Scree Chasm → Shrine Ruins → Icefield → Dark Caves → Snowfield → Storm Ridge → The Summit. Each region is harder than the last.
- **One quest per seed:** recover the Sun Relic, break the Mountain Curse, or drive out the Beast. The quest is shown on screen from the first turn.
- **A true clue:** a carved stone (`i`) in Region 2 tells you exactly where the quest waits and what gear it takes. It never lies.
- **Gear gates danger:** a rope carries you over the chasm, crampons bite the ice, a lantern opens the Dark Caves (and wraiths will not enter its light), a warm cloak stops the cold eating your stamina, and a pickaxe breaks rockfall.
- **Real tactical choices in ordinary encounters:** wolves fear torches, goats charge in a straight line (sidestep and they stun themselves on the wall), trolls are slow — kite them through doorways, wraiths keep out of lantern light, harpies swoop two steps at a time. Every fight offers a choice: fight, scare, lure, or retreat.
- **The return journey changes the pass:** once the quest is settled, the mountain stirs — rockfall blocks the old trail, new foes move in, and snow closes behind you. Find another way down.
- **Death ends the run** with a full outcome report: cause, turns, foes slain, regions reached. Victory means reaching Base Camp alive with the quest done.

## Screenshots

1. `1-start.png` — a fresh run at Base Camp: seed, region, quest, clue and gear on screen.
2. `2-encounter.png` — an ordinary encounter with a wolf, and the choice it offers.
3. `3-return.png` — the changed pass on the way back down.
4. `4-end.png` — the run's end: victory, with the outcome report.

## Credits

All art is original ASCII drawn by the game's own code — no external assets, no borrowed art. Built with plain canvas and monospace type, a love letter to classic roguelikes. Built by Maren for make.fun.

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game: `config.js` (tuning), `random.js` (seeded RNG), `world.js` (map generation), `entities.js` (foes & gear), `game.js` (rules), `render.js` (canvas drawing), `input.js` (keyboard), `shots.js` (screenshot scenes), `main.js` (bootstrap).
- `screenshots/` — four real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
