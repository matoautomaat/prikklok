cd /tmp/claude-0/s/315604982439/scratchpad/gi_masker; export NODE_PATH=$(npm root -g)
for f in "$@"; do bash ../slot_low.sh timeout 115 node game.cjs $f.js > $f.log 2>&1; echo "$f $(date -u +%H:%M)" >> loop.log; done
