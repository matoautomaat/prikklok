# PEOPLE (24 people who live on the isles) - notes of the maker
Clock: started 04:03 UTC, stop about 05:45. Last update 04:36.
## Done
- art/sky/village.py -> assets/village.pack (510 kB), village.webp (268 kB), village_s.webp (138 kB). `CROWD_OUT=dir python art/sky/village.py [ids]` (9 min for all; through slot_low, in the background).
- web/sky/echo/village_who.js (who, places, day, roads), village_things.js (kite, umbrella ...; furniture), village_body.js (bodies; made from crowd_body.js), village.js (stories, waving, sitting next to, tag).
- hooks in main.js: FILES + close list ('village'), need_ gets { resto }, pose before people.pose, update after dragons, cam.view, step() when village.busy, look() offer 'village.*', stop with alive (2x).
- texts.js: do.wave do.sitby do.up do.tag.
## How to look without a browser (fast!)
- `node sim.mjs`-users: t1 (where everybody is), t2 (sheet of poses k1.jpg). sim.mjs runs the whole village in node with a stub look and paints it in software.
- In the game: server `cd web && python3 -m http.server 8341` (pid in http.pid), `PORT=8341 bash $S/slot_low.sh node shot.cjs "hour=0.4" out.png "$(cat j1.js)"`; debug: `__sky.parts.village` (folk, by, now(id, ['sit','wall','0'])).
## Next
- gaits as film strips, poses, night and rain, buttons, budget, tests/sky/village.test.mjs, pictures in the game next to Lan and Bo.
