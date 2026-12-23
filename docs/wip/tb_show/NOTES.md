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
