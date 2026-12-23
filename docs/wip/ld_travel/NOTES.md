# TRAVEL: notes (last: 09:55, second maker)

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

- NEW 09:20: people.js unpack() works only once per model (hero was invisible after EVERY flight; the same after a lost graphics card): bring this to the live branch too. main.js: `ui.on.stay()` after a flight or restart (else 'turn your phone' comes back each time), `stay: () => stand(true)` in sail(). audio.js: ui_no.

## How to run
- server: python3 -m http.server 8461 -d web ; everything through slot_low.sh, NODE_PATH=$(npm root -g)
- `node tour.cjs <from> <to> <prefix>` = one whole trip on phone size with pictures in shots/ (SHORT=1, AGAIN=1 opens the game again, EMPTY=1 no first friend, LANG2=zh, BREAK=castle.pack LEFT=99 never comes, THROW=haunt cannot be built)
- `node flights.cjs 6 castle fair,haunt,...` = memory; `node veil.cjs veil.png` = all veils; `bash go1.sh` = bake + copy turtle.pack; `bash icons.sh` then `python crop.py` = pictures of the map (always crop.py last)
- `node --test tests/sky/*.test.mjs` takes more than a minute: file by file (tests.log)

## Seen (09:30 to 09:55, real game, 390x844)
castle-fair, isles-haunt, haunt-isles, isles-castle, fair-castle, castle-isles (zh): map, far turtle above the sail, veil, arrival past the turtle, hero there; saved place right after landing and after opening again (castle, isles). All 25 test files green 09:46.

## Open
- memory: castle 118 MB at the start, 147 MB after 4 flights; one old world (Scene) stays alive until the next flight. Graphics side is steady.
- fair.webp / fair_s.webp do not exist: two 404 at every visit to the fair (pieces.add asks for a picture of each pack)
- fair at the arrival spot 217k triangles (limit 200k): maker FAIR
- the home world without a first friend: no button at the boat there; 'turn your phone' at every opening in portrait (old rule of the game)
09:58 both failures seen: castle.pack never comes = boat back, small message; a land that cannot be built = home again where you flew from. b_*.png was overwritten by the failure run. Nothing of TRAVEL left in the queue; server on 8461 stopped

# Third maker (23 Dec, from 11:03): on the joined version. Work folder ld_travel/j
- `boot.sh <n>` browser n (port 960n, server 8483), `r.sh <n> x.js` one script through the queue (tools of ld_check: VT = clock of the game, BOT = thumb, H = helpers; `go(land, name)` in fly.lib = walk to the boat, real taps on button and map, arrive, walk, memory).
- 11:17 seen: isles > castle > isles > haunt > fair > castle > isles > haunt > isles with three friends, panda hat, shades, basket, pattern: each time you stand, walk 5.6 m each way, clothes on, friends within 4 m, saved place right.
- castle: grass far below was drawn (52k): nature.js counts height too now. castle.js behind(): head of the turtle, ink lines, creatures in rooms you cannot see are off; boat further than 75 m off. r5 121/214k > 104/149k, gate 143/244k > 123/175k, hall 155/233k > 126/179k (before the boat and the ink lines).
- castle.js cats/chests renamed k_castleN, t_castleN.
- next: which reference keeps one old world alive (heap snapshot), new player without friend, failed land, home download size, castle fall/light/wish line, tests.
- 11:40: memory: 9 flights in a row on a small screen: only the castle stayed behind, held by the getter `out` of the braid (echo/folk.js): made a plain number; being checked again (log/mem11.log, snap.cjs + who.cjs = who holds a scene). Tests travel 12, castle 6, castle_story 1, world 16, stars 10, dragons 7: all pass.
- castle.js: thrown back "after a fall" no longer while the map is open; herds below not drawn from inside; dragons.js: great dragon stays away where it has no free way (castle). sky.css: wish and monster name no longer over each other.
- 11:47: folk.js getter gone: castle no longer stays behind (home > castle > home: both old scenes gone). New player seen: at the boat "Kies eerst een vriend. Dan vaart het bootje" (new line), choose Bambas, then "Meevaren". castle.pack broken on purpose: "Te veel wind. Straks lukt het weer", back at home, can walk. Home fetches 0.35 MB more than before joining (turtle.pack 306 kB; after the game has started): splitting the pack would need Blender.
- left: reopen after landing, broken THROW, empty save in a land, zh, castle fall + hour 0.9, final numbers of the castle hall, tests again after travel.js.
- 11:56: j/fall.mjs (the game's own sim): from each rest a fall over the edge brings you back in about 2 s to that rest; the fourth fall in one place helps you on to the next rest. All six test files pass again after the last edits. In the queue: n3.js (flight + saved place), c5.js (zh, hour 0.9, fall in the real game).
- 12:07 END. Castle, worst of 8 ways round, medium (start > now): ledge 121/214k > 107/153k; gate 143/244k > 111/172k; hall near the door, looking out 155/233k > 108/146k; deep in the hall (0,48,-40) 152/225k > 128 calls/181k: still 8 calls over 120. Same picture on the ledge with the old and the new nature.js (shots/cmp.jpg).
- fall: real game from rest 2 back at rest 2; from rest 4 landed on an isle just below. j/fall.mjs = all rests in the simulation.
- NOT done / not seen: evening 0.9 (my pictures were covered by the turn-your-phone card); map and flight in zh; THROW (a land whose code breaks) on the joined version; home > fair directly; wish against the COUNTERS at the top: only wish against monster name changed (delays), not looked at in a picture; the great dragon staying away only in the numbers.
- home: 0.35 MB more than before joining (turtle.pack 306 kB): the parts of the near turtle are in it though home does not use them; splitting needs art/sky/turtle.py.
