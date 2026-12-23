import sys; sys.dont_write_bytecode=True; sys.path.insert(0,'/home/user/prikklok-r2/art/sky')
import resto_garden as g, collections
C=collections.Counter(); st=[]
import functools
names=['chair','table','stack','cushion','panda','parasol','pole','bulbs','lamp','bar','lounge','pond','hedge','crown','tree','bed','plant','pot','toys','cast']
put=g.Part.put
def p2(s,V,N,U,F,*a,**k): 
    n=len(g.np.asarray(F).reshape(-1,3)); C[(st[-1] if st else 'build', s.name)]+=n; return put(s,V,N,U,F,*a,**k)
g.Part.put=p2
for n in names:
    f=getattr(g,n)
    def w(f=f,n=n):
        def q(*a,**k):
            st.append(n); 
            try: return f(*a,**k)
            finally: st.pop()
        return q
    setattr(g,n,w())
g.build(); g.cast()
for k,v in C.most_common(40): print(k,v)
