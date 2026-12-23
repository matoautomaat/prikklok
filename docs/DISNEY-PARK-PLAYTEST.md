# Disney Park playtest

I ran the 30 map attractions and the separate finale in Chromium, then replayed them after the changes. Each finished with a passport stamp, control restored and the runner on solid ground. I rate the controls, legibility, visual staging and comfort out of ten. These are my judgments from the game captures and movement traces.

## Controls and ferry

- **Moving right and jumping · 5.5 → 8.5.** The same keyboard replay at the shops reduced unintended forward travel from 6.30 m to below 0.01 m. The player reached the same wall at x = 9.08 m. The jump reached 1.88 m in both runs. The camera now stays clear of the awning. A separate simulation check on open ground covered a reversal, short tap and second jump.
- **Parcel Dash · 7 → 8.5.** The run collected seven of seven boxes with steering and timed jumps. The camera absorbs 86% of the jump height. A late press queues the next leap.
- **Ferry.** Under low-tier Chromium software rendering the fully drawn round trip returned to play on both islands. It took 106.3 s from the park to Isles and 71.5 s back, including asset loading and shader compilation. A second round trip with the final ferry logic took 103.4 s outbound and 70.7 s back. Both returned to play without a timeout. The earlier baseline attempt timed out. The ferry now retains shared assets and its destination when retrying, and uses bounded camera steps on slow frames. Loading can still take a long time on software graphics.

## Attraction ratings

|Attraction|Before|After|Playtest observations|
|---|---:|---:|---|
|Glowriver|8|9|The cave, opening falls and train make the strongest sequence. The lower bow ornament and gentler vertical motion leave a clearer view of the water.|
|Cinder Run|7|8.5|The bank used to come in sharply beside the rock spires. Slower tight bends and a view into the next curve keep the red rails readable over the crest.|
|Comet Forge|6.5|8|The chamber used to show a bare wall and grass. Stars continue down the walls, a dark floor encloses the launch and the shorter chase view fits the turns.|
|Shellring Railway|6.5|8|The canopy filled the old chase view. A wide angle off one side shows both carriage and next bend. Each trip still goes one station.|
|Bell Carriages|6.5|8|The street reads clearly from beside the carriage. The tighter speed limit smooths out the hairpins at both ends.|
|Cloudwing|7|8|The shortened, lower chase view keeps the camera under the overhead rail. I would add a second flight path through the orchard.|
|Orbit Gliders|7|7.5|The vertical control eases through reversals. The wide view still passes near the centre ornament. The reduced motion view watches from the rim.|
|Seedpod Cups|4.5|8.5|The old solid cup hid the passenger and the view spun with the cup. An open rim and separate camera heading let the cup rotate around the rider.|
|Reed Skiff|6|8|Steering right now moves to screen right on the default view. Eased direction changes and reeds mark the banks.|
|Coal Finch|6.5|7.5|The lower bow opens the sightline. Steam gives the island a focal point. The circuit would benefit from a working paddle animation.|
|Valley of Bells|6.5|7.5|The closer chase view and gentler bob help frame the miniature towers. Several stretches of shore are still sparse.|
|Blossom Carousel|6|8|Two revolutions replace three. A lower flower ornament and raised eyeline keep the rider and horizon visible.|
|Ropeworks|4|8|The cap blocked the lookout at the top. Raising the cap and looking across the gondola opens up the canyon view.|
|Astrolabe|4|8|The old roof covered the peak of the ascent. The raised roof clears the gondola. A floating island is still prominent on the ride’s eastern side.|
|Parcel Dash|7|8.5|All seven parcels collected. The runner follows a parabolic jump, the camera absorbs most of the rise, and collected boxes vanish in a burst.|
|Paper Orchestra|6|7.5|The gate sign used to obscure the right puppet. The closer view follows the five performers with a small camera move.|
|Planetarium|5|8|The ceiling used to open onto largely empty sky. A moving orrery and a traced constellation now appear overhead.|
|Lantern Parade|5.5|7|The camera follows the line of lanterns along the avenue. The wide formation could use another pass on portrait screens.|
|Lantern Cove|6|7.5|The shifted sign and closer framing show the entire puppet ensemble as it turns. A second routine would distinguish it further from Paper Orchestra.|
|When the Shell Sings|7|8|The rising wide shot fits the glowing drops above the observatory. A static alternative is available in reduced motion.|
|Whisper Arcade|5.5|7|All five notes are visible through the doorway. The three-note phrase is short for an arcade.|
|Lost Surveyor|5.5|7|The camera now looks past the threshold at the complete row of crystals. I would give the surveyor a second room.|
|Root Caves|6|7.5|The dark interior frames the notes and the new view clears the sign. Correct taps briefly enlarge the selected crystal.|
|Rain Drum|6.5|7.5|The downward view separates the five drums. Each struck drum rises on the beat.|
|Sleeping Guardian|6.5|7.5|The camera fits the guardian and the four-note challenge. The creature now eases awake after the last note.|
|Crystal Wash|5.5|8|Three timed catches raise three visible crystals. Repeated taps during one wave no longer earn several points.|
|Lens Lab|5|7.5|The three labelled rings match the three input values and rotate smoothly. The 3 + 3 + 1 solution reached seven.|
|Meteor Watch|5.5|7.5|Six distinct targets were enough to finish. A hit now clears that target until the next beat. Online cooperative scoring is still absent.|
|Windlass|5|7.5|The rock obstructing the deck is gone. A moving marker shows the next of five checkpoints on the raised course.|
|Canopy Bridges|7|8|The next marker stands out clearly over the deck. Four checkpoints passed in sequence. More foliage would make the height feel greater.|
|Dusk Maze|6|7.5|The next illuminated stone helps on the long return bend. All six checkpoints registered. The maze is still easy to solve by daylight.|

