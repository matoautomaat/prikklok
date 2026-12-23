#!/bin/bash
# look.sh name width "query" "js@@js@@..."  : pictures n1..nk joined in one row
S=/tmp/claude-0/s/315604982439/scratchpad; n=$(echo "$4" | awk -F'@@' '{print NF}'); f=$(for i in $(seq 1 $n); do echo -n "$1_$i.png "; done); WAIT=${WAIT:-700} timeout 300 $S/ld_fair/shot.sh "$3" "$(echo $f | tr ' ' ',')" "$4" ${W:-390} ${H:-844}; $S/blend/bin/python $S/ld_fair/join.py $1.jpg $2 $f
