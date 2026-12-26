# BUILDER E: FILM

This text and the git repository are all you need. Sections 0-2 are the same for all six builders; your own part is section E, after them. Read all of it before you begin.

## 0. WHAT WE MAKE (the same for all six builders)

"Wolkentuin / Echo Isles" (云上花园) is a small 3D browser game: three.js r188, vanilla JavaScript modules, no build step, phone first. Lands lie on the backs of flying lion turtles.
This job is one big quest with an in-game film at its end:

1. **Hints.** The frost side of Ebbstone Coast (land `skerry`) is empty. Somebody in rags hangs in a cage above the bull giant, Warlord Ashyoke (land `peak`, his place is the Slag Yard, level 38), and hums.
2. **The cage.** She sits there before, during and after his fight. When he falls he drops an ice key and seven old ox shields come down on chains. Take the key, jump up, open the cage.
3. **"Please, take me home."** She does not know her own name any more. You press "Follow me". She follows for eight minutes of play and describes her home; you work out which land it is. When the time is over she walks home by herself. Nothing is ever lost.
4. **At home** there is only snow. "Please, I need my little one." Her living snowman, Tuantuan 团团, got lost in the Whispering Woods (land `isles`, area `grove`). You follow his traces and find him. He follows you, or rolls home by himself.
5. She and the snowman may be found **in any order**.
6. **Both home.** One button: "Let her sing". A film of 96 seconds in the game itself: she sings (Chinese, English beneath) and pulls a palace of ice out of the earth with her hands. At the top she remembers who she is: Eira 霜澜. The rags leave as feathers. The dress under them is her normal dress.
7. The castle is real for **one real day**: stairs, hall, gallery, spiral, roof, an ice slide down. Then it melts and the quest can be done again.

**What makes it ours.** A Chinese winter palace (moon gate, upturned eaves, cracked-ice-and-plum lattice, lotus lamps, moon pavilion) that breaks out of the ground as raw blue glacier. A home built with others watching. A theme: *remembering who you are*. A gourd-shaped snowman with a rice bowl for a hat.
**Everything is original.** No character, dress, building, dance, melody, sentence or name from any existing film, game or song. Do not search for one as an example, do not name one in code, comments or commits. In particular do not make: a cloak thrown into the wind; a foot stamped on the ground to make a star-shaped floor; a six-pointed star floor; running up a stair while it grows in front of her; letting her hair down; a dress that grows up her body; slamming doors; a snowman of three balls with a carrot and twigs; a song about letting go, being alone, or fearing her own power.

---------------------------------------------------------------------------------------------------
## 1. RULES

**Repository and branches.** `github.com/matoautomaat/prikklok`. It is **public**: no names of staff, no keys, no photos, no private notes, nothing that was sent to you privately.
- Read first: `AGENTS.md`, `docs/AI-DEVELOPMENT-COORDINATION.md`, `docs/style/STYLE-GUIDE.md`.
- Base: `origin/claude/release-47b`, commit `a5470570`. All line numbers here are of that commit; if a line moved, search the quoted name. (Do not start from `claude/release-47`: that is another line of work.)
- Your branch: `claude/w-snow-a` … `claude/w-snow-f`. Integration: `claude/w-snow`, only builder A pushes there. Never push to `main`: it goes live to everybody within a minute. No force push, no reset of other people's work, never a bare `git stash`.
- Paths without a root below are under `web/sky/`.

**Never.** No paid or credit service, no generated pictures, models or music from outside. No change to Eira's present figure: `assets/tales_eira.pack`, `tales_eira.webp`, `tales_eira_s.webp`, her lines in `echo/tales/looks.js` and her paint stay byte for byte. No pet or snowman ever fights. No word in another language than English and Chinese. No client trust: the service decides the key, progress and reward. Nothing of the staff app (`web/app.js`, `index.html`, …) and nothing in the live database. No deploy.

**Style.** Painterly toon: big calm shapes, soft edges, warm light against cool shade, a dark outline only on medium and high. It must look made by the same hand as the rest of the coast. Take pictures and look at them; send the ugly ones too.

