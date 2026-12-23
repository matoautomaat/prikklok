# one turn in the queue for everything: round.sh [id] ; pictures with grid, pack, near + sheet in the light of the game, and with a third word the real game
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_water/raw EI_OUT=$S/kn_water/out NODE_PATH=/opt/node22/lib/node_modules; id=${1:-lotil}
timeout 200 $S/blend/bin/python $id.py look; timeout 200 $S/blend/bin/python $id.py; cd $S/kn_water; [ -n "$3" ] || { timeout 120 node sheet.cjs $id plain morning near; timeout 120 node sheet.cjs $id; }
[ -n "$2" ] && timeout 200 node $S/kn_water/game.cjs $id $2 8431
[ $id = lotil ] && { cd /home/user/prikklok-kin/art/sky/beasts; timeout 200 $S/blend/bin/python lampio.py look; }
echo ready
