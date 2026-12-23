#!/bin/bash
# job.sh <id> : the pack, the look sheet and the pictures in one turn of the queue; stops when the pack failed
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/gi_high; export EI_RAW=$S/gi_high/raw EI_OUT=$S/gi_high/out PYTHONWARNINGS=ignore
if [ -z "$SKIP" ]; then timeout 150 $S/blend/bin/python run.py $1 look > out/$1.log 2>&1 || { tail -5 out/$1.log | cut -c1-400; exit 1; }; grep -v '^  F' out/$1.log | tail -5 | cut -c1-300; timeout 100 $S/blend/bin/python run.py $1 2>&1 | tail -3 | cut -c1-300; fi
[ -n "$A" ] && timeout 115 node see.cjs $1 storm $1_a "$A" ${C:-6} ${K:-0.5}
[ -n "$B" ] && timeout 115 node see.cjs $1 cave $1_b "$B" ${C:-6} ${K:-0.5}
