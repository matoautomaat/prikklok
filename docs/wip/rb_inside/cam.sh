#!/bin/bash
# cam.sh "<query>" <w> <h> name:x,y,z,tx,ty,tz[:js] ...   free camera in metres of the site, pictures in rb_place/shots/in_<name>.png
S=/tmp/claude-0/s/315604982439/scratchpad; q=$1; w=$2; h=$3; shift 3; outs=; js=
for v in "$@"; do IFS=: read -r n c extra <<< "$v"; outs+="${outs:+,}in_$n.png"
js+="${js:+@@}const w=g.w,r=w.renderer; const c=[$c]; if(!window.__or){window.__or=r.render; r.render=function(s,cam){ if(cam===w.camera&&window.__v){const v=window.__v; cam.position.set(v[0]+4,v[1]+.4,v[2]+90); cam.lookAt(v[3]+4,v[4]+.4,v[5]+90); cam.fov=v[6]||62; cam.near=.08; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);} return window.__or.call(this,s,cam);};} window.__v=c; const dx=c[0]-c[3],dz=c[2]-c[5],l=Math.hypot(dx,dz)||1; const px=Math.max(-12.6,Math.min(-.6,c[0]+dx/l*.7)), pz=c[2]+dz/l*.7; g.set(px+4,.55,pz+90,0); document.querySelectorAll('body *').forEach(e=>{ if(e.tagName!=='CANVAS'&&!e.querySelector('canvas')) e.style.visibility='hidden'; }); $extra; await nap(500); const i=r.info.render; return '$n calls '+i.calls+' tris '+i.triangles;"; done
PORT=8131 WAIT=${WAIT:-700} timeout 170 bash $S/slot.sh node $S/rb_place/shot.cjs "$q" "$outs" "$js" $w $h