**Phone budget.** iPhone landscape 844x390. Two tiers matter: `low` (dpr 1.6, no shadows, no outline, view 50) and `medium` (dpr 2.1, one shadow map 1024 over 21 m, outline on, view 78). Newer iPhones get `medium` (`device.js` chooseTier), so **measure both**.
| | low | medium |
|---|---|---|
| any view, everything together | goal 90 calls / 130k triangles, never over 120 / 220k | never over 140 / 260k, shadows and lines included |
| during the film | ≤ 100 / 170k | ≤ 125 / 220k |
First load unchanged: everything through dynamic `import()` and `fetch` when the player is near. Each pack ≤ 330 kB. Song ≤ 1.5 MB. Outlines: only on figures, never on the castle or land.

**Working rules.** New things in new files. Files shared with the rest of the game are changed only by builder A; others write the exact lines they need in their hand-over under "Please". No module imports another builder's module: you get everything through `K` (section 2.2). Start from the stubs of section 2, so you can work alone from the first hour.
English comments, short. "Tested" means you ran it. Say what you did not try (a real phone, two players).

**Run and test.**
```sh
python3 -m http.server 8080 -d web   # http://localhost:8080/sky/play.html  no account, nothing goes to a server
#  ?place=skerry|peak|isles  &tier=low|medium|high  &hour=0..1  &weather=clear|mist  &lang=zh  &fresh=1
node --test tests/sky/<file>.test.mjs         # one file; pictures need Playwright: NODE_PATH=$(npm root -g)
```
In the page `window.__sky` has `state, set(x,y,z,yaw), parts, store, w, cam`.

**Measuring.** `w.renderer.info.render.calls / .triangles` after one picture, written in the corner of every picture you deliver, for tier low and medium.

---------------------------------------------------------------------------------------------------
## 2. INTERFACES (exact; metres, radians, seconds unless it says ms)

World as in the game: y up. An angle a gives x = cx + r·sin a, z = cz + r·cos a. A solid's `y` is its **top**, `h` its thickness downward.

### 2.0 Places (one table for all; put in `echo/snow/places.js`, builder A, nobody writes a number of his own)
Castle middle **H = (-54, -43)** on the coast, front to +z. "Local" means x - Hx, z - Hz.
| name | land | x, z (y) | note |
|---|---|---|---|
| `open` she kneels and sings | skerry | -54, -22 (0) = local 0, 21 | 8.6 m free, on old solid ground |
| `player` in the film | skerry | -52.2, -18.5 (0) = local 1.8, 24.5 | facing the castle |
| `eira` waits | skerry | -52, -20.5 (0) | 7.2 m free |
| `pal` waits | skerry | -49, -21 (0) | 5.2 m free |
| `lantern` half-sunk stone lantern, replay | skerry | -58.5, -22 (0) | 7.7 m free |
| `tove` on her dune | skerry | -15.4, 34.6 (0) | as today |
| `beachview` for pictures | skerry | local 30, 78, eye y 7 | |
| `yard` centre, r 15 | peak | -68, -14 (0) | floor measured: 0.00 |
| `cage` floor | peak | -78, -14 (11.5) | |
| `trail` of the snowman | isles | (-36,13) (-41,14.5) (-48,13) (-54,12) (-60,14) (-65,9) (-66,2) (-66,-5) (-66,-10) | about 51 m, walked in the real simulation in 7.5 s; wood floor y -2.4 |
| `hide` | isles | -66, -10 (-2.4) | end of the trail |
Moved because of the castle: wild home `sk_rime1` → (-62, -8), `sk_rime2` → (-34, -18), fight home of the old tale (`t_ice1`) → (-28, -12). Nothing wild lives within 30 m of H.

