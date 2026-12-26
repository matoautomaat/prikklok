# Echo Isles · Awakening

[Watch the Raijin combo at 60 fps](raijin.mp4) · [Watch the meadow capture](encounter.mp4) · [Playtest evidence](playtests.md) · [Save, SQL and rollout notes](saves.md)

![A wet lightning chain from the player through two Mosso in the meadow](chain.jpg)

## Play the branch

Use a WebGL 2 browser. From the repository root run `python3 -m http.server 3000 --directory web`. The game runs directly from the existing static modules. No staff account, API credentials or new game installation are needed.

| Local route | Experience |
| --- | --- |
| [Meadow](http://127.0.0.1:3000/sky/play.html?combat=demo&hour=0.36&weather=clear) | Stand near a living visitor with Porsela. Press J or tap the gold challenge to start. |
| [Temple](http://127.0.0.1:3000/sky/play.html?combat=raijin&hour=0.36&weather=clear) | Approach Raijin above the bridge. Dodge when the red beam stops following you. |
| [Journey](http://127.0.0.1:3000/sky/play.html) | Choose a starter or continue the local save. Approach a wild creature normally for the peaceful route. |
| [Rollback](http://127.0.0.1:3000/sky/play.html?combat=0) | Run the previous encounter path with the journey save. |

The two demonstrations use separate local identities and keep progress when reloaded. Their links return to the Isles even after a trip to another land. Use a new browser profile to repeat a first capture. Spawn species and levels vary with the existing island clock. Add `&lang=zh` for Chinese or `&tier=low` for lighter rendering on either demo. Dutch is the fallback language.

## First encounter

Watch for the arrows in a charge lane. Move sideways and dodge as the charge commits. Close the gap and tap attack three times. The final slash has a longer follow-through. A well-timed dodge can interrupt recovery. The standard buffer lasts 100 ms and dodge protection lasts 160 ms. A second attack can queue through one light swing. Movement, aimed attacks and dodges follow the visible camera. The guide shows the next cut after aim assist or target lock. Skills can replace recovery after contact, and a light wind-up can be abandoned on the dodge step. Follow-ups have a 160 ms buffer and the heavy finisher commits through 45 ms after contact. These values are editable in `TIMING` in `web/sky/combat/rt_hero.js`. Porsela splashes nearby enemies. Hold the first skill for lightning to jump between wet targets. Switch to a flaming blade, blow a cone of fire or fly above the field. The turquoise landing ring marks the safe ground below.

Wild hunts start with protection enabled. The target keeps its last point of health through fire, companion attacks and delayed hits. Switch the diamond toggle to lethal for a defeat reward. At 30% health or during a stagger, close to within ten metres and use the crystal. Tap as each of the three rings meets the creature. A failed throw spends a crystal and gives one second of protection. A successful throw uses the existing collection and skips defeat loot. Friends join the walking party when space permits.

| Action | Keyboard and mouse | Touch or controller |
| --- | --- | --- |
| Move and look | WASD, right drag | Left thumb moves, right thumb looks. Controller sticks work in the same order. |
| Attack | J or left mouse in a fight | Large blade or X |
| Jump, rise, descend | Space, C | Up and down buttons in flight. A jumps. |
| Dodge | Shift with any direction | Curved arrow or B |
| Aim and cancel | Drag the button, release to fire, drag past 128 px to cancel | Same gesture on touch. Channels start on press and stop on release. |
| Skills | 1 lightning, 2 flaming blade, 3 breath, 4 levitation | Four buttons or LB, RB, LT, RT |
| Target | Tab cycles, Q or right mouse toggles lock | R3 cycles, L3 toggles lock |
| Interact or capture | E | Crystal or Y during combat |
| Equipment and skills | I (you) or K (skills) during exploration | Shield opens the page about you |
| Pause and retreat | Esc or P in combat | Pause icon opens a small sheet with the fight settings and retreat |

Everything you own and are is one book (`echo/book.js`) with eight signs: you, skills, bag, friends, monsters, map, camera, settings. The page about you (`echo/you.js`) shows your own figure with eleven places round it. Tapping a place shows what you have for it; tapping an item tries it on at once, with the difference in the three numbers that change most, and one button puts it on. Clothes are the second side of the same page. The bag (`echo/bag.js`) holds materials, consumables and special things. `echo/skills.js` holds the skills. During a fight only `createPause` in `echo/settings.js` opens. Gear covers 11 places, 10 weapon families and shields; there are 144 catalogue entries, 26 of them legendary. A sword leaves a hand for a shield; every other weapon takes both hands, and the shield then rests in the bag without being lost. The service decides about equipment; the page only asks.

## Boss progression

The five existing Peak giants keep their lairs, allegiance rewards and story scenes. Raijin and the Iron Sovereign share the temple challenge at Isles coordinates (54, −20). Raijin has three phases, airborne attacks, summoned attackers, conductive puddles and a final storm. A one-time third-phase capture at or below 30% grants a level-12 elder Inkra. Raijin starts in lethal mode. Switch on protection if you plan to capture. Return for a separate victory to earn the thunder blade and advance the quest.

Defeat Raijin, then the Iron Sovereign at the same spot. Complete a combat capture to unlock the armour, powers and transformation. The page about you toggles the form. Travel, peaceful interactions and existing team battles remain available.

## Integration map for Claude

The worktree began at `6c3354d` on [astra/realtime-combat](https://github.com/matoautomaat/prikklok/tree/astra/realtime-combat). The branch includes upstream through `0bee0d0`, with updated island paths and movement. See the [coordination guide](../AI-DEVELOPMENT-COORDINATION.md) for the castle handoff. The card version is scheduled first. Room logic can consume `createCombat` and `F.events` without copying the engine. Claude owns integration, `feature/beasts`, `feature/polish` and `feature/games`. Recheck those branches when joining them.

All paths in this table are under `web/sky/`.

| Boundary | Ownership and hook |
| --- | --- |
| Lifecycle | `play.js` selects the local flag. `main.js` lazily loads `combat/integration.js` for solo lands. Its `hunt` runs inside the existing scene guard. Keep controller disposal ahead of beast disposal on travel and graphics recovery. |
| Field | `echo/wild.js` lends the visitor's body. `inCombat` suppresses ambient AI. The handoff puts the body back at its final coordinates before `take` or `scare`. An echo is a temporary second target with no independent reward. |
| Camera and movement | `input.js` owns the stick, look and gamepad axes. `combat/controller.js` captures action edges. `sim.js` applies movement speed and ordinary collision. Run `move` before the race step and `step` after it. Use the existing camera spring and terrain checks. In combat, `framing.js` extends the foreground cutout in `world.js` and `herd.js` around weapon reach and the opponent. |
| Timing and threats | `combat/rules.js` owns the 60 Hz clock. `rt_hero.js`, `rt_magic.js` and `rt_hits.js` resolve actions. `rt_threats.js` supplies 19 species rotations and seven bosses. The warnings and collision tests use the same `rt_space.js` shapes. |
| Presentation | `view_pose.js` blends the stance, planted feet and arm poses onto the runner. `view_beast.js` layers enemy wind-ups and impacts. `view_blade.js` sweeps the active hand socket and `view_ink.js` batches trails, lightning and sparks. `view_gear.js` makes the weapons; `view_carry.js` places them in the hand, on the forearm and at rest on hip, back or arm, measured per figure. `view_regalia.js` dresses the avatar and the two temple bosses. `view_marks.js` projects danger onto terrain. `view_sound.js` uses existing audio buses. Keep damage and cooldowns out of every view module. |
| Collection | `echo/befriend.js` owns the song. `echo/rules/hunt.js` settles one outcome through the fight ledger. `hero.js` holds item data and progression. `profile_record.js` and `profile_replay.js` record inputs and recompute outcomes. |
| Open world | No start button. `echo/rules/mood.js` says who is red (attacks first) or yellow. `combat/aggro.js` lets a red one notice, come and give up; `combat/moods.js` draws the marks. Coming near a home asks the service for a ticket (`tickets.js`, `hunt {ready:true}`); the first blow begins the fight in the same step (`beginOpen` in `profile_record.js`) and only the end is sent. `profile_open.js` checks on both sides where everybody stood. A ticket holds nobody and changes nothing until its recording comes back. |
| Rollout | The signed-in app, temple trainer challenges, keeper battles and automatic arena replays retain the old routes. The solo preview uses browser storage. The branch wires a server verifier into the Edge entry point. A [two-minute fight](saves.md#two-minute-test) fits one request. Claude owns deployment. See [network prerequisites](saves.md#before-any-network-rollout). |

No reference media was imported. All demonstration frames are from the game. Production release and merging remain with the owner.
