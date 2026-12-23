#!/bin/bash
# r.sh out.jpg parts...: waits for its turn, then at most 100 s
D=$(dirname "$0"); cd "$D"; exec bash ../slot_low.sh timeout -k 5 ${LIM:-170} node shot.cjs "$@"
