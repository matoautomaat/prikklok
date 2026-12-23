cd /tmp/claude-0/s/315604982439/scratchpad/gi_masker; export NODE_PATH=$(npm root -g)
for f in "$@"; do if [ $f = cloth ]; then bash ../slot_low.sh ../blend/bin/python /home/user/prikklok-giants/art/sky/wear_cloth.py masker > cloth.log 2>&1; else bash ../slot_low.sh timeout 115 node game.cjs $f.js > $f.log 2>&1; fi; echo "$f $(date -u +%H:%M)" >> loop.log; done
