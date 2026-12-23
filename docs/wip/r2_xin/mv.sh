#!/bin/bash
# mv.sh <name>: how he stands and walks, five on a row, seen from the front and from the side
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g)
R() { local s=""; for i in "idle,2" "idle_look,.45" "idle_look,2.4" "idle_look,4.2" "walk,.1" "walk,.42"; do k=${i%,*}; t=${i#*,}; s="$s{who:'xin',x:$x,yaw:$1,extra:{anim:'$k'},rate:.0001,t:$t-1},"; x=$(python3 -c "print($x+.95)"); done; echo "[$s],{at:[0,.82,0],from:[0,1.2,7.6],fov:14.5}"; }
x=-2.4; a=$(R 0); x=-2.4; b=$(R 1.2); x=-2.4; c=$(R -.8)
bash ../slot.sh node stage.cjs p/$1_f.png,p/$1_s.png,p/$1_t.png "$a@@$b@@$c" 1500 500 | grep -v tri
