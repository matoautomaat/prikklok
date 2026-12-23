# PLACE round two: notes (keep current)
- Server: `cd /home/user/prikklok-r2/web && python3 -m http.server 8151`. Pictures: `PORT=8151 node shot.cjs "at=bar&hour=0.4" out.png` (through slot.sh), in shots/.
## State
- 23:58 reading, measuring; waiting for r2/MERGED.txt before touching resto.js, camera.js, world.js, main.js.
- 00:13 DONE in code: lens.js (lens stays in the room), camera.js uses it (cam.walls, cam.indoors, looks 0.22 s ahead), fade.js (whole fade), resto_solids.js (inner+outer walls, openTo, isWall, nearDoor, inwards), resto.js on the new plan, soft chairs (sim.js surf 'soft', P.GIVE), pace indoors 0.6 (main.js), no creature notices indoors, life.js + resto_plain.js follow the plan. Tests: resto_ground.mjs (shared), resto, resto_walk, lens (real camera behind a walker), resto_garden.
- WAITING on ROOMS: old solid at x -11.4 z 0.61 shuts the way to the kitchen (requested). KITCHEN file not there yet.
- NEXT: pictures at all spots, sitting view, outside fade of leaves/parasols, companions indoors, speed at ten spots.
