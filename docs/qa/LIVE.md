# What is wrong in the live game (main 095b51e3)

Played in Chromium, 844x390, tier low, with made-up profiles. "Touch" = done with a finger on the page. "Robot" = the game's own rules (`sim.js`, the page's course, `C.tend`) with
thousands of random runs and jumps; what only the robot saw is marked. No real phone was used. How bad: **blocks** / **annoying** / **small**.

| # | land | what happens | steps | how bad | state |
|---|---|---|---|---|---|
| 1 | isles, haunt, fair, Bellwater, Skerry (the great ship and rims of isles) | You fall, the cloud puts you on the rim, you slide off and fall again, up to three times, then you are taken far back | stand on the outer edge of the ship's deck, about (-14, 0.9, 58), step off, keep your hands still | annoying. Robot; by touch I fell once and came back on the rail | **repaired** on this branch: `web/sky/echo/foothold.js`, test `tests/sky/foothold.test.mjs`. Page only |
| 2 | isles, Bellwater, Skerry, haunt, Peak (bowl) | Rock or a steep slope throws you sideways, 1.5 to 57 m in one step | isles: jump up the slope at (76.9, 3.6, 37.7); Skerry (-5.9, 0.8, -15); Peak: jump against the wall of the bowl | annoying. Touch: two jumps of 2 m in 20 tries; the long ones only robot | **for the lead**: `web/sky/sim.js`, `probe()` and the loop "walls, ceilings". Proposal: [`patches/rock-throws-you.patch`](patches/rock-throws-you.patch). The service plays this file too, so function first, then web |
| 3 | Peak, stairs behind the stone door | You jump over the cave wall and stand on a black floor inside the rock | from (-2.8, -13.4, -55.9) forward and jump twice, kick off the wall | annoying. Touch. Robot: 305 of 948 tries from the stairs, 8 of 967 from the maze | **repaired**, page and service (`places/peak.js`, new storey `C.rock.AB`; the mountain's rock ended above the stairs and nothing lay between the lawn and the storey below). Function first, then the page. The phone session closed the same hole on `claude/phone-play` (storey `L`, 7e5d6041): take one of the two |
| 4 | castle, under the bridge to the demon castle | You hang under the bridge until you touch the stick, then the wind brings you back in about 8 s | fall in beside the bridge, drift under it to (-60, -2.6, -8), hands off | small. Robot | `C.fall` in `web/sky/places/castle.js`: the wind blows up but not sideways there |

## Numbers behind 1 and 2
- Falling again after coming back, places the robot stood on, before and after the repair: isles 6 of 7,779 to 1, haunt 3 of 3,944 to 0, fair 4 of 3,899 to 0, Bellwater 1 of 3,840 to 0, Skerry 1 of 4,635 to 0. Park: 0 of 17,117 either way.
  Peak: 1 of 5,633 either way, a place inside the rock that number 2 throws you to. Isles: the one left is (46.8, 14.9, -74.4), a rim.
- The patch for 2, thrown further than 1.4 m, before and after: Peak bowl 69 of 736 to 0 of 408, stairs 2 to 0, slides 8 to 0. In 6,000 random starts a land, before and after: Bellwater 47 to 6, castle 37 to 1, isles 6 to 6, Skerry 3 to 2 (furthest 38 m to 1.3 m). No new places to get stuck.

- Repair of 3, the robot stays on the black floor for half a second or more: 12 of 7,892 tries before, 1 of 16,370 after, and that one was thrown there by number 2. Touch: seven jumps against the wall beside the stairs, back on the stairs each time.

## Looked at and fine
- Peak, off the edge of the turtle: 8,631 runs and jumps, always back on the lawn (the page takes the hidden rock away while you fall).
- Peak, the ways through the caves: nobody thrown when you just follow them.
- Park and the edge of every land above: no place to get trapped, nothing that falls for ever.

- Book, on the isles, touch: the seven tabs open and close, nothing off the screen, no errors. Only the first screen of each.
- Spells, touch, against the straw figures, one time each: cast, ended, and you can walk again: 1, 9, 16, 19, 20, 21, 23, 25, 28, 29, 37, 38, 40, 42, 45, 46, 47, 48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60. Not yet: 8, 15, 33, 39, 41, 43, 50.

## Not looked at yet
House, demon castle courts, fights with every kind and giant, the inner pages of the book, rides, travel, reloading, restaurant, dances, beach, park rides, a second page as a friend.
