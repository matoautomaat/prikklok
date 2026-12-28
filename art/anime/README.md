# art/anime: our own drawing kit for anime films (canvas 2D in headless Chromium)
draw.js curves, hard shadows, tapered lines, waving locks | kit2.js more tools | back.js skies, clouds, far towers | fig.js a face with eyes, hair, crown, collar | shot1.js an example shot | run.mjs, shot.mjs draw pictures to files.
Measured rules that make it look like real anime:
- Every picture = layers: sky, far, middle, ground | figure: colour, shadow, line, rim | light layer on its own (screen) | dust | blur 8-12 px behind faces only.
- Camera moves on every frame; the drawing changes every 3rd frame (calm), every 2nd (feeling, action), every frame (buildings, flying, light lines). Shots 2.2 to 3.5 s, a size change at every cut, hard cuts. After every big shape 1 to 1.5 s still.
- Line 3 px outside, 2-2.8 px inside at 1080p, 5-6 px only in the extreme close-up; colour = 0.4 x local colour mixed 40 % with #1a1631. Never black. Open and tapered. Ice, light and magic have a LIGHT line.
- Skin: 2 tones + soft blush + rim; shadow = lit x (0.75, 0.68, 0.74); night light = colour x (0.62, 0.71, 0.93). Nose = one bright leaf shape and a short line. No line round the lips.
- Eye from below to above: grey-violet eye white (never white), iris dark above and light below with a hard border halfway, small upright pupil, light fan below, main highlight at 1 o'clock (20 % of the iris), small second dot, upper lash as ONE dark shape with 5-7 points. The lids cover part of the iris: calm eyes. Eyes open once in 5-9 drawings and hold; no standard blink.
- Handsome grown man: face longer and narrower than fig.js, clear jaw, eyes smaller and lower lids flatter, straight strong brows close to the eyes, longer nose, neck wide, shoulders wide, 7.5 to 8 heads tall.
- Hair: many thin locks, 5 tones, one torn light band across them, 6-10 single hairs; wave runs from root to tip, period 22 frames in wind, 54 calm.
- Glow only on the light layer: 0.5*exp(-d/22) + 0.2*exp(-d/60), d = px from the edge; light also falls on hands, cloth and ground beside it. Nearly white under 3 % of a dark picture.
- The hit happens in ONE drawing; the shadow comes first; near silence 0.6 to 1 s before it; the sound jumps in the same frame.
Work order: animatic with grey shapes and right times first, then the two hardest pictures (face, hands) at full size, then shot by shot.
