#!/bin/bash
# go.sh j1 j2 ... : several picture jobs in one place in the queue, one after the other
cd /tmp/claude-0/s/315604982439/scratchpad/ld_folk; for j in "$@"; do timeout 75 node shoot.cjs $j.js > $j.log 2>&1; done; echo klaar >> ${1}.log
