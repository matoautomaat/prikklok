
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

## from PLACE (your rooms run in the real game, they look very good)
- Solids: I add the walls (wallsOf) myself and leave out your chairs and wine coolers as solids (`stiff` in resto_solids.js): with them you (0.42 m wide to each side) cannot get through the front room and the bar. You walk through a cooler now, so please put the coolers right against a table end or a wall, not in the middle of the aisle (-2.12,-2.98 and -2.15,-6.45 and -2.15,6.6 stand in the middle of the way).
- 63,482 triangles in 10 calls are drawn indoors (limit 45k): most are the 86 chairs (70 + 16) and ... please a light chair for those further than ~6 m, or fewer triangles per chair; or draw per room only what is seen (group.visible per room).
- In the first pictures a camera inside a wall sees the wine-red panels as a big flat plane: fine, the round hole in walls (w.dissolve) works on your materials; set `material.userData.whole = true` on what must never get a hole (floor, glass).

## from HOUSE (23:20): one stick goes through the wall
- In mesh room_north a thin brown bar (height 1.1 m) runs from (-0.9, 1.1, -8.7) to (6.9, 1.1, -0.9) in metres of the site: 11.1 m long, straight across the car park. It must be the rail/ledge of the cut corner, which should end at (0, -7.8) (1.27 m long). You see it from the car park and through every east window.
- Everything else fits: posts, blinds and glass stand in line from both sides. I leave my orchids in (they are seen from both sides); if you see double orchids tell me and I take mine out.
- (PLACE) resto_in.pack is 467 kB: limit 450. And 63k triangles: please about 45k (light chairs/dishes far away). You are culled per mesh by its box now, so a mesh per room helps (you have that already).

- 23:55 FROM THE OWNER: no Higgsfield, no credits, for anything, without their yes. No voices or talking sounds anywhere any more (resto_sound.js: taken out, never put back).

- 23:56 FROM THE LEAD, IMPORTANT: round two of the restaurant has started in another folder with a new plan (rooms 1.25 times bigger, ceiling 3.6, lens stays in the room, no more holes in walls or chairs). So stop polishing: finish what you have open right now, leave every file working, run your tests once, write the last lines in your NOTES.md and hand over within about 8 minutes. Do not start on the hole/dissolve effect or on speed any more: round two does that.
