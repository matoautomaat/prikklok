# The giants' mountain, spread out (wish 9 of 29-12)

The owner: "the giant level everything is too cramped together, i like the new area, but it should be more spread out the giants and things to do".

![from above](spread.webp)

`node docs/peak/spread.mjs` draws it again from the measures of the game and prints the distances.

| Who | Where now (x, z) | Before | The way there |
|---|---|---|---|
| Empress 千足女皇 | (-68, -14) r 15, west edge, opening to the east | behind the mountain | 98 m from the camp, three signs; the old way round the back is still there |
| Old Nian 老年兽 | (130, 86) r 16.5, an open ring of 27 stones south of the Daughter's lake | the old quarry on the mountain (now a resting place with its cat and spring) | 49 m south from the valley road |
| Donderwiek | the summit, as it was | | the climb |
| Krakel, Diepbek, Holle | under the mountain, as they were | | the stairs and the lift |
| Ashyoke 牛肉面 | (588, 30) r 15 | (-248, -30) | valley, hollows, pass, the Horned Kingdom, the Horned Gate (397, -1), the long road |

Above the ground there are at least forty metres between the edges of two fights (`tests/sky/peak_spread.test.mjs`).

**How the bull moved.** His gate, road, yard, cage and lift went as one piece, turned half round (`web/sky/places/peak_turn.js`): every number in `peak_gate.js`, `peak_road.js`, [ROAD.md](ROAD.md) and the files that draw them is still "at home"; `out(x, z)` = (340 - x, -z) says where that is in the world. Tests in those numbers use `tests/sky/bull_home.mjs`.
**Old saves.** `C.edition` 2 and `MOVED_TO`: who saved at the old gate, road or yard stands at the same place of the new one (`places/big.js`). The service takes the cage at all three places it ever had (`rules/snow.js`).
**The Horned Kingdom** 牛角王国 lies between, x 262 to 393: `places/bull_land.js` (measures, walls, river of lava, roads, squares), `echo/bull/town.js` (picture). Its houses: `places/bull_town.js` (which model where, and what is solid of it), `echo/bull/houses.js` (picture), `art/sky/forge/bulltown.py` (the models; look at them with `node art/sky/forge/see_pack.cjs web/sky/assets/peak/bulltown.pack out.jpg`). Its knights: `places/bull_guard.js` (which troop stands or walks where), bodies out of `art/sky/forge/herd.py`, the walk `echo/march.js`, blows `combat/rt_ranks.js`, test `tests/sky/bull_guard.test.mjs`. The peaceful ones who live there: who, where and their words in `echo/bull/who.js`, the picture in `echo/bull/people.js`, bodies out of `art/sky/forge/herd_folk.py`, what their hands do in `echo/beasts/_folk.js`, test `tests/sky/bull_folk.test.mjs`. They exist on the phone alone: no level, no fight, no reward, nothing is sent.
**Training camp.** Free and flat (under 1 m of slope), 16 x 16 m: middle (11, 58), beside the ship. Since release 79 the camp lies at (8, 64.5), its tent away from the birds at (14, 66), its rope clear of the way to the ship: the home pk_meadow11 is only 13.6 m from (11, 58).
**Far away.** A fight takes places up to 640 m (was 500: `combat/profile_open.js`, `profile_replay.js`); between two phones it ends at 655 (`net.js`). Nothing may be laid further east than that.
**The light to the Old Nian** goes over the ground (`echo/quest_place.js`): his old quarry on the mountain is only a place to rest now.
