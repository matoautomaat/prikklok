import sys; sys.path.insert(0,'/home/user/prikklok-r2/art/sky'); sys.argv=['x']
import resto_kitchen_tex as T, numpy as np; from PIL import Image
a=T.plaster(); b=T.hood(); a2=np.tile(a,(2,2,1)); h=np.ones((512,640,3)); h[:256]=b; Image.fromarray((np.clip(np.concatenate([a2,h],1),0,1)*255).astype('u1')).save('pl.png')
g=np.random.default_rng(81)
