# Bellwater becomes a country

![Before and after, same scale](bellwater-map.webp)

The picture and the times are computed from `web/sky/places/bellwater_land.js`; the ground is built from the same file.
Again: `NODE_PATH=$(npm root -g) node docs/world/bellwater-map.mjs`. Times are road length at the running pace (7 m/s), not yet walked in the page.

| | before | after |
|---|---|---|
| land | 150 × 110 m | 456 × 324 m (turtle size 3) |
| road, arrival to Bellhart | about 340 m, 48 s | 1935 m, 277 s |
| time between two main places | 8 to 15 s | 45 to 49 s, straight line 107 to 193 m |
| heights | 0, 6, 11 m | 0, 5, 7, 10, 15, 21, 26 m |

## The road
| leg | road | on foot | levels | what lies between |
|---|---|---|---|---|
| Wharf → Pearl Croaker | 319 m | 46 s | 5–7, 8–10 | bell pastures with grazing animals, round the foot of Heron Ridge, first boardwalk, stilt houses |
| Pearl Croaker → Terrace Village | 320 m | 46 s | 8–10, then peace | reed bank, up through the fields in three bends, water wheel, scarecrow |
| Terrace Village → Drowned Temple | 346 m | 49 s | peace | down the ramp, orchard walls with round gates, blossom, wind bells |
| Drowned Temple → Maple Plough | 314 m | 45 s | 11–13 | over the river, the wood closes above you, roots you go under, side path to the Seven Small Beds |
| Maple Plough → Hanging Bridge | 319 m | 46 s | 11–13, 14–16 | into the gorge, past the foot of the waterfall, two ledges up the wall |
| Hanging Bridge → Bellhart | 317 m | 45 s | 17–19, 20–22, 23–25 | the Eyrie, then mist, standing stones, a tarn. You hear the bells from the Eyrie on |

Every 15 to 20 s something small. Spots kept free for the building blocks of `docs/echo-isles/DISCOVER.md`: `bench` Heron Ridge, `flock` pastures and lakes, `wreck` lakes, `nest` reed bank, `scarecrow` fields, `gate` orchard, `shrine` Drowned Temple, `tree` mossy wood, `cave` behind the waterfall, `spring` and `harp` moor.

## Regions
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
- Bell rail: from the tower down to the lakes, 210 m, 19 s. Over the roofs: from the tower to the orchard, with the umbrella.
- Wind chime lift: between village and moor. It opens from above, so it closes the loop and never skips the levels the first time.
- Orchard gate: opens from the orchard side; after that the temple is 22 s from the wharf.
- Boats: across the lakes, and down the river from the gorge to the wharf.

## What stays where it was, and what moves
Stays: the whole southern rim, so harbour, start, jetty, Bell Spire and its chute, and the Trader's stall.
Moves, with the same id: Pearl Croaker, Maple Plough, Bellhart, the tower, all homes of animals and all finds. The Seven Small Beds move into the wood behind Fox Ridge (now 60 m from the wharf, then 158 m in a straight line). Saves keep ids and steps, so nothing found or beaten is lost.
A level step per region stays as it is in `echo/rules/wilds.js`: the hanging bridge becomes the "Old Bridge" part, the top of the gorge "Under the Cliff".

## Asked of the world architect
1. Turtle size 3 with its middle at z −108: far view, belly, map picture, shadow box.
2. Ground, grass and shadows per cell: at the low setting this land has nine times as much grass to sow.
3. A save that stands on a spot which is now inside a cliff or under a plateau: put it on the ground above, or at the nearest checkpoint.
4. A boat that carries you along a line of points (lakes and river), if you make one; otherwise I make it in my own folder.
