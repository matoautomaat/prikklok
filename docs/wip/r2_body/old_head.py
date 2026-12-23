"""only for looking, until head.py is there: the heads of round one"""
import os,sys; sys.argv=sys.argv[:1]+sys.argv[1:]
import numpy as np, old_crowd as O
from PIL import Image
HAIR=dict(g04='curls',g05='curls'); COL=dict(g04='#5a3a28',g05='#8a4a2c')
from body_list import WHO
def head(who,lo):
    b=WHO[who]['build']; ps=[O.head(b,lo).done(),O.features(b,lo).done(),O.hair(b,HAIR.get(who,'bob' if b=='f' else 'short'),lo).done()]; n=0; V,F,U,W,C=[],[],[],[],[]
    for V_,F_,U_,K,M,W_,N in ps: V.append(V_);F.append(F_+n);n+=len(V_);U.append(np.tile([.5,.5],(len(V_),1)));W.append(W_);sk=np.array([.75,.45,.3]);hr=np.array([.12,.05,.03]);C.append(np.c_[np.where((K==0)[:,None],sk,np.where((K==1)[:,None],hr,.1)),M])
    W=np.concatenate(W); return dict(V=np.concatenate(V),F=np.concatenate(F),U=np.concatenate(U),W={k:W[:,i] for k,i in O.B.items() if W[:,i].max()>0},C=np.concatenate(C))
def paint(who,w,h): return Image.new('RGB',(w,h),'white')
