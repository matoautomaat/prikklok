#!/bin/bash
# build the pack again and look at it: mk.sh [mood] 
cd /tmp/claude-0/s/315604982439/scratchpad/ld_travel; bash ../slot_low.sh ../blend/bin/python /home/user/prikklok-lands/art/sky/turtle.py turtle.pack 2>&1 | tail -2 | cut -c1-200 && cp turtle.pack /home/user/prikklok-lands/web/sky/assets/turtle.pack && bash st.sh "mood=${1:-high}&hour=.4" a.png; date
