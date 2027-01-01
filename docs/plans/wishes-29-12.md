# The owner's 31 wishes of 29 December

Base for all this work: `78bfdd6e6b9410300a2b01d5a652e788df99996c` (live release 77). The lead joins the branches and releases; nobody else pushes to `main` or deploys the server function.

## How we work on these
1. Read `AGENTS.md` and `docs/AI-DEVELOPMENT-COORDINATION.md` first. Push only to your own branch, often. Never force-push.
2. Do your wishes in the order given to you. **Hand over in small finished parts**: after each part that works, send the lead the full commit hash, what changed, what you ran, what you did not try, and whether anything under `supabase/` changed.
3. Before a hand-over: `node tests/echo/copy.mjs`, then `node art/sky/files.mjs` last; run the tests of what you touched plus `tests/sky/names.test.mjs`. Not the full suite: the lead runs that once on the join.
4. **Play it yourself** on a local server at phone size (844x390, `tier=low`) and look at the pictures before you call it done. Phone limits: at most 90 draws (120 in the worst spot) and 130k triangles on low.
5. New things in new files. In shared files (`main.js`, `texts.js`, `quests.js`, `spells.js`) add a few lines, no rewrites. If another worker owns a file, ask that worker or the lead.
6. Only local test profiles. Never the live database, never a staff member's account, never a saved game in the repository. Nothing outside the game.
7. Rules run on the server too: never trust the phone's own result for a reward. Old saved games must keep working.

## Bounds that stay
- Original names, shapes, music, dances, lines. The videos he names are for the *mechanic and feeling* only: no names, figures, poses, maps, item boxes, logos or songs from them. If you cannot watch a video, say so; do not invent what is in it.
- English and Chinese only. Pets never fight. Adults, fully and decently dressed. No paid services. No loot boxes, daily duties, streaks or losses. Children among the guests are never carried or played.
- No one-hit deaths when you are under-levelled. Only giants drop weapons and gear. No life steal. Small stuns only. Your character never moves by itself.
- Few pop-ups, small controls, no extra loading screens. At most two bright flashes a second.

## His words
1. (animal page) "rework this page, make it more simple, and where you can find them, also found before, met before"
2. "rework the fire dragon dance video, its very buggy"
3. "make a new jump and fly animation for every rideable animal"
4. "i want you to add more animals/monsters in the world to fight, these are not rideable or tamable"
5. "the wings should [be retracted], when not flying, you shouldnt see it on your back"
6. "i want the normal attack to have more depth"
7. "whenever i base attack i dont want to see the radius"
8. "i want a slow hp regen during combat like 1 tick slowly"
9. "the giant level everything is too cramped together, i like the new area, but it should be more spread out the giants and things to do"
10. "monsters much higher than you, should never be impossible to kill, you still do normal damage, but just thier ability does much more damage"
11. (training ring with dummy, drums, spear rack and guard) "every area should have an area like this with training dummy, near the ship, make it a real training camp"
12. "pet that be tamed, should be more obvious on the map, maybe with icon of the pet or somethin"
13. (the six picture signs by the travel ship) "no more signs here"
14. (Slag Yard castle with lava; the east part of the mountain map) "the bull area, should be a bigger kingdom, its bull kingdom on the bigger part of the map, more cow knights, more cow npcs, more cow models"
15. "the petting sequence takes too long"
16. "unlock asami everyone"
17. "i really like the design and color and vibrant of the wings, keep up this level of work"
18. "make bo and lan face more beautiful"
19. "i want the day to be more variety, like morning, dawn, sunrise, sunset, dusk dawn, all beautiful colours"
20. "i want to be able to pick up all npcs"
21. "alll npcs should have some dialoug when you talk to them, or near them, not too much just once in a while a chat cloud, and ask something , about your day, or how the restaurant shift was, or what did u eat, or hey did u hear any news or something"
22. "i want to be able to fish near water, look at this mechanic of fishing and implent in game" https://www.youtube.com/watch?v=a-BKCrYDg3w
23. "i want a flying minigame like this" https://www.youtube.com/watch?v=-H8sPW-SZy4 ", look at this mechanic add this as minigame, everyone will be flying either with their pet, without their pet, with their wings, or parasol. make it like this , a timer, and you have to catch rings, make there gushes of winds, also you have your speedboost withcooldown right, make also boxes [...] you get effects, to throw or distract your opponents or speed yourselves, add some cool effects, the idea of the game is too finish the race as fast possible, while also catching all the rings, per ring you dont catch you get penalized on the final time"
24. (map of the home isles) "the ship should be more prominent"
25. "the new expended areas look good, however there should be more monsters to fight"
26. (big Bellwater) "i want to add new resturant to this map, its a hotpot restaurant , look at this restaurant make it similar, with similar feautures, and make it interactive , also at entrance staff should be dancing" https://www.youtube.com/watch?v=9Cuv4WiHpcA https://www.youtube.com/shorts/0655R_narNU ", also i need the noodle show"
27. (dark green rim bank beside the grass in Bellwater; the character is stuck in a gap at the edge) "this dark green should be walkable"
28. (two people at a stone chess table in a park) "also add parks to every area, where you can play board games like this, make an in game chess game"
29. "also connect 4 board game" / "uno board game" / "who dun it board game"
30. "add this as ultimate move cinematic [a great push], the normal cinematic he creates a bubble and pushes away, the enemy should fly away mid air, not giants"
31. "i want to see last online of players"

## Who does what
| Branch | Wishes |
|---|---|
| `claude/w31-quick` | 5, 7, 15, 13, 16, 8, 10, 31 |
| `claude/w31-map` | 27, 24, 12, 1, 3 |
| `claude/w31-spells` | 2, 6, 30 |
| `claude/w31-mountain` | 9, 14 |
| `claude/w31-monsters` | 4, 25 (every land except the mountain) |
| `claude/w31-parks` | 28, 29 |
| `claude/w31-people` | 18, 21, 20, 19 |
| `claude/w31-sky-race` | 23, 22 |
| `claude/w31-hotpot` | 26, 11 |
