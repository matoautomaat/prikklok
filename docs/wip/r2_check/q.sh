# q.sh out job1 [job2 ...]   one after another through the door
cd /tmp/claude-0/s/315604982439/scratchpad/r2_check; for j in "$@"; do bash ../slot.sh python3 job.py $j.js > $j.txt 2>&1; echo "end $(date +%T)" >> $j.txt; done
