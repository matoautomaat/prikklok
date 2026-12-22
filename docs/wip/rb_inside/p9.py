D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b in L:
        assert a in s, a[:90]
        s=s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('art/sky/resto_in.py',[
("(.004, y+.105*s)], 6, (x, 0, z), 'glass', [.22, .3, .45])","(.004, y+.105*s)], 5, (x, 0, z), 'glass', [.22, .3, .45])"),("(.031*s, y+.23*s)], 9, (x, 0, z)","(.031*s, y+.23*s)], 8, (x, 0, z)"),
("for i in range(26): zz = bz0+.25+i*(bz1-bz0-.5)/25; [lathe(gl, [(.030*1.1, yy), (.041*1.1, yy+.05), (.033*1.1, yy+.09), (.005, yy+.11), (.005, yy+.19), (.033, yy+.20)], 5, (cx+dx, 0, zz), 'glass', [.8, .4, .35, .4, .5, .6]) for dx, yy in ((.22, cy0-.235),)]","for i in range(24): zz, yy = bz0+.25+i*(bz1-bz0-.5)/23, cy0-.235; lathe(gl, [(.033, yy), (.045, yy+.06), (.005, yy+.11), (.005, yy+.19), (.033, yy+.20)], 5, (cx+.22, 0, zz), 'glass', [.8, .38, .4, .5, .6])"),
("# ------------------------------------------------------------------ the light: from every point","""# the same dishes with few triangles, for tables further away
def far(k, tex, r=.135, h=.03, bowl=0, y=.009, rr=.092): p = pile('far_'+k); lathe(p, [(r*.5, 0), (r, bowl), (r*.9, bowl*.7)] if bowl else [(r*.6, 0), (r, .02), (0, .008)], 9, (0, 0, 0), 'yellow' if k == 'dumplings' else 'porcelain' if bowl else 'plate', shiny(.6), plan=None if bowl else 2*r); heap(k, rr, h, y, tex, n=8, rings=2, rough=.1, p=p)
far('noodles', 'noodle', h=.04); far('curry', 'curry', .105, .014, .055, .036); far('rice', 'rice', h=.048); far('babi', 'babi'); far('scampi', 'wok', h=.035); far('dumplings', part('crisp', 0, .52, 1, .98), .10, .02, .044, .03); far('soup', 'broth', .09, .004, .068, .048, .08); far('duck', 'duck'); far('rolls', 'crisp', h=.035)
p = pile('far_drink'); lathe(p, [(.028, 0), (.0335, .112), (0, .113)], 6, (0, 0, 0), 'orange', glow(.15)); lathe(p, [(.0335, .112), (.034, .136)], 6, (0, 0, 0), 'ice', shiny(1))

# ------------------------------------------------------------------ the light: from every point"""),
])
patch('web/sky/echo/resto_in.js',[
("/^(plate_|food_|napkin)/","/^(plate_|food_|far_|napkin)/"),
("let stale = true, roomV = 0, roomI = 0;","let stale = true, roomV = 0, roomI = 0; const eye = new THREE.Vector3(), here = new THREE.Vector3();"),
("put('napkin', s, 1, 0.06); continue; } put('plate_'","put('napkin', s, 1, 0.06); continue; } if (Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z) > 6.5) { put('far_' + f[0], s); continue; } put('plate_'"),
("    if (!on) return; if (stale) lay();","    if (!on) return; group.updateWorldMatrix(true, false); U.uSite.value.copy(group.matrixWorld).invert();\n    if (cam && served.size && here.copy(cam.position).applyMatrix4(U.uSite.value).distanceToSquared(eye) > 2) { eye.copy(here); stale = true; } // near dishes in full, further ones simple\n    if (stale) lay();"),
("    group.updateWorldMatrix(true, false); U.uSite.value.copy(group.matrixWorld).invert();\n  }","  }"),
])
