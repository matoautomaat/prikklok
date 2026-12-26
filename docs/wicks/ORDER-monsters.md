# WORK ORDER M: monsters, halls, picture and sound of THE HUNDRED WICKS
Read first: `AGENTS.md`, then DESIGN.md (sections are named here as D 5.3). Where they differ, DESIGN.md counts; where the code and DESIGN.md differ, the code is right: say so.
Own branch, own small commits, never on `main`, nothing live. Another builder (R) makes rules and flow at the same time. Do not wait for R: work in a fixed test hall without a run.
Everything original: no shapes, names, sounds or pictures from existing games. Frightening by dark, eyes, size and silence. No blood, no torn bodies. No paid generating service.

## Your files (R never edits these)
New: `web/sky/combat/rt_demons.js`, `rt_demon_boss.js`, `view_wicks.js`, `sound_wicks.js`; `web/sky/echo/wicks/hall.js`, `light.js`, `drops.js`; `web/sky/echo/beasts/<id>.js` and `web/sky/assets/beasts/<id>.pack` for the ids of D 9; `art/sky/beasts/wick_*.py`; `tests/sky/demons*.test.mjs`.
Changed: `web/sky/echo/rules/giants.js` (`DEMON_KINDS`), `web/sky/echo/rules/species.js` (one line of hidden entries), `web/sky/echo/beasts.js` (16 spare bodies, simple motion for far ones), `web/sky/combat/view_numbers.js` (x10, 4.2k, at most 8).
Never edit `rules.js`, `rt_hits.js`, `rt_brain.js`, `rt_threats.js`, `integration.js`, `interface.js`: ask R for a hook. Do not commit generated copies, file lists or the version stamp: R does.

## Day one, together with R (half a day at most)
Fix D 11.3 (ticket, hooks, events). The same day you commit: hidden entries of all 14 ids with their few body numbers, and empty `rt_demons.js` / `rt_demon_boss.js` with the agreed functions. R cannot start without them.

## Order
1. **Imp first**: rules (one bite), body A in horde form with walk, blow, hit, fall; round shadows in one mesh; numbers; wax pop. Ready before R's first play test. If the body takes longer: rules and stand-in first, body after.
2. One hall with light (D 8): dark floor, eyes in the dark, candles that go out, shape behind the windows, glowing puddle for newcomers, chest, doors with signs, light columns with shape and sound.
3. Blister Wick, Hollow Cantor, Slaghorn; pictures of the six first gifts.
4. **Old Knell** complete with 2 phases (D 6.3), body C; then Bronze Toller from the same body. From here a stage can be played.
5. Gravelamp, Purse Gremlin, elites Smouldering, Domed, Tolling. Look of the dungeon hall (after R's trial has said yes or no).
6. Ozmarel phases 1 and 2 (body D), then Vhorrak phases 1 and 2 (body E). Pictures of all 19 gifts and 4 unions, music layers, remaining sounds.
Bodies are the slowest work: never let a missing body stop rules. If one boss body is late, tell the lead early; the way out is in D 12, for one boss at most.

## Traps that were found by reading the code
- `beasts.load` and `make` throw on an unknown id; `createBody` silently turns an unknown kind into another animal: so the hidden entry comes before anything else.
- Demons in `SPECIES` would walk in the wild and stand in the monster book. Only `Object.defineProperty` on `BY_ID`.
- `giants.js` and `species.js` load with the first picture, which is full at 79 scripts: no new import there, few bytes. Attacks and tables stay in `rt_demons.js`.
- The open moment (x1.5) exists only for the giants outside: write your own in `rt_demon_boss.js` through the hook `worth`.
- All states and dice live in the fight, never in the picture. Dice only `F.rand` inside a fight; no `Math.random`, no clock. Use the exact math of `rt_exact.js` in rule files.
- Warnings lie over feet, wax and own fire. Blows that need a dodge at least .95 s apart. Tell never under .5 s.
- Imps must be silent until they turn: no giggle.

## READY means
- 7 kinds, 3 elite properties and 3 bosses of release 1 as in D 5.3, 5.4, 6, with their own bodies, actions, tells and sounds.
- Every signature has a safe place within walking distance from 1000 places; no two dodge blows closer than .95 s; phase borders cannot be skipped; no NaN (D 12 tests 5 and 8).
- 12 horde bodies + a hall + effects within 120 draw calls and 220 000 triangles on low and medium; 45 pictures a second on a middle phone, or clearly written that no phone was tried.
- Pictures at 844x390 and 390x844 of: a crowd, each kind alone, each elite, each boss in each phase, each signature with its safe places. The red warnings are the brightest thing in every one.
- Older animals and giants look and move as before; all older tests green.

## Check with R at the end of every step
Same recording gives the same end with your kinds in it; time of a replay with your dearest boss under 1000 ms in a fresh process.

## Hand over
Branch name, what works, size of every pack, counted calls and triangles, what you did NOT try, and which numbers you changed from DESIGN.md and why.
