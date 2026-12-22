#!/bin/bash
# run.sh "<query>" "a.png,b.png" "<js @@ js>" [w h]
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/rb_house; curl -s -o /dev/null http://127.0.0.1:8131/sky/play.html || (cd /home/user/prikklok/web && (setsid python3 -m http.server 8131 >/dev/null 2>&1 &) ; sleep 1)
PORT=8131 WAIT=${WAIT:-500} timeout 200 bash $S/slot.sh node shot.cjs "$1" "$2" "$3" ${4:-900} ${5:-600} 2>&1 | tail -${TAILN:-8}
