import sys; sys.path.insert(0,'.'); import gl,shot,numpy as np; from PIL import Image
R='/home/user/prikklok/web/sky/assets/'; J,B,acc=gl.load(R+'people.pack')
M={m['name']:m['primitives'][0] for m in J['meshes']}; shot.clear()
for k,t in (('bo_body','bo_0'),('bo_hair','bo_0'),('bo_head','face_bo')):
    p=M[k]; V=acc(p['attributes']['POSITION'])[:,:3]/8192.; U=acc(p['attributes']['TEXCOORD_0'])/65535.; F=acc(p['indices']).reshape(-1,3).astype(int); shot.add(V,F,U,np.asarray(Image.open(R+f'people/{t}.webp').convert('RGB')))
    if k=='bo_head': print(U.min(0),U.max(0))
shot.render('bo.jpg',[0,45,90,180]); shot.render('bo_head.jpg',[0,45,90,180],size=(420,420),centre=(0,1.4,0),height=.5)
