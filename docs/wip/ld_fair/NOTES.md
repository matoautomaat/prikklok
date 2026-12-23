# FAIR: notes (maker of the theme park land)
Files: web/sky/places/fair.js (ground, numbers of the rides), web/sky/echo/fair.js (what moves, riding, stalls), art/sky/fair.py -> assets/fair.pack/.webp/_s.webp
Run: `cd web && python3 -m http.server 8147`, picture: `bash $S/slot_low.sh node $S/ld_fair/shot.cjs "place=fair&hour=0.72" a.png "js" 390 844`
Started 03:41, stop at about 05:30.
## Done
- 03:45 read everything; starting on the ground plan and the ride numbers
## Next
- places/fair.js, ride numbers + node test, echo/fair.js, pack

## 04:09
Done: places/fair.js (land), places/fair_rides.js (pure numbers), echo/fair.js (rides, seat, lens, boats), echo/fair_scene.js (herd of everything that turns, track, mounts), echo/fair_stalls.js (EMPTY, next), art/sky/fair.py -> assets/fair.pack (302 kB, painted from the garden sheet, no own picture).
Works in the game: coaster fast seen from start to end (sheet_a), wheel/carousel/swing/ghost house/fountain look good (j1).
Run: server on 8147 (cd web && python3 -m http.server 8147). `$S/ld_fair/shot.sh "place=fair&hour=0.72" "a.png,b.png" "js@@js"`, film strip `$S/ld_fair/strip.sh "place=fair&hour=0.72" name "fast:0,6|wheel:0,20"` -> shots/sheet_name.jpg (6-8 pictures at most, the machine is busy), models `bash $S/slot_low.sh $S/blend/bin/python art/sky/fair.py web/sky/assets/fair.pack`.
Next: stalls (rings, lanterns, fish, noodles, buns, gifts), mounts of the carousel missing in picture, pop-up ghosts, visitors (FOLK), sounds, look at every ride, measure calls.

## 04:27
Done: all seven rides, six stalls (echo/fair_stalls.js), walkers/keepers/children/sitters (echo/fair_folk.js), riders + paper ghosts + own creatures on the carousel (fair_scene.js), sounds of the rides (way() in fair.js), prizes on hero (hat, balloon, windmill), jump drums + rafts, C.cats (10), C.treasures (2), benches, flags. tests/sky/fair.test.mjs: 29 tests green (numbers of the rides, trains apart, track free, all ways walked, all jumps done).
How to run: `node tests/sky/fair.test.mjs --show`; pictures `$S/ld_fair/look.sh name 300 "place=fair&hour=0.72" "js@@js"` (g = __sky, g.resto = the fair: .enter(k) .settle() .seek(d) .eye=[x,y,z,ax,ay,az,fov] .probe(k, seconds) .stalls.begin(k)); strips strip.sh.
Next: look at every ride and stall at 390x844, evening and noon; lens numbers with g.resto.probe; calls <= 120, triangles <= 200k; getting in/out by the button; memory.

## 04:48
The picture queue is very long (25+ waiting), so most checks now run in plain node: tests/sky/fair.test.mjs (29 green) and tests/sky/fair_play.test.mjs (22 green: lens numbers on every ride, in/out by the button, boat, every stall with who taps / never taps / walks off). Found and mended with it: kink of the lens at the loop, dumplings that never ended, eating that waited for ever, a walker through the gate post.
`$S/ld_fair/tour.sh "query" name steps.txt cols width` = one visit, many pictures -> shots/name.jpg. t1 (rides) and t2 (stalls, street, people) are waiting in the queue; logs t1.log, t2.log.

## 09:16 (next maker went on)
Seen: t1.jpg, t2.jpg (05:03, 05:16) are good; both test files green. To do: final bake (fair.pack is of 04:22, fair.py of 04:55), gondola view blocked by legs, carousel saddle view red, triangles > 200k in street/stalls/all, buns look.

## 09:26
node/view.mjs = a painter without browser (`cd node; node k2.mjs` -> shots/k2.jpg): use it for seats and lenses, no queue. node/cnt.mjs = triangles of the fair by model.
Changed: wheel rings now both BEHIND the gondolas (free view), canopy higher, lighter far gondola, round dumplings, back legs at z -4.9 (fair.js body too), carousel seen from outside, noodle/bun lens behind the counter (w.playing off at a stall so nothing dissolves), rails lighter.
Next: final bake `bash $S/slot_low.sh $S/blend/bin/python art/sky/fair.py $S/ld_fair/new.pack` (45 s) -> web/sky/assets/fair.pack, tour t5 (log t5.log), saddle of the mounts, triangles.

