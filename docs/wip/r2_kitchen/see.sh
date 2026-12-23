#!/bin/bash
# see.sh out.png hour "x,z,yaw,pitch;..." : several places (site metres, yaw = where the lens looks) in one run -> shots/<out>_1.png ...
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/r2_kitchen; IFS=';' read -ra P <<< "$3"; O=""; J=""; i=0
for p in "${P[@]}"; do IFS=',' read -r x z yaw pitch <<< "$p"; i=$((i+1)); [ $i -gt 1 ] && O="$O," && J="$J@@"; O="$O$1_$i.png"; J="$J await put($x,$z,$yaw,$pitch); return info();"; done
PORT=8145 DPR=${DPR:-1} WAIT=${WAIT:-900} PRE="${PRE:-}" timeout 100 bash $S/slot.sh node see.cjs "at=kitchen&hour=$2" "$O" "$J" ${W:-390} ${H:-844}
