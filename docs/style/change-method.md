# How a princess changes: the method

Learned on Elowen's trial film (`change-elowen.mp4`, stills `change-elowen-sheet.webp`; code `web/sky/echo/change/`, workshop `art/sky/change/`). It plays in the game as film 1 of the Hundred-Year Night (`web/sky/echo/rose/film1.js`).
The next princess is **one new file like `rose/film1_shots.js`**, in the folder of her own story: her pattern, her colours (`tint`), her poses, her list of shots. The other files stay as they are.

## What is there
| `stage.js`, for everybody | |
|---|---|
| `S.fig.front` | how far her own clothes have come, 0..1 each: `armR armL hair top skirt shoe`. Before that she wears the plain dream gown |
| `S.fig.light` / `.dark` / `.back` | shape of light (always a smooth gown), dark shape with a bright edge, light from behind |
| `S.lift`, `S.lamp`, `S.glit`, `S.wind` | all light up; soft front light on clothes only; glitter in the cloth; skirt and cape in the wind |
| `S.cut` | hides her own hair below this height, for a shot with a loose-hair mesh |
| `S.back` | her pattern: `k` how far it has turned to dawn, `lit` its light, `rays`, `zoom`, `mid` |
| `sweep` on a shot | something passes the lens and hides the cut |

`things.js`: `rose`, `stem`, `ribbon`, `petals`, `coil` (vine round a limb), `mane` (loose hair as one long wave), `ring`, `film` (light inside a pair of wings). `face.js`: eyes, brows, nose and mouth drawn sharp for a very close shot.

## The shots and the numbers that worked
Lens is `fov` in degrees at 844x390, from first to last picture; distance in metres. `lit` is the light of the pattern (1 is full).

| Shot | Seconds | Lens | Distance | Light |
|---|---|---|---|---|
| 1 face, asleep | 2.2 | 11 to 10 | 2.1 | night, one bud |
| 2 floating, far | 2.4 | 17 to 15 | 4.9 | night |
| 3 hand, down the arm | 2.1 | 6 to 15 | 1.9 | small light at the fingertips, runs with the lens |
| 4 other arm, quicker | 1.4 | 9 to 14 | 2.0 | the same, other side |
| 5 hair from the side | 1.75 | 12 to 15 | 2.3 to 2.15 | gold runs at the speed of the lens, five roses |
| 5b finished braid | 0.75 | 15 | 2.2 | one light down the braid |
| 6 eyes open | 2.6 | 5.4 to 4.6 | 2.35 | nearly still; the quiet heart |
| 7 dark shape turns, becomes light | 3.4 | 20 | 5.6 to 5 | `lit` .03: night round her |
| 8 light becomes dress | 1.9 | 21 | 3.1 | `lit` .04 to .76 |
| 9 shoes, step on a rose | 1.5 | 13 to 16 | 2.7 | `lit` .74 |
| 10 nobody, sparks gather | 2.0 | 24.5 | 6 | `lit` .02 |
| 11 she appears in the wings | 1.7 | 25.5 | 5.7 | `lit` .02 to .24, `lamp` rises to .95 |
| 12 turn, landing, last pose | 4.3 | 27.6 to 29 | 5.4 to 4.6 | `lit` .24 to .58, `lamp` .95 |
| 13 her eyes, the pattern goes dark | 2.3 | 11.5 to 9.9 | 2.35 | `lit` .18 to .02 |
| 14 a drop on her wing: hand-over to the next film | 2.6 | 13 to 7.4 | 1.6 | night, `lit` .02 |

Real wings (`web/sky/echo/change/wings.js`: `X.wings.put(open, beat, t, { on, glow, by })`, `spot(x, y, low, side)` is where a place of the drawing is just now) need room: her wings reach 2.35 m, so the lens stands wider than for her alone.
Last pose: about 2/3 of the picture height, weight on one leg, other knee up, hip turned, chin up, one hand high.

