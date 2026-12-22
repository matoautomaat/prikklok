#!/bin/bash
# bash run.sh <at> <out,...> <js @@ js ...>   pictures of what I do; helper go(id): stand next to it and use it
S=/tmp/claude-0/s/315604982439/scratchpad
H='const P = g.resto.part("play"), A = g.resto.at, toW = (x,z) => ({x: A.x+x, z: A.z+z}); const go = async (id, dx=0, dz=0) => { P.stop(); const s = P.spots.find(q => q.id === id) || P.spots.find(q => q.kind === id); const q = toW(s.sx+dx, s.sz+dz); g.set(q.x, A.y+(s.sy||0)+0.1, q.z, 0); await nap(700); const n = P.near; const r = n ? n.id : "nothing near"; s.use(); return r; }; const until = async (f, ms=9000) => { const t=performance.now(); while (performance.now()-t<ms) { if (f()) return true; await nap(16); } return false; };'
J=""; T="$3"; T="${T//@@/$'\x01'}"; IFS=$'\x01' read -r -d '' -a L <<< "$T"; for q in "${L[@]}"; do [ -n "$J" ] && J="$J@@"; J="$J$H $q"; done
PORT=8133 WAIT=${WAIT:-60} timeout 110 node $S/rb_play/shot.cjs "at=$1&hour=${HOUR:-0.4}${MORE}" "$2" "$J" ${W:-390} ${HH:-844}
