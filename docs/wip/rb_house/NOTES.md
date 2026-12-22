# HOUSE notes
Files: web/sky/echo/resto_house.js (createRestoHouse, createRestoFar, SOLIDS), web/sky/places/resto_front.js (panes, lamps, letters, solids), art/sky/resto_house_tex.py (atlas 2048), art/sky/resto_house.py (all shapes, near and far). Assets: resto_house.pack/.webp/_s.webp, resto_far.pack.
Build: `$S/blend/bin/python art/sky/resto_house.py` (about 20 s; `--quick` no shade and no picture, `--far` only the far version).
Pictures: `$S/rb_house/run2.sh 0.4 name "x,z,yaw;x,z,yaw"` (metres of the site) -> name.jpg. Straightened facade of the photos: fac.jpg (ortho.py).
Order of the triangles in `body`: rooms (painted stand-ins behind the glass) | top (roofs) | shell (walls) | yard. rooms(true) skips the first, inside(k > .5) the first two.
Known differences with reality: real front has 5 + 7 windows, plan 5 + 5; real door 1.5 m further north; cars, back side, kitchen wing are made up / simple.
State 23:25: near 18,966 triangles in 5 calls (+3 in the shadow), far 2,208 in 2 calls. Checked in the game: day, night, phone size, from inside, north side, terrace side, leaving (all 11 geometries/materials/pictures released). Far version: seen in the game by hand, PLACE still has to switch to it in resto.js.
