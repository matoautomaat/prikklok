#!/bin/bash
# open.sh "query" : opens the browser through the queue; the browser itself stays (idle, clock stopped)
D=$(dirname "$0"); export NODE_PATH=$(npm root -g); [ -f $D/pid ] && kill $(cat $D/pid) 2>/dev/null; sleep 1; rm -f $D/live9671.ok $D/live9671.log $D/live.ok $D/live.log
bash $D/../slot_low.sh bash -c "cd $D; CDP=9671 nohup node first.cjs '$1' > open.log 2>&1 9>&- & echo \$! > $D/pid; for i in \$(seq 1 100); do [ -f $D/live9671.ok ] && break; sleep 1; done; cat $D/open.log; tail -5 $D/live9671.log"
