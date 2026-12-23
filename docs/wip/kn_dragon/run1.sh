cd /tmp/claude-0/s/315604982439/scratchpad/kn_dragon
LIM=560 bash dr.sh '[{"n":"r1","lane":"wave","k":0,"t":70},{"n":"r2","lane":"round","k":0,"t":80},{"n":"r3","lane":"pair","k":0,"t":100},{"n":"r4","lane":"pass","k":0,"t":17},{"n":"r5","lane":"pass","k":0,"t":22,"yaw":null},{"n":"r6","lane":"wave","k":1,"t":80,"hour":0.9},{"n":"r7","lane":"pair","k":1,"t":100,"hour":0.9},{"n":"r8","lane":"pass","k":1,"t":18,"hour":0.9},{"n":"r9","lane":"round","k":1,"t":85,"hour":0.65},{"n":"r10","lane":"pass","k":2,"t":21,"hour":0.4,"photo":1,"wait":3500,"look":1}]' > r1.log 2>&1
python3 sheet.py R1.png 225 r1 r2 r3 r4 r5 r6 r7 r8 r9 r10 >> r1.log 2>&1 || /tmp/claude-0/s/315604982439/scratchpad/blend/bin/python sheet.py R1.png 225 r1 r2 r3 r4 r5 r6 r7 r8 r9 r10 >> r1.log 2>&1
echo DONE >> r1.log
