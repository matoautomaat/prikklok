#!/bin/bash
# all.sh: the whole chain from the raw shape to the game (about 2 minutes)
cd /tmp/claude-0/s/315604982439/scratchpad/rb_xin; export LIGHT=1; for s in "xin_face" "xin_body parts light" "xin_body maps" "xin_paint bake" "xin_skin" "xin_paint out"; do bash run.sh $s || exit 1; done; echo ALL DONE
