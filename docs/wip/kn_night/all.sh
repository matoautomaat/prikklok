S=/tmp/claude-0/s/315604982439/scratchpad; K=$S/kn_night; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$K/raw EI_OUT=$K/out; date
timeout 200 $S/blend/bin/python oeli.py look 2>&1 | grep -v "^Info\|^Blender\|^$"; date
timeout 200 $S/blend/bin/python oeli.py 2>&1 | grep -v "^Info\|^Blender\|^$"; date; cd $K; bash over.sh
timeout 90 node sheet.cjs oeli plain morning near; timeout 90 node sheet.cjs oeli; timeout 90 node sheet.cjs oeli plain dusk front; date
cd /home/user/prikklok-kin; TOUCH=probe ONLY=zegella timeout 90 node tests/sky/touch.test.mjs 2>&1 | tail -14 | cut -c1-300; date
