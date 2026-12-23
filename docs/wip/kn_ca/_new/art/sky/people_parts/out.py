"""out.py <what,...> : the pictures of the game. lan / bo (palettes given after it, or all), faces, silk"""
from paint import *; import os
DST=os.environ.get('PEOPLE_OUT',REPO+'/web/sky/assets')+'/people/'; os.makedirs(DST,exist_ok=True)
def save(im,name,size,q):
    p=im if isinstance(im,Image.Image) else Image.fromarray(np.clip(im+.5,0,255).astype('u1')); 
    if p.size[0]!=size: p=Image.merge(p.mode,[c.resize((size,size*p.size[1]//p.size[0]),Image.LANCZOS) for c in p.split()])
    if size>=1024 and not name.startswith('silk'): c=p.split(); r=Image.merge('RGB',c[:3]).filter(ImageFilter.UnsharpMask(1.1,45,2)); p=Image.merge('RGBA',(*r.split(),c[3])) if len(c)>3 else r
    p.save(DST+name+'.webp',quality=q,method=6,exact=True,alpha_quality=70); print(name,os.path.getsize(DST+name+'.webp')//1024,'KB')
if __name__=='__main__':
    import os,time
    for w in sys.argv[1].split(','):
        if w=='faces':
            for who in ('lan','bo'): save(Image.open(f'face_{who}.png'),f'face_{who}',2048,86)
        elif w=='silk':
            for i in range(6): save(Image.open(f'silk_{i}.png'),f'silk_{i}',1024,80)
        else:
            pals=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(6); d=dict(np.load(w+'_bake0.npz')); e=dict(np.load(w+'_bake1.npz'))
            from facepaint import SKIN; from headfar import far_face
            for p in pals: t=time.time(); im=compose(w,d,p); save(im,f'{w}_{p}',2048,82); save(im,f'{w}_{p}s',1024,82); save(compose(w,e,p,far_face(w)),f'{w}_{p}f',512,84); print(time.time()-t)
