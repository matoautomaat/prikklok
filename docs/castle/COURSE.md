# The Demon Castle: the road

![The map](COURSE.webp)

Drawn from the ground itself: `NODE_PATH=$(npm root -g) node tests/sky/tools/castle-map.cjs out.png`. The ground is `web/sky/places/demon.js`, the yards `web/sky/echo/rules/keep_places.js`.

## The turning bridge
What was wrong: between yard dc4 and Ozmarel's court lay a loose drum and a short belt. No bearings, no supports, 2 m of nothing at each end, and the drum rolled you off sideways. It looked like a bridge of which only the middle had been made.

Now: a wheel of four arms, 18 m across, on a pillar in the lava, with a landing at every bank. Four ribs meet high over the middle and carry a horned head with eyes of fire that turns along: you see it from Knell's court, 50 m away. It rests **3.2 s** with an arm at every bank, its seams light up in the last 0.9 s, and it turns a quarter in **2.8 s**. You can walk across in one rest, stand still on the round stone in the middle, or ride an arm to the next bank. There is always an arm at a bank, so you never wait longer than one turn. West: Ozmarel. North: a new yard. South: the end of a harder short way from dc3.

| before | after |
|---|---|
| ![before](BRIDGE-before.webp) | ![after](BRIDGE-after.webp) |

The drum and the belt are still there, further on (dc10), the drum now between two bearings. The turning pairs of tiles on the side road got the post and the arm that turn them.

## The road, part by part
Each new thing is shown first where little can go wrong, then on a beat, then together with others.

| part | what you do | new here |
|---|---|---|
| 1 causeway | gate, dc1, a broad round stone that turns, dc2, two stones that sink a little | turning ground |
| 2 court | Knell | |
| 3 crossing | beam, dc7, beam under a hammer, one coal, dc3, sinking stone, crust, dc8, crust, sinking stone, dc4 | hammer, coal, crust |
| 4 turning bridge | the wheel; aside dc9 | the bridge |
| 5 to the keep | after Ozmarel a gliding stone, the drum, dc10, a belt that runs against you, a grate | drum, belt |
| 6 keep | as before to the rope and the warm air, now with a coal and a crust; dc11 half way up; then once more round the wall: 14 ledges, some move, cool down or break | all on a wall |
| 7 gallery | the bridge to Vhorrak under two hammers | two beats |
| 8 last road | a bar that never stops turning, coals, dc12, a jet of hot air in bursts, a bridge that swings to the roof | everything together |

- **Coal**: a tile with two burning lines. There for 3.6 of 4.8 s (higher up 3.1 of 4.4 s); its light flares in the last 0.8 s.
- **Crust**: breaks 1.3 s after your foot, is back 2.6 s later.
- **Hammer**: only pushes you.
- **Falling** (the owner, 28-12: you do not have to be carried back every time). High up you simply fall, glide and land on what is below. The lava bounces you up where you fell, 7.4 m high, and you steer: a few hops to the rock you choose. 26 low black rocks lie where the lake was empty. If nobody steers, the hops lean to the nearest rock by themselves, and after nine of them the hot air puts you on it. Only outside the lake are you put back, on the nearest rock.
- **Vents**: columns of light and hot air, always on. Three rise from the lake: beside dc12, and on both sides of Vhorrak's court. One stands in the keep, from the floor to two thirds of the wall. From the lake below, dc12 and the gallery are 6 to 10 s away.
- **In a fight** the lava takes a third of your life, once until you stand again, never the last bit. Outside a fight it takes nothing. The fight waits 20 s for who fell off a yard, and up to 36 m away (elsewhere 7 s and 24 m), until you are back up (`rt_brain.js`, dropped).

![vents, a hop, the vent in the keep](falling.webp)

- The rings of embers are where they were.

| in the keep: ledge, coal, crust | the last road: bar, coals, dc12 |
|---|---|
| ![keep](keep-ledges.webp) | ![last road](last-road.webp) |

## Up and down
The road is no longer flat. It climbs over dc2 (5 m above Knell's court), over dc8 (6 m above it), over the grate before the keep, and then up through the keep to 30 m. No step up is higher than 1.3 m, except where a stone sinks and rises.

![climbing](climb.webp)

## The yards
The lords stand at 16, 30, 43 and 47.

Old ids kept. dc2 moved to the north; the others stand where they stood.

| yard | level | who | how they come |
|---|---|---|---|
| dc1 / dc2 | 9 / 13 | as before | dc2 out of the lava |
| **dc7** | 17 | purse, blister, 3 imps | |
| dc3 | 19 | a guard | |
| **dc8** | 21 | slag, kite, 2 imps | out of the lava |
| dc4 | 24 | as before | |
| **dc9** (aside) | 26 | warden, kite, cantor, imp | out of the lava |
| **dc10** | 31 | toller, blister, lamp, 2 imps | out of the lava |
| dc6 (aside) | 28 | as before | |
| dc5 | 35 | as before | from the wall |
| **dc11** | 39 | a guard | from the wall |
| **dc12** | 45 | twin, warden, kite, cantor | from above |

Who climbs or drops waits until you are within 30 m, so you see it; with friends they are there from 60 m, as before. Nobody can be fought on the way in.

A yard comes back every 90 seconds, as before. A phone still shows at most as many bodies at once as in every other land (6 on low). No yard lies on a stone where you have to jump.
