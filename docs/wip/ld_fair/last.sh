S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/ld_fair; rm -f new2.pack
timeout 200 $S/blend/bin/python /home/user/prikklok-lands/art/sky/fair.py $S/ld_fair/new2.pack > bake2.log 2>&1 && grep -q "^total" bake2.log && cp new2.pack /home/user/prikklok-lands/web/sky/assets/fair.pack && echo taken >> bake2.log
