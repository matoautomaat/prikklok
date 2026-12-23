# Wolkentuin, second round: the great turtle

> **From the owner, 22 December 23:50 UTC: no Higgsfield and no other credits without asking them first and getting a yes.** Everything in this plan is made in Blender and Python unless they say otherwise.

The plan for what the owner asked after playing (22 December). First the restaurant goes live, then this. It is the same game in the same
app: same button, same name (Wolkentuin / 云上花园), only on the owner's account until he says otherwise. Existing saves must keep working.

## What he asked, in his order of weight
1. **A turn-based battle system with moves** ("most important"), and everything round it: party, catching, learning, as in the creature games
   he knows. Only how it functions; no names, looks, texts, sounds or interface of any existing game.
2. Fight every wild animal; beaten, there is a chance to befriend it: lower level = higher chance, rare = lower.
3. Collect stones, craft lanterns to catch with (rarer material = better, and say what each material is).
4. No battle stones, but trainers at temples: easy, hard, rare. Beating one opens the next stage.
5. The whole world is one great flying lion turtle (Ao, 鳌) whose paws you see; dragons far away; bigger view, zones further apart and really
   different, more landscape; quicker loading; a slower, calmer opening film.
6. Faces with feeling. Tap an animal for its study page. Small grunts when you jump. What was in a chest shows on the screen.
7. See the others live, with a marker. Parkour and pushing-rock puzzles for the rarer things. Always: smooth on the phone, few pop-ups, small
   controls, battery.

## Battle (rules/field.js, rules/moves.js)
- It happens in the field, where you meet: no other screen. You walk round freely while it goes on; the animals stand on a round of about 7 m.
- Every creature has its own clock. A row of the next six turns is always shown (`F.order`, `F.preview(move, style)`: what the row would become).
- A turn: choose one of four moves, each **normal**, **quick 轻快** (weaker, sooner again) or **strong 沉稳** (stronger, longer wait). A style costs
  extra breath (each move has so many uses; they come back at camp and with food). A whole turn takes 3-5 s with its picture.
- Menu of four: moves, lantern (catch), change, leave. One thumb. No timing game, no hurry.
- Six families as now, each beats one and yields to one; status: burn, soak, root, dazzle, stone, sleepy, each with one plain effect, gone by itself.
- Numbers small and clear: a fair fight of equal levels lasts 5-8 turns. Same seed + same choices = same result, so the server replays it.
- Losing costs nothing: you wake beside the animal, your team is well again at camp.

## Catching
- `catchChance`: common .70, uncommon .45, rare .22, mythic .08 at the same level; + for every tenth of health gone, for a status, for unseen
  from behind, for a beaten one (once, right after); - for a higher level than your best. Lantern: paper x1, jade x1.6, gold x2.5, sky x4.5. Never above .95.
- Three ways: unseen in the field (it notices in steps, a small eye shows how much; grass and crouching help), during the fight, after beating it.
- Stones lie in the landscape: quartz 石英, jade 玉, amber 琥珀, star stone 星石, each with a line on what it really is. Lanterns are made at the camp
  fire or at a workbench in every zone: paper = reed + quartz, jade = paper + jade, gold = jade + amber, sky = gold + star stone.
- A thrown lantern that misses can be picked up again. No money, no paid chance, no daily duty.

## Party and learning
- Up to six in the party; the first three walk along. The one in front fights; changing costs a turn. Whole party learns: who fought most.
- Each kind learns moves at levels (8 moves per kind, you choose 4, change them freely outside a fight). Growing up stays as it is, by choice.
- Elders (长老): twice as large, stronger, know their place, seldom; do not run away.
- Companions hit ore and trees for you when you send them.
- Study page per kind: ten small stars (seen, met by day/night, beaten, caught, fed, strong move seen ...); full page = better chance with that kind.

## Trainers at temples
One temple per zone, each with an easy, a hard and a rare trainer. Easy 2 creatures, hard 3, the master of the zone 4, rare ones 3-4 with an elder.
Beating the hard one lights the temple and opens the road (bridge, wind, gate) to the next zone. Order: meadow, grove, falls, ember, crags, moon, crown.
Invented people, friendly, one line before and after.

## The world (places/turtle.js)
The shell is 640 x 480 m: camp and meadow in the middle (home), grove west, falls north, ember hills south-east, crags east, moon lake below the rim,
the restaurant south, the crown on top of the shell. Paws, tail and head move slowly and are seen from the rims; dragons far away. Zones 90-160 m apart with
their own ground, trees, light, weather and sound; between them landscape with something every 25-40 m. Riding a grown companion and gliding make the
distance small. Loaded in pieces round you; first view <= 5 MB, playing in < 6 s on a good line; far zones as light silhouettes.
Six new kinds (young + grown): ember lion pup, tide tea-bowl frog, bloom lotus turtle, storm drum badger, stone seal snail, dusk fan owl.

## Server (edge function echo, tables echo_*)
New actions `fight fightEnd catch craft scan trial perf`; everything won is decided there, the phone sends choices only. Server first, then the site; old
phones keep working. Live friends: positions a few times a second over a realtime channel, only first names, only while playing, can be switched off.

## Order of making
RULES (field, moves, catching, trainers, party; tests) -> SCREEN (battle in the field, menu, turn row) + CATCH + TURTLE world + KINDS + FACES -> TEMPLES, STUDY,
LIVE, TRIALS, VOICE -> server, tests on phone size -> live on the owner's account in more than one step.

