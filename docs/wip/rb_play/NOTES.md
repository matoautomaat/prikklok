# PLAY notes (done)
Files: web/sky/echo/resto_play.js (what you can do; rules at the top are pure and tested), web/sky/echo/resto_sound.js (all sounds, own piece), tests/sky/resto_play.test.mjs (9 tests), +1 getter `tap` in web/sky/audio.js, +7 icons in web/sky/icons.js (sit swing bat ball bell bowl fish). Texts: rb_place/TEXTS.md (taken over by PLACE).
Hooks in main.js/resto.js: done by PLACE (hands, update, pose, near, stop, view).
Uses: inn.food / inn.seats, garden.seats / swings[i].set / mat(depth) / fish.feed, crowd.serve / hold / taken / rival / swing / greet, plan.THINGS.bell, yard.PLAY / POND / SIGNS.machines / ELEPHANTS. Whatever is missing is left out or drawn simply by myself.
Tried in the real game with pictures: sit + eat (inside, terrace, sofa), trampoline, swing + jump off, slide, table tennis, basket, bell, elephant, koi, box.
Tests: `bash $S/slot.sh bash J.sh tramp|swing|slide|pong|hoop|bell|koi|in|ter|snd` (server on 8133: `cd web && python3 -m http.server 8133`), pictures in shots/, `node hear.mjs wav` makes every sound outside the browser, `node tune.mjs` checks the strings.
Lesson: noise filter must be the always-stable kind (hiss), the first one blew up above 4 kHz and silenced the graph with NaN.
Also `bash K.sh a|b|c|d` (jump off the swing + baskets, a whole match, walking off, everything thrown away at 216 m and made again). Landscape + evening + Chinese: W=844 HH=390 HOUR=0.85 MORE="&lang=zh" before `bash $S/slot.sh`.
Open: nobody has listened to the sounds yet (only measured: level, pitch, no NaN); not tried on a real phone.