### 2.1 `echo/snow/cues.js` (written by F; everybody copies exactly this as a stub)
```js
export const BPM = 80, BEAT = .75, BAR = 3, END = 96;           // T = seconds since the start of film AND song
export const PARTS = { intro: 0, verse: 12, lift: 36, chorus: 48, quiet: 72, last: 78, outro: 90 };
// [id, start, seconds, kind]   kind 'burst' = raw glacier shoots up hard; 'soft' = climbs and unfolds
export const GROW = [
  ['seam', 10.5, 2, 'soft'], ['stair', 12, 9, 'soft'], ['plinth', 24, 6, 'soft'], ['falls', 27, 6, 'soft'],
  ['queL', 36, 4, 'soft'], ['queR', 37.5, 4, 'soft'], ['cols', 39, 7.5, 'soft'],   // 8 columns, one a beat: 39 + .75 i, each 2.25 s
  // 46.5 - 48: nothing moves, nothing sounds
  ['rear', 48, 1.3, 'burst'], ['shell', 49.5, 1.3, 'burst'], ['upper', 51, 1.3, 'burst'], ['gate', 52.5, 1.5, 'soft'],
  ['floor', 54, 3, 'soft'], ['walls', 55.5, 3.5, 'soft'], ['gallery', 57, 3, 'soft'],
  ['lamps', 60, 4, 'soft'], ['spiral', 62, 6, 'soft'], ['eaves', 63, 6, 'soft'],
  ['terrace', 65, 3, 'soft'], ['pavilion', 67, 3, 'soft'], ['sky', 69, 2, 'soft'],
  ['crown', 78, 6, 'soft'], ['finial', 83.4, .6, 'burst'], ['slide', 87, 3, 'soft'],
];
export const LIFT = { t0: 62, t1: 71, y0: 4.2, y1: 26.2 };       // the round moon disc of the hall floor carries her up; y = y0 + (y1-y0)·k²(3-2k)
export const LIT = { t0: 78, t1: 90, y0: 0, y1: 46 };            // lights go on from the foot to the crown
export const HANDS = [9, 12, 24, 27, 36, 37.5, 39, 48, 49.5, 51, 54, 57, 60, 62, 65, 67, 69, 72.75, 78, 83.4, 87]; // a gesture is at its furthest within .1 s of these
export const LINES = [ /* [from, to, zh, pinyin, en] */
  [12, 18, '风里有谁在叫我', 'fēng lǐ yǒu shéi zài jiào wǒ', 'Somebody calls me in the wind'],
  [18, 24, '脚下的雪还记得', 'jiǎo xià de xuě hái jì de', 'The snow beneath my feet remembers'],
  [24, 30, '我走过好长的路', 'wǒ zǒu guò hǎo cháng de lù', 'I have walked so long a road'],
  [30, 36, '原来家一直等我', 'yuán lái jiā yì zhí děng wǒ', 'And home was waiting all along'],
  [36, 42, '手心里有一点光', 'shǒu xīn lǐ yǒu yì diǎn guāng', 'There is a small light in my palm'],
  [42, 46.5, '你陪我把它点亮', 'nǐ péi wǒ bǎ tā diǎn liàng', 'With you beside me, it can shine'],
  [48, 54, '我回来了，我的雪', 'wǒ huí lái le, wǒ de xuě', 'I have come home, my snow'],
  [54, 60, '一片一片搭成家', 'yí piàn yí piàn dā chéng jiā', 'Flake upon flake becomes a home'],
  [60, 66, '我是谁，我知道了', 'wǒ shì shéi, wǒ zhī dào le', 'Who I am, now I know'],
  [66, 72, '我回来了，门开着', 'wǒ huí lái le, mén kāi zhe', 'I have come home, the door is open'],
  [78, 84, '我回来了，我的雪', 'wǒ huí lái le, wǒ de xuě', 'I have come home, my snow'],
  [84, 93, '有你们，就是家', 'yǒu nǐ men, jiù shì jiā', 'With all of you, this is home'],
];
export const MOUTH = []; // [T, how open 0..1], filled by F from the sung syllables; until then: open .5 while a line runs
```

### 2.2 `K`, given to every part by the conductor (`echo/snow.js`, builder A)
```js
K = { X, C, w, THREE, look, audio, me,      // as every living part of the game gets them (X = the shared context, C = the course, me = your place)
      tier: 'low'|'medium'|'high', low: boolean, still: boolean,   // still: the person asked for less movement
      places,                                // 2.0
      now(): ms,                             // the shared clock
      state(): Snow,                         // copy of the saved state, already renewed by fresh()
      t(key): string, say(who, key, sec), ask(who, key, [k1, k2]): Promise<boolean>,
      call(doWhat, more): Promise<{ ok, snow, gave, why }>,
      solids: { add(list): id, drop(id) },   // through C.more
      night(k),                              // 0..1, set every picture while a film runs: the coast by night over the real hour
      hush(on, who) }                        // land music off/on through one counter, never set audio.quiet yourself
```
A part is made by `create…(K)` and has at least `update(dt)`, `dispose()`, and the numbers `calls`, `tris` (what it draws now). After `dispose()` nothing of it is left in the scene, in `C.solids` or on the card.

