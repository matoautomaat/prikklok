# SHOW: the battle on the screen (notes)
Files: `web/sky/echo/duel.js` (stage, camera, moves, lantern, end), `web/sky/echo/duel_ui.js` (glass), `web/sky/sky.css` (block "the turn-based fight"), `web/sky/texts.js` (`duel.*`, `do.fight`), `tests/sky/duel.test.mjs`.
Run: `bash serve.sh` (port 8391) ; `bash ../slot.sh node film.cjs "hour=0.4" name "js" "0.5x6,j0,..." "js at j0"` ; `bash sheet.sh name 6 150` -> shots/sheet_name.png
## main.js: every change (to join with the restaurant's main.js)
see at the bottom
## Log
- 03:25 restarted after the stop. Found: a `//` comment on main.js line 73 swallowed the `else`: outside a fight you could not walk. Repaired.
