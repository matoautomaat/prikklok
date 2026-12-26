# BUILDER A: RULES, CONDUCTOR, JOINING

This text and the git repository are all you need. Sections 0-2 are the same for all six builders; your own part is section A, after them. Read all of it before you begin.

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

## A. RULES, CONDUCTOR, JOINING

**You own**: `echo/rules/snow.js`, `echo/snow.js` (conductor), `echo/snow/places.js`, `echo/snow/texts.js`, `tests/echo/snow.test.mjs`, `tests/sky/snow_flow.test.mjs`, and **all shared files** (A5). You also own the branch `claude/w-snow`.

### A1. State (only the service writes it)
```js
p.tales.snow = { n: 0,                    // finished rounds
  key: 0, e: 0, b: 0,                     // key 1 = ice key in hand. Eira / Tuantuan: 0 not found, 1 with you, 2 waits at home
  el: 0, bl: 0, ea: 0, ba: 0,             // seconds of walk left; ms of the last count
  t0: 0, until: 0, base: 0 }              // ms: when the first of them was found; castle stands until; when its film began
export const FOLLOW = 480, DAY = 86_400_000, SLACK = 5, TICK = 30, SOON = 60_000;
export function fresh(s, now)             // no s -> empty; until && now >= until -> { ...empty, n: s.n }; else a copy
export const isStanding = (s, now) => s.until > now;
export function snowClue(s, now)          // which hint: 'cage' while e==0, 'pal' while b==0 and e>0, null while the castle stands
```
Browser and service use the **same** `fresh()`. `PARTS.tales` in core.js sends `p.tales` raw, so the conductor always reads through `fresh(state, K.now())`, never the raw field.
The tale `ice` in `echo/rules/tales.js` keeps its id and its five steps: old saves stay readable. Only its words change (A4). Its old steps are closed: `helpTale` with id `ice` and a new step answers `not_now` (nobody gets the page past the new quest); steps already done stay done. The fight home `t_ice1` is only drawn during that old step, so it no longer shows; its row stays for old saves and tests.

### A2. Action `snow`: `goSnow(x, no)` in `rules/snow.js`, pure; `x.p, x.now, x.args, x.part('tales'), x.give({...})` as other actions
| do | allowed when | result | else |
|---|---|---|---|
| `open` | `key==1 && e==0`, land `peak`, `at` within 8 m of the cage foot point (-78,-14) | `key=0, e=1, el=480, ea=now, t0 ||= now`; if `tales.guest.id=='ice'` that walk ends | `not_ready`, `far` |
| `pal` | `b==0`, no castle, land `isles`, `at` within 8 m of `hide` | `b=1, bl=480, ba=now, t0 ||= now` | `not_ready`, `far` |
| `spent {who:'e'|'b', s}` | that one is 1 | takes off `min(s, (now-last)/1000 + 5)`; at 0 → 2 | `bad` |
| `home {who}` | that one is 1, land `skerry`, `at` within 16 m of `open` | → 2 | `not_ready`, `far` |
| `walk {who}` | that one is 2, no castle | → 1, 480 s again | `not_ready` |
| `rise` | `e==2 && b==2`, no castle, `at` within 20 m of `open`, `now - t0 >= SOON` | `base=now, until=now+DAY, n+1`, pays | `not_ready`, `far` |
| `rise` while it stands | | `{ again: true }`, pays nothing | |
`at` comes from the phone, as in `helpTale`: it keeps honest pages in order, it is not proof. What protects the reward is: the key comes only from a replayed win, and one round takes at least a day.
All refusal words exist already in `core.js` (REFUSALS, _2, _3). Every call can be sent twice and gives the same state.

**The key.** In `huntEnd` (`core.js:146`), beside the lines that note fallen tale foes: when `out.won && !out.again && out.giant === 'ashyoke'` and after `fresh()` `e==0 && key==0` and no castle: `key = 1`, `x.part('tales')`, `out.key = 1`. `out.giant` is also set after a lost fight, therefore all three conditions. The page never says "I have a key".
A friend who fights along sends an own hunt and gets an own key: right.

**Pay.** First round ever (`n` was 0): `x.give({ crystals: 12, dumplings: 4, lanterns: { sky: 1 } })`, and the story page is complete (`tales.ice = 5`; `helpTale` itself gives no goods, so nothing is paid twice). Later rounds: 5 crystals. Nothing for freeing, walking, replay, or a friend's castle. Ashyoke's own reward stays as it is.

**Princess walk.** `walkTale` refuses `ice` with `not_ready` unless `isStanding`. Other princesses are not touched. When both `tales.guest` (another princess) and Eira follow: the guest goes home first, with her normal goodbye.

