# The long road to Warlord Ashyoke

**Since 1-1-2027 all of this lies in the east, turned half round: a place (x, z) of this page is (340 - x, -z) in the world. See [SPREAD.md](SPREAD.md).**

The owner, 27-12: the castle is too close to the mainland; there should be walking, jumping, more gates and puzzles before the boss, one of them with two people.

![map from above](road_map.png)

North is up (z to the south, x to the east). Everything lies west of x -83, over a gulf of lava at y -4.2. Measures and ground: `web/sky/places/peak_road.js`.

| Part | Where (x, z) | What |
|---|---|---|
| Start | (-68, -14) r 15 | The old Slag Yard, behind the Horned Gate, without its boss. The gate and its guards do not change. Who saved here stands on the road. |
| 1 Cinder road | (-83, -14) to (-144, 9), 66 m | Low dunes, a broken cart, a side path to a chest at (-107, -36), the fortress in sight ahead |
| 2 First crossing | to (-185, 14), 45 m | Three pillars, a rest, two boats of slag, then a chain; beside the chain two flat stones for who does not like chains |
| 3 Court of the furnaces | (-188, 35), 22 x 18 m | Three rocks in grooves, three mouths. A lies behind B, B behind C, so C, B, A. Nothing can get stuck. Gate 2 at (-199, 35) |
| 4 The forge | (-207, 31) to (-207, -19) | Three hammers across the way, a rest, three round presses. A ridge of basalt (x -199, z 5 to 23) stands between the crossing and the forge |
| 5 Hall of the two rocks | (-207, -30), 24 x 22 m | A wall in the middle, a rock on both sides. A rock goes no further than 45 % ahead of the other. Gate 3 at (-219, -30) |
| 6 Last bridge | (-219, -30) to (-233, -30) | Then the yard |
| Yard | (-248, -30) r 15 | Everything of the old yard, the cage and the shields, moved by exactly (-180, -16), same heights, same turn |
| Chain lift | (-60, -23) to (-224, -25) | There once you have opened gate 3 |

Rules
- Falling: back to where you last stood, by the rule of `sim.js`. The lava never ends anything.
- What you opened stays open for you. Too strong: you stand again behind the last gate, (-222, -30).
- Whoever holds the ice key, or has a friend fighting there, finds everything open and the lift there.
- Two people need no new word on the line: where the other one stands behind his rock says how far that rock is.
- Nobody else there: your own animal pushes the second rock, slower. `WITH` in `echo/peak_road_rules.js` is the one switch: 'pet' (friend or pet) or 'friend' (friend only).
- A friend's rock follows him: once he pushes it, it comes after him here, also after a hole in the line. When he goes through gate 3 while your rock was nearly home, it opens for you too.
- Over the gulf the umbrella folds after half a second, so nobody glides past a gate.
- The lens: walls, gates, rocks and presses are in `C.cow.lens`; while you push, `cam.push` brings it round behind you.
- A marker asks `nextOnRoad({x, z}, lift)` in `places/peak_road.js` where to point: a shut gate first, never through a wall.
