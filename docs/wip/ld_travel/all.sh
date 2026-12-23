#!/bin/bash
# build the pack, copy it, four pictures (a.png a2.png) and the five pictures of the map: everything in one turn of the queue
cd /tmp/claude-0/s/315604982439/scratchpad/ld_travel; ../blend/bin/python /home/user/prikklok-lands/art/sky/turtle.py turtle.pack 2>&1 | tail -1 | cut -c1-400 && cp turtle.pack /home/user/prikklok-lands/web/sky/assets/turtle.pack && Q= bash st.sh "mood=high&hour=.4" a.png; Q= bash icons.sh; date
