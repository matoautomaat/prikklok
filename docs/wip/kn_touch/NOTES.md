# TOUCH: notes

Goal: stroking an animal is the loveliest thing in the game. Come together, the hand really lies on the fur, the animal answers, then its own small wonder.

## Files
- `web/sky/echo/touch.js` the scene (see, come, offer, stroke, ask, wonder, up), the animal's answer, camera, sound
- `web/sky/echo/touch_skin.js` the way of the hand over the skin, worked out from the shape (also for new animals), and where to sit
- `web/sky/echo/touch_body.js` kneeling, planted feet, arm (exact two-bone reach), palm
- `web/sky/echo/touch_wonder.js` the small wonders per animal + rule for new ones
- `tests/sky/touch.test.mjs`

## Small hooks in files of others
- `people.js`: `extra?.body?.(c, dt)` after the motion update
- `beasts.js` tick: `if (this.touch) mood = this.touch(M, dt, mood) || mood`
- `beasts/_acts.js`: `STROKE`
- `beasts/_skin.js`: uniform `ebHand` (the fur gives way)
- `main.js`: `pet()` rewritten + the `TOUCH` object; in step() steering goes to `parts.touch`; `touch` in the stuck, dispose, FILES and needs-beasts lists; two guards (`update` after rise, `late` after beasts); look() gives 'pet' for a wild one that trusts you; `pet` in the test handle `__sky`

## How to run
- measure: `TOUCH=probe [ONLY=a,b] [WHERE=1] node tests/sky/touch.test.mjs`
- film strips: `PORT=8931 node strip.cjs "hour=0.4" "name|species|stage|temper|hearts|t1,t2,..."` (through slot_low.sh), sheets in `shots/`

## Done
- 04:30 whole scene runs in node for 13 species, both stages, both sides
- 04:42 found: the way of the hand ran back in the hollow of the neck, so "outward" flipped and the hand went into the body. Loops cut out, outward taken from the skin's own normals

## Restarted 08:23 by the second TOUCH maker

## State 09:00: finished, in the game
Tests 6 of 6. Hand on the skin in 96 % of 470 measured pictures (2 cm), not inside it in 97 %, both 93 %.
Whole way of a player seen (path.cjs): button, stroke, wonder, a heart more, thumb held goes on, push ends it and you walk on.

## Open, for who goes on
- villagers walk between camera and animal now and then (asked PEOPLE in REQUESTS.md)
- the scene stands at 134-143 calls in the camp, 129-135 without stroking: limit is 120 (not from here)
- never seen in the game: Bo and Xin, a sleeping animal, a wild one, the great wonders, sound; the new five kinds (their wonders stand ready)
- the restaurant cat (alive.js) still has its own simple way

## Log
- 08:40 strips of four animals looked at in the real game: contact is good. Repaired: camera now across from both (T.cam), eyelids open or shut, thicker brush lines, upright animals dance instead of rolling over, wonders of kwaki and the five new kinds in LIST, things made ready at the start (wonders.build() in play)
- strip.cjs waits until the animal and the wonders are drawn (look.isWaiting), otherwise they are invisible in the pictures
- 08:36 second look (6 animals) good; path.cjs = the whole way of a player with the real button and the thumb; jobs4.txt = the other animals (sheet with mk.py)
- 08:43 tests 6 of 6 green (new: upright ones dance). Waiting in the queue for jobs4 (run3.log) and path.cjs (path.log)
- 08:49 all animals looked at by day: good. Still to see: night (jobs5, run4.log), path.log
- 08:50 night looked at: good. Only path.cjs still to see
- 08:56 path.cjs: real button, stroke, lights, heart 1 -> 2, thumb held goes on, push ends it. main.js: your own friend beside you goes before 'Zwaaien' (the wave at people hid the stroke button). Last run checks that and walking on with the same thumb
- 09:06 the young one looks a little above the grass in path pictures: measured 0.000 above the floor, on flat lawn. Tried following the floor in touch.js; it repaired nothing that could be shown, so taken out again. OPEN: never tested on a real slope; the grass is drawn, the floor is not, look at that first
- jobs6/jobs7 with /*slope*/: the spot in strip.cjs is wrong (black picture), do not use
