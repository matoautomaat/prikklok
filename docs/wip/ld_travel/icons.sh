#!/bin/bash
# the four small pictures of the map and the veil: each far turtle on black and on white, that gives what is see-through
S=/tmp/claude-0/s/315604982439/scratchpad; cd $S; export NODE_PATH=$(npm root -g); set -e
J="const m = await import('/sky/echo/turtles.js'); const t = await m.createTurtles({look,pieces}); look.sky.visible=false; look.sky.traverse(o=>{o.visible=false}); const H={value:new THREE.Vector4(1e5,2e5,-9e5,-10e5)}; const f={}; for (const k of ['isles','castle','haunt','fair','peak']) { f[k]=t.far(k,{id:9,value:H}); f[k].group.visible=false; f[k].group.rotation.y=-0.5; scene.add(f[k].group);} cam.fov=20; cam.aspect=2; cam.updateProjectionMatrix(); cam.position.set(90,130,560); cam.lookAt(6,26,0); return {f};"
D=""; O=""
for k in isles castle haunt fair peak; do for c in 000000 ffffff; do O="$O,i_${k}_$c.png"; D="$D @@ for (const q in G.f) G.f[q].group.visible = q==='$k'; scene.background = new THREE.Color('#$c');"; done; done
${Q-bash slot_low.sh} node ld_travel/stage.cjs "mood=${1:-high}&hour=.4" "${O:1}" "$J$D" 880 440
blend/bin/python - <<'P'
import numpy as np, os
from PIL import Image
S='/tmp/claude-0/s/315604982439/scratchpad/ld_travel/shots/'
for k in ('isles','castle','haunt','fair','peak'):
    a,b=[np.asarray(Image.open(f'{S}i_{k}_{c}.png').convert('RGB'),float)/255 for c in ('000000','ffffff')]; al=np.clip(1-(b-a).mean(-1),0,1); al[al<.03]=0; c=np.where(al[...,None]>0,a/np.maximum(al[...,None],.02),0); im=Image.fromarray((np.clip(np.dstack([c,al]),0,1)*255).astype('uint8'),'RGBA').resize((440,220),Image.LANCZOS); p=f'/home/user/prikklok-lands/web/sky/assets/lands/{k}.webp'; im.save(p,quality=84,method=6); print(p,os.path.getsize(p)//1000,'kB')
ims=[Image.open(f'/home/user/prikklok-lands/web/sky/assets/lands/{k}.webp') for k in ('isles','castle','haunt','fair','peak')]; s=Image.new('RGB',(884,668),(120,170,225)); [s.paste(i,(444*(n%2),224*(n//2)),i) for n,i in enumerate(ims)]; s.save('/tmp/claude-0/s/315604982439/scratchpad/ld_travel/icons.png')
P
