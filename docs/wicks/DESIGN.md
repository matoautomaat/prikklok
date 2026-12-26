# THE HUNDRED WICKS 百烛城: design of the new castle mode, version 2 (replaces Lantern Deep)
Self-contained: this text and the project are all a builder needs. Paths are under `web/sky/` unless they start with `tests/`, `art/`, `supabase/` or `docs/`.
Read `AGENTS.md` first. This is a design: nothing of it has been built or played. "Measured" = timed with the present fight rules on a desk computer; every other number is a first setting. Names were made up here and only lightly searched on the web. No figure, map, name, sound or picture may come from an existing game.
**R** = rules and flow, **M** = monsters and pictures. **N** = one middle blow of the player at that moment. % of damage = share of the EXPECTED life of the stage (5.1).

## 0. What is wished, and the twelve decisions
Wish: a real roguelike in the castle. Start as a fresh character with no skills, find spells, weapons and gear by killing and exploring, crowds that fall fast with many numbers and spells, drops as light columns, low monsters first and higher ones later, a boss at the end of every stage, as deep as you can. Frightening demon monsters and bosses that live only here. Bosses with clear attack rotations, a signature, phases and an arena that changes.
1. A run starts with NOTHING: level 1, no spell, a bare lamp stick. The real character lends only its looks. Nothing comes in, only the reward of section 7 goes out.
2. **You really become strong.** Small monsters have fixed life that hardly grows; your damage a second grows more than tenfold in ten minutes. The real rise in difficulty starts at stage 6.
3. Stage = arena, small dungeon, arena, boss: about 3¼ minutes. Stages 1 to 3 are "the first gate" (about 10 minutes), stage 5 the end of the story (about 17), then endless.
4. Choices happen at once in the hall: the fight stands still, 3 cards, 1 tap. Offers come from the seed, by the same file on phone and service; the recording is joined by a row of picks.
5. Things really drop: elites always, others sometimes, bosses three. Column of light, walk over it.
6. How many live at once stands in ONE table the service sends (`LOAD`, 4.1). The planned column counts only after the real service has been timed.
7. A recording stays at most 120 s (`MAX_STEPS` 7200 is not touched). Halls end far below it.
8. Only killing opens a door. No waiting out, no melting away.
9. Few places: 1 weapon, 1 coat, 1 charm, 3 spells (at most 1 ultimate), 1 dodge gift, 6 gifts. Gifts have only a rank; colour belongs to gear alone.
10. Falling takes nothing away. One "spare candle" per run: the first fall you stand up with 40% life. No permanent strength, no daily task, nothing to buy, no lottery.
11. The run lives in a NEW field `p.wicks` with a NEW action. `p.depths` keeps its old shape for ever, so old pages and a rollback stay safe.
12. Alone first; together after step 3. The giants OUTSIDE are section 13: their own plan with the same grammar.

## 1. The first minute
| Time | What happens | You |
|---|---|---|
| 0:00 | One sheet: "Start with nothing. Go as deep as you can." Button **Go in**, best depth under it | 1 tap |
| 0:02 | Dark hall. 28 small flames in the dark, silent and still. All turn towards you at once. A huge shape passes behind the windows. One low growl | look |
| 0:04 | Two clumps, 10 alive. Imps have 22 life: two blows of the stick | hold attack |
| 0:08 | 5th falls: **level 2**, first spell: 3 big cards, always spells that strike a group. The button lights up, already full, and beats twice | 1 tap, tap the spell |
| 0:12 | A clump of 7 glows up in the floor in front of you: several numbers, bodies fly apart, wax lies 3 s | |
| 0:20 | One Blister Wick, slow, first red circle; burst it among its friends | step aside |
| 0:30 | Last one falls. Coins fly to you, a light column drops, the **weapon chest** rises (always in hall 1 of a run) | walk 3 m |
| 0:35 | 2 weapons: colour, one word (fast / wide / far), "+60%". From now an imp falls in ONE blow | 1 tap |
| 0:40 | Two doors with signs | run through one |
| 0:45 | Dungeon hall: dark passage, first chamber wakes. First gift within 10 s | |
Stops in the first 40 s: spell, chest, door. No more. At most 3 hints of up to 6 words, each once per person ("Tap when it glows", "Red floor: step out", "Pick a door").

## 2. The run
### 2.1 A stage
| Part | Length | Content |
|---|---|---|
| Hall 1, arena | 30 s | crowds; a new kind introduced alone |
| Hall 2, dungeon | 40 s | 3 chambers with passages (2.2) |
| Hall 3, arena | 30 s | crowds and 1 elite in the first half |
| Boss | 45 / 55 / 65 / 75 / 80 s | section 6 |
| Quiet parts, doors, spoils | about 26 s | chest, columns, side room, 2 doors, boss drops |
With about 8 choices of 2.5 s in stage 1 and 7 later: 3:11 / 3:18 / 3:28 / 3:38 / 3:44, story 17:20, first gate 10:00 (calculated, not played). At every door: "1 hall to the bell" and "Leave (run waits)". The run waits without limit.
### 2.2 Halls and exploring
- Arenas: square, half 12 m (boss 14 m), 6 plans with pillars, broken edge, dry well. 10 arrival places per plan, free of pillars, never within 5 m of you.
- **Dungeon**: 3 chambers of about 12 x 12 m joined by passages 3 m wide and 4 m long, in one recording. Dark until you enter; you see eyes and small flames ahead. The group of a chamber comes into the rules only when you cross its line, so the number alive stays inside `LOAD`. A closed grate behind the last group opens when it has fallen.
  Off the route: one guarded chest (an elite or 2 others beside it) and one **surprise**: lost traveller (gives 1 of 2 things), cursed urn (8 imps burst out, then a sure drop) or Purse Gremlin. 6 plans in step 1. The straight way and the side way both lead on.
