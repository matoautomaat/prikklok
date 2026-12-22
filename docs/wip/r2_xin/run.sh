#!/bin/bash
# run.sh <step> [args]: one step of Xin in the work folder. LIGHT=1: a few seconds only, not through the doors
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/r2_xin/w; P=/home/user/prikklok-r2/art/sky/people_parts; f=$1; shift; export OMP_NUM_THREADS=2 PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=$P
if [ "$LIGHT" ]; then exec $S/blend/bin/python $P/$f.py "$@"; fi; exec bash $S/slot.sh $S/blend/bin/python $P/$f.py "$@"
