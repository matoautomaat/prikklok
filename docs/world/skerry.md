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

## Walked as a player (27-12)
Lying phone, tier low, from the ship to Coral Beach, the ice palace, Skerrok and back. Longest pieces with nothing to see, do or fight within 16 m:

| where | before | now | what lies there now |
|---|---|---|---|
| Saltgrass, from the first ridge to the barred gate | 13 s in one piece, 30 s with one animal home | 7 s | a climb with a chest, a bench over the lagoon, an animal home |
| Rime Flats, from the palace over the frozen floor | 23 s | under 12 s | a climb of ice with a chest, the birds and the second home of the Sleet Crane beside the way (both lay out of sight), a crystal |
| from Skerrok up to the Gull Cliffs | 17 s | 7 s | a climb with a chest: from its top you see the shore of the giant; an animal home on the height |

![before and after](skerry-empty.webp)

The climbs: `places/skerry_climb.js`, one jump a step. `tests/sky/skerry_climb.test.mjs` climbs them and measures the round: never more than twelve seconds with nothing. `tests/play/skerry_climb.mjs` does it in the page with two thumbs and opens the chests.
Still thin, not touched: the spokes to the light (west 13 s, north 13 s, east 16 s) and the way round the hill.

On both maps every country now has its own colour and the plank path lies on them; the big map writes the names of the five main places (`places/skerry_map.js`, read by `echo/map.js`). Still so: the ways to the Ebb Rocks are drawn as sea, also when they lie dry. East of the palace the snow hides the path for some 40 m: the map shows it, the ground does not.

## The long bridge to the palace of ice
![from the shore](bridge-shore.webp)

The palace stands 106 m further out, on the open sea (`echo/snow/places.js`: `H`; what belongs to the shore, the song, the lantern, the screen, hangs on `SHORE` and did not move). A bridge of ice leads to it: 107 m along, about 17 seconds of running, up in a slow curve to 9 m above the water and down again, swinging 18 m to the west so that from the shore the whole palace stands free beside it. Two places to look out and a pavilion in the middle, four arches, lanterns that grow brighter near you.

- `echo/snow/bridge_plan.js`: where it lies, what you stand on, the railing (it holds you, nobody hangs on it), and where you come back when you fall: on the bridge, beside the place where you fell. `echo/snow/bridge.js`: the picture.
- The slide ends on a wide floe east of the palace; from there a short way over the ice leads back to the foot of the bridge.
- After her song she walks home over it. Who runs ahead does not wait: while the lens does not see her she comes on behind you, and stands at her door about 11 seconds after you (`echo/snow/home_walk.js`, test `tests/sky/snow_home.test.mjs`).
- Who was saved in the palace or on the bridge and comes back when it is gone wakes at the head of the bridge (`wake` in `places/skerry_bay.js`).
- The far turtle with the castle has a spot of its own here (`OWN.skerry` in `echo/travel.js`), so that from the shore nothing hangs behind the palace.
- In the film it runs out of her door towards the land with her last line. It melts with the palace, from the shore outwards.
- Test: `tests/sky/snow_bridge.test.mjs`. [On the bridge](bridge-walk.webp), [from the palace](bridge-palace.webp), [a clip of the walk with its sound](../style/ice-bridge-walk.mp4) (picture and sound were taken in two runs over the same way and laid together). [The long sky bridge](../style/sky-bridge.mp4), 34 seconds: seen from the shore, over it with the princess in your arms, over the railing, to her door, down on the ice wings, and the beach that cheers.
- Weight at low, eight directions each: at her door at most 57 drawings and 111 000 triangles with the bridge in view, on the terrace 59 and 117 000. What lies under the great roof is not drawn when you stand on it (`echo/snow/seen.js`). Two owners together: at most 110 000 (`tests/play/snow_side.mjs`: side by side on the bridge, the terrace and the floe, running over it, one falls).
- With you, the ice princess, her snowman, a second princess and a friend, both of you riding, at her door: at most 117 000 lying (844x390) and 96 000 upright (390x844) (`tests/play/snow_end.mjs`). With the princess beside you, behind you or in your arms over the bridge: at most 114 000 (`tests/play/snow_carry.mjs`).
- The whole round over the coast with an old save, a princess beside you, in your arms and behind you on your animal: at most 115 000 triangles and 71 drawings lying (on foot at (225, 12), between the cliffs and the wharf), 96 000 and 59 upright; nothing of the save changed (`tests/play/skerry_whole.mjs`). [The big coast in 27 seconds](../style/big-ebbstone.mp4), with its sound: wharf, wreck dunes with the princess in your arms, tide flats, basalt columns, gull cliffs, and on wings from the lighthouse hill.
- When it melts while you are on it, wherever you stand: dry on the shore by its head, and who was with you is there too (`tests/play/snow_melt.mjs`). Under its four arches the lens keeps its full distance (`tests/play/snow_gates.mjs`).
- Who has no such palace never sees a friend standing on the open sea: he fades with his first steps on the bridge (`echo/snow/haze.js`).

## Along the way in the open land
- The salt grass, the wharf and the slope of the Gull Cliffs have small things of their own (`echo/skerry/meadow.js`): sea lavender, daisies and thrift in ribbons that wind through the grass, sea thistle, reeds where the ground is low, driftwood, stones with yellow lichen, crab pots against the huts. Low, only for the eye, never on a way or in the quay's sand; full within ten metres of a way, thin beyond, gone from 42 m on a small phone. Test: `tests/sky/skerry_meadow.test.mjs`.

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
