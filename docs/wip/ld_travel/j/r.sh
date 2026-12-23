#!/bin/bash
# r.sh <browser> <script.js> : one script of the game through the queue
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g); cd $S/ld_travel/j; MAX=${MAX:-57000} timeout -k 2 ${LIM:-300} bash $S/slot_low.sh timeout -k 2 $(( ${MAX:-57000}/1000 + 3 )) node do.cjs "$1" "$2"
