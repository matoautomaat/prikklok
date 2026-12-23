# makes the entry of a new animal in copies (over/), so it can be looked at before it is in the game: python3 over.py ; then node sheet.cjs lotil
import os,re
R='/home/user/prikklok-kin/web/'; O=os.path.dirname(os.path.abspath(__file__))+'/over/'
def put(p,f):
    t=open(R+p).read()
    if "'lotil'" in t or ' lotil:' in t: return
    os.makedirs(os.path.dirname(O+p),exist_ok=True); open(O+p,'w').write(f(t))
SP="""  S('lotil', 'bloom', 'guardian', 'uncommon', 'quad', 'gardenwall',
    [st('Lotil', '荷叶龟', 116, 50, 56, 38, 0.55, 0.36), st('Vijveron', '荷塘龟', 175, 74, 83, 49, 0.95, 0.95)],
    { homes: { meadow: 1, falls: 1.6, grove: 1.2 }, times: { morning: 1.6, noon: 1.2 }, weather: { rain: 1.8 }, note: ['Bij regen blijft hij droog onder zijn eigen blad.', '下雨时，躲在自己的荷叶下就不会湿。'] }),
"""
if __name__=='__main__': put('sky/echo/rules/species.js',lambda t:t.replace('];\n\nexport const BY_ID',SP+'];\n\nexport const BY_ID'))
