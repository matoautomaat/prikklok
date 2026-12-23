#!/bin/bash
# bash look.sh NAME "query" "js for picture 1@@js for picture 2..." [w h]    -> shots/NAME.png (one sheet of all pictures), printed: what the js returned
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_castle; N=$1; n=$(python3 -I -c "import sys;print(len(sys.argv[1].split('@@')))" "$3"); L=$(for i in $(seq 1 $n); do printf "$N.$i.png,"; done); L=${L%,}
PORT=8461 WAIT=${WAIT:-700} bash $S/slot_low.sh timeout 100 node shot.cjs "$2" "$L" "$3" ${4:-390} ${5:-844} 2>&1 | cut -c1-600 | tail -25
$S/blend/bin/python -I - $N $n <<'P'
import sys, glob
from PIL import Image
n=int(sys.argv[2]); ims=[Image.open(f'shots/{sys.argv[1]}.{i+1}.png').convert('RGB') for i in range(n)]
h=520 if ims[0].height>ims[0].width else 300; ims=[i.resize((int(i.width*h/i.height),h)) for i in ims]; cols=max(1,min(n, 1000//ims[0].width)); rows=-(-n//cols); W=ims[0].width
o=Image.new('RGB',(cols*W,rows*h)); [o.paste(im,((k%cols)*W,(k//cols)*h)) for k,im in enumerate(ims)]; o.save(f'shots/{sys.argv[1]}.png')
P
