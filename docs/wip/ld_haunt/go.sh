#!/bin/bash
# go.sh out.jpg parts...: puts r.sh in the queue and waits for it (at most 105 s); then: w.sh out.jpg waits on
D=$(dirname "$0"); cd "$D"; L=shots/$1.log; : > $L; setsid nohup bash r.sh "$@" > $L 2>&1 < /dev/null & bash "$(dirname "$0")/w.sh" "$1"
