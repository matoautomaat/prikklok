"""fewer triangles, with a weight for every point: hands and folds keep theirs (qem.c)"""
import ctypes,os,numpy as np
_q=ctypes.CDLL(os.path.abspath('qem.so')); _p=lambda a: a.ctypes.data_as(ctypes.c_void_p)
def simplify(V,F,n,w=None,length=1e-5,rim=1.):
    V=np.ascontiguousarray(V,'f8').copy(); F=np.ascontiguousarray(F,'<i4').copy(); w=np.ones(len(V),'f4') if w is None else np.ascontiguousarray(w,'f4').copy()
    m=_q.simplify(_p(V),len(V),_p(F),len(F),_p(w),int(n),ctypes.c_double(length),ctypes.c_double(rim),None); F=F[:m]; _,k,c=np.unique(np.sort(F,1),axis=0,return_inverse=True,return_counts=True); F=F[c[k.ravel()]==1]; j,g=np.unique(F,return_inverse=True); return V[j].astype('f4'),g.reshape(-1,3).astype('i4')
