S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_water/raw EI_OUT=$S/kn_water/out NODE_PATH=/opt/node22/lib/node_modules
timeout 280 $S/blend/bin/python lampio.py; cd $S/kn_water; timeout 120 node sheet.cjs lampio plain morning near; timeout 200 node game.cjs lampio 0.8 8432
echo ready
