# BUILDER C: PRINCESS IN RAGS, SNOWMAN, FOLLOWING

This text and the git repository are all you need. Sections 0-2 are the same for all six builders; your own part is section C, after them. Read all of it before you begin.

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

## C. THE PRINCESS IN RAGS, THE SNOWMAN, THE FOLLOWING

**You own**: `echo/snow/people.js`, `pal.js`, `trail.js`, `follow.js`, `art/sky/snow/rags.py`, `art/sky/snow/pal.py`, `assets/snow_rags.pack`, `assets/snow_pal.pack`, `assets/say/pal.mp3`, `art/sky/snow/pal_voice.py`, `tests/sky/snow_people.test.mjs`.

### C0. Tools
Blender 5.2 without a window and Python (numpy, Pillow, scipy) for the two models. The project has a 3D workshop ("forge", folder `art/sky/forge`, `README.md` in it) on branch `claude/forge`. Look first: `git ls-remote origin claude/forge`.
- **There**: `git merge` it into your branch and make both models as recipes `art/sky/forge/made/snow_pal.py`, `snow_rags.py` (at most 26 bones, one 512 picture, no library parts except CC0).
- **Not there**: make both in code: a `THREE.SkinnedMesh` built from `LatheGeometry`, `TubeGeometry` and `sheet()` (`echo/tales/shapes.js`), one merged geometry with vertex colours, bone index and weights set by your own functions, `look.toon({kind:'plain', vertexColors:true})`. Then there is no pack and no picture. The measures and acceptance below stay the same. Do not wait for the branch.
No model generators, no downloaded figures.

### C1. Eira covered
Her figure comes from `createFigure({ w, id: 'eira' })` in `echo/tales/figure.js`: `{ root, r, h, P, place, walk, fade, … }`, `P` is a person of `echo/folk.js` (1.78 m, 41 bones, springs, no clips). You change **nothing** of her: figure, face, hair, crown, dress, paint, packs.
The cover is an **own** mesh that moves with her bones:
- `echo/folk_draw.js` keeps the bones of everybody in one picture, a row per person. Builder A adds `P.row()`: the piece of the array that belongs to her. `NB = 41` bones of 16 numbers, then colours from `DATA`. In your stub read the row yourself in a test page.
- Your mesh is a `SkinnedMesh` with a skeleton of your own whose `boneTexture` you fill from `P.row()` after `folk.update`, or 41 `Bone`s whose `matrixWorld` you set from it. One call.
- Rest pose and bone names: `art/sky/folk_bones.py`; her body: read the pack `assets/tales_eira.pack` with `read()` from `echo/folk_draw.js` and measure the cover on her real surface: 1.5-2.5 cm outside it.

Look: a torn grey-brown wool **shawl with a hood** on the shoulders; an ash-coloured **sackcloth wrap** over the skirt with a frayed hem; three patches; a rope belt with one cut link of chain. Face and the front of the silver hair stay visible; the hood hides the crown. 6 cm of the white hem peeps out below: a promise. Poor, but not ugly: soft folds, two warm colours, no dirt on the face.
≤ 2.6k triangles, ≤ 90 kB, light bump in the colours.
Must not shine through in six poses: stand, walk, sit, one palm on the ground, both arms high, arms forward.
`hood(k)`: slides back by itself off the crown. `fray(k)`: about 40 strips, each with a birth value (attribute); a strip lifts, turns pale, becomes a feather and flies up in a slow left turn. At k = 1 nothing of the cover is drawn. She stands still for it. It is a **farewell**, not a costume change: nothing flashes, the dress was there all the time.

