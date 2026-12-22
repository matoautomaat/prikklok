# cmp.py out.jpg [tag] name=photo ...   photo left, game right (photo '-' = ref/<name>.jpg)
import sys; from PIL import Image
D='/tmp/claude-0/s/315604982439/scratchpad/r2_outside/'; R='/tmp/claude-0/s/315604982439/scratchpad/resto/'
out,tag=sys.argv[1:3]; rows=[]
for a in sys.argv[3:]:
    n,p=(a.split('=')+['-'])[:2]; g=Image.open(f'{D}shots/{n}_{tag}.png').convert('RGB'); f=Image.open(f'{D}ref/{n}.jpg' if p=='-' else R+p).convert('RGB'); h=600; g=g.resize((round(g.width*h/g.height),h)); f=f.resize((round(f.width*h/f.height),h)); rows.append((f,g))
W=max(a.width+b.width for a,b in rows)+8; o=Image.new('RGB',(W,len(rows)*608)); [ (o.paste(a,(0,i*608)),o.paste(b,(a.width+8,i*608))) for i,(a,b) in enumerate(rows)]; o.save(D+out,quality=88)
