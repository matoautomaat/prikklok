# the pictures of the map, cut close from the shots of icons.sh (each far turtle on black and on white)
import numpy as np, os
from PIL import Image
S='/tmp/claude-0/s/315604982439/scratchpad/ld_travel/'; W='/home/user/prikklok-lands/web/sky/assets/lands/'; K=('isles','castle','haunt','fair','peak'); L=[]
for k in K:
    a,b=[np.asarray(Image.open(f'{S}shots/i_{k}_{c}.png').convert('RGB'),float)/255 for c in ('000000','ffffff')]; al=np.clip(1-(b-a).mean(-1),0,1); al[al<.03]=0; L.append((k,a,al)); y,x=np.where(al>.05); print(k,x.min(),x.max(),y.min(),y.max())
x0,y0,w,h=172,22,520,380
for k,a,al in L:
    c=np.where(al[...,None]>0,a/np.maximum(al[...,None],.02),0); im=Image.fromarray((np.clip(np.dstack([c,al]),0,1)*255).astype('uint8'),'RGBA').crop((x0,y0,x0+w,y0+h)).resize((416,304),Image.LANCZOS); p=f'{W}{k}.webp'; im.save(p,quality=74,method=6); print(p[-12:],os.path.getsize(p)//1000,'kB')
s=Image.new('RGB',(5*200,146),(120,170,225))
for i,k in enumerate(K): q=Image.open(W+k+'.webp').resize((200,146)); s.paste(q,(200*i,0),q)
s.save(S+'icons.png')
