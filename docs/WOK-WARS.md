# WOK WARS

A party race in the browser, inside Prikklok at `#wok`. Tiny chefs climb a mountain over giant food,
and the first through the gate on the summit wins. Solo against computer chefs, time trial with a
ghost, a mountain of the day, or up to 8 colleagues live.

## What the owner asked after playing it (22-12-2026)
"Not easy to navigate, too many pop ups, too fast, controls too big, camera too buggy", "it should be
reach the mountain top, not run in circles", "too laggy". So, please keep it this way:
- **One straight climb**, always towards `-z` and never down, the summit in sight from the start.
- **The camera never moves by itself**: no turning, no shaking, no zooming, no bobbing with a jump.
- **Nothing pops up during a race.** First race only: small words next to the buttons.
- **One running speed** (7 m/s, chili 10), and three buttons at most. Mild puts a person who plays alone back where they last stood.
- **Nothing in front of the camera**: `cull()` in `world.js` leaves out what hangs or stands between you and it.
- **Light by default** (see Speed).

Later that day: "more challenging, more realistic visual, higher quality", and "it can be faster". Hence the photo
materials, the new chefs and obstacles, the faster running, and two or three stars for a good time.

It has **nothing to do with working hours**: it reads only your first name and avatar, and writes
nothing to the database. Coins, clothes and best times stay on the device (`localStorage`).

## Files (`web/wok`)
| file | does |
|---|---|
| `main.js` | ties everything together: menu, races, podium, playing together |
| `course.js` | builds the route from one number (the seed); same seed = same mountain on every phone |
| `mountain.js` | the shapes around the route: ridge, stream, trees, temple, clouds |
| `nature.js` | sky, light, ground, water and leaves: the shaders that lay the photos over those shapes. `light()` is the cheap ground for phones and laptops |
| `route.js` | the shapes you walk on; `bake()` draws only the stretch in view |
| `dangers.js` | everything that hits you, and how it warns you |
| `device.js` | measures how strong the graphics are, and keeps the race smooth |
| `sim.js` | the rules, 60 steps a second, no graphics; computer chefs live here too |
| `world.js`, `chefs.js`, `fx.js`, `assets.js` | the picture (three.js) |
| `ui.js`, `wok.css`, `input.js`, `texts.js` | screens, controls, all texts in Dutch and Chinese (the rest of Prikklok keeps its four languages) |
| `net.js` | rooms and live play over Supabase Realtime (broadcast + presence, no tables) |
| `audio.js` | all sound and music, made in code, no sound files |
| `profile.js` | coins, wardrobe, best times on this device |

Moving things are a function of the race time only, so phones never need to send them.
The host's phone decides who picks up an ingredient and who is hit; if the host leaves, another phone takes over.

## Models
Made in Blender by script: `art/wok/kitchen.py`, `mountain.py`, `chef.py` and `dangers.py` write `.glb` files (not in git),
`art/wok/pack.py in.glb out.pack` rounds and gzips them into `web/wok/assets/`.
To open a model in Blender: run the script, then File → Import → glTF.
The materials come from photo scans that are free for any use (CC0): `materials.py`, `nature.py` and `props_tex.py` turn
them into the pictures in `web/wok/assets`; every source is listed in `art/wok/sources-*.md`.

## Speed
Three pictures: high, medium, low (Settings, or automatic). Automatic measures the graphics once (`device.js`, again after two
weeks). Medium and low use simple shading (`lite`), the cheap ground, and only the photos they need; high has everything.
When a race is not smooth twice in a row the game first draws fewer pixels, then takes the simpler picture; when it is
smooth for a long time the pixels come back. Props are only drawn when in view and large enough to see, far ones use the
lighter `_lo` model. Surfaces that are dear to colour (ground, water, sky) are drawn last, so what is hidden costs nothing.
All materials are prepared before the race starts, so nothing stutters at first sight.

## Difficulty
| | course | computer chefs need (weak / middle / strong) |
|---|---|---|
| Mild | about 430 m | 111 / 95 / 85 s |
| Pittig | about 487 m | 134 / 117 / 102 s |
| Hels | about 494 m | 161 / 133 / 108 s |

To make it harder or easier: `TEMPO` and the `lv(a, b, c)` values in `course.js`. Stars: `PACE` in `profile.js`.
Computer chefs follow how well you do (`form` in `profile.js`). When the course or the speed changes, raise `ROUTE` in
`profile.js` and the ghost version in `main.js`, so old times are not compared with new ones, and the topic names in `net.js`.

## Tests
`node --test tests/wok/*.test.mjs` checks the courses, the rules and the network code (with a pretend Realtime server).