- Check in the FIRST week that the course maker, `F.visible` and the lens manage passages of 3 m. If not: one arena of half 13 m with two inner walls and three openings, same groups, same surprise.
- **Side room**: one hall per route has a cracked wall with light through it. It can be broken only after the last monster fell: 5 x 4 m, urns and a sure chest. From stage 2 one in four holds a Mimic urn (6 N, blue or better). Urns (6 per hall) break in one blow: coin 60%, red wax drop (heals 6%) 25%, 1 experience 15%.
### 2.3 The quiet part (inside the recording)
Last kill sets `F.clear`, not a win: coins are credited in that step, chest rises, doors open. Walking, chest, columns and side room are still recorded. You cross a door line inside the step function: that gives `F.result = 'win'` and `F.door`. The recording leaves at that moment; the answer arrives while you walk the passage and the picture fades (over 4 s: "One moment" on the door). Limit 25 s after `F.clear`: then an unopened chest opens by itself, the recording ends as a win with `F.door = null`, and the door you walk through afterwards is sent with the next request.
### 2.4 Door signs
Two doors after halls 1 and 2; from stage 2 one of the two is **"?"**: unknown, its reward one colour (or one rank) better, never a bad surprise. Never two the same.
| Sign | Behind it | Reward | Step |
|---|---|---|---|
| Sword | normal | 2 weapons of ANOTHER family than yours, or keep yours | 1 |
| Coat | normal | coat or charm | 1 |
| Book | one caster more | 1 of 3 spells, or a rank | 1 |
| Flame | normal | 1 of 3 gifts | 1 |
| Skull | 2 elites | chest purple or better | 1 |
| Drop | 70% of the monsters | heals 35%; always offered under 40% life | 1 |
| Coins, Two hands (altar: gain with a price), Pillar (flood with triple charging) | | | 2 |
Each stage offers at least one of Sword/Coat, one of Book/Flame, one of Skull/"?".
### 2.5 Endless
From stage 4 (step 1) or 6 (complete game) the bosses come round again with one elite property (5.4), four stages later with two, then three. Each stage start: choose 1 of 2 curses that stay, always with a gain on the same card: "+20% monsters, +20% coins"; "elites in pairs, chests one colour better"; "darker halls, +1 choice card"; "no red drops, bosses drop 4"; "15% faster, +15% experience". Per stage past 5: damage x1.25, life of small and others x1.22, elites and bosses x1.3 (boss never above a median of 80 s). It ends for everybody some day.
### 2.6 Time and falling
- 40 s after the start of a hall (dungeon: 60 s): no new arrivals; the living turn **furious**: 30% faster, all attack points free. Full experience. 20 s later their damage is x1.5. At 75 s without `F.clear` (dungeon 90) the recording ends as `escape`: the hall begins again and counts as a restart.
- If less than 70% of the hall's points fell, you go on, but the hall gives no pay and no depth.
- **Restarts are counted by the service** when it gives out a ticket for a hall it already gave out: one free per run, then the spare candle goes, then the run ends. So closing the page is worth nothing. A new game version or a replay the service itself broke off never counts.
- Boss: from 95 s he is furious: his damage x1.5, yours on him x1.5. At 120 s he has won: that is a fall. After a fall with the spare candle used: end screen.

## 3. The fresh character
- `run.hero = { ...heroOf({}), skills: [], gear: {} }`, no `who`. Stats come from `statsOf`, then the mode itself sets `skills`, `ranks`, `family`, `attack` (statsOf would swap spells that do not fit). Mind: `heroOf({})` starts with three spells and a sword.
- Start 100 life, attack 1, 5% critical (x1.5), no shield, no wings. **Every level gives by itself +5 life, +5% attack, +.5% critical.** That replaces all plain number gifts.
- Lamp stick 灯杆: sword movements, blows 14 / 16.5 / 25. Spells charge by weapon hits as everywhere (basic 7, medium 16, ultimate 40 points). A new spell comes full, an ultimate half. Life and charges go from hall to hall; +5% life between halls, +50% after a boss.
### 3.1 Experience
Small 1, other 2, elite 8, boss 15. Next level costs 5, 26, then +9 each time (35, 44 …). With the table of 4.2: level 5 / 8 / 11 / 13 / 15 at the end of stage 1 to 5. Two levels at once: one window, the card gives two ranks.
### 3.2 Spells (all exist; numbers are those of `echo/rules/spells.js`)
| | Step 1 | Step 2 |
|---|---|---|
| basic | Lightning row 1, Fire Blossom 38, Shadow Twins 16, Gale Rush 21 | Healing globe 25, Whirl 51, Phantom Strike 15 |
| medium | Sun Crown 39, Twin Star 54, Mist Fox 45 | Air bubble 29, Heaven's Shield 23, Dance of Blades 41, Long Blue Blade 52, Moon Vein 43 |
| ultimate | Meteor Rain 8, Blue River 53 | Tide Dragon 48, Cold Lines 49, Sky Hand 47, Mirror Self 55, Bear heart 40 |
First offer: 3 of {1, 38, 39, 54}. Ultimates from stage 2 or a boss. Same spell again = next rank (I to IV). The staff and shield needs of 39 and 29 are off here; weapon needs stay, the card says "will sleep". `targets` x2 in a horde.
### 3.3 Weapons (own table `WICK_WEAPONS`, never in `ITEMS`; each points to an existing family)
Step 1: Warden's Snuffer 熄烛剑 (sword, balanced), Slab Cleaver 石板斩 (greatsword, slow and wide), Wick Shears 剪芯双刃 (dual, fast, charges fastest), Long Lighter 点灯长枪 (spear, through a row). Step 2: Pale Taper 白烛刀 (katana), Bell Clapper 钟舌锤 (hammer), Gut Lamp Bow 灯弦弓 (bow). Step 3: Storm Candle 雷烛杖 (staff), Wax Fists 蜡拳 (gauntlets).
Attack = 1.6 x quality x 1.16 per boss beaten. **Your weapon grows with you: each boss lifts whatever you hold**, so a Sword door means another way to fight, never catching up. Quality: grey dot 1.0, blue diamond 1.1, purple star 1.2 + one gift at rank I, gold crown 1.3 + an existing power (`perk`). Always colour AND shape; the light column is higher for better.
### 3.4 Coat and charm
Coats: Wax Coat (−10% damage), Thorn Coat (who hits you takes 1 N), Ash Coat (6 s without a hit: next blow double), Bell Coat (shield of 15 every hall), Ragged Coat (+12% speed, −10 life). Charms: Snuffed Wick (+1 card), Bent Coin (+40% coins), Moth (pulls drops of the whole hall), Black Match (first blow on a fresh one +50%), Cracked Bell (every 20th kill stuns around you 1 s). Protection never above 45%. Step 1: the first three coats, Moth, Black Match, Cracked Bell.
### 3.5 Drops
- Elite: 1 item, certain. Other: 4%. Small: .5%. Boss: 3 items bursting out. About 2 to 3 per stage besides chests. What: weapon 40%, coat 25%, charm 20%, small gift (one rank of what you hold) 15%.
- Column with colour, shape and 1 to 4 bell notes. Walking over it puts it on at once if the place is empty, or if it is the same family or kind in a better colour. Anything else shows a tag ("Shears, fast, +8%"): stand still in the column .8 s and you change; the old one becomes coins. Left behind = coins at the door (grey 5, blue 10, purple 20, gold 40).
- All of it happens in the step function by where you stand, so nothing new is recorded. Dice: `rng(hash(seed, 'drop', stage, hall, number of the fallen))`, never `F.rand`.
- Quality, normal chest or drop, grey / blue / purple / gold: stage 1 60/28/10/2, 2 55/30.5/11.7/2.8, 3 50/33/13.5/3.5, 4 45/35.5/15.2/4.3, 5+ 40/38/17/5. Skull chest, elite: at least blue. Boss: one of the three purple or better. After five items without purple the sixth is purple. Coins: small 10% 1, other 1, elite 10, boss 15, gremlin up to 25. Step 1 use: "roll again" in a card window, first free per stage, then 10, 20, 40. Shop in step 2.

