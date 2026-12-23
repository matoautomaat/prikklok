# HEAD + BODY = PEOPLE (from 03:25): heads and bodies of all 22 in one hand
hair_volume.py (new, started by HEAD 00:35) = hair as one closed body (distances, skin, made simple). head_hair.py is being rewritten to use it (class Vol instead of Hair).
Look: `cd r2_head; python see.py out.jpg g02 g15` (soft renderer, no browser), `python game.py out.jpg g02 ...` (light of the game, needs a server on 8151).
Old copies of everything: r2_head/old (state 00:33).

## State 03:56 (PEOPLE = body + head in one hand)
Done: hair of all 22 is one closed volume (crowd_parts/hair_volume.py, hairdos in head_hair.py), rounder skull, hijab free of the face, S-shaped curls, bigger mouths. Bodies: sloping shoulders, smaller sleeve heads, narrower sleeves, waist, bigger hands, whole back of the waistcoat of s5, wider darker trousers g16, scarf end g14.
Seated: cloth.w_skirt lays the front of a skirt or coat on the thighs; hem above .48 also lays the back on the seat. cloth.both() shows the inside of a wide hem or sleeve.
Heads are kept in <tmp>/crowd_heads by a hash of code and numbers: a second build takes about 1 minute, a first one 4. Do NOT edit head files while crowd.py runs.
Hairdos: edit r2_head/new_do.py or new_hijab.py, then run r2_head/mk.py (writes head_hair.py). patch*.py and pb*.py are one-time edits, never again.
Look in the game: r2_head/rl.sh p1.js "at=resto&hour=0.4" 280 380 -> shots/*.jpg (server on 8151 over prikklok-r2/web), grid.py puts them in one sheet.
Next: contact sheet of 22, five least like the drawing.

## State 04:23: finished round (pack 517 kB, pictures 280 / 145 kB, near person 2 730 .. 3 570 triangles, light 640 .. 920)
Also done: normals of cloth that is seen from both sides (grey patches on aprons and skirts are gone), no neighbour line in the front of skirts, dress g02 deeper red and slimmer, jeans g18 darker, scarf end g14, curls g13 fuller, fringe g08 swept.
Left: the light heads of g07 and g19 and the light bodies are a little over 330 / 470 (all people together stay far below 34k: only four near). Tights of g17 stay (drawing has bare legs).
Server for looking: `cd /home/user/prikklok-r2/web && python3 -m http.server 8467`, then r2_head/rl.sh.
