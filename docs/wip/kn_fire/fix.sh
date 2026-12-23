S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_fire/raw EI_OUT=$S/kn_fire/out
timeout 280 $S/blend/bin/python trommo.py && echo PACKED; cd $S/kn_fire; timeout 110 node row.cjs trommo; echo READY
