# room round every giant in the real field, and does the line from the fight camera to the giant stay free?
import sys, json, subprocess, numpy as np
src=open('/home/user/prikklok-giants/art/sky/peak.py').read().split("OUT = {}; H0, H1")[0].replace("os.path.abspath(__file__)","'/home/user/prikklok-giants/art/sky/peak.py'"); sys.argv=['x']; exec(src)
G=json.loads(subprocess.run(['node','-e',"import('/home/user/prikklok-giants/web/sky/places/peak.js').then(m=>{const C=m.makeCourse({level:1});console.log(JSON.stringify(C.guards.map(g=>[g.id,g.x,g.y,g.z,g.yaw,g.stand])))})"],capture_output=True,text=True).stdout)
def air(p):
    e=[np.array(p[i],'f4').reshape(1,1,1) for i in range(3)]; d=-rockface(*e).item()
    for k,(b,_) in CAVES.items():
        if all(b[2*i]<=p[i]<=b[2*i+1] for i in range(3)): d=min(d,-cave(k,*e).item()) if False else max(-9,min(9,-cave(k,*e).item() if cave(k,*e).item()>-99 else d)) if d>0 or True else d
    return d
def far(p,v,m=30):
    for t in np.arange(.5,m,.25):
        q=[p[i]+v[i]*t for i in range(3)]; e=[np.array(q[i],'f4').reshape(1,1,1) for i in range(3)]
        ins=[-cave(k,*e).item() for k,(b,_) in CAVES.items() if all(b[2*i]<=q[i]<=b[2*i+1] for i in range(3))]
        free=min(ins)<0 if ins else -rockface(*e).item()<0
        if ins and not free and p[1]>30: free=-rockface(*e).item()<0
        if not free: return round(float(t),1)
    return '%d+'%m
for id,x,y,z,yaw,st in G:
    f=np.array([np.sin(yaw),0,np.cos(yaw)]); s=np.array([f[2],0,-f[0]]); p=[x,y+3,z]; cam={'nian':13,'krakel':15,'diepbek':16}.get(id,15)
    print(id,'behind',far(p,-f),'left',far(p,s),'right',far(p,-s),'front',far(p,f),'up',far([x,y+1,z],[0,1,0],25),'camera wants',cam,'high line',far([x,y+3,z],f*1,cam+4))
