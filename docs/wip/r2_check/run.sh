# run.sh tag query js [w h]
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/r2_check; n=$(echo "$3" | awk -F'@@' '{n+=NF-1} END{print n+1}'); O=""; for i in $(seq 0 $((n-1))); do O="$O$1_$i.png,"; done; rm -f shots/$1_*.png
PORT=8191 DPR=${DPR:-1} WAIT=${WAIT:-250} bash $S/slot.sh timeout ${TO:-280} node shot.cjs "$2" "${O%,}" "$3" ${4:-390} ${5:-844} > $1.txt 2>&1
$S/blend/bin/python sheet.py shots/$1.jpg ${COLS:-5} ${CW:-300} $(ls -v shots/$1_*.png) >> $1.txt 2>&1; echo done >> $1.txt
