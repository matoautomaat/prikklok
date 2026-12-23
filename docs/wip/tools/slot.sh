#!/bin/bash
# heavy work (browser, Blender, long renders) goes through one of three doors, so the 4 cores are not flooded:  bash slot.sh <command ...>
D=$(dirname "$0"); while :; do for i in 1 2 3; do exec 9>"$D/.slot$i"; if flock -n 9; then "$@"; exit $?; fi; done; sleep 1; done
