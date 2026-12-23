import subprocess, os, re, shutil, sys
K='/home/user/prikklok-kin'; S='/tmp/claude-0/s/315604982439/scratchpad/kn_check'; C=S+'/cand'; J='release/joined'; B='86c3743'
def git(*a, inp=None): return subprocess.run(['git','-C',K,*a],capture_output=True,input=inp)
shutil.rmtree(C,ignore_errors=True); os.makedirs(C)
p=subprocess.run(f'git -C {K} archive {J} web tests supabase art/sky | tar x -C {C}',shell=True)
def j(f): return git('show',f'{J}:{f}').stdout.decode()
def rd(f): return open(f'{K}/{f}',encoding='utf8').read()
def b(f): return git('show',f'{B}:{f}').stdout.decode()
def wr(f,t):
    os.makedirs(os.path.dirname(f'{C}/{f}'),exist_ok=True); open(f'{C}/{f}','w',encoding='utf8').write(t)
def cp(f):
    os.makedirs(os.path.dirname(f'{C}/{f}'),exist_ok=True); shutil.copy(f'{K}/{f}',f'{C}/{f}')
def merge(f,mine,prefer=None): # mine: our version of the file made from base; joined on top
    for n,t in (('m',mine),('b',b(f)),('j',j(f))): open(f'{S}/_{n}','w',encoding='utf8').write(t)
    r=subprocess.run(['git','merge-file','-p',*(['--'+prefer] if prefer else []),f'{S}/_m',f'{S}/_b',f'{S}/_j'],capture_output=True); 
    if r.returncode: print('CONFLICT',f,r.returncode)
    wr(f,r.stdout.decode())
OWN={'dex':['web/sky/echo/dex.js','web/sky/echo/book_dex.js','web/sky/echo/nametag.js','tests/sky/dex.test.mjs'],
 'stars':['web/sky/stars.js','web/sky/echo/night.js','tests/sky/stars.test.mjs'],
 'people':['web/sky/echo/village.js','web/sky/echo/village_who.js','web/sky/echo/village_body.js','web/sky/echo/village_things.js','web/sky/assets/village.pack','web/sky/assets/village.webp','web/sky/assets/village_s.webp','art/sky/village.py','tests/sky/village.test.mjs'],
 'touch':['web/sky/echo/touch.js','web/sky/echo/touch_skin.js','web/sky/echo/touch_body.js','web/sky/echo/touch_wonder.js','tests/sky/touch.test.mjs'],
 'dragon':['web/sky/echo/dragons.js','web/sky/assets/dragons.pack','web/sky/assets/dragons.webp','web/sky/assets/dragons_s.webp','art/sky/dragons.py','tests/sky/dragons.test.mjs']}
for l in OWN.values():
    for f in l: cp(f)
# files of which every change belongs to the five
WHOLE=['web/sky/look.js','web/sky/nature.js','web/sky/world.js','web/sky/fx.js','web/sky/echo/lights.js','web/sky/echo/guide.js','web/sky/echo/beasts.js','web/sky/echo/beasts/_acts.js','web/sky/echo/beasts/_skin.js','web/sky/echo/faces.js','web/sky/echo/rules/wilds.js']
for f in WHOLE: merge(f,rd(f),'ours' if f.endswith('faces.js') else None)
def sub(f,L,src=None): # take away what is of others from our version
    t=src or rd(f)
    for a,q in L:
        if a not in t: print('NOT FOUND',f,a[:80]); continue
        t=t.replace(a,q)
    merge(f,t)
sub('web/sky/main.js',[("import { allowed } from './echo/rules/wear.js';\n",''),("import { PERSON } from './echo/rules/treasures.js';\n",''),
 ("  if (store.state.owned) save.setLook(allowed(save.look, store.state.owned.wear)); // only clothes you found\n",''),
 ("  if (store.state.owned && PERSON[save.look.who] && !store.state.owned.people?.includes(save.look.who)) save.setLook({ who: 'lan' }); // and only people who came along\n",''),
 ("'dragons', 'finds', 'night'","'dragons', 'night'"),(" guard('finds', o => o.update(dt, w.camera, w.look.U.night.value));",''),(", ['finds', 'createFinds']",''),(" : k === 'finds' ? { lens: lent }",''),
 (" const fd = guard('finds', o => o.near); if (fd) put(fd.d - 0.4, 'finds.' + fd.id, { icon: fd.icon, label: fd.label, name: fd.name, do: () => { if (fd.d > 0.5) face(fd); fd.use(); } });",'')])
