import sys; sys.path.insert(0,'/home/user/prikklok-giants/art/sky/people_parts')
from masker_shape import *
import masker_shape as M, masker_head as H
from skin import RB
print([(b[0],[round(float(x),3) for x in b[2]]) for b in RB if b[0] in('hips','chest','spine','neck','head','thigh_l','shin_l','foot_l')])
for y in (1.2,1.15,1.1,1.0,.9,.8,.6,.4,.2): print(y,[np.round(M.cloak_at(A(u),A(y))[0],3).tolist() for u in (0,.5,1)])
print([(n,p,np.round(q,3).tolist()) for n,p,q in M.panels()+M.cloak_bones()+H.RB_]); print([ (y,np.round(M._K(y),3).tolist()) for y in (.95,.8,.6,.4,.27)])
