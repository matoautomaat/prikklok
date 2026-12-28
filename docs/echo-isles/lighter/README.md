# The home isles, lighter

Left in the pictures: release 56 (bf6bf977). Right: with the simpler forms and the finds (claude/discover, 4a26bbea). 844x390, quality low; places 1-6 and 7-12, day and night. Animals, people, mist and clouds move by themselves, so they differ. The nest, the pavilion in the grove and the seat are finds that release 56 does not have. In some terrace pictures the rooms were still loading.

The worst of 8 directions (draws / triangles in thousands; far detail of `reach.js` held off in both). The goal is 90 and 130.

| Place | Release 56 | Now |
|---|---|---|
| camp | 96 / 152 | 89 / 113 |
| trail | 114 / 197 | 93 / 130 |
| grove | 93 / 165 | 83 / 112 |
| sleeper | 106 / 188 | 94 / 129 |
| falls | 97 / 191 | 93 / 117 |
| nest | 98 / 162 | 92 / 117 |
| crags | 87 / 160 | 89 / 129 |
| top | 91 / 133 | 69 / 89 |
| bench | 94 / 163 | 81 / 97 |
| ember | 92 / 164 | 85 / 126 |
| terrace | 75 / 214 | 71 / 143 |
| front | 93 / 185 | 82 / 156 |

Walking, after joining 5d6a2483 (camp, trail, grove, ember, terrace, by day): 70 held pictures, simple against whole; on average 0.13% of the dots differ by more than 32 of 255. The five that differ most are in `walk.jpg` (left simple, right whole). The same walk without holding a picture: no restart, no error. The most while walking, with `reach.js` at work: 103 draws at the camp, 137k at ember, and **193k at the terrace**, more than the standing counts above. Something behind a wall can appear up to 5 pictures late, in release 56 too.

Frame times on a page slowed down 4 times, drawn without a graphics card, before the joins: 77-86 ms against 81-94 ms, about as much as two runs differ; our own code 3-4 ms longer. Not tried: a real phone, quality high.

Walked by night too (5 places, 70 held moments, simple against whole): no restart, no error, 0.05% of the dots differ on average. It showed one real fault, now mended: the ring of light on the old standing stone lost a part, because the simpler stone swelled over it. What lies on another part and is drawn apart (thin.js: `ornament`) keeps its shape longer, and the part below it stays behind it. The party games (tiles, cloud) and the card rooms look the same as in release 56; nothing in the game opens the card rooms any more.

## The restaurant, step two (27-12)
Left: before (061e7b96). Right: after. By night, 844x390, quality low, all simpler forms ready ([terrace.jpg](terrace.jpg)).

| same spot, by night | before | after |
| --- | --- | --- |
| camp, towards the grove | 99 draws / 118k | 88 / 109k |
| camp, the other way | 83 / 97k | 85 / 95k |
| dining room, towards the bar | 85 / 131k | 85 / 123k |
| dining room, front door | 61 / 159k | 60 / 137k |

- **A fault of the simpler forms, mended.** The shiny parts of house and cars were drawn four times over (20,192 triangles instead of 6,360): the house says "draw all of it", and behind the whole form lie the simpler ones (`lighter.js`: `keep`). And "only the cars" and "only the leaves outside" are places in a list that was put in another order; now the house names those parts, as it already did for its walls.
- Tried and taken out again: rooms seen through a window a good deal coarser. The top of a door frame went missing.
- The pools of light under the lanterns: only those that may come into view (`world.js`: `pools`), it was every burning lantern of the land; from 26 metres in 27 triangles, not 162.

Walking there (terrace and front, 12 held moments each): by night at most 133k, by day at most 134k and once 147k, for one picture, while the game asks whether the pet's nursery behind the house can be seen. What is left is really in view: the garden, the guests at the tables, two rooms behind the glass, you yourself.
Careful when measuring: a script that shows everything whole after each step makes the next count 25 to 40k too high.

