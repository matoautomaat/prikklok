# Combat playtests

On 23 December 2026 the recording and server regression run passed all 799 Sky and Echo tests with zero skips in 190.2 seconds. The 12 HTTP and PostgreSQL checks passed again after enabling on-demand loading. The database run exercised competing claims, ownership and replay after reconnect.

The [two-minute fight and server checks](saves.md#two-minute-test) covered a 7,200-tick replay under the unchanged request limit and a separate wall-clock run in Deno. The browser temple test also passed with the compact recorder enabled.

## Meadow encounter

[Watch the continuous encounter](encounter.mp4) from exploration through capture and the return to walking. The clip shows the low preset at 800 × 450. Playwright drove the existing player and timed the notes. The game used its regular 60 Hz simulation, combat rules, creature, camera, shaders, collection and song. The recording harness manually advanced the loop, disabled the background catch-up timer and graphics watchdog, and saved one rendered frame every six ticks. The clip plays at 10 fps. The game sound cues were rendered separately against the event times with Web Audio. Use this clip to inspect timing and placement. Measure display performance separately.

| Combat tick | Observed event |
| --- | --- |
| 3 | Porsela wets both targets. |
| 32 | The charge warning appears on the turf. |
| 77 | The blade connects for 16 damage. |
| 85 | A diagonal dodge cancels the recovery. |
| 90 | The charge resolves. The player retains 104 of 104 HP and receives the perfect-dodge reward. |
| 103, 109 | Lightning begins and then hits both targets for 33 and 25. |
| 145, 157 | The echo falls and the primary reaches 18 of 147 HP. |
| 180 | The crystal opens the three-note song. The transaction changes five crystals to four and adds a second walking companion. |

![A sword strike inside the warning lane](contact.jpg)
![The successful song](caught.jpg)

A separate 844 × 390 touch run equipped a bow, changed the fourth slot to the barrier, dodged, gained 36 shield, and caught a Mosso. The first handoff could place a charging creature back near its nest. The corrected run verified the new follower was visible at the same coordinates as the capture, with the fight and scene closed.

### Small screens and low light

A 390 × 844 phone viewport exposed combat controls drawn over the island’s orientation prompt. The corrected page hides exploration controls until the player chooses portrait or rotates. In a fight the prompt stays out of the way. We tested the equipment journal, skill tab, challenge, pause and resume, then resized to 1280 × 640. The arrows, outlined lanes and numbers remain visible in both lighting conditions.

| Emulated touch | Day | Night |
| --- | --- | --- |
| Portrait, 390 × 844 | [Charge lane](phone-day.jpg) | [Charge lane](phone-night.jpg) |
| Landscape, 1280 × 640 | [Charge lane](wide-day.jpg) | [Charge lane](wide-night.jpg) |

## Temple encounter

These are touch-emulated Chromium runs on Linux at 844 × 390, with the same actions at both presets. The table links to frame samples of each run.

| Moment | Low | Medium | Result |
| --- | --- | --- | --- |
| Beam tell | [Low](low-tell.jpg) | [Medium](medium-tell.jpg) | Warning at tick 60, still inside the lane at 130 |
| Sidestep | [Low](low-dodge.jpg) | [Medium](medium-dodge.jpg) | Dodge on 131, perfect at 137 |
| Sword | [Low](low-swing.jpg) | [Medium](medium-swing.jpg) | Contact on 177, 196 and 219, dodge on 233 |
| Flight | [Low](low-float.jpg) | [Medium](medium-float.jpg) | Levitation starts casting on 251 |
| Landing | [Low](low-land.jpg) | [Medium](medium-land.jpg) | Grounded with zero hover time remaining at 635 |
| Knockout and recovery | [Low](low-respawn.jpg) | [Medium](medium-respawn.jpg) | Knockout at 936, back at (54, 2.4, −13.6) with combat cleared |

The first knockout revealed an animation call on a missing enemy. A dedicated regression now verifies a one-HP player taking the beam and clearing the rig. The initial landing frames show the beam but lose the boss near the edge. The camera now turns more decisively after a boss crosses the player and still lets the player look around by hand.

The reruns show the result at [low quality](framed-low-land.jpg) and [medium quality](framed-medium-land.jpg). Raijin, the player and the next beam stay together at landing. The [flight frame](framed-low-float.jpg) shows the floor marker. Both reruns kept the dodge, hit and landing ticks above. Since movement follows camera heading, the tighter turn changed the last sidestep by about 44 cm. The sweep connected at tick 252, and the knockout moved to 814 on both presets. Both returned to the same checkpoint. The [old close swing](framed-low-swing.jpg) still overlapped a foreground pillar.

### Foreground obstruction fix

At tick 232, the original single sightline missed the blade. A combat-only extension to the existing cutout now covers the player’s reach and the projected target. It also checks scenery between the camera and the opponent independently. The terrain, moving hazards and physical camera stay in place. The same sidestep and attacks were replayed in Chromium at 844 × 390. Both [low](open-low-swing.jpg) and [medium](open-medium-swing.jpg) show the player, weapon and warning through the foreground column. These screenshots use a stepped clock.

![Raijin and the player at the end of the third hit](open-medium-swing.jpg)

### Fast taps and the first visible frame

With both creature uploads held back, the browser held the fight at tick 0 and showed no floating bars for 16 frames. A touch attack during that wait began on tick 1. Both bars appeared when the creatures did.

In the 844 × 390 Raijin replay the perfect dodge on tick 137 granted a short speed boost. Shorter gaps of 10 and 13 ticks between the three taps produced contacts at 177, 192 and 210. A dodge at 225 led into a lightning press at 227, a cast at 236 and a hit at 242. The plain 30/60/120 Hz simulation benchmark still matches the earlier event times. Tests also cover a light feint that dodges on the input tick, cancelling a drag and moving the camera with a second thumb while aiming.

### Watching a strike at full speed

[Watch Raijin, 3.7 seconds at 60 fps](raijin.mp4). The first beam misses the player by a dodge. The hero closes in, lands three cuts and dodges into lightning. Raijin catches the hero with its tail as the cast ends.

The 960 × 540 low-preset recording saves the game canvas every tick from 59 through 280, with a 1.38× lens zoom for review. The HUD is outside the canvas. A stepped clock drives the normal 60 Hz simulation. The recording skips prewarming and the watchdog. Sound uses the game's own Web Audio cues, replayed separately against the event log. This measures timing in the game and shows all 222 poses. It cannot measure hardware frame rates.

The pose tests load all five player rigs. They check planted ankle height within 24 mm of the stance, transitions between cuts and the contact pose when the display clock trails the simulation. The weapon trail tapers by age across 30, 60, 120 and 240 Hz draws. Lightning shares vertices through the bends and keeps both ends fixed while the branches move. The attack guide uses the selected target and the angle of the upcoming swing.

## Timing

- **System** — Cloud Linux, Xeon Platinum 8573C, four CPU equivalents, Chromium software WebGL. No physical phone measurements.
- **Live browser** — At 900 × 540 low, the original world had a median interval of about 2.9 seconds in 20 samples. The combat smoke test used the unmodified page, real animation callbacks, J, held lightning and pause/resume. Twelve intervals in milliseconds were `2883 3933 4250 2033 317 1983 1467 17 1317 1383 1383 1800`. Both enemies took damage. Reported JS heap was 166.7 MB versus 166.1 MB in the baseline. The runs had different concurrent workloads and cannot establish a speedup.
- **Live rerun after animation changes** — At 900 × 540 low, both Porsela took damage and pause and resume passed on the unmodified page. The sample reported 166.2 MB of JS heap. Twelve frame intervals in milliseconds were `3867 167 3017 3250 3133 3383 4950 5400 4433 3067 3950 3450`. The software renderer shared four CPUs with test and encoding jobs. This run checks controls and game logic only.
- **Touch emulation** — JS heap at the end of the sampled temple run was 193.2 MB low and 223.2 MB medium. These are point samples. Screenshot timings include software rendering, multiple simulation steps and readback. They cannot establish sustained frame rates.
- **Simulation only** — [Raw measurements](simulation.json) cover 30 runs on real Isles terrain with the race and combat steps, 24,540 measured ticks on Node 24.22.3. All 30/60/120 Hz schedules produced the same event timeline. The respective p95 step times were 0.055, 0.036 and 0.036 ms. Scheduling outliers reached 16.5 ms. The benchmark uses its own deterministic inputs, including lightning before levitation.
- **Remaining checks** — Profile a physical mid-range phone and a hardware-accelerated desktop at 30 and 60 fps. Check crowded scenes, repeated travel, thermal behaviour, controller hardware, speaker mix, and costume clearance. Keep the online routes disabled until the [authority and transport work](saves.md#before-any-network-rollout) is verified.

## Reproduce

From the repository root, run the following with Node 24. See [SQL verification](saves.md#sql-verification) for the disposable database environment variables.

```sh
node --test --test-concurrency=3 tests/sky/*.test.mjs tests/echo/*.test.mjs
node --expose-gc tests/sky/realtime-benchmark.mjs
```

For the live smoke test, serve the repository's `web` directory on port 3000. Use a separate terminal with Playwright and its Chromium browser available. Set `CHROME` to a system Chromium path if needed. Set `SOFTWARE=1` only to reproduce the software graphics path.

```sh
node tests/sky/realtime-browser.mjs
```

The stepped temple regression uses a fresh save and checks the perfect dodge, all three contacts and the dodge into lightning. A fresh fight can roll different critical damage. The normal-zoom rerun hit for 33 on the finisher versus 22 in the recording, both on tick 210. Set `TIER=medium` for the other graphics preset. Add `SHOTS=/tmp/raijin` to save key frames with an event log. Add `REEL=1 ZOOM=1.38` as well to save all 222 frames for close inspection. The hooks apply to the Playwright page only.

```sh
node tests/sky/realtime-temple.mjs
```

Run the timing-sensitive creature budget test without simultaneous graphics capture. It took 1.90 ms per update during a concurrent software rendering run, over its 1.5 ms budget. It passed in isolation and in the final clean suite. The threshold is unchanged.
