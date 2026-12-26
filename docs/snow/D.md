# BUILDER D: PALACE OF ICE

This text and the git repository are all you need. Sections 0-2 are the same for all six builders; your own part is section D, after them. Read all of it before you begin.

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

## D. THE PALACE OF ICE

**You own**: `echo/snow/castle.js`, `castle_plan.js`, `ice.js`, `shapes.js`, `far.js`, `assets/snow_ice.webp`, `art/sky/snow/ice_sheet.py`, `tests/sky/snow_castle.test.mjs`. Everything is made in code. No Blender needed.

### D1. Character
Not a bundle of western spires. A **winter palace**: broad, calm, in steps, sweeping roofs, one slender crown over the middle.
- **Raw below, fine above.** The foot, the two rear towers and the corners are raw blue glacier: big broken faces, dark depth, white edges. Out of that rock the fine palace grows: roofs and high walls of **overlapping ice feathers** (the same hand as her quilted white skirt), round openings (moon gate), lattice in the old "cracked ice and plum blossom" pattern (冰梅纹).
- Colour: deep sea blue in the thick foot, clear jade-blue in the middle, milk and rose light on the edges, **honey light inside**, so that it says home and not cold.
- An own floor on each level: hall = cracked ice with plum blossoms and the round moon mirror in the middle; gallery = waves; terrace = feathers; sky terrace = the moon with its shadow. Nowhere a six-pointed star.
- **Chandeliers, plural**: the great lotus lamp in the hall (3 rings r 2.8 / 2.0 / 1.2 at y 10.8 / 11.6 / 12.3 over the axis (0,-1.5), 36 ice petals); one smaller lotus in each gallery (x ±8.4, y 12); one in the moon pavilion (y 24). All from the same petal. 24 small breath lanterns between them. The light of the lamps on floor and walls is painted (vertex colours), no real lamps.

