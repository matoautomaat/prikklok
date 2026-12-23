#!/bin/bash
# what to do when the door opens: the list is read then, not when the waiting starts
D=/tmp/claude-0/s/315604982439/scratchpad/kn_dex
date
if [ -f $D/want_flat ]; then node $D/flat.cjs $(cat $D/want_flat); mv $D/want_flat $D/done_flat; fi
if [ -f $D/want_tour ]; then L=$(cat $D/want_tour); mv $D/want_tour $D/done_tour; node $D/tour.cjs $L; fi
date
