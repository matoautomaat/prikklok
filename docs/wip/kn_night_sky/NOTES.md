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
- 08:23 successor went on after the usage limit; machine restarted, new server on the same port
- 08:27 what the pictures of 05:16 showed: grove, facade of the restaurant and the hero under a lamp burnt out. look.js: all lamp light is now collected in `glim` and pressed softly together in the dark (max 0.92); night.js: halos of floating lanterns, name and windows smaller. Next: look at grove, front, terrace (wait 9 s, the restaurant loads), battle, indoors, wedge at the top left of the sky picture; stars a little brighter
- 08:30 found: straight edges in the night sky = the far glow of the moon stopped at a right angle to it (look.js, fades out now). Halos (night.js) screen instead of add, so they never burn out. Waiting for pictures d_* (job.json, probe.js, log_d.txt)
- 08:36 world.js: ball of light of the lanterns screens too
- 08:45 still waiting for a door of the queue (since 08:31)
- 08:54 all of tests/sky green except three of others: duel 6 (meet), play 16 (profile: head/face/back of WARDROBE, test not brought up to date), sound 7 (ui_no asked by duel_ui.js)
- 08:58 seen on phone size: grove, camp, milky way, wild animal at night, good; halos in the grove smaller again. Running: job2.json -> shots/e_*.png (log_e.txt): moon, dusk steps, far, rain, falls, battle at night
- 09:05 seen: battle at night somewhat dark (torch to the middle of the fight), big waterfall shines white at night, grove still milky (halos close to the lens fade out). Doing these three, then done
- 09:04 done: light above the field in a fight (night.js, main.js extra duel), beacon column dimmer at night (lights.js), halos fade near the lens; tests stars 10. Last look running: job3.json -> shots/f_*.png, log_f.txt
- 09:07 STOPPED, finished. Last pictures: c1.jpg (sky, front, terrace), d1.jpg (milky way, camp, animal), e1.jpg (dusk step by step, day, far, falls), f1.jpg (grove, falls, front, fight). Open: panes of the restaurant dark, not measured on a real phone, storm/mist not looked at again after the last changes, low and high tier not looked at.
