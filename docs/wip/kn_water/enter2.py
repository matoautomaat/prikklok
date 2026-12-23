# lampio in the game: python3 enter2.py ; out again: python3 enter2.py undo   (one line in each shared file, read again at that moment)
import sys; sys.path.insert(0,'/tmp/claude-0/s/315604982439/scratchpad/kn_water'); import over2
W='/home/user/prikklok-kin/web/sky/echo/'; U='undo' in sys.argv
def put(p,find,new,after=False):
    t=open(W+p).read()
    if U: assert t.count(new)==1,(p,'undo'); t=t.replace(new,''); print('out',p)
    elif new in t: print('there',p); return
    else: assert t.count(find)==1,(p,find,t.count(find)); t=t.replace(find,find+new if after else new+find); print('ok',p)
    open(W+p,'w').write(t)
put('rules/species.js','];\n\nexport const BY_ID',over2.SP)
put('rules/moves.js',"  mosso: ['leafbrush'",over2.LE)
put('beasts/_stand.js',"  kwaki: ['#2E8F72'","  lampio: ['#FFF1D6', '#FFFDF2', '#F2643C', '#E5AE45', ['#231544', '#3E2A78']],\n")
put('music.js',"    mosso: [() => [v(0, 0.24","    lampio: [() => [w(0, 0.12, 420, 760, 0.6), w(0.16, 0.14, 520, 940, 0.55), chime(0.3, 79, 1.0, 0.09), N({ t: 0.05, d: 0.35, f: 2400, f2: 3600, q: 0.7, g: 0.05, a: 0.08, w: 14 })], () => [many(4, i => w(i * 0.11, 0.09, 460 + i * 90, 800 + i * 120, 0.5)), chime(0.42, 84, 0.9, 0.09)], () => [w(0, 0.22, 400, 620, 0.5, { a: 0.05 }), chime(0.12, 76, 0.8, 0.06)], 420],\n")
put('wild.js',"const NIGHT = { ","lampio: 1, ",True)
put('wild.js',"WETTISH = { ","lampio: 0.5, ",True)
put('touch_wonder.js',"  lotil: { day: [","  lampio: { day: [['paper lights', { lanterns: 6 }], ['a fish of light', { draw: 'fish', color: '#ffb866', glow: 1.4 }]], great: ['the fish swims away', { draw: 'fish', color: '#ffb866', glow: 1.6, swim: 1, lanterns: 14 }] },\n")
