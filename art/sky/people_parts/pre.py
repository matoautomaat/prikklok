"""a raw mesh of a million points to 170 000 triangles"""
import sys,time; from bl import *
who=sys.argv[1]; r=np.load(f'{who}_raw.npz'); t=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
V,F=decimate(r['V'],r['G'],170000); print(who,len(V),len(F),time.time()-t); np.savez(f'{who}_mid.npz',V=V,F=F)
