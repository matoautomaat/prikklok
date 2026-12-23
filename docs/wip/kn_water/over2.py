# lampio in copies (over/) only: python3 over2.py
import os
R='/home/user/prikklok-kin/web/'; O=os.path.dirname(os.path.abspath(__file__))+'/over/'
SP="""  S('lampio', 'tide', 'support', 'rare', 'serpent', 'lanternhop',
    [st('Lampio', '灯笼鲤', 96, 54, 47, 65, 0.55, 0.36), st('Karpion', '鱼灯鲤', 141, 79, 67, 88, 1.0, 0.8)],
    { homes: { falls: 1.6, moon: 1, meadow: 0.5 }, times: { dusk: 2, night: 1.8, noon: 0.4 }, note: ['Hij zwemt door de lucht. Zijn lichtje gaat nooit uit.', '它在空中游来游去，肚子里的灯从不熄灭。'] }),
"""
LE="  lampio: ['puddletap', 'spoutbeam', 'lanternhop', 'fireflies', 'dewsip', 'wicktap', 'undertow', 'springtide'],\n"
def make():
    for p,f,n in (('sky/echo/rules/species.js','];\n\nexport const BY_ID',SP),('sky/echo/rules/moves.js',"  mosso: ['leafbrush'",LE)):
        t=open(R+p).read(); assert t.count(f)==1; os.makedirs(os.path.dirname(O+p),exist_ok=True); open(O+p,'w').write(t if "lampio" in t else t.replace(f,n+f))
if __name__=='__main__': make()
