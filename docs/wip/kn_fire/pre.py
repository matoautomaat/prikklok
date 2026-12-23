# the lines a new animal needs, put into copies (over/) of the shared files; `python3 pre.py` ; sheet and game here read over/ first. `python3 pre.py real <id>` puts them in the project
import os, sys
R='/home/user/prikklok-kin/'; O=os.path.dirname(os.path.abspath(__file__))+'/over/'; E='web/sky/echo/'
real=len(sys.argv)>1 and sys.argv[1]=='real'; ids=sys.argv[2:] if real else (sys.argv[1:] or ['snippo','trommo'])
import new
def put(f, id, find, line, after=True):
    src=R+f if real else O+f
    if not real and not os.path.exists(src) or not real and f not in seen: os.makedirs(os.path.dirname(src),exist_ok=True); open(src,'w').write(open(R+f).read()); seen.add(f)
    t=open(src).read()
    if line.strip() in t: return
    assert t.count(find)==1,(f,find,t.count(find)); t=t.replace(find, find+line if after else line+find); open(src,'w').write(t); print(id,f)
seen=set()
for id in ids:
    for f,find,line,after in new.LINES[id]: put(E+f,id,find,line,after)
