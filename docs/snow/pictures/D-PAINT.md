# Palace of ice, outside: painted

Pictures, all tier low: `d_front_evening_low.jpg`, `d_front_night_low.jpg` (made before the lamp halos and the light in the gate), and `d_far_melt_low.jpg` (evening left, night right: from the beach; the light far form from the coast; melting at 60 %, made before the halos were put in their right place).

| measured | low: all calls / triangles | medium |
|---|---|---|
| film, T 96 | 58 / 116k | 79 / 194k |
| at the gate | 54 / 106k (before the halos) | 79 / 185k |
| from the beach | 63 / 126k | 86 / 206k |
| from behind and above | 73 / 146k | 96 / 226k |
| from the coast, far form | 60 / 89k | not measured |

The palace: outside 42.3k triangles and 9 calls on low (7 of ice, halos, light in the gate). Far form 3.2k and 2 calls.
From behind it is above the aim of 130k on low, below the limit of 220k.
Computer without graphics card, evening and night, no real phone. Speed was not measured.

Files: `castle.js` outside, `castle_inside.js` inside (another builder), `castle_kit.js` paint and shapes for both, `ice.js` material, `halo.js` lights in the air, `far.js` far form, `castle_plan.js` heights and solids.

## With the inside joined (f857b229)

`d_joined_low.jpg`: front, hall, sky terrace, noon and night. `d_melt_low.jpg`: melting at 15, 45, 62, 76, 88 and 93 %.
`seen.js` leaves out triangles that look away from the camera, once the palace stands. Low, everything together: gate 56 calls / 97k (box of 8 m), beach 62 / 114k, hall 53 / 108k, sky terrace 66 / 123k (box of 8 m), film T 96 59 / 124k, from behind 72 / 134k (aim 130k; about 104k of it is the world around it).
Medium not measured again after the join. Melting was looked at in still pictures, not as it runs.

## With the newer inside (31e17ff9)

`d_inside_film.jpg`: left low by noon, right medium at night: hall, great lamp, spiral, sky terrace, slide; then the film at T 58, 64, 66.6 and 70. The plants through the hall floor are the old land of this test page.

| calls / triangles, everything together | low | medium |
|---|---|---|
| hall | 53 / 104k | 77 / 182k |
| spiral | 49 / 98k | 73 / 176k |
| sky terrace | 66 / 120k | 92 / 200k |
| gate | 56 / 95k | 80 / 173k |
| from behind | 71 / 134k | 97 / 213k |
| film T 66 / T 70 | 124k / 132k | 203k / 210k |

On medium the test page once reloaded itself after eleven pictures; the cause is not known, two pictures were made again in a new page.

## The ice, 26-12, second colour
`d_ice_colour_low.jpg`: before (top left), after (top right), evening light (below). One change in `ice.js`: thick ice is dark blue inside with light clouds in it, thin ice and every edge is nearly white, the evening sky lies pink on the thin parts, the windows are amber. Same draws, same triangles, same number of texture reads. The palace from far away uses the same material and follows. Seen on low (day, evening, growing at T 58, hall, far) and on medium (day). Not tried: a real phone, the speed.
