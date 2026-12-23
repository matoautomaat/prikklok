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
