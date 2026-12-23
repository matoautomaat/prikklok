#!/bin/bash
# st.sh <name> : trio in the stage + his head from the front, 25 degrees and the side, into p/<name>_*.png
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; mkdir -p p; export NODE_PATH=$(npm root -g)
bash ../slot.sh node stage.cjs p/$1_a.png,p/$1_b.png,p/$1_c.png,p/$1_d.png,p/$1_e.png "[{who:'lan',x:-.75},{who:'xin'},{who:'bo',x:.75}],{at:[0,.85,0],from:[0,1.25,4.6],fov:24}@@[{who:'xin'}],{at:[0,1.36,0],from:[0,1.42,1.5],fov:24}@@[{who:'xin',yaw:-.45}],{at:[0,1.36,0],from:[0,1.42,1.5],fov:24}@@[{who:'xin',yaw:1.5}],{at:[0,1.36,0],from:[0,1.42,1.5],fov:24}@@[{who:'xin',yaw:3.14}],{at:[0,.85,0],from:[0,1.25,4.6],fov:24}" 760 760
$( dirname $0 )/../blend/bin/python - "$1" <<'P'
import sys; from PIL import Image; n=sys.argv[1]; L=[Image.open(f'p/{n}_{k}.png').convert('RGB') for k in 'abcde']; o=Image.new('RGB',(760*5//2*1,380)); [o.paste(i.resize((380,380),3),(k*380,0)) for k,i in enumerate(L)]; o.save(f'p/{n}.jpg',quality=92)
P
