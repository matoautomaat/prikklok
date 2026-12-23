#!/bin/bash
# b.sh <id> look [a|b]  |  b.sh <id>
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_fire/raw EI_OUT=$S/kn_fire/out; id=$1; shift
exec bash $S/slot_low.sh timeout 280 $S/blend/bin/python $id.py "$@"
