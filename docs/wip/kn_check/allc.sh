cd /tmp/claude-0/s/315604982439/scratchpad/kn_check/cand
O=/tmp/claude-0/s/315604982439/scratchpad/kn_check/tc
: > $O/sum.txt
for f in tests/sky/*.test.mjs tests/echo/*.test.mjs; do
 b=$(basename $f .test.mjs); s=$(date +%s)
 timeout 240 nice -n 5 node --test $f > $O/$b.txt 2>&1; r=$?
 echo "$b exit=$r $(( $(date +%s)-s ))s $(grep -E '^(# |ℹ )(pass|fail|skipped)' $O/$b.txt | tr '\n' ' ')" >> $O/sum.txt
done
echo ALLDONE >> $O/sum.txt
