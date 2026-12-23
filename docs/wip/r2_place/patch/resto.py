import sys; p=sys.argv[1]; s=open(p).read()
def r(a,b):
    global s; assert s.count(a)==1, (s.count(a), a[:90]); s=s.replace(a,b)
r("import { solidsOf, wallsOf, roofsOf, tablesOf, stiff } from './resto_solids.js';","import { solidsOf, wallsOf, roofsOf, tablesOf, feel, openTo } from './resto_solids.js';\nimport { createFade } from './fade.js';")
i=s.index("export const HERE = {"); j=s.index("\n",i)
s=s[:i]+"export const HERE = { resto: [7.5, 1.5, -1.571], front: [-2.75, -3.9, 3.1], entry: [-1.7, 1.5, -1.571], south: [-2.75, 5.5, 0], bar: [-7.7, -1.8, 3.35], kitchen: [-16.6, 0.3, -1.571], veranda: [-9.3, 8.6, -1.571], terrace: [-11.4, 14.9, 0.2], pond: [-6.9, 15.9, -0.9], outbar: [-7.4, 15.5, 1.571], lawn: [-26.5, 12.5, -1.571], machines: [5.4, 10.1, 0], bridge: [15, -40, 0], sign: [13, 10.5, -2.2], back: [-20, -16.5, 1.2], herbs: [-22, 5.4, 3.14] };"+s[j:]
r("['inn', './resto_in.js', 'createRestoIn', CLOSE],","['inn', './resto_in.js', 'createRestoIn', CLOSE], ['kitchen', './resto_kitchen.js', 'createRestoKitchen', CLOSE],")
r("group.add(far); w.dissolve(far.material);","group.add(far);")
r("w.scene.add(f.group); f.group.traverse(o => { if (o.isMesh) w.dissolve(o.material); }); })","w.scene.add(f.group); })")
# solids
i=s.index("  function harden(n, list)"); j=s.index("  function soften(n)")
s=s[:i]+"""  // wall: the lens never goes through it (lens.js): walls, ceilings, and what is higher than you and broader than a post
  function harden(n, list) { soften(n); bodies[n] = solidsOf(n === 'house' ? openTo(plan, list) : list, at).map(o => C.more({ ...o, look: 'none', through })); const inside = n === 'inn' || n === 'kitchen'; for (const s of bodies[n]) s.wall = s.kind !== 'ramp' && (s.name === 'wall' || s.name === 'lid' || inside && s.h > 1.5 && !s.soft && (s.r ?? Math.max(s.hx, s.hz)) > 0.3 || n === 'house' && s.h > 3.2); near_ = 0; }
"""+s[j:]
r("if (m.SOLIDS) harden(n, n === 'inn' ? [...wallsOf(plan), ...stiff(m.SOLIDS)] : m.SOLIDS);","if (m.SOLIDS) harden(n, n === 'inn' ? feel(m.SOLIDS) : m.SOLIDS);")
r("harden('walls', roofsOf(plan)); harden('house', STREET); harden('life', LIFE); shut(); }","harden('walls', [...wallsOf(plan), ...roofsOf(plan)]); harden('house', STREET); harden('life', LIFE); }")
r("harden('inn', [...wallsOf(plan), ...tablesOf(plan)]); stand","harden('inn', tablesOf(plan)); stand")
r(" soften('doors');","")
r("inn: P.inn, garden: P.garden, crowd","inn: P.inn, kitchen: P.kitchen, garden: P.garden, crowd")
# settle
i=s.index("    if (n === 'house' || n === 'inn' || n === 'garden') g.traverse"); j=s.index("    if (n === 'inn') { stand(null)")
s=s[:i]+"""    g.traverse(q => { for (const m of [].concat(q.material || [])) fade.over(m); }); const box = b => { const c = plan.toWorld(b.x, 0, b.z); return { ...b, x: c.x, z: c.z, yaw: (b.yaw || 0) + at.yaw, y0: b.y0 + at.y, y1: b.y1 + at.y }; }; if (o.fades) fade.set(n, o.fades.map(box));
    if (n === 'inn') fade.set('chairs', chairs = (o.seats || plan.SEATS).map(q => box({ x: q.x, z: q.z, yaw: q.yaw, hx: 0.29, hz: 0.31, y0: q.y + 0.03, y1: q.y + 1.2 }))); if (n === 'kitchen') { if (o.solids) harden(n, o.solids); o.show?.(shown); g.visible = shown; }
"""+s[j:]
r("  // where it hangs, and a round hole in every wall that comes between you and the lens\n  const lights = [];","  // where it hangs. What comes between you and the lens fades as a whole (fade.js); the lens itself is never behind a wall (lens.js)\n  const lights = [], fade = createFade(w), folk = []; let chairs = [], near_ = 0;")
i=s.index("  // what is no room (kitchen, stores, toilets)"); j=s.index("let dim = false; const rock"); s=s[:i]+"  "+s[j:]
r("shown = dim = under.visible = false; k = 0; through.on = false; cam.indoors = w.veil = w.hush = 0;","shown = dim = false; k = 0; through.on = false; cam.walls = null; cam.indoors = w.veil = w.hush = 0; fade.clear(); folk.length = 0;")
r("for (const n of ['house', 'inn', 'garden']) own[n]?.traverse(q => {","for (const n of ['house', 'inn', 'kitchen', 'garden']) own[n]?.traverse(q => {")
r("    cam.indoors = s; through.on = k > 0.3; w.veil = s;","    let door = 0; if (!room) for (const n of WAYS) { const [x0, z0, x1, z1] = plan.DOORS[n]; door = Math.max(door, clamp((3.6 - Math.hypot(q.x - (x0 + x1) / 2, q.z - (z0 + z1) / 2)) / 2.6)); } // right before the door the lens already comes close: so it goes in behind you\n    cam.indoors = Math.max(s, door * door * (3 - 2 * door) * (low ? 0.96 : 0)); through.on = k > 0.3; w.veil = s;\n    if ((near_ -= dt) < 0) { near_ = 0.25; cam.walls = null; if (wants < 12 || room) { const l = []; for (const n in bodies) for (const o of bodies[n]) if (o.wall && !o.gone && Math.abs(o.cx - me.x) - (o.r ?? o.hx) < 12 && Math.abs(o.cz - me.z) - (o.r ?? o.hz) < 12) l.push(o); if (l.length) cam.walls = l; } }\n   ")
r("if (own.inn) own.inn.visible = see;","for (const n of ['inn', 'kitchen']) if (own[n]) own[n].visible = see; guard('kitchen', o => o.show?.(see));")
r("dim = k > 0.5; under.visible = dim; for (const n of ['house', 'inn'])","dim = k > 0.5; for (const n of ['house', 'inn', 'kitchen'])")
r("look_(e); guard('house', o => { o.inside?.(s); o.near?.(q.x, q.z);","look_(e); const l = site(e.position); guard('house', o => { o.inside?.(s); o.near?.(q.x, q.z, l.x, l.z);")
r("    if (shown) { guard('inn', o => o.update?.(dt, e, night));","    if (shown) { guard('inn', o => o.update?.(dt, e, night)); guard('kitchen', o => { o.near?.(q.x, q.z, l.x, l.z); o.update?.(dt, e, night); });")
r("guard('play', o => o.update?.(dt, night));\n  }","guard('play', o => o.update?.(dt, night)); aside(dt); fade.update(dt, { x: me.x, y: me.y, z: me.z, sit: P.play?.busy === 'sit' }, e.position, wants < 20 ? 1 : 0);\n  }")
r("  // ------------------------------------------------------------ every picture\n","""  // ------------------------------------------------------------ people and chairs give way
  const lean = new Map(); // chairs that were brushed aside: how far
  function aside(dt) {
    const l = guard('crowd', o => o.folk?.()) || []; folk.length = l.length; l.forEach((o, i) => { const b = folk[i] ||= { r: 0.3 }; b.x = at.x + o.x; b.z = at.z + o.z; b.y0 = at.y + o.y; b.y1 = b.y0 + (o.h || 1.6); b.off = o.off; b.r = (o.r || 0.24) + 0.08; b.sit = o.sit; }); fade.set('folk', folk); // the site stands straight
    if (P.play?.busy || !X.p) return; const p = X.p; for (const b of folk) { if (b.off || b.sit || Math.abs(p.y - b.y0) > 1.4) continue; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), m = 0.62 - d; if (m > 0 && d > 0.01) { const u = Math.min(m, 3 * dt) / d; p.x += dx * u; p.z += dz * u; } } // softly: you never stand in somebody
    if (P.inn?.nudge && room) for (let i = 0; i < chairs.length; i++) { const c = chairs[i], dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz), m = Math.max(0, Math.min(0.14, 0.62 - d)); if (!m && !lean.has(i)) continue; const v = (lean.get(i) || 0) + (m - (lean.get(i) || 0)) * (1 - Math.exp(-(m ? 12 : 3) * dt)); if (v < 0.002) { lean.delete(i); P.inn.nudge(i, 0, 0); continue; } lean.set(i, v); P.inn.nudge(i, dx / (d || 1) * v, dz / (d || 1) * v); }
  }

  // ------------------------------------------------------------ every picture
""")
r("const { AT, HOUSE, CEIL, SITE } = plan,","const WAYS = ['street', 'garden', 'back'], { AT, HOUSE, CEIL, SITE } = plan,")
r("away_?.dispose(); group","away_?.dispose(); fade.dispose(); group")
open(p,'w').write(s)
