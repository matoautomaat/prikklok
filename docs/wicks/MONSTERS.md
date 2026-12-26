# MONSTERS for the new castle mode (private design note)
Read: STUDY.md, art/demons.jpg, art/d5b.jpg, rt_kits, rt_brain, rt_habits, rt_nature, rt_joints, rt_croaker, profile_depths, rules/depths.
All numbers are first settings to be tuned by playing. Nothing here was run. Names are our own inventions but were not searched for on the web.

## 0. Measures used below
- N = one normal hit (middle blow of the combo) of a player who is normally built for THAT stage. Life is written in N, so it stays right when the player grows.
- % = share of the player's full life. s = seconds. m = metres. Player is about 1.7 m, walks 7 m/s, dodge lasts .275 s and comes back after .82 s (rt_hero.js).
- Tell = first visible sign until it hurts. Recovery = time it stands and can be hit freely.
- M1 wax imp, M2 mask priest, M3 bell brute, M4 candle judge, M5 furnace demon.

## 1. What the engine does now, and what must change for a horde
| Now (file) | Why it stops the horde | Proposal, this mode only |
|---|---|---|
| free(): at most 2 animals busy at once, 1 near | 15 monsters would stand and watch | Attack points per stage: 3 / 4 / 5 / 6. Swarm costs 1, others 2, heavy 3. At most 1 heavy and 2 far ones at once |
| SPACE .4 s between blows of two animals | with 15 of them it feels like a queue | .4 stays for blows of 10% or more; swarm bites .15 s apart |
| a pack is at most 4, room 16 x 16 m | no place | floor hall 28 x 28 m or wider, boss hall half = 14 m |
| MAX_STEPS = 2 minutes a fight | too short for a stage | stage in pieces, one recording each; boss piece up to 4 minutes |
| fell(): all others jump back .9 s when one dies, you heal 8% | something dies every .3 s: they would never attack and you never die | off for normal kinds; keep it only when an elite dies |
| jobs(): one in front, others walk round | good idea | keep, but as rings: inner 6 places at 2 m, second ring at 4.5 m, far ones at 7 to 9 m |
| shown(): out of view nobody starts | fair on a phone | keep for all, bosses too. Exception: own warning at screen edge for charger and flyer |
| every kind: 4 strings + a habit | too much to read with 15 | normal kinds: ONE attack, ONE habit. Elites two. Only bosses have strings |
- Tell never under .47 s (their own rule in parse). Here swarm .5, others .7 to 1.4.
- Living at once: stage 1: 8 to 12, 2: 12 to 16, 3: 14 to 18, 4: 16 to 20. Hard limit 20 on a phone, 12 on a slow one (the rest waits at the edge: same total). The limit must be fixed at the start of a run and written in the ticket, or the replay on the server differs.
- Each kind is one instanced or shared mesh with 3 to 4 baked clips (walk, blow, hit, fall); beyond 10 m animate every second picture. Fallen ones lie 3 s, at most 12, then sink into the floor.
- Chance only from F.rand; all new states in the fight, not in the picture. Same rule as now.
- Floor dark and grey (value about 20 to 25%), monsters 40 to 60% with one glowing part, warnings brightest. The present room is light and warm: too friendly for this.

## 2. The ten normal kinds
| # | Name | Role | Made of | Height | Life | Speed | From stage |
|---|---|---|---|---|---|---|---|
| 1 | Tallow Imp 烛油小鬼 | swarm | M1 x .62 | 1.05 m | 1 N | 5.2 | 1 |
| 2 | Slaghorn 熔渣角魔 | charger | M5 x .5, no wings, tail short | 1.9 m | 4 N | 3.0, charge 15 | 1 |
| 3 | Hollow Cantor 空面咏者 | caster behind | M2 x .85, no antlers, violet | 1.8 m | 2 N | 2.6 | 1 |
| 4 | Blister Wick 胀烛鬼 | exploder | M1 x .85, body blown up x 1.5 wide | 1.4 m | 2 N | 3.8, last run 6 | 2 |
| 5 | Gravelamp 提灯唤骨者 | raiser of the fallen | M2 x 1.05, full antlers, green | 2.3 m | 5 N | 2.2 | 2 |
| 6 | Bell Warden 钟盾卫 | shield bearer | M3 x .62, bell held in front | 1.9 m | 5 N + shield 4 N | 2.0 | 2 |
| 7 | Twincast 双生蜡魔 | splitter | M1 x 1.2, pale wax, two candles | 2.0 m | 4 N, then 2 x 1.5 N | 3.0 | 3 |
| 8 | Ash Kite 灰翼魔 | flyer, from the side | M5 x .42, big wings, no tail ball | 1.5 m, hangs at 1.6 m | 2 N | 5.5, dive 13 | 3 |
| 9 | Bronze Toller 铜钟巨汉 | heavy | M3 x .95 | 2.9 m | 12 N | 1.7 | 2 (one), 3+ |
| 10 | Purse Gremlin 吞金小鬼 | runner with treasure | M1 x .7, gold wax, sack on its back | 1.2 m | 6 N | 6.3 | any, 1 per stage |

