"""python sheet.py out.jpg ids yaws poses H : everybody in rows of 3-4, next to the drawing"""
import sys; av=sys.argv[:]; sys.argv=['x']+(['-b'] if '-b' in av else []); exec(open('/tmp/claude-0/s/315604982439/scratchpad/r2_body/view.py').read().split("if __name__")[0])
from body_list import IDS
av=[a for a in av if a!='-b']; ids=IDS if av[2]=='all' else av[2].split(','); ys=[int(y) for y in av[3].split(',')]; ps=av[4].split(','); H=int(av[5]); per=int(av[6]); lo=len(av)>7
cells=[]
for g in ids:
    q,img=get(g,lo); r=([cut(g,'v000',H),cut(g,'v180',H)] if g[0]=='g' else []); r+=[pic(q,img,y,p,H,H*.42) for p in ps for y in ys]
    if g[0]!='g': r+=[Image.new('RGB',(int(H*.45),H),'#778')]*2
    o=Image.new('RGB',(sum(i.width for i in r),H)); x=0
    for i in r: o.paste(i,(x,0)); x+=i.width
    cells.append(o)
W_=max(c.width for c in cells); n=-(-len(cells)//per); o=Image.new('RGB',(W_*per,H*n))
for i,c in enumerate(cells): o.paste(c,((i%per)*W_,(i//per)*H))
o.save(av[1],quality=88); print(o.size)
