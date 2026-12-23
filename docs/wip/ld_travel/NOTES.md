# TRAVEL: notes (start 03:41 UTC)
Folder: /home/user/prikklok-lands. Own server: port 8461 (`cd web && python3 -m http.server 8461`). Pictures: `./shot.sh "place=castle&hour=0.4" a.png "js"` (goes through the queue), they land in shots/.
## Lines changed in shared files (others change main.js on other branches)
- courses.js: three keys + LANDS. texts.js: `t.add(o)`. again.js: `life.go(more)`. look.js: three lights high / haunted / evening + `night` (lamps on at noon).
- main.js: import LANDS; `key` = saved land; `broken()` goes back to the old land; `t.add(C.texts)`; store gets C of a land; `from` = C.start when you come by boat; `guardFight` (X.duel); `living`, `sail`, `inn` (C.live is parts.resto); update(dt, real) + travel update; `opts.at || C.live`; need_ gives show, hop, play, duel, sound; travel in look(); ui.place on lands; 'travel' in the dispose list.
## Done
- (1) 03:47 keys, stand-ins, C.live, X.duel: ?place=castle runs.
## Next
- turtle.js + assets/turtle.*, travel.js, lands_sound.js, tests/sky/travel.test.mjs
