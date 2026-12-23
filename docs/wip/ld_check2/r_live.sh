#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; export NODE_PATH=$(npm root -g); cd $S/ld_check2; M=${MAX:-57000}; MAX=$M timeout -k 2 ${LIM:-400} bash $S/slot_low.sh timeout -k 2 $((M/1000+3)) node do_live.cjs 1 "$1" 2>&1 | tee -a log/all.log
