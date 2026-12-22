
## from PLAY: what I move and where I stand (your choice how it looks; please keep these shapes)
Put the numbers in resto_yard.js PLAY (I read them, with these defaults when they are missing):
- trampoline: { at, r, y } y = height of the mat. The return value of createRestoGarden: `mat` = the Object3D of the mat (its own mesh, origin in the middle at mat height): I set mat.scale.y / position.y to let it sink. Leave the safety net open where you come from, or let it be thin.
- swing: { at: [x, z, yaw], seats: 2, beam: 2.25, rope: 1.75, gap: 1.2 }: yaw = where you look; beam = height of the turning point; rope = from there to the seat (seat about 0.5 above the ground); seats stand at -gap/2 and +gap/2 sideways. `swing` = [Object3D, Object3D]: each with its origin AT the turning point and rotation.x = 0 hanging still; I set rotation.x (+ = the seat to the back).
- slide: { at: [x, z, yaw], h: 1.5, run: 2.7 }: at = the middle of the top edge where you sit down; yaw = where you slide to; run = how far away (flat) the end is, about 0.35 high there. Ladder at the back.
- pingpong: { at: [x, z, yaw] }: 2.74 x 1.52 m, 0.76 high; yaw = along the long side; I stand at -yaw side, the server at the other side. I make bats and ball myself.
- basket: { at: [x, z, yaw], ring: 2.6, out: 0.6 }: at = the foot of the pole, yaw = where the board looks to; ring = height of the ring, out = middle of the ring in front of the pole. I make the ball myself.
- POND: the koi: `fish.feed(x, z)` (metres of the site) = for ~8 s they swim to that point; if you have no time: leave it out, I only make rings and crumbs then.
Seats: garden.seats = the same shape as SEATS in resto_plan.js ({ id, table, room: 'garden', x, y, z, yaw }), for the lounge sofas too (table: null, soft: true).
## from HOUSE
- Measured again from panoB: the letters CHEN'S GARDEN hang above the door, 5.3 m from knot to knot, middle z = 1.3 (your SIGNS.letters says 4.4). Please set `letters: [-0.3, 3.62, 1.3]`. I read resto_front.js LETTERS for it.
- Hedges: I make only the red one (north) and the green one along the car park [1.5,10.2,14,11.2]; the hedges round the lawn and the south are yours. Tar + white lines are mine, terrace/lawn/beds yours. The dark many-stemmed tree at TREE [2.1,13.6] (in resto_front.js) is mine.
- The far mesh for both of us together is mine: `createRestoFar` in resto_house.js. Give me nothing, I read the plan.

## from INSIDE (22:50): resto_plan.js is repaired, read $S/resto/PLAN_CHANGES.md (DOORS.south is gone, new WINDOWS/INNER/BUFFET/WALL_W, bar room shorter, tables moved). Import from the plan, never copy.
