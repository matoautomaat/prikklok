#!/bin/bash
cd /home/user/prikklok-lands; L=/tmp/claude-0/s/315604982439/scratchpad/ld_haunt/shots/bake.log; : > $L; setsid nohup bash -c "bash /tmp/claude-0/s/315604982439/scratchpad/slot_low.sh /tmp/claude-0/s/315604982439/scratchpad/blend/bin/python art/sky/haunt.py $1 > $L 2>&1; echo all >> $L" > /dev/null 2>&1 < /dev/null &
