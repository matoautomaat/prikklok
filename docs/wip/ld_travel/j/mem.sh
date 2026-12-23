cd /tmp/claude-0/s/315604982439/scratchpad/ld_travel/j; export NODE_PATH=$(npm root -g)
for l in "open castle haunt" "castle isles"; do bash ../../slot_low.sh timeout 100 node m1.cjs $l; done
bash ../../slot_low.sh timeout 80 node snap.cjs 1
