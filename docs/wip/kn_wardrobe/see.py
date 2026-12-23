import sys; sys.path.insert(0,sys.path[0]); from glb import read; import numpy as np
A='/home/user/prikklok-kin/web/sky/assets/'
for f in ('people.pack','xin.pack'):
    g,x=read(A+f); print(f,list(x))
    for k,q in g.items(): print(k,len(q['V']),len(q['F']),q['V'].min(0).round(3),q['V'].max(0).round(3))
    for who in x:
        if isinstance(x[who],dict) and 'bones' in x[who]: print(who,[(b[0],b[1],b[2:]) for b in x[who]['bones'] if b[0] in('head','neck','chest','spine','hips') or b[0].startswith('x_')])
