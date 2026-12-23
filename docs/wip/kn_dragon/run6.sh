cd /tmp/claude-0/s/315604982439/scratchpad/kn_dragon
FAST=1 LONG=9000 LIM=300 bash dr.sh '[{"n":"u1","lane":"round","k":0,"t":78,"photo":1,"drag":[0,-70]},{"n":"u2","lane":"wave","k":1,"t":80,"hour":0.9}]' > u.log 2>&1
../blend/bin/python sheet.py U.png 390 u1 u2 >> u.log 2>&1; echo DONE >> u.log
