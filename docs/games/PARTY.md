# Party Plaza 派对广场: how to add a game

All games for four live at the plaza of the park (`web/sky/echo/party/`). The show round a game is ready: the wheel, the sentence with the game moving behind it, 3-2-1, scores, tune, last seconds, podium, "Again!", friends, computer players, somebody who leaves. A game is **two files** and one line in the list. Look at `rules/steamer.js` and `view_steamer.js`: together about 70 lines.

## What makes a game good here
One rule in one sentence. 20 to 40 seconds. One still camera with everybody in it. Everybody plays at the same time. Somebody gets bumped, robbed or surprised. The last seconds are wilder. Nobody is out for long. Never more than one way of touching.

## 1. The rules: `party/rules/<id>.js`
Pure: no picture, no clock, no `Math.random` (use `rnd(s)`), the same on every phone.

```js
export const secs = 30, hands = 'stick';            // 'stick' (thumb + one button) | 'drag' | 'tap'
export const start = (seed, n) => base(seed, n, secs, { d: [] });   // n is 2 to 4. Your own things beside the shared ones
export function step(s, I) {}                        // 30 times a second. I[i] = { x, y (-1..1, y down; drag: -3..3), h (held 0|1), tap (true once for every tap), c (what was picked, or -1) }
export function bot(s, i) { return { x, y, h, tap, c }; }   // a computer player: only from s, with mistakes; it may remember three numbers in s.b[i]
export const places = (pts, s) => [1, 2, 2, 4];      // only when the most points is not simply first
```
The state is plain data under **1500 characters** as text, the same shape from the first step to the last (a list may grow, a name may not appear later; short lower-case words only). Shared: `s.t` steps so far, `s.end`, `s.pts[i]`, `s.p[i]` = `{ x, z, vx, vz, a (way it looks), d (dashing), c (rest until the next), h (stunned) }`, `s.over = 1` when done. `kit.js` gives `walk`, `hold` (stay on the round floor), `crash` (bump each other), `emit(s, word, player, x, z)` (something happened: the picture and the sound hear it once), `left(s)`, `rnd`, `between`, `toward`, `nearest`.

One phone decides and says six times a second how it is; the others run the same rules on with their own thumb and are gently corrected. You do nothing for that, as long as the rules are pure and `s` holds everything.

## 2. The picture: `party/view_<id>.js`
```js
export const packs = ['party_steamer'], tune = 'steamer', demo = 7;   // models; the tune (sound.js: TUNES); seconds into the game where the moving picture begins
export function create(St, env) {
  St.put('pt_steamer', [[x, y, z, yaw, size]], { lo: env.low });      // what stands still
  const mark = St.crowd('pt_mark', 16, true);                         // many of one thing that move: clear(), add(x, y, z, yaw, size, roll, pitch), done()
  return {
    box: { x: 7, back: -6, front: 6.7, high: 2.4 }, tilt: 0.8,         // what must always be in the picture (metres); how steeply it looks down (radians). Upright it becomes at least 1.05, unless the view gives its own `tall: 0.7`
    draw(s, t, dt, act) {},                                            // every picture. t: the step with its fraction. act[i]: { x, y, z, yaw, s, anim, face, roll, pitch, on, ring, lift }, already standing where the rules say: change what you like
    on(word, i, x, z) {},                                              // what emit() said
    pick(x, y, s, cam) { return 3; },                                  // hands 'tap' only, when it matters where: a number 0..99 that comes back as I[i].c; null: that tap is nothing
    score(s) { return [..]; }, above: 2.5, stop() {},                  // optional: other numbers in the corners; how high "YOU" hangs
  };
}
```
`env`: `low`, `sound` (pop, gold, bonk, splat, boom, splash, whoosh, boing, roar, snore, tone, hiss), `voice(i, 'wee' | 'oh' | 'aah' | 'ha')`, `puff(x, y, z, colour, how many)`, `word(i, '+1')` (over a head), `shake()`, `wobble(i)`, `mine`, `seats`, `colours`, `act`, `calm`. St also has `clay(heap)`, `water(y)`, `root` (echo/games/stage.js). Everything you make with St is cleaned up for you; what you make yourself goes in `stop()`.
Figures can do: `cheer dance1 dance2 wave laugh sad sit`; faces: see FACES in people.js. Everybody is drawn 1.6 times as large as life: the body is about .7 wide.

