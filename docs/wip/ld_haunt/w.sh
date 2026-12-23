#!/bin/bash
cd /tmp/claude-0/s/315604982439/scratchpad/ld_haunt; L=shots/$1.log; for i in $(seq 1 52); do sleep 2; grep -q "^all\|FAIL\|Kill" $L && break; done; cut -c1-${CUT:-700} $L; date -u +%H:%M:%S
