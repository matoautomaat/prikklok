#!/bin/bash
# ./shot.sh "place=fair&hour=0.72" a.png "js" [w h]
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-lands
PORT=8147 NODE_PATH=/opt/node22/lib/node_modules bash $S/slot_low.sh timeout 120 node $S/ld_fair/shot.cjs "$@"
