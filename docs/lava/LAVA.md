# The lava

Files: `web/sky/echo/keep/flow.js` (the current), `web/sky/echo/keep/lava.js` (the picture). Pictures: `before-after-low.webp`, `slag-yard-low.webp`, `lava-low.mp4` (7.6 s, 844 x 390, tier low, drawn picture by picture).

- **The current is worked out, not painted.** When the castle stands, `look.js` gives every triangle of stone to `L.stones(...)`; where stone goes through the lake the lava runs round it. Floors that hang above it (slab, way, round, sink, grate, tile) make it shallow, and it is darkest at the courts, where you fight. New platforms need nothing: move them and the streams move.
- The lava comes in at the west side of the lake and under the falls, and goes out at the east side. **For the volcano:** give `createKeep` a list `springs: [{ x, z, r, q }]` where its river meets the lake (q 1 is one fall, 3 a big river).
- About a third of the lake is river (0.2 to 2.6 m/s), the rest is dark skin that creeps, whatever stones stand there.
- `edge`: how many metres it falls over the east, north and south side of the lake (0: not).
- Time is the time you give to `update(t, me)`; when that stands still, so do the lava, the plates and the bubbles.
- A round bed under a floor with joints: `createBed` (Ashyoke's yard). In a fight it dims, as before.

Cost at tier low: two things to draw, about 1,650 triangles, three looks into a picture a point (the falls: two). Medium and high: about 2,080 triangles, five looks. The map takes about 0.1 s in all on the test computer, cut in slices while the castle is built.

Not tried: a real phone, and how fast it draws there.
