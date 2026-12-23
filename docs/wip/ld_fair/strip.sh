#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; NODE_PATH=/opt/node22/lib/node_modules PORT=8147 bash $S/slot_low.sh timeout 170 node $S/ld_fair/strip.cjs "$1" "$2" "$3" ${4:-390} ${5:-844} && $S/blend/bin/python $S/ld_fair/sheet.py $2 ${PER:-5}
