import sys; sys.path.insert(0,'/home/user/prikklok-r2/art/sky')
import resto_kitchen_tex as T, numpy as np
from PIL import Image
a=T.hood(); a=a[0] if isinstance(a,tuple) else a; a=np.asarray(a,float)[...,:3]; Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((1280,512)).save('hood.png')
