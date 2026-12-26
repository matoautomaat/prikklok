# WORK ORDER R: rules and flow of THE HUNDRED WICKS
Read first: `AGENTS.md`, then DESIGN.md (the whole design, sections are named here as D 2.3). Where they differ, DESIGN.md counts; where the code and DESIGN.md differ, the code is right: say so.
Own branch, own small commits, never on `main`, nothing live. Another builder (M) makes monsters and pictures at the same time. Do not wait for M: use the stand-in bodies.

## Your files (M never edits these)
New: `web/sky/echo/rules/wicks.js`, `wicks_gifts.js`, `wicks_gear.js`, `wicks_map.js`; `web/sky/combat/profile_wicks.js`, `rt_horde.js`, `rt_gifts.js`; `web/sky/echo/wicks/enter.js`, `cards.js`, `words.js`, `signs.js`, `map.js`; `tests/echo/wicks*.test.mjs`, `tests/sky/wicks-*.test.mjs`.
Changed: `web/sky/echo/rules/core.js`, `hunt.js`, `depths.js`; `web/sky/combat/rules.js`, `rt_hits.js`, `rt_brain.js`, `rt_threats.js`, `profile_record.js`, `profile_server.js`, `profile_replay.js`, `integration.js`, `interface.js`; `web/sky/echo/cards/door.js`; `tests/sky/depths.test.mjs`, `tests/echo/charges-carry.test.mjs`; the row in `docs/AI-DEVELOPMENT-COORDINATION.md`.
Only you run and commit the generated things: `node tests/echo/copy.mjs`, file lists, version stamp. Never edit M's files; ask M for a change.
Never touch: the staff app, the database, any other edge function.

## Day one, together with M (half a day at most)
Fix D 11.3: ticket, hooks of `rt_demons.js` and `rt_demon_boss.js`, `F.horde.ask` / `F.horde.call`, list of events. Commit it first as a small file of comments at the top of `rt_horde.js`. Afterwards change it only together.
M commits first, that same day: hidden entries of all kinds (D 9) and empty hooks, so that you can start.

## Order
0. **Timing and saved form.** Timing action for the test version only (D 12 step 0); `p.wicks` with `newWicks`, `showWicks`, `isWick`; old `deep` answers `old`; old-page and rollback tests. Not able to reach the real service? Give the lead the exact call to run, and go on with the **safe** column of `LOAD`.
1. **Horde rules** (D 4.1, 4.2, 4.5, 11.1, 11.2) with stand-in bodies in one arena; `F.wait` in `paused`; gifts wickblade, cinder, ring, drum, rime, hook. Then the first play test: D 12 (a). STOP here until the lead says it is fun.
2. Quiet part, doors, card window, spells, weapons, coats, drops, unions (D 2.3, 2.4, 3, 4.3, 4.4, 8). Pictures of the card window at 844x390 and 390x844 before the rest.
3. In week one already, as a trial: one dungeon plan with 3 m passages (walking, sight, lens). Report yes or no; if no, use the way out of D 2.2. Then all plans, map, restarts, time limits, pay, prizes, end screen (D 2, 7, 10).
4. Boss halls around M's hooks, endless with properties and curses, all 19 gifts, robots, balance.

## Traps that were found by reading the code
- `F.step` does nothing any more once `F.result` stands: so the last kill is `F.clear`, the win comes at the door line.
- The world steps before the fight: not calling `F.step` does not make you stand still.
- `createCombat` throws on an empty list; without `F.pack` the FIRST fallen imp wins the hall; `F.primary` stays a corpse between two clumps.
- `raw.max` on a later enemy means "helper". `statsOf` swaps spells that do not fit.
- `showDepths` goes to every page: do not put anything new in `p.depths`.
- `sent()` in `rt_carry.js` writes charges to `box.base`: the new shop has no `base`, `carry: false`.
- `secondary` hits skip all states; without it every hit can wake `react`. Use the `state` flag.
- `MAX_STEPS` stays 7200. The first picture is full at 79 scripts: `wicks.js` only with `await import`.
- Everything with `F.horde` off must stay equal to the last digit. Dice only from the seed, never `F.rand` for waves and drops.

## READY means
- Order 0 to 4 done, D 12 tests 1 to 7 green, all older tests green (one failing on a busy machine: run it again alone), copies made.
- A whole run from the door through 3 stages into endless and out, in the real page with buttons, both phone sizes, without an error in the console; also after closing and opening the page halfway, and with the line gone for a minute.
- Hunts, giants and the real character unchanged (test 6). Closing the page, circling, standing still give nothing (test 7).
- Replay with the worst gifts under 1000 ms in a fresh process; the real service timed, or clearly written that it is not.

## Hand over
Branch name, what works, measured times, results of the four robots, what you did NOT try (real phone, real service), and which numbers you changed from DESIGN.md and why.
