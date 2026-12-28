# Film 2 painted: how to make a shot

The look was chosen by the owner: `docs/style/film2-route-b.jpg`. Every shot of film 2 looks like that one.
Needs python3 with numpy, scipy, Pillow and a C compiler (`cc`). No graphics card, nothing paid.

```sh
python3 art/sky/film2_paint/shore.py <dir with her pictures> out.png 1        # quick, 1280 x 592, about 5 s
python3 art/sky/film2_paint/shore.py <dir with her pictures> out.png 2 101.04  # good, 2560 x 1184, about 16 s; make it half as large afterwards. Last number: the second
```
`shore.py` is the example (90 lines). Copy it to `<your shot>.py`; keep `kit.py`, `brushes.py` and `brush.c` as they are. If you miss something in the kit, tell castle artist 2, or put it in your own file.
A shot without Elowen: give any directory, do not call `her`, and give `finish` a black glow: `np.zeros((H, W, 3))`.

## The order in a picture (far to near)
1. `kit.start(eye=, look=, fov=, sun=, lake=, rest=)`, then `from kit import *`. Metres, y up. `eye` and `look` may be functions of the time. `T` = seconds since `rest`.
2. `sky()`, `far(im)`: soft layers. Colours: `low`, `high`, `clouds`, `layers`.
3. Water: first the world upside down (`mirror(True)`, draw trees again on a copy, `mirror(False)`), then `pond(im, mir)`. See the last lines of `shore.py`.
4. Trees: `bough(a, b, w0, w1)` for wood, `crown(C, r, n, size, ...)` for leaves. `C` = middles of leaf balls, `r` = their half sizes. **Many small overlapping balls along the branches, sizes unequal, holes between them**; never one ball on a stick. How light a leaf is follows by itself from how much leaf lies between it and the sun.
5. `bank(z0, z1, n, h, line=)`: grass with flowers. One call behind the figure, one before it.
6. A figure: a picture with a see-through ground, made with the same lens, laid on between the two banks. Elowen: `her(im, head, hair=)`. Another: `over(im, layer)` (colours 0..1, fourth channel = cover); lay `flat(layer, .8)` over it for paint.
7. `sparkle(light)`: stars and circles of light, only over water. `petals(im, n, zlo, zhi, size)`.
8. Near blur: draw on an empty `canvas()`, `blur(layer, 6.5)`, give it to `finish`. Every shot has something large and soft in front.
9. `finish(im, light, glow, front)`: sun, beams, bloom, the last colour. `sun=0` when the sun is not in the picture. Never grade afterwards.

Anything of your own: `br.lay(im, marks(P, size, colour, brush, angle, long, cover, hair))`.

## The palette (do not add families)
| for | dark to light | where the steps are (`EDGE`) |
|---|---|---|
| leaves near (`LEAF`) | 0c2433 143a3f 2a5f43 7fa63a e6dc6a fff3b0 | .045 .17 .40 .66 .86 |
| the great dark wood (`WOOD`) | 08202c 0f3238 1f5342 6f9a3c dcd468 fff0a8 | the same |
| grass (`GRASS`) | 0a2230 123c3c 2f6b3c 9dbb3e f7e87c | .24 .40 .62 .88 |
| blossom | 3e4270 7d6a96 f0a59a ffe6cc | .12 .36 .66 |
| wood of trees | 060c16 16212b 2b2c30 4a3a30 7a5232, edge d98a44 f0b066 | .2 .42 .66 .86 |
| water | 0a2548 123b62 1c4f78, light ffd27a ffe6a8 ffffff | |
| sky | ffd99a (low) to 5f92c6 (high), sun ffe9b4 | |
| her | wine red, lilac cape, gold hair, violet wings | |

About half of a picture is dark, burning light is at most a tenth. **Shade is blue-green, never grey or black; light is yellow, never white** (white only on water).

