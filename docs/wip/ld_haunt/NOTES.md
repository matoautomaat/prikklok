# HAUNT: the haunted house (maker's notes)
Files: web/sky/places/haunt.js (plan, course, words), web/sky/echo/haunt.js (life: lantern, frights, candles, table, lens), echo/haunt_house.js (picture: shader, doors, culling, mist),
echo/haunt_rules.js (pure rules), art/sky/haunt.py + haunt_tex.py (model + painted sheet -> assets/haunt.pack/.webp/_s.webp), web/sky/lens.js (same file as on feature/resto2), tests/sky/haunt.test.mjs (11 tests).
Bake: `bash $S/slot_low.sh $S/blend/bin/python art/sky/haunt.py quick` (25-50 s; without `quick` better light, longer).
Pictures: server on port 8171 (`cd web && python3 -m http.server 8171`), then `bash $S/ld_haunt/go.sh out.jpg "name|js" ...` -> shots/out.jpg; in the page: go('hall'), L (= the living part), L.fright('wall'), L.light('music'), L.lit = [...], info().
Kept on the phone: localStorage wolkentuin.haunt.1 = { soft, lit, done, seed }.
## 04:18
Done: plan, model, sheet, life written; tests 11/11. Next: first pictures in the real game, then the walk from gate to table, frights as film strips, pack smaller (700 kB now, must be 450).
## 04:45
Works in the real game: all rooms, garden, frights wall/figure/face seen as film strips (very good), life tested in node with cardboard figures (tests/sky/haunt_live.test.mjs: every fright soft and scary from start to end, gate -> 5 candles -> chair). Pack 317 kB, sheet 236/119 kB.
Added on wish of LEAD: C.cats (10), C.treasures (2), three big mushrooms (jump pads) to the roofs of porch and gate; attic fuller, valley of the attic roof closed.
Next: pictures of cellar/attic/table, strips of hands/rocker/whisper/portrait/follow/door, numbers, walk with the real stick, final bake with 40 rays. The picture queue is long (10 min a turn): put more in one run.

## 09:22 (second maker goes on)
Repaired: hard lines where mist met the lawn (haunt_house.js, SPOTV/SPOTF), hole in the attic roof (wrong normal of the valley planks), followers wait two steps behind you until you have seen them, the whisper ghost is only there when you turn, view at the table from the far end, lens goes under the gate, garden darker (look.js mood haunted). shot.cjs: start() with a list of numbers works now. Next: pictures d.jpg, tour numbers, final bake without quick.
## 09:27
Found by walking with real keys (walk.txt / walk2.txt): the foot of the cellar stairs was closed by an invisible wall (repaired in course, model and a new test); the lens went under the stairs when going down (stairAt in echo/haunt.js); hole beside the round window (AN in haunt.py); stair covers in the cellar. Numbers per room: 55-77 calls, 86-145k triangles, life 0.4 ms, no new programs while touring. Now: full bake (bake.sh ''), then walk2.txt and strips6.txt as pictures.
## 09:33
Full bake is in (332 kB pack). Walked with real keys: gate -> child's candle, attic candle, cellar candle, out through the hatch, down the main stairs: all ok. Beams of light softer near the lens. Waiting for g.jpg (strips6), then last look.
## 09:45
Warm house warmer (haunt_house.js), residents keep quiet during a fright. Last pictures: h.jpg (choice, Chinese), i.jpg (warm house).
## 09:57 finished
Tests 17/17 after the last change. Pictures: shots/f.jpg (walk), g.jpg (frights, table), h.jpg (Chinese, choice, night garden), i.jpg (warm house). Not looked at again after the last change: follower strip, beams from close by. Not measured on a real phone; sounds not listened to. Open: with an empty save the first friends also stand by the gate (request to TRAVEL).
## 11:09 (third maker; plays the joined version)
How to play it with a stick: ld_haunt/pl: own browser (pid in browser.pid, port 9611), server 8611 (server.pid); `bash run.sh <name>` runs q/<name>.js in it (vt.js = own clock, bot.js = thumb and way finder, plan.js = H.candle(id)); pictures in pl/shots, `python3 sheet.py`.
Found: doors were never the trouble (the checker's walker took closed doors for walls); the real game lets you through all of them. Music candle could NOT be lit: the button of the piano lay before it (repaired). Door fright did not start in the scary round because its secret door was still open from the soft round (repaired, also for "Kaarsen uitblazen").
Follower: 1.5 m/s, 0.7 s rest after a look, heartbeat when near, gone when you get 7.5 m away or leave the room. Two lanterns at hour 0.9 (echo/night.js): `inside` in the living part switches the second off. Cats and chests renamed k_haunt1.. t_haunt1..
Next: play again scary to the end, soft round, hour 0.9, calls.
## 11:14
Followers stood between lens and you and filled the picture (seen in e.jpg): now they wait behind the lens, are thin (0.25) between lens and you, and only count as "looked at" when they are in front of you. Same for the lady of the portrait. The end film began inside the wall between hall and dining room (you saw through the house for 2 s): begins in the room now. Hero less bright at night. Test 18 added (followers fair, door fright again); test 16 walks round every candle.
FIGHTS made the fight with the butler real (rules/guards.js). Next: e1 again (queue is slow), slow doors, soft round, butler, boat, calls per room at 0.9.
## 11:31
Soft round at 0.9 played from gate to boat (stick, real taps on the choice): five candles, film (now starts in the room), table, sit, stand up, jetty, map of the lands. Slow thumb (0.3 of the stick) passes front, library and back without stopping. Boat button: only when you stand on the jetty (z > 50.8). Scary after a finished soft round through the sign ("candles out", then scary): door fright starts, secret door opens, you get out. Follower (attic, 2 of them, CREEP 1.1): stick 0.2 caught, 0.3 / 0.45 / 1 got away. Portrait: look away, frame empty, turn round = lady. Weather counts for 20% here (look.js lightOf).
Harness: Chinese needs "就这样玩" for the turn-your-phone page and 点亮 in plan.js (both in). My browser was restarted after a crash (memory); pid in browser.pid.
## 11:52
Scary round again on the last code at 0.9, with a friend, frights not silenced: face, whisper and follow came by themselves; to table and boat. (fear.hush(n) only makes the quiet longer: never call it with a big number in a round you want to judge.) Portrait fright seen in order. Rooms, four directions: hall 80/121k, library 93/124k, music 96/147k, dining 95/136k, back 91/145k. 18/18 haunt, lens 9, world 16, travel 12, lands 8, stars+isles 18 pass. Machine very slow now: butler fight and garden in four directions still to do.
## 12:05 end of the third maker
Butler: "Uitdagen" starts the real fight (rules/guards.js) in the back room, moves work, fight ends (lost with one friend of level 3), you stand in the room again. The row of five flames now hides during a fight. 18/18 haunt tests.
Not done: winning from the butler; garden and upper rooms in four directions (single pictures there: 70-88 calls, up to 156k); listening to sounds; real phone. My browser and server are stopped (to start again: br.args, port 9611, and python3 -m http.server 8611 in web).
