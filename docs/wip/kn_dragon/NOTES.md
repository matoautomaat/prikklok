# DRAGON: dragons far away in the sky
Asked: "dragons in the background, right?"
Mine: web/sky/echo/dragons.js, art/sky/dragons.py, web/sky/assets/dragons.{pack,webp}, dragons_s.webp, tests/sky/dragons.test.mjs.
Lines in files of others: main.js 4 places (FILES list, its options in need_, guard('dragons') next to guard('alive'), the dispose list); look.js: only `export` before `const ROUND`.
04:03 start. 04:14 sheet + body pack. 04:20 first whole version in the game. 04:38 plan, tests, own small stage (stage.html + st.sh: seconds instead of minutes a picture).
How it works: four lanes, each a pure function of the server clock (wave: swims round the world in and out of the clouds; round: winds round a far isle; pair: two and a pearl; pass: a great one low over the meadow, every 450 s).
Three strokes: near bodies, far bodies, soft things (pearl, glow, cloud puffs).
Found: the painted clouds are cards that stand from 60 m on, so at its true depth a far dragon was never seen: NEARER in dragons.js makes it count as nearer for what covers what.
05:09 (first maker, last thing done): line of cranes by day (crane_patch.py is already in), last stage pictures st1.png / st2.png good. No real-game check with everything together yet.
08:25 second maker goes on: tests 7/7 green; now pictures of the real game on phone size (dr.sh), then repairs.
08:33 r1..r10 = real game, phone, all parts on: works; pair + round look very good by day. Loading alone takes 1-3 min in the queue, DONE at the end of r1.log.
08:40 changed: brush line by pixels (heads had gone dark brown), glow at night 40% softer, one fine body while a great one is near.
08:38 dark gold = copper instead of mud, white dragon glows lilac; waiting for stage pictures (n.log, N.png). Next: run3 in the real game with the photo camera, then all tests.
08:45 all lanes a little lower: a phone held upright sees only up to about 13 degrees above the horizon (ang.mjs counts it). Old: dragons_before_lower.js. Next: run4 with everything on, then done.
08:47 gold head was brown because dark teal was not seen as green: now by proportion. run2.sh = stage check, run4.sh = game check.
08:50 FOUND: normals of the skull pointed inwards (dark flat heads, all kinds). head() in dragons.py: f[:, ::-1]; pack made again. norm.mjs checks it.
08:54 S.png = game with everything on, all lanes well in the picture by day and night. Waiting: N.png (stage, new heads), then run5 = heads + cost in the game.
08:57 N.png: heads are bright now, the one in the photo camera turns and looks at you. Waiting: run5 (t.log, T.png).
09:03 T.png good; cost in the game 0.2 ms median. Photo: wider circle in which it notices you (0.97). Last check: run6 (u.log, U.png).
09:05 FINISHED. Photo: it notices you after 1 s (was 1.8). dragons.test.mjs 7/7. Servers 8471 / 8472 stopped (dr.sh and st.sh start them again).
Not done / weak: triangles with everything on 150-246k (dragons 3-19k of it); no real phone; sound never heard; a far dragon can pass in front of the great tree (NEARER). Old versions: dragons_before_lower.js, dragons_old.pack.
How to look: st.sh = stage (seconds), dr.sh = real game (FAST=1 leaves out people and fights), then sheet.py out.png width names.