## Brushes and sizes (half length in metres)
| what | brush | size |
|---|---|---|
| leaves near, 3 to 6 m | `leaf` | .058 (`dense` 3.4) |
| large wood, 12 to 25 m | `mass` | .17 (`dense` 1.15) |
| far wood, 60 / 95 / 150 m | `mass` | .66 / 1.15 / 1.5 |
| grass, flowers | `blade`, `petal` | grass .24 to .37 high, flowers .013 |
| blossom on the tree, petals in the air | `petal` | .030, .017 to .022 |
| bark | `dash` | .05 to .12 of the half width of the branch |
| water | `dash` | made by `pond` |
| closer than 1.5 m | the same brushes | a mark is about 1/60 to 1/25 of the height of the picture, never smaller than 3 points at 1280 |

## So that the paint does not swim or boil
- Every mark gets a place in the world. Nothing in points of the picture but the last light.
- Roll the dice only with `G`, and as often in every picture. **Never let the number of marks depend on the time.** Never `if` on `T` around something that rolls dice.
- Choose colours with `see0`, `nearsun` or the world, never with `see` (the moving lens).
- Movement comes only from `T`: `wind(x, y, z)` for leaves and grass, `pulse(n)` for light on water.
- One run of the program = one picture; several at a time: `xargs -P 4`, with `OMP_NUM_THREADS=1`.
- 24 pictures a second, also in tests. Give the painter and `shoot.cjs` the exact second (picture / 24, six decimals); the file names of her layers round it to two, half up, in both.

## The seven points every picture must meet
Strong low sun and large dark masses · lens low, something soft in front · one subject · trees as overlapping masses with holes · nothing plastic · deep blue water with sparkles · few colour families.

## Shared pieces (new)
- `land.py`: the dark wood, the tree, the brink and the reeds of the chosen picture. `land_lens.py`: where the lens stands in the shots with Elowen (the same numbers as `rose_her/her.js`).
- `creature.py`: animals. `Creature().limb([(x, y, z, r), ...], tag)` builds a body of round pieces that flow into each other; `paint` lays brush marks on its skin along the hair; `twotone` gives shade, light and the burning edge of the low sun.
- Shots: `deer.py` (11), `fisher.py` (12), `sing.py` (13), `glide.py` (15), `hand.py` (16). Without her: `python3 art/sky/film2_paint/deer.py . out.png 2`. With her: first `rose_her/shoot.cjs <dir> --layers --at 48.9,60,64.8 --h 1184 --w 2560`.
- `her()` reads from `cam.json` where her face is, and keeps its lines sharp there. `finish(cover=...)`: what stands before the sun. `kit.NEAR = .03` for very close shots (else nothing nearer than .2 m is painted).
- `brushes.py` compiles to a name of its own, so that many painters can start at once.

## The plan for the drawing (after the owner agrees)
24 pictures a second for everybody, 68.6 s = about 1646 pictures: picture i of the film stands at i/24 s. Painted at scale 2, made smaller with LANCZOS, saved as png 1280x592 under the number of the film (`0000.png`). One encode at the very end, 800 kbit/s in two rounds, at most 8 MB with the song. Measured on one machine, four at a time: 4.2-4.7 s a picture. Her layers: `shoot.cjs ... --fine 1`, 13 s a picture, the same to the eye as `--fine 2` (27 s).

| Machine | Shots | Pictures | Painting | Her layers |
| --- | --- | --- | --- | --- |
| castle artist 2 | 13, 15, 16 | 417 | 31 min | 13 and 15: 65 min |
| strikes | 3, 4, 5, 7, 8, 9, 14, 17, and the edit | about 695 | about 52 min | 16: 25 min |
| plants | 1, 2, 6, 10, and 11, 12 | about 537 | about 40 min | none |

The minutes of strikes and plants are reckoned with the speed of the first machine, not measured. The first and the last moment of 11, 12, 13, 15 and 16 were looked at. For a lens that travels over the pond use `wide_pond(im, mir, keys, light)` in place of `pond()` and `sparkle()`: `keys` are seconds of the shot (since `rest`) whose pictures together show all the water of the shot. Two seconds of 16 in motion: `docs/style/film2-painted/her-moving-16.mp4`.
Size: at 4 MB (370 kbit/s and the song) grass and trees get soft and blocky; at 800 kbit/s (about 7.7 MB) the painting stays whole. Measured on the two seconds at the shore only.
