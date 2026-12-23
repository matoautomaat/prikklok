#!/bin/bash
# walk.sh <name> <hour>: Xin WALKS through the restaurant with the real keys (the stick follows points on the floor): door, hall, bar, passage, kitchen, back door, herbs, terrace. A picture at every point, and what the lens and he did on the way; g/<name>.jpg
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g)
S="const R=g.resto,K={};const key=(k,d)=>{if(!!K[k]===d)return;K[k]=d;window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:k,key:k,bubbles:true}))};const at0=R.at;window.GO=async(n,lim=9000)=>{const q=R.where(n);const T=Array.isArray(n)?null:q;const t0=performance.now();let far=0,stuck=0,l=null,near=9;while(performance.now()-t0<lim){const dx=T.x-g.p.x,dz=T.z-g.p.z,d=Math.hypot(dx,dz);if(d<.7)break;const a=Math.atan2(dx,dz)-g.cam.yaw;const f=Math.cos(a),r=-Math.sin(a);key('KeyW',f>.38);key('KeyS',f<-.38);key('KeyD',r>.38);key('KeyA',r<-.38);await new Promise(r=>requestAnimationFrame(r));if(l&&Math.hypot(g.p.x-l[0],g.p.z-l[1])<.002)stuck++;l=[g.p.x,g.p.z];const c=g.w.camera.position;near=Math.min(near,Math.hypot(c.x-g.p.x,c.z-g.p.z))}for(const k in K)key(k,false);const dx=T.x-g.p.x,dz=T.z-g.p.z;return n+' left '+Math.hypot(dx,dz).toFixed(1)+' m, still '+stuck+', lens nearest '+near.toFixed(2)+', '+((performance.now()-t0)/1000).toFixed(1)+' s'}"
P=(X); js="$S; return await GO('front',3000)"; for p in "${@:3}"; do js="$js@@return await GO('$p',14000)"; done
timeout 290 bash ../slot.sh node real.cjs $1 "at=entry&hour=$2&who=xin" "$js"
../blend/bin/python -c "
from PIL import Image; n='$1'; k=$#-1; w=min(k,5); o=Image.new('RGB',(w*180,(k+w-1)//w*390)); 
for i in range(k): a=Image.open(f'g/{n}_{i}.png').convert('RGB').resize((180,390),3); o.paste(a,(i%w*180,i//w*390))
o.save(f'g/{n}.jpg',quality=92)"
