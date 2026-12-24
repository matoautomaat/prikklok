# Disney Park

[Visit the park](https://chensgardenplan.netlify.app/sky/play.html?place=park&at=quay&me=park-visit&tier=low&hour=0.4&weather=clear) for a daylight start at Lantern Quay. To reach the park from an existing character, board the ferry at the home island and choose Disney Park.

## Run locally

From the repository root run `python3 -m http.server 3000 --bind 127.0.0.1 --directory web`. This uses the existing local browser game and a dedicated test profile. It does not need the staff app, database, an account or a backend.

- [Daylight visit](http://127.0.0.1:3000/sky/play.html?place=park&at=quay&me=park-visit&tier=low&hour=0.4&weather=clear) starts with the game's first companion at the south entrance. [Night visit](http://127.0.0.1:3000/sky/play.html?place=park&at=quay&me=park-visit&tier=low&hour=0.82&weather=clear) uses the same local profile. Remove the hour and weather overrides for live transitions.
- [Normal start](http://127.0.0.1:3000/sky/play.html?me=park-home) lets you choose a companion. Cross the bridge south of camp. Board the paper-sail boat and choose Disney Park. Back at Lantern Quay, walk south onto the pier to return. The boat leaves immediately on selection. A failed transfer can fall back to the last safe landing.
- Use the arrow keys or WASD, drag to look and press Space to jump. E or the contextual button starts the activity. Space or Camera cycles through the rider's eyes and two follow views. Stop returns to the boarding gate. Einde jumps to the end without a stamp. On a train this means the next station. On Parcel Dash, Space or Spring jumps. The direction buttons latch until pressed again.
- **Three-minute route**. Open Parkkaart and enable Parkpas if desired. Choose Glowriver, board and glance toward the glowing eggs at about 19 s. Ride to the second landing at 55 s. Take a photo via the book. Choose Cinder Run for a 34 s ride, or the plaza for a 32 s performance. Use Veerboot to get back to the quay.
- **Long route**. Walk the avenue, take the west spoke to Ember Mesa, head north to Mistwater and east to the orchard. Turn south for Starworks. Return via the southeast footpath. The elevated railway runs a single stop at a time around eight stations. A separate pedestrian loop follows the inside of the track.
- **Options**. Rustige camera uses the level follow view and respects the operating system motion preference. Stille herhaling suppresses the park score for the replay. Other game sounds can still play. Parkpas is optional. Its stamps, discovery, photo marks and star pin use local profile flags. The three photos are at the plaza, river and Cloudwing. The pin can be toggled. Removing browser storage loses local progress.

## What is playable

The browser playtest used the map, contextual actions, steering, puzzles and camera controls for all 30 stops and the separate finale. Timed experiences ran to completion. The [playtest report](DISNEY-PARK-PLAYTEST.md) includes the method, individual ratings and remaining limitations. Durations below are in seconds.

|District|Activity|Built and exercised|Next detail or limit|
|---|---|---|---|
|Lantern Quay|Shellring Railway|24, one eighth of the ring per trip|Platform transfers are automatic|
|Lantern Quay|Bell Carriages|52, carriage loop between shops|More window animation|
|Lantern Quay|Whisper Arcade|Repeat a three-note phrase|Extend into a multi-stop audio trail|
|Lantern Quay|Paper Orchestra|22, animated stage and notes|Longer orchestration|
|Lantern Quay|Parcel Dash|25, steer for seven parcels and jump|Add a second route|
|Lantern Quay|Lantern Parade|30, moving street ensemble|Longer route and crowd control|
|Ember Mesa|Cinder Run|34, crest, bank and dive|Check rear view beside every rock on hardware|
|Ember Mesa|Coal Finch|42, paddleboat around a rocky island|Animate the paddles|
|Ember Mesa|Lost Surveyor|Explore a room and repeat a code|More rooms and a narrative ending|
|Ember Mesa|Ropeworks|24, lift, pause and descend|Extra lookout animation|
|Ember Mesa|Crystal Wash|Time three sieve actions|More varied crystal finds|
|Ember Mesa|Windlass|Ramp, deck turns and ordered markers|Rope dynamics|
|Mistwater|Glowriver|55, cave, nest, whistle, opening falls, second landing|Refine the alignment of the passing train and distant tower|
|Mistwater|Root Caves|Enter a chamber and repeat the symbol order|Longer cave network|
|Mistwater|Canopy Bridges|Ramp and ordered crossing|Sway animation|
|Mistwater|Reed Skiff|34, steer sideways through the channel|More branches|
|Mistwater|Rain Drum|Play a three-note rhythm|More instruments|
|Mistwater|Lantern Cove|24, puppet stage with sound|Choreography variations|
|Moon Orchard|Cloudwing|43, climb and fly beneath twin rails|More flying creatures|
|Moon Orchard|Blossom Carousel|28, revolving bobbing seat|More mount shapes|
|Moon Orchard|Seedpod Cups|22, adjust the extra rotation speed|More guest cups|
|Moon Orchard|Dusk Maze|Follow illuminated checkpoints among hedges|Dusk-specific flowering|
|Moon Orchard|Valley of Bells|39, circle miniature towers|More miniature scenes|
|Moon Orchard|Sleeping Guardian|Play four notes to wake the creature|Longer reaction|
|Starworks|Comet Forge|21, enclosed launch and star chamber|Test every tunnel angle on hardware|
|Starworks|Orbit Gliders|31, change flight height|More gliders|
|Starworks|Lens Lab|Rotate by one, two or three to reach seven|More optical puzzles|
|Starworks|Astrolabe|31, tall rise, dwell and return|More lookout detail|
|Starworks|Meteor Watch|Hit six illuminated numbers, solo or taking turns|No networked co-op|
|Starworks|Planetarium|22, sliding ceiling reveals the sky|Seated audience|

The separate 32 s show at Skybell Plaza also has a manual start and a quiet replay. The real dusk transition triggers chimes, moving lights, answering station beacons, a flock and a look from the turtle. The ride controller keeps a passenger's physical runner on land and poses the visible avatar and walking companions on the vehicle. Different online players do not reserve or share seats. Boats depart locally using elapsed world time. Motion across multiple clients has not been validated. Some kiosks, signs, water edges and crowds are scenic and passable. The bridges, maze, major walls and principal approach routes have collision. This is a playable first pass across the whole programme, with the most visual attention on the quay, plaza and river.

## Movement and camera review

The player can hold right through takeoff and landing without the camera steering into a circle. The park softens braking, reversals and short taps. Full jump strength, long-press timing and the existing input buffer remain intact. The landing camera uses an analytic spring across worlds. The main avenue draws the eye away from awnings.

Ride position and scenery now use the same interpolated time. The camera samples track tangents on either side of the rider and carries the old view along with the moving vehicle during a change. Reduced motion keeps a fixed external angle for spinning rides and a level chase view elsewhere. The physical runner stays at a safe gate. Parcel Dash uses a separate buffered leap and a steadier view down the rooftops.

## Scale, art and performance

Game units follow the existing metre-based simulation. Its collision cylinder is 1.35 m high with radius 0.42 m, pace 7 m/s, 60 Hz simulation and 0.42 m step. These dimensions describe collision, not a measured skeletal height. The seated lens is 1.25 m above the posed origin. The ride field of view is 62° wide-screen and 72° portrait vertically. The lawn uses the original five blobs at scale 6, inside a nominal 900 × 660 m shell. The railway radii are 305 and 246 m. The pedestrian route radii are 297 and 238 m. Bounds contract to a guard rail at 426 and 304 m with the pier opening south. The lawn slab is 8 m deep. The original size-one source hides 9 m below the ground. All cave and launch structures were built above grade. A 14 m right of way includes a 12.5 m paved centre. Branch paths are 5.5–8 m. The tallest mast rises 46 m, with a gem at 49 m. The benchmark pin calculations are in [the register](DISNEY-PARK-REGISTER.md).

The existing fair and home island supplied the visual comparison. In low tier there is no outline or real-time shadow map. The game's shader uses a light/shade split with a warm transition and blue sky bounce. The park uses the same toon shader, stone gloss 0.18, foliage sway 0.046, animated cloth, warm signs and original vertex-coloured actors. Character motion and facial rigging stay in the host engine. No separate PBR roughness score is implied. Daylight, shade, night and phone comparisons are included with the evidence.

Fixed shapes share instance buffers. The default low-tier radius is 124 m, with a persistent skyline and shorter ranges for small details. On low tier the camera culls 32 m cells using transformed bounds and a 5 m margin. Only batches with changed visibility upload new instance data. Each moving vehicle combines its components into a single draw. The park module loads with the boat. Detail visibility changes by distance. The geometry is allocated locally on arrival. There is no separate network sector streaming or predictive asset cache.

- An early quay capture drew 205 calls and 284,665 triangles. A later low-tier arrival sample drew 111 and 208,063. These are indicative snapshots with different viewport sizes and background loading. The same street position in a later pass drew 117 calls and 216,199 triangles at 896 × 504, versus 87 and 169,778 at 390 × 844. The original fair sample at 960 × 540 was 86 and 212,176.
- The corresponding park street samples reported 136 geometries and 46 textures on desktop, 137 and 48 in portrait. One Chromium JavaScript heap sample was approximately 148 MB. This is neither total process memory nor GPU residency. The map WebP is 20,640 bytes. Station signs use 512 × 128 canvas maps. Exact device texture cost remains unmeasured.
- Software WebGL in the Cloud had very slow startup and intermittent watchdog resets. An early standalone load took about 51 s, compared with about 100 s for the existing fair under different load. These are environment observations only. The 30/60 fps device goals have not been verified. See the evidence notes for the packaged build.

## Game integration

The game uses the repository's pinned Three.js 0.188.0, existing turtle conversion and the fair's spline functions. The distant park uses a small original observatory mesh above the tree-covered Isles shell. Dutch and Chinese text is local to the park. The `main.js` integration supplies the turtle travel accessor, interpolated ride clock and visible elapsed time for ferry travel. The load watchdog allows more time for GPU warm-up. Flight updates use bounded substeps. The park generates its own scenery and skips the Isles pack. The ferry preloads the dock alongside scenery and gives its visible floor and hull priority over background models. An interrupted landing can retry with the right jetty. The six-slot travel dialog touches the shared travel file. Keep its tests when merging new destinations. The registry deliberately has no server rewards, homes or finds for the park. A local passport avoids changing the first hundred cats, the economy or old saves.

All new scenery, ride paths, music phrases and graphics are original procedural work. Existing local character, sky, tree, boat, sound and creature assets remain part of the game. The PDF and reference photos were design sources only. No Disney media is distributed within the game. The requested park name appears as ordinary text.

From the repository root use Node 24 for the module hooks.

```sh
node --test tests/sky/{park,park_play,park_render,park_loading,isles_access,travel,boat,lands,lens,moves,homeshell,life,pace,fair_play}.test.mjs
python3 tests/sky/park_mobile.py  # optional, requires Chromium and Playwright
node tests/sky/park.test.mjs --show
node tests/sky/park_play.test.mjs --show
node tests/sky/lands.test.mjs --write
git diff -- web/sky/echo/rules/lands.js
node -e "require('sharp')('art/sky/park_map.svg').webp({quality:90}).toFile('web/sky/assets/lands/park.webp')"
```

The generated registry adds only `park: { HOMES: [], FINDS: [] }`. Re-run its generator after reconciling any new castle data. The artwork command uses Sharp.

## Verification

The [playtest report](DISNEY-PARK-PLAYTEST.md) is the current reference for results. Cold software WebGL is slow. Use physical devices to confirm touch latency and sustained frame rate. The game does not add a networked ride queue, synchronized multiplayer or shared rewards.