## 3. The list
Put `on: 1` in your line of `party/list.js`. Then it has its gate, its place on the wheel, invitations, and all tests of `tests/sky/party.test.mjs`.

## Before you say it is ready
- `node --test tests/sky/party.test.mjs tests/sky/names.test.mjs`, and tests of your own for what is special in your rules.
- `node art/sky/files.mjs` when files came or went.
- Tier low: at most **90 draw calls and 130 000 triangles**. Play it at 844x390 and 390x844, in English and Chinese.
- No prize that is worth anything: crowns count for this party only. Nothing copied from an existing game.

## Computer players and people
- What `bot(s, i)` returns is done 0.2 to 0.4 s later (`slow` in match.js, state `s.u`): a computer player has eyes and thumbs like a person. Do not add a delay of your own.
- `slow` holds back x, y and tap, not `c` (which cloud, which tile): return the chosen `c` again every step until the tap is done.
- Also let somebody only wave the thumb about without looking: they must get something, never 0.
- Test your game with a person who sees everything 0.2 s late and plays sensibly: about 30 to 60 % of the games should be won against three computer players. Always the same trick (always stop at 60) must not win nearly always.
- The same points at the end? Export `places(pts, s)` from the rules (`fizz.js`, `pond.js`): 1 = first.
- Examples: a stick and a button `pond.js`, `fizz.js`, `steamer.js`; one tap `sleep.js`.
- After new or changed packs: `node art/sky/files.mjs`, or the old file stays in use.
- Every game is played in daylight, also at night (`light` in `show.js`); a view may return a `light` of its own. Afterwards the hour of the land is back.
- Picture Day: the button lights up (`now(s)` of the rules, `thumbs.now` in `hands.js`) for the last second and a half; pressing then jumps you into the picture from anywhere. The light never moves any more once the button is lit.

## What makes it funny (round three, 27-12-2026)
- **A big thing at the end.** The last ten seconds bring something everybody sees coming: the giant bun that makes flat whoever stands under it and not in the middle, the giant chicken that throws everybody over, the big lantern that costs two hearts, the high fire, the last train with one golden door. It must be announced, and it must still be possible to win with it.
- **Losing looks funny, not sad.** A hen on the head of who counted wrong, a bell, stars round a dizzy head, a wave after the train. Who comes last on the podium waves too.
- `env.kick(0.3 .. 1.5)`: the camera is hit. Small for something of your own, 1 and more only for the big moment. `env.shake()` kicks as well. Neither does anything for who wants less movement.
- **A finger that turns round** cannot be sent as a place: six times a second is too seldom to see which way it goes. Export `feel()` from the rules (`cups.js`): the phone measures the speed itself and only that goes over the line, as `x`.
- **A tap that must be exact** says when it was: `pick` gives `s.t % 100`, the rules count from there (`duck.js`), so a slow line costs nothing.
- `how: [English, Chinese]` in the list: what the finger does, when "drag anywhere" says too little.
- Models of the newest three: `art/sky/party_more.py`. It and `party.py` need `bpy` and the tools of the demon castle (`demon.py`, `demon2.py`, `demon3.py`, `demon_tex.py` from commit `df82c142`, not on main) in the same folder.

## Sounds
- `env.sound` is the instrument of your game (`party/fx.js`): `gold()` success, `pop(n)` a small one, `bonk()` a hit, `near()` nearly. The rest (`tone`, `hiss`, `boom`, `boing` ...) is the general set of `party/sound.js`. What happens to somebody else is softer by itself.
- A new game needs a line in `FX` (what it is made of) and one in `CLOSE` (when was it close for you: just safe, or just too late). A near miss is played by `show.js`; do not call it yourself.
- `tests/sky/tools/party-sounds.cjs` measures them: loudest point under 0.4, about -18 dB for a hit and -20 to -25 dB for the others. It cannot say whether they are pretty.

