# CASTLE, working notes
Began 03:41 UTC, stop about 05:30. Last update 04:21.
- Done: places/castle.js (land, climb, castle, furniture solids, texts), tests/sky/castle.test.mjs (walker plays all 32 steps, rooms reachable; `node tests/sky/castle.test.mjs --show`), echo/castle.js (knight, task, guards, gates, armour, dragon, braid film, climb, twist, rooms), art/sky/castle.py + castle_tex.py, assets/castle.*
- Run: server on 8461 from web/ ; pictures: `bash look.sh NAME "place=castle&hour=0.4" "js@@js"` -> shots/NAME.png ; models: `bash pack.sh [--fast] [tex]`
- Next: look at everything on phone size, play the story from start to end in the browser, sizes (pack must be < 450 kB), draw calls < 120, triangles < 200k.
- 04:36: runs go through `runs/NAME.js` + `bash $S/slot_low.sh bash work.sh` (builds the pack first when castle.py is newer). New: K.land court before the gate, cushions (sk_puff, bounce), C.cats (10), C.treasures (2), C.side walked by the test, village people in echo/castle.js, the net is worked out when asked (a hop down killed you before).
- 04:46: story test without a browser: tests/sky/castle_story.test.mjs (14 checks, green). First view film (cs.seen). castle.py: colours and normals coarser so the pack goes under 450 kB (next pack run). Waiting in the picture queue: runs/2s, 3r, 4a.
