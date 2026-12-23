# w.sh file : wait at most 55 s until the log says exit
for i in $(seq 55); do grep -q '^exit' $1 2>/dev/null && break; sleep 1; done; date -u +%T; cat $1 2>/dev/null
