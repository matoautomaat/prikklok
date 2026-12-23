#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; A='[["",0,"wide"],["",0,"far"],["",0,"face"],["",0,"side"],["sign_aim",1.2],["sign_wide",1.4],["sign_heavy",1.8],["open",1],["roar",0.9],["bow",3],["walk",1.4],["attack",0.6]]' B='[["",0,"far"],["",0,"near"],["open",1],["sign_wide",1.4],["roar",0.9,"wide"],["bow",3]]' bash $S/slot_low.sh bash $S/gi_high/job.sh $1
