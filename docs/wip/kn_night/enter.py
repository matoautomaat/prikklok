import subprocess
R='/home/user/prikklok-kin/'; W=R+'web/sky/echo/'
def ed(f,a,b,mark):
    t=open(f).read()
    if mark in t: print('there',f); return
    assert t.count(a)==1,(f,a,t.count(a)); open(f,'w').write(t.replace(a,b))
subprocess.run(['python3','/tmp/claude-0/s/315604982439/scratchpad/kn_night/oeli_add.py',R],check=True)
ed(W+'wild.js','NIGHT = { ','NIGHT = { oeli: 1, ','oeli: 1')
ed(W+'beasts/_stand.js',"  zegella: ['#E58E78'","  oeli: ['#50446F', '#F5E6CB', '#C86E9E', '#272040', ['#54300F', '#F0B02A']],\n  zegella: ['#E58E78'","  oeli: [")
# low and round, twice; a rustle of paper when the fans go
ed(W+'music.js',"    zijdra: [() => [w(0, 0.75, 520","""    oeli: [() => [w(0, 0.2, 470, 520, 0.7, { a: 0.05, h: [1, 0.3, 0.1] }), w(0.36, 0.55, 540, 430, 0.7, { a: 0.08, vib: 0.014, vr: 6, h: [1, 0.3, 0.1] }), N({ t: 0.3, d: 0.22, f: 3200, f2: 5200, q: 0.6, g: 0.07, a: 0.05, w: 30 })], () => [many(3, i => w(i * 0.17, 0.13, 500 + i * 60, 570 + i * 60, 0.65, { a: 0.03, h: [1, 0.3, 0.1] })), many(3, i => N({ t: 0.05 + i * 0.17, d: 0.12, f: 2600, f2: 4800, q: 0.7, g: 0.09, a: 0.04 })), chime(0.5, 93, 0.8, 0.1)], () => [w(0, 0.24, 460, 640, 0.6, { p: 1.8, a: 0.05, h: [1, 0.3, 0.1] })], 330],
    zijdra: [() => [w(0, 0.75, 520""","    oeli: [() =>")
