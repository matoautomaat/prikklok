# lotil only: shape, pack, light of the game, the real game
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_water/raw EI_OUT=$S/kn_water/out NODE_PATH=/opt/node22/lib/node_modules
timeout 200 $S/blend/bin/python lotil.py; cd $S/kn_water; timeout 120 node sheet.cjs lotil plain morning near; timeout 120 node sheet.cjs lotil
cd /home/user/prikklok-kin/art/sky/beasts; timeout 280 $S/blend/bin/python lampio.py look; echo ready