### 2.3 The parts
```js
// B cage.js
createCage(K) -> { set({ held, key, open }), swing(k), way(on), unlock(): Promise, get near(): null|{ id:'open', at }, at:{x,y,z}, update, dispose }
// B land.js   (also owns Tove on her dune)
createLand(K) -> { set({ stage:'bare'|'castle'|'melt', k }), glow(k), prints(who, x, z, yaw, dt), aurora(k), light(on), figures: { tove }, update, dispose }
// C people.js
createCover(K, figure) -> { shown(k), hood(k), fray(k), update, dispose }          // 0..1 each. hood 1 = on; fray 1 = every strip has left
// C pal.js    the interface of echo/tales/figure.js: root r h place walk fade lookAt do float cheer update end, and
createPal(K) -> Figure & { pop(), ball(on), sneeze(), offer(id), bowl(k), give(k), sad(k), sing(k), voice(name) }   // bowl: how far it is lifted off his head
// C trail.js
createTrail(K) -> { set({ on, n }), get near(), update, dispose }
// C follow.js
createFollow(K, figure, { r:1.7, side:-1|1 }) -> { on, start(), leave(to), hold(at), update(dt) }
// D castle.js, castle_plan.js, ice.js, shapes.js, far.js
createCastle(K) -> { build(): Promise, time(T), melt(k), lit(k), view('out'|'in'|'film'), disc(): {x,y,z}, solids(): Solid[],
                     inside(x,y,z): 0..1, point(name): {x,y,z,yaw}, part(id): { box, front(T): {x,y,z} }, update, dispose }
       // point names: 'door','hall','lamp','sky','eira','pal','slide'
createFar(K) -> { show(k), melt(k), lit(k), time(T), dispose }
// E film.js, moves.js, fx.js
createFilm(K, { castle, far, land, eira, pal, cover, song }) -> { play({ again }): Promise<'end'|'skip'>, get on, get T, skip(), pose(T), dispose }
       // pose(T) puts EVERYTHING in the state of T without playing. It gives the same picture from whatever state it comes.
// F song.js
createSong(K) -> { load(): Promise<boolean>, play({ from:0 }), stop(fade=.6), get T, get running, far(m), dispose }
```
**One clock**: `film.T = song.T`. Nobody has a timer of his own; castle, light, hands, sparks and words are functions of T.
Order in one picture: follow → figures → cover → film (camera last) → castle.time → land → song.far.
Growing meshes must have `mesh.userData.always = true` (else `echo/unseen.js` hides what has not grown yet) and `geometry.userData.lite = { full: indexCount, forms: [] }` (else `echo/lighter.js` replaces the shape without its growth attributes), and `frustumCulled = false` or a hand-set bounding sphere.

### 2.4 Too heavy? This goes first, in this order
1 wall reliefs · 2 small lanterns 24 → 10 · 3 aurora in the film down to one curtain · 4 second eave of the que towers · 5 traces of others · 6 falls beside the stair · 7 gallery rail as a flat sheet · 8 beach guests off as seen from the headland · 9 half the feathers of the back roofs.
**Never**: her hands on the beat, the eruption, the lotus opening, walking to the top, the feather, Tuantuan's face, the far view from the coast.

### 2.5 Gates
1. **Before the expensive work, shown to the owner**: the hook sung with the full band and once dry; Tuantuan in 3D from four sides; Eira in the rags; the grey palace rising to a click, 96 s; **one finished piece of the palace** (moon gate, one column, a corner of a roof, the lamp) in real light of evening and night; the headland by day and night.
2. **Whole quest playable**, plain where not ready.

### 2.6 Hand-over
Push your branch, then write to the lead: commit, what works, what you saw with your own eyes, numbers (low and medium), pictures, "Please" lines for A, what is not tested. Commit messages in English, plain. Do not merge others' branches; builder A does that in the order A, B, C, D, F, E.

---------------------------------------------------------------------------------------------------

## E. THE FILM (96 s)

**You own**: `echo/snow/film.js`, `moves.js`, `fx.js`, `tests/sky/snow_film.test.mjs`. You begin with the stub figures, D's grey palace and F's click track; you never wait for anybody's final look.

