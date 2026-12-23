#!/bin/bash
# st.sh jobs.json : through the queue; the list is read when it is our turn
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g); cd $S/kn_wardrobe
bash $S/slot_low.sh timeout 280 node studio.cjs $1 > $1.log 2>&1; echo "exit $?" >> $1.log
