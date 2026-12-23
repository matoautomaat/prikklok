#!/bin/bash
# side.sh <name> : the game's look beside the drawing: the portrait and the sheet, same angle and size, into p/<name>_side.jpg
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g)
sh() { echo "[{who:'xin',yaw:$1}],{at:[0,1.40,0],from:[0,1.42,2.2],fov:13}"; }
bash ../slot.sh node stage.cjs p/$1_P.png,p/$1_0.png,p/$1_1.png,p/$1_2.png,p/$1_3.png "$(sh -.24)@@$(sh 0)@@$(sh .785)@@$(sh 1.571)@@$(sh 3.1416)" 760 760 | grep -v tri
../blend/bin/python - "$1" <<'P'
import sys; from PIL import Image; n=sys.argv[1]; R='../cast/C01_xin/'; W=lambda k: Image.open(f'p/{n}_{k}.png').convert('RGB'); a=Image.open(R+'portrait.png').convert('RGB'); f=760/803; a=a.resize((round(a.width*f),760),3).rotate(0)
o=Image.new('RGB',(a.width+760,760+380),'white'); o.paste(a,(0,0)); o.paste(W('P'),(a.width,0)); x=0
for k,v in (('0','000'),('1','045'),('2','090'),('3','180')):
    i=Image.open(R+v+'.png').convert('RGB').crop((40,40,201,201)).resize((186,186),3); o.paste(i,(x,860)); o.paste(W(k).resize((186,186),3),(x+186,860)); x+=372
o.save(f'p/{n}_side.jpg',quality=93)
P
