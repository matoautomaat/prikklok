p='/home/user/prikklok-giants/web/sky/echo/duel.js'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("import { clear, heading } from '../camera.js';","import { clear, heading } from '../camera.js';\nimport { lensAt } from '../lens.js';")
r("if (s.kind === 'land' && !s.gone && s.sd(x, z) < 0.4) {","if (s.kind === 'land' && !s.storey && !s.gone && s.sd(x, z) < 0.4) {")
r("const S1 = await findSite(q, h, gap, B.r); if (!on || my !== run) return; site = S1; if (B.giant && Number.isFinite(at?.yaw)) { const ux = -Math.sin(at.yaw), uz = -Math.cos(at.yaw); site = { ...site, x: at.x, z: at.z, y: ground(at.x, at.z, at.y), ux, uz, vx: -uz, vz: ux, a: Math.atan2(ux, uz) }; } // it looks along at.yaw, you stand across from it",
"let S1; if (B.giant && Number.isFinite(at?.yaw)) { const ux = -Math.sin(at.yaw), uz = -Math.cos(at.yaw), k = at.stands ? gap / 2 : 0, x = at.x - ux * k, z = at.z - uz * k; S1 = { x, z, y: ground(x, z, at.y), ux, uz, vx: -uz, vz: ux, k: 1, stone: null, gap, a: Math.atan2(ux, uz), cost: 0 }; if (at.stands) B.sole = at.y; } // it looks along at.yaw, you stand across from it. stands: at is its own feet, else the middle\n      else S1 = await findSite(q, h, gap, B.r); if (!on || my !== run) return; site = S1;")
r("a.hy = ground(a.hx, a.hz, site.y); };","a.hy = a.sole ?? ground(a.hx, a.hz, site.y); };")
r("x1: x, y1: ground(x, z, a.hy || a.y),","x1: x, y1: a.sole ?? ground(x, z, a.hy || a.y),")
r("a.y = m.feet ? ground(a.x, a.z, a.y)","a.y = m.feet ? a.sole ?? ground(a.x, a.z, a.y)")
r("const m = [x, site.y + 1, z], c = clear(","const m = [x, site.y + 1, z], sk = clear.skip; clear.skip = !!view?.walls; const c = clear(")
r("z - cy * cp * d); L0.see = c; }","z - cy * cp * d); clear.skip = sk; L0.see = c; }")
r("V.pitch += L0.lift; // never under the grass\n","""V.pitch += L0.lift; // never under the grass
    if (view?.walls) { // in a lair the lens stays in the room: nearer when it must, and then with a wider look, so that you see as much
      const c = Math.cos(V.pitch) * V.dist, q = lensAt(view.walls, V.x, V.y, V.z, yaw, Math.sin(V.pitch) * V.dist, c, IN), k = Math.min(1, q.back / c); L0.room += (k - L0.room) * (L0.first ? 1 : e(k < L0.room ? 12 : 2)); const b = Math.min(q.back, c * L0.room), up = Math.min(q.cap, Math.sin(V.pitch) * V.dist), dd = Math.max(1.6, Math.hypot(b, up)); V.fov = Math.min(74, Math.atan(tv * Math.max(1, V.dist / dd)) * 360 / Math.PI); V.dist = dd; V.pitch = Math.atan2(up, b);
    }
""")
r("open: 1, lift: 0, first: true, fx: 0,","open: 1, lift: 0, room: 1, first: true, fx: 0,")
r("open: 1, lift: 0, first: true, fx: site.x","open: 1, lift: 0, room: 1, first: true, fx: site.x")
r("  const hero = { hx: 0,","  const IN = {}, hero = { hx: 0,")
open(p,'w').write(s)
