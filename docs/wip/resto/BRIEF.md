# Restaurant round of WOLKENTUIN (云上花园): brief for all makers
We rebuild the owner's real restaurant, Chen's Garden, in real size inside the game: house, garden, terrace, guests, servers, and a new playable person, Xin. An earlier version was lost before it was saved, so SPEED and SAVING count. The owner wants: accurate from the 3D pictures, lively, people eating, servers, things to do and to discover, smooth on an iPhone, high quality.

## Where
- Repo /home/user/prikklok, branch feature/resto (checked out; everybody works in this one folder). NEVER commit, push, switch branch, stash or reset: a script saves the whole folder to GitHub every 3 minutes. So keep files that others import in a working state.
- The game: web/sky/ (three.js, plain JS modules, no build, strict CSP: no inline style/script, no eval). Blender scripts: art/sky/. Tests: tests/sky (`node --test tests/sky/<x>.test.mjs`).
- Scratch: S=/tmp/claude-0/s/315604982439/scratchpad . Your own folder: $S/rb_<maker>/ (work files, renders). Keep $S/rb_<maker>/NOTES.md up to date every ~10 minutes (what is done, what is next, commands to go on): it is saved too, somebody may have to take over.
- Python with Blender: $S/blend/bin/python (bpy 5.3.1, numpy, pillow, scipy). Heavy commands (browser, Blender renders, bakes) go through `bash $S/slot.sh <command>`: three doors for 4 cores. Every command under ~1 minute; split longer work and run it in the background. No GPU: Playwright chromium with --use-angle=swiftshader --enable-unsafe-swiftshader; `require('playwright')` works anywhere.
- Look at your own pictures (Read an image) and compare with the real photo before you call something done. Phone size: 390x844, deviceScaleFactor 2.

