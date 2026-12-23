#!/bin/bash
# re.sh <name> [body]: the short way round after a change (body: also the shape) and a new picture beside the drawing
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export LIGHT=1; { bash run.sh xin_face; [ "$2" ] && { bash run.sh xin_body parts light maps && bash run.sh xin_paint bake; }; bash run.sh xin_skin && bash run.sh xin_paint out ${PALS:-0}; } > re.log 2>&1 || { tail -5 re.log; exit 1; }; tail -4 re.log; bash side.sh $1; bash st.sh $1 | grep -v tri
