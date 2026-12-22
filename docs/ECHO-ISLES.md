# ECHO ISLES (22-12-2026)
The platform game Cloud Garden (`docs/CLOUD-GARDEN.md`) becomes a creature-collecting adventure: a calm, beautiful world you walk through for 5 to 15
minutes after work, meeting magical creatures called Echoes. The owner's brief in short: explore freely with the movement we have; meet wild creatures
that behave naturally; befriend them with Resonance Crystals; three companions walk with you; train, evolve; teams of three fight automatic battles
against machine opponents and colleagues; everything is kept per person on the server. Low effort, simple controls, satisfying, never punishing.
"Prioritize making this core loop genuinely enjoyable before expanding."

First version = the owner's "initial development scope": one polished world, 12 species (each young and grown), collection, companions, evolution,
automatic battles, progress on the server, battles against colleagues' saved teams. NOT now, only kept possible in the data: trading, live battles,
boss fights together, building in the sanctuary, more worlds.

Hard limits from earlier (the owner's words): easy to navigate, few pop-ups, not too fast, small controls, calm camera that follows by itself, no lag,
sharp on a phone, "not polished yet" is the complaint to kill. No names, creatures, music, screens or maps of existing games. Dutch and Chinese.
No link with work, hours or pay. No streaks, no daily duty, nothing lost by staying away, no payment, no loot boxes. People are adults, decently dressed.

## A visit
1. You start at the camp with your companions around you. No start menu with choices: one touch and you walk.
2. In the world creatures graze, sleep, play, hide. Running at a shy one scares it; standing still makes a curious one come to you.
3. Near one a small button appears: **Vriend worden**. It costs one crystal. The creature sings three notes: rings close around it, tap when they touch.
   Any rhythm will do a little, a good one more. Then the crystal flies, turns three times, and lights up: a friend. Or it hops away, and next time that
   kind trusts you a bit more. (The server decides.) No fight needed.
4. You find crystals, dumplings (snacks = experience) and shards (for growing up) on your way, in jars, on ledges, behind waterfalls.
5. At an **echo stone** (one in each area) you play an automatic 3 against 3: first the keepers of the isles, and teams of colleagues who want that.
6. A creature that is ready grows up: a short beautiful moment. New faces in the collection. Then you stop whenever you like; everything is kept.
First visit: choose one of three (Bambas, Vonkel, Porsela) at the camp; the first two wild ones nearby are easy; with three friends the stones wake up.

## The twelve (`web/sky/echo/rules/species.js`; drawings: `docs/echo-isles/<id>.webp`, large: the lead's `isles/beasts/<id>.png`)
vonkel, theepo (ember) · porsela, zijdra (tide) · bambas, mosso (bloom) · vliero, tingel (storm) · dakko, geodor (stone) · lumi, inkra (dusk).
Families circle: ember > bloom > stone > storm > tide > ember; dusk stands outside. Roles: attacker, guardian, support. Four numbers: health, power,
defense, speed. Rarity common/uncommon/rare/mythic. Tempers brave/calm/playful/proud/shy: a small number and a big difference in behaviour.
The drawings are ours; follow them closely, except: grown Vonkel has no burning mane but a collar of wax drops with a few small candle flames on it.

## The world (`places/isles.js`), about 170 x 170 m of floating islands, open in all directions
| area (`key`) | what | light |
|---|---|---|
| `camp` | the sanctuary isle in the middle: pavilion, pond, camp fire, the notice stone; your other creatures live here | warm morning |
| `meadow` | wide flowering hills round the camp, low cliffs, a brook: the first friends | clear |
| `grove` | the whispering grove: huge old trees, always dusk under the leaves, glowing mushrooms, lanterns that wake up as you pass, fireflies | glowing dusk |
| `falls` | the thousand falls: terraces, waterfalls you walk behind, pools, rainbow; built from the garden of version 1 (islands D, E, F) | bright, misty |
| `ember` | the kiln hills: maples, steam columns that lift you, brick kilns, warm pools | golden |
| `crags` | the crystal crags: high floating rocks, gems in the cliffs, wind columns, long glides, a view over everything | cool, windy |
| `moon` | a small hidden isle, reached by gliding from the top of the crags: the ink pool | moonlight, mist |
The colossal golden ginkgo stands far behind it all, seen from everywhere. Roads are wide and easy: nobody needs a skilful jump to see all areas except
`moon` and the treasures. Who likes jumping finds shortcuts, ledges and treasure (the garden's moves all work). Falling = back on your feet where you last stood.
Time: a day of the isles lasts 24 minutes (morning 7, noon 6, dusk 5, night 6), weather changes every 12 minutes (clear, breeze, rain, mist, storm); both follow
from the clock on the server, the same for everybody, and decide who shows itself. Nothing is ever only today: every condition comes back within hours.

## Files and owners (nobody edits another's file; wishes go in the report)
| who | files |
|---|---|
| PICTURE | look.js world.js herd.js nature.js device.js fx.js assets.js plain.js, assets/look, assets/fx, assets/nature*, art/sky/look.py nature.py fx.py |
| FEEL | camera.js input.js sim.js kit.js moves.js, art/sky/moves.py, assets/moves.pack, tests/sky/moves.test.mjs, tests/sky/feel.test.mjs |
| BODY | people.js, art/sky/people.py, art/sky/people_parts, assets/people*, tests/sky/people.test.mjs |
| ISLES | places/isles.js, tests/sky/isles.test.mjs |
| CRAFT | pieces.js, assets/isles.pack + .webp, art/sky/isles.py |
| BEASTS | echo/beasts.js, art/sky/beasts/kit.py, echo/beasts/<id>.js, art/sky/beasts/<id>.py, assets/beasts/<id>.pack |
| RULES | echo/rules/*.js, supabase/functions/echo/*, supabase/echo.sql, tests/echo/* |
| LIFE | echo/wild.js echo/pack.js echo/nav.js echo/befriend.js echo/arena.js, tests/sky/life.test.mjs |
| GAME | main.js ui.js texts.js sky.css icons.js profile.js audio.js play.html play.js echo/store.js, tests/sky/play.test.mjs |

## How the parts fit
Coordinates and engine as in CLOUD-GARDEN.md (metres, y up, 60 steps a second, everything that moves follows from the time). New:

**C, the world** (ISLES): as before (`solids, decor, water, falls, paths, coins, lanterns, gems, checkpoints`...) made with `kit.js`, and
`C.open = true` (free roaming: no finish, no order of checkpoints; sim.js puts you back where you last stood safely),
`C.areas = [{ key, x, z, r, y, mood, name }]` (`C.areaAt(x, z)`: the nearest; replaces zones by z), `C.start = { x, y, z, yaw }`,
`C.homes = [{ id, area, x, y, z, r, slots, kind: 'grass'|'water'|'ledge'|'air'|'wood' }]` places where wild ones live (each r a flat or gently sloped, open spot),
`C.finds = [{ id, area, kind: 'crystal'|'dumpling'|'shard'|'chest', x, y, z }]` (about 60; ids never change),
`C.stones = [{ id, area, x, y, z, yaw, r }]` echo stones, with an open round of at least 9 m radius beside them for the battle,
`C.perches = [{ x, y, z, yaw }]` at the camp, where your other creatures sit or lie,
`C.trails = [{ from, to, pts: [[x, y, z], ...], w }]` the wide roads between areas (the map, the camera and lost companions use them).
Coins of version 1 are not used; lanterns still light up as you pass (light and a sound, nothing to count).

**Beasts** (`echo/beasts.js`):
```js
export async function createBeasts(look) -> {
  load(id) -> Promise, ready(id) -> bool,            // fetches assets/beasts/<id>.pack once; both forms in it
  make(id, stage, { hue = 'plain', me = false }) -> B, free(B),
  update(dt, t, camera), dispose() }                 // all creatures: pose, springs, blink, level of detail
B = { id, stage, root, r, h,                         // THREE.Object3D (add it to the scene yourself), radius, height
  place(x, y, z, yaw, pitch = 0), walk(speed, turn = 0),   // m/s: chooses the gait itself, feet do not slide
  do(name, { then, at } = {}),                       // 'hop' 'call' 'happy' 'eat' 'sleep' 'sit' 'look' 'play' 'attack' 'special' 'hit' 'faint' 'wake' 'grow' 'idle'; then() at the end; at(): the moment it hits
  busy, mood(name), lookAt(x, y, z) | lookAt(null),  // 'calm' 'happy' 'closed' 'worried' 'keen' 'sad'
  glow(0..1), fade(0..1), scale(k) }
```
`echo/beasts/<id>.js` holds what is special about one kind (gait numbers, springs, idles, attack and special as key poses): data, few functions.
Budget: near at most 7000 triangles, light version 1200 (`_lo`), at most 26 bones, 2 draw calls with outline (3 with flame or glow), pack at most 150 kB
for both forms. Colour in the points of the mesh, borders of colours along edges of the mesh: razor sharp at any size, no smudges. Eyes: own pieces with
their own small sheet or shader (blink, moods, highlight). Up to 14 in view on a phone.

**Rules** (`echo/rules/`, no DOM, no three.js, no Date.now(), no Math.random(): time and seed come in; the server runs the very same files):
```js
species.js   SPECIES BY_ID FAMILIES ROLES RARITY TEMPERS ABILITIES HUES MAX_LEVEL
grow.js      statsOf(creature) -> { health, power, defense, speed }, xpFor(level), addXp(creature, n) -> { creature, ups }, canGrow(creature, shards), levelled(creature, level)
clock.js     skyAt(ms) -> { phase, k, weather, day }              // phase 'morning'|'noon'|'dusk'|'night', k 0..1 within it
wilds.js     wildsAt(ms, homes) -> [{ id, home, slot, species, stage: 0, level, temper, hue, seed, until }]   // same for everybody; windows of 6 minutes, homes change one after another
battle.js    createBattle({ seed, a, b }) -> { units, t, step() -> events[], act(side, i) -> bool, over, winner }   // 10 steps a second, side 0 = you; same seed + same acts = same battle
core.js      createCore(db) -> { run({ staff, action, args, now, roll }) }          // everything the server does, on a small db interface; tests and play.html use one in memory
homes.js     the homes and finds of the world as plain data, written by ISLES' test script from places/isles.js (the server cannot load the world)
```
A creature: `{ id, species, stage, level, xp, temper, hue, at, from }`. Actions (all answers carry `rev` and the parts of the state that changed):
`hello` {} · `start` { species } · `befriend` { wild, taps } · `gather` { ids } · `team` { fight: [3 ids], walk: [0..3 ids] } · `feed` { id, n } · `grow` { id } ·
`release` { id } (gives shards; never your last three) · `rivals` {} · `duel` { vs } -> { duel, seed, a, b, vs } · `duelEnd` { duel, acts } (the server plays the
battle again and decides) · `share` { on } (your team can be fought by colleagues; off until you say yes) .
Colleagues are shown with first name and team only, never with times or how much they play. Everybody fights at the same level in a friendly battle (`levelled`).

**Store** (GAME, `echo/store.js`): `createStore({ call, id }) -> { state, on(fn), do(action, args) -> Promise }`; `call(action, args)` is given by the app
(`start({ root, lang, me, onExit, opts, call })`) and goes to the edge function `echo`; without `call` (play.html) it runs core.js in the browser with a memory db.
Shown at once, corrected by the answer; a dropped connection says so quietly and tries again; nothing is lost.

**Life** (LIFE):
```js
createWild({ W, C, w, beasts, me }) -> { set(list), update(dt, t), near -> { wild, B, d } | null, take(id), scare(id), dispose() }
createPack({ W, C, w, beasts, me }) -> { set(creatures), update(dt, t), calm(on), greet(), at(id) -> B, dispose() }          // the companions
createNav(C) -> { free(x, y, z, r), next(from, to, r, o) , floor(x, z, y) }                                                    // cheap steering round what stands there
createBefriend({ w, beasts, ui, audio, fx, cam }) -> { play(wild, B, { taps -> Promise<answer> }) -> Promise<answer> }
createArena({ w, C, beasts, fx, ui, audio, cam }) -> { play({ stone, a, b, seed, vs, auto }) -> Promise<{ acts, winner }>, stop() }
```
A creature is never inside you, a wall or another creature; never floats over the grass; never pops in or out in sight.

**Server**: tables `echo_players`, `echo_creatures`, `echo_duels` (`supabase/echo.sql`: only additions, RLS on, nothing for anon/authenticated), edge function
`supabase/functions/echo` (session token -> `app_private.current_staff`, one transaction with a row lock per call, limits on size and pace). The rule files are copied
next to it by a script; a test proves the copies are the same. Nobody but the lead puts anything on the real server.

## Performance (as in version 2 of CLOUD-GARDEN.md)
Sharp: 2 to 2.5 pixels per point on a good phone, never under 1.5; MSAA; every picture costs the same; at most 120 calls and 220 000 triangles on a phone with
creatures and companions; first view within 6 MB, the rest of the world and the creatures come while you walk, without a hiccup; memory stays flat.
