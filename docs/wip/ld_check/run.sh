#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g); timeout 100 bash $S/slot_low.sh node $S/ld_check/do.cjs "$@"