## 4. Gifts and crowds
### 4.1 Limits
| `LOAD` | Hall 1 of a run | Other halls | Total per hall | Boss helpers |
|---|---|---|---|---|
| **safe** (counts until the service is timed) | 8 alive | 8, busy 10 | 75% of table 4.2, at most 75 | 6 |
| **planned** | 10 | 12 | table 4.2, at most 100 | 8 |
| **bigger**, from stage 3 | | 16 for at most 30 s | at most 100 | 8 |
Measured on a desk computer, fresh process, without gifts: 8 alive / 100 in 54 s 677 to 803 ms; 12 / 100 in 41 s 820 ms; 12 / 150 in 59 s 1063 to 1154 ms; 16 / 200 in 55 s 1265 to 1439 ms. The service stops at 2000 ms and may be twice as slow (not measured). Rule: a column counts only when the worst gifts of 4.3 take under 1000 ms cold on a desk AND under 1500 ms on the real service. The service sends the numbers in the ticket: the same on every phone.
### 4.2 Waves (planned column)
| Stage | Small in hall 1 / 2 / 3 | Others | Elites | Attack points | Kinds that begin here (step 1) |
|---|---|---|---|---|---|
| 1 | 28 / 38 / 44 | 1 / 3 / 4 | 0 / 0 / 1 | 3 | Tallow Imp, Blister Wick, Hollow Cantor; Slaghorn once in hall 3 |
| 2 | 40 / 50 / 56 | 3 / 5 / 6 | 0 / 1 / 1 | 4 | Slaghorn, Bronze Toller |
| 3 | 50 / 60 / 66 | 5 / 7 / 8 | 0 / 1 / 1 | 5 | Gravelamp |
| 4 | 56 / 66 / 72 | 7 / 8 / 9 | 1 / 1 / 1 | 6 | (step 2: Bell Warden) |
| 5 | 60 / 70 / 78 | 8 / 10 / 10 | 1 / 1 / 1 | 6 | (step 3: Twincast, Ash Kite) |
- Clumps of 6 to 8 from one side. The next clump ALREADY glows in the floor .8 s before it is due and stands up when the living fall below target − 5. Newcomers cannot hit or be hit during that .8 s. Goal: one falls every .8 s in stage 1, every .5 s from stage 3, inside a clump every .2 to .3 s.
- Decided only by step number, living, fallen, place of the player and own dice `rng(hash(seed, stage, hall))`. Never clock, screen, loading or `F.rand`. Ids rise (`w1`, `w2` …) and are never used twice.
- Attack points: small 1, other 2, heavy 3; at most 1 heavy and 2 far ones at a time. Small bites at least .15 s apart, blows of 10% and more .4 s. Rings round you: 6 places at 2 m, more at 4.5 m, far ones 7 to 9 m. An elite counts as 2 alive. Nobody outside the picture starts a blow; a charger shows an arrow at the edge first.
- At most 3 kinds in one recording, 60 to 70% imps. Good groups: 8 imps + cantor; 6 imps + 2 slaghorns (let them run into their own); 8 imps + 3 blister wicks (chain); 10 imps + gravelamp (break the lamp first); toller + 8 imps + 2 blister wicks.
- **Stage bar**: each hall is a third, filled by small 1, other 3, elite 12. Full = the bell of the boss tolls.
### 4.3 Gifts: 28, all change how you play
Rule: rank I kills a WOUNDED small one, rank II a healthy one, rank III changes the shape. Damage in N per hit; a gift hit counts 1.0 on bosses. **D** = dodge gift (1 place). S = step.
| id, family | Name | What it does | I / II / III in N | Rank III | S |
|---|---|---|---|---|---|
| wickblade fire | Wick Blade 燃芯刃 | 3rd blow throws a wave of flame, 6 m | .6 / 1 / 1 | three waves in a fan | 1 |
| cinder fire | Cinder Burst 余烬爆 | who falls bursts, 2.4 m | .6 / 1 / 1 | a burst may light ONE further burst | 1 |
| ring fire | Candle Ring 烛环 | 3 candles circle you at 2 m, one touch per body per .8 s | .6 / 1 / 1 | second ring at 3.4 m, other way round | 1 |
| hotstep fire **D** | Hot Step 火步 | dodge leaves fire 1.6 s, every .4 s | .3 / .5 / .5 | ends with a burst of 1 | 1 |
| furnace fire | Furnace Heart 炉心 | +6 / 9 / 9% damage per monster within 4 m, at most 6 | | at 6 a ring of fire of 1, every 3 s | 1 |
| slowburn fire | Slow Burn 慢燃 | hits burn 3 s; a burning one lights whom it touches | .5 / 1 / 1 in all | burning ones burst when they fall, .6 | 2 |
| rime frost | Rime Edge 霜刃 | 3rd blow chills; 3 / 2 / 2 chills freeze 1.2 s (elite .5, boss slow) | .3 / .6 / .6 | freezes all within 2 m | 1 |
| coldring frost | Cold Ring 寒环 | every 6 s a ring of 4 m pushes away, slows 40% | .6 / 1 / 1 | two rings | 1 |
| skin frost | Frost Skin 霜肤 | who hits you freezes 1 s | .6 / 1 / 1 | all within 3 m | 1 |
| shatter frost | Shatter 碎冰 | a frozen one that falls shoots 6 splinters | .6 / 1 / 1 | splinters chill | 2 |
| mirror frost **D** | Ice Double 冰影 | last-moment dodge: an ice figure draws them 2.5 s, then bursts | 1 / 1.5 / 1.5 | two figures | 2 |
| drum thunder | Third Drum 第三鼓 | 3rd blow calls lightning that jumps to 3 | .6 / 1 / 1 | it comes back through all | 1 |
| boltstep thunder **D** | Thunder Step 雷步 | dodge THROUGH them | .8 / 1.2 / 1.2 | a bolt of 1 where you start and end | 1 |
| lamp thunder | Storm Lamp 雷灯 | a floating lamp strikes the nearest every 1.2 s | .6 / 1 / 1 | two lamps | 1 |
| quick thunder | Quick Hands 快手 | every 4th blow strikes twice | .5 / 1 / 1 | every 2nd | 1 |
| fork thunder | Fork 分叉 | every spell also jumps to 2 more | .6 / 1 / 1 | to 5 | 2 |
| over thunder | Overflow 溢流 | a critical blow gives 1 / 2 / 2 charge, 3 a second | | it also strikes a neighbour, 1 | 2 |
| blight rot | Blight Blade 瘴刃 | poison 4 s per stack, 5 stacks; jumps to the nearest when the host falls | .2 / .35 / .35 a second a stack | jumps to 3 | 1 |
| pool rot | Rot Pool 腐池 | the fallen leave a pool, 1.5 m, 3 s, every .5 s | .3 / .5 / .5 | pools draw them in | 1 |
| pull rot | Undertow 暗流 | a spell first pulls all within 6 m together | .3 / .6 / .6 | holds them .8 s | 2 |
| cloud rot | Choke Cloud 窒雾 | where you cast, a cloud 3 s: they lose you, every .5 s | .3 / .5 / .5 | it follows you | 2 |
| vine rot | Red Vine 血藤 | poison heals 1 per 6 / 4 / 4 ticks | | too much becomes shield, at most 20 | 2 |
| shards bone | Bone Shards 骨刺 | every blow throws 3 splinters, 7 m | .35 / .6 / .6 | they go through | 1 |
| hook bone | Grave Hook 墓钩 | 1st blow pulls a cone of 5 m to you | .3 / .6 / .6 | all round you | 1 |
| heavy bone | Heavy Hand 重手 | 3rd blow 40% wider; who flies into another hurts both | 1 / 1.5 / 1.5 | shock wave of 3 m, 1 | 1 |
| second bone **D** | Second Step 第二步 | dodge twice in a row; II: next blow double | | three times | 1 |
| rattle bone | Rattle Guard 骨卫 | every 12 kills a bone imp fights for you 12 s, a blow per .8 s | .6 / 1 / 1 | up to three | 2 |
| last free | Last Candle 残烛 | under 35% life +40% damage; II: dodge ready at once | | every kill then heals 1% | 1 |
Step 1 has 19 gifts, 4 unions. Offers: card 1 is ALWAYS a rank or the missing half of something you hold; after 3 offers without a missing half it comes for certain; card 2 a family you do not have; card 3 free. When places are full the card says "instead of …" (lowest rank, never half of a near union).
**Broth 一碗热汤**: under 40% life a round button beside the title heals half a life INSTEAD of a card.
### 4.4 Unions 合烛 (two gifts become one, and free a place)
Needed: **one half at rank II, the other at rank I.** The next level-up, chest or elite then offers it for certain. The first half shows a half-filled seal with the name of the other.
| Union | From | New | S |
|---|---|---|---|
| Crown of Candles 百烛冠 | ring + wickblade | 3rd blow: candles fly out 8 m and come back, 1.5 each way | 1 |
| Swamp Fire 沼火 | cinder + pool | pools explode one after the other through the hall, 2 each | 1 |
| Black Storm 黑雷云 | drum + lamp | a cloud walks with you, 3 strikes a second, 1.2 each | 1 |
| The Grinder 磨盘 | hook + heavy | pulled together, lifted, slammed: 3 to all | 1 |
| Winter Bell 冬钟 | rime + shatter | a frozen one that breaks freezes its neighbours, 1.5 | 2 |
| Plague Court 瘟廷 | rattle + blight | 4 bone imps carry the poison and burst at the end, 2 | 2 |
| Needle Storm 针雨 | shards + fork | splinters bounce to 3 more, .8 | 2 |
| Still Point 静点 | pull + coldring | every spell pulls in and freezes 1 s, 1 | 2 |
Goal: 60% of those who reach the end of stage 2 have one. Dry simulation of these offer rules with 8 gift offers: 38% picking at random, 85% when following the seal half of the time.
### 4.5 Fast and fair (all in the rules)
- A gift never wakes another gift, except cinder III once and the unions. Per .25 s at most 30 extra hits; 14 own fields; 6 bursts and 4 chains a second; 4 helpers. Above that the smallest are dropped, not saved.
- Under `F.horde` the element reactions of `rt_hits.js` (`react`) are limited to 2 per .25 s and their fields count in the 14.
- Gift hits stay `secondary` but may carry `state: 'burn' | 'chill' | 'poison'`: that sets the state and wakes nothing. Without it Slow Burn and Rime Edge would do nothing.
- After a freeze small ones and others stand firm 1.5 s, elites 4 s (outside this mode it stays 5 s).

