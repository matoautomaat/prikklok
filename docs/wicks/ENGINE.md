# What the present fight engine can carry (for the new mode in place of Lantern Deep)

Project read only: `/home/user/prikklok-r9` (paths below are under `web/sky/`). Nothing in it was changed.
Test copies and scripts: a private folder (`web/` = game rules with longer SHARE/PACK lists,
`webp/` = the same plus the horde changes of part 2; `bench.mjs`, `wave.mjs`, `today.mjs`, `zero.mjs`, `hero.mjs`).

## 0. Decisions in short
1. Keep the engine: fixed 60 steps a second, phone records inputs, service replays. It carries hordes after about ten small rule changes.
2. **At most 12 alive** (16 only for a short peak). **Per recording: 45 s and 100 enemies with 12 alive, or 60 s and 100 with 8 alive** (820 and 677-803 ms cold). A stage = 2-4 recordings in a row.
3. Waves come out of the seed INSIDE the step function. Never from the clock, never from `F.rand`.
4. The run has its own hero object, `run.hero`, with its own level, weapon, spells and charges. The real hero is never read or written in a fight.
5. Drawing: 12-16 present bodies already fit the ~120 draw-call budget (1 call each, 2 with shadow). Triangles and per-body work are the
   real limit: make light horde bodies first; instancing is step two, only if a phone shows it is needed.
6. Old open runs: close them kindly at `open`, keep best/rooms/gifts, never replay an old fight under new rules.

## 1. Measured: what a replay costs
Node 22, this machine, busy with other work (load 6-9), CPU time of the whole process. Service limit is 2000 ms per call, 256 MB.
**Not measured: the real Edge service.** I assume it can be up to 2x slower, so the guard is: cold replay under 1000 ms here.

### 1a. N enemies alive for the whole 60 s, fighting all the time
Four replays in one process, but the recording ran first, so "first" is already partly warm. Same result every time.

| alive | game rules, first -> best | per step | horde rules, first -> best | per step |
|---|---|---|---|---|
| 1 | - | - | 285 -> 56 ms | 16 us |
| 4 | 401 -> 111 ms | 31 us | 404 -> 102 ms | 28 us |
| 8 | 482 -> 125 ms | 35 us | 486 -> 151 ms | 42 us |
| 12 | 649 -> 195 ms | 54 us | 568 -> 151 ms | 42 us |
| 16 | 761 -> 275 ms | 76 us | 725 -> 214 ms | 59 us |
| 24 | - | - | 975 -> 402 ms | 112 us |

(Game rules with more than 4 needed only the longer SHARE/PACK lists; unchanged, enemy life becomes NaN from the fifth on.)

### 1b. Waves out of the seed, dead are replaced (honest cold numbers: fresh process)

| alive / came in total | fight | cold | 2nd | 3rd |
|---|---|---|---|---|
| 4 / 40 | 32 s | 385 ms | 396 | 94 |
| 8 / 100 | 54 s | 677-803 ms | 470-545 | 170-224 |
| 10 / 40 | 19 s | 379 ms | 344 | 148 |
| 12 / 60 | 25 s | 579 ms | 399 | 155 |
| 12 / 100 | 41 s | 820 ms | 543 | 166 |
| 12 / 150 | 59 s | 1063-1154 ms | 645-817 | 227-314 |
| 16 / 200 | 55 s | 1265-1439 ms | 725-783 | 296-353 |
| 12 / 300 | 116 s | 1398-1499 ms | 918-963 | 427-461 |

Every replay gave exactly the recorded result. Importing the engine: 34-52 ms once. Memory: 59-87 MB in all, no problem.
Dead bodies left in `F.enemies` made it about 20% dearer (1286 against 1077 ms): take them out after about 1 s.
Recording size: 4.0-4.8 KB per 60 s, 9 KB per 119 s. One request takes it (24 000 bytes, `supabase/functions/echo/server.js` L6).

For comparison, today's Lantern Deep in a fresh process: 4 foes for the full 120 s 616-792 ms; the small giant of floor 5 (93 s) 331 ms.

