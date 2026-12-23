# Awakening saves and rollout

## Solo build and rollback

Serve `web/` and open `/sky/play.html` for solo combat. Use `?combat=0` to return to the previous encounter route with the same player. Keep the same origin and `me` value when comparing saves. The training routes `?combat=demo` and `?combat=raijin` default to separate player IDs. An explicit `me` overrides that isolation.

- `web/sky/main.js` requires `opts.combat` and a local store without `call`. The signed-in app keeps the previous routes. Its opt-in rival list shares a first name and a snapshot of three creatures. Heroes, gear and recordings remain private. Solo saves stay on one browser. Shared real-time bosses and peer damage are disabled.
- `web/sky/echo/store.js` writes the solo world to `localStorage["echo.world." + id]` through `memoryDb`. Full or private storage can prevent persistence. Close other tabs and back up that key before testing. Restore it on the same origin and reload. Never import solo data or the signed-in `echo.state.<id>` cache as authoritative state.
- Existing saves gain an optional `hero` on entry. `echo/rules/hero.js` owns progression, inventory, skills, mastery and quest flags. `statsOf` derives combat stats. Preserve item and skill IDs. Turning off combat retains the hero, creatures, teams, bag and giant progress.

## One encounter, one result

`echo/rules/core.js` dispatches `hero`, `hunt` and `huntEnd` only with a replay provider. `echo/rules/hunt.js` resolves a live wild or eligible boss, snapshots the seed, hero and walking companions, and sets `p.fight` and `p.hunt`. Starting another fight invalidates the first claim. The legacy `fightEnd` rejects real-time records.

`combat/profile_record.js` records frames in memory. `combat/profile_replay.js` replays the encounter with the shared combat rules, terrain and visibility. The rules decide damage, capture eligibility, chance, resource spend, XP and loot. A failed song consumes one crystal and any selected lantern. Retry a lost reply with the same request ID and attempt. Advance the attempt only after a confirmed failure. The player remembers the last 12 request IDs. The completed fight also stores its result, so concurrent claims cannot duplicate a creature or reward. Solo keeps the latest 30 fights.

Use `duel.retreat()` to leave without rewards or refunds. After reload, request `hello` for committed progress and start a fresh encounter. Mid-fight frames cannot be resumed. Combat ends after five active minutes and settlement expires after 30 minutes of wall time. Hunt actions have no persistent offline queue.

## SQL verification

The test service injects the replay module into `makeEcho`. `supabase/functions/echo/db.js` locks the player's row and commits the player, creatures and fight result in one transaction. `echo_players.data` contains the hero and active hunt. The separate `echo_players.fight` column still holds the three-creature team. `echo_fights.data` stores the setup and `echo_fights.result` stores the outcome. The existing `echo.sql` and `echo2.sql` schema suffices.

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

Keep `supabase/functions/echo/index.ts` on its default `makeEcho` without a replay provider. The public function returns `locked` for the new actions. SQL tests call the service directly. HTTP transport and multiplayer still need verification.

1. Reconstruct movement, collisions, spawn positions and moving terrain from authoritative state and inputs. Current replay bounds client-reported positions and velocity, which cannot prove a legal route.
2. Version and bundle the simulation and map dependencies for the Edge runtime. Run `node tests/echo/copy.mjs` after shared rule changes. It mirrors `echo/rules` only.
3. Fit bounded recordings through the 24,000-byte request limit and verify retries, timeouts, resource use and version mismatches on staging. Long moving fights exceed that limit today. Test simultaneous devices, stale claims and reconnects through HTTP.
4. Keep an independent client and service rollback switch. Drain active fights before switching versions. Leave deployment and merge to the owner.
