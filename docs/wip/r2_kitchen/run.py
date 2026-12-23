import sys; p='/home/user/prikklok-r2/art/sky/resto_kitchen.py'; sys.argv=['x']; __file__=p; exec(compile(open(p).read(),p,'exec'))
tot={k:sum(len(f) for f in q.F) for k,q in piles.items()}; print(tot, sum(v for k,v in tot.items() if not k.startswith('p_')), 'pivots', len(PIV))
src=open(p).read().split('\n')
for (k,n),c in sorted(Pile.count.items(), key=lambda q:-q[1])[:40]: print(c,n,k,src[n-1][:80])