### D2. The plan. This list is tested: copy it into `castle_plan.js`
I walked it with the real `sim.js` of the game: ground → hall 4.6 s, → gallery 11.5 s, → terrace 15.5 s, → sky terrace 20.5 s, and all back down; the slide from the terrace to the forecourt 4.6 s. 170 solids (limit 180).
Local coordinates (x - Hx, z - Hz), y absolute. `y` = top, `h` = thickness. For a ramp in x direction `ux=1` and `lhz` is the half length.
```js
const {sin,cos,abs,PI}=Math, D=PI/180;
export function solids(){const L=[],box=(n,x,y,z,hx,hz,h,o={})=>L.push({kind:'box',name:n,x,y,z,hx,hz,h,...o}),cyl=(n,x,y,z,r,h,o={})=>L.push({kind:'cyl',name:n,x,y,z,r,h,...o});
 const ramp=(n,x,z,hx,hz,y0,y1,ux,uz,o={})=>L.push({kind:'ramp',name:n,x,z,y:Math.max(y0,y1),y0,y1,hx,hz,ux,uz,lhx:ux?hz:hx,lhz:ux?hx:hz,h:1,...o});
 cyl('shelf',0,0,0,19,6);
 ramp('stair',0,11.5,5,3.5,0,4.2,0,-1); for(const s of[-1,1])ramp('stairrail',s*5.3,11.5,.3,3.5,.9,5.1,0,-1,{h:1.9});
 box('plinth',0,4.2,-2.5,13,10.5,4.2);
 cyl('plinthback',0,4.2,-12.5,4.4,4.2);
 for(const s of[-1,1]){box('front',s*5.95,13.5,6,3.85,.4,9.3);
  box('side',s*10,13.5,-1.5,.4,7.9,9.3);
  box('back',s*6.6,13.5,-9.6,3.0,.3,9.3);
  for(const z of[3.9,.3,-3.3,-6.9])cyl('col',s*5.6,13.5,z,.45,9.3);
  box('gallery',s*8.4,9.4,-1.6,1.2,7.7,.4);
  box('galrail',s*7.3,10.4,-.4,.1,6.5,1);
  cyl('que',s*13.5,22,6,1.8,22);
  cyl('rear',s*12,30,-10,1.8,30);
  (s<0?box('terpar',-6.9,18.4,-1.6,.12,6.7,.9):box('terpar',6.9,18.4,.2,.12,4.9,.9));
  cyl('crownfoot',s*2.6,30.6,-5,.45,4.4);
  box('bridgerail',s*.95,26.9,-7.4,.08,1.4,.7)}
 box('lintel',0,13.5,6,2.1,.4,4.3);
 box('galback',0,9.4,-8.2,7.2,1.1,.4);
 box('galbackrail',0,10.4,-7.2,7.2,.1,1);
 box('roof',0,15.5,-1.75,9.6,7.55,2);
 box('terrace',0,17.5,-2.15,7,7.15,4);
 box('terparf',0,18.4,4.9,7,.12,.9);for(const s of[-1,1])box('terparb',s*4.5,18.4,-9.2,2.5,.12,.9);
 for(let i=0;i<6;i++){const a=(30+60*i)*D;
  cyl('pav',4.0*sin(a),25.6,-1.5+4.0*cos(a),.18,8.1)}
 cyl('sky',0,26.2,-1.5,4.6,.6);
 box('bridge',0,26.2,-7.6,.85,1.7,.5);
 for(let i=0;i<16;i++){const a=(22.5*i)*D;if(i===8)continue;
  cyl('skypost',4.45*sin(a),26.9,-1.5+4.45*cos(a),.3,.7)}
 ramp('chute',11.5,-6,4.5,1.2,17.5,13.2,1,0,{surf:'slide'});
 box('chuteturn',17.1,13.1,-6,1.2,1.3,.6,{surf:'slide'});
 ramp('chute',17.1,4.6,1.2,9.4,.25,13.1,0,-1,{surf:'slide'});
 ramp('chuterail',11.5,-7.3,4.5,.12,18.3,14.0,1,0,{h:1.4});
 ramp('chuterail',11.5,-4.7,4.4,.12,18.3,14.0,1,0,{h:1.4});
  box('chuterail',17.1,14.3,-7.4,1.3,.12,1.6);
  box('chuterail',18.4,14.3,-6,.12,1.4,1.6);
 ramp('chuterail',18.4,4.6,.12,9.4,1.1,14,0,-1,{h:1.4});
 ramp('chuterail',15.8,4.8,.12,9.2,1.1,13.9,0,-1,{h:1.4});
 cyl('pillar',0,27.4,-12.5,.9,23.2);
 for(let i=1;i<=61;i++){const a=(-45+30*i)*D;
  cyl('step',2.3*sin(a),4.2+.36*i,-12.5+2.3*cos(a),1.05,.3)}
 for(let j=0;j<24;j++){const g=(j*15+540)%360-180,a=j*15*D,x=3.6*sin(a),z=-12.5+3.6*cos(a);
  if(abs(g)<=30)for(const[lo,hi]of[[7,9.1],[12,17.2],[20.1,25.9]])cyl('skin',x,hi,z,.14,hi-lo);else cyl('skin',x,27.2,z,.14,23)}
 return L}
```
What it means:
| part | measures |
|---|---|
| stair | z +15 → +8, y 0 → 4.2, 10 m wide; one ramp as solid, 14 steps drawn, in the middle a 2.4 m carved slab (a crane over waves); rails like frozen lips of water |
| plinth | x ±13, z -13…+8, top 4.2, round back; its foot is a wave that rose and froze; **falls**: a frozen curtain left and right of the stair |
| que towers | (±13.5, 6), 22 and 19 m high (the solid may stay 22), two eaves, not to be entered |
| gate | round moon gate r 2.6 in the front wall z +6, way 4.2 m wide |
| hall | x ±9.6, z -9…+5.6, floor 4.2, ceiling 13.5, open at the back to the spiral; 8 columns with a frozen lotus foot |
| gallery | y 9.4 on both sides and across the back |
| spiral | middle (0,-12.5), 61 steps on radius 2.3, .36 m each (no jump needed), skin of 24 slim posts at r 3.6, open in front at the four levels |
| terrace + pavilion | y 17.5; six slim posts, an open round moon ring toward the coast |
| rear towers | (±12,-10), 30 and 26 m, raw glacier |
| sky terrace | y 26.2, r 4.6, bridge from the spiral |
| crown | an **arch on two feet** (±2.6, -5) so that the bridge stays free; over it one slender tower with three thinning eaves up to **45 m**; finial: a clear drop with a light |
| slide | from the terrace at local (7,-6) outward over the right wing, then forward, ending at (17, 15) on the snow. One way only: you cannot climb it |
All solids of walls and columns get `wall: true, lens: true` as `echo/castle.js:190-212` does, so the indoor camera (3.0 m, in the spiral 2.4 m) stays inside. `lens.js` does not turn boxes: use no `yaw`.
Headroom in the spiral is 4.3 m a turn. Whoever falls lands on roof, plinth, snow or in the sea (normal rescue).

