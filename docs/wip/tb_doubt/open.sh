#!/bin/bash
# open.sh "hour=0.4" : starts the browser (detached) and waits inside the door until the game is loaded, at most 55 s; call again to go on waiting
cd "$(dirname "$0")"; curl -s -o /dev/null 127.0.0.1:8411/ || setsid bash serve.sh >/dev/null 2>&1 9>&- &
P=${CDP:-9411}; if ! curl -s -o /dev/null 127.0.0.1:$P/json; then rm -f live$P.ok; CDP=$P setsid node live.cjs "$1" >live$P.out 2>&1 9>&- & fi
for i in $(seq 55); do [ -f live$P.ok ] && { echo ready $(cat live$P.ok); exit; }; sleep 1; done; echo not yet; tail -2 live$P.log
