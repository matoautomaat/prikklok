# A princess changes into who she really is: the workshop
The films themselves are part of the game: the stage for every princess is `web/sky/echo/change/`, her own shots lie with her story (Elowen: `web/sky/echo/rose/film1_shots.js`). Here is only what makes pictures and sound of them.
- `web/sky/echo/change/stage.js` her own model in a plain grey gown, the fronts of light (arms, hair, top, skirt, shoes), dark shape with a bright edge, shape of light, pattern behind her, sweeps that hide a cut. It borrows the graphics card and the paints of the game; its light is always the same
- `things.js` roses, thorny stems, a ribbon, loose petals, vines and rings of light, a mane of loose hair (`S.cut` hides her own hair under it), a drop of water. `wings.js` the wings of the game on her chest, sparks gather along their real rim. `face.js` eyes, brows, nose and mouth drawn sharp for a very close shot
- `page.html` the film alone, without the game (`?day=1` works out the light again: `window.DAY`, the numbers of `DAY` in stage.js)
- `film.cjs` pictures: `NODE_PATH=$(npm root -g) node art/sky/change/film.cjs <dir> --at 1.2,3.4` (or without `--at` every picture; `--from` and `--to` in seconds, best on a cut)
- `sound.py` the sound: own notes and tones, with a few of the game's cleared recordings: `python3 art/sky/change/sound.py el.wav`; in the game it is `web/sky/assets/change/elowen.mp3` (112 kbit/s)
- The method, the numbers per shot and the traps: `docs/style/change-method.md`. In the game: `play.html?place=haunt&rose=film1`

Film: `docs/style/change-elowen.mp4` (32.9 s, 1280x592, with sound), stills `docs/style/change-elowen-sheet.webp`. At most 36.1k triangles (the hair shot). Not tried: a real phone.
