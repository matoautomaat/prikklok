# XIN, round two: his face and his body again, from the official sheet

Rules: no paid services at all (the owner said so). Nobody commits; a script saves. The sheet is only looked at: never in the project, never a texture.

## The chain (work folder w/, sources in art/sky/people_parts/xin_*.py)
`bash go.sh <name>` = after a change of hair, face or colours (about a minute) + pictures p/<name>_side.jpg (beside the drawing) and p/<name>_z.jpg (four large ones). `bash go.sh <name> body` = also his body (slow). `PALS=0,1,2,3,4,5` = which of the six colours are written (default only 0: write ALL SIX at the end!). `NOFACE=1` skips the face sheet.
xin_face (face sheet, 8 moods) > xin_body parts light maps (or only: hair) > xin_paint bake > xin_skin (assets/xin.pack) > xin_paint out (assets/people/xin_*.webp, face_xin.webp) ; xin_moves (assets/people/xin_moves.pack: stand, wait with arms folded, walk)
- **xin_hair.py is new (03:30): his hair is no longer the raw shape but a close cap + about 58 separate locks from the parting to a thin tip.** Tables MAIN / OVER / UNDER / THIN: one line per lock (tip angle and height, where on the parting it begins, half width, how far it stands off, which painted strip, swing of the tip). The strips are painted in picture(); they lie on the last 7.5 % of the sheet (STRIP), so hair needs no baking. The raw hair only says how large the head of hair is.
- xin_head.py: head and ears from the raw shape; face() = a star-shaped even mesh (1700 triangles), strands() = the loose hairs, ear_picture() = drawing of the ear.
- xin_skin.py BIG = how much larger the head is set on the shoulders (1.065). If it changes: EYE.xin in people.js = 1.262 + 0.124 * BIG.
- people.js: SWAP coal / tress / calm = warm black, soft hair light, even light on the face; OWNMOVES = his own moves.
- old/ = everything as it was before the new hair.

## Looking
`bash side.sh <name>` beside the drawing, `bash st.sh <name>` with Lan and Bo, `bash mv.sh <name>` the moves, `bash six.sh <name>` six colours (pictures in p/). Stage server port 8158 (in stage/), game server 8157 (`python3 -m http.server` in web/).
`node game.cjs moves|menu`, `node menu.cjs <name> "xin,0/bo,0"` = the real game (pictures in g/). NODE_PATH=$(npm root -g), through ../slot.sh.

## State
- 03:35-03:50 DONE: new hair (separate locks, no teeth on the forehead), ear drawn by hand, neck softer, skin keeps its tone in the evening (people.js SWAP.calm / SWAP.coal: sun on his skin half without colour, less red at the border), arms and far face lit like the near face. All six colours, phone sheets and far sheets written.
- Checked in the real game: looks menu (choose, colour, saved after starting again), run, jump, glide, sit, wave, noon / dusk .60 / dusk .70 / night, near and light version, inside (bar, front) and outside (lawn), ten places of the restaurant.
- Tests 04:07, each file apart: world, moves, play, crowd, resto, resto_in, resto_walk, lens, isles: 88 of 88 green. (One run of all files together was stopped by my own time limit.)
- More tools: `bash day.sh <name> [at]` four times of day + light version; `bash trio.sh <name> <at> <hour>` moves from the front; `bash round.sh <name> <hour> <places>` ten places on one sheet; `bash walk.sh <name> <hour> <places>` WALKS from place to place with the real keys (pictures all in g/<name>.jpg).
- 04:10 faults of the restaurant written in r2/REQUESTS_PLACE.md. walk.sh does not work well here: too slow in this browser, it broke off at the kitchen.
- LEFT, small: near by a thin lighter line can show where the cap begins on his forehead; the ear stands a little wide in the light version; in the looks menu he is small (book.js, the same for Lan and Bo); menu.cjs shows an empty plate because its Escape shuts the book again, use real.cjs with g.openBook('me').
- Servers 8157 (game) and 8158 (stage) are stopped.
