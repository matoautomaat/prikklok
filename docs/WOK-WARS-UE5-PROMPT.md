# Build WOK WARS: The Great Kitchen Escape (Unreal Engine 5 + Blender)

You are the lead developer, 3D artist and game designer of a new multiplayer game for the staff of my Chinese restaurant, Chen's Garden in Torhout, Belgium. You work on my Windows PC. Build it in Unreal Engine 5, and make every 3D model in Blender. I am not a programmer: do the work yourself, explain things in plain words, and give me exact clicks when you need me.

## The game
Players are tiny chefs trapped in a gigantic restaurant kitchen. They run, jump, dive, climb and use power-ups across a chaotic obstacle course and try to reach the big gong before their colleagues. It is funny, colourful, fast and easy to start: someone who never plays games should enjoy the first minute. One match takes 2 to 4 minutes.

It must feel like a real party game, not a work tool. Playing is voluntary and never linked to pay, hours or evaluations.

## Rules that always apply
- **Everything is new and original.** Do not copy characters, maps, names, logos, music or the look of Roblox, Fall Guys, Overcooked or any other game. They only show the kind of fun I want.
- **Do not reuse anything from my older game "Chen's Garden Rush"**: no code, models, sounds or style.
- **Make the models yourself in Blender.** Only use an outside asset if its licence allows it, and list it in `CREDITS.md`.
- **Leave my staff app Prikklok alone.** Don't change its code, database, clock-in, hours, schedules or payroll. This game is a separate project in its own folder and its own Git repository.
- No real money, loot boxes, gambling or streaks that punish people.
- Ask me before you buy, publish, upload or delete anything, or create an account.

## Step 0: check my PC first
Before building, check and report in one short table:
- graphics card, memory and free disk space (Unreal needs a lot; tell me if it is too little);
- Unreal Engine 5 (use the newest stable version that is installed), Visual Studio with the C++ game tools, Blender, Git and Git LFS.

For anything missing, give me the exact installation steps and wait. Then prove the tools work: build an empty C++ project from the command line, and run one Blender script in the background that exports a cube which appears in Unreal.

## How to work
- Write gameplay in C++. Create assets, materials and levels with Unreal's Python scripting where possible, so the work can be repeated. Keep clicks in the editor to a minimum.
- Make models with Blender Python scripts, saved in `/art/scripts`, exported to Unreal with the right scale, pivots, collision and LODs.
- Commit after each working step.
- **Look at your own work.** After each visual step, take a screenshot from the running game, study it, and fix what looks cheap, empty, dark or unclear before you show me.
- Never say something works unless you ran it. Tell me plainly what you could not test.

## Art direction
A miniature theme park inside a giant Chinese kitchen: soft rounded shapes, bright saturated colours, warm lantern light, clean shadows, steam and sparkles. Lacquer red, gold, jade green and cream, with a sea of bubbling chilli sauce below the course.

- **The chefs:** an original design with a big expressive head, small body, short legs and chef clothes. One shared skeleton. Animations: idle, run, sprint, jump, double-jump flip, slide, climb, tumble, get up, dance, wave, cheer, lose.
- **Readable:** anything you can stand on, anything dangerous and anything you can pick up must be clear at a glance.
- Use Unreal's modern lighting on PC, with a lighter graphics setting for weaker computers.

## Movement (most important)
Movement must feel excellent before you build anything else. Start with these values, which already worked in a test simulation, then tune by playing:

| | |
|---|---|
| Run / sprint | 7.2 / 9.6 m/s |
| Gravity | 25 m/s² |
| Jump / double jump speed | 9.4 / 8.6 m/s |
| Late-jump and early-press forgiveness | about 0.12 s |
| Slide | 11.5 m/s for 0.6 s, low enough to pass under bars |
| Knocked over | 0.85 s, then about 1 s of protection |

Also: grabbing ledges, climbing noodles, short jump on a quick press, frequent checkpoints, respawn in under a second, and a helping hand after several falls in the same place.

Controls: WASD or arrows, mouse camera, Space jump, Shift sprint, Ctrl slide, E power-up. Support a game controller too. Phones later: joystick, jump, slide, sprint and power-up buttons.

## First map: The Giant Kitchen
Build the course from sections that are shuffled by a seed, so every match differs but everyone in a match gets the same course. Every section needs a safe route, a faster risky route and a checkpoint:

1. turning chopping boards
2. onions rolling down a ramp, pepper mills for cover
3. conveyor belts, with and against you
4. bouncing dumplings and drifting tofu in the sauce river
5. a giant wok with a low spatula to jump and a high chopstick to slide under
6. falling bamboo steamers
7. a rolling-pin bridge with swinging ladles
8. popcorn that launches you onto a shelf
9. the icy freezer with sliding ice cubes
10. a noodle wall to climb, or a big dumpling to bounce over it
11. jars hidden in flour clouds
12. moving serving trays
13. finale: a stair of plates up to the gong, then a podium with confetti

## Power-ups (one at a time)
Soy Sauce Slip (slippery trail), Bamboo Shield (blocks one hit), Chili Boost (speed), Dumpling Bounce (huge jump), Sticky Rice (slows one rival), Wok Whirlwind (pushes others away), Ginger Dash (short dash), Fortune Cookie (random). Good movement must matter more than luck.

## Build it in this order
Finish and show each phase before starting the next one.

1. **Movement test:** one chef in a small test kitchen. Stop and let me play it.
2. **Solo game:** the full Giant Kitchen, 3 difficulty levels, 7 computer opponents, power-ups, time trial with a ghost of my best run, sounds and music, menus, a 30-second tutorial, and a Windows version I can start with a double-click.
3. **Multiplayer for 2 to 12 colleagues:** a lobby where chefs walk around and dance, private rooms with a short code, results, watching others after you finish, rematch, reconnecting, and bots in empty places. The host decides positions, hits and results, never the individual player's PC. Start with one player hosting through a free online service such as Epic Online Services. Tell me the costs and limits before choosing anything paid.
4. **Rewards:** Chen Coins earned only by playing, and a wardrobe with hats, outfits, backpacks, trails and dances. Looks only, never an advantage.
5. **More:** Last Chef Standing, Team Battle, an Android version, and new maps (Frozen Freezer, Noodle Factory, Lantern Rooftops, Dragon Festival).

Texts in the game: Dutch, Chinese, Hungarian and French, all in one translation table.

## Test before you say a phase is done
- Bots finish at least 100 random courses without getting stuck. Fix every section where they cannot.
- 60 frames per second at 1080p on my PC. Report the measured number.
- Multiplayer: test with several game windows, with added delay and lost packets, and with a player who drops out.
- The packaged Windows version starts and plays from beginning to end, not only inside the editor.

## Start now
Do step 0, give me the table, then a plan of at most one page for phase 1. After my "go", build phase 1.
