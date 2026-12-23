#!/bin/bash
# run.sh <script of people_parts without .py> [arguments]   in the work folder w/
P=/home/user/prikklok-giants/art/sky/people_parts; cd /tmp/claude-0/s/315604982439/scratchpad/gi_masker/w; PYTHONPATH=$P:$P/..:$P/../crowd_parts OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2 nice -n 8 /tmp/claude-0/s/315604982439/scratchpad/blend/bin/python $P/$1.py "${@:2}"
