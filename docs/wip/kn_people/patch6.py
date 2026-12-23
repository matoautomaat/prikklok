R='/home/user/prikklok-kin/web/sky/echo/'
p=R+'village_body.js'; s=open(p).read()
for a,b in [("if ( diffuseColor.a < 0.45 ) gl_FragColor.rgb = diffuseColor.rgb * 1.5 + 0.08;","if ( vColor.a < 0.45 ) gl_FragColor.rgb = mix( gl_FragColor.rgb, pow( clamp( diffuseColor.rgb * 1.3 + vec3( 0.10, 0.05, 0.0 ), 0.0, 1.0 ), vec3( 0.4545 ) ), max( skNight, 0.35 ) ); /* a burning lantern. Not diffuseColor.a: three makes that 1 for what is not transparent */"),
 (") * 1.34 + vec3( 0.05, 0.02, 0.02 ); shade = mix( shade, k, skK )",") * 1.34 + vec3( 0.05, 0.02, 0.02 ) * ( 1.0 - 0.9 * skNight ); shade = mix( shade, k, skK )")]:
    assert s.count(a)==1,a; s=s.replace(a,b)
open(p,'w').write(s)
p=R+'village.js'; s=open(p).read()
a="      if (Q.fast) { Q.fast = false; Q.P.snap(); } meet(Q, Q.dt);"; assert s.count(a)==1
s=s.replace(a,"      { const P = Q.P, O = Q.plan?.[0] === 'with' ? by[Q.plan[1]].P : null, lamp = max(P.glow, O && O.d - P.d < 3 && hypot(O.x - P.x, O.z - P.z) < 2 ? O.glow * 0.8 : 0), indoors = Q.in && P.x < AT.x - 0.4 ? 0.85 : 0; P.room += (max(indoors, 0.30 * lamp * night) - P.room) * min(1, Q.dt * 3); } // the lantern lights who carries it; and the lamps of the house\n"+a)
a="tags(dt); sitting(dt);"; assert s.count(a)==1
s=s.replace(a,"tags(dt); sitting(dt); B.light(n);")
open(p,'w').write(s)
