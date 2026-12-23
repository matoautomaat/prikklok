# WAY: own way to make animals + kwaki (04:03 start)
- [04:15] read everything. `meshoptimizer` was missing in $S/blend: added with `uv pip install --python $S/blend/bin/python --no-deps meshoptimizer` (kit.py needs it).
- art/sky/beasts/_raw.py = the kit (soft masses as a distance field -> surface -> Blender unwrap -> painted per dot in 3D). art/sky/beasts/kwaki.py = first animal, uses it.
- run: cd art/sky/beasts; EI_RAW=$S/kn_way/raw EI_OUT=$S/kn_way/out bash $S/slot_low.sh $S/blend/bin/python kwaki.py look   (pictures with grid) ; without look = the pack
- next: kwaki young, then grown, then species.js / moves.js / <id>.js / tests, then SHARED.md
- [04:24] kit works, both forms look right; pack 171 kB written once; species.js / moves.js / music.js / wild.js have kwaki; rules copied to supabase/functions/echo/rules (node tests/echo/copy.mjs); tests/echo/rules.test.mjs counts freely (24 pass). SHARED.md has the how-to.
- busy: rebuild with solid inside for the skin weights, kinder eyes; then sheet.cjs, then play in the game on 390x844, near pictures.
- the SERVER (Edge Function echo) must be deployed again before kwaki can live in the real accounts (not by us).
