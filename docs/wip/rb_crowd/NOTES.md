# CROWD: guests and servers (runs in the real game since 23:10)
Files: art/sky/crowd.py (parts + sheet) -> web/sky/assets/crowd.pack, crowd.webp, crowd_s.webp; web/sky/echo/crowd.js (who, what they do), crowd_body.js (one mesh, bones, reaching), crowd_way.js (where they walk).
- 20 people: 14 guests in 5 parties (couple f2, family with 2 children v2, 3 friends b1, older couple s2, 3 on the terrace t2), 3 servers, 2 behind the bars, 1 cook.
- One SkinnedMesh + one for the shadow + one ink line (nearest) + steam = 4 calls. Bones: 28 per person, own sums (no clips): goals P.g -> springs -> pose().
- Last number of every bone = 1 + room: indoors less sun and the light of the room (uRoom, day or evening).
- Things to know: skeleton.computeBoneTexture() gives a NEW boneMatrices list: take it after that. way.js closes everything you cannot reach from the gate.
- Walking map: grid .2 m, from inn.solids + garden.solids + street walls of the plan.
Test: `bash rb_crowd/four.sh ""`, `six.sh` (stage), `bash rb_crowd/game.sh "at=south&hour=0.4" r1.png,r2.png "<js>@@<js>"` (real game), `long.sh` (10 minutes without drawing), `orders.sh` (how long an order takes).
- Triangles: people <= ~21.5k seen (bar, medium), shadow <= ~7k (the 6 nearest within 13 m, low tier 4), steam < 100. The game does not redraw the shadow map every picture: count calls one by one, not as an average.
- W.beside(seat) / W.stand(seat) (crowd_way.js) always lie in the room of that chair. Before this a server walked 38 m round the outside to f4. tests/sky/crowd.test.mjs guards it (node --test).
- game.sh uses game.cjs: a copy of rb_place/shot.cjs that puts back a missing line break in resto.js, only in the test browser. The log says "as it is" when that was not needed.
- PLAY's spots: site position is sx/sz, x/z are of the world. `flow.sh`: sit, order, table tennis. `last.sh`: garden bar, terrace, high quality.
