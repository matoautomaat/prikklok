S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/rb_garden
PORT=8131 node shot.cjs "at=terrace&hour=0.4" "h0.png" "$(cat probe.js)" 2>&1 | grep -v "404\|KHR"
PORT=8131 node shot.cjs "at=lawn&hour=0.4&yaw=0.8" "h1.png" "$(cat toys.js)" 2>&1 | grep -v "404\|KHR"
PORT=8131 node shot.cjs "at=pond&hour=0.4&yaw=2.8" "h2.png,h3.png" "$(cat toys.js)@@g.resto.go('outbar'); await nap(900); const q=g.resto.at; g.set(q.x-4.9,q.y,q.z+16.4,0.3); await nap(900);" 2>&1 | grep -v "404\|KHR"
