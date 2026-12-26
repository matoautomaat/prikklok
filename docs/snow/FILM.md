# The film of the snow quest: how it is made, what is asked

`web/sky/echo/snow/film.js` (shots, places, light, words, clock), `film_end.js` (title, story, sounds), `moves.js` (her 20 gestures and the score of them), `fx.js` (the air: one call of points, one of feathers), `cues.js` (F owns it; lines and mouth are measured from the recording).
Everything is a function of T: `film.pose(T)`. The test page (`tests/sky/snow/stubs.js`) puts the real palace, snowman and rags in it; the real snow yard too; only the song is a stand-in.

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

4. (done by D) The round opening of the terrace is free; big pieces light only at the edge that grows.
5. The ribbons and the ice have shaders of their own: draw one hidden picture of the film before it starts (`film.pose(13)` behind the veil), or the first ribbons are missing for some pictures.

## The air (fx.js)
Ribbons of light run from her hands to the edge that grows, snowflakes are carried along in them; light stays behind her moving fingers and snow falls out of it; the growing edge glitters; every sung word is a breath in the cold; after 83.4 sparks fall slowly round the whole palace. Points: 760 low, 1300 above that (the brief said 420/700: more was asked). 3 calls. The height of the palace is read from `castle.part('finial').box`, the times from cues.js.

## Shots now (seconds of the scene)
0-12 round the player to her face (large at 7.6), the palm, the light that runs | 12-22.8 the stair | 22.8-26 the great sweep, its wind takes her hood off | 26-30.6 low beside her, the ice climbs | 30.6-36 all of it, the lens goes in | 36-43.2 gates and columns | 43.2-48 **near: she sings**, eyes shut in the silence | 48-51 the eruption behind her | 51-54 wide | 54-57 high in the hall, the floor opens under her feet | 57-62 round her and to **her face** | 62-66 the moon lifts them | 66-72 the roofs fold out, through the round opening | 72-75.4 the feather | 75.4-80.3 **the dress**: she turns one way, the lens the other, light runs down the cloth | 80.3-83.2 **near** | 83.2-96 one take: out and out, lamp after lamp, the whole palace, down to you.

## The end (film_end.js)
The film (108 s) is longer than the song (96 s). At 90.9 the scene stands still for 12 s while air and lens go on (`HOLD`, `sceneOf`): title 90-94.9, three lines of story to 103.9, then the last seconds of the scene (Tuantuan on the slide, morning, the player). `film.pose(F)` takes seconds of the film; shots, HER, HIM and cues are seconds of the scene.
Sounds the song does not have are made there too, without a file: ice at 49.5, wind from 94, bells from 96.2. `tests/sky/snow/sound.cjs` writes song and sounds as one wav for the recorder.

## Her light
The lamp of the game is orange. During the film the shade of the painted people is brighter (`moonlit`, their `skTint`, given back at the end) and the lamp only gives a little warmth. `tests/sky/snow/faces.cjs` = twelve angles of her face. She cannot smile: the face is painted, only lids and mouth move.

## Other than in the brief
- Shot 4 is lower and wider (fov 42 to 39): with 32 both towers fell outside. She turns to each tower and calls it with the hand on our side, then faces us for the columns.
- 48-51: she faces us, not her back; the back view comes with the wide shot at 51.
- Shot 6: the half circle runs inward and ends 4.4 m from the middle: the end point of the brief lies against a column.
- 66: the lens is above the roof, not beside it, else she is hidden for .7 s. **For the castle: the opening in the terrace must stay free (r 3) and nothing may hang above it before T 69.**

## Tested
`tests/sky/snow_film.test.mjs` (8 tests, the last one in Chromium, all passed on 26-12 with the painted palace): no holes, 21 beats of the hands within .1 s (springs included), every growth is called, the lens outside the (grey) ice, disc and both figures together, `pose(T)` the same from 0, from 96 and played, skip at 1, 40, 50, 95.
Not tried: a real phone, the running game (conductor, `K.night`, replay), `K.still` seen; the made sounds heard on a phone.
Real in the test page now: the palace with its ice, Eira's rags, Tuantuan. He runs on the film's own 1/60 s clock with his habits off; his little list of acts is `HIS` in film.js. `SNOW_CUES=file.js` gives sheet and recorder another cues.js.