# More turtles (asked by the owner on 23 December, during the night)
His words: "I want you to add another area ... this whole area is one lion turtle, and then explore to another lion turtle, and another lion turtle ... a haunted house. So you
can go into the haunted house. It's kind of a scary house. You can go inside. And there's just like jump scares there. People follow you. There are ghosts there. Maybe some
creepy sounds there. It's kind of dark. You go to the cellar. You can go to the attic." / "I want you also to add a castle, like with knights there, with the princess there, princess
on top, like says save me, and it just drops her long hair. You can make also a big castle, and it's also filled with a lot of monsters that you have to beat." / "it's like a sky castle,
like you have to go all the way up there, like you have to parkour all the way up" / "I also want the theme park somewhere, like with rides and stuff, somewhere on the map."

So the world is a **herd of flying lion turtles**, each its own land, each its own pack that loads only when you fly there (first view stays <= 5 MB). You travel on the back of a
grown companion or with a small flying boat from the edge of the shell: a short calm flight film (6-8 s, can be tapped away) hides the loading. All free of credits, Blender and Python.

| Turtle | What | Heart of it |
|---|---|---|
| 1 Home | what there is now: meadow, zones, the restaurant | first steps, collecting |
| 2 Night turtle | old Chinese-Belgian mansion in the mist, always dusk | hall, dining room, library, kitchen, **cellar**, **attic**; light only from your own lantern |
| 3 Castle turtle | a **sky castle** high above the shell | parkour from rock to rock and up the towers, knights, monsters on every floor, the princess at the top |
| 4 Fair turtle | theme park, evening lights, music | rides you really sit in |

**Haunted house.** Ghosts that float through walls, figures that follow you and stand still when you look at them, portraits whose eyes move, doors that shut, steps above you, whispering
without words, a clock. About ten frights, each once per visit and never twice in the same order; ghosts are creatures of their own family that can be fought and befriended. A goal: find five
candles from cellar to attic and light the house again; then it becomes a friendly house. Before you go in: one choice, **scary** or **soft** (no sudden frights, less loud). Never fast flashing
light, never louder than the set volume, nothing bloody. Being caught = you stand outside again, nothing lost.

**Sky castle.** Way up in five stages with a resting place (you never fall further back than the last one): floating rocks, windmill sails, chains, the outside of the tower, roofs. Knights: friendly
ones at the gate who give a task, bewitched suits of armour inside. Every floor has creatures and one trainer; the last is the dragon guard. The princess calls "Red mij!" / "救命!" from the highest window and
lets down her long hair: you climb the last bit along it. Own face, own clothes, an old fairy tale and not a figure of any film. Twist: she becomes a friend who can come along to the camp.

**Fair.** Big wheel (view over all turtles), roller coaster round the shell (lens on your seat, a calm and a fast one), carousel with creatures, swing ride, bumper boats, ghost train as a small foretaste of
turtle 2, a street with stalls: throwing rings, shooting lanterns, food of the restaurant. Prizes are only looks and stones; no money, no chance games to pay for.

**Order:** restaurant round two -> battles -> home turtle bigger + travelling -> castle (needs battles and parkour) -> haunted house (needs light and sound) -> fair. Each goes live on the owner's account as
soon as it is tested, one by one.

**Opening for everyone** (owner, 23 December 03:46 UTC: "put it live for everyone if youre finished"). Restaurant and battles go live on the owner's account first; when both are finished, checked and a brand-new
player gets from the first screen to the first fight without trouble, `Sky.only` in web/app.js becomes `null`. Each new land follows for everyone when it is finished itself; nothing unfinished is ever shown.

## More life (owner, 23 December, 03:58-04:10 UTC)
His words: "generate more animals ... base it on what we have right now", "people running around, just sitting around the world ... not just animals", "petting an animal, it should be really like more natural. Something should
happen", "dragons in the background". No outside service, everything made here. Branch feature/kin (joined from the battles and the new restaurant). Six animals that were drawn but never built (tea-bowl frog, lotus turtle, paper
lion, drum badger, jade snail, fan owl), then a few of our own; people who live in the world; stroking with a hand that really touches and an animal that answers in its own way; dragons far away between the clouds.

## The giants (owner, 23 December, 04:09 UTC)
His words: "add more very scary big monsters, and these are harder to reach ... the top of the mountain or hidden somewhere deep in a cave ... harder to reach at the big level. They're harder to defeat."
A fifth lion turtle, old and dark, asleep in a storm: **de Reuzenberg / 巨兽山**. One mountain of about 130 m with caves deep inside. Five giants (巨兽), 5 to 12 m high, each in its own lair at the end of a road that is an
adventure itself; you hear and see signs of them long before you see them. They can be visited in any order, each is stronger than the one before; the last ones ask for a grown, well mixed team of six near the highest level.
Losing costs nothing: you are carried outside and can try again. A beaten giant is not dead and cannot be caught: it bows, you may lay your hand on its head, and from then on it is on your side.
**Monster book** (owner, 04:12 UTC): "like an encyclopedia ... monsters not met yet, monsters not caught yet ... how many are undiscovered". One book with every kind: not met = dark shape and a hint, met, caught; the count always in sight. And a small quiet
name at the top when a monster is near: its name, its level, caught or not yet. **Giants** (04:09 UTC): see branch feature/giants.

**Night and day** (owner, 04:15 UTC): nights really dark with a starry sky, days bright. **People** (04:14 UTC): from all over the world they walk to the restaurant to eat there.

**Finds** (owner, 04:20 UTC): more jump pads, not too many; things to collect with a count, also in the book (lucky cats 招财猫); treasure chests with clothes and new characters (fixed contents, never by chance, nothing for sale); Asami as a character you have to find, later Noor and Elias.

**Secret character** (owner, 04:27 UTC): a masked villain king of our own, De Maskerkoning / 面具王, joins when all five giants have bowed. No existing comic figure.
