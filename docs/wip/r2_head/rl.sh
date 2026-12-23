cd /tmp/claude-0/s/315604982439/scratchpad/r2_head
timeout ${T:-110} env PORT=8151 DPR=${DPR:-1} bash ../slot.sh node real.cjs "$2" $1 ${3:-300} ${4:-420} 2>&1 | grep -v KHR | cut -c1-500
