cd /home/user/prikklok-r2; O=/tmp/claude-0/s/315604982439/scratchpad/r2_check; : > $O/tests2.txt
for f in tests/sky/*.test.mjs $(ls tests/echo/rules*.mjs tests/echo/*rules*.mjs 2>/dev/null | sort -u); do node $f > $O/t2_$(basename $f).txt 2>&1; echo "$f exit $? $(grep -E '^# (pass|fail)' $O/t2_$(basename $f).txt | tr '\n' ' ')" >> $O/tests2.txt; done; echo DONE >> $O/tests2.txt
