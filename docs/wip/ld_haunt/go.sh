#!/bin/bash
# go.sh out.jpg parts...: runs r.sh and waits for it (at most 170 s), prints the log
D=$(dirname "$0"); L=$D/shots/$1.log; : > $L; (bash $D/r.sh "$@" > $L 2>&1 &); for i in $(seq 1 34); do sleep 5; grep -q "^all\|FAIL\|Kill" $L && break; done; cut -c1-700 $L
