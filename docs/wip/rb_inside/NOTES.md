# INSIDE notes (kept current)
- Files: art/sky/resto_in.py (shapes, light, pack; `quick` = coarse light in 15 s, without = 3 min; `count` = triangles per line), art/sky/resto_in_tex.py (sheet), web/sky/echo/resto_in.js, web/sky/places/resto_plan.js.
- Build: `bash $S/slot.sh $S/blend/bin/python art/sky/resto_in.py [quick] [count]` -> resto_in.pack, .webp, _s.webp. After every change of the plan: build again (light and shapes come from the plan).
- Pictures: `rb_inside/see.sh sheet.jpg 2 900 "at=bar&hour=0.4" 960 617 name:x,y,z,tx,ty,tz[,fov][:js]` = free camera in metres of the site; `phone.sh sheet.jpg 0.85 bar front veranda` = what a player sees. Own server on port 8131.
- `node walk.mjs` = seats against tables and SOLIDS, and the walkable map.
- API: food(seat, kind|null, left), bow(), glow(), show, update, seats, solids, lights, dispose.
- s1..s5.jpg = the photos in sheets; pano.jpg = panoramas with degrees.
- Open: slit in chair f1.2 comes from the see-through hole (world.js), not from the mesh; flare on the east sill just after arrival in `front`, cause not found (resto_in.js limits its own light to 1.6). `flare.sh <tag>` counts blown-out pixels.
