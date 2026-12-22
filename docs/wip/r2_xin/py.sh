#!/bin/bash
# py.sh <script in t/> [args]: a small script of mine in the work folder, not through the doors
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/r2_xin/w; export OMP_NUM_THREADS=2 PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/home/user/prikklok-r2/art/sky/people_parts:$S/r2_xin/t; exec $S/blend/bin/python $S/r2_xin/t/"$@"
