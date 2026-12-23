# PLACE round two: notes (keep current)
- Server: `cd /home/user/prikklok-r2/web && python3 -m http.server 8151`. Pictures: `PORT=8151 node shot.cjs "at=bar&hour=0.4" out.png` (through slot.sh), in shots/.
## State
- 23:58 reading, measuring; waiting for r2/MERGED.txt before touching resto.js, camera.js, world.js, main.js.
- 00:13 DONE in code: lens.js (lens stays in the room), camera.js uses it (cam.walls, cam.indoors, looks 0.22 s ahead), fade.js (whole fade), resto_solids.js (inner+outer walls, openTo, isWall, nearDoor, inwards), resto.js on the new plan, soft chairs (sim.js surf 'soft', P.GIVE), pace indoors 0.6 (main.js), no creature notices indoors, life.js + resto_plain.js follow the plan. Tests: resto_ground.mjs (shared), resto, resto_walk, lens (real camera behind a walker), resto_garden.
- WAITING on ROOMS: old solid at x -11.4 z 0.61 shuts the way to the kitchen (requested). KITCHEN file not there yet.
- NEXT: pictures at all spots, sitting view, outside fade of leaves/parasols, companions indoors, speed at ten spots.
- 00:30 DONE: kitchen wired in resto.js (action/busy/hands/pose/view/stop, crowd), texts from TEXTS.md, real roof (RIDGE/EAVE), tiles of 8 m per mesh decide what is drawn (resto.js look_), far plane 58 m indoors (world.js), companions beside/ahead indoors (pack.tight). Parasols fade evenly (seen in shots/d.jpg).
- TOOLS: at.sh (pictures at points), who.sh (who draws what), pace.sh (time per picture along a walk, drawing off), block.mjs x z (what is solid there), spots.sh, near.mjs.
- WAITING on ROOMS (new inside): then rerun tests resto (2, 7, 8), lens (8, 9), pictures of all rooms and kitchen.

## Second maker, from 03:23 (PLACE + KITCHEN + OUTSIDE)
- 03:40 DONE: rooms of ROOMS are in the game, all tests in tests/sky green (lens: faster spring only when you are really indoors, camera.js). fade.js: nothing of a faded thing stays (no glass ghosts), fade box of a chair covers its leaning back.
- Kitchen generator (resto_kitchen.py / _tex.py): points that were measured inside something else take the light of their neighbours ("healed"), plaster/tiles/beams get one smooth light, beams are one piece, hoods polished copper. Flames: round tops (resto_kitchen.js FF). Old copies: r2_kitchen/bak_kitchen.py, bak_tex.py.
- TOOLS: r2_kitchen/game.sh <tag> <hour> plays both games with a finger (port 8151); r2_place/see.sh <tag> <hour> "x,y,z,tx,ty,tz,fov;..." a free lens.
- NEXT: look at the kitchen again, green patch on the floor of the south room, speed at ten spots, whole walk, evening, outside wall patches.
- 03:52 DONE: wok and dumplings played from start to end with a finger, twice (r2_kitchen/shots/h2_*.png). The kitchen's fire and steam were burnt out because the colour was made thin BEFORE it went to the screen: now after. Light in the kitchen has a soft top (dough table is wood again). Flames: drops that bend (fl.py in r2_kitchen draws them without a browser). House rebuilt: wall pieces share their shade where they meet (old copies r2_outside/bak). Green patch in the south room: gone with the new pack of ROOMS.
- NEXT: at.sh w1 (12 spots, calls and triangles), evening, sitting at tables, pace.sh for slow pictures.
- 04:11 DONE: roof edge at the back closed (resto_house.py, white board with a closed underside), house rebuilt twice. From the herb garden the furniture of the bar is not drawn (resto.js `west`). Twelve spots by day, seven in the evening, five tables, one whole walk of 18 points (fin.py builds that visit: sitting, free lens, timing).
- NUMBERS: calls 65..111 (limit 120). Triangles settled 116k..206k (limit 220k); in the first 2 s after a jump up to 264k (grass and guests still in their full form). Our own work per picture: middle 7..10 ms, most 45..52 ms with load 17..20 on 4 cores, so say nothing about a phone.
- KITCHEN is built in QUICK light (24 samples): `python resto_kitchen.py` without quick gives the fine light, not run.
- LEFT: garden:east (24k) still drawn when you look north from the front room (garden:north not split off); 68 white play house and 69 dark round tree not made; parasol close beside the lens on the terrace is a big dark plane; timing test in beasts.test.mjs fails when the machine is overloaded, green when run alone.
- 04:15 all 171 tests in tests/sky green; server 8151 stopped (start: python3 -m http.server 8151 in web).