## Ride camera measurements

Each row shows the largest recorded direction change in degrees over one 50 ms test step, including camera switches after the boarding interval. This measures a worst-case rotation at the chosen cadence. Ride speed, framing, visual clarity and responsiveness also influenced my ratings. A lower peak alone cannot show whether a roof blocked the view.

|Ride|Before|After|
|---|---:|---:|
|Glowriver|2.26°|2.11°|
|Cinder Run|8.05°|4.89°|
|Comet Forge|4.90°|3.85°|
|Shellring Railway|1.76°|2.54°|
|Bell Carriages|5.61°|4.30°|
|Cloudwing|2.05°|1.75°|
|Orbit Gliders|3.03°|3.25°|
|Seedpod Cups|8.81°|5.03°|
|Reed Skiff|2.05°|1.90°|
|Coal Finch|1.89°|1.54°|
|Valley of Bells|1.94°|1.65°|
|Blossom Carousel|4.82°|3.61°|
|Ropeworks|1.64°|1.53°|
|Astrolabe|1.64°|1.55°|

## How I tested

I used Playwright in Chromium with the real game, a disposable park profile, low-tier Mesa software WebGL and a 640 × 360 viewport. The automation selected gates from the park map and used the contextual action, camera switches, keyboard input and game buttons. It supplied joystick input to the live movement solver for the 15 walking checkpoints. Every timed attraction ran through its full simulated duration without seeking. The 14 seated rides cycled through the three cameras. I also ran a final ride pass after refining the transitions and tower clearances.

The harness stepped the game clock, recorded camera and player positions, and requested real WebGL draws at selected points. Most ride captures show 22.5%, 48% and 74% of the route. The canvas captures omit the browser interface. The ferry used normal rendering with the interface visible in a 400 × 225 window. Captures come from successive passes, so the sky, scenery and passing characters may vary. A missing favicon in the local test server did not affect play.

The 167-check regression suite covered the park, movement, camera, travel, boat, land registry, home shell, timing, recovery and fair. The separate 31-check travel, boat and watchdog run overlaps this suite. Neither the timed runs nor the screenshots establish phone frame rate. Physical touchscreen response, multi-device sessions and long-term memory use remain unverified. Meteor Watch supports local play. There is no new networked co-op or shared ride state.
