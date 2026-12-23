#!/bin/bash
# bash p.sh zegella look [a|b]   -> out/<id>_look.jpg ; without look = the pack
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_night/raw EI_OUT=$S/kn_night/out
f=$1; shift; bash $S/slot_low.sh $S/blend/bin/python $f.py "$@" 2>&1 | grep -v "^Info\|^Blender\|^$"
