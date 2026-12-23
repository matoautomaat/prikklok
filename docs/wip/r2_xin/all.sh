#!/bin/bash
# all.sh [from]: the whole chain from the raw shape to the game: face, body (parts light maps), bake, skin, out
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export LIGHT=1; for s in "xin_face" "xin_body parts" "xin_body light" "xin_body maps" "xin_paint bake" "xin_skin" "xin_paint out"; do echo "== $s"; bash run.sh $s || exit 1; done; echo ALL DONE
