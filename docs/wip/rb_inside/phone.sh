#!/bin/bash
# phone.sh <sheet.jpg> <hour> place place ...   what the player sees, phone size
S=/tmp/claude-0/s/315604982439/scratchpad; o=$1; hr=$2; shift 2; outs=; js=; f=(); for p in "$@"; do n=in_p_$p.png; outs+="${outs:+,}$n"; js+="${js:+@@}const h=g.resto.where('$p'); g.set(h.x,h.y,h.z,h.yaw||0); await nap(1600); const i=g.w.renderer.info.render; return '$p calls '+i.calls+' tris '+i.triangles"; f+=("$S/rb_place/shots/$n"); done
PORT=8131 timeout 170 bash $S/slot.sh node $S/rb_place/shot.cjs "at=$1&hour=$hr" "$outs" "$js" ${W:-390} ${H:-844} 2>&1 | grep -v "KHR\|playing\|^all"; $S/blend/bin/python $S/rb_inside/sheet.py $S/rb_inside/$o ${C:-4} ${SW:-460} "${f[@]}"
