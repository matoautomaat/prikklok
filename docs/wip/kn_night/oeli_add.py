# python3 oeli_add.py <folder with web/> : puts oeli in species.js and LEARN (only when it is not there)
import sys
R=sys.argv[1]+'/web/sky/echo/rules/'
f=R+'species.js'; t=open(f).read()
if "S('oeli'" not in t:
    a="];\n\nexport const BY_ID"; assert t.count(a)==1
    t=t.replace(a,"""  S('oeli', 'dusk', 'support', 'rare', 'bird', 'lanternhop',
    [st('Oeli', '扇鸮', 94, 52, 46, 64, 0.5, 0.3), st('Waaieroel', '月扇鸮', 139, 77, 65, 88, 1.15, 0.48)],
    { homes: { grove: 1.6, moon: 4, crags: 0.6 }, times: { night: 3.4, dusk: 2, morning: 0.2, noon: 0.1 }, grows: { level: 12, shards: 16 }, note: ['Klapt haar vleugels open, en het is nacht.', '翅膀一展开，夜色就来了。'] }),
"""+a); open(f,'w').write(t)
f=R+'moves.js'; t=open(f).read()
if "  oeli: [" not in t:
    a="  inkra: ['duskpaw'"; assert t.count(a)==1
    t=t.replace(a,"  oeli: ['fireflies', 'featherflick', 'lanternhop', 'cradlewind', 'moonsip', 'nightcoat', 'inkcloud', 'fallingstar'],\n"+a); open(f,'w').write(t)
