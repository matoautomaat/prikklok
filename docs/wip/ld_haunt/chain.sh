#!/bin/bash
cd /tmp/claude-0/s/315604982439/scratchpad/ld_haunt; until grep -q ^all shots/bake.log; do sleep 1; done
(COLS=5 CW=180 LIM=200 bash r.sh f.jpg @walk2.txt > shots/f.jpg.log 2>&1) & (COLS=7 CW=170 LIM=200 bash r.sh g.jpg @strips6.txt > shots/g.jpg.log 2>&1) & wait
