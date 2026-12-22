# Changes in web/sky/places/resto_plan.js (INSIDE, 22:50). Outside of the house (HOUSE boxes, street door, garden door) is NOT changed.
Measured again from the 360 pictures (angles from two standpoints), so the order of things is now the real one:
- The entrance is [-4.2,-0.4,0,2.4]. Its ONLY inner way is DOORS.north (to the front room). `DOORS.south` is GONE: in reality there is a window there (INNER.hall). Route street door -> north door -> front room -> archN -> bar room -> stone opening -> veranda -> archS -> south room.
- The bar room ends at z -5.5 (was -8.5); archN is z -4.4..-1.3. West wall beside the bar at WALL_W = -10.3. BAR is z -4.4..-0.2 (same x). New DOORS.service beside the bar: servers come out there with food and get behind the bar there.
- NEW exports: WINDOWS (holes in the outer walls with bottom/top: HOUSE please use the same ones), INNER (glass and ledges you look through, not walk through), WALL_W, BUFFET (steel pans along the east wall under the hero, guests stand at x -5.6 looking east).
- TABLES moved (all seats checked: free of walls and of each other, all but the two seats at the wall end of b4 can be reached). New kind `round4` (diameter 1.2, 4 armchairs). Added s3 s4 v5; gone b5. 86 seats.
- THINGS: warrior, hero, buffet, wardrobe (= the carved lamp stand on the front-room side of archN), menutable (small round table with sweets), bell (on the bar, free floor on the guest side) moved.

## later (INSIDE)
- new: COOLERS [[x, z], ...] (brass wine coolers, out of the walkways). f4 now z -5.62, f5 z -7.6, wardrobe [-3.98, -4.52], warrior looks to yaw 2.3 (into the south room).
- the plan has 86 seats now (older lines may say 84).