## Waiting for the stage
- A round begins only when everything on the stage has its paint (`here()` in `show.js`; `ready` of the stage). Put everything on the stage in the first frame, hidden things too: what comes later is not waited for.
- Testing? Never pin `Math.random` to one number for the whole page: three.js makes the ids of its textures with it, they become the same, and figures lose their clothes and turn black. Pin it only for the caller you mean.

## The tunes: how loud
All thirteen feel equally loud (within 0.3 dB, about -37 LUFS), on average 8 dB or more under the gold and the bump of every game, and 4 to 8 dB under its `pop`. They come and go softly, listen to the music switch only and follow it while you play. A new tune: run `tests/sky/tools/party-tunes.cjs` and put its correction in `EVEN` (`echo/party/sound.js`).

## The older games (park gates and fair), played through on 27-12-2026
By simulated touch in Chromium, low, 390x844 and 844x390, alone; the park games also with two pages (one upright, one sideways), Again included. Not on a real phone.

| Game | Verdict |
|---|---|
| Twin Friends (Whisper Arcade) | good |
| Lantern Four (Paper theatre) | mended: the result lay over the winning row after a second |
| Last Lantern (Bell Carriages) | good |
| Shell Dash, garden and Cinder | mended: with a friend it follows the shared clock (a slow phone drove in slow motion and kept a good time); the bar of the thumb lay over your own cart sideways |
| Bell Skip | mended: a tap counts at the moment of the finger; with friends the result says who won |
| Wake Circuit | mended: the bar of the thumb ran into Hold |
| All park games | mended: Again with a friend who still looks at the result never reached him; the result is sent more than once, so a lost word does not give two winners; the score stands on a dark plate |
| Fair: rings, lanterns, fish, noodles, buns, try-on | mended: no walking stick or jump button while you play, nobody asks "Want to play?" when you already do. For one person only, by design |

The clock (`echo/games/clock.js`): alone, the older games and the plaza count seconds on the wall, not pictures. A race still takes fixed steps of 1/60 s and catches up, at most 0.25 s a picture (15 steps; five would be too few under 12 pictures a second). Under 4 pictures a second a game does slow down.

### The rides (looked at by touch, 844x390 and 390x844, tier low)
All 14 seated rides of Disney Park and all 8 of the fair: get on, look round, the button for the view (three looks), turn the phone on the way, get off on firm ground. You cannot fall out of a ride. Good, but for these, now mended: "Walk" stayed under your thumb in a ride; from further off the lens went through the station roof when the coaster left; a friend sat in the air above the rails, because every phone runs its own rides. Now he has a real place on your screen: beside or behind you when you are in the same ride, else the nearest free one (`echo/fair_mates.js`), and in the park his vehicle goes where he is (`echo/park/mates.js`). In the fair a friend on the slow coaster is seen in a big train unless you ride the slow one yourself.

Also looked at the same way: Parcel Dash, the five shows, the seven halls and boards with the five coloured signs or lenses, the three walks. Mended: upright, the runner of Parcel Dash was cut off by the edge of the picture in the outer lanes; a walk never said that you had finished ("6 / 6 ✓").

Three in one ride (wheel, carousel, fast coaster, railway, cups, ropeworks, bell carriages): with you while there is room, else in the next one. In your own train a friend takes the row next to yours. In a chair or on a mount everybody has his own. Getting off in the fair puts you on the nearest firm ground where nobody stands or walks by (`freeGround` in `echo/fair_mates.js`).

Table tennis or volleyball while somebody else is on the swing or stands by: you see each other in the right place and the button to join is there. Not made: who looks on at table tennis sees the player ready with his bat, not the ball; and who looks on while one friend plays volleyball against the figures sees the match stand still at the serve (`beach/volley_net.js`: the words only go out when a second friend plays).

Friend leaving: tried in all the older games, on two pages.