## 5. Numbers
### 5.1 The player (calculated from 3 and 4; set again from the robots of 12)
| Stage | N in the middle | Expected life | Damage a second on one body | Life of a small one | Imp blows |
|---|---|---|---|---|---|
| start | 16.5 | 100 | 20 | 22 | 2 |
| 1 | 30 | 110 | 65 | 22 | 1 |
| 2 | 44 | 128 | 145 | 24 | 1 |
| 3 | 61 | 142 | 285 | 27 | 1, gifts kill it |
| 4 | 82 | 155 | 505 | 30 | 1, gifts kill it |
| 5 | 106 | 165 | 745 | 34 | 1, gifts kill it |
**The test of this design: life mown per second at 10:00 is at least 6 times that at 1:00.** If not: first raise gifts, then density; never lower the start.
### 5.2 Damage of monsters
The % of the tables, taken of the expected life of the stage, up to stage 5; later x1.25 per stage. You are safe .48 s after a hit. No healing per kill. Red drop (6%): 1 in 30 small, sure from elites. Danger grows by number, attack points and new kinds, not by thicker skin.
### 5.3 Kinds (life in stage 1; +15% per stage)
| Kind | Body | Height | Life | Speed | Attack: tell / damage / rest / pause | How you see it, habit, lesson |
|---|---|---|---|---|---|---|
| Tallow Imp 烛油小鬼 | A x .62 | 1.05 m | table 5.1 | 5.2 | bite 1.4 m: .5 / 4% / .6 / 1.8 | crouches, flame flares white. SILENT until it turns, then a low growl; never giggles. Sweep them |
| Blister Wick 胀烛鬼 | A x .85, 1.5 x wide | 1.4 m | 52 | 3.8, last run 6 | bursts 2.4 m: 1.1 after it stops / 18%, others in it 6 N | belly blinks 3 times, kettle whistle. Killed early it only hurts its friends |
| Hollow Cantor 空面咏者 | B x .85, no antlers, violet | 1.8 m | 52 | 2.6 | ghost ball 6 m/s, 12 m: .75 / 8% / .9 / 3 | lifts both arms; two sung notes, the second is the shot. Keeps 7 to 9 m. Break through |
| Slaghorn 熔渣角魔 | E x .5, no wings, bent low | 1.9 m | 104 | 3, charge 15 | charge 9 m x 1.5 m: .95 (fixed from .6) / 14% / 1.1, wall 2.0 / 5 | scrapes, red lane fills. Throws imps over too (3 N). Use it |
| Bronze Toller 铜钟巨汉 | C x .95 | 2.9 m | 312 | 1.7 | slam 3.4 m, ring to 6 m: 1.4 / 26%, 10% / 1.8 / 5 | deep bell .6 s before. Does not flinch; after 6 N in 3 s kneels 1.5 s |
| Gravelamp 提灯唤骨者 | B x 1.05, antlers, green | 2.3 m | 130 | 2.2 | raises up to 3 fallen imps within 7 m: 1.6 / they return with 1 blow of life / 1.4 / 7 | green thread to each body. 3rd blow, spell or 2 N breaks it. When it falls they fall |
| Purse Gremlin 吞金小鬼 | A x .7, gold, sack | 1.2 m | 156 | 6.3 | none; flees 12 s, trips 1 s at every third of its life | gold column, coins at every hit |
| Bell Warden 钟盾卫 (step 2) | C x .62, bell in front | 1.9 m | 130 + shield 104 | 2 | shove 2.2 m, pushes 3 m: .8 / 9% / 1.2 / 4 | front 110 degrees stops 80%; turns slowly. Go behind |
| Twincast 双生蜡魔 (step 3) | A x 1.2, pale, two flames | 2.0 m | 104, then 2 x 40 | 3 | sweep, half circle 2.6 m: .7 / 10% / 1 / 3 | halves dazed .7 s; fire: no splitting |
| Ash Kite 灰翼魔 (step 3) | E x .42, big wings | 1.5 m | 52 | 5.5, dive 13 | dive 1.4 m: .85 (fixed from .55) / 9% / 1.3 / 4.5 | shadow shrinks; circles at 6 m to the side, cries first |
Small and others may fall in one blow (the rule "never more than half a life" is off here). Falling: imp melts to a puddle, its candle burns 2 s more; robe empty, mask rolls; bell rolls and tolls once. No blood, no torn bodies.
### 5.4 Elites
Size x1.35, damage x1.3, life = 6 s of the damage of 5.1 (heavy kinds 10 s): 400 / 870 / 1700 / 3000 / 4500 in stage 1 to 5. Always in the first half of the hall. Three signs together: outline in one colour, one shape above the head, name with bar.
| Property | Colour, shape | What it does | What you do | S |
|---|---|---|---|---|
| Smouldering 余烬 | orange, flame | fire where it walks, 1.2 m, 4 s, 4% per .5 s, lights .5 s after its step | fight in one place | 1 |
| Domed 铜罩 | bronze, half circle | dome of 25% of its life, back 8 s after it breaks | break it: dazed 1.5 s | 1 |
| Tolling 鸣雷 | yellow, bell | every 5 s three circles of 1.8 m at your place, 1.0 s each, .45 apart, 10% | keep walking one way | 1 |
| Shackled 锁魂 | violet, link | always two, chain between them 6% per .5 s; both down within 6 s | stand on one side | 2 |
| Shepherd 护灵 | green, lantern | friends within 5 m take half | draw them out | 2 |
| Grasping 拖拽 | dark blue with white rim, hand | hook 8 m x .8 m: .9 / 5%, pulls you | step aside: open 1.6 s | 2 |
Not together: Smouldering + Grasping, Domed + Shackled, Domed + Shepherd.

