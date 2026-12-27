# A princess changes into who she really is (trial)
Trial film in the game's own engine. The live game loads nothing from here, and nothing under `web/` was changed for it.
- `stage.js` the stage for every princess: her own model in a plain grey gown, the fronts of light (arms, hair, top, skirt, shoes), dark shape with a bright edge, shape of light, pattern behind her, sweeps that hide a cut
- `things.js` roses, thorny stems, a ribbon, loose petals
- `elowen.js` ELOWEN: her pattern, colours, poses and list of shots. Another princess is another file like this one
- `film.cjs` pictures: `NODE_PATH=$(npm root -g) node art/sky/change/film.cjs <dir> --at 1.2,3.4` (or without `--at` every picture)

Sheet of the shots: `docs/style/change-elowen-sheet.webp`. Not made yet: her real wings (shots 10 to 12 show sparks in their place), sound, the clip. Not tried: a real phone.
