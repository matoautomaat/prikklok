#!/bin/bash
# see.sh out.jpg [lo] : my quick picture of the raw shape (no browser)
P=/home/user/prikklok-kin/art/sky/people_parts; cd /tmp/claude-0/s/315604982439/scratchpad/kn_heroes/w; PYTHONPATH=$P:$P/..:$P/../crowd_parts OMP_NUM_THREADS=2 nice -n 8 ../../blend/bin/python ${S:-see}.py "$@"
