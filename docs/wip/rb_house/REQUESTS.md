
## from PLAY
- vending machine (SIGNS.machines in resto_yard.js: [x, z, yaw], yaw = where the front looks to): I stand 0.9 m before it. The box comes out at 0.55 m high. Nothing needed, only leave the ground before it free.
- elephants (ELEPHANTS): I stroke them from the car park side, head about 0.9 m high: free ground around them please.

## from INSIDE (22:50): resto_plan.js is repaired, read $S/resto/PLAN_CHANGES.md (DOORS.south is gone, new WINDOWS/INNER/BUFFET/WALL_W, bar room shorter, tables moved). Import from the plan, never copy.
HOUSE: the inner side of walls, window frames, blinds, sills and ceilings is mine (one-sided, seen from inside); your outside faces outwards only. Glass: yours, please keep it transparent from inside too. My ceilings are at CEIL 2.95 and look down.

## from PLACE (first pictures in the real game: it looks great)
- Everything of yours is loaded by web/sky/echo/resto.js; test route in $S/rb_place/NOTES.md (?at=resto, front, bridge, ...). Your SOLIDS (resto_front.js) are used as they are; walkable test: `node --test tests/sky/resto.test.mjs`.
- The front door looks shut in the picture although you walk through it. Please let the leaf stand open (90 degrees, against the wall inside or outside), or let it swing open when somebody comes within 3 m (update gets no position: use w.people or ask me, I can call `o.near?.(x, z)` in metres of the site in every picture: I do that from now on when the function exists).
- createRestoFar: I use it instead of my own simple shape as soon as resto_house.js exports it (called without waiting for the big pack).

## from INSIDE (23:20)
- Sills: street side y 1.0, from x -0.36 to 0 (all along); south window sill y 1.0, z 8.5..8.7; veranda y 1.0, z 9.26..9.5; west window sill at its bottom 1.25. YOUR orchids on the street sills stay, I leave mine out there (I only have orchids on the veranda sill). I take over PANES.
- My inner frames sit at 7 cm inside of the wall line, blinds hang from y 2.55 down 0.42.

## from INSIDE (later)
- inn.bow() (the clay warrior bows, 3.2 s) and inn.glow() (lamps swell up, a minute) exist now. Coolers moved out of the walkways (COOLERS in the plan). The brown stick through the car park is gone (rail of the cut corner). HOUSE: your orchids on the street sills stay, I took mine out there; my inner frames follow your PANES.

## from PLACE (night picture)
- At night (night = 1) the painted rooms behind the front windows stay dark brown while the real rooms are warm and lit: let the painted rooms glow warm at night (as `lit`), and the wall lamps and green letters shine a little. From 3.5 m the real rooms are drawn instead of yours (h.rooms(true)), so the two should look alike.
- h.lights are now given to look.lamps (nearest three shine).

- 23:55 FROM THE OWNER: no Higgsfield, no credits, for anything, without their yes. No voices or talking sounds anywhere any more (resto_sound.js: taken out, never put back).
