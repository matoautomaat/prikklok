#!/bin/bash
# shoot.sh name  < two lines? args: outs js w h ; keeps trying until it has had its turn
cd /tmp/claude-0/s/315604982439/scratchpad/kn_heroes; timeout 900 bash ../slot_low.sh timeout 170 node stage.cjs "$@"
