cd /tmp/claude-0/s/315604982439/scratchpad/r2_head
env PORT=8467 DPR=${DPR:-1} bash ../slot.sh timeout ${T:-140} node real.cjs "$2" $1 ${3:-300} ${4:-420} 2>&1 | grep -v KHR | cut -c1-500
echo "end $1"
