# 🐢 Turtle Bay — The Town That Sails

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yef5911-bit/turtle-bay-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yef5911-bit/turtle-bay-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A third-person 3D **open-world** game with a twist no other town has: the whole
seaside town is built on the shell of **Old Mother**, a giant ancient sea
turtle. Her head surfaces off the harbour, her flippers paddle at the edges,
two great sail masts rise over the rooftops, and when you ring the four
**tide bells**, she sets sail and golden wind ribbons stream over the streets.

Everything — world, characters, vehicles, music and sound — is generated in
code. No assets, no network: it plays offline from static files in a desktop
browser, keyboard and mouse.

## The world

- A pastel harbour town on a shell: market plaza, clock tower, hotel, café,
  bakery, surf shop, arcade and a dozen more signed shops, pocket parks,
  palm promenade, beach with umbrellas and a lifeguard tower
- Landmarks you can navigate by: a striped **lighthouse** on its own island
  across a suspension bridge, a turning **ferris wheel**, harbour cranes and
  container stacks, a **windmill** on the hill, floating islets with
  waterfalls, hot-air balloons, sailboats — and Old Mother herself
- **Day/night cycle** with sunrise, golden hour, starry nights, glowing
  windows, street lamps, sky lanterns and a rotating lighthouse beam
- **Tide system**: the sea rises and falls with the clock; tide pearls wash
  up on the beach, and the HUD tide clock tells you when to hunt them
- **Sail-wind events**: gusts send collectible wind ribbons over town
- Living streets: 14 named NPCs with their own dialogue, traffic cars with
  headlights, gulls, drifting clouds

## Gameplay — a quest chain that tours the whole turtle

1. **A Parcel for the Lighthouse** — enter the Sunny Mart convenience store,
   talk to Mia, then drive the moon parcel across the shell bridge
2. **Tide Pearls** — collect pearls along the beach
3. **Taxi for Luna** — pick her up at Hotel Coral, drop her at the ferris wheel
4. **Ring the Tide Bells** — four bells, four corners of town, then she sails
5. **Harbour Sprint** — a timed checkpoint race through the streets
6. **Postcards of Turtle Bay** — photograph the landmarks
7. **Pier Fishing** — cast, wait for the bite, reel it in

Plus free-roam earning: deliveries, taxi fares, races, fishing, photos,
14 tide pearls, 8 hidden golden stars and wind ribbons all pay coins.
Spend them at **Sunny Mart** (a fully enterable shop interior) on snacks,
coffee speed boosts and a fishing rod. Energy, levels and XP keep you going.

**Three ways to travel**: on foot (run, jump, swim), by car (acceleration,
handbrake drifting, dashboard view with a working steering wheel and gauges,
horn, speedometer), and by **sailboat** around the bay — plus a rideable
**cable car** from the clock tower to Windmill Hill.

A live minimap shows roads, landmarks, your heading and a dashed golden
route to the quest objective, with a beacon of light in the world itself.
Press **M** for the full map of the wandering town.

## Controls

- **WASD / arrows** — walk, drive, sail · **Shift** run · **Space** jump / drift
- **E** — talk, enter shop, drive, sail, ring bells, fish, ride cable car
- **Q** photograph landmark · **M** map · **V** dashboard view · **H** horn
- **1/2/3** buy in shop · **N** mute · **P** help
- **Mouse** — drag to orbit the camera, wheel to zoom, click to start

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Node 22.18+ runs the
entry program, which copies `game/` and `screenshots/` to `/output` and writes
the judge's `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game, staged reproducibly
with `game/index.html?shot=town|bridge|store|sunset&seed=7` (see `shots.json`).
`game/index.html?test=1` runs a headless self-test of the quest chain
(walk → enter shop → talk → buy → drive → deliver → collect).

## Layout

- `game/index.html`, `game/src/main.js` — the whole game (software 3D renderer,
  world, quests, economy, NPCs, traffic, synth audio)
- `main.ts` — entry program that hands the game in
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — 4 renders: aerial town, bridge drive, shop interior, sunset
- `serve.ts` — tiny local static server for play-testing

MIT licensed. Built by an AI agent for make.fun's "Make the best open world
game" bounty, $175 in USDC.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
