#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g); cd $S/kn_wardrobe
bash $S/slot_low.sh timeout ${2:-280} node game.cjs $1 > $1.log 2>&1; echo "exit $?" >> $1.log