def add(f,hunks): # base + only these lines: [(old line start, new)]
    t=b(f)
    for a,q in hunks:
        if a not in t: print('NOT IN BASE',f,a[:90]); continue
        t=t.replace(a,q,1)
    merge(f,t)
# only a line
merge('tests/sky/sound.test.mjs',rd('tests/sky/sound.test.mjs'))
sk=rd('web/sky/people.js'); add('web/sky/people.js',[("c.motion.update(p, dt, t, extra); mood(c, extra, dt);","c.motion.update(p, dt, t, extra); extra?.body?.(c, dt); mood(c, extra, dt); // body: who bends down to an animal (echo/touch.js)"),
 ("export const UMBRELLAS = 6;","export const twin = { away: '' }; // who of the village stays away because you are him: nobody yet\nexport const UMBRELLAS = 6;")])
def blk(t,a,z): i=t.index(a); return t[i:t.index(z,i)]
pr=rd('web/sky/profile.js'); add('web/sky/profile.js',[(blk(b('web/sky/profile.js'),"const names = v","\n")+"\n",blk(b('web/sky/profile.js'),"const names = v","\n")+"\n"+blk(pr,"const marks = v","\n")+"\n")])
t=open(C+'/web/sky/profile.js',encoding='utf8').read()
L=pr.split('\n'); d=[x for x in L if 'dex: marks(r.dex)' in x][0]; g=[x for x in L if 'get dex()' in x][0]; pd=L[L.index(d)-1]; pg=L[L.index(g)-1]
for prev,new in ((pd,d),(pg,g)):
    if prev not in t: print('profile prev',prev)
    t=t.replace(prev,prev+'\n'+new,1)
wr('web/sky/profile.js',t)
ic=rd('web/sky/icons.js').split('\n'); ic=[x for x in ic if not x.strip().startswith('luck: P(')]; merge('web/sky/icons.js','\n'.join(ic))
tx=rd('web/sky/texts.js').split('\n'); out=[]; skip=False
for x in tx:
    if 'what you find once (echo/finds.js)' in x or re.match(r"\s*'(find|wear)\.",x): continue
    out.append(x.replace("'who.xin': ['Xin', 'Xin'], 'who.asami': ['Asami', '朝美'],","'who.xin': ['Xin', 'Xin'],"))
merge('web/sky/texts.js','\n'.join(out))
cs=rd('web/sky/sky.css'); i=cs.index('/* ---- the monster book (echo/book_dex.js)'); z=cs.index('/* ---- what you find once (echo/book_finds.js)'); merge('web/sky/sky.css',b('web/sky/sky.css').rstrip('\n')+'\n\n'+cs[i:z].rstrip('\n')+'\n')
for d in ('web/sky/echo/rules/','supabase/functions/echo/rules/'):
    f=d+'core.js'; add(f,[("import { wildById, wildsAt,","import { wildById, wildThen, wildsAt,"),(blk(b(f),"      const w = wildFor(p, x.args.wild, now);\n      if (!w) no('gone');\n      x.star(w.species, 'seen'","    },"),blk(rd(f),"      const w = wildFor(p, x.args.wild, now), was","    },"))])
cp('supabase/functions/echo/rules/wilds.js')
f='web/sky/echo/store.js'; s=rd(f); add(f,[("canMake, make }","canMake, make, meetingStars, withStars }"),("scan: s => s, trial",blk(s,"scan: (s, a, now)",", trial")+", trial")])
# the book: ours without the wardrobe and without the people to find
f='web/sky/echo/book.js'; t=rd(f); bb=b(f)
for a in ("import { PERSON, found } from './rules/treasures.js';\n","import { MEET, CHEST, bustOf, shapeOf } from './finds_hints.js';\n","import { wearList } from './book_finds.js';\n","import { WEAR, WEAR_ID, FREE } from './rules/wear.js';\n"): assert a in t; t=t.replace(a,'')
l=t.split('\n'); keep=[]; cut=False
for x in l:
    if x.strip().startswith('const mayBe = k'): continue
    if '// your clothes: a row for' in x: cut=True
    if cut:
        if x.strip().startswith('function putOn('): cut=False
        continue
    if x.strip().startswith('else if (d.shut)') or x.strip().startswith('else if (d.wear)'): continue
    keep.append(x)
t='\n'.join(keep); i=t.index('const l = save.look, s = save.settings;'); i=t.rindex('    me()',0,i); e=t.index('\n    },',i); i0=bb.index('    me()'); e0=bb.index('\n    },',i0); t=t[:i]+bb[i0:e0]+t[e:]
merge(f,t)
