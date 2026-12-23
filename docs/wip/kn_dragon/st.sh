#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; curl -s -o /dev/null http://127.0.0.1:8472/etc/hostname || (cd / && nohup python3 -m http.server 8472 --bind 127.0.0.1 >/dev/null 2>&1 &) ; sleep 0.4
NODE_PATH=$(npm root -g) bash $S/slot_low.sh timeout ${LIM:-120} node $S/kn_dragon/st.cjs "$@"
