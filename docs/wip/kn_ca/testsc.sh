#!/bin/bash
# every test file by itself; results in t/<name>.txt and sum.txt
S=/tmp/claude-0/s/315604982439/scratchpad; cd /tmp/claude-0/s/315604982439/scratchpad/kn_ca/cand; O=$S/kn_ca/${1:-t}; mkdir -p $O; : > $O/sum.txt
for f in tests/echo/*.test.mjs tests/sky/*.test.mjs; do n=$(basename $f .test.mjs); bash $S/slot_low.sh timeout 280 node --test --test-reporter=tap $f > $O/$n.txt 2>&1
echo "$n pass $(grep -c '^ *ok ' $O/$n.txt) fail $(grep -c '^ *not ok ' $O/$n.txt) $(grep '^ *not ok ' $O/$n.txt | head -4 | tr '\n' ';')" >> $O/sum.txt; done; echo DONE >> $O/sum.txt
