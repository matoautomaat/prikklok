# The film of the snow quest: how it is made, what is asked

`web/sky/echo/snow/film.js` (shots, places, light, words, clock), `moves.js` (her 20 gestures and the score of them), `fx.js` (the air: one call of points, one of feathers), `cues.js` (stub of the shared text; F owns it).
Everything is a function of T: `film.pose(T)`. Stand-ins for castle, snowman, cover and song: `tests/sky/snow/stubs.js`.

```sh
python3 -m http.server 8093 -d web &
export NODE_PATH=$(npm root -g)
node tests/sky/snow/sheet.cjs out.jpg [--tier medium] [--tall] [--at 48,49.5]      # contact sheet
node tests/sky/snow/record.cjs out.mp4 [--song song.wav] [--jobs 4]                 # the whole film, 1280x720, 30 a second, words on, buttons off
```

## Please (files that are not E's)
1. **The ice hill of "Two Sisters"** (`echo/rules/tales.js`, `at: [-46, -36.4]`, r 5.2, h 4.4) stands inside the castle: local (8, 6.6), through the right gate tower and the stair. The story, its three turning lights and the castle need another place, or the hill goes for as long as the palace stands.
2. **The golden tree** at (-58, -14) in `places/skerry.js` stands 3 m before the lens in shot 5 and covers the eruption. In the test pictures it is moved to (-74, -2).
3. **K.night**: during the film nobody else may set the hour (`main.js` sets it from time to time).
4. While the film is on, `w.look.torch` is hers (a warm light between her and the lens); it is given back at the end.

## Other than in the brief
- Shot 2: she walks beside the stair to local (-6, 18.9) and stays with her face to us; the look point stays nearer to her.
- Shot 4: lower and farther, eye (.3, 1.1, 26) to (.7, 1.45, 24), fov 42 to 39: with 32 the two towers were outside the picture. She stands at z 18.4, turns to each tower and calls it with the hand on our side, then faces us for the eight columns.
- Shot 6: the half circle runs inward and ends 4.4 m from the middle: the end point of the brief lies against a column.
- Shot 7: the eye rises along with the disc until 63.6, else one sees only its underside. At 66 she is under the edge of the roof for about .7 s and then comes out.
- Shot 11: comes down over the basalt (local 6, 35), not past it.

## Tested
`tests/sky/snow_film.test.mjs` (8 tests, the last one in Chromium): no holes, 21 beats of the hands within .1 s (springs included), every growth is called, the lens outside the (grey) ice, disc and both figures together, `pose(T)` the same from 0, from 96 and played, skip at 1, 40, 50, 95.
Not tried: a real phone, the running game (conductor, `K.night`, replay), `K.still` seen, real castle, figures and song.