| # | Attack | Tell | Damage | Recovery | Between two | How you see it |
|---|---|---|---|---|---|---|
| 1 | bite, 1.4 m in front | .5 | 4% | .6 | 1.8 | crouches, candle flares white |
| 2 | charge in a line, 9 m long, 1.5 m wide | .95 (line fixed from .6) | 14% | 1.1; 2.0 if it hits a wall | 5 | scrapes once, red lane fills from its feet |
| 3 | slow ghost ball, 6 m/s, 1 m, up to 12 m | .75 | 8% | .9 | 3 | lifts both arms, ball grows between hands |
| 4 | runs up and bursts, circle 2.4 m | 1.1 after it stops | 18%, others in it 6 N | dies | once | belly blinks 3 times, faster each time, circle on the floor |
| 5 | raises up to 3 fallen imps within 7 m | 1.6, can be broken | 0 (imps come back at 1 N) | 1.4 | 7 | green thread from lamp to each body lying there |
| 6 | shove with the bell, 2.2 m, pushes you 3 m | .8 | 9% | 1.2, front open | 4 | pulls the bell back to its shoulder |
| 7 | two-armed sweep, half circle 2.6 m | .7 | 10% | 1.0 | 3 | both arms far to one side |
| 8 | dive to the spot where you stood, 1.4 m | .85 (spot fixed from .55) | 9% | 1.3 on the floor | 4.5 | folds its wings, shadow on the floor shrinks |
| 9 | slam, circle 3.4 m, then ring to 6 m | 1.4 | 26% slam, 10% ring | 1.8 | 5 | arms and bell overhead, bell swings back |
| 10 | none; flees 12 s, then sinks into the floor | - | 0 | trips 1.0 s at each 2 N lost | - | gold column, coins fall at every hit |

| # | Colour of its light | Sound (always different in pitch, so ears can count) | Habit and the lesson |
|---|---|---|---|
| 1 | orange #ff8a2a on black | dry giggle, wick hiss at the blow | come in sixes; one dies, its wax splashes. Lesson: gather and sweep |
| 2 | deep red #ff3b1e | hoof scrape twice, iron rasp | charge knocks other imps over too (3 N). Lesson: use it |
| 3 | violet #a35cff | two low sung notes, second one is the shot | keeps 7 to 9 m, walks away if you are within 3 m. Lesson: break through |
| 4 | yellow to white #ffd23a | kettle whistle that climbs | killed before it stops: no burst on you, but still on its friends. Lesson: first target |
| 5 | green #3dff7a | slow lamp chain, whisper backwards | a 3rd combo blow, spell or 2 N breaks it off. Dead: its raised ones fall too |
| 6 | bronze, green rim #6fc7a0 | dull clang when you hit the bell | front 110 degrees stops 80%; turns slowly (1.5 rad/s). Behind it, a heavy blow or pull works fully |
| 7 | cream #ffe3b0 | wet double breath | halves are .7 s dazed: one area hit takes both. Fire weapons: no splitting |
| 8 | ember #ff6a00 | leather flap, falling whistle | circles at 6 m to the side, never from behind the camera without its cry |
| 9 | copper #d98a4a, cracks red | one deep bell .6 s before the blow | does not flinch from normal hits (white flash only); after 6 N of damage in 3 s it kneels 1.5 s |
| 10 | gold #ffcf3a | coins and small bell, loud, from far | zigzag, away from you, never through the exit |

