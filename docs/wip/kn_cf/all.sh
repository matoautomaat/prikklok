#!/bin/bash
# every test file by itself: all.sh <root> <out>
R=$1; O=$2; mkdir -p $O; : > $O/sum.txt; cd $R
for f in tests/echo/*.test.mjs tests/sky/*.test.mjs; do n=$(basename $f .test.mjs); s=$(date +%s); nice -n 5 timeout 240 node --test --test-reporter=tap $f > $O/$n.txt 2>&1; r=$?
echo "$n exit=$r pass=$(grep -oP '^# pass \K\d+' $O/$n.txt) fail=$(grep -oP '^# fail \K\d+' $O/$n.txt) skip=$(grep -oP '^# skipped \K\d+' $O/$n.txt) $(( $(date +%s)-s ))s" >> $O/sum.txt; done; echo ALL >> $O/sum.txt
