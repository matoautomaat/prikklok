# puts lotil in the game: one line in each shared file, read again at that moment
import re,sys; sys.path.insert(0,'/tmp/claude-0/s/315604982439/scratchpad/kn_water'); import over
W='/home/user/prikklok-kin/web/sky/echo/'
def put(p,find,new,mark,after=False):
    t=open(W+p).read()
    if mark in t: print('there',p); return
    assert t.count(find)==1,(p,find,t.count(find)); t=t.replace(find,find+new if after else new+find); open(W+p,'w').write(t); print('ok',p)
put('rules/species.js','];\n\nexport const BY_ID',over.SP,"S('lotil'")
put('rules/moves.js',"  mosso: ['leafbrush'","  lotil: ['leafbrush', 'pollenpuff', 'gardenwall', 'puddletap', 'springsap', 'mirrorpond', 'blossomfall', 'oldtrunk'],\n","  lotil: [")
put('beasts/_stand.js',"  kwaki: ['#2E8F72'","  lotil: ['#EFCB8E', '#F9E8BF', '#74B84A', '#5E4938', ['#2A1712', '#BC661E']],\n",'  lotil: [')
put('beasts/_stand.js',"    else if (id === 'dakko') {","    else if (id === 'lotil') { ball('spine', 0, 0.66, -0.06, 0.4, 0.26, 0.5, second, { gloss: 60 }); ball('spine', 0, 1.06, -0.06, 0.03, 0.16, 0.03, '#5E9A3C'); ball('spine', 0, 1.26, -0.06, 0.09, 0.13, 0.09, '#F29DB2'); }\n","id === 'lotil'")
put('music.js',"    mosso: [() => [v(0, 0.24","    lotil: [() => [v(0, 0.3, [250, 300, 235], 'uo', 0.9, 0.2), v(0.34, 0.36, [280, 350, 260], 'oua', 0.8, 0.2), w(0.2, 0.07, 620, 1350, 0.4), w(0.74, 0.08, 760, 1600, 0.32)], () => [many(3, i => v(i * 0.18, 0.15, [270 + i * 35, 345 + i * 35, 300 + i * 35], 'uo', 0.9, 0.2)), many(4, i => w(0.1 + i * 0.13, 0.06, 640 + i * 130, 1300 + i * 170, 0.3))], () => [v(0, 0.34, [240, 255, 370], 'uo', 0.9, 0.2), w(0.16, 0.07, 700, 1450, 0.3)], 230],\n",'    lotil: [')
put('wild.js',"WETTISH = { ","lotil: 1, ","WETTISH = { lotil",True)