### 1c. Where the time goes (16 alive, profile)
- Enemy step `foes` (`combat/rt_threats.js` L436) 58%: `act` L446 38.5, in it `think` L413 25.4 and `roam` (`combat/rt_brain.js` L100) 12.7.
- Clearing memory 13%; line of sight (`trace`) 10%; keeping bodies apart, all pairs (`apart`, `combat/rt_walk.js` L41) 10%.
- Your own hero 7%, `visible` 7%, spells 5%, your movement 3%. (Shares overlap; they are "including what it calls".)
- Most of a COLD replay is the engine warming up, not simulation: warm is 3-5x cheaper.
- Cheapest wins if ever needed: dead ones out of the list; far ones think every 2nd-4th step (by frame number and index); grid for `apart`.

## 2. How many at once, how many after each other, and what stops hordes today
Advice: 8 normal, 12 busy, 16 for a peak of at most ~10 s; elites count as 2; a boss with at most 6 small ones.
In total about 100 per recording (150 took 1063-1154 ms cold: too near the limit if the service is 2x slower); unlimited per run, because every recording is its own service call.

Must change (all only when `F.horde` is set, so hunts and giants stay exactly as they are):
1. `combat/rt_threats.js` L139 `SHARE` and L141 `PACK` have 4 places. Give horde foes their own life and power instead (from the ticket).
2. `combat/rt_hits.js` L123 + L186 `MOST = .5`: no blow takes more than half a life, so **nothing ever falls in one hit**. Skip for `e.weak`.
3. `combat/rt_brain.js` L16 `SPACE` 24/60 s and `free` (just below): only two may attack at a time. Tested with SPACE 8/60 and at most 6 attackers,
   4 of them near. Keep a readable limit: 3 early, 5-6 late in the run.
4. `fell` L163: every death heals 8% and makes ALL others jump back and rest .9 s; in a horde nobody would ever attack. Off for hordes.
5. `fell` also gives the win when nobody lives: it must first ask "is more coming?" (`F.more`).
6. `away` L180: enemies out of sight or far end the fight as an escape. Off in the closed rooms of this mode.
7. `jobs` L193 runs once at the start (`combat/rules.js`): newcomers need a job and an index when they arrive.
8. Dead: out of `F.enemies` after ~1 s (the picture still needs that second, `combat/integration.js` L600).
9. `raw.max` with i > 0 marks an enemy as `helper` (`enemy`, L165): give waves another field for life.
10. Boon `burst` (`combat/profile_depths.js` L80) hits everybody within 4 m on every death: cap the chain (e.g. 6 a second).

Already fine: a melee swing hits everybody in its cone (`combat/rt_hero.js` `strike` L38), `strikeArea` L44, `chain` L249, `well` L237 (pulls together),
fields `runFields` L19. You are safe .48 s after a hit (`hurt` L266), so a horde cannot kill in one moment.
Limits of a room: `LAYOUTS` (`profile_depths.js` L21) half 8 m, boss room 10.5 m. For 12+ use half 11-13; the spell/camera tests expect <= 11 now
(`tests/sky/depths.test.mjs`), and `act` lets foes beyond 22 m idle, so do not go above ~14.
Two minutes is the hard limit of one recording (`MAX_STEPS` 7200, `combat/rules.js` L22). Keep it.

## 3. Drawing 12-16 of the same kind on a phone
Read from code and documents, **not measured on a phone**. Budget in `docs/AI-DEVELOPMENT-COORDINATION.md` L161: about 120 draw calls, 220 000 triangles.
- Today a beast is ONE draw call: body, outline, face and glow are one shape (`echo/beasts.js` L87-93). Shadow is a second call, only on tiers
  medium/high (`look.js` L30-32: low has no shadows and no outline). The round room is about 5 calls (`echo/depths/room.js`);
  the notes record at most 17 calls and 31 000 triangles inside today (tier low).
- So 16 bodies = 16 calls (low) or up to 32 (medium), plus room, you, weapon, marks and effects: an estimated 50-80. **Within budget without instancing.**
- What really grows: triangles (near form up to 7000; the first five nearest always get it easily, L163, and the outline doubles the points drawn),
  and work per body per picture (own bones, own bone picture sent to the card, own material).

