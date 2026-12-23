# LIFE, round two (the people in the restaurant: how they move)
Files: web/sky/echo/crowd.js (who does what), crowd_body.js (bodies, springs, hands, feet), crowd_things.js (things in hands), crowd_way.js (walking map + search in slices), crowd_pack.js (BODY's reader), tests/sky/crowd.test.mjs. crowd_old.js is gone (nothing uses it).
Tools in this folder: strip.cjs + stage.js (bare stage, film strips: `bash ../slot.sh node strip.cjs "nopeople" n1.js`), real.cjs via rl.sh (film strips in the real game with a free camera), sheet.py (strips of 12 in two rows each), sim/ (node: run.mjs = minutes of life without pictures, says who is stuck, in each other, sliding; dbg.mjs = who stands still too long; ms.mjs = what it costs). Server: port 8137 from prikklok-r2/web.
## Done on 23 Dec, 03:25-03:40
- walkers trembled at corners for up to half a minute (two targets, another one every picture): decided once per corner now, and a new way after 1.2 s without progress
- the search for a way is cut in slices (way.ask + way.step(0.35 ms)), never a whole picture long
- plates go from the tray over its rim to the table and back, never through it; the empty tray hangs flat beside the leg; server takes the plate from the steel top behind the bar, the young cook puts his on the shelf of the hatch
- wok: ladle laid down, both hands on the handle, noodles and vegetables fly up in two bows and are caught
- a bowl comes up to the chin to eat; near 4 in full; outlines within 33k triangles
## Next
real game pictures of every room, heights of every seat, passing behind chairs (g16, g13), a test that lets everybody live for some minutes
