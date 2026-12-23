#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; curl -s -o /dev/null http://127.0.0.1:8471/sky/play.html || (cd /home/user/prikklok-kin/web && nohup python3 -m http.server 8471 >/dev/null 2>&1 &) ; sleep 0.3
NODE_PATH=$(npm root -g) bash $S/slot_low.sh timeout ${LIM:-230} node $S/kn_dragon/dr.cjs "$@"