### E1. Law of the film
**Eyes → breath → hand → ice.** She looks .4 s before, the hand is at its furthest on the beat, the ice starts on that beat. Nothing may grow that her hands did not call. In every shot where a gesture matters she is at least a third of the picture high (exception: the eruption, where she is small on purpose). Never a full white screen. Words in the lowest 15 %: Chinese large, English small below.

### E2. Shots
Positions local to H, eye then look point; fov is vertical at 844x390. Upright (aspect < .85): fov x 1.25 and look point .4 m higher, as `shoot()` in `echo/castle.js` does.
| shot | T | eye (path) → looks at | fov | she and he | grows | air, light |
|---|---|---|---|---|---|---|
| 1 Listening | 0-12 | from (3.4, 2.1, 28.5), **over the shoulder of the player** (seen from behind, left third), to (2.6, 1.2, 23.6) → her face | 40→30 | hood on, hums; kneels; at 9.0 **palm on the snow**; 10.5 the old turtle answers from below | seam | the real hour sinks to blue night in 3 s; stars, breath; music stops 9.0-10.5; light runs from her hand through the plates |
| 2 The first step | 12-24 | (-7, .8, 22) → (-9.5, 5, 16), looks at her, then the stair | 34 | rises, both hands lift as if lifting cloth out of water, on the syllables. She walks forward beside the stair, never on it while it grows | stair | the first step comes up **under Tuantuan**, who sits there, and carries him to the top; he looks down, astonished |
| 3 The wave | 24-36 | (24, 9, 36) → (15, 6, 29), looks at (0, 5, 0) | 46 | small on the forecourt; one great sweep of the arm from sea to land (24), a smaller one down for the falls (27) | plinth, falls | a real wave climbs over the brink, bows and freezes; spray becomes snow |
| 4 Gates | 36-48 | (0, 2.4, 26) → (0, 4, 20.5) | 32 | she stands at (0, 17), turned half to us: left hand 36, right hand 37.5, from 39 a finger on every beat | queL, queR, cols | **46.5-48: nothing.** She breathes in. Only Tuantuan's bell, once, and he puts his hands over it |
| 5 **It breaks out** | 48-54 | one low wide shot, (-3, .9, 30) → (-3.4, .8, 31.5), looks at (0, 13, -4) | 54 | back view, small, feet apart, both hands pull up as if lifting something very heavy: 48, 49.5, 51. The player in front of us at the right, seen from behind, tiny too | rear, shell, upper, gate | raw blue glacier shoots 15-20 m out of the snow in three hits; ground shakes (.12 m for .35 s each, not when less movement is asked), snow falls from the heads of the blocks, a low ring of snow runs outward past us. Tuantuan sits down on his bottom |
| 6 Come in | 54-62 | cut to the top of the stair (0, 6.2, 12) → through the gate (0, 6.4, 5) → half circle to (5.8, 6.6, -4.5) | 44 | walks in from (0, 7.5), turns, **waves us in**; draws a line through the air (57); at 60 cups her hands and **breathes** lanterns | floor, walls, gallery, lamps | pattern runs over the floor from her steps; lattice climbs over the rock; first gold; 24 lanterns gather into the great lotus |
| 7 The moon lifts them | 62-72 | 62-66 from (5.2, 5.2, 3.6) looking up after them; cut on the word at 66 to (6, 20, 15) → rising to (4, 30, 8) | 50→40 | both stand on the round moon in the floor and it rises; she lifts with open palms, a small push at 65, 67 and 69; the lotus opens for them (63.9-64.6), they pass its light; he holds her skirt with one hand, the bowl with the other. 66 "I have come home, the door is open": they come out of the roof under the stars | spiral, eaves, terrace, pavilion, sky | eaves fold outward round them like petals; gold falls out of the openings |
| 8 The feather | 72-78 | sky terrace, nearly still, (2.2, 27.7, 2.9) → she, waist high | 26 | he lifts his bowl (70), gives her the feather; 72.75 she lays it on her heart; 74 the hood slides back by itself; 75-78 the rags leave as feathers, one after another | none | quiet, one instrument, hum |
| 9 I know | 78-90 | 78-80.5 **held, full length** (1.0, 27.5, 6.8): crown, face, sleeves, whole dress; then half circle (5, 28, 5) → (14, 33, 20) → (36, 27, 52) | 30→46 | she opens both hands forward, **to us**; 83.4 one fingertip up, she looks at the drop; 87 a playful low sweep makes the slide; he sits beside her | crown, finial, slide | lights go on from the foot to the crown in honey gold; feathers of the rags sink softly on the roofs; at 84 the drop is struck and jade and rose aurora runs over the whole coast |
| 10 The coast | 90-93 | held, from the beach (30, 7, 78) → (0, 20, 0) | 38 | two tiny figures on top | none | castle here is the **far form**, beach guests off; lights in the wet sand |
| 11 To you | 93-96 | swings down behind the player at (1.8, 24.5) into the camera of the game | → game | looks down, waves; he slides down the ice slide to you | none | night fades back to the real hour; control back exactly at 96 |
It stays night all through the film: gold on blue tells "home". No sunrise.
From 20 s after the film she can also be met in the hall.

