import sys; sys.path.insert(0,'/home/user/prikklok/art/sky'); sys.dont_write_bytecode=True
import resto_garden as g, collections
C=collections.Counter(); names=['chair','table','stack','cushion','panda','parasol','pole','bulbs','lamp','bar','lounge','pond','hedge','crown','tree','bed','pot','toys']; depth=[]
for n in names:
    f=getattr(g,n)
    def w(*a,_f=f,_n=n,**k):
        t0=sum(tot.values()); r=_f(*a,**k); C[_n]+=sum(tot.values())-t0; return r
    setattr(g,n,w)
tot=collections.Counter(); put=g.Part.put
def p2(s,V,N,U,F,*a,**k): tot[s.name]+=len(g.np.asarray(F).reshape(-1,3)); return put(s,V,N,U,F,*a,**k)
g.Part.put=p2; g.build(); print(dict(tot)); print(C.most_common())