### C2. Tuantuan 团团
About 1.05 m. **One gourd-shaped body** of packed snow: a small belly over a big belly in one soft line (葫芦), not balls. Red cord scarf with a small brass bell; a blue-and-white rice bowl upside down as a hat, a plum twig in its foot ring; a haw berry as nose; two melon-seed eyes with a light point; cheeks a little pink; hands of bamboo leaves on short snow arms; low felt snow boots.
- Must read as a snowman at **phone size**: 90 pixels high, from the front, side and back, in snow and in the dark wood. Test the black outline first. The scarf and the bowl make him readable, white alone does not.
- ≤ 14 bones; 4.5k / 1.6k / 0.5k triangles near, middle, far; one call; ≤ 150 kB. Snow: big soft normals, blue shade, a few glints, no plastic shine, no noise dots.
- He moves in a hop-shuffle, the upper belly comes a little later. When you run he tucks in and **rolls**, the bowl spinning on top.
- **He never melts and never leaves a puddle.** Where he stands long, a small frost flower grows. When he is sad (`sad(k)`) he gets a little smaller and rounder and the bowl sinks over his eyes; happy: he swells back.
Habits, one every 12-20 s, never while somebody speaks:
1. **Sneeze**: the bowl flies 1.2 m up; he looks left and right for it; it lands the wrong way up, he turns it.
2. **Collector**: finds a pebble, a leaf or a shell of the land he is in, offers it with both hands, then keeps it under the bowl.
3. **Warm lands**: he gathers dew in the bowl, it becomes iced tea, he offers you a cup and is very proud.
Voice: no words. Own synthesis: a small ocarina with a watery "bu-lu" slide. 8 sounds (hello, happy, sad, sneeze, look, tired, wow, two notes A5-D6), one file ≤ 60 kB with a table of [start, length] (pattern `echo/say.js`).
He never fights, is no target, and is in no team, list or trade.
For the film: `bowl(k)`, `give(k)` (he holds out the ice feather), and he can sit on a step, on the disc, and slide on his belly.

### C3. The trail and the hiding place (land `isles`, area `grove`)
Points in section 2.0 `trail`, about 51 m, 60-90 s with looking around:
- small frost flowers every 3-4 m from (-36,13); they shine up when you come within 6 m, the next three are always visible;
- stop 1 at (-48,13): a flower of the wood, frozen (`trail_1`); stop 2 at (-60,14): his spare bell on a low branch, it rings when you touch it (`trail_2`); stop 3 at (-66,2): his two notes, loud and near (`trail_3`), they come from where he is;
- `hide` (-66,-10): three white caps among the glowing mushrooms, 1.2 m apart. Cap `n % 3` shivers and shows a red cord. Press `b_pal` → up he comes, the cap was his bowl (`pal_pop`). A wrong cap: a soft "pof" and a snowflake.
- He shows the feather (`pal_feather`). Buttons `b_follow`, `b_wait`.
≤ 5 calls, ≤ 5k triangles without him. Wild homes near the way: 8 m and more away.

### C4. Following
Pattern: `echo/pack.js` `createPack({ W, C, w, me, person: true, say, beasts: { load, ready, make, free } })` as used in `echo/guest.js`. She walks 1.7 m behind on the left, he on the right. Walk under 3.5 m/s, run above. More than 18 m away or no way for 2 s: fade out and in 3 m behind the player, out of view.
No pushing, no standing in doors, nobody within .6 m of the player. After 3 s of standing still they look where you look. In fights: 10 m back and out of sight. `hold(at)`: "Wait a moment": they stay (up to 3 minutes of play), time goes on.
At 30 s left she turns her head toward home, says `tired_e`, walks 6 m and fades in snow. He rolls away (`tired_b`).
After the film she sits in a chair in the hall with tea, or stands on the sky terrace; he slides down the ice slide again and again when you are near.

### C5. Budget (low / medium)
Eira and cover: her own calls today plus 1 / 2; ≤ 13k triangles both figures together / 16k with lines. Voice 60 kB, packs 90 + 150 kB.

### C6. Tests and pictures
- `tests/sky/snow_people.test.mjs`: follower never within .6 m of the player, never on or in a solid, comes back after a jump of 40 m, `leave` ends out of view; cover: number of triangles, `fray(0)` and `fray(1)` clean, sizes of the packs; the three files of Eira have the same sha256 as in `a5470570`.
- Pictures (low and medium): Eira covered: front, back, walk, sit, palm on the ground, arms high, next to her untouched look; `fray` at .25 / .5 / .75; Tuantuan: four sides, three habits, rolling, sad, beside Eira and the player, in snow, in the wood; his outline black at 90 pixels; one upright.

### C7. Accepted when
You know the princess again at once and are sorry for her. Tuantuan makes you smile within five seconds, and again an hour later. Nobody can mix him up with any snowman they know.
