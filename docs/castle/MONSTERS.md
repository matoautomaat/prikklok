# The Demon Castle: the monsters

![In the game, tier low, 844 x 390](monsters.webp)

Who stands on a yard follows from its **level** (`web/sky/echo/rules/keep_groups.js`), so a yard that moves or is new gets a fitting group by itself. Every 90 seconds a yard draws again. They stand only on yards, never on a stone you have to jump to.

| yard | level | what is there to surprise you |
|---|---|---|
| dc1, dc2 | 9, 13 | more climb out of the lava, let themselves fall, or run out of an iron mouth |
| dc7, dc3, dc8, dc4 | 17 to 24 | the same, the Tallow Crawler, and the first statue that wakes |
| dc9, dc6, dc10 | 26 to 31 | the Cage Stilter with a crowd, two crawlers from the lava |
| dc5, dc11, dc12 | 35 to 45 | the Ash Halberdier as elite guard, statues, flyers from above |

- **At most 8 of a group, at most 6 on their feet at once.** Who comes later waits until there is room.
- **Who is on the way cannot hit you and cannot be hit**, and you see it first: the lava spits, a shadow grows on the floor, the iron goes up. They never land on top of you.
- **A guard** (dc3, dc11) stands alone for 5 seconds; then two or three helpers come (imps, a cantor, a kite or a crawler).
- **A statue** has no light, no life bar and no eyes. It wakes when you strike it, when nearly all others lie, or after 9 seconds.

## The three that live only here
| | how it moves | normal blow | red mark (at most two, with a pause) |
|---|---|---|---|
| **Tallow Crawler** 蜡爬魔 | a body of candle wax on four long arms, low and quick, comes out of the lava | rake | pounce (8 s), gob (12 s) |
| **Cage Stilter** 锁笼高跷魔 | thin, on two iron poles, its head a cage with a fire; far steps, turns slowly | stab | swing: a ring, safe right under it (9 s); burning drops (13 s) |
| **Ash Halberdier** 灰烬戟卫 | the heavy guard from the 3D workshop | thrust | hew (12 s), sweep (17 s) |

The rows are in `web/sky/combat/rt_castle.js`, the shapes in `art/sky/forge/made/`, the movement in `web/sky/echo/beasts/`. A **normal blow** has no mark and lands when you are in range. That is the shared rule of all ordinary monsters (`rt_plain.js`; `plain: true` in `BLOWS`). How hard it hits in a yard: `YARD.plain` in `rt_beat.js`.

## For who changes something
- Late arrivals: `web/sky/combat/rt_late.js` (rules, the service plays them again), `web/sky/combat/view_entry.js` (picture), `web/sky/echo/demon/dens.js` and `web/sky/echo/keep/pieces_den.js` (the iron mouth and the perch).
- A new yard needs a line in `WAYS` (`keep_groups.js`): which ways in there are, and on which side a door or perch stands. `tests/sky/castle_foes.test.mjs` says so when it is missing or in the way.
