#!/bin/bash
# shot.sh "place=castle&hour=0.4" a.png[,b.png] "js @@ js" [w h]   a picture of the real game, in the queue
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g) PORT=${PORT:-8461}; cd $S/ld_travel; exec bash $S/slot_low.sh node shot.cjs "$@"
