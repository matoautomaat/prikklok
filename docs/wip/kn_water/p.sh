# bash p.sh look|look a|(nothing = pack)
S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-kin/art/sky/beasts; export EI_RAW=$S/kn_water/raw EI_OUT=$S/kn_water/out; mkdir -p $EI_RAW $EI_OUT
exec bash $S/slot_low.sh timeout 280 $S/blend/bin/python ${ID:-lotil}.py "$@"
