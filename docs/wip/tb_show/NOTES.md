# SHOW: the battle on the screen (notes)
Files: `web/sky/echo/duel.js` (stage, camera, moves, lantern, end), `web/sky/echo/duel_ui.js` (glass), `web/sky/sky.css` (block "the turn-based fight"), `web/sky/texts.js` (`duel.*`, `do.fight`), `tests/sky/duel.test.mjs`.
Run: `bash serve.sh` (port 8391) ; `bash ../slot.sh node film.cjs "hour=0.4" name "js" "0.5x6,j0,..." "js at j0"` ; `bash sheet.sh name 6 150` -> shots/sheet_name.png
## main.js: every change (to join with the restaurant's main.js)
see at the bottom
## Log
- 03:25 restarted after the stop. Found: a `//` comment on main.js line 73 swallowed the `else`: outside a fight you could not walk. Repaired.
- 03:50 Filming goes much quicker with one browser that stays open: `node live.cjs "hour=0.4" &` (wait for live.ok; port 9391, its clock stands still so it costs nothing), then `bash many.sh s1.js` (scenes in s1.js, each its own shots/sheet_<name>.png). It reloads duel.js, duel_ui.js and sky.css before every fight. Doors of slot.sh are often taken: put several fights in one run.
- Repaired: companion stayed invisible when it had only just come (pack.js hides the root); lens stood in the sleeping giant and between the bells (C.wonders); your hero now stands beside yours and is in the picture; a fight in the grass presses the grass flat; bar hides while somebody leaps.
- tests/sky/duel.test.mjs: 7 tests, all kinds, 53 moves, change, lantern, leaving, stop halfway, meet.
- 04:00 Done from REQUESTS: after a win over a wild one it stays for one throw (`again` in play, `ui.offer`, `store.do('catch')`); the camp makes everybody well (`rest`, in now_ of main.js); the bag of the store is copied. A trainer says his line before and after (`says`, `ui.talk`). No place for trainers in the world yet: nothing in main.js offers one.
- Scenes: s1.js look, s2.js lantern fails and works, s3.js trainer/losing/leaving (trainer.js), s4.js beaten + offer and losing.

## main.js: every change for the battle against the restaurant's version (join these)
1. `close()`: 'duel' first in the list of parts to dispose.
2. `step()`, the branch when `!play()`: `if (state === 'play') { const r = input.read(); if (parts.duel?.on) { const d = parts.duel.steer(r); I.x = d.x; I.z = d.z; } } else ...` (you may walk round the fight; keep the restaurant's own else-branch with `calm`).
3. `refused`: `tired: 'say.tired'`.
4. `show()`: 'duel' in the list that is stopped when a scene is stuck.
5. New `const fight = n => show(async () => { ... need_('duel', './echo/duel.js', 'createDuel', { wild: () => parts.wild }) ... }, 60)` just before `look`.
6. `look()`: `k = s.party ? 'fight' : ...`, icon 'duel' for 'fight', `do: () => (k === 'fight' ? fight(n) : ...`.
7. After `input.look(L);`: `guard('duel', o => o.update(dt, now, L));`
8. `beasts.update(dt * (parts.duel?.on ? parts.duel.pace : 1), ...)`.
9. `if (parts.arena?.waits || parts.duel?.waits) sign();`
10. `now_()`, last line: at the camp `store.do('rest')` + `say.rested` when somebody is worn.
11. `around()`, first line: `if (parts.duel?.on) return;` (the beaten one is in `gone` at once, but still sits there for your lantern).
Texts: `duel.*`, `do.fight`, `say.tired`, `say.rested` in texts.js; sky.css: block "the turn-based fight".
- 04:13 Repaired after the evening films: lens under a hill (hill() in duel.js: place chosen without land in the way, and the eye never lower than the grass); bars showed the state after the first blow already (`shown`: who comes in looks as you last saw it); other companions sat in front of the lens (pack.js `watch` asks `nav.song.good`, set by the fight); whole hero in the picture; line of the trainer goes when you choose; long names in the party tray.
- Measured on the lake (medium, 390x844): 94 calls walking, 97 choosing, at most 112 in a fight.
- Second browser: `CDP=9392 node live2.cjs "hour=0.79" &` = evening, also hands out `__fight` (the button's own function) for trainers; films with `CDP=9392 bash many.sh s6.js`.
- 04:18 `node sites.mjs` tells in plain node, for all 42 homes from three sides, how good the place of the fight is and whether both animals are seen: 126 places, 2 mediocre (falls5), nowhere one of the two hidden. Third browser: `CDP=9393 LG=zh DPR=2 node live2.cjs "hour=0.33"`; s11.js = one whole real fight (own store, own rules) from the button to the end.
- pack.js `watch`: one line changed (`nav.song.good`), befriend keeps its old distance.

Outside main.js, small changes in shared files: `echo/pack.js` (`watch`), `echo/wild.js` (others trot off when a fight begins within `nav.song.r`).

## 04:28 state
Done and seen on the screen: one whole real fight with the real store from the button to a new friend (s13.js, s14.js: sheet_w1, sheet_x1); change, lantern fails and works, leaving, losing, trainer, one throw after winning, camp rest (s15.js). Day and evening; meadow, grove, falls, ember, crags, moon; nl and zh; one run at factor 2.
Open:
- Trainers have no place and no body in the world: `fight({ trainer, x, y, z })` works, nothing offers it.
- falls5 is the only home where the place of the fight is mediocre.
- Not measured on a real phone. The found-lantern line (request 4 of RULES) is not made.
- Landscape and `reduced motion` of the new parts (offer, line of the trainer) not looked at.
To go on: `bash serve.sh &`, `CDP=9394 node live2.cjs "hour=0.36" &`, wait for live9394.ok, `CDP=9394 bash many.sh s13.js`.
- 04:31 all tests of tests/sky that touch the fight (76) and tests/echo field, catch, rules (70) pass.
