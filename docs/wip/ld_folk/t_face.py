import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky/folk_parts']; sys.dont_write_bytecode=True
from paint import *; import time; t=time.time()
W=Image.new('RGB',(1280,1300),(120,130,150)); y=0
def tint(q,c): a=np.asarray(q,float)/255; t=np.array(hexc(c))/255; k=a[...,3:]; return Image.fromarray(((a[...,:3]*(t*k+1-k))*255).astype('u1'))
p=tint(faces('f_princess'),'#FAD9C2'); W.paste(p.resize((840,420)),(0,0)); W.paste(tint(faces('f_knight'),'#EBB48C').resize((840,420)),(0,420))
for i,(w,c) in enumerate((('f_woman','#F6D0B0'),('f_man','#D9A277'),('f_child','#F8D6BC'),('f_old','#EFC8AC'),('f_butler','#C8D6F6'),('f_lady','#DCE4FA'))): W.paste(tint(faces(w),c).resize((420,420)),((i%3)*426, 860) if i<3 else (850,(i-3)*425-(10 if i==5 else 0)))
W.save('t_face.jpg',quality=88); print(time.time()-t)
