# Awakening saves and rollout

## Solo build and rollback

Serve `web/` and open `/sky/play.html` for solo combat. Use `?combat=0` to return to the previous encounter route with the same player. Keep the same origin and `me` value when comparing saves. The training routes `?combat=demo` and `?combat=raijin` default to separate player IDs. An explicit `me` overrides that isolation.

- `web/sky/main.js` requires `opts.combat` and a local store without `call`. The signed-in app keeps the previous routes. Its opt-in rival list shares a first name and a snapshot of three creatures. Heroes, gear and recordings remain private. Solo saves stay on one browser. Shared real-time bosses and peer damage are disabled.
- `web/sky/echo/store.js` writes the solo world to `localStorage["echo.world." + id]` through `memoryDb`. Full or private storage can prevent persistence. Close other tabs and back up that key before testing. Restore it on the same origin and reload. Never import solo data or the signed-in `echo.state.<id>` cache as authoritative state.
- Existing saves gain an optional `hero` on entry. `echo/rules/hero.js` owns progression, inventory, skills, mastery and quest flags. `statsOf` derives combat stats. Preserve item and skill IDs. Turning off combat retains the hero, creatures, teams, bag and giant progress.

## Points, hands and spells per weapon

Rules: `web/sky/echo/rules/tree.js` and `arms.js`, used by `statsOf` and `changeHero` in `hero.js`. No change of the database: three fields are added inside `hero`.

| Field | Missing in an older save | Holds |
|---|---|---|
| `tree` | `{}` | gift key: 1 to 3, spell number: bought rank 2 to 4 |
| `kits` | `{}` | kind of weapon: its spells, only for kinds you do not hold |
| `v` | an older service | 2 after any `hero` action on this service: the page may offer learning |

- **Points are never saved.** Free points = level minus the price of the tree. A bought rank that is won later by using the spell gives its point back.
- `{tree}` sends the whole tree, for learning and for taking back, so a request sent twice does no harm. The answers `bad`, `locked` and `not_ready` change nothing.
- `{kit, skills}` keeps the choice for one kind of weapon. `{skills}` is the old action and still works.
- **Three spells play, a save keeps four numbers.** Older pages and services need the four. `keep(three, h.skills)` makes them. The fourth fills in when one of the three does not go with the weapon.
- A shield counts only with a one-handed sword. `gear.offhand` is never cleared: it waits. A spell that does not go with the weapon also stays in the set. Reading a save never rewrites it.
- What rounding cuts off a blow, a healing or a wound is carried to the next one (`e.crumb`, `h.sip`, `h.graze`), so one point always counts.
- `HEAVY` in `arms.js` takes a part of the force off the kinds of weapon that ended a fight much sooner than the others. Nothing is saved about it. Check after every change: `tests/sky/realtime-kinds.test.mjs`.
- `charge` is what a gift adds to the charging by hits. `class` in `SPELLS` (basic, medium, ultimate) is read by `classOf` and is still empty.

Order: **service first, then the page.** Checks: `tests/echo/tree.test.mjs`, the last test of `tests/echo/server.test.mjs` (a real Postgres), strength: `tests/sky/tools/tree-force.mjs`.

## How the server checks a fight

The branch wires `verifiedHunts` into `supabase/functions/echo/index.ts`. It loads the shared, renderer-free simulation on demand. The application still requires local play for the real-time interface. No schema change is needed.

1. **Start.** The server looks up the current wild or checks quest and lair eligibility. It matches the land to the home, validates the starting floor, distance and line of sight, and places bosses at their server anchors. Diepbek fights at the lake edge because its display model floats over open water. The service stores the starting point, clock phase, seed, stats and companions in the existing fight ledger. The runner starts at rest. The approach before the encounter is outside the replay.
2. **Controls.** Both sides use the same quantised 60 Hz input. The recording contains a version, tick count, stick direction and strength, aim, assist, held skill and action changes. It encodes repeated frames as runs and small turns as short differences. The phone applies those values before walking, jumping, dodging or checking contact. Each side runs the existing runner step and then the combat step.
3. **Transport.** The complete JSON envelope must fit `MAX_BODY` of 24,000 characters, including the token, action and request ID. The regular two-minute test sends one settlement. When an encoded tape exceeds 21,000 characters, the client uploads numbered parts with `huntEnd`. The current hunt holds the parts. A repeated part must match and a missing part prevents settlement. A partial upload cannot grant a reward. The final request must pass replay. The combined cap is 240,000 encoded characters and 18,000 ticks.
4. **Verification.** The server rebuilds a private course for the fight and simulates movement, hazards, contact and enemy AI. It requires the map revision and simulation version to match. It accepts at most the elapsed server time plus 60 ticks for clock tolerance. A forged pose, claimed win or client damage total cannot determine the result. Old position rows, invalid casts, extra inputs after a terminal state and truncated recordings fail.
5. **Settlement.** The database transaction takes the player lock and checks ownership, active hunt, attempt and expiry. Capture eligibility comes from the simulated health and phase. A failed song spends one crystal and the selected lantern. The service records its tick and a SHA-256 digest of the controls through that point. A retry can only extend that history. A successful capture and defeat loot are mutually exclusive. Retrying a completed claim returns the stored result.

