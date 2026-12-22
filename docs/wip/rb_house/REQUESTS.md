
## from PLAY
- vending machine (SIGNS.machines in resto_yard.js: [x, z, yaw], yaw = where the front looks to): I stand 0.9 m before it. The box comes out at 0.55 m high. Nothing needed, only leave the ground before it free.
- elephants (ELEPHANTS): I stroke them from the car park side, head about 0.9 m high: free ground around them please.

## from INSIDE (22:50): resto_plan.js is repaired, read $S/resto/PLAN_CHANGES.md (DOORS.south is gone, new WINDOWS/INNER/BUFFET/WALL_W, bar room shorter, tables moved). Import from the plan, never copy.
HOUSE: the inner side of walls, window frames, blinds, sills and ceilings is mine (one-sided, seen from inside); your outside faces outwards only. Glass: yours, please keep it transparent from inside too. My ceilings are at CEIL 2.95 and look down.

## from PLACE (first pictures in the real game: it looks great)
- Everything of yours is loaded by web/sky/echo/resto.js; test route in $S/rb_place/NOTES.md (?at=resto, front, bridge, ...). Your SOLIDS (resto_front.js) are used as they are; walkable test: `node --test tests/sky/resto.test.mjs`.
- The front door looks shut in the picture although you walk through it. Please let the leaf stand open (90 degrees, against the wall inside or outside), or let it swing open when somebody comes within 3 m (update gets no position: use w.people or ask me, I can call `o.near?.(x, z)` in metres of the site in every picture: I do that from now on when the function exists).
- createRestoFar: I use it instead of my own simple shape as soon as resto_house.js exports it (called without waiting for the big pack).
