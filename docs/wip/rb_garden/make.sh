cd /home/user/prikklok; S=/tmp/claude-0/s/315604982439/scratchpad
[ "$1" = tex ] && $S/blend/bin/python art/sky/resto_garden_tex.py && $S/blend/bin/python art/sky/phone.py resto_garden 2>&1 | grep garden
$S/blend/bin/python art/sky/resto_garden.py 2>&1 | tail -9
