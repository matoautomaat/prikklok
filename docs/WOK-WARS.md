# WOK WARS: The Great Kitchen Escape

A party race in the browser, inside Prikklok at `#wok`. Tiny chefs escape from a giant kitchen
through six connected zones: pantry, conveyor, steamers, sauce river, freezer, dragon gate.
Solo against computer chefs, time trial with a ghost, a daily kitchen, or up to 8 colleagues live.

It has **nothing to do with working hours**: it reads only your first name and avatar, and writes
nothing to the database. Coins, clothes and best times stay on the device (`localStorage`).

## Files (`web/wok`)
| file | does |
|---|---|
| `main.js` | ties everything together: menu, races, podium, playing together |
| `course.js` | builds the kitchen from one number (the seed); same seed = same kitchen on every phone |
| `sim.js` | the rules, 60 steps a second, no graphics; computer chefs live here too |
| `world.js`, `chefs.js`, `fx.js`, `assets.js` | the picture (three.js) |
| `ui.js`, `wok.css`, `input.js`, `texts.js` | screens, controls, all texts in Dutch and Chinese (the rest of Prikklok keeps its four languages) |
| `net.js` | rooms and live play over Supabase Realtime (broadcast + presence, no tables) |
| `audio.js` | all sound and music, made in code, no sound files |
| `profile.js` | coins, wardrobe, best times on this device |

Moving things are a function of the race time only, so phones never need to send them.
The host's phone decides who picks up an ingredient and who is hit; if the host leaves, another phone takes over.

## Models
Made in Blender by script: `art/wok/kitchen.py` and `art/wok/chef.py` write `.glb` files (not in git),
`art/wok/pack.py in.glb out.pack` rounds and gzips them into `web/wok/assets/`.
To open a model in Blender: run the script, then File → Import → glTF.

## Speed
Three pictures: high, medium, low (Settings, or automatic). Automatic starts at medium on a phone, high on
a computer, and steps down when frames take longer than 27 ms. Props are only drawn when in view and
large enough to see, and far ones use the lighter `_lo` model.

## Tests
`node --test tests/wok/*.test.mjs` checks the courses, the rules and the network code (with a pretend Realtime server).
