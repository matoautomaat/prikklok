# STARS: dark night, starry sky, light in the dark (start 04:13 UTC)

## Files
- web/sky/stars.js (new): star catalogue, three figures, real moon phase, river of stars (shader text), createStars
- web/sky/look.js: hours, dark/eve, night of every isle, small light map, torch, sky air
- web/sky/nature.js: `dress` only: painted-in daylight goes out at night
- to do: web/sky/echo/night.js (hero lantern, halos, lamps on/off), world.js, main.js, texts.js, tests

## Log
- 04:24 look.js + stars.js + nature.js first version written, not yet seen
- 04:27 look.js: `lightOf(out, day, hour, share, wet)` is now a pure function (tests use it); jump in `lamp` at the end of noon found by the test and repaired
- 04:28 night.js, world.js (`burns(l)` = lit || eve, halo and ring darker/larger at night), nature.js (water mirrors stars, painted glow out at night, rain and seeds darker), fx.js (dust dark at night), texts.js (3 lines star.*)
- 04:29 tests: stars 8/8, world 16/16, wonders 5/5, life 11/11, resto 9/9
- 04:33 first pictures were of another folder (port 8171 is not mine). Own server now, port in the file `port`, pid in `server.pid`
- 04:41 waiting for the queue (15 waiting, two doors)

## Lines in main.js
1. draw(): `guard('night', o => o.update(dt));` behind `alive`
2. FILES: `['night', 'createNight']` at the end; 3. its extra `{ resto: () => parts.resto }`; 4. 'night' in the list that is cleaned up in close()
- 04:45 the sky worked out on the processor (skysim.py): river of stars redone twice (was grey and blotchy, core too pink), stars 1.5x larger
