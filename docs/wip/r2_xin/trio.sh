#!/bin/bash
# trio.sh <name> <at> <hour>: with Lan and Bo in the real game (light and near), then he waves, sits, runs, jumps, glides, seen from the front; g/<name>.jpg
cd /tmp/claude-0/s/315604982439/scratchpad/r2_xin; export NODE_PATH=$(npm root -g); CAM=$(cat cam.js | tr '\n' ' ')
F="const P={};for(const [id,who,dx] of [['f1','lan',-.85],['f2','bo',.85]]){const c=g.w.people.make(id,{who});const p={ground:true,vx:0,vy:0,vz:0,dead:0};P[id]=c;const f=()=>{if(c.gone)return;const r=me.root.position,y=me.root.rotation.y;g.w.people.pose(c,p,r.x+Math.cos(y)*dx,r.y,r.z-Math.sin(y)*dx,y,.016,performance.now()/1000);requestAnimationFrame(f)};f()} LENS={d:3.9,h:1.3,at:.92,fov:36,yaw:.05}; await nap(4000)"
A() { echo "play('$1'); LENS={d:3.2,h:1.3,at:${2:-.9},fov:36,yaw:.5}; await nap(${3:-900}); return me.motion.name"; }
timeout 280 bash ../slot.sh node real.cjs $1 "at=$2&hour=$3&who=xin" "$CAM $F@@LENS={d:2.2,h:1.45,at:1.3,fov:30,yaw:0}; await nap(700)@@['f1','f2'].forEach(k=>g.w.people.remove(k)); $(A wave)@@$(A sit .7 1200)@@$(A run)@@$(A jump)@@$(A glide)@@play(null); LENS={d:2.0,h:1.45,at:1.3,fov:26,yaw:1.4}; await nap(900)" 420 560
../blend/bin/python -c "
from PIL import Image; n='$1'; o=Image.new('RGB',(900,600)); 
for i in range(8): a=Image.open(f'g/{n}_{i}.png').convert('RGB').resize((225,300),3); o.paste(a,(i%4*225,i//4*300))
o.save(f'g/{n}.jpg',quality=92)"
