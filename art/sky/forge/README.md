# FORGE: make a new body for the game with our own tools

No paid service and no generator: Blender (without a window) and Python only. A recipe of 30 to 80 lines becomes a painted, boned `.pack` that the game's own loader opens.

    P=/home/user/tools/paintenv/bin/python
    $P art/sky/forge/forge.py gong --light

That one command makes everything: shape, measuring, paint, bones, pack, pictures. The same recipe gives the same shape and paint again, because every seed is fixed.

## A new asset in seven steps

1. Copy a recipe: `made/gong.py` for a thing, `made/husk.py` for a figure. Call it `made/<id>.py`.
2. For a figure, change the skeleton (`SK`) first. The black outline decides half of it. Height is 1, y is up, z is where it looks, x is **its own left**.
3. `forge.py <id> --fast` (under a minute). Look at `clay.jpg`: fine shape above, light shape below, outline on the right. Go on only when the clay is good. Paint does not save a dull shape.
4. Give every part its own name and stuff (`s.solid('belt', 'leather', ...)`). The paint finds parts by those names.
5. Write `paint(B)`: `C = B.base()` paints each stuff, then add what makes this one special, then `return B.lit(C)`. Again with `--from paint` (no new shape needed).
6. Run it without `--fast`. Look at `game.jpg`: the game's own loader and light, near, and the three levels of detail.
7. Good? `--game` writes the pack into `web/sky/assets/beasts`. Then run `node art/sky/files.mjs`, add the creature to `rules/species.js` and give it `web/sky/echo/beasts/<id>.js` (how it moves), as for every other creature.

Work and pictures go to `$FORGE_OUT/<id>` (else the temporary folder). Flags: `--from shape|paint|pack|look`, `--size`, `--samples`, `--turns .35,2.5`, `--light`.

## What is in the box

| file | what for |
|---|---|
| `solid.py` | clay: `ball limb muscle box ring turned prism`, joined with `melt cut keep`, `crust` = a plate that follows the body, `human()` `hand()` `foot()` `skull()`, `noise dents ridge crack curl` for skin and ornament |
| `smithy.py` | pieces: `s.solid` clay to skin, `s.sweep` horn rope strap, `s.cloth` one torn sheet with folds and real cloth simulation, `s.mane` locks, `s.wheel` gong, shield or barrel with round clean faces, `s.library` a changed library part. Then reduces, unwraps and measures |
| `atlas.py` | places on the picture: cuts every piece into few flat parts, gives hidden parts little room, packs tight (xatlas) |
| `coat.py` | paint: everything of `../paint_forge`, plus `B.on(names)`, `B.wear`, `B.hollow`, `B.slope`, `B.lit`, and `cloth gold hair wood` |
| `packer.py` | to `../beasts/kit.py` for bones and three levels of detail |
| `see.cjs` | picture through the unchanged game loader |
| `paint_clay.py` | clay picture and outline |
| `forge.py`, `build.py` | the one command, and the part that runs inside Blender |

**How the fine shape gets into the light one.** Each piece exists twice. The fine copy (0.2 to 0.5 million triangles together) is measured onto the light one: direction of the skin, little hollows, edges, near and far shadow, thickness. `B.lit` puts those bumps into the colour, so the game needs no normal map. Pieces stand apart while they are measured, so no ray hits a neighbour.

## Rules of thumb

- Triangles: enemy 7,000 to 9,000, thing 4,000 to 6,000. `hold=` keeps them at head, hands and rims.
- Cloth: 6 to 8 folds, torn hem, one sheet. The game draws one side. A flat sheet that comes out dark needs `turn=True`.
- `detail=` is only on the fine copy. Use `deep=True` when it must show in the outline.
- `bone=` keeps a hard part (plate, horn, eyes) on one bone. Loose things hang on bones named `x_...`. At most 26 bones.
- Paint at 1024, saved at 512: nothing thinner than 0.7 % of the height survives.
- Crowds: `--light` also writes `<id>_light.pack` (at most 1,800 triangles, small picture). The normal pack already has a middle and a far level inside.
- One heavy run at a time. A full run takes 2 to 3 minutes here.

## A sharp picture, and a far level that holds

Learned on the Gongback, whose first round was blurry close by and broke up far away.

- **Room on the picture** goes to what players see. `atlas.py` measures from 48 sides how visible each part is: an unseen part gets a quarter of the length, a visible one all of it. `dense=1.5` asks for more (face 2 to 3, front of a house 1.6).
- **`same='post'`**: pieces made alike (posts, teeth, spikes, flowers) share one place, so ten cost as much as one. `twin=True` does this for a left and right pair. They get the same paint, so nothing on them may depend on where they stand.
- **`far=` and `middle=`** say what is left of a piece in that level: `()` gone, `True` everything, for `s.sweep` the rows that stay (`far=[0, 3]`), for `s.wheel` the number of sides and which corners. Use it for small loose things (eyes, teeth, discs, ridges): made by itself they turn into shards. Leave big round shapes alone.
- **Hang things from the surface function**, not from guessed numbers, and start them a little inside. In the far level the surface is flatter, so start deeper than looks needed.
- **A thing on a round back** needs a foot: stones or a collar that sinks into both.
- **Joints**: a ball in the colour of the leg, smaller than the leg. A ball of another stuff that sticks out reads as a mistake.
- Fine white or black dots on the skin look sharp on the picture and like polka dots in the game. Thin cracks work better. They also cost kilobytes.

