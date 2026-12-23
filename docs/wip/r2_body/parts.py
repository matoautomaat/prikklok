import sys,collections,traceback; sys.argv=['x']+sys.argv[1:]
exec(open('/tmp/claude-0/s/315604982439/scratchpad/r2_body/view.py').read().split("if __name__")[0])
import body_kit,cloth_who; B=body_kit.Body; C=collections.Counter(); o=B.add
def add(s,*a,**k):
    n=len(s.F); r=o(s,*a,**k); f=[x for x in traceback.extract_stack()[:-1] if x.name not in('add','grid','ring','wrap','tube','<listcomp>','rod','band','patch','box')]; C[f[-1].name]+=sum(len(q) for q in s.F[n:]); return r
B.add=add
for g in sys.argv[1].split(','):
    for lo in (False,True):
        C.clear(); s,mk=cloth_who.ALL[g](); b=s(lo); mk(b); print(g,'light' if lo else 'near',sum(C.values()),dict(C.most_common()))
