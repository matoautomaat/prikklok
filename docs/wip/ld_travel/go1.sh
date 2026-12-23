#!/bin/bash
# bake the turtle, copy it, look at it; then the long trip
cd /tmp/claude-0/s/315604982439/scratchpad/ld_travel; export NODE_PATH=$(npm root -g)
timeout 280 ../blend/bin/python /home/user/prikklok-lands/art/sky/turtle.py turtle.pack 2>&1 | tail -1 | cut -c1-400 && cp turtle.pack /home/user/prikklok-lands/web/sky/assets/turtle.pack; date
