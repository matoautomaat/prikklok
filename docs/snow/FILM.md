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

## The stage (V3: on the sea)
The film brings its own stage and light and does not ask the land for anything. While a picture is drawn everything of the land is hidden (`draw` in film.js) and is back right after it; so her places (z 31, shore at z 30) are film places only and move no story spot.
`film_sea.js` = dark bay, snowy shore, the feathers (one shape for all: in her hands, under her feet, the two wings, the crest of the wave), the wave that becomes the gate, its doors. `film_props.js` = lamps, frost on the rail and light on the floor of the terrace (81 to 83.4) and lamps and leaves of ice round the feet of the highest terrace (86.4 to 90.6): four strokes, film only. `film_light.js` = three rows of light: night, dawn, sunrise (`stageOf`), and for near shots her own soft key from beside the lens (`FACE`).
The palace keeps its own clock (GROW in cues.js); `WARP` in film.js says which second of the palace belongs to which second of the film. At T 92.45 (film 104.45) in a short dark the stage goes and the real bay is there.

## Shots (seconds of the scene)
0-9 shore, sea, moon | 9-20 her face | 20-33.5 she walks along the sea | 33.5-41 a feather of light in her hands | 41-46.9 she shows it to Tuantuan | 46.9-49.5 her hand on the snow, a quarter second nothing, at 48 the ring, ice over the water | 49.5-50.4 wind | 50.4-55 from above: two wings | 55-58 over the feathers | 58-60.4 the wave becomes the gate | 60.4-62.4 heart | 62.4-64.4 one turn, rags to feathers | 64.4-65.6 her eyes open | 65.6-72 the stair carries both, golden doors | 72-74.4 near | 74.4-77.6 foot of frozen waves, side towers, pillars one by one | 77.6-81 walls, roofs, the tower | 81-83.4 Tuantuan on the terrace, windows light | 83.4-86.4 first sun | 86.4-88.6 both, highest terrace | 88.6-90.6 her face | 90.6 title and story.

## The end (film_end.js)
The film (108 s) is longer than the song (96 s). At 90.9 the scene stands still for 12 s while air and lens go on (`HOLD`, `sceneOf`): title 90-94.9, three lines of story to 103.9, then the last seconds of the scene (Tuantuan on the slide, morning, the player). `film.pose(F)` takes seconds of the film; shots, HER, HIM and cues are seconds of the scene.
Sounds the song does not have are made there too, without a file: the palace breaking out of the sea at 77.95, wind from 94, bells from 96.2. `tests/sky/snow/sound.cjs` writes song and sounds as one wav for the recorder.

## Her light
The lamp of the game is orange. During the film the shade of the painted people is brighter (`moonlit`, their `skTint`, given back at the end) and the lamp only gives a little warmth. `tests/sky/snow/faces.cjs` = twelve angles of her face. She cannot smile: the face is painted, only lids and mouth move.

## Tested
`tests/sky/snow_film.test.mjs` (12 tests, the last in Chromium), `snow_song` (10), `snow_castle` (10), `snow_people` (16): passed on 27-12 after joining c31d5699. Budget, own stills: low at most 31 calls / 103k triangles, medium 39 / 127k while the stage is there; the last seconds in the real land 62 / 153k on low.
Seen as stills, 844x390 and 390x844. Not tried: a real phone, the film started by the quest itself, `K.still` seen, sounds by ear. The recording docs/ice/film_v3.mp4 was made on 27-12 from the code of 8cf8c877, with her final face (1d14775f) and the ice colour 44593d06. Known: from 9 to 14 s the white tip of one loose piece shows against the inside of the hood, right of her face; it does not follow the bones of her hair (24 to 27), so TUCK in people.js does not reach it.

**Less movement (27-12).** The lens stands still in every shot, and they walk on. In five shots that led her or him out of the picture; those have a still place of their own (`CALM` in film.js): the walk along the shore (20), her hand on the shore, upright only (46.9), over the feathers (55), the stair (65.6), the terrace (81). `snow_film.test.mjs` keeps the walkers in the picture. Seen at 844x390 and 390x844; the normal film is unchanged.
