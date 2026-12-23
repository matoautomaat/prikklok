#!/bin/bash
# build.sh <id> [look]: builds with the newest _raw.py / kit.py (feature/kin) in a copy, then puts the pack in prikklok-giants
S=/tmp/claude-0/s/315604982439/scratchpad; G=/home/user/prikklok-giants; W=$S/gi_deep/w; mkdir -p $W/art/sky/beasts $W/web/sky/assets/beasts; cp -u /home/user/prikklok-kin/art/sky/beasts/{_raw,_shape,kit}.py $W/art/sky/beasts/; cp $G/art/sky/beasts/{_deep,$1}.py $W/art/sky/beasts/
export EI_RAW=$S/gi_deep/raw EI_OUT=$S/gi_deep/out; cd $W/art/sky/beasts; bash $S/slot_low.sh timeout 280 $S/blend/bin/python $1.py $2 2>&1 | grep -v '^Info\|Saved\|^$' | tail -25; [ -z "$2" ] && cp $W/web/sky/assets/beasts/$1.pack $G/web/sky/assets/beasts/ ; date -u
