#!/bin/bash
# whoever gets a door first: the travel queue if nobody is at it, else the other
cd /tmp/claude-0/s/315604982439/scratchpad/ld_check; t0=$(date +%s)
for n in 1 2; do ls q$n/*.js >/dev/null 2>&1 || continue; exec 8>lock$n; flock -n 8 || continue
 while :; do e=$(( $(date +%s)-t0 )); [ $e -gt 38 ] && exit; f=$(ls q$n/*.js 2>/dev/null | head -1); [ -z "$f" ] && exit; grep -q "open(" $f && [ $e -gt 12 ] && exit; m=$(basename $f .js); mv $f done/$m.js; MAX=$(( (57-e)*1000 )) timeout -k 2 58 node do.cjs $n done/$m.js > log/$m.tmp 2>&1; mv log/$m.tmp log/$m.log; done; done
