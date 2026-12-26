# BUILDER B: CAGE AND FROST LAND

This text and the git repository are all you need. Sections 0-2 are the same for all six builders; your own part is section B, after them. Read all of it before you begin.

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

## B. THE CAGE AND THE FROST LAND

**You own**: `echo/snow/cage.js`, `echo/snow/land.js`, `echo/snow/plants.js` if you need it, `tests/sky/snow_cage.test.mjs`. Everything of yours is made in code: no pack, no Blender. Use `echo/tales/shapes.js` (`maker, spot, box, pole, ball, turned, lights, sprig, gem, rock, branch`): one `maker()` = one draw call.

### B1. The cage above the Slag Yard (land `peak`, yard centre (-68, 0, -14), r 15, floor y 0.00)
- Cage floor at (-78, 11.5, -14), inside radius 1.25, 2.9 m high. Chains up to y 15.5, spreading to two leaning iron **ox horns** with their feet on the rim at 245° and 295°, r 15.2, 17 m high, tips bowed inward. Pictures only: no solids below 8 m, so the fight does not change.
- Form: a lantern of sixteen bars bowed outward, forged iron, cold rivets, a lock of ice in the shape of a bull's nose ring. Frost flowers sit on the bars nearest to her: she still has a little of her power. A pale blue-white glow (one sprite) so that you see it from the way in.
- Seen from the entrance (-49, -12) and out of the fight. Ashyoke is 9.2 m tall: check that he never hides it completely from (-59.6, -14).
- `swing(k)`: up to 4° when he strikes hard. She sits, looks at the player; stands within 25 m. Label `cage_name`; `cage_far` once per visit, `cage_fight` once per fight (A calls `say`; you only give the place).
- She hums one bar of the hook, soft, from above, when you are within 40 m of the yard and no fight runs (sound comes from F through `song.far`; until then a stub).

### B2. After the win: key and way up
1. The nose ring breaks; the key falls in an arc and stands turning 2.5 m in front of the player, with one clear bell.
2. Walk through it = taken (only a picture: the service gave it with the win).
3. Seven ox shields on chains swing down, .35 s apart, each with a dull gong, and hang still. If the player arrives with `key==1` they hang there at once.
Solids through `K.solids.add`, only while `key==1`:
| nr | angle | x, z | top y | r |
|---|---|---|---|---|
| 0 | 135° | -60.08, -21.92 | 1.40 | 1.50 |
| 1 | 153° | -62.92, -23.98 | 2.85 | 1.50 |
| 2 | 171° | -66.25, -25.06 | 4.30 | 1.45 |
| 3 | 189° | -69.75, -25.06 | 5.75 | 1.40 |
| 4 | 207° | -73.08, -23.98 | 7.20 | 1.35 |
| 5 | 225° | -75.92, -21.92 | 8.60 | 1.30 |
| 6 | 243° | -77.98, -19.08 | 10.00 | 1.25 |
| ledge | 262° | -78.50, -15.48 | 11.30 | box 1.8 x 1.8 |
All `cyl`, h .35. I ran these numbers in the real `sim.js`: a runner who jumps once at each edge gets from the floor to the ledge in 5.8 s, also with the shortest press of the button. A person will need longer: aim 20-40 s with a fall or two. A fall lands in the empty yard and hurts nothing.
Shield picture: leather and iron, a worn bull's head, a rim that glows pale on the **next** one. Swing at most 3° on landing (picture; the solid stays still).
Camera wish for A: `{dist 7, up 2.2}`, looking a third toward the next shield.

### B3. Opening, `unlock()`, about 7 s, the player can move after 2 s
Key turns, the lock blooms into frost, the door swings. She steps on the ledge, one hand on a bar, and looks at the **sky** before she looks at you (`free_1`), then at you (`free_2`, `free_3`). Snow whirls round both, soft landing in the yard centre in 1.2 s. Two buttons: `b_follow`, `b_wait`. The cage hangs open and empty until a new round.

### B4. Frost land on Ebbstone Coast (always there, castle or not)
Land `skerry`, H = (-54, -43), flat ground y 0. The old land ends about 11 m in front of H (local z 11), so you add a **shelf**: `cyl` centre H, r 19, top 0, h 6. Lower the rim of the turtle's shell under it exactly as `lower(scene)` in `echo/peak_yard.js:27-36` does (names `lt_shell`, `lt_growth`; keep the old values and put them back in `dispose`). Condition here: distance to H < 21, only points above -1.6, only on the sea side.
- **Snow as landscape, not as paint**: three long drifts with wind lips, 1-2.6 m high beyond the walkable edge, rises of at most .35 m inside it; blue shade, warm light on top. The colour runs into the sand over 14 m through frosted grass. At the brink the plates of the turtle show as dark blue-green stone under clear ice.
- **Seams**: `glow(k)`: blue-green light runs from `open` through the plates to the stair foot and along the brink (one mesh, distance from `open` in an attribute, one uniform).
- **Frozen waterfall** west, local (-17, -3), 9 m wide, 15 m down, its seen side toward the beach; two columns still drip.
- **Ice plums**: 9 bent trees, white branches, small ice blossoms, 3 shapes, instanced, in an arc behind the forecourt and beside the castle, none inside local |x| < 20 for z -14…19 and none in front of the slide end (local 17, 15).
- **Stone lantern**, half-sunk, cold flame, at `lantern`: the meeting place and the replay button.
- Ice floes and foam edge on the sea below. A clear round open place r 7 around local (0, 17) with nothing on it: one should feel that something is missing here.
- **Aurora**: two curtains, own colours jade and rose, slow, at night; `aurora(1)` in the film after 84 sends them over the whole coast.
- **Traces**: 48 stamps in one call: player, Eira (small), Tuantuan (a round print with a small **frost flower** in it; never a wet spot). Fade in 40 s.
- Drift of snow over the ground: one call, ≤ 220 points on low.
- **Tove** on her dune (-15.4, 34.6) is yours now: her figure with `createFigure({w, id:'tove'})`, as in `echo/tales/ice.js:26`, with her two or three things on the dune. She waves when the castle stands.
- `set({stage:'castle'})`: soft blue and honey light on the snow round the walls; `'melt'`: shining wet ice, then snow again.

### B5. Budget (low / medium)
| part | calls | triangles |
|---|---|---|
| cage, horns, chains, shields | ≤ 7 / 7 | ≤ 14k |
| land, seen from the forecourt | ≤ 12 / 13 | ≤ 28k |
| land, seen from the beach | ≤ 5 | ≤ 8k |
**First job**: measure the frost side as it is now, before you add anything, low and medium, from `open`, from `beachview` and from the place of the DJ, with hour .5 and .9, and send the table to all. From `open` the guests of the beach (more than 60 m away) must be in their simplest level or off: tell A which switch.

### B6. Tests and pictures
- `tests/sky/snow_cage.test.mjs`: the climb with `newRunner/createRace` (as `walk()` in `tests/sky/skerry.test.mjs`, but with jumps): all eight reached with a short press; nothing solid within .4 m above the way; no solid of ours in the yard when `key==0`; shelf: walk from (-54,-12) to local (0,15) and round the edge without a gap.
- `dispose()` puts every shell point back (compare before and after).
- Pictures, 844x390, low and medium: yard from the entrance; in the fight; from shield 4; the opened cage; headland by day, evening, night with aurora; from Tove's dune; from the beach; one upright.

### B7. Accepted when
You see her from the way in and want to go there; you know at each shield where the next one is; the headland is beautiful before the castle exists; nothing of it looks like a white plate on the grass.
