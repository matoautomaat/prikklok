# The Giants' Mountain as a real country

**Being built on `claude/peak-path`, branch only.** The map and the older pictures belong to the plan; the text below is the plan too.

**There now:** land and roads both ways, lake with floes and the bell, seven fog lamps, pines, Split Peak and its chain, frozen fall, warm spring, crystal cave, the seat with the view, ten homes (levels 23-28), sound per region, six level clearings.
**Not there yet:** the eye of the young turtle (it waits for her new body: the mane of the present one hides the eye from everywhere on the rim), and the packs of monsters (their clearings are free).

![Third look, 844x390, lowest quality](peak-3-wide.webp)
![From the ridge](peak-3-down.webp)
![The same at sunset](peak-3-sunset.webp)
![Upright, 390x844](peak-3-up.webp)

Snow on the rock follows height and slope over the corners of the faces, with a torn edge worked out in the picture (`echo/peak_east/rock.js`); on the ground it is in `nature.js` (`C.crag`), with the prints of who walked the road before.

Files: numbers `places/peak_east.js`; drawing `echo/peak_east.js` and `echo/peak_east/`; the old rock seen from far `echo/peak_far.js`; test `tests/sky/peak_east.test.mjs`.

![Map](peak-map.webp)

## The idea

Beside the old turtle sleeps a younger one, and their shells have grown together. Her back is the new country: **The Daughter's Back 幼龟之背**.
Everything new lies east of the old land (x over 46). It is the same land on the map of the sky: you walk there, without a loading screen.
The old side stays dark and stormy, the new side lies in clear morning light. After the climb with the giants it is a place to breathe.

New ground: about 28,700 m2, against 13,200 m2 today.

**Not touched:** all giants and lords with their arenas, the main road, the cage, Ashyoke's yard, the Horned Gate (x -70..-40, z -20..30), every home, find and saved place.
One arena lies under the edge of the new land on the map: Diepbek, 45 m lower, in the caves.

## The walk

| Part | Road | At a run (7 m/s) | What changes |
|---|---|---|---|
| Foot of the mountain to the fog | 152 m | 22 s | grass, scree 碎石坡, first dwarf pines 矮松 |
| Fog hollows 雾谷 | 58 m | 8 s | sound goes soft, lamps in the fog |
| Climb over the outer rim | 119 m | 17 s | pines get white, the snow line at 13 to 17 m |
| Snow ridge 雪脊 back to the mountain | 181 m | 26 s | wind, the view over everything |
| Lake shore 寒湖, across the middle | 95 m | 14 s | cold lake, ice floes |

The round is about 510 m: 73 s without stopping once. In the sketch a program looked at the ground along every road: no holes, and no step higher than half a metre.
It was not yet walked with the runner of the game.

## Finding the way without the map

- **The Split Peak 双裂峰**: one summit broken in two, 40 m high, on the ridge. Through the crack you see the sky. From the lake it is one tower, from the rim two.
- **The old mountain** in the west, always the way home.
- Cairns with a red cloth along the ridge, and the light of the shepherd's hut in the valley.

## Eight things worth the walk

1. **The sleeping face 沉睡的脸**: from one spot the boulders of the scree make a face. Stand there and it opens one eye.
2. **The shepherd's hut 牧人小屋**: a fire to sit by, and this map painted on the wall.
3. **The bell on the island**: hop over the ice floes, ring it, and the whole valley answers.
4. **Seven fog lamps**: light all seven and the fog opens. They stay lit.
5. **Warm spring** at the bottom of the fog.
6. **The young turtle's eye**: from the outer rim you see her wake and look at you.
7. **Cairn view**: a bench with the whole mountain in one look.
8. **The cave behind the frozen fall**: chest, and the start of a short cut.

The spring, bench, cave and chest can use the building blocks in `places/discover.js`. The others are new and small.

## Three short cuts, each opened from the far side

- A **rope** from the rim down into the fog.
- An **ice slide** from the ridge, through the cave behind the fall, to the lake.
- A **gate** at the second neck: the ridge road comes out at the mountain again. (Built as a rope lift on the ridge.)

They would stay open for good. How that is kept needs a look first: no change to the database is planned.

## Packs of monsters

Six clearings of 9 to 10 m round, beside the road and never on it, so whoever wants to walk can pass. Four are flat enough as sketched, two need levelling.
I make the places; which monsters come is for whoever builds the packs. New homes for creatures: about ten. No pet fights.

## Phone first

Counted in the sketch, lowest quality, whole land loaded, 8 directions at 8 places:

