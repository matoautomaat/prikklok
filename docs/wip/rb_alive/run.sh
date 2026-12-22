# run.sh <query> <shots.js> <out>: six views in one sheet
cd /tmp/claude-0/s/315604982439/scratchpad/rb_alive; n=$(($(grep -o '@@' $2 | wc -l)+1)); f=$(for i in $(seq $n); do printf "$3$i.png,"; done); timeout 420 bash ../slot.sh env DPR=${DPR:-1} WAIT=250 node shot.cjs "$1" ${f%,} "$(cat pre.js see.js $2)" > $3.log 2>&1
../blend/bin/python -c "
from PIL import Image
import sys
n=$n; I=[Image.open(f'shots/$3{i}.png').convert('RGB') for i in range(1,n+1)]; w,h=I[0].size; o=Image.new('RGB',(w*3,h*((n+2)//3))); [o.paste(m,((i%3)*w,(i//3)*h)) for i,m in enumerate(I)]; o.save('shots/$3.png')"; tail -$((n+3)) $3.log | cut -c1-420