## Surroundings

- `BLENDER`: the program (else `/home/user/tools/blender/blender`, 5.2).
- `FORGE_LIBS`: folders with scipy and PIL for Blender's Python (found by itself from the Python you start with).
- `xatlas` (MIT, `pip install xatlas` in the same Python): cuts and packs the picture. Without it Blender does that, and the picture is fuller of holes and so less sharp.
- `FORGE_PARTS`: the private parts library, made by `../forge_parts.py` from private originals. It stays **outside** the project, like the originals of `empress.py`. Never commit it. Without it `husk` makes its second horn itself, and `gong` never needs it.
- `NODE_PATH`: where playwright is, for the pictures.

## Sources

Everything in `made/gong.py` is our own shape. The paint reads two scans that are already in `../paint_forge/scans`: `rust.jpg` (ambientCG Rust004) and `leather.jpg` (ambientCG Leather026), both CC0.
Anything else from outside: CC0 only, and write source and licence here.

## Lessons from the Mooguard

- `like={'over': 'skirt'}` in `PACK`: a layer that lies on a cloth (an apron, a branch on a skirt) takes the bones of that cloth there, so the lower one does not push through it when a knee bends.
- `along={'fall': [('head', .85), ('x_hair1', .775)]}`: down a long piece (a veil, a plait) these bones take over at these heights. `only={'skirt': ['hips', 'hl', 'hr']}`: other bones have no say in a piece, so a hand that hangs beside a skirt does not pull it along. `s.cloth(..., holes=f(u, v))`: a torn cloth, no triangles where the function says so.
- `small=dict(near=.., far=..)` in `PACK` changes the light pack only: the crowd size of a figure with many loose pieces needs about 2,900 triangles, at 1,800 it loses its clothes.
- A blade is drawn by hand (`cleaver()` in `mooguard.py`): the reducer eats a flat shape. The face must be one true plane with corners of its own, or it shades with a fold.
- A regular pattern in the paint (a sine for grinding lines) looks like a fault of the shadow on a phone. Use noise.
- `hold=` keeps flat pieces (blade, apron) in the far levels.
- An angry face is made of three things: a brow in real clay that cuts off the inner top of the eye, an eye half as high as you think, and mouth corners that hang. Corners pulled up over a round row of teeth smile, whatever the brow does.
- `B.glow` on the eyes and a thin rim under them is what survives at phone size. Black nostrils that are too large read there as a second pair of eyes.
- A strap must take its direction from the skin below it (`strip(..., skin=)`), not from the plane it goes round in, or one edge stands off the body.

## Buildings and things that stand still: `scenery.py`

`horngate.py` is the example. A recipe makes every piece (beam, log, horn, bell, boulder) once, and `models()` places the pieces: the pack holds each piece once and a list of placings,
so thirteen models with a light copy fit in 290 kB. `python art/sky/forge/horngate.py --game` is the whole road (about 80 s; `--from paint` and `--from pack` for the later steps).
In the game `web/sky/echo/peak_gate_models.js` puts them together. Paint real ember no paler than `#ffa634`: by its colour the shader knows what shines at night.

## Known limits

- Without the Blender program the `bpy` package of pip does the same work: a small script that runs `build.py` with it, given as `BLENDER`.
- `human()` and `skull()` are a start, not a finished figure. The face is a plain mask: every new figure needs its own head work.
- The far level of a figure with many loose pieces does not go as low as asked (the husk stops near 2,150 triangles, asked 1,300), unless the recipe says with `far=` what may go.
- Bumps are painted for light from above and its right. They do not change when the body turns.
- The cloth is drawn from one side, so its back shows as a dark shape. A creature's own `.js` can ask for both sides (`both: true`).

## The herd
`herd.py` makes the other ranks of the Horned Kingdom out of the Mooguard: it bends the whole body (lean, broad, tall) with its bones, takes pieces away, puts armour and a weapon on, and dyes the hide. So all of them use the clips of the Mooguard. A rank is a few lines: `hornlance.py`, `ironyoke.py`, `horncaptain.py`. The shape keeps the names of cloth: after a change of a stuff name build from the shape again, not from the paint.

`herd_folk.py` makes the peaceful ones on the same body: round dark eyes, no frown, a closed mouth, a shirt with sleeves, a gown, an apron, a scarf (`hornsmith.py`, `horncook.py`). The skin below the clothes gets the colour of the clothes (`under`), so nothing shows through in the far forms.
