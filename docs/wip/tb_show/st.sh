#!/bin/bash
# st.sh name x,y,z,yaw 'mine' 'theirs' times [js at j0 ...] : a fight of my own in the open browser, then a sheet. SEED, F0 (js object), COLS, WIDE
cd /tmp/claude-0/s/315604982439/scratchpad/tb_show; n=$1; IFS=, read x y z a <<< "$2"; m=$3; t=$4; q=$5; shift 5
js="const X0=$x,Y0=$y,Z0=$z,YAW=$a,MINE=$m,THEIRS=$t,SEED=${SEED:-3},F0=${F0:-{\}}; $(cat stage.js)"
bash ../slot.sh node act.cjs $n "$js" "$q" "$@" 2>&1 | tail -30; bash sheet.sh $n ${COLS:-6} ${WIDE:-150} >/dev/null; tail -n 3 live.log | grep -v '"De wolken' | cut -c1-600