## The real place ($S/resto/)
views/*.jpg: straight pictures cut from the four 360 pictures: A = south room (warrior, arch to the veranda, split-stone wall), B = outside front on the car park, C = bar room, D = front room north. panoA-D.jpg are the full ones (`python3 -I crop.py panoC.jpg <yaw> <pitch> <fov> out.jpg` cuts another view). sat_grid.jpg = from above with a 5 m grid, north up. sheet_garden.jpg and site/43*,45*,47*,51* = terrace, pond, outdoor bar, vending machines. site/12* = the sign. site/18* = buffet. site/19-42 = the dishes. maps3.jpg = a laid table.
PHOTOS ARE ONLY FOR LOOKING: never as a texture, never in the repo, never uploaded anywhere. No likeness of any guest or staff member. No brands, no logos, no number plates (the parasols are plain black, cars are made up). The restaurant's own name and signs are allowed: "CHEN'S GARDEN", 华丽宫酒楼, CHINEES RESTAURANT, CHINEES 2 GO AUTOMAAT, GROOT TERRAS EN SPEELTUIN.

## The plan = data, shared by all
web/sky/places/resto_plan.js (AT, HOUSE, DOORS, ROOMS, BAR, TABLES, SEATS, toWorld, inRoom; owner: INSIDE) and web/sky/places/resto_yard.js (car park, terrace, pond, pavilion, play things, signs; owner: GARDEN). Read positions from there, never copy numbers. Owners may improve numbers after looking at the pictures (some seats are still too close to a wall: INSIDE repairs that first), but keep the names and shapes of the exports. Metres of the site: x east, z south, y up; 0,0,0 = car park in front of the middle of the facade; the site is its own island south of the meadow, AT = where it stands in the world.

## Style
Same as the game: warm, painted, soft, a bit storybook, high quality; look at art/sky/garden_kit.py, garden_tex.py, isles.py (shapes with a painted atlas, baked shade in vertex colours) and at the game itself. Recognisable in one look for somebody who works there every day: right proportions, colours, order of things.

## Who makes what (files are yours alone unless said)
| maker | makes |
|---|---|
| HOUSE | art/sky/resto_house.py -> web/sky/assets/resto_house.pack + .webp; web/sky/echo/resto_house.js: `createRestoHouse({ w, look, at })` -> { group, update(dt, cam, night), inside(k), solids, lights, dispose }. The house from outside, signs, letters, machines, elephants, ramp, car park, cars, street edge, beech hedge |
| GARDEN | art/sky/resto_garden.py -> resto_garden.pack + .webp; web/sky/echo/resto_garden.js: `createRestoGarden({ w, look, at })` -> { group, update, inside(k), solids, lights, seats, dispose }. Terrace, tables, parasols, pond with koi, timber bar with light letters, lounge with pandas, lawn, trampoline, swing (moving part apart), slide, table tennis, basket, hedges, plants, light strings |
| INSIDE | art/sky/resto_in.py -> resto_in.pack + .webp; web/sky/echo/resto_in.js: `createRestoIn({ w, look, at })` -> { group, update(dt, cam, night), show(on), food(seatId, kind|null), solids, seats, lights, dispose }. All rooms. Food kinds: noodles curry rice babi scampi dumplings soup duck rolls drink |
| XIN | the third playable person, from the owner's drawing: art/sky/people_parts/xin_*.py, assets/people/xin_*.webp, own pack assets/xin.pack loaded only when needed; people.js (yours), looks menu, profile |
| CROWD | guests and servers: art/sky/crowd.py -> crowd.pack + .webp; web/sky/echo/crowd.js: `createCrowd({ w, look, at, seats, food, plan })` -> { update(dt, me, cam, night), serve(seatId, kind) -> promise, taken(seatId), hold(seatId, on), greet(), near, dispose } |
| PLAY | what you can do there + its sounds: web/sky/echo/resto_play.js: `createRestoPlay({ W, C, w, look, fx, audio, ui, me, at, plan, yard, inn, garden, crowd, store, lang })` -> { near, update(dt), use(), stop(), busy, pose, dispose }; web/sky/echo/resto_sound.js: `createRestoSound(audio)` |
| ALIVE | life and discoveries in the whole world and round the restaurant: art/sky/alive.py -> alive.pack + .webp; web/sky/echo/alive.js: `createAlive({ w, C, look, at, audio, fx, store, me })` -> { near, update(dt, cam, night), use(), dispose } |
| PLACE | the island and the road to it in web/sky/places/isles.js, solids, loading, showing/hiding, camera indoors, map, wish, zone film; the only one who edits main.js, world.js, camera.js, places.js, net.js, texts.js, sky.css, sim.js; puts all parts together; writes tests/sky/resto.test.mjs |
Texts (nl + zh, short) you need: give them to PLACE in $S/rb_place/TEXTS.md (one line: key | nl | zh). Changes you need in a file of somebody else: write them in $S/rb_<owner>/REQUESTS.md; read your own REQUESTS.md now and then.
PLACE starts with a simple stand-in for every part (guarded imports: a part that is missing is left out), so everybody can see their part in the real game early: `python3 -m http.server` in web/ and play.html, ask PLACE's NOTES.md how to jump straight to the restaurant.
solids: array of { kind: 'box'|'cyl'|'ramp', x, y, z, hx, hz, h, r, yaw } in metres of the site (y = top), plain data that can be read without three.js: put them in your js file as `export const SOLIDS` built from the plan. Doors stay open. Walkways at least 1.1 m.

## Limits (iPhone)
Near the restaurant the whole picture <=120 calls and <=220k triangles, restaurant part: outside near <=60k triangles / 16 calls for HOUSE+GARDEN together, seen from far <=6k / 4; inside <=45k / 10; crowd <=30k / 8; alive <=8k / 4; Xin like Lan and Bo. Download: each pack <=450 kB, each picture <=300 kB (phone sheet *_s.webp half size, see art/sky/phone.py), nothing of it in the first view: loaded when you come near. Memory +25 MB at most, everything disposed when you walk far away. Merge meshes, instance repeats, one atlas per part. No new shadow lights; night glow = emissive in the atlas/vertex colour and at most the lights that w.lights already offers.
Walls: one-sided or fading, so the camera always sees you indoors; the roof and what lies above the rooms hide when you are inside.

## Rules that always hold
Dutch and Chinese only in the game. No real people, no gambling, no money, no link with work, hours or performance. Nothing outside web/sky, web/sky.css, art/sky, tests/sky is touched. No contact with the live database. No names, project details or e-mail in anything sent outside; no brand or game names in prompts. Do not overengineer: less code, readable, comments in the style of the files that are there.
