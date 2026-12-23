# RULES of the giants: notes (04:20)
Plan: giants.js is pure data + pure helpers, imports nothing; species.js hangs the giants in BY_ID (not enumerable), moves.js their moves in MOVES (idem). field.js: small hooks (hide/open, part border, sign, great blow, dance).
core.js: `lair`, `fight { giant }`, first win. In the table the kind stays 'trainer', vs 'giant.nian' (the table only allows wild/trainer): no database change.
Three signs (aim, wide, heavy), same meaning everywhere; a right answer opens the weak place; every part has another weak family.
Next: write it, simulate (sim.mjs here), then duel.js / duel_ui.js.
