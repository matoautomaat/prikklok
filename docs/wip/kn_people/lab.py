import sys
from PIL import Image,ImageDraw
x0,x1,z0,z1,k=map(float,sys.argv[1:6]); im=Image.open('m.ppm');d=ImageDraw.Draw(im)
for v in range(int(x0//10*10),int(x1)+1,10): d.text(((v-x0)*k+2,2),str(v),fill='white')
for v in range(int(z0//10*10),int(z1)+1,10): d.text((2,(v-z0)*k+2),str(v),fill='white')
im.save(sys.argv[6])
