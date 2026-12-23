# LIFE, round two (the people in the restaurant: how they move)
Files: web/sky/echo/crowd.js (who does what), crowd_body.js (bodies, springs, hands, feet), crowd_things.js (things in hands), crowd_way.js (walking map + search in slices), crowd_pack.js (BODY's reader), tests/sky/crowd.test.mjs. crowd_old.js is gone (nothing uses it).
Tools in this folder: strip.cjs + stage.js (bare stage, film strips: `bash ../slot.sh node strip.cjs "nopeople" n5.js`), real.cjs via rl.sh (film strips in the real game with a free camera: `bash rl.sh r5.js "at=front&hour=0.4" 260 300`), sheet.py (strips of 12 in two rows each -> shots/), sim/ (node, no pictures: run.mjs = minutes of life, says who is stuck, in each other, sliding; me.mjs = you in the way; jam.mjs = everybody leaves at once; ms.mjs = what it costs). Server: port 8137 from prikklok-r2/web (pid in server.pid).
## Done on 23 Dec, 03:25-04:10
- walkers trembled at corners for up to half a minute: decided once per corner now, and a new way after 1.2 s without progress
- the search for a way is cut in slices (way.ask + way.step(0.35 ms)), never a whole picture long
- plates go from the tray over its rim to the table and back; the empty tray hangs flat beside the leg; server takes the plate from the steel top behind the bar, the young cook puts his on the shelf of the hatch
- wok: ladle laid down, both hands on the handle, noodles and vegetables fly up in two bows and are caught
- a bowl comes up to the chin to eat; brows a little up at rest (they looked angry); waving hand further from the face
- guests at the street stay, look round and are gone only when nobody looks; a party comes back only when nobody looks at the gate
- who works on the very spot where you want to go: the next one waits a moment; more room behind chairs
- outlines within 33k triangles on phones (60k on high)
- YARD.boats in places/life.js inside the edge of the pond
- test: six minutes of life (nobody stuck, nobody through somebody, first party pays, leaves, comes back) + two minutes with you in the way
## Not done
- never measured on a real phone
- near people: 4 in full on every tier (2 on low); the helper every() in real.cjs counts the staff twice, use C.people
- the last change (4 instead of 5 on high) was only checked by the tests and the simulation
- pouring: camera of r5.js stood too near, only judged on the stage
- light people stand still in their skirts; g14 and g16 can hinder each other for some seconds when they get up together