## 6. Bosses
### 6.1 Grammar
- A fixed order of 3 to 4 clear attacks, repeated, with ONE place (?) where `F.rand` picks out of two. The **signature** is always 2nd in a phase. If you stay further than 9 m for 3 s the next one is its long one.
- Phases at 70% and 35% life (step 1, two phases: at 50%). Damage beyond a border is lost. Change = 2.2 s: untouchable, all pools vanish, boss flashes white, THE ARENA CHANGES, 1 red drop.
- **From phase 2 on every phase begins by calling a clump of small ones with one blow of life** (8 planned, 6 safe). Never during a signature.
- Open 20 to 25% of the time, never under 1.6 s: damage x1.5, weak place shines, music drops. Written in `rt_demon_boss.js`, because `worth` in `rt_joints.js` knows only the giants outside. The hidden x.78 on bosses (`rt_hits.js`) is OFF in this mode.
- Two blows that both need a dodge at least .95 s apart. Closer ones must be walkable. Tell never under .5 s. Red = leave, white rim = jump or dodge through, coloured pool = stays. Nothing hurts without a mark on the floor. Every signature has a safe place within walking distance. First 1.2 s: slow walk in, name in English and Chinese, one roar. Hall half 14 m, lens 15% further away, boss at most 40% of the height of the picture.
### 6.2 Who and how much life
| Stage | Step 1 | Complete game | Life | Median time |
|---|---|---|---|---|
| 1 | Old Knell, 2 phases | Old Knell, 3 phases | 3 000 | 45 s |
| 2 | Ozmarel, phases 1 and 2 | Pale Vesper | 8 000 | 55 s |
| 3 | Vhorrak, phases 1 and 2: the first gate | Ozmarel | 18 500 | 65 s |
| 4 | round again with one property | Vhorrak | 38 000 | 75 s |
| 5 | round again | The Reunion: Knell and Vesper together, 60% each | 60 000 | 80 s |
Life is SET from the measured damage of the robots (median time), this table is only the start. A very strong build may win in 30 s. A median above 75 s: split the recording at the 35% border (from step 2).
In the tables: tell in s / damage / rest in s. "+1.0" = the next blow so much later.
### 6.3 OLD KNELL 裂钟老魔 (body C x 1.5, 4.6 m, bronze and red). Lesson: listen; every heavy blow has a bell stroke .6 s before it
| Phase | Order |
|---|---|
| 1 | Fist left, right (.8, +1.0 / 10% each / .7), DEATH KNELL, shoulder run 11 m (1.0 / 18% / 1.0; into a pillar: it breaks, open 3 s), ? slam 3.6 m (1.3 / 22% / 1.6) or chain swing, ring 3 to 6 m, near him is safe (1.1 / 15% / 1.0) |
| 2 | Slam + ring (1.2 / 22% + 10% / 1.0), DEATH KNELL with 2 rings, run, turn, run (.95, +1.2 / 16% each / 1.4), chain swing then slam (1.0, +1.1 / 15%, 22% / 1.6) |
| 3 | Bell on a chain round him, 2 turns, 3 to 7 m (1.2 / 14% a touch / .8), DEATH KNELL with 3 rings, 3 slams while walking (1.0 each, 1.1 apart / 18% / 2.4 open), run (.9 / 18% / 1.2) |
- DEATH KNELL 丧钟: 3 s gathering, he strikes his own bell; rings cross the hall at 8 m/s, 1.1 s apart, 16% each, with 2 gaps of 45 degrees drawn on the floor beforehand, the next gap at most 40 degrees further. After it open 2.2 s.
- Arena: 1 four pillars, torches. 2 the roof bell falls: the middle 3 m glows (4% per .5 s); bronze pools 1.6 m, 5 s, 5% per .5 s, at most 5. 3 pillars gone, dimmer, pools 8 s. With two phases: phase 2 = this phase 2 with the 3 slams of phase 3 added at the end.
### 6.4 OZMAREL, THE WAX MAGISTRATE 蜡冠判官 (body D x 1.9, 5.2 m, black, gold, red wax). Lesson: count; the candles burning on his crown = the blows that follow
| Phase | Order |
|---|---|
| 1 | Count 2: palm, palm, half circle 4 m (.85, +1.0 / 13% / .8), VERDICT, count 3: wax rain on your place 1.8 m (1.0, .5 apart / 10% / 1.0), ? grab lane 7 m (1.2 / 18% / 1.6) or stamp + ring (1.2 / 18% + 10% / 1.3) |
| 2 | Count 4: left, right, both, stamp (.8, then 1.0 each / 13, 13, 18, 18% / 1.6), VERDICT, four wax walls 1 m wide turning as a cross .4 rad/s for 6 s, gap 3 to 5 m from him (1.5 / 12% / 1.2), grab twice (1.1, +1.2 / 18% / 1.6) |
| 3 | Count 5 in one of two beats (.75, then 1.0 1.0 .95 1.4 / 12% each, last 24% / 2.0), VERDICT, wax rain 5 + palm (.9, .45 apart / 10%, 14% / 1.0), appears beside you, mark 1.0, stamp + ring (20% + 10% / 1.6), cross that turns back once (1.4 / 12% / 1.2) |
- THE VERDICT 判决: walks to the middle, 4 s gathering. Floor = 8 slices, the guilty ones fill red, 45%. Phase 1: 4 safe. 2: 3 safe, then after 1.6 s the other way round. 3: 2 safe, three times, 1.5 s apart, always next to a safe one. Then his candles are out: open 3 s.
- Floor: wax puddles 1.8 m, 6 s, slow to 60% and 3% per .5 s. Arena: 1 clean court. 2 molten wax along the edge, half 14 to 11.5 m, 8% per .5 s. 3 lights out, the 8 slices lined in gold, edge at 10 m, he is 25% faster.
### 6.5 VHORRAK, THE WALKING KILN 窑心魔 (body E x 2.2, 6 m, wings 11 m, charcoal and white-hot). Lesson: heat; the grate in his chest goes dark, orange, white; white = signature
| Phase | Order |
|---|---|
| 1 walks | Claw, claw back (.85, +1.0 / 13% / .8), KILN BREATH, tail 200 degrees behind him 6 m (1.0 / 18% / 1.0), ? hoof stamp, 3 fire cracks 12 m (1.1 / 15% / 1.1) or horn run 13 m, fire behind it 4 s (1.1 / 20% / 1.4; wall: open 2.6) |
| 2 flies | Take-off, wind pushes you 3 m (1.0 / 0), KILN BREATH from the air, 3 dives across the hall, lane 3 m (1.1, 1.5 apart / 18% / after the last open 2.4), 6 coals in a ring, then 6 between (1.0, +1.1 / 10% / 1.0), lands with a slam 4.5 m (1.3 / 24% / 1.4) |
| 3 burns | Claw, claw, tail (.75, 1.0 each / 12, 12, 18% / 1.0), KILN BREATH, spinning star: 5 streams of coals 6 s at .5 rad/s, walk with the gap (1.5 / 8% each / 1.8), horn run twice (1.0, +1.3 / 20% / 1.6), slam + 2 rings (1.2, 1.0 apart / 24% + 12% / 1.8) |
- KILN BREATH 窑息: 3.8 s; you are drawn to him at 2 m/s (you walk 7), then a beam 3.5 x 14 m for 2.5 s. 1: sweeps 120 degrees, his head shows the side, 40%. 2: 3 lanes from the air, 1.1 s apart, 25% each. 3: a full turn in 5 s, arrow on the floor, 30%; close behind him is safe. Then the grate hangs open 3.2 s (phase 3 2.6 s): the moment for an ultimate.
- Floor: embers 1.4 m, 5 s, 5% per .5 s, at most 8. Arena: 1 foundry, chains along the edge. 2 the outer ring falls away, half 14 to 12 m, edge 8% per .5 s, you never fall. 3 floor glows in 6 stripes, 3 at a time, 1.4 s warning, 2 s hot, never during the breath; wings burn to bone, 20% faster.
### 6.6 PALE VESPER 白面祭司 (step 2; body B x 1.7, 4.2 m, green and violet). Lesson: find the real one
| Phase | Order |
|---|---|
| 1 | 3 ghost balls in a fan, 7 m/s (.8 / 8% each / .8), LANTERN VIGIL, claw 3 m (.75 / 14% / .9), ? vanish and lunge from 4 m beside you (.9 / 14% / 1.3) or 3 roots under you (1.0 each, .5 apart / 10% / 1.0) |
| 2 | Raises 4 imps (1.6, breakable: open 2.0), LANTERN VIGIL, 5 balls, then 5 between them (.8, +1.0 / 8% / .8), vanish + lunge twice (.9, +1.2 / 14% / 1.8) |
| 3 | Three Vespers, one lantern burns: each lunges in turn (.85, 1.1 apart / 12% / the real one 2.0), LANTERN VIGIL, root ring with a gap of 60 degrees (1.3 / 16% / 1.0), spiral of balls 4 s (1.0 / 7% each / 1.6) |
- LANTERN VIGIL 守灯: darkness closes in 3.5 s; only 3 circles of light of 2.2 m within 7 m of you are safe, else 35%. 2: 2 circles that walk 2 m/s. 3: they go out one by one, the last stays. Then the lantern hangs loose: open 2.4 s. Fog clouds 2 m roam at 1.2 m/s, 5% per .5 s. Arena: moonlit hall with dead trees; thorns along the edge, half 14 to 11 m; lights out, you see 8 m.

