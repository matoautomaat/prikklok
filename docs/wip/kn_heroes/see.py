"""see.py out.jpg ids... : portrait, front, three-quarter, side, back, happy, light"""
import sys; sys.path[:0]=['/home/user/prikklok-kin/art/sky/crowd_parts']
from soft import *; import head as H, time
S='/tmp/claude-0/s/315604982439/scratchpad'
def view(w,yaw=0,lo=False,mood=('eyes','smile','brow'),W=300,size=.46,mid=(0,1.375,0),pitch=4):
    q=H.head(w,lo); T=H.paint(w); hide=[b for b in('eyes','joy','smile','talk') if b not in mood]; bad=sum((q['W'].get(b,np.zeros(len(q['V'])))>0) for b in hide); F=q['F'][~(np.asarray(bad)[q['F']]>0).any(1)] if hide and np.ndim(bad) else q['F']
    return shot(q['V'],F,q['N'],q['U'],q['C'],T,yaw=yaw,W=W,size=size,mid=mid,pitch=pitch)
def portrait(w,W=300):
    import os
    if not os.path.exists(f'{S}/cast/{w}/portrait.png'): return Image.new('RGB',(W,W),'grey')
    im=Image.open(f'{S}/cast/{w}/portrait.png').convert('RGB'); k=min(im.size); im=im.crop(((im.width-k)//2,0,(im.width-k)//2+k,k)); return im.resize((W,W),Image.LANCZOS)
def row(w,W=300,long=False):
    k=dict(size=.62,mid=(0,1.30,0)) if long else {}; q=H.head(w); print(w,len(q['F']),len(H.head(w,True)['F']))
    return [portrait(w,W),view(w,0,W=W,**k),view(w,-32,W=W,**k),view(w,-90,W=W,**k),view(w,180,W=W,**k),view(w,28,mood=('joy','talk','brow'),W=W,**k),view(w,-20,True,W=W,**k)]
if __name__=='__main__':
    t=time.time(); ims=[]
    for w in sys.argv[2:]: ims+=row(w,long=w in('g02','g13','g15','g16','g17','g14'))
    grid(ims,7).save(sys.argv[1],quality=90); print(round(time.time()-t,1))
