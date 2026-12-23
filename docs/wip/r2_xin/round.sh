#!/bin/bash
# round.sh <name> <hour> <places...>: Xin at every place of the restaurant, as the player sees him, one page; g/<name>.jpg
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g); n=$1; h=$2; shift 2; js=""; for p in "$@"; do js="$js@@{const q=g.resto.where('$p');g.set(q.x,q.y,q.z,q.yaw)}; await nap(2600); const r=g.w.renderer.info.render; return '$p '+r.calls+' '+r.triangles+' '+JSON.stringify([me.isFar, +me.root.position.y.toFixed(2)])"; done
timeout 280 bash ../slot.sh node real.cjs $n "at=${1}&hour=$h&who=xin" "${js:2}" 390 844
../blend/bin/python -c "
from PIL import Image; import glob; n='$n'; k=$#; w=min(k,5); o=Image.new('RGB',(w*180,(k+w-1)//w*390)); 
for i in range(k): a=Image.open(f'g/{n}_{i}.png').convert('RGB').resize((180,390),3); o.paste(a,(i%w*180,i//w*390))
o.save(f'g/{n}.jpg',quality=92)"