### A3. Conductor `echo/snow.js`
`createSnow(X, { land, busy })`, started by `main.js` in the lands `peak`, `isles`, `skerry` (and wherever `e==1` or `b==1`, for the followers). First load: this file only, ≤ 6 kB; everything else by `import()` when near: cage parts under 60 m of the yard, wood parts under 46 m of the trail, coast parts under 70 m of H, far castle in the whole land. Dropped 24 m further out.
State machine per land:
| land | shows |
|---|---|
| peak | cage always while `e==0`; way up only when `key==1` and Ashyoke is down. **The picture follows the state**: key==1 on arrival means the shields hang already and he is not there |
| isles | trail while `b==0` |
| skerry | land always; two figures at their waiting places when 2; castle when it stands; button `b_rise` when both 2 and `castle.build()` is ready |
| all | followers when 1, except in houses, fights, arenas and the park (time does not count there) |
Exports `near` (one button at a time, same form as `parts.tales.near`: `{id, icon, label, name, x, z, d, use()}`), `view` (for the camera), `run` (true = no monster notices you: over the footprint local |x| ≤ 24, |z| ≤ 26, over the cage way while key==1, and during the film), `stop()` for the stuck list, `level` (floor the player is on, for the indoor camera).
**Film start, in this order**: 1 `castle.build()` ready and song loaded or 8 s passed (then it runs without sound on its own clock); 2 no other scene running (`show()` returns silently when one is: check the same condition first); 3 `call('rise')`; 4 on `ok` `X.show(() => film.play(…), 120)`; while waiting she kneels. No answer in 6 s: "try_again", nothing starts, nothing is lost. If the page dies in the film: the castle stands at the next visit.
**Fights inside the footprint.** All `C.more` solids vanish while you fight. So: `run` keeps monsters calm; a fight that still begins (a friend's, an open one) puts the player at `player` (0,24.5 local) first; at the end of any fight the solids come back and the player is put at `player` if he is inside a wall or floor.
**Day over while somebody is inside**: at `until` the solids stay for the 20 s of melting and the player sinks softly with the floor picture off: he is put at `player` under a short cloud of snow (.4 s), then `melt`.
**Indoors**: `cam.indoors` 1, `cam.walls` = the castle solids with `wall`, `cam.view = {dist 3.0, up 1.5}`; in the spiral dist 2.4 so the lens stays inside r 3.35. All back to 0/null on leaving.
**Friends.** In the hi packet (`echo/mates_say.js:121`) one more field `z: [until, base]`. Receiver: two whole numbers, `until` ≤ now + 24 h 5 min, `base` ≤ now + 5 s and ≥ now - 24 h 5 min, else ignored. Friends see **only the far form** of that castle (`far.show`), no solids, no reward, and the song from a distance while `now - base < 96 s`. Own castle wins; otherwise the one that stands longest. When their own castle does not stand and they walk within 40 m, the friend's castle fades to a mirage of light. (Decision: walking in a friend's castle costs a second copy of all solids and one more way to fall; it can be added later.)

