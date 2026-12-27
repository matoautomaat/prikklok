# What is wrong in the live game (main 095b51e3)

Played in Chromium, 844x390, tier low, with made-up profiles. "Touch" = done with a finger on the page. "Robot" = the game's own rules (`sim.js`, the page's course, `C.tend`) with
thousands of random runs and jumps; what only the robot saw is marked. No real phone was used. How bad: **blocks** / **annoying** / **small**.

| # | land | what happens | steps | how bad | state |
|---|---|---|---|---|---|
| 1 | isles, haunt, fair, Bellwater, Skerry (the great ship and rims of isles) | You fall, the cloud puts you on the rim, you slide off and fall again, up to three times, then you are taken far back | stand on the outer edge of the ship's deck, about (-14, 0.9, 58), step off, keep your hands still | annoying. Robot; by touch I fell once and came back on the rail | **repaired** on this branch: `web/sky/echo/foothold.js`, test `tests/sky/foothold.test.mjs`. Page only |
| 2 | isles, Bellwater, Skerry, haunt, Peak (bowl) | Rock or a steep slope throws you sideways, 1.5 to 57 m in one step | isles: jump up the slope at (76.9, 3.6, 37.7); Skerry (-5.9, 0.8, -15); Peak: jump against the wall of the bowl | annoying. Touch: two jumps of 2 m in 20 tries; the long ones only robot | **repaired by the phone session** on `claude/phone-play` (7b144efb, `web/sky/sim.js`, test `thrown.test.mjs`), function first, then web. Counted by the robot below. My own proposal [`patches/rock-throws-you.patch`](patches/rock-throws-you.patch) is no longer needed: take theirs |
| 3 | Peak, stairs behind the stone door | You jump over the cave wall and stand on a black floor inside the rock | from (-2.8, -13.4, -55.9) forward and jump twice, kick off the wall | annoying. Touch. Robot: 305 of 948 tries from the stairs, 8 of 967 from the maze | **repaired**, page and service (`places/peak.js`, new storey `C.rock.AB`; the mountain's rock ended above the stairs and nothing lay between the lawn and the storey below). Function first, then the page. The phone session closed the same hole on `claude/phone-play` (storey `L`, 7e5d6041): take one of the two |
| 4 | castle, under the bridge to the demon castle | You hang under the bridge until you touch the stick, then the wind brings you back in about 8 s | fall in beside the bridge, drift under it to (-60, -2.6, -8), hands off | small. Robot | `C.fall` in `web/sky/places/castle.js`: the wind blows up but not sideways there |
| 5 | every land with giants | Your own animal beside you: the button "Pet" took the place of the sword before a giant that is awake, so you jumped instead of striking | stand before a giant with your animal next to you | annoying. Touch | **repaired**, page only (`combat/armed.js`, `lair.js`, `integration.js`), test in `realtime-armed.test.mjs` |
| 6 | demon castle, Vhorrak's court | Close to the keep the lens stood behind the rim of its roof: you saw neither yourself nor him | fight him with your back to the keep | annoying. Touch: 1 of 8 places before, 0 of 8 after | **repaired**, page and service (`places/demon.js`, only the lens sees it), test `keep_rim.test.mjs`. Function first |
| 7 | Peak, the Hollow Emperor | Your sword is lit before him, you strike, nothing happens and nothing is said. He sleeps until the other four have bowed, but only the old way of fighting said so | go to his hall without the other four beaten, strike | annoying, looks broken. Touch | **repaired**, page only: "It sleeps until the other four have bowed." Test `sleeper.test.mjs` |
| 8 | park games, inside the restaurant | The button "Ride" stays, does nothing and says "Let it come beside you first" | with a grown animal start Root Caves and tap Ride | small. Touch | **repaired**, page only (`echo/ride.js`, `pals.js`), test `ride_free.test.mjs` |
| 9 | isles, gate of the great ship | Walking back from the jetty the sign "Travel ship" hides you for a moment | stand under the gate, look inland | small. Seen after being put there, not walked | not seen again on main 6d12db1d: walked under it both ways and stood at ten places, 28 pictures, you are in every one (the gate goes thin before the lens) |
| 10 | park halls (Root Caves, Lost Surveyor, Meteor Watch and the five other games you play standing still) | Your big animal stands before the crystals | same as 8 | small. Touch | **repaired**, page only (`echo/park.js`): it goes aside in light when the game begins and is back beside you after Stop. Test `park_corner.test.mjs` |
| 11 | park | The button "Park map" lay over the small round map | go to the park | small, but always in sight. Touch | **repaired**, page only (`echo/park/guide.js`): it stands beside the map. Same test |
| 12 | beach, volleyball | Your animal stands on the court beside you during the match | walk onto the court with a grown animal, Play | small. Touch | **repaired**, page only (`echo/beach/volley_play.js`), aside while you play, back when you leave. Same test |

## Numbers behind 1 and 2
- Falling again after coming back, places the robot stood on, before and after the repair: isles 6 of 7,779 to 1, haunt 3 of 3,944 to 0, fair 4 of 3,899 to 0, Bellwater 1 of 3,840 to 0, Skerry 1 of 4,635 to 0. Park: 0 of 17,117 either way.
  Peak: 1 of 5,633 either way, a place inside the rock that number 2 throws you to. Isles: the one left is (46.8, 14.9, -74.4), a rim.
- The patch for 2, thrown further than 1.4 m, before and after: Peak bowl 69 of 736 to 0 of 408, stairs 2 to 0, slides 8 to 0. In 6,000 random starts a land, before and after: Bellwater 47 to 6, castle 37 to 1, isles 6 to 6, Skerry 3 to 2 (furthest 38 m to 1.3 m). No new places to get stuck.

- The phone session's repair of 2, same starts and keys, thrown further than 1 m on main 6d12db1d and on 7b144efb: castle 1,679 of 14,401 to 0, Bellwater 711 of 19,874 to 0, isles 51 of 18,892 to 0, haunt 41 of 27,762 to 0, Skerry 7 of 21,981 to 0, fair 0 both, Peak from any floor 859 of 21,083 (furthest 70 m) to 15 of 21,112 (1.8 m), and all that is left stands at the stampers of the maze, which push you on purpose.
  Hanging in rock: from the roads of the Peak 12 of 119,906, near (28 to 35, 7, 4 to 10), out by themselves within 0.7 s. From any floor of the Peak 490 of 21,112 (main: 0), out with hands off within 5.3 s, two after pushing. Never stuck for good. Other lands: 0.

- Repair of 3, the robot stays on the black floor for half a second or more: 12 of 7,892 tries before, 1 of 16,370 after, and that one was thrown there by number 2. Touch: seven jumps against the wall beside the stairs, back on the stairs each time.

## Looked at and fine
- Peak, off the edge of the turtle: 8,631 runs and jumps, always back on the lawn (the page takes the hidden rock away while you fall).
- Peak, the ways through the caves: nobody thrown when you just follow them.
- Park and the edge of every land above: no place to get trapped, nothing that falls for ever.

- Book, touch: all tabs, and the buttons on Skills, Settings, Bag, Friends, Monsters and Gear one by one (of a row of alike ones the first two): each does something, nothing off the screen, no errors. The seven goals of the map each close the book and set the mark.
- Spells, touch, against the straw figures, one time each: cast, ended, you can walk again: all but 15, 43 and 52 (my test profile did not get those). These three were done later by the robot in a real page (keys): they begin, end, hit, and you walk on. An ultimate needs a full charge and 47 and 57 cannot be cast while you float; that is meant.
- Giants, touch, level 61: they begin, move, get hurt and hit back: nian, krakel, diepbek, donderwiek, holle (awake), empress, ashyoke, knell, ozmarel, vhorrak, vesper, bellhart, croaker, skerrok. Only the beginning of each fight, none was won. Not: plough, raijin, sovereign.
- Fights, touch, isles: bambas, vliero, snippo, tingel, kwaki, lampio, dakko, geodor, porsela, zegella, theepo, lotil, trommo, zijdra; Peak: lumi, oeli, zijdra, lotil, theepo, dakko, kwaki, geodor. Not: sleet, mosso, vonkel.
- Riding (geodor, bambas, zijdra): on, walk, jump, sprint, book open and shut, off, and you walk on at once.
- The great ship: to all eight lands and back, ground under you and walking each time, your animal comes along. Reloading in the demon castle: you stand where you were.
- Disney Park: 31 attractions, each begins; 27 ended with their own Stop or Out and you walk on, the three you walk through (Windlass, bridges, maze) need none, the rail was ridden out. None played to its end.
- Restaurant: sit down, feed the fish, pet the cat, wash plates, cut vegetables, warm meal, wave, to the camp. "Fold dumplings" was found but not tried.
- Two pages of one browser (no server between): they see each other, all eight dances, a chat message, and who leaves is gone within 2 s.
- House (your own), touch: in through the door, Decorate, put a lantern down, turn it, garden, Done, walk on; it all stands there after reloading. Off three sides of the garden: back on the grass within 6 s. Not: buying, a visit to somebody else.
- Reloading in the middle of a fight (the Old Nian): you stand where you were, can walk, and the fight can begin again.
- Fights to their very end (main 6d12db1d): won and saved (counted by the rules of the service, xp, stones and dust kept, you walk on): Nian, Plough, Knell, Skerrok. Lost by touch: Nian and Knell: "Nice try", you stand up, walk, and begin again within about 10 s.
- Packs, touch, isles: mosso with bambas, and two mosso, both won (22 and 25 s), reward saved. Ebbstone Coast: two sleet cranes, begun twice, lost both times, you walk on. Vonkel: robot only. "Raijin" and "sovereign" are no giants of this game, only old words in `rules/hero.js`.
- Reloading: 2.5, 7 and 12 s into a journey with the ship, you can play and walk. In the Haunted House: you stay in that land. In the middle of the finishing film of spell 49: you are back beside the giant and can walk, but this fight does not count, because the last blow falls at the end of the film.
- Two pages of one browser at one giant (Nian, his life made smaller): both strike, both see "With b · your part 88%", both win, both rewards saved. The film of spell 49: both see it, nobody is hurt, the win is saved.
- Houses, two pages: your own and that of a neighbour out of the list at the ship. The neighbours are the made-up ones of the test game. You see the other's garden, there is no Decorate, you walk about. Two players in one house was not tried.
- Beach: music, lie down, volleyball (a whole match lost 0-7, leave the court, play again). Table tennis in the garden: a whole match, Quit, walk on.
- Party Plaza: Dumpling Rain, the lily pond and Tile Step one after the other with an animal beside you: rule, count, play, stand of honour, Out, walk on each time.
- Seen, small, not repaired: at the lowest picture quality the thin twigs of the bare trees at the Haunted House look speckled.

## Not looked at yet
Park games to their end, two players in one house, the other Party Plaza games in one row, a real phone, a real server.
