#!/bin/bash
# go.sh <name> [body]: after a change of hair, face or colours (body: also his body, slow); then pictures beside the drawing, p/<name>_side.jpg and p/<name>_z.jpg. PALS=0,1.. which colours
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export LIGHT=1; { [ "$NOFACE" ] || bash run.sh xin_face; if [ "$2" ]; then bash run.sh xin_body parts light maps && bash run.sh xin_paint bake; else bash run.sh xin_body hair; fi && bash run.sh xin_skin && bash run.sh xin_paint out ${PALS:-0}; } > re.log 2>&1 || { tail -5 re.log; exit 1; }; grep -E "hair|KB" re.log | tail -5; date
bash side.sh $1 | grep -v KHR
../blend/bin/python -c "
from PIL import Image; n='$1'; O=lambda k,b,s: Image.open(f'p/{n}_{k}.png').convert('RGB').crop(b).resize(s,3); o=Image.new('RGB',(900,840)); o.paste(O('P',(120,60,600,480),(480,420)),(0,0)); o.paste(O('2',(150,60,650,560),(420,420)),(480,0)); o.paste(O('0',(130,60,630,560),(420,420)),(30,420)); o.paste(O('3',(130,60,630,560),(420,420)),(480,420)); o.save(f'p/{n}_z.jpg',quality=92)"; date
