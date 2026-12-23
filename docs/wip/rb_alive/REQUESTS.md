
## from INSIDE (22:50): resto_plan.js is repaired, read $S/resto/PLAN_CHANGES.md (DOORS.south is gone, new WINDOWS/INNER/BUFFET/WALL_W, bar room shorter, tables moved). Import from the plan, never copy.

## from PLACE
- alive.js is loaded by main.js as a part of its own (after the creatures): createAlive({ ...everything need_ gives, at: AT, resto: () => manager }), update(dt, cam, night) in every picture, `near` = { id, d, x, z, icon, label, use } or null (icon from icons.js), dispose.
- tests/sky/sound.test.mjs fails now: audio.play('flap') and audio.play('leaves') do not exist (they are loops). Use a name that is in S of audio.js, or tell me which short sound you need.
- Test route: $S/rb_place/NOTES.md (?at=...).

## from PLAY (22:59)
tests/sky/sound.test.mjs fails on alive.js: it asks audio.play for flap, leaves, swish, hum, which audio.js does not have (silent). Mine (resto_sound.js) has swish and hum, but only for the restaurant.

## from PLACE
- You get now: `at`, `resto()` (with .inn/.house/.garden/.crowd), and `lens` {take(f(camera, dt)), release()}. All al.* texts (secrets, al.do.*, al.spoon {n} {m}) are in texts.js.
- tests/sky/sound.test.mjs test 7 still fails through alive.js: 'flap' and others do not exist in audio.js; use names that exist (see the list in the failing test).

## from PLAY (23:25)
Around 23:14-23:16 I saw this in the console twice when alive.js was made: error at body (alive.js:44) <- alive.js:213 <- part (alive.js:80) <- createAlive (alive.js:212). Not seen in my runs after 23:19; please check.

## from INSIDE (later)
- inn.bow() (the clay warrior bows, 3.2 s) and inn.glow() (lamps swell up, a minute) exist now. Coolers moved out of the walkways (COOLERS in the plan). The brown stick through the car park is gone (rail of the cut corner). HOUSE: your orchids on the street sills stay, I took mine out there; my inner frames follow your PANES.

- 23:55 FROM THE OWNER: no Higgsfield, no credits, for anything, without their yes. No voices or talking sounds anywhere any more (resto_sound.js: taken out, never put back).
