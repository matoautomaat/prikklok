#!/bin/bash
# worker: takes the scripts of q<n> one after another, each one its own turn in the queue
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_check; export NODE_PATH=$(npm root -g); export MAX=56000
while [ ! -f stop ]; do f=$(ls q$1/*.js 2>/dev/null | head -1); if [ -z "$f" ]; then sleep 1; continue; fi; n=$(basename $f .js); mv $f done/$n.js; bash $S/slot_low.sh node do.cjs $1 done/$n.js > log/$n.tmp 2>&1; mv log/$n.tmp log/$n.log; done
