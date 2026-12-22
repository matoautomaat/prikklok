# XIN: notes (keep current)
- people.js: PEOPLE.xin, APART (own pack, fetched when worn), BODY/BACK/STICKS/EYE/SWING.xin. profile.js, echo/book.js: 'xin' allowed and shown. Asked PLACE for texts.js + sky.css (.sky-two three wide).
- Shape chain (work folder w/): `bash run.sh xin_face` -> face_xin.png | `xin_raw <raw.glb> [turns]` -> classes | `xin_body [parts light maps]` | `xin_paint bake|look [p]|out [p,p]` -> assets/people/xin_*.webp | `xin_skin` -> assets/xin.pack
- Own stage: server 8138 (stage/), `NODE_PATH=$(npm root -g) bash ../slot.sh node stage.cjs out.png "[{who:'xin',clip:'wave'}],{from:[0,1.2,4]}" [w h]` ~70 s
- 22:55 FIRST VERSION RUNS in the engine next to Lan and Bo (from the old raw shape: poor hair and neck).
- Higgsfield: tripo aff29462 failed (not charged: balance unchanged). Now hunyuan3d_v3 857c35d6-ee8e-427c-af20-c648d4b432c7 (15 credits)
- 22:57 also hyper3d_rodin_v2_5 a2f4a35c-8da6-48f9-aa85-b560e6b94632 (12.5 credits); together at most 27.5 of 40
- 23:05 rodin result: raw/rodin.glb
- 23:08 RODIN RESULT IS VERY GOOD (raw/rodin.glb, 500k triangles, sharp hair and clothes): this is the shape we use. Bracelets on both wrists in the raw: smoothed away, own ring on his right wrist as in the drawing
- 23:20 shape from rodin in the chain: 14 522 triangles near, 2 534 far, xin.pack 224 kB; next: paint, game pictures
