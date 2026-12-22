# ALIVE - notes (final of this round)
- art/sky/alive.py -> assets/alive.pack (68 kB, 25 shapes) + alive.webp (217 kB, 1536x1024) + alive_s.webp (119 kB, 960x640). Run with the blend python (~20 s). The animals: distance field -> skin -> decimate -> own unwrap -> coat painted per dot.
- web/sky/places/life.js: where everything is (YARD in site metres, WORLD in world metres), SECRETS, SOLIDS. Move things here.
- web/sky/echo/alive.js: createAlive(). 2 draw calls: BatchedMesh 'alive' (pose texture, one hinge per point, channels 0-3 turn, 4-7 slide) and 'alive:flat' (shadows, prints, glow, rings, telescope mask).
- 11 secrets, told as al.<id>; spoons one by one al.sp0..4. After the five spoons the warrior bows each time you come to him.
- Tests: tests/sky/alive.test.mjs. Browser: run.sh <query> <shots.js> <out>, one.sh (T1/T2 = all secrets by the game's own logic). New meshes are invisible (layers.mask 0) until look.js has compiled them: wait for a.batch.layers.mask.
- Not checked: a real phone, sound by ear, zh texts on screen, the bow of the warrior by eye.
