# How the Daughter's Back joins the long road (a trial, 27-12)

Never for release. The long road (`0e594197`), then the great lands as they were that day (`6adfd4e0`), then this land (`a2a63521`). The long road and the yard win everywhere.

**Order that costs least**: this land goes onto the great lands with three generated files in conflict and nothing else. All real work is the road against the great lands. The road's newer version (`5461bed9`) goes on top of the trial with only generated files and the coordination document in conflict (dry run).

| File | Which side |
|---|---|
| `places/peak.js` | both; `C.inside`: outside when over the gulf **or** east of 52; `lay` is imported once |
| `rules/lands.js` | both; the road's three finds, then `DISCOVER: pk_cave`; then `lands.test.mjs --write` |
| `places/peak_east.js` | the warm spring is `pk_warm`: the road's land already has a `pk_spring` |
| `echo/peak.js` | both: `road2` and `east` are put away |
| `echo/peak_rock.js` | both; the mountain seen from the road (`peak_away.js`) takes the **second** far net only, never all three |
| `herd.js` | both conditions in one line: the road's distances, then the tiles of the great lands |
| `nature.js` | the great lands; from the road's side: `!s.bare`, `get fields()`, `dot`, `LATER` / `q.raw` for what has no tiles, the depth of water. **Left out**: the lighter home isles (`MIX`, `LAP`, `LAST`), that is for whoever joins the great lands; `far_ground.test.mjs` is red until then |
| `world.js` | the road's `pools()` (only lights in view) instead of the 110 m rule |
| `echo/quest_far.js` | new: no road when you and the goal are nearest to the same bend |
| `main.js` | both; new line: on the plate of the chain lift its button comes first (below) |
| `cells.js`, `beasts.js`, `snow/*`, `rules/snow.js`, `discover.js`, `skerry.js` | both, no choice to make |
| `tests/sky/peak.test.mjs` | the map may be 480 m wide (it is 431 x 181) |

**OPEN, for whoever joins the great lands with the road**

| What | Where | Done when |
|---|---|---|
| The lighter home isles on the lightest setting: near you the full ground, from 32 m the simpler one, from 70 m the simplest | `nature.js`: `MIX`, `LAP`, `LAST`, `isles[].last`, `.to`, `.out`; `herd.js`: `isle.to`, `from`. Only for land without tiles (`!s.vast`) | `tests/sky/far_ground.test.mjs` is green |

Generated files: always make them again (`copy.mjs`, `files.mjs`). The edits by hand: `peak-join.patch`.

**Nothing of this land had to move**: its first pine stands at x 63, the road lies west of -58. No home is within 20 m of the Horned Gate or 138 m of the other two.

Found on the way, in the road itself (also without this land):
- With somebody in your arms or beside you the chain lift never shows its button; the way back is then shut. One line in `main.js` mends it.
- Between x -83 and -84 `nextOnRoad` points back to the old yard, for one metre.
- Medium at the Horned Gate: 226,000 to 236,000, with and without this land.

Triangles on low, new player, joined (road alone): ship 75,000 (75,000), Horned Gate 86,000 (87,000), first court looking back 71,000 (76,000), hall of two rocks 54,000 (58,000), yard looking back 89,000 (103,000). At most 118,000 (on the way to the Horned Gate) and 74 draws.

Falling beside the top of the chain lift with a companion, low, every picture counted: at most 124,014 triangles sideways (142,264 without the simpler mountain) and 99,317 upright; at most 82 draws. The limit is 130,000.