### Groups (what stands together, cost in attack points left to the engine)
- Wax crowd: 8 imps, 1 cantor. The basic mowing group.
- Stampede: 6 imps, 2 slaghorns. Let them run into their own.
- Choir: 3 cantors behind 2 wardens. Go round.
- Powder room: 8 imps, 3 blister wicks. Chain reaction: the best feeling in stage 2.
- Wake: 10 imps, 1 gravelamp, 1 warden. Break the lamp first.
- Roost: 4 ash kites, 5 imps, 1 cantor.
- Foundry: 1 bronze toller, 8 imps, 2 blister wicks.
- Twins: 3 twincasts, 1 gravelamp.
- 60 to 70% of all bodies are imps or halves; at most 3 different kinds in one group (more cannot be read on a phone). Next group 2 to 4 s walking away.

### Kinds worth a model of their own later (best first)
1. Slaghorn: a four-legged beast, low and wide. Most difference in outline, and running on four legs cannot be made from M5.
2. Purse Gremlin: a squat walking lantern-chest with a tongue; everyone must know it in half a second.
3. Ash Kite: a real bat-like body; M5 small stays a big man with wings.
4. Bell Warden: later, own shield. Good enough from M3.
5. Not needed: imp, cantor, gravelamp, blister, twincast, toller. They really are what M1 to M3 show.
Parts must come off: ask the modeller or cut the mesh in M1 (candle), M2 (antlers, lantern), M3 (bell), M5 (wings, tail). If the wings cannot be cut: fold them flat and show the back dark.

## 3. Elites: six properties
Rules: one property in stage 1 and 2, two from stage 3. Size x 1.35, life x 6 (never under 14 N, never over 70 N), damage x 1.3. 5 to 15 s alive. Counts 12 kills on the stage bar.
Always three signs together: outline in ONE colour, ONE shape above the head (as big as the head), name + life bar at the top. Never told by colour alone.
| Property | Colour, shape | What it does | Tell | What you do |
|---|---|---|---|---|
| Smouldering 余烬 | orange, flame | leaves fire where it walks, 1.2 m wide, 4 s, 4% per .5 s | trail lights up .5 s after its step | fight it in one place, do not follow it |
| Shackled 锁魂 | violet, chain link | always two; violet chain between them, 6% per .5 s if you touch it; both dead within 6 s or the first gets up with 40% | chain blinks .8 s before it is live | stand on one side, bring both down together |
| Domed 铜罩 | bronze, half circle | dome of 6 N; comes back 8 s after it breaks | dome gets cracks at 4 and 2 N | break it with third blows: then it is dazed 1.5 s |
| Tolling 鸣雷 | yellow, bell | every 5 s three circles (1.8 m) at your place, one after the other, 10% each | 1.0 s each, .45 s apart | keep walking in one direction |
| Shepherd 护灵 | green, lantern | friends within 5 m take half damage and cannot flee | green ring on the floor all the time, 5 m | draw the others out, or kill it first |
| Grasping 拖拽 | dark blue with white rim, hand | chain hook 8 m long, .8 m wide, pulls you to 2 m, 5%, then its normal blow | .9, thin line fixed from .55 | step aside: the hook sticks in the floor, open 1.6 s |
Not together: Smouldering + Grasping (no way to stay out of fire), Domed + Shackled (too slow), Domed + Shepherd (cannot be hurt).

## 4. Bosses: common rules
- Order: stage 1 Old Knell, stage 2 Pale Vesper, stage 3 Ozmarel, stage 4 Vhorrak. After that round again with one elite property (second round) or two (third).
- Phases at 70% and 35% life (partsOf default). Damage beyond the border is lost, so a strong build cannot jump over a phase. Signature is always the 2nd action of a phase: everybody sees it.
- Phase change 2.2 s: boss cannot be hurt, no blow falls, all pools vanish, all-white flash, arena changes, one low sound. You get 1 healing drop.
- Rotation = fixed order, repeated, with ONE place (marked ?) where F.rand picks out of two. Learnable, not boring. If you stay further than 9 m for 3 s, the next action is its long one.
- Open: damage x 1.5 (BARE), weak place shines, arms hang down, music drops. No open moment under 1.6 s.
- Two blows that both need a dodge are at least .95 s apart (dodge comes back after .82). Closer ones must be walkable.
- Warnings: red = leave, white rim = jump or dodge through, coloured pool = stays. Nothing hurts without a mark on the floor.
- Helpers: at most 6 imps, never while a signature runs.
- Fair hall: half = 14 m, no pillars for Ozmarel and Vhorrak; for Old Knell 4 pillars that can break, for Pale Vesper 6 dead trees.
- Camera: 15% further away than in the halls; boss never covers more than 40% of the height of the screen.

