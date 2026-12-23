# CATCH: everything round the fight (notes)
Files: `web/sky/echo/rules/{catch,temples,trials}.js` (new), `core.js`, `memory.js`, `wilds.js` (levels per zone, `likes`, `fit`), `web/sky/echo/store.js` (new actions offline), `supabase/echo2.sql` (new table echo_fights, NOT run anywhere), `supabase/functions/echo/{db,server,index}`, `tests/echo/catch.test.mjs`, one more test in `tests/echo/server.test.mjs`.
Shapes for the screen: bottom of `../tb/BATTLE_FORMAT.md`.

Run: `node --test tests/echo/catch.test.mjs`, `node --test tests/echo/rules.test.mjs`; with a real Postgres: `POSTGRES_JS=/tmp/claude-0/s/315604982439/scratchpad/tb_catch/pg/x/package/src/index.js node --test tests/echo/server.test.mjs`. After a change in rules: `node tests/echo/copy.mjs`.
Measure: `node pace.mjs [seed] [hours] [clever 0..1]` (a made-up player from start to crown), `node many.mjs`, `node stair.mjs` (every trainer against parties of other levels), `node oldsave.mjs` (a save of the live rules on the new server, with an old phone).

- 03:27: `cheat.mjs` = tries to cheat; `rocks.mjs`, `rocks_crown.mjs` = made the boards in trials.js.

Order of going live: 1. `supabase/echo2.sql`, 2. the Edge Function echo, 3. the site. Old phones keep working on the new server (tried in oldsave.mjs).
