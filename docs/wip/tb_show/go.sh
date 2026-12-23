#!/bin/bash
# go.sh name "hour=0.4" mine foe level times [choices...]  : meet somebody in the field and film it, then a sheet
cd /tmp/claude-0/s/315604982439/scratchpad/tb_show; n=$1; q=$2; a=$3; b=$4; l=$5; t=$6; shift 6
js="const SP='$a', FOE='$b', LV=$l, ZONE='${ZONE:-}', LVME=${ME:-0}, WALK=${WALK:-0}; $(cat real.js)"
rm -f shots/${n}_[0-9][0-9].png; bash ../slot.sh node film.cjs "$q" $n "$js" "$t" "$@" 2>&1 | tail -40; bash sheet.sh $n ${COLS:-6} ${WIDE:-150}