### 4.1 OLD KNELL 裂钟老魔 (M3 x 1.5, 4.6 m, stage 1). 160 N, about 50 to 65 s. Colour bronze and red.
Lesson: listen. Every heavy blow has one bell stroke .6 s before it.
| Phase | Rotation (tell / damage / recovery) |
|---|---|
| 1 | Fist left, fist right (.8 and +1.0 / 10% each / .7) - DEATH KNELL - Shoulder run 11 m (1.0 / 18% / 1.0; pillar in the way: it breaks, open) - ? Slam 3.6 m (1.3 / 22% / 1.6) or Chain swing, ring from 3 to 6 m, near him is safe (1.1 / 15% / 1.0) |
| 2 | Slam + ring (1.2 / 22% + 10% / 1.0) - DEATH KNELL with 2 rings - Run, turn, run (.95 and +1.2 / 16% each / 1.4) - Chain swing then slam near (1.0 and +1.1 / 15%, 22% / 1.6) |
| 3 | Bell on a chain round him, 2 turns, 3 to 7 m (1.2 / 14% per touch / .8) - DEATH KNELL with 3 rings - 3 slams while walking (1.0 each, 1.1 apart / 18% / 2.4 open) - Run (.9 / 18% / 1.2) |
- Signature DEATH KNELL 丧钟: he strikes his own bell. 3.0 s gathering, bell glows from below. Then rings of sound cross the whole hall at 8 m/s, each with 2 gaps of 45 degrees; rings 1.1 s apart, 16% each. The gaps are drawn on the floor during the gathering; the next gap is at most 40 degrees further. Stand in the gap or dodge through.
- Floor danger: P1 broken stones from a slam block 4 s (no damage). P2 the crack in the bell drips molten bronze: pools 1.6 m, 5 s, 5% per .5 s, at most 5. P3 pools stay 8 s, at most 6.
- Open: after his last Knell ring 2.2 s (bell swings, crack bare). Run into a pillar: 3.0 s.
- Arena: P1 four pillars, torches. P2 the roof bell falls: middle 3 m is a hole edge glowing red (4% per .5 s) and nobody can stand there. P3 pillars gone, floor plates tilt: only light red cracks, hall dimmer; 4 imps climb out once.
- Sound: chain, one deep bell; in P3 the bell is cracked and off tune.

### 4.2 PALE VESPER 白面祭司 (M2 x 1.7, 4.2 m with antlers, stage 2). 190 N, about 60 to 75 s. Colour green and violet.
Lesson: find the real one, and use her pauses. Keeps 6 to 8 m, moves by vanishing (mark .9 s before she appears).
| Phase | Rotation |
|---|---|
| 1 | 3 ghost balls in a fan, 7 m/s (.8 / 8% each / .8) - LANTERN VIGIL - Claw sweep if near, 3 m (.75 / 14% / .9) - ? Vanish, appear 4 m beside you and lunge (.9 / 14% / 1.3) or 3 roots in a row under you (1.0 each, .5 apart / 10% / 1.0) |
| 2 | Raises 4 imps (1.6, breakable by 4 N / - / 1.4) - LANTERN VIGIL - 5 balls, pause, 5 between them (.8 and +1.0 / 8% / .8) - Vanish + lunge twice (.9 and +1.2 / 14% / 1.8) |
| 3 | Three Vespers, only one has a burning lantern (1.5 to look). Each one lunges in turn (.85, 1.1 apart / 12% / the real one 2.0) - LANTERN VIGIL - Root ring round you with one gap of 60 degrees (1.3 / 16% / 1.0) - Spiral of balls 4 s, 2 arms, walk with it (1.0 / 7% each / 1.6) |
- Signature LANTERN VIGIL 守灯: she hangs the lantern in the air, darkness closes in 3.5 s. Only 3 circles of light (2.2 m) on the floor stay safe; everything else 35%. P2: 2 circles that walk 2 m/s. P3: 3 circles go out one by one, .9 s apart, the last one stays. Circles always within 7 m of you.
- Floor danger: green fog, 2 m, roams at 1.2 m/s, 5% per .5 s: 2 / 3 / 4 clouds. Fog raises a fallen imp in P2 if it lies in it.
- Open: after VIGIL the lantern hangs loose 2.4 s: hit the LANTERN or her. Break her raising: 2.0 s.
- Arena: P1 moonlit hall with dead trees. P2 trees grow a wall of thorns along the edge, half 14 -> 11 m, 6% per .5 s. P3 lights out: you see 8 m, eyes, lanterns and warnings glow; thorns stay at 11 m.
- Sound: women's choir far away, whisper on your left or right side = where she will appear; wood cracking for roots.

