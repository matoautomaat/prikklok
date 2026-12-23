import sys,json,struct,gzip
from PIL import Image; import numpy as np
b=open('/home/user/prikklok-lands/web/sky/assets/haunt.pack','rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
n=struct.unpack('<I',b[12:16])[0]; t=b[20:20+n].decode(); j=json.loads(t)
def find(o):
    if isinstance(o,dict):
        if 'regions' in o: return o
        for v in o.values():
            r=find(v)
            if r: return r
    if isinstance(o,list):
        for v in o:
            r=find(v)
            if r: return r
i=find(j); print(i['size'])
im=np.asarray(Image.open('/home/user/prikklok-lands/web/sky/assets/haunt.webp').convert('RGBA')); print(im.shape)
for k in ('puff','halo'):
    q=i['regions'][k]; a=im[q[1]:q[3],q[0]:q[2],3]; print(k,q,a.shape,'top',a[:3].mean(1),'bottom',a[-3:].mean(1),'left',a[:,:3].mean(0),'max',a.max(), 'mid row edges', a[a.shape[0]//2,:4])
