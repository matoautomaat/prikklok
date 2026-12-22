# PLACE: notes (keep current)
## Jump straight to the restaurant (test route, for everybody)
- Serve: `cd /home/user/prikklok/web && python3 -m http.server 8123` (use your own port), open `http://localhost:8123/sky/play.html?at=resto`
- `?at=resto` car park before the front door | `front` | `bar` | `south` | `veranda` | `terrace` | `lawn` | `pond` | `outbar` | `machines` | `bridge`. More: `&hour=0.4` fixed hour (0.1 morning 0.4 noon 0.65 dusk 0.85 night), `&weather=clear`, `&film=0` no arrival film, `&tier=low|medium|high`, `&lang=zh`, `&who=xin`, `&yaw=1.57` where you look.
  With ?at you have a friend already (own test profile 'resto'), and nothing goes to a server.
- Ready picture script: `node $S/rb_place/shot.cjs "at=bar&hour=0.4" out.png` (through slot.sh). In the page: `__sky.set(x,y,z,yaw)` world metres, `__sky.resto` = the manager (parts, state), `__sky.resto.go('bar')`.
- Your part is taken from web/sky/echo/<file>.js as soon as that file exists; missing or broken = left out with a line in the console.
## State
(being built)
