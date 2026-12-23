# flare.sh <tag>: 5 pictures of front and 5 of bar; prints how many pixels of each are blown out to white
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S; o=; j=; for p in front bar; do for i in 1 2 3 4 5; do o+="${o:+,}in_fl_$1_$p$i.png"; w=900; [ $i = 1 ] && w=1800; j+="${j:+@@}const h=g.resto.where('$p'); if($i===1) g.set(h.x,h.y,h.z,h.yaw||0); await nap($w); return 0"; done; done
PORT=8131 timeout 118 bash slot.sh node rb_place/shot.cjs "at=bar&hour=0.4" "$o" "$j" 390 844 2>&1 | grep -v "KHR\|^0"
blend/bin/python - $1 <<'P'
import sys,numpy as np; from PIL import Image
for p in ('front','bar'): print(sys.argv[1],p,[int((np.asarray(Image.open(f'/tmp/claude-0/s/315604982439/scratchpad/rb_place/shots/in_fl_{sys.argv[1]}_{p}{i}.png').convert('RGB'))[200:640].min(2)>=250).sum()) for i in range(1,6)])
P
