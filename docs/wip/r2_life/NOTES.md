# LIFE, round two (the people in the restaurant: how they move)
Files: web/sky/echo/crowd.js (who does what), crowd_body.js (bodies, springs, hands, feet), crowd_things.js (things in hands), crowd_way.js (walking map), crowd_old.js (stand-in: the old figures, goes away with the new pack), tests/sky/crowd.test.mjs.
Tools in this folder: strip.cjs + stage.js (bare stage, film strips), real.cjs (film strips in the real game with a free camera), game.sh (pictures in the real game), row.py / rows.py (put pictures together), server.pid (my http server, port 8137).
State 00:28: first version runs in the real game: rooms, kitchen, bar. Old figures until crowd.pack has extras.people.
Found and repaired: walking speed overwrote the spring speeds (arms wild); alpha of the colour is "what it is made of" and fade.js used it as see-through (speckled skin): alpha 1 at the end of the shader.
