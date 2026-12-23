# CASTLE: working notes (sky castle land)
Started 03:41 UTC. Files: web/sky/places/castle.js, web/sky/echo/castle.js, art/sky/castle.py (+ castle_tex.py), web/sky/assets/castle.{pack,webp}, castle_s.webp
## Plan
- lawn y 0; jetty z +64, start z +56, village z 28..50, gate with knight z 22; castle rock middle (0,-30) r 24, top y 48.
- climb goes round the rock, angle 0 = south, over east, north, west, back to the south: 1 rocks, 2 mills, 3 chains, 4 great tower, 5 roofs with wind; rest place after each.
- ground floor y 48, first floor 54.4, roof terrace 63.2 (dragon), princess tower with open top at y 77, braid down to the terrace.
- C.tend(p): the net 8 m under your last firm place (called by echo/castle.js and by the walker).
- C.late(): adds the winding stairs (kind land, must not be there when nature.js builds); called by echo/castle.js and by the walker.
## State
(03:50) design done, writing places/castle.js
