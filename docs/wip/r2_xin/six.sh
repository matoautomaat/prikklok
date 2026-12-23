#!/bin/bash
# six.sh <name>: his six colours on a row
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g); s=""; for i in 0 1 2 3 4 5; do s="$s{who:'xin',palette:$i,umbrella:$i,x:$(python3 -c "print(-2.4+.95*$i)"),yaw:-.15},"; done
bash ../slot.sh node stage.cjs p/$1.png "[$s],{at:[0,.82,0],from:[0,1.2,7.6],fov:14.5}" 1500 500 | grep -v tri
