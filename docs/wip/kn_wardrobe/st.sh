#!/bin/bash
# st.sh name json : through the queue, max 5 min
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g); cd $S/kn_wardrobe
timeout 900 bash $S/slot_low.sh timeout 280 node studio.cjs look/$1.png "$2" > look/$1.log 2>&1; echo "exit $?" >> look/$1.log
