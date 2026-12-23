#!/bin/bash
# posed.sh out.jpg "[figures]" yaws size midy cols W H [palette]
cd /tmp/claude-0/s/315604982439/scratchpad/kn_heroes; nice -n 8 node dump.mjs w/d_$$.bin "$2" || exit 1; cd w; OMP_NUM_THREADS=2 nice -n 8 ../../blend/bin/python posed.py d_$$.bin ../p/$1 $3 $4 $5 $6 $7 $8 $9; rm d_$$.bin
