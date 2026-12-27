# The Giants' Mountain as a real country

**Being built on `claude/peak-path`, branch only.** The map and the older pictures belong to the plan; the text below is the plan too.

**Step 1 is there: the ground.** You walk the whole round, both ways, with the runner of the game. Built: land, roads, lake (water only), pines, stones, Split Peak, frozen fall, the younger turtle, morning light, six level clearings.
**Not there yet:** bell and ice floes, fog lamps, finds, homes, short cuts, sound and wind per region, soft change of the light in the neck, packs.

![Step 1, 844x390, lowest quality](peak-step1.webp)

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
- A **gate** at the second neck: the ridge road comes out at the mountain again.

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

## Look

![Cold Lake with the frozen fall and the Split Peak](peak-look-lake.webp)
![The Split Peak from the climb](peak-look-split.webp)
![From the ridge back to the old mountain](peak-look-back.webp)
