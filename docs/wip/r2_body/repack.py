# writes the pack again from what was made last (quick, for the format)
import sys,os; sys.path[:0]=['/home/user/prikklok-r2/art/sky']; import crowd,tempfile,numpy as np
R=np.load(tempfile.gettempdir()+'/crowd_kit/made.npy',allow_pickle=True).item()
crowd.kit(); 
class P:
    def __init__(s,n): pass
    def __enter__(s): return s
    def __exit__(s,*a): pass
    def map(s,f,l): return []
crowd.ProcessPoolExecutor=P; crowd.main(['none'])
