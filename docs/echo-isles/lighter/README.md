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
| camp, towards the grove | 99 draws / 118k | 91 / 106k |
| camp, the other way | 83 / 97k | 84 / 92k |
| dining room, towards the bar | 85 / 131k | 82 / 121k |
| dining room, front door | 61 / 159k | 59 / 127k |

- **A fault of the simpler forms, mended.** The shiny parts of house and cars were drawn four times over (20,192 triangles instead of 6,360): the house says "draw all of it", and behind the whole form lie the simpler ones (`lighter.js`: `keep`). And "only the cars" and "only the leaves outside" are places in a list that was put in another order; now the house names those parts, as it already did for its walls.
- A room you are not in, seen through a window or a door, is a little coarser (`unseen.js`: `THROUGH`).
- The pools of light under the lanterns: only those that may come into view (`world.js`: `pools`), it was every burning lantern of the land.

All round the terrace, four spots, eight directions each: by day at most 137k (one direction, the next 125k), by night at most 140k (two directions over 130k). It was 193k while walking. What is left there is really in view: the garden, the guests at the tables, two rooms behind the glass, you yourself. Not tried: a real phone.
