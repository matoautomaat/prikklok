#!/bin/bash
# the queue of the new lands: lower priority than slot.sh, so the restaurant and the battles go first. How many at once: the number in .low_doors
D=$(dirname "$0"); while :; do for i in $(seq 1 $(cat "$D/.low_doors")); do exec 9>"$D/.low$i"; if flock -n 9; then nice -n 12 "$@"; exit $?; fi; done; sleep 1; done
