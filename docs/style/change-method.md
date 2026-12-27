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

Real wings (`wings.js`: `X.wings.put(open, beat, t, { on, glow, by })`, `spot(x, y, low, side)` is where a place of the drawing is just now) need room: her wings reach 2.35 m, so the lens stands wider than for her alone.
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

## Way of working
1. Six stills first, one per idea (`film.cjs <dir> --at 1.2,3.4`, seconds of work). Show those before anything moves.
2. Then ten pictures per second of the shot on one sheet. Bad moments sit between the good stills.
3. Whole film: 840 pictures, about 2 minutes in four pieces that start on cuts (`--from`, `--to`). After a change only that shot again.
4. Sound last (`sound.py`): the notes fall on what opens or lands.
5. Measure: at most two bright changes a second, never a white screen (Elowen: 6.4% at most), triangles (Elowen: 36.1k high; low is in the README; limit 110k on low).

Not known yet: how it runs on a real phone, how it sounds to an ear, how the wings of the others sit on their capes.
