#!/bin/bash
# bash pack.sh [--fast] [tex]   builds the models (and the sheet) and puts them in web/sky/assets; prints the sizes
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-lands/art/sky; O=$S/ld_castle/tex
[[ "$*" == *tex* ]] && bash $S/slot_low.sh timeout 100 $S/blend/bin/python castle_tex.py $O
F=""; [[ "$*" == *--fast* ]] && F=--fast
bash $S/slot_low.sh timeout 170 $S/blend/bin/python castle.py $O/castle.pack $F > $S/ld_castle/pack.log 2>&1 && cp $O/castle.pack $O/castle.webp $O/castle_s.webp ../../web/sky/assets/
tail -2 $S/ld_castle/pack.log
