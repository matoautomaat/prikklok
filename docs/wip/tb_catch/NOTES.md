# CATCH: everything round the fight (notes)
Files: `web/sky/echo/rules/{catch,temples,trials}.js` (new), `core.js`, `memory.js`, `wilds.js` (levels per zone, `likes`, `fit`), `web/sky/echo/store.js` (new actions offline), `supabase/echo2.sql` (new table echo_fights, NOT run anywhere), `supabase/functions/echo/{db,server,index}`, `tests/echo/catch.test.mjs`, one more test in `tests/echo/server.test.mjs`.
Shapes for the screen: bottom of `../tb/BATTLE_FORMAT.md`.

Run: `node --test tests/echo/catch.test.mjs`, `node --test tests/echo/rules.test.mjs`; with a real Postgres: `POSTGRES_JS=/tmp/claude-0/s/315604982439/scratchpad/tb_catch/pg/x/package/src/index.js node --test tests/echo/server.test.mjs`. After a change in rules: `node tests/echo/copy.mjs`.
Measure: `node pace.mjs [seed] [hours] [clever 0..1]` (a made-up player from start to crown), `node many.mjs`, `node stair.mjs` (every trainer against parties of other levels), `node oldsave.mjs` (a save of the live rules on the new server, with an old phone).

- 03:27: `cheat.mjs` = tries to cheat; `rocks.mjs`, `rocks_crown.mjs` = made the boards in trials.js.

- 03:42 Repaired: three open fights with one animal caught it three times, a trainer paid four times, rocks paid without a step. Now only the last fight begun counts (`p.fight`, else `gone`), rocks need steps that solve them (`ROWS`).
- `EASE` = 9 (temples.js): every loss one level gentler, from 6 and 9 losses one creature fewer. Levels of moon and crown lowered. Two paper lanterns in a chest, one with a crystal while you have fewer than five (`SPARE`).
- Scripts: `odd.mjs [hours]` = players with a habit (clever, usual, asleep, one friend only, never catches); `lone.mjs`; `oldphone.mjs` = a phone with the live state opens the new site; `size.mjs` = longest fight, time to count it again.
- Last measures: clever/usual/asleep have beaten crown.hard after 170-241 min, a road every 20-40 min; one friend or never catching: about ember after 5 h (slow, not stuck). pace.mjs: crown.rare after 200 min, 2 lost of 178.
- Next: stones, temples, rocks and homes of the crown must be placed on the map (nothing on the present map uses LODES/TRAINERS); SHOW: the throw after winning, `rest` at the camp.

- 03:46 Dead end found and repaired: no screen calls `rest`, so one lost fight with one friend was the end. `p.fought` + `NAP` (3 min) in core.js; `norest.mjs` plays without the camp.

Order of going live: 1. `supabase/echo2.sql`, 2. the Edge Function echo, 3. the site. Old phones keep working on the new server (tried in oldsave.mjs).
