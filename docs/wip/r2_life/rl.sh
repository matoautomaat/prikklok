# in the background: rl.sh jobs.js "<query>" [w h]  -> log in jobs.js.log
cd /tmp/claude-0/s/315604982439/scratchpad/r2_life
timeout 400 bash ../slot.sh node real.cjs "$2" $1 ${3:-300} ${4:-420} > $1.log 2>&1; echo "end $?" >> $1.log
