#!/bin/bash
# day.sh <name> [at]: the real game, close: at noon, in the evening and at night, then the light version, beside each other in g/<name>.jpg
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g); CAM=$(cat cam.js | tr '\n' ' ')
H() { echo "window.HOUR={phase:'$1',hour:$2,k:.5,weather:'clear'}; g.w.look.time(HOUR,true); await nap(1200)"; }
bash ../slot.sh node real.cjs $1 "at=${2:-lawn}&hour=0.4&who=xin" "$CAM const T=g.w.look.time; g.w.look.time=(s,a)=>T(window.HOUR||s,a); LENS={d:1.5,h:1.45,at:1.34,fov:24,yaw:.35}; $(H noon .4)@@$(H dusk .60)@@$(H dusk .70)@@$(H night .88)@@$(H noon .4); LENS={d:3.4,h:1.3,at:.88,fov:34,yaw:.2}; await nap(600)@@g.w.people.detail(me,true); const d=g.w.people.detail; g.w.people.detail=(c,v)=>d(c,c===me?true:v); LENS.d=4.2; await nap(600)" 480 560
../blend/bin/python -c "
from PIL import Image; n='$1'; o=Image.new('RGB',(960,747)); 
for i in range(6): a=Image.open(f'g/{n}_{i}.png').convert('RGB').resize((320,373),3); o.paste(a,(i%3*320,i//3*373))
o.save(f'g/{n}.jpg',quality=92)"
