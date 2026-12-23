# is the lens in the rock? python inrock.py cams_up.json ...   (field of art/sky/peak.py)
import sys, json, io, contextlib, numpy as np
src=open('/home/user/prikklok-giants/art/sky/peak.py').read().split("OUT = {}; H0, H1")[0].replace("os.path.abspath(__file__)","'/home/user/prikklok-giants/art/sky/peak.py'"); files=sys.argv[1:]; sys.argv=['x']; exec(src)
for f in files:
    D=json.load(open(f)); bad=0
    for a,e,at,room_ in D:
        e4=[np.array([v],'f4') for v in e]
        if room_: d=min(-cave(k,*[v.reshape(1,1,1) for v in e4]).item() if all(b[2*i]-1<=e[i]<=b[2*i+1]+1 for i in range(3)) else 9 for k,(b,_) in CAVES.items())       # below zero = in the open
        else: d=-rockface(*[v.reshape(1,1,1) for v in e4]).item()
        if d>-.12: bad+=1; print(f[5:-5],'at',np.round(a,1),'lens',np.round(e,1),'depth %.2f'%d,room_)
    print(f,len(D),'points,',bad,'with the lens in or against the rock')
