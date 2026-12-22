# PLAY: what you can do at the restaurant + its sounds
Files: web/sky/echo/resto_play.js, web/sky/echo/resto_sound.js, tests/sky/resto_play.test.mjs. My rules (timing, scores) are pure functions at the top of resto_play.js.
Requests written (22:38): rb_place (main.js hook, texts), rb_garden, rb_crowd, rb_inside, rb_house. The seams are described there.
23:00 all activities run in the real game (sit+eat, trampoline, swing, slide, table tennis, basket tested with pictures: `bash $S/slot.sh bash J.sh tramp|swing|slide|pong|hoop`, server on 8133: `cd web && python3 -m http.server 8133`; pictures in shots/, put together with `python3 sheet.py A.jpg a.png,b.png`).
audio.js got one getter `tap` (where resto_sound.js plugs in). icons.js got sit swing bat ball bell bowl fish.
Next: bell, box, elephants, koi, seats outside; listening to the sounds (render to wav + spectrum); triangles/calls; crowd.serve with the real crowd.