Step one (do this):
- Horde kinds get a pack whose NEAREST form is only 1200-1800 triangles, at most 16-20 bones, no outline, one 512 picture, <= 100 KB.
  16 x 1500 = 24 000 triangles.
- No real shadow for horde bodies; one InstancedMesh of round blobs under all of them (1 call; `combat/view_spell_meteor.js` shows the pattern).
- `free` in `beasts.js` L154 keeps only 3 spare bodies per form: raise to 16 for horde kinds, or every wave makes and throws away bodies.
- Level 2 bodies already move every 2nd-3rd picture (L164); let horde bodies beyond the nearest six do that too.
- At most 3 horde kinds in one recording, all loaded before it starts (`beasts.load`). Give variety by size, hue and an elite with a glow.
- Labels: names and bars of others are already hidden above 4 enemies (`combat/interface.js` L160). Good. No damage number per small hit: add them up.

Step two (only if a real phone falls under 45 pictures a second): one InstancedMesh per kind, all bones in one data texture with one row per body.
The game has exactly this for people: `echo/folk_draw.js` L41-45 (reads the bones by row `aSlot`), L77-79 (rows), L95 (`put`), L110-122 (who is
drawn how). Per kind 1 call, any number. Needs per-body flash, fade and hue in the same row, and a new `B` with the same functions as `Beast`
(place, walk, do, mood, glow, fade, lookAt), because `combat/view*.js` speaks to bodies only through those. Estimated: 16 bodies of 3 kinds = 3 calls.

The five new models `rogue/art/d1..d5.glb` hold 14 111-15 699 triangles each, **no bones and no actions**. They need: fewer triangles, bones,
actions, and the game's pack form. That is more work than the rules. Bosses/elites may keep ~7000 triangles with outline and shadow.

## 4. A fresh character that never touches the real one
- `statsOf(h)` (`echo/rules/hero.js` L162) only looks at the object it is given. Tested: `statsOf({...heroOf({}), skills: []})` gives level 1,
  104 life, sword, no spells; level 6 with `staff0` and one spell gives 119 life, staff, `[8]`; the real hero object stayed the same.
- Mind: `heroOf({})` starts WITH three spells (1, 38, 23). The run must set `skills: []` itself.
- Tested: a fight with no spells runs to the end (level 1 against one normal animal of 509 life: 27 blows, 11 s). In a horde a small one should
  have 25-60 life at the start, so 1-3 blows.
- Where the real hero comes in today, and must not any more (`echo/rules/depths.js`):
  - L125 `strengthOf(statsOf(hero), ...)` -> `statsOf(run.hero)` plus run upgrades;
  - L126 the `same` key -> of run.hero;
  - L127 `p.charge` -> `run.charge`;
  - L131-134 `begin`: `base: hero.level` -> no base; hardness goes by stage and time in the run only;
  - L148 `carry(...)` writes charges back to the real one -> write `run.charge` only;
  - L152-155 XP/dust/crystals during the run -> one reward to the real character at the end of a stage or the run.
- On the phone: `combat/integration.js` L64 `refresh` takes stats from the real hero (`store.state`). While a run is on, `options.stats` must come from
  the ticket. Then buttons (L119), weapon in hand (`combat/view_carry.js` L142) and reach follow by themselves.
- Run XP: count it inside the replay result, give levels between recordings. Level choice = one of three from the service, as `choicesOf` L90 does.

## 5. Where found weapons and spells live
All in the player's own row, in `p.depths.run` (now L5). No new table, no change to the real bag.
```
p.depths = { v: 2, best, rooms, gifts, old: { best, rooms },
  run: { v: 2, id, seed, stage, part, hp, charge: {spell: n}, hero: { level, xp, gear: {weapon}, skills: [..max 3], up: {}, ranks: {} },
         bag: [up to 6 weapon ids], boons: {id: n}, coins, pick: {kind, three choices} | null, fight: {id, seed, version, stats, waves, at} | null } }
```
Under 2 KB. `showDepths` (`echo/rules/hunt.js` L317) sends it to the phone without `run.fight`, as today.
- Own small item table for the mode (original names), each pointing to an existing weapon family (`WEAPON` in `rt_hero.js`) and an existing perk.
  Do not put them in `ITEMS`: then they could end up in the real bag.