### 4.3 OZMAREL, THE WAX MAGISTRATE 蜡冠判官 奥兹玛 (M4 x 1.9, 5.2 m, stage 3). 300 N, about 95 to 120 s. Colour black, gold, red wax.
Lesson: count. The candles that burn on his crown (1 to 5) = number of blows that follow. He blows them out one by one. Four arms: UPPER pair high = floor marks, LOWER pair = blows close by.
| Phase | Rotation |
|---|---|
| 1 | Count 2: palm, palm, half circle 4 m (.85 and +1.0 / 13% / .8) - VERDICT - Count 3: wax rain on your place 1.8 m (1.0, .5 apart / 10% / 1.0) - ? Grab, lane 7 m (1.2 / 18%, holds 1 s / 1.6) or Stamp + ring (1.2 / 18% + 10% / 1.3) |
| 2 | Count 4: left, right, both, stamp (.8 then 1.0 each / 13%, 13%, 18%, 18% / 1.6) - VERDICT - Four wax walls, 1 m wide, turn as a cross at .4 rad/s for 6 s with a gap 3 to 5 m from him (1.5 / 12% / 1.2) - Calls 3 wardens as jury, once; else Grab twice (1.1 and +1.2 / 18% / 1.6) |
| 3 | Count 5 in one of two fixed beats (.75 first, then 1.0 1.0 .95 1.4 / 12% each, last 24% / 2.0) - VERDICT - Wax rain 5 + palm (.9, .45 apart / 10%, 14% / 1.0) - Teleport to you, mark 1.0, stamp + ring (1.0 / 20% + 10% / 1.6) - Cross turns, changes direction once with a .8 s stop (1.4 / 12% / 1.2) |
- Signature THE VERDICT 判决: walks to the middle, four arms wide, 4.0 s gathering, light runs up the wax seams. Floor becomes 8 slices; the guilty ones fill red. 45% if you are in one. P1: 4 safe slices. P2: 3 safe, then after 1.6 s the other way round (the safe ones burn). P3: 2 safe, three times, 1.5 s apart; the next slice is always the neighbour of a safe one, so walking is enough up to 9 m from him.
- Floor danger: wax puddles from the rain, 1.8 m, 6 s, slow you to 60% and 3% per .5 s. After 3 s they harden: then you can break them with a blow = small healing drop (one in three).
- Open: after VERDICT all candles are out, he must light them again: 3.0 s, head down, crown bare. In P3 also after the 5th blow 2.0 s.
- Arena: P1 court of black stone, clean. P2 molten wax rises along the edge, half 14 -> 11.5 m (8% per .5 s). P3 the hall lights go out and the floor cracks into 8 gold-lined slices (the same as the Verdict, a help); edge at 10 m; his armour breaks open, runs 25% faster.
- Sound: gavel (wood on stone) for every candle he lights; low voice without words; big in-breath before VERDICT, then .5 s complete silence.

