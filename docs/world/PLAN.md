# The big lands: plan

The owner, 26-12: the lands are too small, everything is stacked on top of each other, there is no transition, there is too little to explore.
No new lands: the present ones become real. This is the shared foundation; every land has its own builder.

![Ebbstone Coast](map-skerry.webp)
![Bellwater Reach](map-bellwater.webp)

The maps come from [`layout.mjs`](layout.mjs) (`node docs/world/map.mjs` draws them and works out the times). It is a sketch in numbers: a builder
may move things as long as the measures below hold.

## 1. How it is today (measured)

`node tests/sky/tools/measure_lands.mjs` looks for the shortest way on foot at 7 m/s over the ground the game itself uses: walking, one jump up,
a drop of at most 7 m; no lift, rope or gliding. Times for the shortest way, not for the road.

| Land | Size | Ground | Shortest ways on foot |
|---|---|---|---|
| Ebbstone Coast | 176 x 145 m | 16,008 m2 | arrival to Skerrok **7 s**, to Coral Beach 9 s, to the Rime Flats 12 s; Rime Flats to Skerrok **6 s** |
| Bellwater Reach | 170 x 155 m | 17,772 m2 | arrival to Croaker **7 s**, to Plough **7 s**, to Bellhart 22 s; the princess only by the lifts (back down: 11 s) |
| Giants' Mountain | 158 x 111 m | 13,200 m2 | arrival to Ashyoke 14 s, Holle 21 s, the empress 22 s, Krakel 24 s, Nian 32 s, Donderwiek 85 s |
| Cloud Islands | 241 x 218 m | 22,432 m2 | camp to meadow 0 s, grove 10 s, falls 8 s, ember 10 s, crags 13 s |
| Sky Castle | 168 x 110 m | 13,776 m2 | the way up goes by ropes and stairs: not found on foot |
| Haunted House | 155 x 111 m | 12,260 m2 | one place |
| Fair | 175 x 136 m | 13,056 m2 | one place |
| Disney Park | 609 x 433 m | 204,836 m2 | arrival to the five parts 9 to 46 s |

Size includes what stands beside the turtle. The park already lies on a turtle of size 4, so size itself works in the game.

## 2. The new measures

- **Size 3** for Ebbstone Coast and Bellwater: 450 x 330 m, three times as long and wide, nine times the ground.
- **Main places** (arrival, beach, princess, giant): at least **45 s** on foot by the shortest way, not only by the road. The road alone does not
  give that: ridges, water and cliffs close the straight line. The builder proves it with the measuring script; the test holds it.
- **Three to six regions** per land, each with its own ground, plants, light, sound and animals.
- Between two regions a **transition** you walk through for 5 to 10 s: a gorge, a gate, a hanging bridge, a tide flat. Light and sound turn there.
- One **landmark** that rises above everything, seen from every region.
- Every **15 to 20 s** something small: a view, cave, wreck, animal scene, puzzle, chest, or a shortcut that opens from the far side.
- Shortcuts open only after you have walked the long way once.

| Road in the sketch | Metres | Seconds |
|---|---|---|
| Ebbstone: arrival to beach / beach to Rime Flats / Rime Flats to Skerrok / arrival to Skerrok | 318 / 328 / 335 / 437 | 45 / 47 / 48 / 62 |
| Bellwater: arrival to Croaker / Croaker to Bellhart / Bellhart to Plough / Plough to princess / arrival to Plough | 346 / 374 / 380 / 385 / 412 | 49 / 53 / 54 / 55 / 59 |

**Old pieces move as a whole.** The shore of Skerrok, Coral Beach, the grove of Plough: each keeps its own shape and everything on it, and goes to
its new middle (`moved` in layout.mjs). So fights, homes and finds stay the same to each other, and every id stays.

## 3. The other lands, in this order