## Traps
- **Hair straight up is a mane**, half-way it is a jellyfish, straight sideways it is a second pair of wings, in front of her it is a beard. Show it from the side, already loose, 30-40 degrees up behind her. Do not show the winding: cut.
- **Hair ends**: let the pieces of one lock meet in one point. Loose ends at different lengths look like a comb.
- **Pale on pale**: a shape of light needs night behind it (`lit` under .05). Shape of light no brighter than now, or folds and edges burn away. Dark cloth in front of wings needs `lamp`.
- **Glow over the face** washes it out: put light behind her head or beside her.
- **Small things in the hair** (flowers, a pin) belong to the hair, not to the dress, or the braid looks torn while it changes (`trims` in `stage.js`).
- **Raised arms** pull bags, belts and capes along when these hang on an arm bone: mend the pack first (`art/sky/tales_wrists.mjs`).
- **Straight cuts in petals, thick rings at the wrist** look like plastic. Thin and uneven.
- **What one shot switches on stays on** unless it is registered with `S.own`, or reset.
- Never skin: the shape of light is a gown, she is dressed in every picture.

## The other eight: one idea each
No films yet: each belongs to her own story, and those come one by one. The order of the shots may be another one for each. What never changes: she is dressed in every picture, light behind her and not over her face, one quiet moment with her eyes, wings only at the end.
Two princesses never share the thing in brackets behind their name. Taken already: Eira (snow crystals), Elowen (a rose that opens).

### The princess of the tower (a braid that is plaited)
- **Idea:** she counted 104 steps down. In the film she walks them up again, by herself, and every step lights one.
- **Colours and world:** honey, rose, warm white. Behind her three broad bands of light that plait themselves from the bottom to the top; the whole picture is a braid that is being made. Morning.
- **Her own shot:** from above, straight down the stairwell: her braid is short, and a braid of light runs up the round stairs past her, once around, twice around. She looks up into the lens and laughs.
- **What changes last:** the ends. A ribbon ties itself.
- **Wings:** the braid of light comes over her shoulders, divides in two and lays itself down as the rim of both wings; only then the sheet between fills with honey, from the rim to the middle. Slowly, as you lace something up.
- **Sound:** three voices that take turns, like three strands. **Careful:** no long loose golden hair as the hero of the film: hers is short now, and that is her joke.

### Sable (seven lamps)
- **Idea:** she slept because of one bite. Now seven small lights come home at dusk and wake her clothes one by one.
- **Colours and world:** plum, black, deep apple red, gold. Behind her an apple cut across: a star with five chambers, very large, dark, that glows from its middle. Dusk to lamplight.
- **Her own shot:** a red apple rolls out of the dark to the lens and stops with the bitten side towards us. The bite closes. In the shine of the skin you see her sit up.
- **What changes last:** her hood falls back and a leaf stays behind as a pin.
- **Wings:** seven lamps fly up and hang themselves in the air in two bows, three and four; the wings grow downwards out of the lamps like dark red glass, the star in the heart comes on last.
- **Sound:** seven small tones, each a different snore, that turn out to be one chord. **Careful:** no glass box, no mirror, no blue and yellow dress.

### Neris (three waves)
- **Idea:** her voice was in the fourth spoon. The film is silent until she sings one note, and that note changes everything.
- **Colours and world:** sea blue, lilac, turquoise, a little pearl. Behind her fans of water, one inside the other, that go out like rings when she makes a sound. Under the surface, light from above.
- **Her own shot:** her bare hand taps the last spoon. The picture stands still, a ring runs out of the spoon through the whole picture, and behind the ring there is colour.
- **What changes first:** the shoes, not last as with everybody: two steps, foam under each foot, she looks at her own feet and is happy. Then upwards.
- **Wings:** three waves roll in from behind her, blue, lilac, turquoise, and stay standing at their highest point. Foam becomes the rim, drops become pearls.
- **Sound:** nothing at all for four seconds, then her one note; the music grows out of it. **Careful:** she has feet and wants them: no tail, no shell on her clothes, no red hair in the current as a pose.

### Lin Shuo (drum and banner)
- **Idea:** the helmet comes off. The strong one and the one at her window are the same person.
- **Colours and world:** crimson to violet, gold, ink black. Behind her long banners that beat in the wind, crosswise, with golden clouds; every drumbeat another banner unrolls. First light over the pass.
- **Her own shot:** the lens lies on the ground between six posts. She runs over it, post by post, and at every step a piece of armour changes in the time of the drum: shin, knee, hip, arm, arm, shoulder. The fastest film of the ten.
- **Quiet moment:** both hands take off the helmet that is too big. Her hair falls, not thrown. Four seconds without a drum.
- **Wings:** two hard beats, left, right: they unroll like banners from a rolled cloth, straight and long, and only after that the bells ring.
- **Sound:** one drum, a bamboo flute in the quiet moment. **Careful:** the armour stays armour. She does not become a dancer; the dress of the end is a soldier's coat of honour.