## The haunted garden and the sky castle (27-12)
Twelve places, eight directions each, quality low, 844x390, by day. Release 56 against now, the most of the eight directions (the counts were made just before the mends below; those add a few thousand at most):

| haunted garden | release 56 | now | | sky castle | release 56 | now |
| --- | --- | --- | --- | --- | --- | --- |
| gate | 67 / 102k | 68 / 92k | | rim | 78 / 135k | 66 / 93k |
| path | 72 / 103k | 71 / 96k | | village | 86 / 116k | 74 / 82k |
| pond | 75 / 99k | 70 / 82k | | gate | 82 / 95k | 70 / 76k |
| grove | 76 / 114k | 73 / 99k | | side | 76 / 119k | 68 / 88k |
| side | 68 / 104k | 62 / 92k | | back | 80 / 119k | 78 / 97k |
| back | 66 / 122k | 61 / 98k | | stones | 50 / 57k | 43 / 47k |
| jetty | 74 / 119k | 71 / 103k | | tower | 59 / 64k | 63 / 50k |
| hall | 58 / 68k | 53 / 66k | | high | 69 / 77k | 60 / 55k |
| dining | 60 / 74k | 49 / 63k | | whales | 65 / 59k | 55 / 36k |
| library | 51 / 68k | 46 / 65k | | door | 61 / 71k | 60 / 61k |
| child | 51 / 64k | 48 / 59k | | hall | 67 / 85k | 53 / 78k |
| attic | 56 / 68k | 46 / 57k | | top | 56 / 75k | 42 / 62k |

Both are under 90 draws and 130k in every direction, also while walking by day and by night (at most 74 / 123k and 78 / 110k). Left release 56, right now: `haunt_day.jpg`, `haunt_night.jpg`, `castle_day.jpg`, `castle_night.jpg` (the question of the haunted house lies over the first; pets and passers-by walk on).

Comparing simple with whole on those walks showed four real faults, mended for every land:
- **A tree that was not there.** The trees of one kind are one drawing. Were the ones in view hidden, then a tree that had just come into the picture stayed away for up to 20 pictures. It happened after a journey to another place, in release 56 too (`unseen.js`: `places`).
- **The posts of the market stall were gone, its roof floated.** A small loose part, long and still about a dot wide, keeps its shape (`posts.js`, for the careful forms of `thin.js`; the quick ones of the first seconds do not have it).
- **Light streaks over the head of the turtle you live on**: that head gets a finer form (`FACE`).
- **An angular cannon and gong**: small things stay finer up to 16 metres, it was 9. The gong is still a little flatter from afar if you enlarge the picture.

Not tried: a real phone, two players, quality high, the caves of the demons under the castle.

## The front door of the terrace, and what stands behind a wall (27-12)
- **Squares behind a wall are left out** (`covered.js`). Of something wide only whole things were known to be hidden: one flowerpot in the window and the entire garden was worked out. Now the graphics card is asked per handful of squares. What was hidden and is asked again from the same spot is drawn without colour and as coarse as it gets.
- **A simpler form keeps its shade** (`shade.js`): a pot plant went pale from afar. A form whose mean colour or light shifts is not made.
- **A full house**: guests further off may be 1.7 times as coarse while together they are over their share (`crowd_body.js`). Who sits beside you stays whole.

Quality low, 844x390, eight directions standing, and 14 held moments walking on each of the two places:

| | standing, day | standing, night | walking, day | walking, night |
| --- | --- | --- | --- | --- |
| terrace | 74 / 125k | 74 / 128k | 72 / 136k | 72 / 141k |
| front door | 85 / 139k | 82 / 137k | 67 / 122k | 66 / 125k |

**Not reached:** at the front door two of the eight directions (into the full restaurant) stay at 135 to 139k, and walking on the terrace four moments by day or night are over 130k, once 141k. It was 144k standing and 147k walking. What is left is in view: guests 15k, the bar 14k, the garden 10 to 13k, you 9k, the head of your turtle 11k.