### A4. Words, `echo/snow/texts.js`, English and Chinese only
Until T 78 of the film nobody says her name. The label above the cage is "The girl in the cage / 笼中的姑娘", afterwards "Eira / 霜澜".
| key | English | 中文 |
|---|---|---|
| hint_book | The frost side of Ebbstone Coast is empty. High above the bull on Giants' Mountain somebody in rags hums, in a cage. | 退潮石岸的霜雪之地空了。巨兽山牛将的头顶上，笼子里有个衣衫褴褛的人在哼歌。 |
| hint_tove | My sister is gone. She never came back over the snow. The fishermen talk of a cage in the sky, above a bull. | 我姐姐不见了，再没从雪地回来。渔夫们说，牛将的头顶上，天上挂着一只笼子。 |
| hint_nets | No frost on the nets for weeks. Nobody hums on the snow any more. | 渔网好久没结霜了，雪地上也没人哼歌了。 |
| cage_name | The girl in the cage | 笼中的姑娘 |
| cage_far | Up here! Please, be careful of him! | 我在上面！小心他！ |
| cage_fight | Do not look at me. Look at him! | 别看我，看着他！ |
| key_drop | He dropped a key of ice. It is still cold. | 他掉了一把冰钥匙，还是冷的。 |
| key_up | The old shields are coming down. Jump up! | 旧盾牌落下来了，跳上来吧！ |
| b_open | Open the cage | 打开笼子 |
| free_1 | You came... I had nearly forgotten the sky. | 你来了……我都快忘了天空的样子。 |
| free_2 | My name? He took it, I think. I only have a song left. | 我的名字？好像被他拿走了。我只剩下一首歌。 |
| free_3 | Please, take me home. | 请带我回家吧。 |
| b_follow | Follow me | 跟我来 |
| b_wait | Wait a moment | 等一下 |
| b_again | Tell me again | 再说一遍 |
| home_1 | Home is by the sea, where the sand turns white. | 我的家在海边，沙子变成白雪的地方。 |
| home_2 | A very old turtle sleeps under the snow there. | 那里的雪下面，睡着一只很老很老的石龟。 |
| home_3 | Black stones stand along the shore, and somebody mends nets. | 岸边立着黑石头，有人在补渔网。 |
| goal_1 | Find the home she remembers | 找到她记忆中的家 |
| goal_2 | Bring her to the frost side of Ebbstone Coast | 带她去退潮石岸的霜雪那边 |
| wrong | It is lovely here. But the wind does not know me. | 这里很美，可是风不认识我。 |
| right | I can smell the salt... This is the sea! | 我闻到盐的味道了……就是这片海！ |
| tired_e | I know the way from here. I will wait at home! | 从这里我认得路了，我在家等你！ |
| tired_b | Bu-lu! (He rolls home by himself.) | 咕噜！（他自己滚回家了。） |
| at_home_1 | This is it. And yet... only snow. | 就是这里。可是……只剩下雪了。 |
| at_home_2 | Please, I need my little one. Tuantuan, my snowman. | 求求你，我需要我的小伙伴，雪人团团。 |
| at_home_3 | He ran into the Whispering Woods to look for me. Where he walks, frost flowers grow. | 他跑进低语林找我去了。他走过的地方，会开出霜花。 |
| at_home_b | He is here already? He waited for me all this time! | 他已经在这儿了？他一直在等我！ |
| pal_goal | Follow the frost flowers in the Whispering Woods | 跟着低语林里的霜花走 |
| trail_1 | A frozen flower, in this warm wood. | 这么暖和的林子里，有一朵冻住的花。 |
| trail_2 | A little brass bell hangs on the branch. | 树枝上挂着一只小铜铃。 |
| trail_3 | Two small notes... quite near. | 两声小小的音符……很近了。 |
| pal_odd | One of these mushrooms is shivering. | 有一朵蘑菇在发抖。 |
| b_pal | Say hello | 打个招呼 |
| pal_pop | Bu-lu! | 咕噜！ |
| pal_feather | He keeps an ice feather under his bowl. He points at the sky, far away. | 他的碗下面藏着一片冰羽毛。他指着远远的天上。 |
| b_walk | Walk with me | 跟我走走 |
| both_1 | Tuantuan! You kept my feather. | 团团！你一直留着我的羽毛。 |
| both_2 | My hands remember something... Listen. | 我的手想起了什么……你听。 |
| b_rise | Let her sing | 听她唱 |
| try_again | The wind took the first note. Once more? | 风把第一个音吹走了，再来一次？ |
| b_skip | Skip | 跳过 |
| name | Eira | 霜澜 |
| b_replay | See it again | 再看一遍 |
| after_1 | Come in. This door never closes to you. | 进来吧，这扇门永远为你开着。 |
| after_2 | It stays until the sun has gone round once. | 它会一直在，直到太阳走完一圈。 |
| after_tea | I made tea. It never freezes when you are here. | 我泡了茶。你在的时候，它从不结冰。 |
| after_slide | Tuantuan found a faster way down. | 团团找到了更快的下楼办法。 |
| melt | The ice goes back to the sea. Somewhere, an old chain rattles... | 冰回到了大海。远处，旧锁链又响了…… |
| friend | {name}'s palace of ice | {name}的冰宫 |

When she says what: home_1 at 0 s, home_2 at 20 s, home_3 at 45 s after "Follow me"; goal_1 until 90 s, then goal_2 and the map mark. "Tell me again" says all three and gives goal_2 at once. In any other land than skerry: `wrong` once per land, 6 s after arrival. On arrival in skerry: `right`. `at_home_b` instead of `at_home_2/3` when he is there already.
Story page of the tale `ice` (`echo/rules/tales.js:69-80`, words only): title "The Snow Knows Me / 雪认得我"; `clue` = hint_nets; text "She had been taken far from home and had lost her name. You opened the cage and found the one who kept her feather. Then she sang, and the snow knew her. / 她被带到离家很远的地方，连名字也丢了。你打开了笼子，找到了替她留着羽毛的伙伴。她一开口唱歌，雪就认出了她。"; later "The chair is cold, the tea is not. Stay a while. / 椅子是冷的，茶是热的，多坐一会儿吧。" Unfinished: the page shows only `hint_book` under an empty frame.
Map marks (`C.marks`, form as in `echo/peak_way.js:43-44`): cage (peak) from the first hint until freed; bowl hat (isles) after at_home_3 or hint_tove when e>0; plum lattice window (skerry) from goal_2 on and while the castle stands.

