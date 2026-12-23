#!/bin/bash
# m.sh <out> : measure all, short table
cd /home/user/prikklok-kin; TOUCH=probe timeout 115 node tests/sky/touch.test.mjs 2>&1 | cut -c1-330 | sed 's/"see".*"stroke"/"stroke"/;s/"strokes":2,//;s/"broke":false//' > /tmp/claude-0/s/315604982439/scratchpad/kn_touch/$1; grep -o "^[a-z]* *[01] [+-]\|gap max.*slide [0-9.]* [a-z0-9.]* body [-0-9.]* [a-z]*\|} [0-9.]* {\|ERROR.*\|TOTAL.*" /tmp/claude-0/s/315604982439/scratchpad/kn_touch/$1 | tr -d "\n" | sed "s@{@\n@g" | cut -c1-120
