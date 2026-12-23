#!/bin/bash
# what has to be done while I have the door: new models when castle.py is newer than the pack, then the next list of pictures in runs/ (NAME.js: snippets split by @@; first line "// w h query")
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_castle; A=/home/user/prikklok-lands; exec 8>.work; flock 8
if [ $A/art/sky/castle.py -nt $A/web/sky/assets/castle.pack ]; then (cd $A/art/sky; timeout 110 $S/blend/bin/python castle.py $S/ld_castle/tex/castle.pack > $S/ld_castle/pack.log 2>&1 && cp $S/ld_castle/tex/castle.pack $A/web/sky/assets/castle.pack; tail -1 $S/ld_castle/pack.log; date); fi
flock -u 8; f=$(ls runs/*.js 2>/dev/null | head -1); [ -z "$f" ] && exit; N=$(basename $f .js); mv $f runs/done_$N; read -r _ w h q < runs/done_$N; js=$(tail -n +2 runs/done_$N); n=$(python3 -I -c "import sys;print(len(sys.argv[1].split('@@')))" "$js"); L=$(for i in $(seq 1 $n); do printf "$N.$i.png,"; done)
PORT=8463 WAIT=${WAIT:-600} timeout 230 node shot.cjs "$q" "${L%,}" "$js" $w $h 2>&1 | cut -c1-700 | tail -30 > shots/$N.log; date >> shots/$N.log
$S/blend/bin/python -I - $N $n <<'P'
import sys, os
from PIL import Image
n=int(sys.argv[2]); ims=[Image.open(f'shots/{sys.argv[1]}.{i+1}.png').convert('RGB') for i in range(n) if os.path.exists(f'shots/{sys.argv[1]}.{i+1}.png')]
h=520 if ims[0].height>ims[0].width else 300; ims=[i.resize((int(i.width*h/i.height),h)) for i in ims]; cols=max(1,min(len(ims), 1000//ims[0].width)); rows=-(-len(ims)//cols); W=ims[0].width
o=Image.new('RGB',(cols*W,rows*h)); [o.paste(im,((k%cols)*W,(k//cols)*h)) for k,im in enumerate(ims)]; o.save(f'shots/{sys.argv[1]}.png')
P
