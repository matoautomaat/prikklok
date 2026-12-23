# RULES = FIELD + CATCH in one hand (from 03:20 on 23 December)
Files of the fight: `web/sky/echo/rules/{moves,field}.js`, tests `tests/echo/field.test.mjs`. Everything round it: see ../tb_catch/NOTES.md.
Measure (all plain node, seconds): `node card.mjs '{}' 300` = the score card of the whole balance; `node pairs.mjs '{}' 6 grid` = kind against kind per level;
`node kits.mjs '{}' 5000` = what each move is worth; `node grown.mjs`, `node temples.mjs`. The first argument tries other constants without touching field.js: `'{"HARD":0.95}'`.
`python3 mv.py "brambles power=16 uses=6"` changes a move in moves.js.
In ../tb_catch: `pace.mjs [seed] [hours] [clever]`, `many.mjs`, `stair.mjs`, `oldsave.mjs`, `cheat.mjs` (two fights open at once and the like).
## Log
- 03:27 read every rules file. Balance is good as it was (see score card). Repaired: several fights open at once all counted (one animal could be caught three times, a trainer paid four times): now only the last one begun counts (`p.fight`). Rocks (`push_*`) now have boards in trials.js and the server refuses without the steps that solve them. store: a released friend leaves the party at once.
- 03:38 Tuned: a wild one is hit 1/WILD harder too (first fight 85-95% won, 3-7 choices usual); last three temples 1 to 2 levels lower, wild ones of the crown 21-25 (no more than ~35 minutes between two roads; the crown after about 3h15). A trainer you lost to gets easier up to nine times and then leaves two at home (`EASE`), so a player with one friend gets there too. Crystals and chests also bring paper lanterns (the stones only lie on the big turtle, that map is not there yet).
  store: a phone with the state of the live version has every new part before the server answered (`tb_catch/oldphone.mjs`).
- Open for SHOW, see ../tb/REQUESTS.md: the throw after winning, `rest` at the camp.
