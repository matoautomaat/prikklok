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