- 61 of 64 looks stay under 130,000 triangles. The 12 heaviest use at most 57 drawings, separate pictures up to 61 (goal: under 90).
- **3 are over**, all from the high ridge towards the old mountain: 161,000, 145,000 and 136,000. The rock of the old mountain is drawn in full there, about 53,000 triangles.
  Its far version must come first. That touches how the old mountain is drawn, not its shape.
- Creatures, finds and the young turtle herself (head and legs) are not in the sketch, so not in these numbers.

Not tried: a real phone.

## Order of work

1. Ground, roads, necks and the far version of the old mountain. Count, and walk every road both ways.
2. Trees, rock, lake, fog, snow, light and sound per region.
3. Finds, short cuts, homes, clearings.
4. All tests, all-round count, pictures.

After each step a push, so that others can look and stop me.

## To decide

1. **Base.** The lead named main `6d12db1d`. This land needs the tile engine for big lands, which is only on `claude/world-big`. At `56229015` that branch has this main in it. Proposal: build there.
2. **Light.** Clear morning in the new country (as in the pictures), or the storm of the old mountain everywhere? Proposal: morning.

## Built so far

1. **Ground** (step 1): land, roads, necks, far version of the old mountain.
2. **The mountain itself**: the ridge wall has ribs and gullies. Behind the ridge road stands a chain of peaks, 10 to 66 m high, with the Split Peak (80 m, was 40) above them,
   and one pale ridge far away. Snow lies on top and on ledges only. The frozen fall is narrow above and wide below, with rock showing through and a frozen brook to the lake.
   The path has soft edges and no flat stones. Going into the new country, the other lands move away to 2.3 times as far, so the Ferris wheel no longer stands behind the mountain.
3. **Floes, bell, seven fog lamps**: tried in the running game at phone size, on a computer. All thirteen hops go with the player's own jump, the bell is answered, all seven lamps can be lit,
   the fog opens and is still open after a reload. The sound itself was not listened to.

4. **Finds and short cuts**: a sleeping face of boulders that opens one eye when you stand in the ring of stones; the shepherd's hut with a fire, three tales and a painted map that hints at what you have not found yet;
   a rope from the rim into the fog (let down once, from then on a way up and down, also after a reload); an ice chute from the ridge to the lake; a rope lift on the ridge.
   That lift took the place of the planned gate at the second neck: the land is open there, a gate could be walked round. Lanterns burn at the four resting places.

**Weight**, 20 places, eight directions, standing still, whole land loaded, with a new player:
low at most 113,346 triangles, (238, 20) to the west. Medium at most 192,794, from (60, 10) to the west.
(All 20 places were counted before the last trim: 118,867 and 196,177. After it only the heaviest were counted again, five at low and four at medium.)
With a grown hero more animals walk about. Low: 102,000 to 110,000 at (-16, 57), as much as without this land. Medium: mostly 186,000 to 203,000 there, short peaks to 222,000 when animals stand next to you (173,000 to 199,000 without this land),
and 220,000 to 260,000 at the Horned Gate, which it also is without this land. Right after a jump of the player the count is higher for a moment (135,000 seen at low, 131,000 without this land), until the game knows what is hidden.
While walking the ring there was one such moment, 122,000, at (51, -25).

**As a stranger**, level 1 and level 22, upright and sideways: a board at the fork by the camp now points to the valley (`peak-sign.webp`), no pine stands within 4.6 m of a road, one loose slab is gone.
Beside animals of level 23 a level-1 player was left alone in all places tried; a level that is too high is shown in red (`peak-stranger.webp`: left level 1, right level 22).

**Played**: two players in one browser, by touch only, walked the whole ring next to each other (36 points each, none missed, never stuck) and went down the ice chute. On a computer, not on a phone.

Held sideways, the lens does not tilt far enough to show the top of the Split Peak from the valley. Held upright it does.

![The new country from the first hill](peak-step2.webp)
![Looking up at the Split Peak, phone upright](peak-up.webp)
![On the ridge, looking down](peak-down.webp)

## Look

![The new country in the morning](peak-4-wide.webp)
![Upright: lake, bell and the Split Peak](peak-4-up.webp)
![The ridge, with the prints of who went before](peak-4-down.webp)
![The shepherd's hut](peak-4-hut.webp)
![The face wakes](peak-4-face.webp)
![The rope lift on the ridge](peak-4-lift.webp)
![Two players on the ridge](peak-4-two.webp)

![Cold Lake with the frozen fall and the Split Peak](peak-look-lake.webp)
![The Split Peak from the climb](peak-look-split.webp)
![From the ridge back to the old mountain](peak-look-back.webp)
