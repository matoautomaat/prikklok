import sys; sys.path[:0]=['/home/user/prikklok-lands/art/sky/folk_parts']; sys.dont_write_bytecode=True
import time; t=time.time(); from cells import *
only=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else None
import os; P='/tmp/claude-0/s/315604982439/scratchpad/ld_folk/sheet.png'; old=Image.open(P) if os.path.exists(P) else None
o=sheet(only,old); o.save(P)
a=np.asarray(o,float)/255; k=a[...,3:]; T=np.array([.95,.72,.70]); Image.fromarray(((a[...,:3]*(T*k+1-k))*255).astype('u1')).resize((1400,1400),Image.LANCZOS).save('/tmp/claude-0/s/315604982439/scratchpad/ld_folk/t_cells.jpg',quality=88); print(time.time()-t)