## 7. What you keep
| For the real character | Hall | Boss of stage s |
|---|---|---|
| Experience (FIXED, not a share of the level) | 8 + 2s, at most 20 | 30 + 10s, at most 90 |
| Dust / crystals | 1 / 1 | 4 + 2s, at most 20 / 3 + s, at most 12 |
Paid per hall into the bag, also when you fall later. Stage 1 = 70 experience in about 3 minutes; one ordinary win gives 35 + 2 x its level, so repeating stage 1 should not beat hunting (check it with real times).
First time, certain, once: boss 1: 1 of 3 real items (Crystal grade); boss 2: 3 gold lanterns; boss 3: 1 of 3 (Stardust grade) and the title "Wickbearer 执烛人"; boss 4: 40 dust; boss 5: 1 of 3 (Dawn grade); stage 8: 60 dust; stage 10: lamp-stick look for the real sword (step 3, before that 60 dust); stage 15: 100 dust. Never an item you own.
**Depth** = halls and bosses beaten, 4 a stage: "Stage 3 · Depth 10". Record: depth, then kills. Friends see each other's; no ranking of strangers.
End screen, one, no scrolling: depth, record, kills, biggest number, build as icons, what you got, **what killed you with picture and one tip**, **Again** (large, new hall within 5 s) and **Out**. Step 2: a book of what you met and 10 fixed goals that open more gifts; variety, never strength.

## 8. Screens, light, sound
- **Fight glass**: existing buttons, empty spell places not drawn. Top left life and level, top middle stage bar (220 px, 3 marks, a bell), pause top right. Under pause only 5 dots with your place, no signs. Experience = 3 px line at the bottom. Portrait: life and bar on two lines, together at most 74 px. The large map with signs appears at a door and in pause.
- **Cards** (goal: middle 1.8 s). Landscape 844x390, 47 px safe edges: 3 cards of 220 x 190 px, gap 12 (684 of 750 px). Portrait 390x844: 3 cards of 358 x 96 px, gap 8, in the lower 388 px with title 28 and one row of round buttons 40 (roll again, skip = 8 coins, Broth). A 4th card (Snuffed Wick): landscape 4 x 172, portrait 4 x 72.
  A card: sign 48 px, name, ONE line of at most 9 words, rank dots or gear colour + shape, "completes Swamp Fire". 260 ms without touch, then one tap = done, .4 s untouchable afterwards. Make screenshots at both sizes BEFORE building the rest.
- **Numbers**: x10 in this mode, 4.2k instead of 4200. At most 8 on screen, added up per body per .2 s, never inside a red warning. Critical twice as big, hangs .6 s. At 10, 25, 50 kills in a row a short word at the side.
- Pop-ups besides choices: 1 line at stage start (.9 s), name of the boss. Nothing else.
- **Light**: floor and walls 20 to 25% bright, cold grey-violet, wall candles that go out as you win; monsters 40 to 60% with one glowing part. Order: red warnings, your spells, monsters, floor. Own fire lies UNDER warnings at half strength; small ones at half brightness during a boss warning. Stage colour: ember, moss, black and gold, furnace red, white wax. 1 real light on low, 3 on others. No flashing above 3 a second; reduced motion: no shake, no white flash.
- **Menace**: eyes before bodies; everything silent until it turns; a huge shape passing behind the windows, one hall before a boss its bell or breath far away; Vhorrak fills the doorway first; silence .5 s before a signature.
- **Sound**: kill = soft wax pop in 5 pitches, at most 4 a picture, 10 voices in all. Music in layers: heartbeat drum, choir (elite), low bronze (phase 2 up). All made in the project's own way.