### 4.4 VHORRAK, THE WALKING KILN 窑心魔 沃拉克 (M5 x 2.2, 6.0 m, wings 11 m, stage 4). 380 N, about 120 to 145 s. Colour charcoal and white-hot.
Lesson: heat. The grate in his chest is a meter: dark, orange, white. White = signature next. After it he is cold = open. In P1 and P2 a full series of blows on the grate (12 N within 5 s) delays the heat by one action.
| Phase | Rotation |
|---|---|
| 1 walks | Claw, claw back (.85 and +1.0 / 13% / .8) - KILN BREATH - Tail ball, 200 degrees behind and beside, 6 m (1.0 / 18% / 1.0) - ? Hoof stamp, 3 fire cracks in straight lines 12 m (1.1 / 15% / 1.1) or Horn run 13 m, leaves fire 4 s (1.1 / 20% / 1.4, wall: 2.6 open) |
| 2 flies | Take-off, wind pushes you 3 m (1.0 / 0) - KILN BREATH from the air - 3 dives, each crosses the hall, lane 3 m (1.1, 1.5 apart / 18% / last one 2.4 open on the floor) - 6 coals in a ring, then 6 between them (1.0 and +1.1 / 10% / 1.0) - lands with slam 4.5 m (1.3 / 24% / 1.4) |
| 3 burns | Claw, claw, tail (.75, then 1.0 each / 12%, 12%, 18% / 1.0) - KILN BREATH - Spinning star: 5 streams of coals 6 s at .5 rad/s, walk along with the gap (1.5 / 8% each / 1.8) - Horn run, turn, horn run (1.0 and +1.3 / 20% / 1.6) - Slam + 2 rings (1.2, rings 1.0 apart / 24% + 12% / 1.8) |
- Signature KILN BREATH 窑息: 3.8 s; everything is drawn to him at 2 m/s (you walk 7: always possible), coals fly into his chest. Then a beam 3.5 m wide, 14 m long, for 2.5 s. P1: sweeps 120 degrees, side shown by his head, 40%. P2: 3 straight lanes from the air one after the other, 1.1 s apart, 25% each. P3: one full turn at 1.25 rad/s in 5 s (at 4 m that is 5 m/s, you walk 7), both directions possible (arrow on the floor), 30%; who stays within 4 m and circles with him is safe and hits his back.
- Floor danger: P1 fire of the horn run (1.2 m wide, 4 s, 5% per .5 s). P2 coals leave embers of 1.4 m, 5 s, at most 8. P3 the embers of the star stay 3 s, at most 10.
- Open: after KILN BREATH the grate hangs open and grey: 3.2 s (P3 2.6 s). Blow on the open grate: x 1.5 and big numbers. This is where ultimates belong.
- Arena: P1 foundry floor, edge of chains. P2 outer ring falls away, half 14 -> 12 m, below it glow; edge burns 8% per .5 s (you never fall). P3 he tears two of the chains: the floor glows in stripes that light up alternately, 3 of 6 stripes, 1.4 s warning, 2 s hot, 5% per .5 s, never during the breath; wings burn off to bare bones, he is faster by 20%.
- Sound: bellows in = heat; furnace door clangs = open; wing flap before the dive; at the end all sound is sucked away, then iron cooling and ticking.

## 5. How frightening, without gore
- No blood, no torn bodies. They break like wax, bronze, coal, cloth and bone-white masks. Falling: imp melts to a puddle with the candle still burning 2 s; priest: robe empty, mask rolls; brute: bell rolls and tolls once.
- Fear comes from: eyes in the dark before the body is seen, all imp candles in a hall turning to you at once, a bell far away one hall before Old Knell, silence before a signature, size (Vhorrak fills the doorway first).
- First 1.2 s of every boss: slow walk in, name in English and Chinese, one roar. Can be skipped after the first time.
- No flashing over 3 times a second; all-white flash at most .12 s and only the boss, never the screen.

## 6. Build order and tests
1. Attack points + rings + imp (300 imps in 3 minutes on a phone). 2. Slaghorn, cantor, blister wick. 3. Old Knell. That is a playable stage 1; judge the fun there first.
4. Gravelamp, warden, toller, purse gremlin, elites Smouldering, Domed, Tolling, then Pale Vesper. 5. Twincast, ash kite, other elites, Ozmarel, Vhorrak.
- Tests by a simulated player: who stands still dies at Old Knell within 25 s; who only walks (no dodge) survives phase 1 of every boss with at most 60% lost; every signature has a safe place within walking distance from every point where you can be (check 1000 places); same recording gives the same end on the server; 20 living monsters keep 45 pictures a second or more on a middle phone.
- Tune first: life of the imp (must die in 1 hit), kills per second (goal about 3 in a crowd), share of time that a boss is open (goal 20 to 25%).
- Biggest risks: cost of 20 animated bodies on a phone; parts of the models that do not come off; imps hiding warnings (draw warnings over the feet, imps at half brightness within a boss warning).
