# PLACE: notes (keep current)
## Jump straight to the restaurant (test route, for everybody)
- Serve: `cd /home/user/prikklok/web && python3 -m http.server 8123` (use your own port), open `http://localhost:8123/sky/play.html?at=resto`
- `?at=resto` car park before the front door | `front` | `bar` | `south` | `veranda` | `terrace` | `lawn` | `pond` | `outbar` | `machines` | `bridge`. More: `&hour=0.4` fixed hour (0.1 morning 0.4 noon 0.65 dusk 0.85 night), `&weather=clear`, `&film=0` no arrival film, `&tier=low|medium|high`, `&lang=zh`, `&who=xin`, `&yaw=1.57` where you look.
  With ?at you have a friend already (own test profile 'resto'), and nothing goes to a server.
- Ready picture script: `node $S/rb_place/shot.cjs "at=bar&hour=0.4" out.png` (through slot.sh). In the page: `__sky.set(x,y,z,yaw)` world metres, `__sky.resto` = the manager (parts, state), `__sky.resto.go('bar')`.
- Your part is taken from web/sky/echo/<file>.js as soon as that file exists; missing or broken = left out with a line in the console.
## State (23:20)
- All parts load in the real game: house, garden, inn, crowd, play, alive. `echo/resto.js` = manager (loading, solids, indoors, culling), `echo/resto_solids.js`, `echo/resto_plain.js` (stand-ins), `tests/sky/resto.test.mjs`.
- Solids: walls from wallsOf(plan) + SOLIDS of resto_in.js without chairs and wine coolers (`stiff`), SOLIDS of resto_garden.js and resto_front.js. Chairs do not stop you.
- The lens: walls of the house stop it when you are outdoors (also in the open doors: solids with `lens`), indoors nothing of the house stops it: walls open in a round hole (`w.dissolve(m, true)`; `material.userData.whole = true` = never a hole).
- Drawing less: meshes of house/inn/garden are skipped when their BOX is out of the picture; `w.hush` (light forms further away sooner, world.js/nature.js); `w.nature.below` (the rock of the site itself is skipped while you stand on it); the house throws no shadow while you are indoors; the real rooms are drawn within 3.5 m of the walls or indoors, else the painted ones of the house.
- Measured (medium, 844x390): see the end of this file.
