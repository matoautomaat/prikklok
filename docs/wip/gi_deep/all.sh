#!/bin/bash
# all.sh <id>..: builds and pictures in one go through the queue: one place, no waiting in between
S=/tmp/claude-0/s/315604982439/scratchpad; G=/home/user/prikklok-giants; W=$S/gi_deep/w; cp /home/user/prikklok-kin/art/sky/beasts/{_raw,_shape,kit}.py $W/art/sky/beasts/ 2>/dev/null; cp $G/art/sky/beasts/{_deep,nian,krakel,diepbek}.py $W/art/sky/beasts/
export EI_RAW=$S/gi_deep/raw EI_OUT=$S/gi_deep/out NODE_PATH=/opt/node22/lib/node_modules; cd $W/art/sky/beasts
for x in "$@"; do i=${x%%:*}; sets=${x#*:}; if [ "${i#-}" = "$i" ]; then timeout 280 $S/blend/bin/python $i.py 2>&1 | grep -v '^Info\|Saved\|^$' | tail -12; [ -f $W/web/sky/assets/beasts/$i.pack ] && cp $W/web/sky/assets/beasts/$i.pack $G/web/sky/assets/beasts/; fi; (cd $S/gi_deep; timeout 170 node see.cjs ${i#-} $sets); date -u; done
