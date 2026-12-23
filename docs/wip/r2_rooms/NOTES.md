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
