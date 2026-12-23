#!/bin/bash
# all.sh <id>: pack + the pictures in the light of the game, in one go
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_fire/raw EI_OUT=$S/kn_fire/out
timeout 280 $S/blend/bin/python $1.py; cd $S/kn_fire; timeout 100 node sheet.cjs $1; timeout 100 node sheet.cjs $1 plain morning near; [ $1 = snippo ] && P=8461 || P=8462; echo PACKED; timeout 250 node game.cjs $1 0.4 $P; echo READY
