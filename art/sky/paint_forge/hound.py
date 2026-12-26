"""Second small test, that the kit is not made for one body only: the lava hound as bare shape, painted with the same stuffs in a few lines (no parts pointed out at all, no eyes, no teeth)."""
from stuffs import *; import sys
Bd=Body('out/n7_bare.npz','out/n7_bake.npz',int(sys.argv[1])); s=np.ones(len(Bd.P),bool); C=np.zeros((len(Bd.P),3)); C[s]=skin(Bd,s,('#101012','#232326','#39363a','#5d5152'),'#161417',seed=2,size=.010)
from parts import AX
go=Bd.spots(s&(Bd.near>.35),.085,3); crack,D,W=Bd.veins(Bd.P[go],s&(Bd.near>.1),length=.12,wide=.0030,seed=8,fork=.05); C=lava(Bd,C,crack,D,W); im=Bd.save(C,'out/hound.png'); z=np.load('out/n7_bare.npz'); write('out/hound.glb',z['V'],z['N'],z['U'],z['F'],im,92)
