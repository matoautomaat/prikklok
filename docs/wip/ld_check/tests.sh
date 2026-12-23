#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-lands; : > $S/ld_check/tests.log
for f in tests/sky/*.mjs tests/echo/*; do [ -f "$f" ] || continue
t0=$(date +%s); timeout 300 bash $S/slot_low.sh node --test $f > $S/ld_check/t.out 2>&1; r=$?
echo "$r $f $(grep -E '^(# |ℹ )(tests|pass|fail)' $S/ld_check/t.out | tr '\n' ' ') $(( $(date +%s)-t0 ))s" >> $S/ld_check/tests.log
[ $r != 0 ] && cp $S/ld_check/t.out $S/ld_check/fail_$(basename $f).txt; done; echo END >> $S/ld_check/tests.log