The comparison of simple with whole found a fault in the first version of this very step, before it was handed over: out of the door a bite was missing from a land far away. How far you could walk before something hidden came back grew with how far IT was, but it is the door post beside you that it comes out from behind. Now it is .6 m for everything in squares, 1.2 m at most for whole things (it was 3), and what is asked again after a step is drawn until the answer is there (`tests/sky/covered.test.mjs`).
Still different if you enlarge the picture: the edge of the dark sail in the garden seen through a window, and the lamps of the path of lights from afar (two or three dots).
Tried and taken out again: everything a little coarser together while the picture is too full. It gained nothing here, cost the car its window posts and went to and fro.
Not tried: a real phone, two players, quality high, upright.

## The heavy views of the home isle: a pack of wild animals and a friend beside you (27-12)
Quality low, eight directions standing, on top of `main` 12b8c7527. The largest pack that comes in each area: crags five, ember and falls four, grove and meadow never more than two. The most of the eight directions, draws / triangles:

| | lying, day | lying, night | upright, day | upright, night |
| --- | --- | --- | --- | --- |
| crags (5) | 92 / 119k | 88 / 119k | 71 / 88k | 70 / 85k |
| ember (4) | 92 / 130k | 92 / 133k | 72 / 92k | 74 / 92k |
| falls (4) | 90 / 123k | 96 / 131k | 77 / 100k | 75 / 99k |
| grove (2) | 91 / 114k | 90 / 109k | 77 / 88k | 86 / 97k |
| meadow (2) | 92 / 111k | 94 / 111k | 77 / 80k | 74 / 80k |

Upright all 80 directions are under 90 draws and 130k. **Lying 7 of the 80 are a little over**; it was up to 106 draws in the crags before, and 13 of 80 (at most 147k) before `reach.js` got its thrift: in a heavy picture what is far may be coarser (already in `main`). That also makes the comparison less close: lying, .68% of the dots differ on average instead of .37%; at real size you do not see it and nothing is missing. Two runs differ by some 3 draws and 5k, because animals and passers-by walk on. The rest is about sixty different things that are all in view.

- **Loose pieces go together near a pack too** (`gather.js`). Near a pack the game counts half as if there were a fight, and then this work stood still, just where it was needed; now only a real fight stops it. It also refused every piece that already had simpler forms, and on a phone without shadows it kept pieces apart for the shadow they do not throw.
- **Glows out of the picture are not drawn**, also outside a fight (`quiet.js`, only on the lightest setting).
- Comparing simple with whole (160 pairs of pictures) showed things that got lost, mended for every land: a string of garlic and peppers was gone (`posts.js`: a bunch of small things counts as one), the wrong side of a stone was lit (`facing.js`, where a corner that looks the right way lies on the same spot), whole isles far away were too angular (`gather.js`: ISLE).

Still different if you enlarge the picture: the wall of the nest at the path of lights has no dark side from some 18 metres (taking a corner beside it was tried: it made holes), the dark patch on a hill far away is lighter, the shell-shaped isle is a little more angular, one leg of a leaf shelter goes thin upright, the cap of a chimney is shorter.
Not tried: a real phone, two real players (the friend was a second page on the same machine), quality high, walking through these areas, Bellwater and Ebbstone (their bigger lands come first).

## And a princess and your grown pet beside you as well (28-12)
The same views with four kinds of company at once: the wild pack, a friend, a princess who walks with you and your own grown pet. Quality low, all five areas, day and night: **upright all 80 directions are under 90 draws and 130k; lying 8 of the 80 are over** (at most 96 draws or 138k). On the join with release 68, lying, crags, ember and grove: 8 of 48 over, at most 93 draws / 137k in the ember, and 98 draws in the grove: there you stand between the five singing stones, that are new.

