S=/tmp/claude-0/s/315604982439/scratchpad; cd $S
B="const h=g.resto.where('bar'); g.set(h.x,h.y,h.z,h.yaw||0); g.resto.P.inn.group.visible=true;"
F="const f=g.resto.where('front'); g.set(f.x,f.y,f.z,f.yaw||0);"
PORT=8131 timeout 170 bash slot.sh node rb_place/shot.cjs "at=bar&hour=0.4" in_g1.png,in_g2.png,in_g3.png,in_g4.png "$B await nap(1600); return 'bar'@@g.resto.P.inn.group.visible=false; await nap(500); return 'inn off'@@g.resto.P.inn.group.visible=true; const d=g.resto.P.inn.group.children.find(o=>o.name==='dishes'); d.visible=false; await nap(500); const r=d.visible; d.visible=true; return 'dishes off, stayed off: '+!r@@$F await nap(1600); return 'front'" 390 844 2>&1 | grep -v KHR
