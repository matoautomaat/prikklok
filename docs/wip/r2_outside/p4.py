p='/home/user/prikklok-r2/web/sky/echo/resto_garden.js'; t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)>=1,('missing',a[:140]); assert n==0 or t.count(a)==n,(t.count(a),a[:140]); t=t.replace(a,b)
r("// Roofs and parasols open in a round hole when they come between you and the lens.","//   g.fades                 boxes round one loose thing each (parasol, crown, pot, lamp): echo/fade.js lets them fade as a whole when they are in the way\n// The shadow is thrown by a few boxes that lie at the end of the mesh `east`: they are only drawn into the shadow picture.")
r("SOFAS, LAMPS, TREES }","SOFAS, LAMPS, TREES, BUSHES, POTS }")
r("{ palm: 0.16, round: 0.2, column: 0.7, conifer: 0.9 }[kind], h * 0.6));","{ palm: 0.16, round: 0.2, column: 0.7, conifer: 0.9, big: 0.3, poplar: 0.6 }[kind], h * 0.6));\n  for (const [x, z, r] of BUSHES) out.push(cyl(x, z, r * 0.7, r * 1.4)); for (const [x, z, , s] of POTS) out.push(cyl(x, z, 0.2 * s, 0.9 * s));")
a=t.index("const LIGHTS = "); b=t.index("// ------------------------------------------------------------ the shapes")
t=t[:a]+'''const LIGHTS = [[PAVILION.bar[0] - 0.4, 2.3, (PAVILION.bar[1] + PAVILION.bar[3]) / 2, 1.5], [(PAVILION.lounge[0] + PAVILION.lounge[2]) / 2, 2.4, (PAVILION.lounge[1] + PAVILION.lounge[3]) / 2, 1.2], ...OUT_TABLES.filter(t => t[5]).map(t => [t[1], 2.2, t[2], 0.9]), ...LAMPS.map(l => [l[0], 1.1, l[1], 0.5])].map(([x, y, z, power]) => ({ x, y, z, power }));
// what may fade when it is between you and the lens: each box holds one loose thing
export const FADES = [...OUT_TABLES.filter(t => t[5]).map(t => [t[1], t[2], 1.72, 1.72, 1.95, 3.05]), ...LAMPS.map(l => [l[0], l[1], 0.2, 0.2, 0, 1.3]), ...BUSHES.map(b => [b[0], b[1], b[2] * 1.15, b[2] * 1.15, 0, b[2] * 1.9]), ...POTS.map(p => [p[0], p[1], 0.55 * p[3], 0.55 * p[3], 0, 1.35 * p[3]]),
  ...TREES.flatMap(([kind, x, z, h]) => (kind === 'conifer' ? [[x, z, 3.7, 3.4, 1.7, h + 0.4], [x, z, 2.6, 2.2, 0, 1.7]] : kind === 'palm' ? [[x, z, h * 0.5, h * 0.5, h * 0.3, h * 1.1]] : kind === 'column' || kind === 'poplar' ? [[x, z, h * 0.17 + 0.5, h * 0.17 + 0.5, 0, h + 0.4]] : [[x, z, h * 0.52, h * 0.52, h * 0.25, h * 1.05]]))].map(([x, z, hx, hz, y0, y1]) => ({ x, z, hx, hz, yaw: 0, y0, y1 }));

'''+t[b:]
r("q.computeBoundingSphere(); q.name = o.name; out[o.name] = q; });","q.computeBoundingSphere(); q.name = o.name; out[o.name] = q; });\n  out.east.userData = { solid: info.solid, all: out.east.index.count }; out.east.setDrawRange(0, info.solid);")
r("uniform float gLamp, gOpen; uniform vec3 gMe;","uniform float gLamp;")
a=t.index("// What comes between the lens and you opens in a hole"); b=t.index("// ------------------------------------------------------------ the water of the pond")
t=t[:a]+"\n"+t[b:]
r("gOpen: { value: 0 }, gMe: { value: new THREE.Vector3() } }","}"); r("gLamp: { value: 0.5 }, }","gLamp: { value: 0.5 } }")
r("patch(soft, 'main', U, { frag: hole('0.62', '0.62', '0.4, 1.2') }), cover = patch(soft, 'cover', U, { frag: hole('1.5', '3.4', '0.4, 1.2') }), leaves = patch(leaf, 'leaves', U, { frag: hole('0.8', '0.8', '1.2, 2.8') })","patch(soft, 'main', U), leaves = patch(leaf, 'leaves', U)")
r("own.push(main, cover, leaves, swim); main.userData.whole = cover.userData.whole = leaves.userData.whole = swim.userData.whole = true;","own.push(main, leaves, swim); swim.userData.whole = true;")
r("for (const n of ['east', 'west']) add(n, new THREE.Mesh(g[n], main), 1); add('far', new THREE.Mesh(g.far, main), 0); add('cover', new THREE.Mesh(g.cover, cover), 1);","for (const n of ['east', 'west', 'cover', 'far']) add(n, new THREE.Mesh(g[n], main), n === 'east' ? 1 : 0);\n    { const e = g.east, { solid, all } = e.userData; O.east.onBeforeShadow = () => e.setDrawRange(solid, all - solid); O.east.onAfterShadow = () => e.setDrawRange(0, solid); } // the boxes throw the shadow of everything here")
r("const d = Math.hypot(site.x + 9, site.z - 13), near = d < FAR, lawn = near && (indoors < 0.5 || site.x < -9), pond = Math.hypot(site.x + 10, site.z - 16) < 26,","const d = Math.hypot(site.x + 9, site.z - 15.5), near = d < FAR, lawn = near && (indoors < 0.5 ? !(site.x > 1.5 && site.z < 15) : site.x < -9), pond = Math.hypot(site.x + 10, site.z - 18.5) < 26,")
a=t.index("    O.far.visible = !near;"); b=t.index("     O.east.visible = O.cover.visible")
t=t[:a]+"    O.far.visible = !near; // from the car park house and bar stand before the lawn\n"+t[b+4:]
r("group, ready, solids: SOLIDS, seats: SEATS, lights: LIGHTS,","group, ready, solids: SOLIDS, seats: SEATS, lights: LIGHTS, fades: FADES,")
a=t.index("U.gMe.value.copy(me);"); t=t.replace("U.gMe.value.copy(me); ","")
a=t.index("      const L = PAVILION.lounge, B = PAVILION.bar, under"); b=t.index("      see(); if (swung) hang();"); t=t[:a]+t[b:]
open(p,'w').write(t)
