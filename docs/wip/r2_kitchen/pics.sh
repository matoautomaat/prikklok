#!/bin/bash
# pics.sh tag hour "places" [cols] : see.sh and a sheet of them
cd /tmp/claude-0/s/315604982439/scratchpad/r2_kitchen; rm -f shots/$1_*.png; ./see.sh "$1" "$2" "$3" > $1.txt 2>&1; ../blend/bin/python sheet.py shots/$1.jpg ${4:-3} ${SH:-480} $(ls shots/$1_*.png | sort -V) >> $1.txt 2>&1; echo done >> $1.txt
