# pictures in the real game: game.sh "<query>" a.jpg,b.jpg "<js>@@<js>" [w h]
cd /tmp/claude-0/s/315604982439/scratchpad/r2_life
timeout 118 env PORT=8137 DPR=${DPR:-1} TIER=${TIER:-medium} bash ../slot.sh node game.cjs "$1" "$2" "$3" ${4:-390} ${5:-844} 2>&1 | grep -v "KHR_parallel" | tail -14 | cut -c1-600
