# skyfall-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/abditjikahuripan/skyfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/abditjikahuripan/skyfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**SKYFALL VALE** — a 512×512 voxel open world: 8 named landmarks,
3 villages, 5 quests, 9 sky shards, 30 fallen stars, 3 ember wyverns
and one mountain-sized sky whale. Dive through dawn rings, barrel-roll
through wyvern fire, ride beside the whale, and reopen the Gate of Dawn.
You are the red-cloaked
ranger of Emberfall, riding a storm glider over a voxel vale at sunset:
a winding river, pine forests and autumn oaks, three villages with smoking
chimneys, floating isles pouring waterfalls into cloud, wyverns over
Willowmere, a mountain-sized sky whale with lantern barnacles, and the
crystal city of Aurelith, whose beam of light marks the Gate of Dawn.

![Cover: diving toward the dawn ring, wyvern closing in, crystal city ahead](screenshots/1-cover.jpg)

Final-round polish (v4): the cover is the clean peak-action dive — hero,
sky whale, ember wyverns and the crystal city in one frame, no poster
text over the action — and the fourth screenshot is Aurelith itself.

## The world and the route

The vale is a seeded 512×512 heightmap (value-noise hills, a mountain
spine, a carved river, biomes from sand shore to snow caps) rendered with a
Comanche-style voxel-column perspective engine — real 3D feel, no WebGL, no
dependencies, every sprite drawn procedurally. The circular minimap is
rendered from the same heightmap, so the map always matches the world, and
a dashed gold route line plus a pillar of light always show your next
objective. Press **M** for the full map with every landmark named.

Landmarks: Emberfall Village, Willowmere, Stonehollow, the Old Windmill,
the Elder Tree, the Mistfall Isles, Aurelith the Crystal City, and the
Gate of Dawn.

## Quest chain

1. **Awaken** — fly through five dawn rings above Emberfall.
2. **Shard Hunt** — gather eight Sky Shards hidden at landmarks across the vale.
3. **Wyvern Trouble** — drive off three ember-breathing wyverns (light
   bolts, hit flash, a named boss bar) over Willowmere.
4. **The Sky Whale** — fly beside the great whale and take the Heart Shard
   from its back.
5. **Gate of Dawn** — carry the shards to Aurelith and open the gate.

Along the way: 30 hidden fallen stars, villagers who heal and gossip
(**E** to talk), XP and levels, health/stamina, storm boost with twin
light trails, an invulnerable barrel roll (**R**) through ember breath,
the full named atlas (**M**), foreground pines and
rock shards sweeping past the frame, god rays over the river,
procedural WebAudio (sunset pad, wind that follows your speed, chimes and
fanfares), and a slow sunset-to-dusk cycle as village windows light up.

## Controls

| Key | Action |
| --- | --- |
| W/S or ↑/↓ | climb and dive |
| A/D or ←/→ | bank and turn (or drag the mouse) |
| SHIFT | boost (stamina) |
| SPACE | flap for lift |
| F or click | light bolt |
| R | barrel roll (brief invulnerability) |
| E | talk / collect |
| M | map · H help · P pause |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Any static HTTP server works too — `game/index.html` plays offline with no
network request. Screenshot staging states: `?shot=cover`, `?shot=quest`,
`?shot=whale`, `?shot=city`.

## Source layout

- `game/src/world.js` — seeded heightmap, biomes, landmarks, prop scatter
- `game/src/render.js` — voxel-column terrain renderer, sunset sky, projection
- `game/src/sprites.js` — procedural ranger, sky whale, wyverns, city, isles
- `game/src/hud.js` — bars, compass, minimap, quest tracker, big map, help
- `game/src/quests.js` — the five-quest chain and villager lines
- `game/src/audio.js` — procedural WebAudio pad, wind and effects
- `game/src/main.js` — flight, combat, particles, quest logic, render pipeline

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
