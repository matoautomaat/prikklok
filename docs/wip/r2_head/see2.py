"""see2.py out.jpg W ids... : portrait, front, three-quarter, side, back, light; 4 processes"""
import sys,time; from concurrent.futures import ProcessPoolExecutor as P
def job(a):
    w,W=a; import see
    k=dict(size=.62,mid=(0,1.31,0)) if w in('g02','g13','g15','g16','g17','g14') else dict(size=.46,mid=(0,1.385,0))
    q=see.H.head(w); l=see.H.head(w,True); n=(w,len(q['F']),len(q['V']),len(l['F'])); return n,[see.portrait(w,W),see.view(w,0,W=W,**k),see.view(w,-32,W=W,**k),see.view(w,-90,W=W,**k),see.view(w,180,W=W,**k),see.view(w,-20,True,W=W,**k)]
if __name__=='__main__':
    t=time.time(); ims=[]; W=int(sys.argv[2])
    with P(4) as p:
        for n,r in p.map(job,[(w,W) for w in sys.argv[3:]]): print(*n,end=' | '); ims+=r
    import see; see.grid(ims,6).save(sys.argv[1],quality=88); print(round(time.time()-t,1))
