# ECHO ISLES (22-12-2026)
The platform game Cloud Garden (`docs/CLOUD-GARDEN.md`) becomes a creature-collecting adventure: a calm, beautiful world you walk through for 5 to 15
minutes after work, meeting magical creatures called Echoes. The owner's brief in short: explore freely with the movement we have; meet wild creatures
that behave naturally; befriend them with Resonance Crystals; three companions walk with you; train, evolve; teams of three fight automatic battles
against machine opponents and colleagues; everything is kept per person on the server. Low effort, simple controls, satisfying, never punishing.
"Prioritize making this core loop genuinely enjoyable before expanding."

First version: one polished world, 12 species (each young and grown), wild ones that live there, befriending, three companions that follow, growing up,
automatic battles (keepers, wild ones, colleagues' saved teams, also when they are not there), **a sanctuary of your own where your creatures live, play and can be
admired**, a handful of wonders that surprise you, progress on the server. The owner's newest words: "Build a beautiful, functional and enjoyable game",
"fun, relaxing, easy to learn", "alive and full of surprises", "take initiative, experiment, surprise me", "refine it until it feels genuinely fun",
"do not overengineer". NOT now, only kept possible in the data: trading, live battles, boss fights together, visiting, more worlds.

**The name (the owner, 22-12-2026: "keep it all for the same app, you don't have to name it separate"):** this is the same game in the same app, not a new one. Everywhere a
player can read it, it keeps the name it has: **Wolkentuin / 云上花园** (`texts.js`, `name`). "Echo Isles" is only our word for this version in code and notes: never on a screen,
no title screen, no logo. The creatures may be called Echo's in the texts; the world is "de eilanden / 群岛".

Hard limits from earlier (the owner's words): easy to navigate, few pop-ups, not too fast, small controls, calm camera that follows by itself, no lag,
sharp on a phone, "not polished yet" is the complaint to kill. No names, creatures, music, screens or maps of existing games. Dutch and Chinese.
No link with work, hours or pay. No streaks, no daily duty, nothing lost by staying away, no payment, no loot boxes. People are adults, decently dressed.

## A visit
1. You start at the camp with your companions around you. No start menu with choices: one touch and you walk.
2. In the world creatures graze, sleep, play, hide. Running at a shy one scares it; standing still makes a curious one come to you.
3. Near one a small button appears: **Vriend worden**. It costs one crystal. The creature sings three notes: rings close around it, tap when they touch.
   Any rhythm will do a little, a good one more. Then the crystal flies, turns three times, and lights up: a friend. Or it hops away, and next time that
   kind trusts you a bit more. (The server decides.) No fight needed.
4. You find crystals, chests and food for your animals on your way, in jars, on ledges, behind waterfalls (see: Food for the animals).
5. At an **echo stone** (one in each area) you play an automatic 3 against 3: first the keepers of the isles, and teams of colleagues who want that.
6. A creature that is ready grows up: a short beautiful moment (camera, light, music). New faces in the collection. Stop whenever you like; everything is kept.
7. At home on the camp isle all your creatures live: they sleep, eat, chase butterflies, play in pairs. Pet one, feed one, put something you found (a swing, a
   fountain, a lantern tree) on one of the places, and take a photo.
Always something small ahead: a light column on a find, a companion that stops, sniffs and points at a hidden treasure, a song in the distance, the giant passing by.
Moments of 1 minute (gather, pet), 5 minutes (befriend one, one battle) and 15 minutes (cross the isles, a wonder, grow one up) all feel complete.
Rare and mythic ones do not give themselves away: they show up at the right hour or weather and want to see your team first (one won sparring match); then trust
comes easily. Rarity is knowing where and when, never bad luck: trust per kind only rises, after a few tries it is certain.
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
Wonders (`C.wonders`, made by WONDER; each one a surprise, none a duty): `giant` a peaceful sky creature as big as an isle, with trees and waterfalls on its back,
sails past the crags and the falls once every isle day, singing low: you can land on it and ride along; `sleeper` a hill in the meadow is a stone creature
asleep: it breathes, and opens one eye when you play its three notes; `upfall` a waterfall that flows up into the sky and carries you; `under` the forest that hangs upside down
beneath the crags, seen while gliding, with a ledge; `choir` singing stones: repeat the
little tune and a gate of light opens; `trail` paw prints of light that lead to somebody rare.
The colossal golden ginkgo stands far behind it all, seen from everywhere. Roads are wide and easy: nobody needs a skilful jump to see all areas except
`moon` and the treasures. Who likes jumping finds shortcuts, ledges and treasure (the garden's moves all work). Falling = back on your feet where you last stood.
Time: a day of the isles lasts 24 minutes (morning 7, noon 6, dusk 5, night 6), weather changes every 12 minutes (clear, breeze, rain, mist, storm); both follow
from the clock on the server, the same for everybody, and decide who shows itself. Nothing is ever only today: every condition comes back within hours.

**Arriving in a zone** (the owner, 22-12-2026: "multiple zones... you should see the character and then zoom out, boom, like you're in a new zone, with a text what zone you have arrived...
each time you enter a new zone a small cinematic... like wow"). Every area is a zone with a name in both languages. Each time you go into another one, `echo/arrive.js` plays: close on your
character (from the front, wind in hair and clothes, a small look up), then the camera shoots back and up into a wide picture of the zone with its landmark, a musical hit, the name large and
beautiful with a thin line under it, and it settles behind you again. About 5 s the first time, 2.5 s later, a tap skips it, never twice when you walk to and fro over a border.

**As smooth as a computer** (the owner, same day: "look at ways to make it just as smooth as playing on a computer... as smooth, as high quality"): even times between pictures come first
(60, and 120 where the phone can), then sharpness, then richness. Nothing may hiccup: not a new zone, not a creature that comes in, not a battle, not a cutscene.

## Food for the animals (27-12-2026)
Food comes from exploring, first quests, stories and chests; never from ordinary fights. All of it is in one place: FOOD in `rules/treasures.js`.
- **Snack** (`bag.dumplings`, a dumpling): 26 points of growth, for everybody. **Favourite dish** (`bag.dishes[family]`): 200 for its own family, 80 for another. **Feast** (`bag.feasts[family]`): only for growing up, asked once, never used by accident.
- `DISHES` (42) and `FEASTS_AT` (5) lie once each in the lands, where `hideFood` at the end of `web/sky/kit.js` puts them; `SPRINGS` (one dish per family) come back after 20 hours, `FEAST_AGAIN` gives one more feast of a family at most once in 20 hours, by a giant or by a hard temple (the peaceful way). `MEALS` belong to a quest, a story or a discovery, once. The very first feast (`first`, for the friend you began with, with three of its dishes) comes with your first temple, big chest or step of a story, whichever comes first. The screen never tells of a time or a day: a spring is simply full or not.
- Walking along teaches half. Growing: `STEPS` in `rules/grow.js` (6 a trick, 15 stronger talent and a light, 20 faster ride, 25 talent at its best).
- From before: level and grown form stay, dumplings are snacks, every 18 saved star pieces became a feast every 6 left over a dish, and each piece left after that a snack (once, `renew` in `core.js`). An old open page feeds and grows as before; without a feast the service refuses (`no_feast`).
- On the screen: `food.js` (page, hint, mark on the map), `meal.js` (kneel, bowl, bar), `mates_meal.js` (a friend sees it), `rise.js` (the feast before it grows). Bowls are drawn in `lights.js` (`bowlOf`).
- Never use an id again: `is_dish1`, `is_feast1` and so on are kept in saved games.

## Fewer stones, and the small map (23-12-2026)
- **Stones**: the owner found them too many. Paths are warm trodden earth with grass, and here and there one flat stepping stone (`nature.js` `paving()`, `flag()`: never two together, long pieces without any). Boulders in the meadows only where they carry something (perches, climbing, choir, a pad that needs one to land against). Round water reeds and flowers, few pebbles. Cliffs and hanging islands: moss, grass over the rim, hanging plants (`nMoss` in the cliff shader). A new land: put bushes and flowers, not boulders, to fill a corner.
- **Small map** (`echo/minimap.js`, css part "map" at the end of `sky.css`): the painting of the big map (`echo/map.js`, `M.art()`), made once at 2.5 dots per metre, a tenth of the time of every picture until it is ready, and then only moved by the browser (transform). North up. 92 points on a phone, 150 on a PC or tablet, 76 on the smallest phone. Tap: the big map. Off and on in the book (`settings.minimap`). Away indoors, on rides, in fights, films, photos. `--mini` on `.sky`: the room it takes under the book.
- **Buildings and colours of a land on both maps**: `LAND[key]` in `echo/map.js` (`tint`, `hole`, `on`). A new land gets a line there. The five faces: `assets/people/minimap.webp`.

## Loading (23-12-2026)
The game loads fast because everything the first picture needs is known beforehand. **After any change in `web/sky/assets`, a new `import` at the top of a
game file, or another model standing in a land: `node art/sky/files.mjs`** (two seconds; `tests/sky/files.test.mjs` is red when somebody forgot).
It writes `web/sky/files.js` (the version of every file, made from what is in it), the list of scripts in `web/sky/early.js`, and `base.pack`, `home.pack`
and `more.pack` (cut by `split.mjs` out of `garden.pack` and `isles.pack`: those two stay the source, the game loads the three).
- `early.js`: first the scripts of the loading screen, then the other scripts with the pictures and packs of `first()`. A new file that a land needs before its first picture belongs in `first()`.
- `fetch.js`: always `bytes()`, `picture()` or `loadPack()`, never a bare `fetch`: then the address has its version, the phone keeps the file without asking, and what comes is held against the sha256. Scripts have no version and are always asked for (a 304), so nobody can stay on an old game. There is no service worker, on purpose.
- What only comes later is fetched after the first picture: `pieces.rest()` in `main.js`. `pieces.has(name)` is false until then.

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
| LIFE | echo/wild.js echo/pack.js echo/nav.js echo/befriend.js echo/home.js, tests/sky/life.test.mjs |
| ARENA | echo/arena.js echo/rise.js, tests/sky/arena.test.mjs |
| ARRIVE | echo/arrive.js, tests/sky/arrive.test.mjs |
| WONDER | echo/wonders.js, assets/wonders.pack + .webp, art/sky/wonders.py, tests/sky/wonders.test.mjs |
| GAME | main.js ui.js texts.js sky.css icons.js profile.js play.html play.js echo/store.js echo/photo.js, tests/sky/play.test.mjs |
| SOUND | audio.js echo/music.js, tests/sky/sound.test.mjs |

## How the parts fit
Coordinates and engine as in CLOUD-GARDEN.md (metres, y up, 60 steps a second, everything that moves follows from the time). New:

**C, the world** (ISLES): as before (`solids, decor, water, falls, paths, coins, lanterns, gems, checkpoints`...) made with `kit.js`, and
`C.open = true` (free roaming: no finish, no order of checkpoints; sim.js puts you back where you last stood safely),
`C.areas = [{ key, x, z, r, y, mood, name }]` (`C.areaAt(x, z)`: the nearest; replaces zones by z), `C.start = { x, y, z, yaw }`,
`C.homes = [{ id, area, x, y, z, r, slots, kind: 'grass'|'water'|'ledge'|'air'|'wood' }]` places where wild ones live (each r a flat or gently sloped, open spot),
`C.finds = [{ id, area, kind: 'crystal'|'dumpling'|'chest', x, y, z }]` (about 60; ids never change),
`C.stones = [{ id, area, x, y, z, yaw, r }]` echo stones, with an open round of at least 9 m radius beside them for the battle,
`C.perches = [{ x, y, z, yaw, kind: 'nest'|'grass'|'water'|'rock'|'branch' }]` at the camp (about 14), where your creatures sit, lie or swim,
`C.spots = [{ id, x, y, z, yaw, size: 's'|'m'|'l' }]` 8 places at the camp for the things you put down,
`C.wonders = [{ id, kind, area, x, y, z, yaw, r, ... }]` where each wonder is (the giant: `pts`, its closed route round the world, and `period: 1440` seconds),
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
grow.js      statsOf(creature) -> { health, power, defense, speed }, xpFor(level), addXp(creature, n) -> { creature, ups }, canGrow(creature) (only the level), levelled(creature, level)
clock.js     skyAt(ms) -> { phase, k, weather, day }              // phase 'morning'|'noon'|'dusk'|'night', k 0..1 within it
wilds.js     wildsAt(ms, homes) -> [{ id, home, slot, species, stage: 0, level, temper, hue, seed, until }]   // same for everybody; windows of 6 minutes, homes change one after another
battle.js    createBattle({ seed, a, b }) -> { units, t, step() -> events[], act(side, i) -> bool, over, winner }   // 10 steps a second, side 0 = you; same seed + same acts = same battle
core.js      createCore(db) -> { run({ staff, action, args, now, roll }) }          // everything the server does, on a small db interface; tests and play.html use one in memory
homes.js     the homes and finds of the world as plain data, written by ISLES' test script from places/isles.js (the server cannot load the world)
```
A creature: `{ id, species, stage, level, xp, temper, hue, at, from }`. Actions (all answers carry `rev` and the parts of the state that changed):
`hello` {} · `start` { species } · `befriend` { wild, taps } · `gather` { ids } · `team` { fight: [3 ids], walk: [0..3 ids] } · `feed` { id, n } · `grow` { id } ·
`spar` { wild } (a wild one shows its strength; answer as `duel`; won = trust, for rare ones the condition) · `pet` { id } (hearts 0..5, never fewer; at 3 and 5 a new greeting) ·
`place` { spot, item } (the sanctuary; `item: null` takes it away) · `wonder` { id, tune } (first time a thing for the sanctuary, later a crystal, once per isle day) ·
`release` { id } (gives dumplings; never your last three) · `rivals` {} · `duel` { vs } -> { duel, seed, a, b, vs } · `duelEnd` { duel, acts } (the server plays the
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
createHome({ W, C, w, beasts, me, pieces }) -> { set(creatures, things), update(dt, t), near -> { creature, B, d } | null, pet(id), feed(id), dispose() }     // the sanctuary: who is not walking with you
createArena({ w, C, beasts, fx, ui, audio, cam }) -> { play({ stone, a, b, seed, vs, auto }) -> Promise<{ acts, winner }>, stop() }                      // ARENA
createRise({ w, beasts, fx, ui, audio, cam }) -> { play({ creature, B, x, y, z }) -> Promise }                                                           // ARENA: growing up, about 8 s, can be skipped
createArrive({ W, C, w, cam, audio, fx, me, root, lang }) -> { update(dt, t) -> true while it plays, play(key, { first }), skip(), hold(on), dispose() }      // ARRIVE: sees itself when you enter another area; hold(true) while a battle or befriending runs
createWonders({ W, C, w, look, fx, audio, me, store }) -> { update(dt, t), near -> { id, kind, use() } | null, ground(x, z, y) , dispose() }              // WONDER; what you stand on is made of solids in C
```
A creature is never inside you, a wall or another creature; never floats over the grass; never pops in or out in sight.

**The new things to build with** (`assets/isles.pack`, CRAFT; sizes as in pieces.js, ISLES may count on them):
`echostone` cyl r 0.9 h 2.6 with a ring that lights up (`glow`) · `notice` box 0.9 0.25 h 1.6 · `bridge_w` box 2 4 h 0.5 (wide wooden bridge, 8 m along z, rails low; chain them) ·
`steps` ramp 2 3 rise 2 h 0.8 (worn stone) · `steps_clay` the same in terracotta · `kiln` none, r 2.2, 3.6 high, glowing mouth to +z, solids given · `kiln_s` none, r 1.2, 2 high ·
`jars` none (a stack of blue-white jars, r 1.1, 1.8 high) · `jar_big` cyl r 0.9 h 1.9 · `chest` + `chest_lid` (lacquer box 1 x 0.7 x 0.7, the lid turns at its back edge) ·
`f_crystal` `f_dumpling` (what you find; `f_shard` is still in the file and not placed any more; 0.5 m, origin in the middle) · `elder_a` `elder_b` none (ancient trees 16 and 12 m high, trunk r 1.6 and 1.2, crown from 8 and 6 m) ·
`root_arch` none (root you walk under, opening 4 wide 3.4 high) · `shroom_s` `shroom_m` none, `shroom_l` cyl r 1.5 h 1.6 (glowing; the large one bounces) ·
`gem_s` `gem_m` none, `gem_l` none r 1.6 5 high (clusters) · `gem_step` cyl r 1.3 h 1 (a cut crystal you stand on) · `spire` none (thin rock needle 14 m high) · `windvane` none, turns ·
`inkgate` none (broken round gate, 7 high) · `inkstone` cyl r 1.4 h 0.6 · `campfire` none · `nest` none r 0.8 · `cushion` none · `logseat` box 1.2 0.35 h 0.45 · `lantern_float` none ·
things for the sanctuary, all none: `t_swing` `t_fountain` `t_lanterntree` `t_mill` `t_teatable` `t_drum` `t_crystallamp` `t_tent` `t_pinwheels` `t_koi` `t_moonlamp` `t_kite` (s: r 0.6, m: r 1.1, l: r 1.8).

**Server**: tables `echo_players`, `echo_creatures`, `echo_duels` (`supabase/echo.sql`: only additions, RLS on, nothing for anon/authenticated), edge function
`supabase/functions/echo` (session token -> `app_private.current_staff`, one transaction with a row lock per call, limits on size and pace). The rule files are copied
next to it by a script; a test proves the copies are the same. Nobody but the lead puts anything on the real server.

## The card castle behind a door (`web/sky/echo/cards/`)
A card adventure in the sky castle. Nothing of it is fetched before somebody goes in, except the door.
- `door.js`: the door, twice: in the gate hall and in the village before the gate (no climbing needed). `X.show` runs the game; you yourself stay standing at the door, so going out is only giving the camera back.
- `stage.js`: what you see. The rooms are the castle's own shapes, far away on layer 3 without their front (`hollow`), so the lens never has a wall or a post before it. The light of the room lies over the look for one picture at a time (`shine`/`dim`). Table tells it what happened with `show(ev)`; it answers when the next thing may begin.
- `table.js`, `art.js`: cards, map, rooms to read and touch. `rules.js`, `data.js`: the game itself, no screen, no clock, everything saved after each action.
- Tests: `tests/sky/cards.test.mjs`, `cards_table.test.mjs`, `cards_stage.test.mjs` (everybody in the free part of the picture on six screens; leaving ten times, also in the middle of a blow).

## Performance (as in version 2 of CLOUD-GARDEN.md)
Sharp: 2 to 2.5 pixels per point on a good phone, never under 1.5; MSAA; every picture costs the same; at most 120 calls and 220 000 triangles on a phone with
creatures and companions; first view within 6 MB, the rest of the world and the creatures come while you walk, without a hiccup; memory stays flat.