### A5. Shared files, only you change them
| file | place | change |
|---|---|---|
| `echo/rules/core.js` | `act` :131+, `huntEnd` :146 | `async snow(x)` → `goSnow`; the key |
| `echo/rules/tales.js` | :69-80; `walkTale` :150 | words; `ice` only while standing |
| `echo/rules/tale_foes.js` :15 | home of `ice` step 1 | (-28, 0, -12) |
| `supabase/functions/echo/server.js` :5 | list of static imports | add `./rules/snow.js`; the copy is made by `node tests/echo/copy.mjs` |
| `echo/tales.js`, `echo/tales/ice.js` | who is drawn | the old ice block and dune things are no longer drawn. **Tove belongs to `land.js` (B)** |
| `echo/guest.js`, `echo/mates_guest.js` | | no second Eira while one of ours is drawn |
| `echo/bellwater/wilds.js` | `createWild({… hold})` | new option `hold: () => boolean`. While true: not created, `body()` null, `awake()` false, not visible. `lend/lent` (a friend's fight) keeps working |
| `echo/peak_yard.js` | :41-43 | `hold: () => parts.snow?.holds?.()`; `won(r)` also calls `parts.snow?.fell?.(r)` |
| `places/skerry.js` :55 | homes rime1, rime2 | new places, then `node tests/sky/lands.test.mjs --write` |
| `echo/skerry.js` :46 | net menders | `snowClue` first |
| `main.js` | close list ~:50; stuck list :203 `'snow'`; near button ~:251 (copy the `tales` line); updates ~:322; `cam.view` ~:325 (`parts.snow?.view` first); `FILES` ~:399 `snow: 'createSnow'`; the skip list for park and house | |
| `look.js` | beside `tint` :663 | new `veil(name, k)`: an override that is **not** eased and wins over `over` in the call of `lightOf` at :648 while k > 0; `U.night` = max(.., k when name is 'moon'). `tint` jumps when you go from one name to another, so the film does not use it |
| `echo/folk.js` :145-153 | the person P | `row()` → the Float32Array piece of this person's bone row (for the cover) |
| `echo/beach/dj.js` :49, `echo/beach/party.js` :14 | `audio.quiet` | through one counter `audio.hush(on, who)` in `audio.js`; quiet while the set is not empty |
| `echo/mates_say.js` :121 | hi packet | field `z` |
| `files.js`, `early.js` | generated | `node art/sky/files.mjs` |

**Joining with others.** `origin/claude/w-house` (entrances of giants, `combat/entrance_lands.js`) changes `wilds.js`, `peak_yard.js` (he sleeps instead of sits) and `echo/skerry.js`. Your changes there are few: when that branch is in the newest release branch, merge the release into `claude/w-snow` at gate 1 and gate 2 and put your lines on top; never copy its files by hand. Do not take in work that is held back by the lead.
`places/skerry.js` changes the version of the fights (`HUNT_VERSION`): page and service must go live together. Say so in your hand-over; you do not deploy.

### A6. Work order
(a) rules and tests; `K` with stubs of all parts; page switches `?snow=cage|key|pal|both|rise|day|melt` (local test page only) → (b) walk the whole quest with boxes for figures → (c) merge A, B, C, D, F, E in this order, a picture and all tests after each → (d) gate 1 and gate 2 (section 2.5) → (e) phone measuring, drop list.

### A7. Tests
- `tests/echo/snow.test.mjs`: both orders; key only from a true win (won, lost, fled, repeated answer, other giant); every call twice; `rise` pays once, refused with 1/2, refused before 60 s; 23 h 59 stands, 24 h 00 fresh with n kept; walk time cannot be shortened by a wrong number (NaN, negative, 1e9, string) and never grows; `far` from a wrong place; old saves: no `snow` key, `ice` 0, 1-4, 5; guest `ice` ends on open; other tales untouched; both copies of the rules equal.
- hi field `z`: strings, one number, too far ahead, negative, NaN, arrays of 100.
- `tests/sky/snow_flow.test.mjs`: conductor with stub parts through all states, also: dispose in the middle of every state leaves no solids and no scene children; `show()` refused → `rise` not sent; key==1 on arrival → shields there, giant away.
- Must stay green: `tests/echo/{tales,saves,server,rules,giants,hunt-open,replay-edge}.test.mjs`, `tests/sky/{skerry,skerrok,ashyoke,lair-again,lair_open,beach,sleet,lands,minimap,together,friends,files,parse,english,tales_faces}.test.mjs`. If one must change, say which line and why.

### A8. Accepted when
The whole quest can be played from hint to melt without help, in both orders, with the connection cut at any point; nothing that was done is lost; no button of ours covers another; first load + ≤ 6 kB; all tests above green.