### E3. Moves, `moves.js`
Form of the game (`echo/folk_moves.js`): `name(P, g, t, { hand }) { hand(g, 0|1, x, y, z, 'grip', bend); g[G.lean] = …; P.face = '…'; }`, added at run time to the moves of `eira` as `echo/tales/looks.js` does (`Object.assign(MOVES.eira, …)`, lengths in `LONG`). Right hand 0, left hand 1; places for the standard body with shoulders at 1.16 m. Grips that exist: hang lap fold table palm wave open tray give cup up pole down fist point shy.
`kneel_palm, lift_cloth, sweep_sea, call_left, call_right, count` (a finger-like flick of the open hand on each beat, 8 times), `heave` (both hands from the knees to over the head in .3 s, body follows, three times), `wave_in, draw_line, breathe, rise_open, take_feather, feather_heart, give_forward, look_up, wave_down`.
Body leads by .15 s, sleeve and hair follow by .2 s. The dress must not be cut by the knee when she kneels: look at it from four sides. Mouth from `MOUTH` in cues.js.
No pose from a known film: no stamping foot, no arms thrown back on a balcony, no swinging hips, no hair let down.

### E4. Light
Real hour ↔ night with `K.night(k)`: 0→1 in T 0-3, 1 until 93, →0 by 96. It must give no jump at noon. Every light in the film is a function of T.

### E5. Air, `fx.js`
One pool, one call: 420 points on low, 700 on medium. Five kinds: threads from her hand to the growing edge (`castle.part(id).front(T)`), ice dust, falling snow from the blocks (48-54), sparks of lanterns, spray. One more call for 24 flat feathers. All functions of T: `pose(T)` works without memory.

### E6. Running
- One clock: `song.T`. If the sound card is asleep or gone, song.js gives `performance.now()` time: you notice nothing.
- `play()` runs inside `show(f, 120)` (`main.js:202`); it returns silently if another scene runs, therefore the conductor checks first and sends `rise` only then.
- **Skip** from the first second (small button, upper right). A dark ring of .4 s, then exactly the state of T = 96 with the song fading .6 s. The same end state after the page was closed.
- Replay at the stone lantern, `play({ again: true })`: no reward, solids go for the time of the film and the player is put at `player`. Other players keep seeing the standing palace.
- **Weak phone**: picture time over 28 ms for 2 s: points half → trees and beach off → small lanterns off. Never drop a shot or the timing.
- Less movement asked (`K.still`): ten still pictures with soft fades, same song, same growth, no shaking.
- Everything goes back after `end`, `skip` and `dispose`: camera, light, music, buttons.

### E7. Tests and pictures
- `tests/sky/snow_film.test.mjs`: 0-96 without holes; `pose(T)` the same from 0 and from 96 (camera, positions, uT); skip at 1, 40, 50, 95 gives the state of 96; every entry of HANDS has a gesture with its peak within .1 s; every GROW start has a gesture within 1.5 s before it; the camera never inside a solid of the castle; the disc and both figures at the same place at 62, 66, 71.
- Pictures: contact sheet, one picture every 2 s, landscape and upright, low and medium, with calls and triangles; a film of the whole with sound; the ugly ones too.

### E8. Accepted when
One always sees *why* something grows. At 48 one leans back. When the lotus opens for them one gets goose flesh. When the feather comes back one understands the story without words. Nobody says "that is the scene from that film".
