# pictures in the real game: game.sh "<query>" a.png,b.png "<js>@@<js>" [w h]   (pictures land in rb_crowd/shots)
cd /tmp/claude-0/s/315604982439/scratchpad; o=$(echo "$2" | sed 's#\([^,]*\)#../../rb_crowd/shots/\1#g')
timeout 118 env PORT=8123 DPR=${DPR:-1} TIER=${TIER:-medium} bash slot.sh node rb_crowd/game.cjs "$1" "$o" "$3" ${4:-390} ${5:-844} 2>&1 | grep -v "KHR_parallel" | tail -14 | cut -c1-500
