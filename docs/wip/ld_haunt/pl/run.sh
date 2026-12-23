#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_haunt/pl; export NODE_PATH=$(npm root -g) MAX=${MAX:-56000}
bash $S/slot_low.sh node do.cjs 1 q/$1.js > log/$1.log 2>&1; cat log/$1.log
