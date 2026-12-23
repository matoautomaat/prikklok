# TRAVEL: notes (last: 04:28)

## What is there
- `web/sky/courses.js` keys castle haunt fair + LANDS. `web/sky/again.js` life.go({place, from}) = the game is taken down and built again elsewhere.
- `web/sky/echo/travel.js` boat, jetty, map of four turtles, flight, veil of clouds (outside .sky, so it survives the rebuild), arrival, failed load = boat turns back. Jetty of the isles: HOME in this file.
- `web/sky/echo/turtles.js` near turtle (moves, blinks, looks), far ones, boat, jetty. `web/sky/places/turtle.js` = turtle(C, {...}), lawn(size), HERD (names).
- `web/sky/echo/lands_sound.js` all sounds of the lands by code, made on a worker, through the volumes of audio.js.
- `art/sky/turtle.py <out.pack>`, `art/sky/turtle_tex.py <assets dir>`; `ld_travel/icons.sh` makes the four pictures of the map.
- `tests/sky/travel.test.mjs`: 8 tests.

## Lines changed in files of others (for whoever merges)
- main.js: LANDS import, key = saved land, broken() goes back to opts.from, t.add(C.texts), guardFight/X.duel, living(), sail(), C.live as the living part, travel in update/look/dispose, land() instead of the camp film when opts.from.
- look.js: lights high, haunted, evening. texts.js: t.add. again.js: life.go. echo/map.js: a colour for unknown places (TINT.meadow).

## How to run
- server: python3 -m http.server 8461 in web/ ; `bash ld_travel/shot.sh "place=castle&hour=0.4" a.png "js"` ; `node ld_travel/trip.cjs castle fair "900,3000" t` (NODE_PATH=$(npm root -g), through slot_low.sh) ; `node --test tests/sky/travel.test.mjs`
- The machine is very full: a page takes 50 to 100 s to start.

## Seen to work (in the game, 390x844)
- 04:13 castle -> fair whole trip: map, take off, veil, rebuild, arrival, step out. isles -> fair up to the veil. fair -> castle while castle.pack was missing: the boat turned back.
- all node tests 04:21: only sound.test fails (ui_no in echo/duel_ui.js, not from here).

## Next
1. look at the new turtle (mk.sh = build + four pictures a.png a2.png)  2. icons.sh (five pictures)  3. flights.cjs 10 = memory  4. trip.cjs isles haunt, and home again; saved place  5. failed load on purpose

09:15 taken over by a second maker after the usage limit; a.png a2.png icons.png are of the last pack (05:09), pack in web/ is the same
09:20 FOUND: after every flight the hero was invisible (people.js unpack() scaled the shared model a second time: 1/8192 of its size; the same would happen after a lost graphics card). Repairing. Also: veil edges, texts through the veil, far turtles not in sight (hidden behind the sail), map pictures small, flat yellow lantern. arr.cjs = arrival at true speed
09:26 repaired: hero, veil edges, texts/turn-your-phone after a flight, map pictures (crop.py), lanterns (lamp() in turtle.py), far turtles in better places (SLOTS in travel.js). Pack baked 09:22. tour.cjs = everything in one run (y = castle to fair, z = isles to haunt, b = broken on purpose); logs y.log z.log b.log. ui_no added to audio.js
09:35 hero is back after a flight (seen isles to haunt, z.log). Far turtles nearer and clearer (SLOTS, close, haze), veil clouds with volume (puffs; look: veil.cjs). y (castle to fair) and b (broken on purpose) still in the queue
09:39 arrival now comes in on the side of the head of the turtle, the lens looks half at it (land() in travel.js, spot/face_). In the queue: b (castle.pack broken), w (haunt home + opened again), u (isles to castle + opened again)
09:50 seen on phone size: castle-fair, isles-haunt, haunt-isles, isles-castle, fair-castle: hero, far turtles above the sail, veil, arrival all good; opened again = same land (castle, isles). One failed download is tried again by itself. In the queue: go1 (lamp of the jetty to the outside), b2 (castle.pack never comes), c (land that will not build)
