#!/bin/bash
# pic.sh out.png[,b.png] "<show args>[@@...]" [w h]: my stage, through the doors
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/rb_xin; export NODE_PATH=$(npm root -g); exec bash $S/slot.sh node stage.cjs "$@"
