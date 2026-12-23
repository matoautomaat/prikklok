#!/bin/bash
S=/tmp/claude-0/s/315604982439/scratchpad; A='[["",0,"wide"],["",0,"far"],["",0,"side"],["sign_aim",1.2],["great_aim",0.4],["great_aim",0.6],["bow",3],["heap",2],["rise",2.6],["shut",0.2],["call",0.8],["great_aim",0.55,"wide"]]' B='[["",0,"far"],["",0,"near"],["",0,"face"],["open",1],["roar",0.9,"wide"],["bow",3]]' bash $S/slot_low.sh bash $S/gi_high/job.sh $1
