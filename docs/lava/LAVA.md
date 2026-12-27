# The lava

Files: `web/sky/echo/keep/flow.js` (the current), `web/sky/echo/keep/lava.js` (the picture). Pictures: `before-after-low.webp`, `slag-yard-before-after-low.webp`, `red-areas-low.webp`, `volcano-low.webp`, `lava-low.mp4` (7.4 s: river, lake, fall; 844 x 390, tier low, drawn picture by picture).

- **The current is worked out, not painted.** When the castle stands, `look.js` gives every triangle of stone to `L.stones(...)`; where stone goes through the lake the lava runs round it. Floors that hang above it (slab, way, round, sink, grate, tile) make it shallow, and it is darkest at the courts, where you fight. New platforms need nothing: move them and the streams move.
- The lava comes in at the west side of the lake, at the `springs: [{ x, z, r, q }]` and under the falls, and goes out at the east side. It is hottest where it comes in.
- **The volcano:** one river, in the same mesh as the lake, faster where it is steep. Its line `RIVER` in `demon/scenery.js` is made by `python3 art/sky/lava_river.py`, which lays it on the rock of `dk_volcano`; run it again when that rock or `VOLCANO` changes, and move `SPRING` along. Over the ledge it parts in three tongues round the rock and they find each other again; along its sides it has dark crust that fades into the rock. Of the fire in the pack only what stands in the crater is drawn (`crater` in `keep/look.js`): the still `dk_river` and the cold side arm are left out. After the lip the tongues cool: orange to red, with flecks of dark crust that ride along. Where they land there is a glow and slow warm smoke (`LANDS` in `scenery.js`), 15 points inside the fountain's own draw, so no extra draw.
- About a third of the lake is river (0.2 to 2.6 m/s), the rest is dark skin that creeps, whatever stones stand there.
- `edge`: how many metres it falls over the east, north and south side of the lake (0: not).
- Time is the time you give to `update(t, me)`; when that stands still, so do the lava, the plates and the bubbles.
- A round bed under a floor with joints: `createBed` (Ashyoke's yard). In a fight it dims, as before.

Cost at tier low: two things to draw, about 1,550 to 2,300 triangles with the river, three looks into a picture a point (falls and river: two). Medium and high: up to about 2,700 triangles, five looks. The map takes about 0.1 s in all on the test computer, cut in slices while the castle is built.

Not tried: a real phone, and how fast it draws there.

## Ashyoke's Slag Yard

`web/sky/echo/peak_yard_art.js` makes the stone (`stoneOf(low)`) and the lines of the streams (`STREAMS`); `createBed(look, { x, y, z, r, rivers })` in `keep/lava.js` makes the lava. Only the picture: where you stand and what stops you is still `YARD` in `places/peak.js`, and the cage with its eight shields stays where it was.
- The floor is broken slabs with channels from a hair to about half a metre wide. A trough runs behind them along the rim. Two streams come out of the wall into it; at four lips it spills over the edge, gets wider and breaks into drops.
- The light of the lava on the rock is painted into the corners of the stone, so it costs nothing. It does not go down when the lava does.
- In a fight the lava goes down to 30 %.
- A fifth number in a line of a stream says how far it is torn into drops: 0 whole, 1 almost gone.

Red attack areas next to lava (`red-areas-low.webp`, real fights at a fixed clock, tier low): seen in the yard and in the courts of the first two demon lords. The area is even, dark red with a light edge; lava is uneven, orange and yellow, and has no edge. Nothing of the attack areas was changed. Seen: a sweep and a run. Not seen: lava that Ashyoke throws himself, the last two courts.