**What must never be left out** was compared in pairs, simple against whole: the clothes of guests and princess, the plate before you at the table (sitting, eating, looking round), a princess in your arms, wings (running, jumping, gliding, landing, riding). Nothing of it is missing or simpler.

- **The restaurant has its own measure** (`rooms` in `unseen.js`). In a heavy picture what is far may be coarser, and that was counted on top of the restaurant's own rule: the round window behind the bar got corners, small things on the bar were gone. Back as it was: half as many differing dots (.19% to .11%). The price is some 3 to 10k triangles: **the restaurant is not under the limit**. On the join with release 68, where who and what stands behind a wall is not drawn either, day, lying, with princess and grown pet: front door 146 to 149k in three of eight directions, dining room 144k in one (and 92 draws in another), terrace 140k in one; at the table you are under it everywhere (at most 109k, 86 draws).
- **The films of the great spells** (`tests/sky/tools/film-weight.cjs`, three friends, princess, riding pet): film 8 at most 86k (was 97k), film 61 at most 115k (was 117k).
- **Fewer questions about the release** (`release.js`). After every part that came in the server was asked whether it is still the same release, one by one. Now the next five scripts come in while the question runs and one answer counts for all that were in before it was asked. No part of another release starts, as before; no answer vouches for nobody. 31 questions became 15, friends come after 81 s instead of 101 s (with a server that takes 150 ms: 86 instead of 107), on this slow machine without a graphics card.

Not tried: a real phone, two real players, quality high, walking with all this company.

If you measure like this: whoever holds the pictures still for seconds wakes the game's own guard against a standing picture (`echo/watch.js`), and that starts the game again: a black picture with 0 triangles is that, not a fault.

## The restaurant under the limit (28-12)
Eight directions each, 844x390, quality low, with a princess and a grown pet, the average of 24 pictures (thousands of triangles; before: release 68):

| | before, the three worst | now, by day | now, the worst by evening |
| --- | --- | --- | --- |
| terrace | 140 | 72 to 124 | 124 |
| front door | 148, 136, 143 | 91 to 129 | 127 |
| dining room | 142 | 67 to 116 | 115 |

At most 89 draws. One single picture can still go over: 147k at the front door when somebody walks by close to you. While walking: 109k in the dining room, 135k at the front door, 147k on the terrace on average (before: 127, 155 and 154k), for what you walk past is drawn until the answer is there.

What it was: of the large drawings only 1 to 15% of the triangles had a dot in the picture. The rest stands behind walls, or looks away from you.

- **Lines from your eye** (`walls.js`, new). Indoors, 256 by 72 lines run from the lens through doors, arches and windows, from room to room, until a wall stops them. Where no line comes, nothing is drawn: a square of the garden, a chair, a guest's plate, a sparrow, the great turtle under the floor. Standing still the answer is remembered.
- **What looks away from you is not handed over** (`sides.js`, new). In every square the triangles lie sorted by the way they look, in 26 ways. Those that look away wherever in that square you look are skipped; the graphics card threw them away before too, but only after working out their corners. Not one dot changes, in every land.
- **Fairer questions** (`covered.js`). Whether a square is hidden is asked of the graphics card, two questions a picture. The rooms, drawn first, kept asking about what they knew to be in sight, and the garden hardly had a turn. Now who waited longest goes first, and what is seen from the same spot is asked less and less. A square at the edge of the picture may be asked too, but that holds only as long as you do not turn (half a degree) or step aside (4 cm).
- **Smaller squares** where triangles lie close together (`lighter.js`: `grid`), and every place at a table is a square of its own (`resto_in.js`).
- **Measure after 350 pictures, not after some seconds.** This machine draws seven a second, so earlier numbers were taken long before the questions had settled; a phone needs one or two seconds for what takes a minute here.

Turning (4 degrees a picture) and walking, 70 pictures each, simple against whole without waiting: on average .03 to .12% of the dots differ by more than 40 of 255, as before. It found one real fault on the way, mended before this was joined: things at the edge came one or two pictures late while turning.