1. **Giants' Mountain** (size 2.5). Seven giants within half a minute. A foothill region per giant round the mountain: ash wood, lake basin, wind
   ridge, bone field, the Slag Yard and the shell terraces. The mountain itself stays. Waits for the gate before Ashyoke.
2. **Cloud Islands** (present isles further apart, about 1.8 times). More air between them, small stepping isles, wind roads and bridges as
   transitions. Last word with the lead: everybody's own things stand here.
3. **Haunted House** (size 2). Village street, graveyard hill, drowned orchard, then the house.
4. **Sky Castle** (size 2). Farmland, river, siege field and town before the gate. The Demon Castle stays where it is.
5. **Fair** (size 1.8). A camp of wagons, a night market and a lake before the rides.
6. **Disney Park**: big enough. Only transitions between the five parts.

## 4. The technique

A phone may never notice that the land is big. Goal at tier low: at most **90 drawings and 130,000 triangles**, never above **120 and 220,000**.
Memory for one land on an iPhone: 60 MB for shapes and pictures together, of which 12 MB for the ground.

- **Ground in cells** of 24 m: fine near you, light further on, with a skirt so no gap shows. Same height as the rules use, always.
- **Things per cell**: made in small bites of time before you get there, at most 2 ms per picture, freed when you are well past.
- **Static scenery** is merged per paint, so a cell costs as many drawings as it has paints.
- What you see from everywhere (landmark, ridges, giants' silhouettes) has a light far form that always stays.

## 5. Interface for the builders

Version 1. New files only; what is here stays compatible, more may be added.

```js
import { bigLand } from './big.js';                   // web/sky/places/big.js: what you stand on (also runs on the service)
const B = bigLand(C, K, {
  key: 'skerry', edition: 2, size: 3,
  extra: [[x, z, r]],                                  // ground beside the turtle
  hills: [[x, z, r, h]],                               // soft hills; h below 0: a hollow
  ridges: [{ pts: [[x, z]], w: 7, h: 8 }],             // rock you go round
  regions: [{ key, x, z, r, mood, name: [en, zh], light: { fog, tint, k }, sound }],
  passes: [{ key, from, to, x, z, r, name: [en, zh] }],
  roads: [{ from, to, w: 3.4, pts }],
  mark: { key, x, z, h, name: [en, zh] },
  mains: [{ key, x, z }],                              // the test measures these: 45 s apart
  moved: [{ key, from: [x, z], r, to: [x, z] }],       // old pieces; old saves follow them
});
B.at(x, z)                height of the ground           B.go('skerrok', x, z)   where an old spot of that piece lies now: [x, z]
B.regionAt(x, z)          the region you are in          B.blend(x, z)           [{ region, k }]: how much of each, for light and sound
```

```js
import { createBig } from './big/index.js';           // web/sky/echo/big/: what you see
const big = createBig({ w, C, root });
big.put({ x, z, r, near: 70, make(), free(o) });      // make: a function or a generator (yield = "go on in the next picture"); gives an Object3D
big.update(me, dt);  big.dispose();
```

Rules: everything deterministic in `places/` (`Math` from `combat/rt_exact.js`, no `**`); English and Chinese only; at most 64 lanterns per land;
no coordinate beyond 500; ids of homes, finds and guards never change.

## 6. Old saves and the release

- A saved spot carries no layout number today. From now on it does (`edition`). A spot without one is read as the old layout: it follows the piece
  it was on (`moved`), else the nearest safe ground; never air, rock or water.
- Homes, finds, chests, quests and beaten giants are kept by **id**. Ids stay, so nothing is lost.
- The service plays every fight again on **its own copy of the land**. An old page and a new service would disagree about the ground. So the
  service keeps both layouts for a while (`places/old/`), and the page says which one it stands on; no number means the old one.
- Order of release: first the service (knows both), then the page. The old layout goes when no old page is left.

## 7. State

Plan and maps: done. Everything in sections 4 to 6 is **not built yet**; the lead and the coordination document say what is finished.
