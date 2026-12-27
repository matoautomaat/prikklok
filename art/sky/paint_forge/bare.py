"""Take the picture off a body: python bare.py in.glb bare.npz bare.glb  -> V N U F only (nothing of the old colours goes along)"""
import sys; from glb import *
V,N,U,F,_=read(sys.argv[1]); np.savez_compressed(sys.argv[2],V=V,N=N,U=U,F=F); write(sys.argv[3],V,N,U,F)