### D3. Growth, all in the vertex shader
Two attributes: `aAnchor` vec3 (where it grows from: always lower, or nearer to its mother part), `aBirth` vec3 (t0, seconds, kind). One uniform `uT` (seconds of the song; 999 = finished).
```glsl
float k = clamp((uT - aBirth.x) / aBirth.y, 0., 1.);
float soft = 1. - pow(1. - k, 3.); soft += .06 * sin(k * 3.14159) * (1. - k);
float b = min(k / .38, 1.), burst = 1. - pow(1. - b, 4.); burst += .09 * sin(clamp((k - .38) / .62, 0., 1.) * 9.4) * (1. - k);   // up in half a second, over the top, settles
transformed = mix(aAnchor, transformed, aBirth.z > .5 ? burst : soft);
```
Before its birth a part has no size and costs no pixels. Edge light: strongest at k .1-.7, gone .6 s after. Inside a module t0 spreads by height and distance over the first 70 % of its time (`burst`: over .25 s), so it climbs and unfolds and never pops.
How to put it in: clone the toon material; keep its `onBeforeCompile`, call it first, then add the uniform and replace `#include <begin_vertex>` with itself plus the lines above; give an own `customProgramCacheKey` (pattern `world.js:71`). One program for all ice; after END a variant without the growth lines may be used.
- **The eruption, T 48-54.** This is the moment of the whole quest. `rear` (48): the two raw towers and blocks beside them shoot 15-20 m out of the snow, leaning outward, with broken edges. `shell` (49.5): the thick corners and walls of the hall, in one hit. `upper` (51): a crown of raw blocks round terrace height, the highest just under y 22. Between the hits each block settles .8 s. Snow falls off their heads (E). The fine parts (walls, eaves, lattice, feathers) later grow out of this rock and cover most of it, not all.
- **The disc.** The round moon mirror (r 2.8) in the hall floor lifts off at T 62 and carries her and Tuantuan up to y 26.2 at T 71, `disc()` gives its place (LIFT in cues.js). It passes the lamp at T 65.3-65.7: the rings of the great lotus open their petals outward to r 3.4 from 63.9 and are fully open at 64.6 (her head reaches the lowest ring at 64.7); they close behind her by 67.5. It passes the ceiling at T 66.0, on the first word of the line "I have come home, the door is open", the terrace at 67.1, and locks into the ring of the sky terrace at 71. So ceiling and terrace grow as rings with a hole r 3.0; behind her a new pane freezes over each hole (1.2 s). A new pane also closes the floor of the hall.
- **Eaves** (63-69) fold **outward**, storey after storey, each just after the disc has passed, like a hand that opens. There is no closing roof.
- `lit(k)`: lights go on from the foot (y 0) to the crown (y 46): lattice windows, breath lanterns, eave corners, crown, honey gold. In the film k = (T-78)/12. On later evenings of the day storey by storey at dusk.
- `melt(k)`: points sink and round off, colour runs to water, from the top down; 20 s.
- `time(T)` is pure: T 50 looks the same coming from 0 or from 96.

