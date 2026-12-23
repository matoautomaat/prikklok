#!/bin/bash
# go.sh <name> [hair]: hair: only the hair, the head and the sheet were changed (the body keeps its rig); then side.sh. PALS=0 for one colour
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export LIGHT=1; { bash run.sh xin_face && bash run.sh xin_body parts light maps && bash run.sh xin_paint bake && bash run.sh xin_skin && bash run.sh xin_paint out ${PALS:-0}; } > re.log 2>&1 || { tail -5 re.log; exit 1; }; bash side.sh $1 | grep -v KHR; date
