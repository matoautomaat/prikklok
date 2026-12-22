import sys; sys.path.insert(0,'.'); import gl,shot,io,numpy as np; from PIL import Image
R='/home/user/prikklok/web/sky/assets/'
J,B,acc=gl.load('../rescue/185603_c151aafe_c151.glb'); p=J['meshes'][0]['primitives'][0]; V=acc(p['attributes']['POSITION']); U=acc(p['attributes']['TEXCOORD_0']); F=acc(p['indices']).reshape(-1,3).astype(int)
v=J['bufferViews'][J['images'][0]['bufferView']]; im=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'); print(im.size); im.save('raw_tex.png')
V=(V-[0,-.5,0])*1.62; print(V.min(0),V.max(0)); shot.clear(); shot.add(V,F,U,np.asarray(im)); shot.render('raw.jpg',[0,45,90,180])
shot.render('raw_head.jpg',[0,45,90,180],size=(420,420),centre=(0,1.5,0),height=.36)