## 9. Bodies (M)
The five bodies are made by script like the other animals (`art/sky/beasts/*.py` to `assets/beasts/<id>.pack`, actions in `echo/beasts/<id>.js`). Generated reference models exist with the lead but are NOT in the project; do not wait for them. If the lead adds them they have 14 000 to 15 700 triangles, no bones and no actions.
| Body | Looks (our own) | Used by |
|---|---|---|
| A | lean charred wax body, long arms with claws, skull whose top is a hollow candle with one flame, two horns, ember eyes and teeth, molten drips, torn red cloth | imp, blister wick, gremlin, twincast |
| B | tall thin priest, cracked white mask with green eyes, antlers of dead wood, torn violet robe, green ghost lantern at the chest | cantor, gravelamp, Vesper |
| C | huge red-brown brute, one broken horn, tusks, green-bronze armour with cloud patterns, cracked temple bell on a chain round his neck, glowing cracks | toller, warden, Knell |
| D | four-armed judge, black armour with gold seams and dripping wax, crown of five red candles, long red skirt, burning beard | Ozmarel |
| E | winged beast of broken charcoal, ram horns, iron grate in the chest with fire behind it, torn wings, tail with a spiked ball, hooves | slaghorn, kite, Vhorrak |
- Candle, antlers, lantern, bell, wings and tail are separate parts that can be hidden. Horde form: 1200 to 1800 triangles, 16 to 20 bones, one 512 picture, no outline, at most 100 KB; walk, blow, hit, fall. Boss form about 7000 with outline and shadow.
- Horde bodies: round blob shadows in ONE instanced mesh; bodies beyond the nearest six move every 2nd to 3rd picture; `free` in `echo/beasts.js` keeps 16 spare bodies for horde kinds. Budget 120 draw calls, 220 000 triangles. Fallen ones lie 3 s, at most 12. Until a pack exists `echo/beasts.js` draws a stand-in from `rig`: enough to begin everything.
- **Hidden entries**: demons are added to `BY_ID` with `Object.defineProperty`, as the giants are (`echo/rules/species.js`), never to `SPECIES`: else they walk in the wild and stand in the book. Few body numbers, written INSIDE the existing `echo/rules/giants.js` (`DEMON_KINDS`): the first picture may load at most 79 scripts and is full. Ids: `wickimp`, `wickblister`, `wickcantor`, `wickslag`, `wicktoller`, `wicklamp`, `wickpurse`, `wickwarden`, `wicktwin`, `wickkite`, `knell`, `ozmarel`, `vhorrak`, `vesper`.

## 10. Saved form, old pages (R)
- `p.wicks = { v: 1, best: { depth, kills }, prizes: [], book, told, run }`; `run = { v: 1, id, seed, stage, hall, door, hp, spare, free, charge, hero: { level, xp }, gear, gifts: { id: rank }, unions, offers, dry, coins, curses, kills, big, time, tries, fight }`, under 2 KB. `newWicks`, `showWicks` (without `run.fight`) and `isWick` (prefix `wick-`) go into `echo/rules/hunt.js`; `echo/rules/wicks.js` is loaded only with `await import`, as `depths.js` is now.
- New action `wicks` with `version` in every request: `open` / `hall` (gives a ticket) / `door` / `leave` / `stop`. `huntEnd` with `wick-…` goes to `endHall`.
- `p.depths` keeps `{ best, rooms, gifts, run: null }`. First `wicks` open: an old open run is closed with 10 dust, once, and one line is shown once: "The Lantern Deep has become the Hundred Wicks. Your old record: floor 12."
- Old action `deep`: answers `old` and touches nothing (old pages show their "try again" sheet). `huntEnd` with `deep-…`: `{ won: false, how: 'old' }`, touches nothing. Why a new field: an old page calls `roomAt(run)` before it asks anything and would crash on another form. The old files stay until step 2. New combat rules during a run: drop only `run.fight`, same hall again, does not count as a restart.
- **Way out when a replay fails**: after 2 broken replays of a hall the service drops `run.fight`, keeps the run, gives the hall again with the safe column. The run never stays blocked.

## 11. Technique (R unless said)
### 11.1 Standing still for a choice
- The step sets `F.wait = { kind, cards }`. `F.pick(i)`: 0 to 3 a card, 7 roll again, 8 Broth, 9 skip. It changes `F.stats`, `F.run`, charges, then clears or sets the next offer. Offers are pure: `offer(run, number)`.
- Not stepping `F.step` is not enough: the world steps first (`main.js`, `enter.js`: `W.step`, then the fight) and you would keep walking. So `F.wait` joins the `paused` getter of `combat/integration.js`; `main.js` then stops everything before input is read. "Back" does not open the pause window then.
- Steps while a card is open are not recorded. The phone keeps `picks = "0213…"`; `profile_record.js` `finish` sends it. The service takes a pick only straight after `advance`, whenever `F.wait` stands. Too few, too many or impossible = refused.
- During a run `options.stats` in `integration.js` IS `F.stats`, refreshed after each pick: else a new spell has no button and a new weapon is not in the hand.
### 11.2 Changes to the present fight, all only when `F.horde` is set (hunts and giants must give exactly the same results as before)
| File | Change |
|---|---|
| `combat/rules.js` | empty list of enemies allowed (now it throws); `F.pack = true`; `F.primary` and `F.target` may be null; hooks of 11.3 |
| `combat/rt_brain.js` | attack points instead of `free` and `SPACE`; `fell`: no heal, no jumping back, no win; choose `F.primary` again whenever it is dead; `away` off |
| `combat/rt_threats.js` | life and power from the ticket instead of `SHARE` / `PACK`; own field for life, not `raw.max` (that means "helper"); the rule "idle beyond 22 m" off; demons go to the hook, not to `dance.vonkel` |
| `combat/rt_hits.js` | no half-life limit for small and others; x.78 off; hook for open moments; `state` flag, limits and firm times of 4.5 |
| `combat/profile_record.js` | sends `picks`; option `carry: false` |
| `combat/integration.js`, `interface.js` | null primary; load all kinds before the start; make and give back bodies during the fight, clear `models`, `prev`, `high`; `paused`; stats |
| `combat/profile_server.js`, `profile_replay.js` | the new `endHall` and setup beside the old room | The fallen leave `F.enemies` after 1 s (left in, a replay was about 20% dearer).
**Charges**: the shop of the new mode gets no `base`, and `carry: false`: charges for the next hall come only from the ticket. Otherwise the run's charges leak into a real hunt and an honest win is refused.
### 11.3 The seam between R and M (agree on day one, then do not change it alone)
- Ticket: `{ version, map, seed, kind: 'arena' | 'dungeon' | 'boss', stage, hall, plan, load, waves: [{ at, chamber, total, kinds, elite }], life: { small, other, elite, boss }, expect, stats, hp, charge, run }`.
- `combat/rt_demons.js` (M): `KINDS[id] = { role, points, life, speed, ... }`, `think(F, e)` for one demon that is not in a blow, `blow(F, e)` while it is, `fall(F, e)`. `combat/rt_demon_boss.js` (M): `bossStep(F, e)`, `worth(e)`, `border(F, e, amount)`. R calls these; M calls `F.horde.ask(e, points)` before a blow and `F.horde.call(kind, places)` for helpers.
- Events that M draws: `arrive`, `burst`, `ring`, `gift`, `union`, `drop`, `take`, `clear`, `chest`, `door`, `phase`, `arena`, `open`, each with place and size.
### 11.4 Files: section owner is in the two work orders. Shared generated copies (`node tests/echo/copy.mjs`, file lists, version stamp) are made and committed by R only.

