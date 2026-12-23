p='/home/user/prikklok-kin/web/sky/echo/village.js'; s=open(p).read()
for a,b in [
 ("P.put('box', null); P.put('lantern', null); Q.box = false; Q.plan = ['sit', k, n];","P.put('lantern', null); Q.plan = ['sit', k, n];"),
 ("yield* DO.sit(Q, k, n); Q.plan = l; Q.till = 0; } else","yield* DO.sit(Q, k, n); Q.plan = l; Q.till = 0; Q.box = false; P.put('box', null); } else"),
 ("fire = k.startsWith('log'), mug","fire = k.startsWith('log'), c0 = cos(s.yaw), s0 = sin(s.yaw); if (Q.box) Q.P.put('box', [s.x + 0.31 * c0 + 0.06 * s0, s.top + 0.247, s.z - 0.31 * s0 + 0.06 * c0, s.yaw]); const mug"),
]:
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
open(p,'w').write(s)
