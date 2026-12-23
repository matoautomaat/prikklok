import sys; p=sys.argv[1]; s=open(p).read()
def r(a,b,n=1):
    global s; assert s.count(a)>=1, a[:80]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
r("// cam.indoors = 0..1: between walls (ROOM), softly from one to the other.","// cam.indoors = 0..1: between walls (ROOM), softly from one to the other. cam.walls = [solids]: a house is near; the lens never goes through these and never\n// comes closer to them than a hand (lens.js): indoors it stays in the room with you, outside it stays outside.")
r("import { floorAt } from './sim.js';","import { floorAt } from './sim.js';\nimport { lensAt, hit } from './lens.js';")
r("&& !(s.through?.on && !s.wall) && big(s)","&& !(s.through?.on && !s.wall) && !(clear.skip && s.wall) && big(s)")
r("export function clear(C, ax, ay, az, bx, by, bz) {\n  clear.wall = 0;","clear.skip = false; // the walls of the house near you are for lens.js\nexport function clear(C, ax, ay, az, bx, by, bz) {\n  clear.wall = 0;")
i=s.index("export const ROOM = "); j=s.index("\n",i)
s=s[:i]+"export const ROOM = { wide: { dist: 3.0, pitch: 0.2, fov: 58, up: 1.3, look: 0.3, room: 1.5 }, tall: { dist: 2.95, pitch: 0.2, fov: 68, up: 1.3, look: 0.3, room: 1.5 } }; // between walls: right behind you at the height of your eyes and a bit, with a wide view\nconst LOW = 0.34, HIGH = 1.5; // indoors: so much above your head at least and at most (over the tables, under the ceiling)"+s[j:]
r("side: spring(0), free: spring(9) };","side: spring(0), free: spring(9), db: spring(0), dr: spring(0) };")
r("const now = { x: 0, y: 0, z: 0, yaw: AHEAD, pitch: 0.25, dist: 7, fov: 50, side: 0, up: 1.4 }","const now = { x: 0, y: 0, z: 0, yaw: AHEAD, pitch: 0.25, dist: 7, fov: 50, side: 0, up: 1.4, gaze: 0.2, room: 0 }, O = { back: 0, hard: 0, rise: 0, cap: 0, lean: 0 }")
r("const cam = { yaw: AHEAD, pitch: 0.25, indoors: 0, near: null,","const cam = { yaw: AHEAD, pitch: 0.25, indoors: 0, walls: null, near: null,")
r("    camera.lookAt(hx + fx * 3, hy - sp / cp * 3 + (now.look || 0) - Math.tan(up) * (now.dist * cp + 3) + cam.dip * 0.4, hz + fz * 3);",
"""    const far = now.dist * cp + 3, old = -sp / cp * 3 + (now.look || 0) - Math.tan(up) * far, fit = sp * now.dist - Math.tan(now.gaze || 0) * far; // between walls the lens may go up while it still looks ahead (gaze)
    camera.lookAt(hx + fx * 3, hy + mix(old, fit, now.room || 0) + cam.dip * 0.4, hz + fz * 3);""")
r("side, up, look, shift = 0) {\n    if (part","side, up, look, shift = 0, gaze = 0, room = 0) {\n    if (part")
r("now.shift = m(from.shift || 0, shift);","now.shift = m(from.shift || 0, shift); now.gaze = m(from.gaze || 0, gaze); now.room = m(from.room || 0, room);")
r("put(S.side, 0); cam.dip","put(S.side, 0); put(S.db, 0); put(S.dr, 0); cam.dip")
r("const X = x + lx, Z = z + lz;","let X = x + lx, Z = z + lz, gaze = 0; const walls = cam.walls, indoors = cam.indoors;\n    if (walls) { let dx = X - p.x, dz = Z - p.z, l = Math.hypot(dx, dz), m = mix(l, Math.min(l, 0.14), indoors); if (l > 0.01) { dx /= l; dz /= l; for (const s of walls) if (s.cy > p.y + 0.8 && s.cy - s.h < p.y + 1) m = Math.min(m, hit(s, p.x, p.z, dx, dz, m)); X = p.x + dx * m; Z = p.z + dz * m; } } // what it looks at never runs ahead of you into a wall")
r("let free = ray(0), side = 0;","clear.skip = !!walls; let free = ray(0), side = 0;")
r("yw = turn(yw + S.side.x);","yw = turn(yw + S.side.x); clear.skip = false;"); r("if (want < 2.4 && pitch < 0.6)","if (want < 2.4 && pitch < 0.6 && !walls)")
r("    // ---- a hard landing: a small dip, once","""    // ---- between the walls (lens.js): how far back, and how high
    if (walls) {
      const e = Math.max(0.03, pitch), hy = y + F.up, r0 = Math.sin(e) * want, rise = mix(r0, clamp(r0, LOW, HIGH), indoors), back = Math.cos(e) * want; lensAt(walls, X, hy, Z, yw, rise, back, O);
      const db = back - O.back, dr = O.rise - rise; if (snap) { put(S.db, db); put(S.dr, dr); } else { follow1(S.db, db, db > S.db.x ? 13 : 2.8, dt); follow1(S.dr, dr, 7, dt); }
      const b = Math.max(0.02, Math.min(back - S.db.x, O.hard)), up = Math.min(rise + S.dr.x, O.cap); want = Math.hypot(b, up); pitch = Math.atan2(up, b); gaze = Math.atan2(up + 0.16, b + 1) + clamp(pi - Math.asin(clamp(rise / Math.max(back, 0.1), -1, 1)), -0.55, 0.3) * indoors;
      if (!still && speed > 1.2 && !(cam.hands > 0) && O.back < back * 0.85) cam.yaw = turn(cam.yaw + clamp(O.lean * 0.3, -0.5, 0.5) * dt * indoors); // on the side with more room you see more
    } else { put(S.db, 0); put(S.dr, 0); }
    const thin = walls ? 0.1 : 0.2; if (camera.near !== undefined && camera.near !== thin) { camera.near = thin; camera.updateProjectionMatrix?.(); } // so close to a wall nothing is cut open
    // ---- a hard landing: a small dip, once""")
r("take(dt, X, y, Z, yw, pitch, want, fov, 0, F.up, F.look);","take(dt, X, y, Z, yw, pitch, want, fov, 0, F.up, F.look, 0, gaze, walls ? indoors : 0);")
r("o.look || 0, o.shift || 0);\n    else {","o.look || 0, o.shift || 0, o.gaze || 0, o.room || 0);\n    else {")
r("n.shift = g(n.shift || 0, o.shift || 0); }","n.shift = g(n.shift || 0, o.shift || 0); n.gaze = g(n.gaze || 0, o.gaze || 0); n.room = g(n.room || 0, o.room || 0); }")
r("Object.assign(now, { side: 0, up: 1.2, look: 0, shift: 0 }, o)","Object.assign(now, { side: 0, up: 1.2, look: 0, shift: 0, gaze: 0, room: 0 }, o)")
open(p,'w').write(s)