- Rules stay: 3 spell places, at most one ultimate (`echo/rules/spells.js`, PLACES/mayCarry). Only spell numbers up to `LAST` = 61 exist in a recording.
- Chest: opened BETWEEN recordings. The service makes three choices from `run.seed` + chest number; the phone sends only the number chosen, like `boon`.
- Things on the ground during a fight (coins, healing, XP): made and picked up inside the step function (you within 1.2 m), so the replay counts them.
- Changing weapon during a recording: the simulation can do it (tested: sword -> staff plus a new spell at step 200, fight went on normally), but it must
  then be a recorded input. Not needed for version one: chests and choices between parts are enough, about every 45 s.

## 6. Later waves, always the same
- The ticket carries only the seed and a wave list made by the service: `[{at, keep, total, kinds, elite}]`.
- Wrap `F.step` as `bless` does (`profile_depths.js` L56-87): after each step, if alive < keep and total not reached and gap passed, add one.
- Own dice: `rng(hash(run.seed, stage, part))`. Not `F.rand`: one extra blow would shift every later enemy.
- Only frame number, number alive and number fallen may decide. Never clock, frame rate, screen or loading.
- Place: 8-12 fixed doors per layout (today only 4 `SPOTS`, `depths.js` L35), free of pillars, at least 5 m from you, chosen by the own dice.
- First .8 s an arriving enemy stands in its sign: cannot hit, cannot be hit. That also hides a slow body. Ids rise (`w1`, `w2`, ...), never reused.
- `combat/integration.js` L596 already makes a body for any new enemy it sees. Still to add: loading kinds beforehand, and giving bodies back while the
  fight goes on (now only at the end), and dropping them from `prev`, `high` and `models`.
- A part ends when total is reached and all have fallen, or at a fixed step (45 s with 12 alive, 60 s with 8): then the rest burn away and the part counts as passed
  (weak players must not get stuck, and the service never gets a two-minute horde).
- Boss: own recording, up to 120 s, at most 6 small helpers at a time. Phases by life: `changePhase` L360; only one giant calls helpers now.

## 7. Runs still open in the old form
- Nothing earned is waiting in them: XP, dust and crystals of old rooms were given at once (`depths.js` L152-155). So closing one loses only the place.
- At any `deep` action: `p.depths` without `v: 2` -> move `best` and `rooms` to `old`, keep `gifts` (never give one twice), `run = null`, set `v = 2`.
  Show one line once: the Lantern Deep has changed; your record is kept.
- An old fight that arrives afterwards: `endRoom` L138 must answer `how: 'old'` and touch nothing. It does so for another `HUNT_VERSION` (L144), but
  L144 keeps the same old room open; add the check on `run.v` before it.
- A phone with the old page: `room`/`boon`/`stop` get the same `'old'` answer; the page already shows "begun before an update" for fights.
- `HUNT_VERSION` changes with the new rules, so hunts under way at release end as "old" too, as with every combat release.
  New versions while a NEW run is open: throw away only `run.fight`, keep the run, play that part again.
- Runs expire after 3 days (`KEEP`, L18). Keep that.

## 8. Tests that must come with it
1. 12 alive / 100 in total / 45 s: cold replay in a fresh process under 1000 ms here, warm under 400 ms; same result, twice.
2. The real hero object is byte for byte the same before and after a whole run, except the reward at the end.
3. Hunts and giants: old recordings give the old results (horde rules only with `F.horde`).
4. Old-form save, with and without an open fight: opens, keeps record and gifts, begins new.
5. No NaN in any life or damage with 1-16 enemies; no wave place inside a pillar.
6. After deploying to test: time one real 12/100 recording on the Edge service. **Until that is done, 12 alive is an estimate, not a promise.**

## 9. Not checked
Real Edge speed; a real phone; sound with 12+ voices (`combat/sound_hits.js`, `sound_ready.js` prepare per kind, but nobody listened);
camera with 12 around you (`combat/framing.js` L55 goes over all); my horde rules were tested by a simple robot, not for fun or fairness.
