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
- **One running speed**, and three buttons at most. Mild puts you back where you last stood.
- **Light by default** (see Speed).

It has **nothing to do with working hours**: it reads only your first name and avatar, and writes
nothing to the database. Coins, clothes and best times stay on the device (`localStorage`).

## Files (`web/wok`)
| file | does |
|---|---|
| `main.js` | ties everything together: menu, races, podium, playing together |
| `course.js` | builds the route from one number (the seed); same seed = same mountain on every phone |
| `mountain.js` | the scenery below and around the route: ridge, stream, trees, temple, clouds |
| `sim.js` | the rules, 60 steps a second, no graphics; computer chefs live here too |
| `world.js`, `chefs.js`, `fx.js`, `assets.js` | the picture (three.js) |
| `ui.js`, `wok.css`, `input.js`, `texts.js` | screens, controls, all texts in Dutch and Chinese (the rest of Prikklok keeps its four languages) |
| `net.js` | rooms and live play over Supabase Realtime (broadcast + presence, no tables) |
| `audio.js` | all sound and music, made in code, no sound files |
| `profile.js` | coins, wardrobe, best times on this device |

Moving things are a function of the race time only, so phones never need to send them.
The host's phone decides who picks up an ingredient and who is hit; if the host leaves, another phone takes over.

## Models
Made in Blender by script: `art/wok/kitchen.py`, `art/wok/mountain.py` and `art/wok/chef.py` write `.glb` files (not in git),
`art/wok/pack.py in.glb out.pack` rounds and gzips them into `web/wok/assets/`.
To open a model in Blender: run the script, then File → Import → glTF.

## Speed
Three pictures: high, medium, low (Settings, or automatic). Automatic starts at low on a phone and medium on
a computer; both use simple shading (`lite`). High has the full materials, glow and large shadows, and is only for
who chooses it. When frames take longer than 21 ms the game first draws fewer pixels, then goes to low.
Props are only drawn when in view and large enough to see; far ones use the lighter `_lo` model, far chefs a
coarser body. All materials are prepared before the race starts, so nothing stutters at first sight.

## Tests
`node --test tests/wok/*.test.mjs` checks the courses, the rules and the network code (with a pretend Realtime server).
