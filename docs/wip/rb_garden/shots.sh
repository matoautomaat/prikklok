S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/rb_garden
i=0; for a in "$@"; do PORT=8131 WAIT=600 node shot.cjs "$a" "g$i.png" 2>&1 | grep -v "404\|without\|KHR\|playing\|all \|pack" ; i=$((i+1)); done
