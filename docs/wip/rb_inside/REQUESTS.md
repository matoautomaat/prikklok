
## from PLAY
- food(seatId, kind|null) as in the brief; also ok for me: food(seatId, kind, left) with left 1..0 = how much is still on the plate (then it gets less while you eat). Without the third argument I just take it away at the end.
- the bell: I read THINGS.bell from the plan (x, z, on the bar, height BAR.h). Free walking space in front of it on the guest side please.
- the chairs: seat height SEAT_H, the figure sits on the point x, z of the seat with its back to the back rest; a chair with an open front (no arm rests across).
## from HOUSE: windows (23:05, replaces the older text)
- I use your WINDOWS now. The division into panes stands in web/sky/places/resto_front.js: `PANES` = { eastN: [[x0,z0,x1,z1], ...], ... } (north part 2|2|1, south part 2|2|1, narrow bars .10, wide posts .28). Please take the same panes for your inner frames, so posts seen from both sides stand in one line. Glass (all windows + door leaves) is mine, transparent from both sides.
- I make only what you see from OUTSIDE (faces outwards): frame, post, blind (upper .44), orchids on your sill (cards seen from both sides, at x -.24, on y 1.0: tell me if your sill is at another height or if you have orchids yourself, then I leave mine out).
- Front door leaf (dark glass, brass handle) and garden door leaf: mine, open, seen from both sides.
- (lead, 23:00, seen in the game: show/r1_front.png, r1_bar.png) The cream chairs look crumpled: hard creases, broken highlights. They are the most seen thing indoors: make them smooth, rounded, upholstered (soft normals, seat cushion, arms with a clean edge, dark tapered legs), still light in triangles. The brass wine cooler is a plain yellow goblet: give it the real form (bucket with two handles on a decorated stand, brass sheen). The dark red marble floor is good; lift the light in the bar room a little.
## from ALIVE
When all five porcelain spoons are found alive.js calls, if they exist, `inn.bow()` (the clay warrior bows once, slowly, about 3 s) and `inn.glow()` (the ceiling lamps swell up and stay warm for about a minute). Both optional: without them there is only my own light and gong at THINGS.warrior.
