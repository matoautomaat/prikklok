# Bellwater becomes a country

![Before and after, same scale](bellwater-map.webp)

The picture is drawn from `web/sky/places/bellwater_land.js`; the ground is built from the same file.
Again: `NODE_PATH=$(npm root -g) node docs/world/bellwater-map.mjs`.

**State: grey ground.** All of it can be walked, from the wharf to Bellhart and to the bay, both ways (`tests/sky/bellwater.test.mjs`), and it was walked in the page at tier low. The regions are not painted yet: the names below that have no picture in the game (houses, orchard, stairs under water, ferns, heather, boats, the two gates) are the plan.

Changed since the first map: that one could be cut short by hopping down low cliffs, and a princess still stood beside the harbour. Now there are two storeys, the low country in the south and the high country in the north, with a cliff of 8 m between them, and ridges that close the straight lines. The Trader's stall and the Bell Spire moved to a bay of their own in the south-east, the Seven Small Beds to the orchards.

| | before | after |
|---|---|---|
| land | 150 × 110 m | about 460 × 330 m (turtle size 3) |
| road, arrival to Bellhart | about 340 m, 48 s | 1856 m, 267 s |
| roads in all | one | two, 2212 m, 318 s |
| heights | 0, 6, 11 m | 0, 5, 10, 15 and 8, 20, 26, 31 m |

## The road
Walked by the runner of the game (`sim.js`), without jumping.

| leg | road | on foot | levels | what lies between |
|---|---|---|---|---|
| Wharf → Pearl Croaker | 351 m | 50 s | 5–7, 8–10 | pastures, round Heron Ridge, between the lakes |
| Pearl Croaker → Terrace Village | 309 m | 45 s | 8–10, then peace | reed bank, up through the fields in three bends |
| Terrace Village → Seven Small Beds | 156 m | 22 s | peace | down the ramp, into the blossom |
| Seven Small Beds → Drowned Temple | 135 m | 19 s | peace | along the edge of the cliff, view over the pastures |
| Drowned Temple → Maple Plough | 274 m | 39 s | 11–13 | over the river, round two roots as high as a house |
| Maple Plough → Hanging Bridge | 331 m | 48 s | 11–13, 14–16 | up the river, to the foot of the waterfall, two stairs up the wall |
| Hanging Bridge → Bellhart | 300 m | 44 s | 17–19, 20–22, 23–25 | the Eyrie, then the moor. You hear the bells long before |
| Wharf → Spire Bay | 356 m | 51 s | 5–7 | the ford, round Fox Ridge, Drum Ridge and Gull Ridge |

The village and the temple are resting places on the way, not main places: from one princess or giant to the next is always more.
The shortest way there is (walk, one jump up, drop up to 7 m; the measuring tool of the world architect): wharf → Croaker 46 s, wharf → Spire Bay 47 s, Croaker → Beds 54 s, Beds → Plough 45 s, Plough → Bellhart 63 s, wharf → Bellhart 168 s.
Going back is quicker, because you may jump down: Bellhart → wharf 111 s on foot. The rail and the roofs are quicker still. Beds → Croaker is 31 s that way.

Every 15 to 20 s something small. Spots kept free for the building blocks of `docs/echo-isles/DISCOVER.md`: `bench` Heron Ridge, `flock` pastures and lakes, `wreck` lakes, `nest` reed bank, `scarecrow` fields, `gate` orchard, `shrine` Drowned Temple, `tree` mossy wood, `cave` behind the waterfall, `spring` and `harp` moor.

## Regions
![the regions at noon, in the evening and at night](bellwater-regions.webp)

Each row one region, at noon, in the evening and at night, at the low setting: village, orchards, lakes, old wood, moor, drowned temple, hay meadow, hanging bridge.

| region | ground | light and sound | animals |
|---|---|---|---|
| Wharf and pastures | short grass, low stone walls, river | clear, bells of the herd, water | woolly grazers, larks |
| Reed Lakes | shallow water, boardwalks, stilt houses | silver green, low mist in the morning, frogs | herons, dragonflies |
| Terraces and village | three steps of rice and barley, houses with terracotta roofs | gold, voices, water wheel | hens, a dog, people who work, eat and go home |
| Bell Orchards and Drowned Temple | plateau, walls, blossom; a court with stairs that go on under the water | pink, wind bells, dripping | bees, koi |
| Mossy Wood | roots as high as a house, ferns, little sun | dark green, beams of light, everything muffled | owls, fireflies at dusk |
| Waterfall Gorge | wet rock, ledges, bridge 15 m up | cold blue, spray, thunder of water | swifts |
| High Moors | heather, standing stones, tarn | mist, wind, far bells that come nearer | hares |

## Quick ways and the loop
- Works: the bell rail, from the tower over the whole west down to the lakes, 200 m. The roofs, from the tower down to the orchards. The wind chime lift between village and moor: it opens from above, so it closes the loop and never skips the levels the first time.
- Works: two stairs through the cliff, from the pastures to the orchards and from the bay to the old wood. A gate stands at the head of each and its bar is on the upper side: it opens from above, once, for good.
- Works: the reed boat, on the river from under the waterfall to the ford by the wharf, 121 m, both ways. Step on and it goes; wait on the bank and it comes to you. It goes on the river and not over the lakes, because the lakes are ponds with land between them.

## What stays where it was, and what moves
Stays: harbour, start and jetty. Everything else moved as whole pieces (`MOVED`), with the same ids: giants, tower, spire, both princesses with their steps, animals, finds. Saves keep ids and steps, so nothing found or beaten is lost.
A save from the small land goes to the moved piece it stood on, otherwise to the ground above or the nearest safe place (`C.moved` and `settle` in `places/big.js`; tested for the whole old land).

## Asked of the world architect
1. Turtle size 3 with its middle at z −108: far view, belly, map picture, shadow box.
2. Ground, grass and shadows per cell: at the low setting this land has nine times as much grass to sow.
3. A save that stands on a spot which is now inside a cliff or under a plateau: put it on the ground above, or at the nearest checkpoint.
4. A boat that carries you along a line of points (lakes and river), if you make one; otherwise I make it in my own folder.
