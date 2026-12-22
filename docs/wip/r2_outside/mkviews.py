# views.json: free lenses. The ones that start with B stand where the 360 picture of the car park was taken (from ortho.py: x 9.91, z -0.58, middle looks to w = -0.689) and look the same way as ref/<name>.jpg
import json, math, subprocess, os
S='/tmp/claude-0/s/315604982439/scratchpad'; D=S+'/r2_outside'
B=dict(Bfront=(-39,10,75),Bsouth=(-72,4,62),Bsigns=(-117,6,58),Bnorth=(12,5,72),Bold=(75,6,60),Broad=(140,4,75),Bnear=(-39,-4,60))
V=dict()
for n,(y,p,f) in B.items():
    r=f'{D}/ref/{n}.jpg'
    if not os.path.exists(r): subprocess.run(['python3','-I',f'{S}/resto/crop.py',f'{S}/resto/panoB.jpg',str(y),str(p),str(f),r])
    a=math.radians(y)+.6894; q=math.radians(p); c=(9.909,1.7,-.579); d=(-math.cos(a)*math.cos(q),math.sin(q),-math.sin(a)*math.cos(q)); vf=2*math.degrees(math.atan(math.tan(math.radians(f/2))*900/1400))
    V[n]=[c,[c[i]+d[i]*10 for i in range(3)],vf]
exec(open(D+'/more.py').read())
json.dump(V,open(D+'/views.json','w'))
