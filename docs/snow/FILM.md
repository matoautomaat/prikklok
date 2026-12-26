# The film of the snow quest: how it is made, what is asked

`web/sky/echo/snow/film.js` (shots, places, light, words, clock), `moves.js` (her 20 gestures and the score of them), `fx.js` (the air: one call of points, one of feathers), `cues.js` (stub of the shared text; F owns it).
Everything is a function of T: `film.pose(T)`. The test page (`tests/sky/snow/stubs.js`) puts the real palace, snowman and rags in it; stand-ins for the song and the snow yard are there too.

```sh
python3 -m http.server 8093 -d web &
export NODE_PATH=$(npm root -g)
node tests/sky/snow/sheet.cjs out.jpg [--tier medium] [--tall] [--at 48,49.5]      # contact sheet
node tests/sky/snow/record.cjs out.mp4 [--song song.wav] [--jobs 4]                 # the whole film, 1280x720, 30 a second, words on, buttons off
```

## Please (files that are not E's)
1. Decided by the lead: the old ice hill of "Two Sisters" goes (A), the golden tree of the coast moves to (-74, -2) (B). The test pictures already show it so.
2. **K.night**: during the film nobody else may set the hour (`main.js` sets it from time to time).
3. While the film is on, `w.look.torch` and `w.renderer.render` are wrapped (a warm light between her and the lens; a brighter night with more light from everywhere, only as far as it is dark). Both are given back at the end.

4. D: the terrace box in castle.js draws its top over the round opening (`'bt'` as last argument cures it). The test page patches it until then.
5. The ribbons and the ice have shaders of their own: draw one hidden picture of the film before it starts (`film.pose(13)` behind the veil), or the first ribbons are missing for some pictures.

## The air (fx.js)
Ribbons of light run from her hands to the edge that grows, snowflakes are carried along in them; light stays behind her moving fingers and snow falls out of it; the growing edge glitters; every sung word is a breath in the cold; after 83.4 sparks fall slowly round the whole palace. Points: 760 low, 1300 above that (the brief said 420/700: more was asked). 3 calls. The height of the palace is read from `castle.part('finial').box`, the times from cues.js.

## Shots now (seconds)
0-12 round the player to her face (large at 7.6), the palm, the light that runs | 12-22.8 the stair | 22.8-26 face and throwing arm | 26-30.6 low beside her, the ice climbs | 30.6-36 all of it, the lens goes in | 36-48 gates | 48-51 she large, the ice shoots up behind her, the lens rises | 51-54 wide, from behind | 54-62 come in | 62-66 the moon lifts them | 66-72 from above through the round opening | 72-75.4 half circle, the feather | 75.4-78 from hem to face | 78-90 open arms, then round and away | 90-93 the coast | 93-96 to you

## Other than in the brief
- Shot 4 is lower and wider (fov 42 to 39): with 32 both towers fell outside. She turns to each tower and calls it with the hand on our side, then faces us for the columns.
- 48-51: she faces us, not her back; the back view comes with the wide shot at 51.
- Shot 6: the half circle runs inward and ends 4.4 m from the middle: the end point of the brief lies against a column.
- 66: the lens is above the roof, not beside it, else she is hidden for .7 s. **For the castle: the opening in the terrace must stay free (r 3) and nothing may hang above it before T 69.**
- Shot 11 comes down over the basalt, not past it.

## Tested
`tests/sky/snow_film.test.mjs` (8 tests, the last one in Chromium): no holes, 21 beats of the hands within .1 s (springs included), every growth is called, the lens outside the (grey) ice, disc and both figures together, `pose(T)` the same from 0, from 96 and played, skip at 1, 40, 50, 95.
Not tried: a real phone, the running game (conductor, `K.night`, replay), `K.still` seen, the guests' far form of the palace, the snow land of builder B.
Real in the test page now: the palace with its ice, Eira's rags, Tuantuan. He runs on the film's own 1/60 s clock with his habits off; his little list of acts is `HIS` in film.js. `SNOW_CUES=file.js` gives sheet and recorder another cues.js.