Retry a lost reply with the same request ID and attempt. Advance the attempt only after a confirmed miss. Use `duel.retreat()` to leave without rewards or refunds. After reload, request `hello` for committed progress and start a fresh encounter. Mid-fight frames cannot be resumed. Combat ends after five active minutes and settlement expires after 30 minutes. Hunt actions have no persistent offline queue.

## Two-minute test

Run `node --test tests/sky/realtime-long-fight.test.mjs` with Node 24. This uses the browser store, actual game terrain, movement and combat, the Edge copy of the simulation, serialized request bodies and an in-memory database. It advances the clock through 120 seconds. The performance of a physical phone is a separate check.

| Run | Full settlement envelope | Result |
| --- | --- | --- |
| Raijin, 7,200 ticks | 13,908 characters | 7,149 moving ticks, 732 m, 65 shots, 25 casts and 51 dodges. Exact health, phase, reactions and capture matched. |
| Same fight changing aim assist every tick | 21,184 and 15,269 characters | Both parts fit individually. An identical part was accepted once. A changed part and an out-of-order part were refused. |
| Separate wall-clock run with Deno 2.5.6 and PostgreSQL | 13,941 characters per song attempt | 120,000 ms, 7,200 ticks, 732 m, 80 shots, 23 casts and 48 dodges. Two misses and one elder Inkra. Repeating the successful request granted nothing extra. |

The wall-clock run invoked the local Deno handler with Request and Response objects and a disposable loopback database. Initial settlement took 1.29 seconds and the successful retry took 1.34 seconds under concurrent test load. Peak resident memory reached 111.2 MiB. The same simulation passed a further accelerated run after the provider changed to lazy loading. These local runs do not establish hosted CPU or latency limits.

## SQL verification

The tests use the default provider in `makeEcho` and exercise the real `index.ts` handler. `supabase/functions/echo/db.js` locks the player's row and commits the player, creatures and fight result in one transaction. `echo_players.data` contains the hero and active hunt. The separate `echo_players.fight` column still holds the three-creature team. `echo_fights.data` stores the setup and `echo_fights.result` stores the outcome. The existing `echo.sql` and `echo2.sql` schema suffices.

From the repository root, use Node 24 and PostgreSQL server tools as a non-root user. The tests start a disposable loopback database with fixture accounts. They skip SQL coverage if prerequisites are missing.

```sh
tool_dir=$(mktemp -d)
npm install --prefix "$tool_dir" --no-save postgres@3.4.5
export POSTGRES_JS="$tool_dir/node_modules/postgres/src/index.js"
export POSTGRES_BIN="$(pg_config --bindir)"
test -x "$POSTGRES_BIN/initdb" && test -x "$POSTGRES_BIN/postgres"
node --test --test-concurrency=2 tests/echo/*.test.mjs tests/sky/realtime-profile.test.mjs
```

Check for zero skips and the passing `real-time ledger` case. It races five claims for each outcome, checks ownership and reloads the committed state. The profile suite covers travel, captures, retries, bosses, movement and gear. In the browser, equip a weapon, catch a wild, travel, retreat, reload, then compare inventory, crystal count and companions under both routes.

## Before any network rollout

- Claude owns review and deployment. The branch does not enable combat for staff. Keep the existing turn-based route for unsupported lands, trainer battles and co-op.
- Run `node tests/echo/copy.mjs` after editing rules, movement, terrain or combat. It mirrors the pure simulation into `supabase/functions/echo/sky/`, forwards rule imports to the service copy and generates the shared version from source content. Commit both generated trees. Run `node --test tests/echo/replay-edge.test.mjs` and the SQL suite. Old versions fail closed.
- Before enabling staff clients, check the deployed service's CPU, memory, timeout and request limits, especially five-minute fights and failed-song retries. Test reconnects, version mismatch recovery, the two phone orientations and supported devices. Keep the function and client revisions aligned.
- Drain active hunts before switching versions. To disable new hunts at the service boundary, pass `realtime: null` to `makeEcho`. Keep the client switch off until Claude finishes the rollout checks.
