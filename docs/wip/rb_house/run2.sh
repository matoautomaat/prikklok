#!/bin/bash
# run2.sh hour out "x,z,yaw;x,z,yaw;..."   pictures from places on the site, put together in one
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/rb_house; js=""; f=""; n=0; IFS=';' read -ra A <<< "$3"
for q in "${A[@]}"; do n=$((n+1)); f="$f,$2_$n.png"; js="$js@@const a=g.resto.at,q=[$q]; g.set(a.x+q[0],0.4+(q[3]||0),a.z+q[1],q[2]); await nap(1100)"; done
./run.sh "at=resto&hour=$1${4:-}" "${f:1}" "${js:2}" ${W:-800} ${H:-600}; python3 mos.py $2.jpg $(echo ${f:1} | tr ',' ' ')