### D4. Building it cheaply
- **One merged, indexed mesh per zone**, one material: `foot` (plinth, stair, falls, que), `rock` (raw blocks and rear towers), `hall` (inside), `roofs` (eaves, terrace, pavilion), `spiral`, `crown`. 5-7 calls. No InstancedMesh per part.
- Feathers are mostly painted relief on the sheet; real feathers only on the edge rows that you see against the sky (about 14k triangles together).
- Lattice: flat sheets with `alphaTest`, never blending. No transmission, no extra pass, no sorted glass.
- `ice.js`: colours from the vertices (hollow, height, honey light from inside), a rim, **false depth** (the sheet read twice with a small view-dependent shift: bubbles and cracks lie deeper), one glint. Opaque. See-through only: halos of the lamps (1 call, `lights()` of `echo/habitat/shapes_b.js`) and the breath of light in the gate (1 call).
- `assets/snow_ice.webp` 512x512 ≤ 60 kB: feathers, cracked ice, relief, lattice; painted by your own Python script.
- `build()`: in slices of at most 6 ms a picture; starts when both are at home.
- **Shadows on medium**: the palace itself casts none; one simple box form (≤ 400 triangles) casts for it. No outline.
- `view('out')`: inside parts off, except the glow through the lattice. `view('in')`: outer roofs, towers, crown off, and tell A that land and beach guests may rest. Switch in the gate and at the exits of the spiral, no visible jump. On terraces: `out`, spiral inside off.
- `far.js`: ≤ 3 calls, ≤ 6k triangles: the same outline, feather rows and glowing windows painted, crown light as a sprite. Used beyond 90 m, for the last wide shot of the film and for a friend's palace. The lit windows and the crown must shine **through evening haze** at 90-130 m (fog of the game off by half for the light sprite).
- For each mesh: `userData.always = true` and `geometry.userData.lite` as in section 2.3.

### D5. Budget (low / medium)
| view | calls | triangles |
|---|---|---|
| palace from outside | ≤ 9 / 10 | ≤ 50k |
| inside the hall | ≤ 9 / 9 | ≤ 45k |
| sky terrace, looking over the coast | ≤ 8 | ≤ 35k of ours |
| far | ≤ 3 | ≤ 6k |
Never more than two layers of blending over each other.
**Stop rule**: build the grey palace first, with real sizes, growth and the final number of triangles. Measure from `open`, hall, sky terrace, `beachview`, and the film at T 52 and T 90, low and medium. Over the budget: first make it lighter, then make it beautiful. Do not polish before that.

### D6. Order
1 grey palace with `time(T)`, solids, triangle table → 2 one finished piece (gate + column + roof corner + lamp) in evening light for gate 1 → 3 the rest → 4 far form → 5 lights, melt, slide.

### D7. Tests and pictures
- `tests/sky/snow_castle.test.mjs`: walk with `newRunner/createRace` (as `walk()` in `tests/sky/skerry.test.mjs`): forecourt → hall → gallery → spiral → terrace → sky terrace and back; slide down; the camera ball r .3 at 2.4 m behind the runner in the spiral never leaves r 3.35; solids ≤ 180; none of them reaches `open`, `player`, `eira`, `pal`; every id of GROW exists in the mesh; every anchor lies on or below its part; `time` pure; triangles per zone; `dispose` leaves nothing.
- Pictures (low and medium): grey: T 20, 34, 45, 48.4, 50, 52, 58, 65.5, 70, 88, 96 from one place; then with paint the same; hall; great lamp from below; gallery; spiral; sky terrace outward; the slide; from the beach by day, evening and in mist; from the farthest place of the coast; half melted; one upright.

### D8. Accepted when
The eruption makes you lean back. When the lamps open you get goose flesh. Everything you saw in the film is really there and you can stand where she stood. Beside Coral Beach and the Slag Yard it looks made by the same hand, and by nobody else's.
