#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/r2_kitchen; timeout ${T:-590} bash $S/slot.sh $S/blend/bin/python -W ignore /home/user/prikklok-r2/art/sky/resto_kitchen.py $1 2>&1 | grep -v "^Fra\|^$\|Saved\|Warning" | tail -20
