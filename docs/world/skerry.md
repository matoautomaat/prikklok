# The great Ebbstone Coast

![before and after](skerry.png)

Drawn from the table the game itself reads (`web/sky/places/skerry_plan.js`): `node tests/sky/tools/skerry-map.mjs > docs/world/skerry.svg`. Times are for running at 7 m/s along the path, without stopping.

## Before and after
| | before | after |
|---|---|---|
| room | 150 x 110 m | 450 x 330 m (turtle size 3), and Coral Beach beside it |
| wharf to beach | 8 s | 52 s by the way, 45 s for who cuts every corner |
| beach to the ice palace | no path, about 10 s | 57 s, at least 48 s |
| ice palace to Skerrok | no path, about 8 s | 52 s, at least 45 s |
| Skerrok to the wharf | 12 s | 53 s, at least 45 s |
| from the round up to the lighthouse | not there | 32 s from the south, 42 to 51 s from the other sides |
| the whole round | 24 s | about 3 and a half minutes, without looking at anything |

## How it lies
**Ridges.** Eighteen ridges of rock (`WALLS`) hang in from the sides in turn. You go round them, never over; so nobody walks straight from one main place to the next, and what comes next is seen at the last bend. `tests/sky/skerry.test.mjs` measures the shortest way over the ground, not only the road.

A great round along the edge, five main places on it or in its middle, and between two of them always another country. Four spokes go to the lighthouse in the middle.
From there you see everything, and you glide or slide down to wherever you like. So nobody walks back the same way.

| region | what it is | light and sound | what the way there tells | animals (levels) |
|---|---|---|---|---|
| **Ebbstone Wharf** (start) | fishing huts on stilts, nets that dry on racks, boats on the dry | warm, wood that creaks, gulls | | softest (23) |
| **Saltgrass** | a salt lagoon with reeds, a plank path over the water, herons | wide and hazy, wind in grass | the last net racks stand in the grass; the grass turns to sand, and you hear the beat of the DJ | 23 to 24 |
| **Coral Beach** | the party beach, exactly as it is and where it is | music | | none, a peaceful place |
| **Wreck Dunes** | high dunes, a bay that fell dry, a ship on its side | gold, wind, sand that hisses | the music gets softer behind the first dune | 24 to 26 |
| **Hush Pines** | a pine wood; first needles, then rime on the needles, then snow | green, dim, quiet | the first trees stand in the sand; the first snow lies in the shade of the trunks | 26 to 28 |
| **Snow headland** | the snow quest as a whole: clearing, forest, ice palace | blue, still, aurora | the lantern light in the wood | none in the footprint |
| **Rime Flats** | a frozen sea floor with ice sheets that stand up | white wind, ice that sings | snow gets thin, dark stone shows through | 32 to 34 (Sleet Crane) |
| **Basalt Field** | columns as high as houses, a wood of stone | grey, hollow echo | footprints as big as a boat; no bird sings any more | 29 to 31 |
| **Sleeping Shore** | Skerrok between his rocks | low, the ground breathes | you feel each breath from 90 m, long before you see him | Skerrok 28 or as the giants' list says |
| **Gull Cliffs** | 10 m up along the edge; below, a shore with a wreck and one singing cave (more caves in the cliff itself are not built) | bright, hundreds of gulls, surf | the way climbs out of the rocks into the light | 28 to 30 |
| **Tide-pool Maze** | stepping stones between dozens of pools; in its heart the princess of the sea | glitter, dripping | the way comes down with a view over all pools | 26 to 28 |
| **Ebb Rocks** | two rocks before the pools, a sunken shrine on one and a cave on the other; the sea opens and shuts the low ways (pictures: [open](skerry-tide-open.webp), [closed](skerry-tide-closed.webp), [the shrine](skerry-tide-shrine.webp)) | turquoise, foam, surf | two ways from the shore and one between the rocks: a loop | 28 |
| **Lamp Hill** | heather, standing stones, and the lighthouse you see from everywhere | purple, wind; at night the beam goes round | | 25 to 27 |

The tide (`echo/skerry/tide.js`, plan `EBB` in `places/skerry_plan.js`) runs on the clock of the service, so two friends see the same sea: 40 s out, 10 s in, 7 s to turn. While you or a friend are out there it stays out; if it finds you in it, it draws back in three seconds. The water over the ways is about one metre deep, so nobody drowns. With the glider you can cross any time. Nothing is lost.

Play it with a program that taps like a thumb, against the real rules: `tests/play/snow_quest.mjs` walks the road from the wharf to the palace with the princess, `tests/play/skerrok.mjs` fights Skerrok to the end (both need `tests/play/snow_serve.mjs`).

Red dots on the map are the 27 places kept free for things to discover (`SPOTS` in the plan, with the kinds of `docs/echo-isles/DISCOVER.md`): about one each 15 seconds.

## What moves, and what does not
- **Coral Beach keeps every coordinate.** So it is the middle of the land that moves: the turtle now lies at (75, -99). Who saved a game on the beach stands where they stood.
- The wharf moves by (170, -6), Skerrok with his rocks and his sea by (199, -167), the snow quest by (-29, -179). Each group moves as a whole (`MOVE`), so within a group no distance changes: the fight, the films and the clearing stay as they were.
- All ids stay: areas, homes, finds, the guard, chests. New ones are added.

## Asked from the shared technique (`claude/world-big`)
1. A saved place on the old coast must become a place on this one: `MOVE` by the nearest group (`map` version goes from 1 to 2).
2. The far view: the lighthouse, the palace and Skerrok's rocks must be seen beyond the view distance (150 m on the weakest phones).
3. Ground, grass and shadow in squares, so that only what is near is made and drawn.

## Limits
On the weakest phones the goal is 90 drawings and 130 000 triangles, never above 120 and 220 000. Two regions are never both near, that is what the distance is for.

The palace of ice at low, forty looks from five places (before / now, heaviest): doorstep 192 000 / 140 000, hall 168 000 / 112 000, terrace 174 000 / 127 000, top bridge 150 000 / 123 000, rail 184 000 / 122 000. On the doorstep you see the hall and the coast at once: 96 views, at most 129 000; with the lens pressed against the gate two spots of 137 000 to 140 000 are left. Hall, mirror and spiral stair lie in slices there and only what the gate shows is drawn (`echo/snow/seen.js`, `createSlices`); compared pixel by pixel with everything drawn, at most some 30 loose pixels differ. From inside, the land is drawn only through the gate (`echo/snow/seen.js`). On every great land the ground has a third, coarser form from 180 m on, and the light under the lanterns is drawn within 110 m.

## Pictures

The palace from the wharf: [skerry-palace-far.webp](skerry-palace-far.webp). From the deck of the ship the sail stands before it; on the first steps of the wharf you see it.

Twelve spots, tier low: [noon](skerry-noon.webp) (taken before the dunes were made less steep), [evening](skerry-evening.webp), [night](skerry-night.webp) (dunes and lighthouse beam since made softer), and [things to discover](skerry-find.webp).
