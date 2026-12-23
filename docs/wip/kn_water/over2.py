# lampio in copies (over/) only: python3 over2.py
import os
R='/home/user/prikklok-kin/web/'; O=os.path.dirname(os.path.abspath(__file__))+'/over/'
SP="""  S('lampio', 'tide', 'attacker', 'rare', 'serpent', 'fireflies',
    [st('Lampio', '灯笼鲤', 85, 53, 44, 60, 0.55, 0.36), st('Karpion', '鱼灯鲤', 125, 77, 62, 80, 1.0, 0.8)],
    { homes: { falls: 1.6, moon: 1, meadow: 0.5 }, times: { dusk: 2, night: 1.8, noon: 0.4 }, note: ['Hij zwemt door de lucht. Zijn lichtje gaat nooit uit.', '它在空中游来游去，肚子里的灯从不熄灭。'] }),
"""
LE="  lampio: ['puddletap', 'spoutbeam', 'fireflies', 'rainveil', 'dewsip', 'wicktap', 'undertow', 'springtide'],\n"
def make():
    for p,f,n in (('sky/echo/rules/species.js','];\n\nexport const BY_ID',SP),('sky/echo/rules/moves.js',"  mosso: ['leafbrush'",LE)):
        t=open(R+p).read(); assert t.count(f)==1; os.makedirs(os.path.dirname(O+p),exist_ok=True); open(O+p,'w').write(t if "lampio" in t else t.replace(f,n+f))
if __name__=='__main__': make()