## 09:28
Final pack is in (325927 bytes, made with fair.py as it is now). Mounts now have the right size and you sit ON their back (numbers in MOUNTS, measured with node/back.mjs), four visitors ride the carousel. Tour t6 in the queue (t6.log, shots/t6.jpg). Tests 29 + 22 green.

## 09:42
t6.jpg seen: wheel, carousel, swing, coaster good; street 203k, most views 130-200k, 72-111 calls. Since then: lens of buns/noodles, warmer dumplings, lighter creatures beyond 4.5 m, w.hush 0.8. Tour t7 in the queue checks these (t7.log, shots/t7.jpg). Tests 29 + 24 green.

09:47: tower roof 2 m higher (the cabin went into it at the top): bake again -> new.pack -> fair.pack, then tour t8.
09:56: tower repaired (pack counts to 32 m); last.sh bakes and puts the pack in; then tour t8 (t8.txt)
10:00: FINAL pack in the game (325671 bytes, tower roof free of the cabins). Tour t8 runs (t8.log, shots/t8.jpg); after that this part is finished.

## 10:02 FINISHED
Final pack 325671 bytes is in. t8.jpg seen: tower cabin free of the roof, rings, buns, gifts, children good. Tests fair 29, fair_play 24, travel 12 green.
Still open: buns counter 254k triangles and gifts 214k (limit 200k); the last tower lens change (down 0.27) is only tested in node; the tower roof dissolves a little before the outside lens; whole-land view 224k; speed on a real phone not measured.

## 11:08 third maker went on (joined version)
Folder $S/ld_fair2 (harness of the checker copied: own server 8463, browser 9531; `bash run.sh 1 x.js`; pids in server.pid / browser.pid). Plan: play swing, tower, fast, six stalls (tapping and leaving early), numbers per spot, hour 0.4/0.9, Chinese, sound error.

## 11:45
PLAYED in the real game (hands on the buttons, 390x844): swing, tower, fast, rings, lanterns, fish, noodles, buns, gifts: each once with tapping to the prize, once leaving early; after each walking, camera and buttons fine, no errors.
Repaired: finds.js crashed (C.pads), names of cats/chests, village people of the home island walked in every land (main.js skips them when C.live), rings/flame/fish fell outside the picture upright (`tall` in fair_stalls.js), no icon at the rings (icons.js `ring`), dumpling over her eyes, grey food (FOOD in fair_scene.js), balloon out of the picture.
Numbers: buns 250k -> 208k/100 calls (hush 1.2 at a stall = no finest grass). Next: numbers per spot, hour 0.9, roof of the tower, Chinese, sound error, tests.

## 11:33
Tests fair 29, fair_play 24, travel 12, world 16 green (before the last small edits). All 18 spots at hour 0.9, six ways round: 94-124 calls, 173k-239k (was 126 / 245k); most under 120 / 220k. Old 527k spot = NaN height of a test script. Tower roof is solid (r0-r2). Chinese words mended (包子, 捞纸鱼, 坐上去, full-width marks).
Next: pictures at 0.9, a flight from the fair with sound, last tests.

## 11:47
Hour 0.9 looked at (street, square, carousel, two stalls, coaster, ghost house): cosy. Mended: floating lantern, black ghost house (`light()` in echo/fair.js). Tests green after all edits: fair 29, fair_play 24, travel 12, world 16, finds 6, finds_play 6, sound 11, village 9, lens 9, lands 8, pace 8, play 25, castle 6, haunt 13, haunt_live 5, life 11, stars 10, isles 8 (slow machine: over 60 s).
Left: a flight home with sound (f3.js), then stop server 14314 / browser 14316.

## 12:02 (end)
Final numbers, 18 spots, six ways round, medium, 390x844. Hour 0.4: 99-119 calls, 163k-238k (over 220k: swing 224k, ghost house 235k, north 238k). Hour 0.9 (before the lantern/ghost lamp edit): 94-124 calls, 173k-239k (over 120: wheel path 124, swing 123).
Flight fair -> home with sound: arrived, no errors. A place without a height gives no sound error any more.
Not good yet: no speed on a real phone known; back walls of the ghost house stay black on purpose; not a whole lap ridden on the fast coaster.
