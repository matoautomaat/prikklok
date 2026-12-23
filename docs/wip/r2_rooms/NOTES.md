# ROOMS, round two: notes
Own overlay of the game: r2_rooms/web (links to the real web folder, my four files are copies); `python3 link.py` adds links for new files.
Serve: `cd r2_rooms/web && python3 -m http.server 8141`. Pictures: `bash see.sh out.jpg <cols> <w> "at=bar&hour=0.4" w h name:x,y,z,tx,ty,tz,fov ...`
Build: `cd art && ROOMS_WEB=$W/web ROOMS_RAW=$W/raw.npz bash ../../slot.sh ../../blend/bin/python resto_in.py quick` (quick = coarse light; without = fine;
`light` = shapes did not move, take the light of last time).
Parts: resto_in_kit (kit), resto_in_tex (sheet), resto_in_cast (statues, dishes), resto_in (rooms), resto_in_light (light + writing down).
A small thing (u_*, chair, plate) may reach at most 1 m each way from its own middle; a room thing 16 m.

## 03:35 (second sitting)
- The new rooms are IN the project (web/sky/echo/resto_in.js, assets resto_in.*, resto_light.webp, art/sky/resto_in*.py). My overlay is no longer needed: serve the project itself on 8141, build with
  `cd /home/user/prikklok-r2/art/sky && ROOMS_RAW=$W/raw.npz bash $S/slot.sh $S/blend/bin/python resto_in.py quick`. The last build of 00:30 was 'quick' (coarse light): the final one goes without quick.
- resto, resto_in, resto_walk tests green (cart out of the passage). Old files of round one: r2_rooms/old.
- Next: list of the lead (chairs, black slabs, ceiling cloth, walls, front room), then DIFF.md.
- 03:50 FOUND: the light of all points (pbounce, psky ...) was read with its rows upside down: grey chairs, grey window frames, stains in the cloth. Repaired in finish().
- 03:55 In the build that runs now: padded chairs (cushion() in resto_in.py), calm ceiling cloth (paint 'cloth'), warm brown floor with flecks, greyer split stone, the painting without a frame, copied things with fewer triangles (all rooms with their copies 49.6k, was 57k), finer light on floors (22 dots a metre), coarser on ceilings (8).
- Pictures: `bash std.sh vN.jpg [hour]` (six standard views), with a busy machine they take minutes: run in the background, look at vN.log.
- 03:50 Tests resto 9/9, resto_in 2/2, resto_walk 2/2 green with the new pack (120985 steps, deepest 0.094 m). Views b1 b2 f1 s1 v1 now 185-220k triangles and 90-106 calls, b3 (long look through all rooms) 247k: over.
- Building now: floor of the bar with small flecks, sides of the beams in the veranda turned the right way, less floor colour on the walls. A safe older state: good2/ (assets + js).
- Next: evening, phone size, entrance and passage in pictures; then final tests; stop server 8141.
- 04:02 LAST BUILD IS IN THE PROJECT (quick bake + `quick light`): beams of the veranda right, floor of the bar polished stone with small flecks, painting without frame, cloth lighter, chairs evenly lit. rooms 23962 + copies 26149 + glass 128 = 50.2k triangles; pack 355 kB, sheet 281, small 137, light 85. Tests 13/13 green after it. Sheets with pictures: v7.jpg (before the last floor), w1.jpg (nine views), ph.jpg (phone 390x844), e1.jpg (evening).
- To do better later: a build WITHOUT quick gives finer light but takes far longer than four minutes on this machine; b3 (long look through all rooms) is 247k triangles, v1 235k (guests, kitchen and garden count in it).
- 04:14 FINISHED. After the last build: white ceilings lifted in finish() (resto_in_light.py, loop over `up`), evening air warmer in resto_in.js. Tests again 13/13. Last pictures: d2.jpg (day), e2.jpg and e1.jpg (evening; e1 before the warmer air), w1.jpg (entrance, passage, corners), ph.jpg (phone). Copy of this state: good2/. My server on 8141 is off: `cd web && python3 -m http.server 8141` before std.sh / see.sh.
- Open: fine bake, b3 247k -> 236k triangles still over 220k, veranda with guests and camera close by over in some moments (208-235k), points 8 16 37 45 48 49 50 of DIFF.md only partly.
