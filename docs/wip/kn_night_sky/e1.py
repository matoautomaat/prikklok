p='/home/user/prikklok-kin/web/sky/stars.js'; s=open(p).read()
s=s.replace("""const F = v => `vec3( ${v.map(q => q.toFixed(4)).join(', ')} )`;""","""const F = v => `vec3( ${v.map(q => q.toFixed(4)).join(', ')} )`, UP = (b => { const v = [-b[1] * b[0], 1 - b[1] * b[1], -b[1] * b[2]], l = Math.hypot(...v); return v.map(q => q / l); })(BAND), SIDE = [BAND[1] * UP[2] - BAND[2] * UP[1], BAND[2] * UP[0] - BAND[0] * UP[2], BAND[0] * UP[1] - BAND[1] * UP[0]];""")
a=s.index("vec2 p = vec2( dot( n,"); b=s.index("; vec4 a = texture2D( brush, p * 0.62")
s=s[:a]+"vec2 p = vec2( atan( dot( n, ${F(SIDE)} ), dot( n, ${F(UP)} ) ), d * 1.2 )"+s[b:]
open(p,'w').write(s)
