S=/tmp/claude-0/s/315604982439/scratchpad; cd /home/user/prikklok-r2
bash $S/slot.sh timeout 250 $S/blend/bin/python art/sky/resto_house.py 2>&1 | grep -v points | tail -5
cd $S/r2_outside; bash $S/slot.sh timeout 400 node v.cjs "eleph,roofs,back2,tree,yew,tarm,Bold,bar47,lounge43,pond,lawn,airSW" 0.4 900 640 2>&1 | grep -v "^   "
python3 mos.py g1.jpg 2 900 eleph_0.4 roofs_0.4 back2_0.4 tree_0.4; python3 mos.py g2.jpg 2 900 yew_0.4 tarm_0.4 Bold_0.4 bar47_0.4; python3 mos.py g3.jpg 2 900 lounge43_0.4 pond_0.4 lawn_0.4 airSW_0.4; date
