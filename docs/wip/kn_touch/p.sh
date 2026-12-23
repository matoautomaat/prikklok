#!/bin/bash
# p.sh name "jobs" times angle dist
cd /tmp/claude-0/s/315604982439/scratchpad/kn_touch; timeout 110 node pre.mjs shots/$1 "$2" "$3" ${4:-70} ${5:-1.9} 2>&1 | grep -v "^TAP\|^#\|^ok\|^ \|^1\." | cut -c1-260; python3 -c "
from PIL import Image; import sys; im=Image.open('shots/$1.ppm'); im.thumbnail((1300,1500)); im.save('shots/$1.png')"; rm shots/$1.ppm
