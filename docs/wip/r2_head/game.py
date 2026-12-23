"""game.py out.jpg [size=300] ids... : the heads in the light of the game, beside their portrait"""
import sys,json,base64,io,subprocess,os; sys.path[:0]=['/home/user/prikklok-r2/art/sky/crowd_parts']
import numpy as np; from PIL import Image; import head as H; from see import portrait
S='/tmp/claude-0/s/315604982439/scratchpad'; LONG=('g02','g13','g15','g16','g17','g14')
def item(w,yaw,lo=False,mood=('eyes','smile','brow'),size=.46,mid=1.375):
    q=H.head(w,lo); F=q['F']; bad=np.zeros(len(q['V']),bool)
    for b in('eyes','joy','smile','talk'):
        if b not in mood and b in q['W']: bad|=q['W'][b]>0
    F=F[~bad[F].any(1)]; e=lambda a,t: base64.b64encode(np.ascontiguousarray(a,t).tobytes()).decode(); return dict(id=w,V=e(q['V'],'<f4'),N=e(q['N'],'<f4'),U=e(q['U'],'<f4'),C=e(q['C'],'<f4'),F=e(F,'<u4'),yaw=yaw,size=size,mid=mid,lo=lo)
def run(out,ids,cell=300,query='',views=None,half=False,big=1):
    items=[];tex={}
    for w in ids:
        b=io.BytesIO(); T=H.paint(w); T=T.resize((296,256),Image.LANCZOS) if not half else T.resize((148,128),Image.LANCZOS); T.save(b,'PNG'); tex[w]='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(); k=dict(size=.66,mid=1.285) if w in LONG else {}
        items+=[None]+(views(w,k) if views else [item(w,0,**k),item(w,32,**k),item(w,90,**k),item(w,180,**k),item(w,-28,mood=('joy','talk','brow'),**k),item(w,24,True,**k)])
    cols=len(items)//len(ids); json.dump(dict(items=items,tex=tex,cell=[cell,cell],cols=cols),open(f'{S}/r2_head/heads.json','w')); W,HH=cols*cell,len(ids)*cell; subprocess.run(['bash',f'{S}/slot.sh','node',f'{S}/r2_head/stage.cjs',f'{S}/r2_head/_g.png',str(W),str(HH),query],check=True); im=Image.open(f'{S}/r2_head/_g.png').convert('RGB')
    for j,w in enumerate(ids): im.paste(portrait(w,cell),(0,j*cell))
    im.save(out,quality=90)
if __name__=='__main__':
    a=sys.argv[2:]; c=300
    if a[0].isdigit(): c=int(a.pop(0))
    run(sys.argv[1],a,c)
