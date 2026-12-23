# builds kn_cf/cand = release/joined + ONLY finds, clothes and Asami. python mk.py ; says NOT FOUND / CONFLICT when a line moved
import subprocess, os, re, shutil
K='/home/user/prikklok-kin'; S='/tmp/claude-0/s/315604982439/scratchpad/kn_cf'; C=S+'/cand'; J='release/joined'; B='86c3743'
def git(*a): return subprocess.run(['git','-C',K,*a],capture_output=True)
shutil.rmtree(C,ignore_errors=True); os.makedirs(C); subprocess.run(f'git -C {K} archive {J} web tests supabase art/sky | tar x -C {C}',shell=True,check=True)
j=lambda f: git('show',f'{J}:{f}').stdout.decode(); b=lambda f: git('show',f'{B}:{f}').stdout.decode(); rd=lambda f: open(f'{K}/{f}',encoding='utf8').read()
def wr(f,t): os.makedirs(os.path.dirname(f'{C}/{f}'),exist_ok=True); open(f'{C}/{f}','w',encoding='utf8').write(t)
def cp(f): os.makedirs(os.path.dirname(f'{C}/{f}'),exist_ok=True); shutil.copy(f'{K}/{f}',f'{C}/{f}')
import glob
os.chdir(K)
OWN=['web/sky/echo/'+x for x in ('finds.js','finds_hints.js','finds_shapes.js','book_finds.js','joinfilm.js','rules/treasures.js','rules/wear.js')]+['web/sky/wear.js','supabase/functions/echo/rules/treasures.js','supabase/functions/echo/rules/wear.js',
 'tests/echo/treasures.test.mjs','tests/sky/finds.test.mjs','tests/sky/finds_play.test.mjs','tests/sky/heroes.test.mjs','tests/sky/wear.test.mjs','web/sky/assets/asami.pack']+glob.glob('art/sky/people_parts/asami_*.py')+glob.glob('art/sky/wear*')\
 +glob.glob('web/sky/assets/wear*')+glob.glob('web/sky/assets/people/*asami*')+[f'web/sky/assets/people/{w}_{n}{q}.webp' for w in ('lan','bo','xin') for n in (6,7) for q in ('','s','f')]+[f'web/sky/assets/people/silk_{n}.webp' for n in range(6,12)]
for f in OWN: cp(f)
def merge(f,how=None):
    """three-way; how: what to do with a piece that both changed: 'ours', 'theirs', or a function(ours, theirs, number)"""
    for n,t in (('m',rd(f)),('b',b(f)),('j',j(f))): open(f'{S}/_{n}','w',encoding='utf8').write(t)
    t=subprocess.run(['git','merge-file','-p','-L','M','-L','B','-L','J',f'{S}/_m',f'{S}/_b',f'{S}/_j'],capture_output=True).stdout.decode(); n=[0]
    def fix(m):
        n[0]+=1; o,h=m.group(1),m.group(2)
        if how=='ours': return o
        if how=='theirs': return h
        if callable(how): return how(o,h,n[0])
        print('CONFLICT',f); return m.group(0)
    wr(f,re.sub(r'<<<<<<< M\n(.*?)=======\n(.*?)>>>>>>> J\n',fix,t,flags=re.S))
def put(t,L,f=''):
    for a,q in L:
        if t.count(a)!=1: print('NOT FOUND ONCE',f,t.count(a),a[:90])
        t=t.replace(a,q,1)
    return t
# main.js: the lines of the live version with ours put in
FD=re.search(r" const fd = guard\('finds'.*?fd\.use\(\); \} \}\);",rd('web/sky/main.js')).group(0)
def main(o,h,i):
    if "'dragons'" in h and 'function close' in h: return put(h,[("'dragons', 'night'","'dragons', 'finds', 'night'")],'close')
    if "guard('alive', o => o.near)" in h: return h.rstrip('\n')+FD+'\n'
    if "guard('dragons', o => o.update" in h: return put(h,[("guard('dragons', o => o.update(dt, w.camera));","guard('dragons', o => o.update(dt, w.camera)); guard('finds', o => o.update(dt, w.camera, w.look.U.night.value));")],'draw')
    if 'const FILES' in h: return put(h,[("['night', 'createNight']]","['night', 'createNight'], ['finds', 'createFinds']]"),(" : k === 'dragons' ?"," : k === 'finds' ? { lens: lent } : k === 'dragons' ?")],'files')
    print('CONFLICT main',i,h[:200]); return h
merge('web/sky/main.js',main)
merge('web/sky/people.js',lambda o,h,i: o if 'TWINS' in o else print('CONFLICT people',h[:100]) or h)
for f in ('web/sky/icons.js','web/sky/texts.js','web/sky/sky.css','web/sky/echo/book.js','web/sky/echo/store.js'):
    def add(o,h,i,f=f):
        hl=[x for x in h.split('\n') if x.strip()]; ol=o.split('\n')
        if 'scan: (s, a, now)' in o: return h
        return o+''.join(x+'\n' for x in hl if x not in ol)
    merge(f,add)
for f in ('web/sky/profile.js','web/sky/places/isles.js','web/sky/echo/crowd_body.js','web/sky/echo/rules/core.js','supabase/functions/echo/rules/core.js','web/sky/look.js','tests/sky/isles.test.mjs','tests/sky/play.test.mjs'): merge(f)
print(subprocess.run(f'diff -rq {C}/web /home/user/prikklok-kin/web | grep -v "Only in {C}" | head -60; grep -rln "<<<<<<<\\|kwaki" {C}/web/sky {C}/supabase {C}/tests | head',shell=True,capture_output=True).stdout.decode())
