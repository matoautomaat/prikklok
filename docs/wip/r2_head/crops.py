from PIL import Image
import numpy as np
S='/tmp/claude-0/s/315604982439/scratchpad'
ids=['g%02d'%i for i in range(2,20) if i!=6]
def head(g,v,k=.30):
    im=Image.open(f'{S}/cast/{g}/{v}.png'); a=np.asarray(im.convert('RGBA')); m=a[...,3]>40 if im.mode=='RGBA' and a[...,3].min()<40 else (np.abs(a[...,:3].astype(int)-a[2,2,:3]).sum(-1)>40)
    ys,xs=np.nonzero(m); t,b=ys.min(),ys.max(); h=int((b-t)*k); row=m[t:t+h]; xx=np.nonzero(row.any(0))[0]; c=(xx.min()+xx.max())//2; bg=Image.new('RGBA',im.size,(228,230,236,255)); bg.alpha_composite(im.convert('RGBA')); return bg.convert('RGB').crop((c-h//2,t-6,c+h//2,t+h-6)).resize((330,330),Image.LANCZOS)
if __name__=='__main__':
    for n,part in enumerate((ids[:6],ids[6:12],ids[12:])):
        o=Image.new('RGB',(4*330,len(part)*330))
        for j,g in enumerate(part):
            k=.42 if g=='g08' else .36 if g in('g13','g15','g17','g02','g16') else .27
            for i,v in enumerate(('v000','v090','v180','v270')): o.paste(head(g,v,k),(i*330,j*330))
        o.save(f'turn{n}.jpg',quality=88)
