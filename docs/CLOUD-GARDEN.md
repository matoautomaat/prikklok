# Cloud Garden (Wolkentuin / 云上花园) — the plan

A 3D anime platform game inside Prikklok, for the staff of Chen's Garden, on their own phones in the browser.
It replaces nothing yet: Wok Wars stays live until the owner says so. Code: `web/sky/`, Blender scripts: `art/sky/`,
tests: `tests/sky/`. Working title; keep the name in ONE place (`texts.js`).

## What the owner asked for (their words count)
- "rethink the whole game, use everything i gave you now"; "it doesnt have to be mountain"; "make my current avatar different and art style".
- Look: the artistic level of a premium 3D anime fantasy game (existing games are only a reference for direction and
  quality). Sophisticated cel shading, richly detailed fantasy places, floating islands, ancient architecture, waterfalls, lush plants,
  magical machinery; vibrant but balanced colour; soft shadows, fog, light rays; stylised PBR/hand-painted surfaces; depth.
  "Avoid generic Roblox-style graphics, primitive geometry, cheap cartoon assets and inconsistent textures."
- Characters: original, professionally designed; fluid run, sprint, jump, climb, slide, land; blending; dynamic hair, clothes and
  accessories; expressive faces and poses; feet and hands where they belong; wind trails, magical energy.
- Play: "build and perfect the movement controller before designing the complete map: controlling the character must be fun on five basic
  platforms". Pillars: movement, obstacles that need different skills, teach -> test -> master, three lines (safe / balanced / shortcut)
  that part and meet again, juice, fair and instant retries, progression that is only cosmetic, places with their own mechanics.
  They showed Fall Guys, Astro Bot and Super Mario Odyssey: joyful, readable, a surprise every few seconds, things react to you.
- Earlier complaints that stay HARD LIMITS: not easy to navigate; too many pop-ups; too fast; controls too big; camera too buggy;
  running in circles; laggy. And: "more challenging, more realistic visual, higher quality", "it can be faster".
- Everything original: no names, characters, logos, music, maps or models of any existing game. No fan service: everybody is an adult
  and fully dressed.
- Dutch and Chinese only. No loot boxes, no real money, no streaks, no link with work, hours or pay. Rewards are cosmetic.

## The idea
Chen's Garden floats above the clouds, held up by one colossal golden ginkgo tree with the restaurant pavilion in its crown. At night
the wind blew the light out of the garden's lanterns. You are a courier of the garden: run, glide and climb from island to island, light
lanterns on the way, and ring the gong in the crown. The tree is in view from the first second: you always know where to go.
Six places, each with its own time of day, its own mechanic and its own colour:
1 Lotus Landing (morning; meadow, moon gate, pond; run, jump, second jump, umbrella) · 2 Waterfall Terraces (rails, slides, long jumps,
steam) · 3 The Jade Clockwork (gears, ladles, pistons, wall-jump shaft) · 4 Lantern Roofs (roof running, ropes, cloths that bounce) ·
5 The Broken Sky (floating rocks, columns of wind, gliding) · 6 The Golden Tree (roots, stairs round the trunk, golden hour, the gong).

**First delivery = a slice: places 1 and 2 complete, about 170 m, at final quality**, with two characters, to be judged by the owner on
their own phone (a private page). Only when that feels and looks right do we build the rest.

