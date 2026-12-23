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
03:35 new hair in the game, hairline without teeth, ear drawn by hand. Next: look at it in the real game (day, evening, inside), six colours, tests, then walk through the restaurant for PLACE.
