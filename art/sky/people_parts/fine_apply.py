"""Lan's and Bo's new faces into the game, without the big models they were once made from: the sheets, the shape of the two heads, and the face seen from afar.
    cc -O3 -shared -fPIC -o kit.so kit.c -lm; cc -O3 -shared -fPIC -o qem.so qem.c -lm          (once, in an empty folder; work from there)
    PYTHONPATH=<here> python <here>/fine_apply.py [commit]        then node art/sky/files.mjs
The old heads and far pictures come from git (BEFORE), so it may run as often as you like: nothing is ever shaped or painted twice."""
import sys, os, io, gzip, json, struct, subprocess, numpy as np
from PIL import Image
from head import uv
from fine_face import sheet_of, SKIN
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); OUT=ROOT+'/web/sky/assets/'; BEFORE=sys.argv[1] if len(sys.argv)>1 else 'db139d77f'
old=lambda f: subprocess.check_output(['git','-C',ROOT,'show',f'{BEFORE}:web/sky/assets/{f}'])
ss=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
TYPE={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4'}; WIDE=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)
def shape(who,V):
    """small moves of points that are there: nothing here is further than five millimetres"""
    X=V.copy(); x,y,z=V.T; g=lambda cx,sx,cy,sy: np.exp(-((np.abs(x)-cx)/sx)**2-((y-cy)/sy)**2)*ss(.02,.07,z)
    if who=='lan':
        X[:,2]+=.0035*g(0,.012,1.264,.006)-.0030*g(0,.022,1.2535,.0045)+.0030*g(0,.020,1.234,.008)          # lips, the dip under them, a small chin
        X[:,2]+=.0030*g(0,.008,1.335,.022)-.0015*g(0,.008,1.306,.005); X[:,1]+=.0025*g(0,.010,1.304,.007)    # a bridge to the nose, and its tip a little up
        X[:,0]*=1-.045*ss(1.300,1.262,y)*ss(.00,.05,z)                                                       # a finer jaw
        X[:,2]+=.0022*g(.050,.020,1.302,.014)                                                                # cheekbones
    else:
        X[:,2]+=.0030*g(0,.014,1.281,.006)-.0030*g(0,.024,1.269,.0050)-.0040*g(0,.030,1.238,.012)            # lips; a chin that stands less far out
        X[:,2]+=-.0045*g(0,.010,1.326,.010)+.0030*g(0,.008,1.350,.014); X[:,0]+=np.sign(x)*.0016*g(.017,.008,1.322,.008) # the nose: straight, not a beak
        X[:,0]*=1-.060*ss(1.300,1.250,y)*ss(-.01,.05,z); X[:,1]+=.0050*g(.050,.022,1.262,.020)               # the corner of the jaw softer
        X[:,2]+=.0025*g(.054,.018,1.318,.013)                                                                # cheekbones
    return X
def soft(V,F):
    _,i=np.unique(np.round(V*8192).astype('i8'),axis=0,return_inverse=True); i=i.ravel(); G=i[F]; e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=np.stack([np.bincount(G.ravel(),np.repeat(e[:,k],3),i.max()+1) for k in range(3)],1); return (n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-20))[i]
def main():
    sheets={w:sheet_of(w) for w in ('lan','bo')}
    b=gzip.decompress(old('people.pack')); n=struct.unpack_from('<I',b,12)[0]; J=json.loads(b[20:20+n]); B=bytearray(b[28+n:])
    def view(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; d=np.dtype(TYPE[a['componentType']]); w=WIDE[a['type']]; st=v.get('byteStride',d.itemsize*w); return np.ndarray((a['count'],w),d,B,v.get('byteOffset',0)+a.get('byteOffset',0),(st,d.itemsize))
    for m in J['meshes']:
        who,_,part=m['name'].partition('_')
        if part not in ('head','far') or who not in sheets: continue
        p=m['primitives'][0]; A=p['attributes']; pos=view(A['POSITION']); V=pos/8192.; F=view(p['indices']).reshape(-1,3).astype(int)
        if part=='head':
            X=shape(who,V); print(who,'moved at most %.1f mm'%(np.linalg.norm(X-V,axis=1).max()*1e3)); pos[:]=np.round(X*8192); a=J['accessors'][A['POSITION']]; a['min'],a['max']=pos.min(0).tolist(),pos.max(0).tolist(); view(A['NORMAL'])[:,:3]=np.round(soft(pos/8192.,F)*127)
        else:
            sheets[who].save(OUT+f'people/face_{who}.webp',quality=88,method=6); cell=np.asarray(sheets[who]).astype('f4')[:512,:512]; U=view(A['TEXCOORD_0'])/65535.; hd=[x[0] for x in J['scenes'][0]['extras'][who]['bones']].index('head')
            jw=(view(A['WEIGHTS_0']).astype('f4')*(view(A['JOINTS_0'])==hd)).sum(1)/np.maximum(view(A['WEIGHTS_0']).astype('f4').sum(1),1); S=512; at=np.full((S,S,3),np.nan)
            for f in F[(jw[F]>.25).all(1)&(V[F][:,:,2].mean(1)>-.02)]: # every dot of the picture that lies on the front of the head: where is it on the head?
                q=U[f]*S-.5; lo=np.maximum(np.floor(q.min(0)).astype(int)-1,0); hi=np.minimum(np.ceil(q.max(0)).astype(int)+2,S); gx,gy=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); M=np.array([q[1]-q[0],q[2]-q[0]]).T; d=np.linalg.det(M)
                if abs(d)<1e-9: continue
                c=np.stack([gx-q[0][0],gy-q[0][1]],-1)@np.linalg.inv(M).T; w=np.dstack([1-c.sum(-1),c]); ok=(w>-.12).all(-1); new=ok&(np.isnan(at[gy,gx,0])|(w>=0).all(-1)); at[gy[new],gx[new]]=w[new]@V[f]
            has=~np.isnan(at[...,0]); P=at[has]; u=uv(who,P)*512-.5; i=np.clip(np.floor(u).astype(int),0,510); t=np.clip(u-i,0,1); k=lambda a,c: cell[i[:,1]+c,i[:,0]+a]
            col=(k(0,0)*(1-t[:,:1])+k(1,0)*t[:,:1])*(1-t[:,1:])+(k(0,1)*(1-t[:,:1])+k(1,1)*t[:,:1])*t[:,1:]; col=np.where(((P[:,1]<1.24)&(P[:,2]<.07))[:,None],np.array(SKIN[who])*.93,col)
            for j in range(8):
                im=np.array(Image.open(io.BytesIO(old(f'people/{who}_{j}f.webp'))).convert('RGBA')); a=im[...,3][has]; skin=(np.abs(a.astype(int)-153)<9)[:,None]; im[has]=np.where(np.c_[skin,skin,skin,skin*False],np.c_[col,a].round(),im[has]).astype('u1')
                Image.fromarray(im).save(OUT+f'people/{who}_{j}f.webp',quality=86,method=6,exact=True)
            print(who,'from afar:',int(has.sum()),'dots')
    j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); g=struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B)
    open(OUT+'people.pack','wb').write(gzip.compress(g,9,mtime=0))
if __name__=='__main__': main()
