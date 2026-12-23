# LAIR notes (the mountain and the caves). Read this first if somebody was cut off.
Start 04:11, stop about 06:00.
Plan: collisions are all `kind:'land'` solids with own sd/top (ribbons for paths, one inverted "rock" per storey for cave walls), added in C.late() so nature.js does not draw them.
Picture: art/sky/peak.py reads the plan that node writes from places/peak.js, makes rock with a distance field, bakes light, writes assets/peak.pack; own shader in echo/peak_rock.js with the lantern.
How to run: see bottom.
## Done
- 04:20 read everything, nothing written in the game yet.
- 04:30 places/peak.js (whole shape, both roads) + tests/sky/peak.test.mjs (walker plays both roads with sim.js: `node tests/sky/peak.test.mjs --show`). Next: echo/peak.js (living part) + courses/HERD/travel, then the picture (art/sky/peak.py).
## 04:47
- echo/peak_rock.js (picture, own shader) and echo/peak.js (living part) written, not seen in a browser yet: waiting for art/sky/peak.py quick (queue) -> web/sky/assets/peak.pack.
- hooks done: courses.js line {key:'peak', land:true}, main.js passes crowd() to C.live, lens.js knows kind 'land', look.js moods storm + cave, lands_sound.js 13 sounds. travel/turtle/map: NOT here, TRAVEL makes those on prikklok-lands (HERD.peak, lt_far_peak, lands/peak.webp).
- places/peak.js: 4 springs + shelves (C.roads.pads), C.cats 10, C.treasures 2; tests/sky/peak.test.mjs 8 tests.
- next: draw plan.pads and plan.shelves in peak.py; first pictures; then the real bake.
