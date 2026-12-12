# LANTERNFALL — The Sunken Labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/giber76/best-maze-game-20261212-entry/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/giber76/best-maze-game-20261212-entry/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A complete maze game for the [make.fun best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200) bounty ($100, top 50 share).

Your lantern is the only honest map. Each depth is a fresh procedural labyrinth: gather every **Sun Shard** hidden in its far corners, open the golden **EXIT gate**, and escape before the guardians — who hunt you through the same corridors by the shortest route — put your light out. The map beside the maze **fills gold where you have walked**, every run is **timed and counted** (time, steps, score, par, explored %), and a wrong turn costs you all three: time, safety, and the guardian closing behind you.

**Depths get harder for a reason.** Mazes grow, lantern light shrinks, guardians multiply and quicken, spike traps spread, and the palette sinks from the Verdant Ruins through the Flooded Vault and the Ember Deep to the Violet Hollow. Tools change the route: an **echo ping** reveals the map around you and names the compass bearing of the exit, a **dash** slips through danger with a breath of invulnerability, **lantern oil** widens your light, and gems and hearts reward the brave detour. Finish a depth for a star ledger — time against par, steps counted, map explored — then descend again.

## How to play

- **WASD / arrow keys** — move (touch D-pad on coarse pointers)
- **Space** — dash through danger
- **E or click the maze** — echo ping: reveal the map, hear where the EXIT lies
- **P / Esc** — pause · **H** — help · **R** — restart depth · **M** — mute
- **Enter / click** — start, descend, or retry

Collect every Sun Shard to unlock the gate; the compass always points to the EXIT and shows how many cells away it is. Guardian touches and spikes cost a heart; three hearts keep the lantern lit.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests, no libraries — plain static files under `game/`, playable offline in a desktop browser. All sound is synthesised with WebAudio and starts only after your first press or click.

## Screenshots

Real renders of the game's own code, staged with `?shot=cover|play|depth|win&seed=20261212` (see `shots.json`):

1. Title over the live maze, map already filling — 2. Mid-run: shard taken, guardian hunting, echo ping ringing — 3. Depth 3, the Ember Deep, oil-lit and outnumbered — 4. Escape ledger: stars, time vs par, steps, explored map

## Structure

- `game/src/config.js` — level recipes, palettes, scoring
- `game/src/maze.js` — procedural maze generation, loops, BFS routes
- `game/src/world.js` — one depth: shards, guardians, traps, explored map
- `game/src/render.js` — lantern-lit maze, filling minimap, counted HUD
- `game/src/panels.js` — title, help and escape-ledger panels
- `game/src/input.js` / `game/src/audio.js` — keyboard, mouse, touch; synthesised sound
- `game/src/main.js` — game loop, movement, hunting, pickups, win/lose
- `game/src/shots.js` — deterministic screenshot staging from real game states

## Entry

- `main.ts` (Node 22, stdlib only) copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged).
- License: MIT.