## 12. Steps, order, tests
**(0) First of all**: time the real service: an action only for the test version that replays a made-up hall (12 alive, 100, 45 s, with a stand-in for the worst gifts) and a boss of 120 s, each in a cold start, 5 times. Result decides `LOAD`. At the same time `p.wicks` with the old-page tests. If the service cannot be reached, build on **safe** and say so.
**(a)** Horde rules, 11.1, 11.2, 4.5, six gifts (wickblade, cinder, ring, drum, rime, hook), imp. One hall, on a real phone. Question: is mowing fun after 60 s, and does a prepared "minute 10" build feel like ANOTHER character than minute 1? Do not go on before that is yes.
**(b)** Quiet part, doors, cards, spells, weapons, drops. Screenshots of 8 first. **(c)** Dungeon halls, map, restarts, pay, saved form complete. **(d)** Old Knell: from here a full stage can be played on the test version. **(e)** Ozmarel, Vhorrak, elites, sound, reward screens.
**Release 1 "The first gate"**: stages 1 to 3 with three different bosses, then endless; 7 kinds (imp, blister, cantor, slaghorn, toller, gravelamp, gremlin), 3 elite properties, 9 spells, 4 weapons, 6 coats and charms, 19 gifts, 4 unions, 6 signs and "?". If ONE boss body is late: stage 2 gets Knell with a property. Never two.
**Step 2 "The masks"**: Pale Vesper, third phases, Bell Warden, other elites, remaining spells, gifts and unions, 3 weapons, altar, pillar, coins door, shop, book and goals, a friend's castle (same seed, own run). **Step 3 "The reunion"**: Twincast, Ash Kite, The Reunion, last weapons, own body for Slaghorn, balance from real numbers. Then together (2 people, own build and picks, same number alive, a fallen one becomes a candle that a friend relights).
Tests, by simulation:
1. Replay = recording: 200 seeds x 3 builds through the REAL path (`prepare` + `step`, 5 picks), not only `advance`. A changed, missing or extra pick is refused.
2. Cost: the worst gifts in a fresh process under 1000 ms, hall and boss.
3. Four robots, 500 runs each: *stands still* (falls in hall 1 or 2), *hits, never dodges* (about stage 2), *average* (dodges 60%: median stage 3), *good* (90%: a third past stage 5). Boss life from their median time. People, goal: boss 1 reached in 85% of first runs, stage 2 in 60%, stage 3 in 25%.
4. Growth: 6 x life mown (5.1). Rank II gifts kill a healthy small one in every stage 1 to 5. No gift in over 70% of winning runs. Unions: goal of 4.4.
5. No NaN with 1 to 16 alive; no arrival in a pillar; every signature safe from 1000 places; no two dodge blows under .95 s.
6. The real character is byte for byte the same except the reward. Hunts and giants give the old results. A delayed hall answer, then a real hunt: accepted, with the REAL charges. Old save with and without an open run; old page with a new run; rollback.
7. Standing in a corner, circling, closing the page, `retreat`: none gives pay, depth or a free hall beyond the one restart.
8. Demons are not in `SPECIES`, the book or wild homes; every demon id has a kit, a body and a hidden entry. First picture still at most 79 scripts. 10 000 seeds: rules of 2.4 hold, every route has one side room.
By playing: 844x390 and 390x844, low and medium; the first minute against section 1; 45 pictures a second with the planned column on a middle phone; five people without explanation: 4 of 5 begin a second run by themselves.

## 13. The giants OUTSIDE (wish: too easy; more phases, new patterns)
Not part of the two work orders; the lead plans it after (d), when the grammar has proved itself with Old Knell. Applies to the giants in `echo/rules/giants.js`. No castle demons outside.
- Same grammar: fixed order with one place of luck, own signature 2nd in each phase, three phases, a real change of arena (fire along the edge, darkness, floor that burns in stripes), clump of helpers at a phase change, damage beyond a border lost.
- Patterns to give out, each giant ONE as signature: rings with gaps; safe slices of the floor; charge-up beam with a turning safe side; spinning star of shots; circles of light in darkness; dash across that leaves fire; appearing behind you with a mark first; walls that turn.
- Harder by better patterns, not by more life: strings of 3 to 5 blows from phase 2, less rest (1.0 to 1.4 s), open 20% of the time, small blows 8 to 12% and signatures 35 to 45% of your life. Goal: a well-equipped player needs 3 to 6 tries, a win takes 70 to 100 s.
- Limits: 120 s per recording; replay under 1000 ms on a desk; existing prizes and records stay; one giant at a time, tested with the same robots.

## 14. Criticism that was NOT taken over, with the reason
- Elites of 12 to 30 N: their life now follows measured damage (6 to 10 s), because N grows faster than they would and the duel would vanish by stage 3.
- A button to change to a drop: a button is a new kind of input in the recording; standing still in the column does the same.
- 90 monsters in the dungeon: 38 to 70 by stage; the measured time of a replay allows about 100 only in 41 to 54 s of plain fighting, without gifts.
- Finishing a hall in a second recording: half-finished halls make the saved form much heavier; fury plus one free restart ends it more simply.
- Recordings of 180 s and splitting every boss: 120 s stays, because the limit is shared with all hunts; splitting only where the median passes 75 s.
- Life drain on a boss after 95 s (5% a second): it hands out free wins; mutual fury ends it just as surely.
- Story in 15 minutes: calculated 17 with the dungeon hall; the first gate at 10 minutes is the short version.
- Releasing with Old Knell alone: only for the test version; the wish asks for many frightening monsters, so the public release has three bosses.
- Paying in full only a few times or against a week's best: fixed small amounts solve the same without bookkeeping or a weekly duty.
- Letting monsters into the side room: it opens only after the last kill, which closes the hiding place completely.

## 15. Not certain
Speed of the real service and of phones; whether passages work with the lens; whether 8 to 12 alive feels like a crowd (hence tight clumps, lying wax, quick newcomers); every damage per second in 5.1 is an estimate; the spells were made for 1 to 4 opponents; stopping a fight halfway with charged spells was read from the code, not tried; the bodies are the slowest work.
