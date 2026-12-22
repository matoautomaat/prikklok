# GARDEN notes
- art/sky/resto_garden_tex.py (sheet, 4 s) -> assets/resto_garden.webp + _s (art/sky/phone.py); art/sky/resto_garden.py (shapes, 5 s) -> assets/resto_garden.pack; web/sky/echo/resto_garden.js. All: `bash $S/slot.sh bash $S/rb_garden/make.sh [tex]`.
- Free lens on the garden: `node v.cjs "bar,lounge,pond" 0.4` (views.json, metres of the site) -> shots/. sheet.py puts them together.
- Returns: group, ready (promise), seats, solids, lights, swings[i].set(angle), mat(depth), koi = fish = { fish, feed(x,z), shy(x,z) }, inside(k), update(dt, cam, night), dispose.
- resto_yard.js changed: PAVILION.behind/back/planter/table, POND.spout/bench/rail, PLAY numbers for PLAY, letters/tower as HOUSE asked, car park hedge in two pieces, new LAMPS TREES STEPS.
- State 23:15: complete and running in the game with house, inn, crowd, play. Near: 8 draws (east west cover leaves mat seat koi water), 32.6k triangles; measured on the terrace (medium, before west stopped casting shadow from the car park): 11 calls, 60.8k triangles with the shadow pass. Far (> 58 m from the terrace): 1 draw, 1.9k.
- Holes: material `main`, `cover`, `leaves` open round the line lens -> you (hole() in resto_garden.js), so userData.whole = true: the general hole of world.js is not put in them.
- v.cjs moves the lens after the culling of the game: land that is missing in those pictures is not a fault. In the game (shot.cjs) it is there.
- Not done: lamps of g.lights are not given to the look (asked PLACE), white flat thing on the lawn in the sat picture (playhouse?), safety net of the trampoline.
