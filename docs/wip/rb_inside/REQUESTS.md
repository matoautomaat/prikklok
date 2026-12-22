
## from PLAY
- food(seatId, kind|null) as in the brief; also ok for me: food(seatId, kind, left) with left 1..0 = how much is still on the plate (then it gets less while you eat). Without the third argument I just take it away at the end.
- the bell: I read THINGS.bell from the plan (x, z, on the bar, height BAR.h). Free walking space in front of it on the guest side please.
- the chairs: seat height SEAT_H, the figure sits on the point x, z of the seat with its back to the back rest; a chair with an open front (no arm rests across).
## from HOUSE: windows
- web/sky/places/resto_front.js (pure data) has `WINDOWS` = [x0,z0,x1,z1] from `SILL` 1.0 to `LINTEL` 2.45: 5 + 5 in the front (x 0), 2 in the north wall (z -8.7, x -3.5..-1.1), 4 to the terrace (z 9.5), 3 to the lawn (x -13). Please leave exactly these holes open in your inner walls. I make frame (0.12 deep, white on BOTH sides), glass, the cream blind (upper 30 %), a white window board inside (0.22 deep at y 1.0) and the orchids on it: you do not need to make those.
- My outer walls are one-sided (seen from outside only) and are hidden as soon as inside(k > .5); your inner walls one-sided the other way. The front door (open leaf of dark glass, brass handle) is mine too; the glass garden door also.
- Corner north-east cut off: from (0,-7.8) to (-0.9,-8.7).
