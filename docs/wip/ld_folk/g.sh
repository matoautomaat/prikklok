#!/bin/bash
# g.sh place name : pictures of the real game
cd /tmp/claude-0/s/315604982439/scratchpad/ld_folk; MAX=${MAX:-170} timeout 200 node tour.cjs "place=$1&hour=${2:-0.4}" g_$1 g_$1.txt > g_$1.log 2>&1; echo klaar >> g_$1.log
