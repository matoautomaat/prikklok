p='/home/user/prikklok-kin/web/sky/echo/village.js'; s=open(p).read()
for a,b in [
 ("      while (!Q.out) {\n        if (leg === 0)","      while (!Q.out || Q.gone) {\n        if (leg === 0)"),
 ("if (O.plan?.[0] !== Q.plan[0] && O.in) {","if (O.in) {"),
 ("Q.in = true; yield* inside(Q)","Q.in = true; Q.came = false; yield* inside(Q)"),
 ("yield* outside(Q); Q.in = false; Q.lamp = 1; yield* turn","Q.came = true; yield* outside(Q); Q.in = false; Q.lamp = 1; yield* turn"),
 ("while (O.gone) yield;","while (O.in && !O.came) yield;"),
 (" Q.key_ = Q.out;",""),
 ("|| l[0] === 'dry' || l[0] === 'feed' ? null","|| l[0] === 'dry' || l[0] === 'feed' || l[0] === 'eat' ? null"),
]:
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
open(p,'w').write(s)