## Fewer drawings in the grove (28-12)
The five singing stones were one drawing already; the marks on them and the snow in the air are now one as well. More was won beside them: loose pieces with the same paint were kept apart because one throws a shadow and the other does not, or because a shape carries a number that only the waving cats use (`gather.js`). Now they go together, on every isle. At the stones three drawings became two, and seven groups of loose pieces six. **With four kinds of company at once the grove is still over 90, lying:** 91 to 94 by day in three of eight directions, up to 100 by night; upright it is under everywhere, and the triangles are at most 114k. What is left are different paints (metal, two-sided, with or without a picture), and every kind of body is a drawing of its own.

Not tried: a real phone, two real players, quality high.

## Joined with the other work on the restaurant and the fair (28-12)
On release 69, with `claude/phone-play` (b1b67572c and the fair, 77f1f1f0c). The restaurant again, day, terrace by evening, all 24 directions: at most 85 draws; terrace 80 to 124k, front door 87 to 118k, dining room 72 to 110k. The heaviest direction at the front door was measured more often and lies between 118 and 135k, by who walks past: **on the limit, not safely under it**. The fair, seven places, 56 directions by day and by night: at most 73 draws and 112k.

- Two mends in the joining. What is chosen before the picture (`world.js`: `walls`) now uses lines from where the lens stands at that moment, not from the picture before (`lighter.js`: `look`). A loose piece behind a wall is not drawn, but still throws its shadow (`gather.js`: `onBeforeShadow`).
- **The round window behind the bar stays round** from afar. It had become angular; that was so before this join too. The plan says which hole is round (`resto_rooms.js`: `round`), and only the squares round it are kept finer (`lighter.js`: `bent`): the count does not notice.
- **The strings of flags at the fair have their little lamps again**, and their cords are no ribbons any more (`thin.js`: `STRUNG`). That was so in the live game too.

Simple against whole: .09% of the dots differ in the restaurant, .02% on medium, with shadows. Two taps on the bar are still a little thicker from afar.

## What stands behind a wall is made ready too (28-12)
Two mends in the walls of the room you are in, both found while looking for a wait that never ends (there was none: the queue of `look.js` runs empty, and a new body behind a wall is ready in 2 to 4 pictures, as in the room).

- The first drawing of joined pieces (`gather.js`), by which the graphics card gets to know them, left out what is behind a wall. So it was empty, and the work came when you walked round the corner. Now all of them are in it (`TRY`).
- With shadows (medium, high) the lamp was the last to look, and for who drew first after it there were no walls: joined pieces behind them were drawn after all. `unseen.js`: `mine` puts your own view back. Their shadow stays, and a piece that throws none does not begin to.

Guarded by `tests/sky/first_drawing.test.mjs`. Not on a real phone.

## What you stand in is painted first (28-12)
The guests of the restaurant came last: `look.js` makes paint by order of arrival, and every spell and the practice field went before them. Now the restaurant goes first while you are in it or at its door (`echo/resto_eager.js`), and gets its old place back when it is there. From arrival, tier medium, a machine that draws three pictures a second, one round each: the house after 18 s instead of 58, the rooms 34 instead of 93, the kitchen 48 instead of 106, the guests 92 instead of 119. What is left for the guests is making them: a few ms in each of about a hundred pictures, on purpose, so a phone does not stop.

`tests/play/orders_play.mjs` counts that in pictures now, not in seconds: "and painted" took 145 pictures before and 10 to 13 now, the limit is 90.

The first version of this (166038ca5) had a fault: a part that goes first also counted as something a fight needs. A fight that began just when the rooms came in had all it needs after 270 pictures instead of 2. Now nothing of the restaurant goes first while there is a fight or one is about to begin (`look.quiet`), and it is 2 again. You yourself go before the house, and a part goes first for at most 600 pictures. The whole queue is empty after 346 pictures, 362 before.
