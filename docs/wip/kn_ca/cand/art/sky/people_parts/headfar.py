"""the face for the light version, painted straight into the map"""
from bake import *; from head import uv
def far_face(who):
    im=np.asarray(Image.open(f'face_{who}.png').convert('RGB')).astype('f4')[:512,:512]; sk=np.array(BASE[who]['skin'],'f4')
    def f(X,N): c=sample(im,uv(who,X)); return np.where(((X[:,1]<1.24)&(X[:,2]<.07))[:,None],sk*.93,c)
    return f
