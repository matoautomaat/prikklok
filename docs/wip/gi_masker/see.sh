#!/bin/bash
P=/home/user/prikklok-giants/art/sky/people_parts; cd /tmp/claude-0/s/315604982439/scratchpad/gi_masker/w; PYTHONPATH=$P:$P/..:$P/../crowd_parts OMP_NUM_THREADS=2 nice -n 8 ../../blend/bin/python ${S:-see}.py "$@"
