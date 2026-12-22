# KITCHEN notes (round two)
- Files: art/sky/resto_kitchen.py (shapes, light, pack), art/sky/resto_kitchen_tex.py (sheet), web/sky/echo/resto_kitchen.js.
- Build: `bash $S/slot.sh $S/blend/bin/python art/sky/resto_kitchen.py [quick]` -> assets/resto_kitchen.pack .webp _s.webp. Light: Blender Cycles on every point (day and evening apart, fire apart).
- Server: `cd web && python3 -m http.server 8145`; pictures: r2_kitchen/shot.cjs.
- Plan: stoves on the west wall, island in the middle, counters north and south, round window + hatch in the east wall, back door + herb garden south.
