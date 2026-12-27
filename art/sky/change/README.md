# A princess changes into who she really is (trial)
Trial film in the game's own engine. The live game loads nothing from here, and nothing under `web/` was changed for it.
- `stage.js` the stage for every princess: her own model in a plain grey gown, the fronts of light (arms, hair, top, skirt, shoes), dark shape with a bright edge, shape of light, pattern behind her, sweeps that hide a cut
- `things.js` roses, thorny stems, a ribbon, loose petals, vines and rings of light, a mane of loose hair (one long wave behind her; `S.cut` hides her own hair under it), the cloth of light in a pair of wings
- `wings.js` the wings of the game (`web/sky/wings`) on her chest
- `face.js` eyes, brows, nose and mouth drawn sharp for a very close shot (the game's own face is a small picture)
- The method, the numbers per shot and the traps: `docs/style/change-method.md`
- `elowen.js` ELOWEN: her pattern, colours, poses and list of shots. Another princess is another file like this one
- `film.cjs` pictures: `NODE_PATH=$(npm root -g) node art/sky/change/film.cjs <dir> --at 1.2,3.4` (or without `--at` every picture; `--from` and `--to` in seconds, best on a cut)
- `sound.py` the sound: own notes and tones, with a few of the game's cleared recordings: `python3 art/sky/change/sound.py el.wav`

The film: `docs/style/change-elowen.mp4` (32.9 s, 1280x592, with sound); sheet of the shots: `docs/style/change-elowen-sheet.webp`. The wings are the real ones of the game (`wings.js`), sparks gather along their real rim. Weight: at most 36.1k triangles, on tier low 35.3k at the moments tried (both in the hair shot). Not tried: a real phone.
