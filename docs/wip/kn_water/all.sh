# everything in one go: pictures with the grid, pack, near picture and sheet in the light of the game
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/kn_water; export NODE_PATH=/home/user/prikklok/node_modules EI_OUT=$S/kn_water/out
bash build.sh; for a in near ''; do bash $S/slot_low.sh timeout 200 node sheet.cjs ${ID:-lotil} plain morning $a; done > sheet.log 2>&1; echo ready >> sheet.log