## The characters
Five, all adults, all on the same skeleton (`art/sky/rig.py`), drawings in the lead's `concept/`: LAN the courier, BO the cook, YUE the
lantern keeper, SHAN the gardener, and MEI (asked for by the owner): an elegant tea-house hostess and fan dancer with black cat ears, long black
hair with a peony, a peony-red embroidered silk dress over ivory silk trousers, jade sash, folding fan. Graceful, feminine, dignified.
The slice starts with LAN and BO; MEI is the third, then YUE and SHAN. Mei's ears turn and tilt with what she does (loose bones `x_ear_l`, `x_ear_r`).
She also has a long black cat tail (owner's wish): modelled apart in Blender, from under the back slit of the dress, six loose bones `x_tail_1..6`;
it sways while running, streams behind in a dive, curls up when idle, puffs up at a fright, and balances to the other side in turns and on rails.

## The space
Metres, y up. The way goes towards -z, always (never in circles); the camera looks there by itself. The islands are WIDE (20 to 45 m)
so you roam, find things and choose a line; x stays within -36..36. Coins draw the lines. Falling = back on your feet in a second.
Phones hold about 45 to 90 m of detail; beyond that simple shapes, then painted distance.

## The hands (done: `sim.js`, measured in `tests/sky/moves.test.mjs`)
Stick + two buttons: JUMP and ACTION. A third button only while you carry something.
| move | how | what it does |
|---|---|---|
| run | stick | 7 m/s, up to speed 0.12 s, still 0.1 s |
| jump | tap / hold | 0.9 m / 1.9 m high, 6 m far |
| second jump | jump in the air | up to 3.4 m high, 9 to 10 m far |
| umbrella | keep holding after the second jump (or press again) | sinks 2.1 m/s, goes 8.2 m/s, at most 2.6 s; full again on the ground or in a column of wind |
| slide | action on the ground | 10.4 m/s for 0.6 s, 0.7 m tall; downhill it keeps going and gets faster while held |
| long jump | jump during a slide | 8.5 m far, 1.4 m high |
| dive | action in the air, once | 11 m/s, +3.5 m; ends in a belly slide |
| spring | jump during that belly slide | keeps the speed; right on time (first 0.1 s) = 'perfect', a bit more |
| wall slide / wall jump | against a wall >= 1.5 m high | sinks 3 m/s; jumps 1.8 m up and away; between two walls 2 to 4 m apart you climb |
| pull up | jump against an edge | up to 2.7 m with one jump, 3 m with two; speed stays |
| rail, rope, steam column, springy cloth, cracked jar/door (dive or slide through it) | touch it | see kit.js: rail(), vine(), lift(), bounce, crack |
Speed above 7 m/s stays for a while and bends with the stick. Kindness: 0.14 s after an edge, 0.18 s before a landing, corners push you
past, edges you just miss lift you up. Do not change `sim.js` constants without the tests; report a wish instead.
Fields of a runner `p` the picture can read: x y z vx vy vz yaw ground(solid or null) air(s since ground) slide belly dive long wall wallT wnx wnz
sinking kick climb mantle rail vine sway(rope angle) glide silk(0..2.6) roll lift stun flip emote emoteT safe dead done jumps power.
Things to collect: `C.coins` {x,y,z,got}, `C.lanterns` {x,y,z,yaw,lit} (light up when you run past, events `lantern`), `C.gems` {x,y,z,got} (golden dumplings, secrets, event `gem`);
`p.coins p.lights p.gems` count them.
Events in `W.ev` each step: jump{k: jump|long|spring} jump2 land{v,dive,look} slide dive perfect wall{nx,nz} touch mantle glide fold lift rail grab letgo
smash bounce coin hit respawn cp finish ... (grep emit( in sim.js).

## Files and who owns them (nobody edits a file of somebody else; ask for what you miss in your report)
- `sim.js`, `kit.js`: the rules and the bricks (lead). `kit.js land()` = an island: `s.sd(x,z)` signed distance to its edge (negative inside),
  `s.top(x,z)` height of the ground, `s.h` how thick, `s.x0..z1` box round it. The picture must be made FROM these functions, so feet stand
  on what you see (visual ground within 3 cm of `top`, outline within 15 cm of `sd = 0`).
- `look.js` (LOOK): light, sky, clouds, fog, toon materials, picture effects, quality tiers.
- `nature.js` (NATURE): island meshes, grass, flowers, trees, water, waterfalls, rocks, leaves in the wind.
- `pieces.js` + `assets/garden.pack` + `art/sky/garden.py` (ARCHITECTURE): buildings, bridges, gates, lanterns, machines, platforms.
- `places.js` (LEVEL): the world: solids, dangers, coins, lanterns, secrets, checkpoints, and `C.decor` (what to place where).
- `people.js` + `assets/people.pack` + `art/sky/people.py` (PEOPLE) and `art/sky/moves.py` + `assets/moves.pack` (MOVES).
- `fx.js`, `audio.js` (JUICE). `main.js`, `world.js`, `camera.js`, `input.js`, `ui.js`, `texts.js`, `sky.css`, `profile.js` (PLAY).

## How the parts fit (contracts)
Plain ES modules, no build step, no CDN, no eval, no inline handlers (CSP). `import * as THREE from '../vendor/three-0.188.0/three-wok.min.js'`
(a bundle with GLTFLoader, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass, SMAAPass, mergeGeometries, cloneSkinned, gunzipSync;
use only what it exports). Models: GLB from Blender, gzipped as `.pack` (see `art/wok/pack.py`), loaded with `loadPack(name)` from `look.js`.
```js
// look.js
export const TIERS = { high: {...}, medium: {...}, low: {...} };
export async function loadPack(url) -> gltf                       // gunzip + GLTFLoader.parseAsync
export function createLook(renderer, scene, camera, { tier }) -> {
  U,                       // shared uniforms: { time, sunDir, sunCol, shade, skyTop, skyLow, fogCol, fogNear, fogFar, me (vec3 of the player), wind }
  toon(o) -> Material      // o: { map, color, vertexColors, kind: 'stone'|'wood'|'cloth'|'metal'|'roof'|'leaf'|'skin'|'hair'|'plain', side, alphaTest, sway: 0..1, rim, glow }
                           // cel shading in 2 to 3 soft steps with coloured shadow, rim light, fog, received shadows; works on Mesh, InstancedMesh and SkinnedMesh; cached by options
  outline(mesh, width) -> Mesh   // a thin coloured outline (inverted hull), scaled with distance; skinned meshes too
  sky, sun, hemi,          // already in the scene
  mood(k, amount),         // 0 morning, 1 late morning, 2 clear noon, 3 lantern dusk, 4 storm light, 5 golden hour; blends
  follow(x, y, z),         // the shadow box follows the player
  setTier(t), resize(w, h, dpr), render(dt), dispose() }
// nature.js
export async function createNature(look) -> { build(C, group) , update(t, dt, me), dispose() }   // everything of C.solids kind 'land', C.decor names it owns (trees, rocks, flowers, reeds), C.water, C.falls
export const NATURE = ['tree_round', 'tree_gold', 'tree_maple', 'bamboo', 'bush', 'rock_a', 'rock_b', 'rock_c', 'reeds', 'flowers', 'lotus_small', 'islet_far']
// pieces.js
export const PIECES = { name: { kind: 'box'|'cyl'|'none', hx, hz, r, h, note } }  // size of what you stand on; top at y = 0 of the model, model origin in the middle of the top
export async function createPieces(look) -> { parts(name) -> [{ geometry, material }], make(name) -> Group, has(name), dispose() }
// places.js
export function makeCourse({ level }) -> C      // C.solids[i].look = a piece name, 'grass' for land; C.decor = [{ name, x, y, z, yaw, s }]; C.water = [{ x, y, z, blobs }]; C.falls = [{ x, y, z, w, drop, yaw }]; C.paths = [{ pts: [[x, z], ...], w }] (stone path drawn on the land)
// people.js
export async function createPeople(scene, look) -> { list, make(id, look, { label, me }), dress(c, look), play(c, clip, fade), pose(c, p, x, y, z, yaw, dt, t, extra), detail(c, far), remove(id), clear() }
export const PEOPLE = { lan: {...}, bo: {...} };  look = { who: 'lan'|'bo', palette: 0..5, umbrella: 0..5 }
// fx.js
export function createFx(scene, look) -> { on(event, p, W), trail(c, p, dt), burst(kind, x, y, z, o), update(dt, camera), dispose() }
// camera.js
export function createCamera(camera) -> { follow(p, dt, { lookX, lookY, C, still, snap }), ... }
```
## Performance (a normal Android phone of three years old, and an iPhone 11)
medium: 60 frames a second at a pixel ratio of 1.3; at most 120 draw calls and 220 000 triangles in view, no full-screen effects except one cheap
pass; the first view within 6 MB of download. high (computers, new phones): 250 calls, 600 000 triangles, soft shadows, bloom, light rays.
low: 90 000 triangles, no shadows. Everything repeated is instanced and culled by cell. No allocation per frame. No stutter when something first appears.
## Working rules
Look at your own work: render it in the real game look (screenshots with Playwright; software drawing is slow, so small sizes), put it next to the
design drawings and the owner's pictures, and improve until it holds up. Say honestly what is not good yet.

# Version 2 (22-12-2026): what the owner said after playing on a phone, and the plan
Their words: "it's still a bit clunky"; "the characters don't look high definition"; "make the gameplay a bit smoother, everything a bit more
high quality, it's not polished yet"; "the camera: can you make it follow the guy more, now I have to turn the camera each time"; "add more
levels; it's nice to explore, but there's no real where to go; make it more like a platform where you go up; or make it a race with someone,
and do it with friends". All earlier hard limits stay (easy to navigate, few pop-ups, not too fast, small controls, calm camera, no circles, no lag).

What we found: a phone never got more than 1.3 pixels per point (its screen has 3), a weak one 1.0 without shadows or outlines, and the speed
keeper went down to 0.6 of that. The shadow map is redrawn every second picture, so pictures take turns being light and heavy: that is the clunkiness.
The camera only came back by itself towards -z, slowly, and never followed the runner.

## The game now
Five climbs up to the crown of the golden tree. Every climb goes UP and ends at a gong at the top you can see from the start. The normal game is a
RACE: a countdown at the gate, seven rivals (computer runners who look like Lan, Bo, Mei... with names), a thin line at the side that shows how far
everybody is, a podium, stars, and the next climb opens. The same race with friends in a room (`net.js`, up to 8, empty places filled by rivals).
Looking around without a clock stays possible per climb. Best times and stars are per person on the device. Stars: 1 = you made it, 2 = top three,
3 = under the gold time. Nothing is ever lost, no streaks, no payment.
| key | file | place | light (mood) | new here | goes up |
|---|---|---|---|---|---|
| lotus | places.js | Lotus Landing + Waterfall Terraces | morning | run, jump, umbrella, slide, steam | 0 -> about 14 m |
| clockwork | places/clockwork.js | The Jade Clockwork: inside and around a giant water clock | clear noon | gears, ladles, pistons, wall-jump shafts | about 35 m |
| roofs | places/roofs.js | Lantern Roofs: a town on the slope at dusk, everything lit | lantern dusk | roof running, ropes, springy cloth, kites | about 35 m |
| sky | places/sky.js | The Broken Sky: rocks, ruins and wind above the storm | storm light, breaking open | columns of wind, gliding, falling stones | about 45 m |
| tree | places/tree.js | The Golden Tree: roots, bark, balconies, stairs along the trunk, the crown | golden hour | everything together | about 55 m |
A climb takes a good player 50 to 75 s and a first-timer about two minutes. 'Up' must be felt: look back and you see where you came from, far below;
the gong shines above you. The way still goes towards -z (a tower is climbed in steps that lean towards -z, never round and round), x within -36..36.

## Contracts of version 2
- `courses.js`: `PLACES[i] = { key, load() }`. A place module exports `makeCourse({ level }) -> C` (level 1 mild, 2 normal, 3 wild: only dangers and rivals
  change), `WORLD`, and for its own models `PIECES` (sizes, same form as pieces.js) and `PACK = '<key>'` -> `assets/<key>.pack` + `assets/<key>.webp`
  (made with the tools of `art/sky/garden_kit.py` / `garden_tex.py` / the packing in `garden.py`; sheet 2048 x 4096 or smaller; both together at most 900 kB).
  Everything of the garden (pieces.js, nature.js) may be used too. `await w.load(module)` before `w.build(C)`. Look at one: `play.html?place=roofs`.
- `C.way = [{ x, y, z, s }]`: the main line (from the main nodes, not the side lines), s = metres along it. `C.progress(p)` follows that line, so height counts
  too. `C.along(x, y, z, near) -> { s, x, y, z, yaw, pitch }`: the nearest point and which way the line goes there. The camera, the rivals and the line at the side use it.
- `C.rivals`: how many metres a second the seven rivals average per level is decided in sim.js; every place must be finishable by them on all three levels.
- Every place has 12 to 20 lanterns, 5 or 6 golden dumplings, checkpoints every 20 to 30 m, three lines that part and meet, a floor under most first tries.
- `me.name` and `net: { url, key }` come into `start()` from the app; without them the button for friends is not shown.
- Sharpness first: the figure and what is near must be crisp on a phone (aim: 2 to 2.5 pixels per point on a good phone, never under 1.5; save on what is
  far, on see-through layers and on shadows instead). Every picture must cost the same: no work that comes every second picture.
