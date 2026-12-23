# changes numbers of moves in moves.js:  python3 mv.py "brambles power=16 uses=6 wait=95 eff={ guard: 0.65 }" ...
import re,sys
p='/home/user/prikklok-turtle/web/sky/echo/rules/moves.js'; s=open(p).read()
for a in sys.argv[1:]:
    id,rest=a.split(' ',1); eff=None
    if 'eff=' in rest: rest,eff=rest.split('eff=')
    d=dict(x.split('=') for x in rest.split())
    pat=re.compile(r"(  M\('%s', .*?\], '\w+', )(\d+), (\d+), (\d+), (null|\{.*?\}), (\[')"%id); m=pat.search(s); assert m,id
    s=s[:m.start()]+m.group(1)+f"{d.get('power',m.group(2))}, {d.get('uses',m.group(3))}, {d.get('wait',m.group(4))}, {eff or m.group(5)}, "+m.group(6)+s[m.end():]
open(p,'w').write(s)