### Juno (a pond that boils over with flowers)
- **Idea:** a cook. Three things go into the pot, and what comes out is she herself.
- **Colours and world:** leaf green, lotus pink, butter yellow, warm steam. Behind her round lily leaves seen from below, with the sun through them; they turn like plates.
- **Her own shot:** from inside the pot, up: an onion ring, a pepper and rice fall past the lens in slow time, she bends over the edge, tastes, thinks, and throws in one more pinch. That pinch is the glitter of the whole film.
- **What is funny:** in the middle of the most beautiful turn her eyes follow a fly. She catches herself, and turns on.
- **Wings:** a jump, both feet together, as she used to do. At the highest point four leaves flap open under her like lily pads, wet, and drops roll off; the lotus in them opens when she lands.
- **Sound:** wooden spoon, pot lid, water, a round low plop for the leaves. **Careful:** nobody kisses her and she is no frog in the film; only the jump remembers it.

### Maud (writing)
- **Idea:** she always read other people's stories. Now somebody writes hers, and it is her own hand.
- **Colours and world:** cream, wine red, sepia, old gold. Behind her open pages, very large, that turn over slowly; what is written on them are only curls and leaves, never readable words. Lamplight.
- **Her own shot:** a line of ink runs through the picture without stopping, from one shot into the next. It draws her sleeve, her collar, her skirt; where the line has been, colour runs in like water on paper. Nearly no cuts.
- **Quiet moment:** she takes off her reading face: closes the book, looks up, and sees us. As if we were the guest.
- **Wings:** pages turn behind her, one, two, five, faster and faster, and stop at once: they are the wings. The ink runs into its curls, the gold cut closes the edge.
- **Sound:** a pen, paper, one cello. **Careful:** no yellow ball gown, no rose under glass, the big one is not in this film; it is about her.

### Samira (a carpet of little tiles)
- **Idea:** every door opened for her, except the front one. In the film she opens it.
- **Colours and world:** saffron, orange, night blue, brass. Behind her a wall of lozenges that turn over one by one from night blue to gold, like doors; behind the last one is the open sky over the roofs. Late evening.
- **Her own shot:** she runs towards us through a row of seven gates, one after another; through every gate she comes out with one thing changed. The last gate is the front door. She stops, puts her hand on it, and breathes.
- **Quiet moment:** the smell of the world: her eyes are closed, and she smiles before she opens them.
- **Wings:** the carpet comes flying from below, she steps on it, it wraps once around her shoulders and tears into two halves without a sound; tiles run out to the edges, the lamps come on last from the inside to the outside.
- **Sound:** hand drum and plucked strings, small bells for the tiles. **Careful:** no blue two-piece costume, no genie, no bare belly; her long coat and trousers stay.

### Una (one arrow, one breath)
- **Idea:** she aims beside it, and the wind does the rest. She lets go, and is changed.
- **Colours and world:** mint, forest green, soft gold, a lot of air. Behind her almost nothing: a wide clear sky with lines of wind that you only see when something flies along. The emptiest and quietest picture of the ten.
- **Her own shot:** we fly behind the arrow. It goes round her in one long bow without a cut, and what it passes changes: sleeve, quiver, cloak, boots. In the end it comes to a stop in front of her face; she takes it out of the air with two fingers.
- **What is funny:** her hair. Everything obeys the wind, only the hair goes the other way.
- **Wings:** she stands with her back to us at the edge of the rock and lets herself fall forward. Out of the picture. One second of empty sky. Then she comes up from below with a green ribbon behind her, which crosses itself once and pulls the wings after it, clear as a dragonfly's.
- **Sound:** a breath in, silence, the string; after it only wind and one fiddle. **Careful:** no contest, no cloak and crown of a mother, and the bear stays on the rock, waving.

## Way of working
1. Six stills first, one per idea (`film.cjs <dir> --at 1.2,3.4`, seconds of work). Show those before anything moves.
2. Then ten pictures per second of the shot on one sheet. Bad moments sit between the good stills.
3. Whole film: 840 pictures, about 2 minutes in four pieces that start on cuts (`--from`, `--to`). After a change only that shot again.
4. Sound last (`sound.py`): the notes fall on what opens or lands.
5. Measure: at most two bright changes a second, never a white screen (Elowen: 6.4% at most), triangles (Elowen: 36.1k high; low is in the README; limit 110k on low).

Not known yet: how it runs on a real phone, how it sounds to an ear, how the wings of the others sit on their capes.
