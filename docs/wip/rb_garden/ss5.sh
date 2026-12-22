S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/rb_garden
AT=lawn node v.cjs fish,pond 0.4 | grep -v "404\|KHR"
TIER=high PORT=8131 node shot.cjs "at=pond&hour=0.65" "j0.png,j1.png" "@@const a=g.resto.at; g.set(a.x-5.6,a.y,a.z+16.9,0.35); await nap(1200); return g.resto.missing.join()" 2>&1 | grep -v "404\|KHR"
