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

**Built.** It works by itself for every land made with `bigLand`:
- **Ground and rim** in tiles of 24 m, each with a fine and a light form (`nature.js`: `vast`, `tiles`); the light one from about 40 m on (tier low), with a skirt, so no gap shows. The rules always use the true height.
- **Wide water** is coarse in the middle and fine along the shore.
- **The ground stays in memory.** The first plan was to load and free it per tile. Measured, that is not needed: a whole land of 458 x 326 m is built in the usual loading time, so there is nothing that can hitch while you walk.
- **What a builder makes himself** goes through `createBig`: made in bites of 2 ms per picture before you get there (6 ms when you are almost upon it), given back when you are well past.
- **Clouds** under a wide land keep their heads below the shell. The small map is painted at 3 dots per metre there instead of 5.

Measured with `tests/sky/big/page.cjs` (a sketch of the land with ground, ridges, water, roads and 420 trees and stones, no builder's things yet), 844 x 390, tier low, looking along every road:

| Land | drawings, mean / most | triangles, mean / most |
|---|---|---|
| Ebbstone Coast, sketch (4 runs) | 36 to 39 / 47 to 50 | 86,000 to 96,000 / 123,000 to 132,000 |
| Bellwater, sketch (1 run) | 40 / 52 | 95,000 / 142,000 |
| Ebbstone Coast as it is live (small) | 32 / 50 | 58,000 / 108,000 |

So a builder has about **40 drawings and 30,000 triangles** of his own in an ordinary view. The worst view of Bellwater is above the goal of 130,000 already (below the limit): keep that side light.
Runs differ because the legs of the turtle are in view or not. Counted in software drawing on a computer. **Frame rate, memory and heat on a real iPhone were not measured.**

## 5. Interface for the builders

**The builders' own maps lead for their land** (`docs/world/skerry.md` with `places/skerry_plan.js`, `docs/world/bellwater.md` with `places/bellwater_land.js`); `layout.mjs` and the maps here were the first sketch and serve to measure the technique.

Version 1. New files only; what is here stays compatible, more may be added.

```js
import { bigLand } from './big.js';                   // web/sky/places/big.js: what you stand on (also runs on the service)
const B = bigLand(C, K, {
  key: 'skerry', edition: 2, size: 3,
  mid: [x, z], wharf: [x, z],                          // the middle of the turtle and where you start; left out: 0, 0 and the southern rim. The harbour goes along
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
const big = createBig({ root });                      // root: the group your things hang in
big.put({ x, z, r, near: 70, make(), free(o) });      // make: a function or a generator (yield = "go on in the next picture"); gives an Object3D
yield* big.first(me);                                 // while loading: all that has to stand where you begin
big.update(me);  big.dispose();
```

When your land goes over to the big form:
1. `places/<land>.js` calls `bigLand` instead of its own `K.land`, `turtle` and `harbour`. Move your old pieces with `B.go`. Without `mid` and `wharf` the start and quay lie 108 m further south (size 3). The rim of the shell is pressed low by itself (`rim` in `turtle()`; a land that calls `turtle()` without bigLand gives `rim: .43` at size 3), so you look out over it. On a big land (`C.big`) every piece of ground wider than 40 m and every water wider than 24 m has a near and a far form per tile of 24 m by itself; `.vast = false` keeps a piece whole.
2. Put `size: 3` in the line of your land in `HERD` (`places/turtle.js`): then its turtle is 1.7 times as large in the sky of the other lands.
3. Give `C.seed` (`WORLD`) a new number, run `node tests/echo/copy.mjs`.
4. `NODE_PATH=$(npm root -g) node tests/sky/big/page.cjs <land> low <folder> real` counts your real land along the roads of `layout.mjs`.

Not there yet: `light` and `sound` of a region are carried along (`B.blend`) but nothing plays them. The colour of the sky does follow `mood`, as in every land.

Rules: everything deterministic in `places/` (`Math` from `combat/rt_exact.js`, no `**`); English and Chinese only; at most 64 lanterns per land;
no coordinate beyond 500; ids of homes, finds and guards never change.

## 6. Old saves and the release

- **Built.** A saved spot says which layout it is from (`edition` in `save.at`; none = the old one). An old spot goes along with the piece it was on (`moved`), then to the nearest safe
  ground: never air, rock, water or the den of a giant (`settle` in `places/big.js`). This holds in every land now: who was saved in a spot that is no longer there stands beside it, not at the start.
- Homes, finds, chests, quests and beaten giants are kept by **id**. Ids stay, so nothing is lost.
- **Fights during a release: corrected.** An earlier version of this plan had the service keep both layouts (`places/old/`). That is not built, and not needed: every fight already carries the version of
  the rules and the land. A page from before an update is refused a new fight and says that the game was updated; a giant's fight that was going on ends without loss; an ordinary fight counts by the simpler rule that exists for it.
  So an old page can walk, but has to be opened again to fight. That is how every update of the rules goes today. Service and page should go live close together.

## 7. State

Done, on the branch only: plan, maps, `places/big.js`, `echo/big/index.js`, near and far ground, the larger turtle (shell, limbs, ship, harbour, seen from other lands), old saves. Tests: `tests/sky/big/*.test.mjs`.
**No land uses it yet**: Ebbstone Coast and Bellwater are still small until their builders go over.
Not done: light and sound per region; a landmark that shows from everywhere is the builder's to draw; no real phone, no sailing between two big lands, no two players tried.
