# XIN, round two: his face and his body again, from the official sheet

Rules: no paid services at all (the owner said so). Nobody commits; a script saves. The sheet is only looked at: never in the project, never a texture.

## The chain (work folder w/, sources in art/sky/people_parts/xin_*.py)
`bash all.sh` = everything. One step: `LIGHT=1 bash run.sh <step> [args]`. Short way round with new pictures: `bash re.sh <name> [body]`.
xin_face (face sheet, 8 moods) > xin_body parts light maps > xin_paint bake > xin_skin (assets/xin.pack) > xin_paint out (assets/people/xin_*.webp, face_xin.webp) ; xin_moves (assets/people/xin_moves.pack: stand, wait with arms folded, walk)
- xin_head.py is new: head, ears and hair cut from the raw shape as fine as it is; face() = a star-shaped even mesh (1700 triangles), strands() = the loose hairs, ear_picture() = drawing of the ear.
- xin_skin.py BIG = how much larger the head is set on the shoulders (1.065). If it changes: EYE.xin in people.js = 1.262 + 0.124 * BIG.
- people.js: SWAP coal / tress / calm = warm black, soft hair light, even light on the face; OWNMOVES = his own moves.

## Looking
`bash side.sh <name>` beside the drawing, `bash st.sh <name>` with Lan and Bo, `bash mv.sh <name>` the moves (pictures in p/). Stage server port 8158, game server 8157 (`python3 -m http.server` in web/).
`node game.cjs moves|menu`, `node menu.cjs <name> "xin,0/bo,0"` = the real game (pictures in g/).
