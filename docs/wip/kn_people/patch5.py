p='/home/user/prikklok-kin/web/sky/echo/village.js'; s=open(p).read()
a="        if (mug) P.put('mug', rain ? null : 'R');"; assert s.count(a)==1
s=s.replace(a,"        if (!fire && Q.has.has('lantern')) { const dark = night > 0.45; P.put('lantern', dark ? [s.x + s0 * 0.62 - c0 * 0.30, s.y + 0.352, s.z + c0 * 0.62 + s0 * 0.30, 0.4] : null); P.glow += ((dark ? 1 : 0) - P.glow) * min(1, Q.dt * 2); }\n"+a)
open(p,'w').write(s)
