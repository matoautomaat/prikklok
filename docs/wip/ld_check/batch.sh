#!/bin/bash
# one turn in the queue: as many scripts of q<n> as fit in 55 seconds
cd /tmp/claude-0/s/315604982439/scratchpad/ld_check; t0=$(date +%s)
while :; do e=$(( $(date +%s)-t0 )); [ $e -gt 38 ] && exit; f=$(ls q$1/*.js 2>/dev/null | head -1); [ -z "$f" ] && exit; grep -q "await open(" $f && [ $e -gt 12 ] && exit; n=$(basename $f .js); mv $f done/$n.js; MAX=$(( (57-e)*1000 )) timeout -k 2 58 node do.cjs $1 done/$n.js > log/$n.tmp 2>&1; mv log/$n.tmp log/$n.log; done
