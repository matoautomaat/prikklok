#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_check; export NODE_PATH=$(npm root -g)
while [ ! -f stop ]; do if ls q$1/*.js >/dev/null 2>&1; then bash $S/slot_low.sh bash batch.sh $1; else sleep 1; fi; done
