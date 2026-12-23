p='/home/user/prikklok-kin/web/sky/echo/village_who.js'; s=open(p).read()
a="spots: [[-4.55, 2.35], [-3.75, 2.2], [-4.6, 1.45], [-2.75, 2.3]]"; assert s.count(a)==1
s=s.replace(a,"hall: [-3.35, 0.75], way: [[-3.4, -1.3], [-4.2, -3.3], [-6.6, -3.2]], spots: [[-7, -1], [-7, 0.05], [-7, 1.1], [-7.05, 2.1]]")
s=s.replace("// Metres of the site (resto_plan.js).","// Metres of the site (resto_plan.js). way: from the hall through the front room and the arch to the bar room; spots: behind the wall with the hero, where the street does not see you.")
a="if (!(e[0] > 0.2 && p[0] < -0.3)) return false;"; assert s.count(a)==1
s=s.replace(a,a+" if (p[0] < -5.6) return true;")
open(p,'w').write(s)
p='/home/user/prikklok-kin/web/sky/echo/village.js'; s=open(p).read()
i=s.index("  function* inside(Q) {"); j=s.index("  function* along(Q, O)")
s=s[:i]+"""  const steps = function* (Q, l, pace = 1) { for (const [x, z] of l) { yield* walk(Q, ...site(x, z), { near: 0.45, firm: true, route: false, y: Q.b.y, pace }); if (Q.b.stuck > 2) return; } };
  const room = () => { const i = EAT.spots.findIndex((_, k) => !full.has(k)), k = i < 0 ? floor(R() * EAT.spots.length) : i; full.add(k); return k; };
  function* inside(Q) { // through the door into the hall; when you can see them there they walk on, to the room behind the wall
    const b = Q.b, k = room(), go = () => { Q.P.on = false; b.off = true; Q.gone = true; full.delete(k); }; bare(Q); yield* steps(Q, [[-1.1, EAT.step[1] - EAT.lane], EAT.hall], 1.1); if (hid(Q)) return go();
    yield* steps(Q, [...EAT.way, EAT.spots[k]]); let q = 0; while (!hid(Q)) { q += Q.dt; nav.stop(b); step(Q, Q.dt); calm(Q); if (q % 9 < 4) smile(Q); yield; } go();
  }
  function* outside(Q) {
    const b = Q.b, k = room(), at = (x, z) => ({ b: { x, y: AT.y + 0.2, z }, P: { seen: seen(x, AT.y + 1.1, z, 1.2), d: hypot(x - eye.x, z - eye.z) } }), hall = site(...EAT.hall), deep = site(...EAT.spots[k]); let from = null; while (!from) { if (hid(at(...hall))) from = hall; else if (hid(at(...deep))) from = deep; else yield; }
    nav.put(b, from[0], AT.y + 0.2, from[1], PI / 2); b.off = false; same(Q); Q.P.on = true; Q.gone = false; calm(Q); Q.P.snap(); yield; full.delete(k); if (from === deep) yield* steps(Q, [...EAT.way.slice().reverse(), EAT.hall]);
    yield* steps(Q, [[-1.1, EAT.step[1] + EAT.lane], [EAT.step[0] + rnd(0.2, 1), EAT.step[1] + EAT.lane + 0.2]], 1.05);
  }
"""+s[j:]
open(p,'w').write(s)
