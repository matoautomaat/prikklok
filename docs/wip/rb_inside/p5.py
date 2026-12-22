D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b in L:
        assert a in s, a[:90]
        s=s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('web/sky/places/resto_plan.js',[("export const BUFFET =","export const COOLERS = [[-1.5, -2.95], [-1.5, -5.37], [-2.55, 2.68], [-7.35, 8.6], [-11.9, 7.26], [-9.45, -4.95], [-10.1, 2.52]]; // brass wine coolers [x, z], out of the walkways: between chairs, at a table end or against a wall\nexport const BUFFET =")])
patch('art/sky/resto_in.py',[
("ax = 0 if abs(d[0]) > abs(d[2]) else 2","ax = 0 if abs(d[0]) > abs(d[2])-1e-6 else 2"),
("for p, x, z in ((fN, -2.12, -2.98), (fN, -2.15, -6.45), (fS, -2.2, 4.55), (fS, -2.15, 6.6), (fV, -7.35, 7.7), (fV, -6.95, 5.0), (fB, -9.45, -4.85), (fB, -10.05, 4.0)): cooler(p, x, z)","for x, z in P['COOLERS']: cooler((fN if z < 0 else fS) if x > MX else fV if z > vz0 else fB, x, z)"),
])
patch('web/sky/echo/resto_in.js',[
("SEATS, TABLE_H, FLOOR, BAR,","SEATS, COOLERS, TABLE_H, FLOOR, BAR,"),
("...[[-2.12, -2.98], [-2.15, -6.45], [-2.2, 4.55], [-2.15, 6.6], [-7.35, 7.7], [-6.95, 5.0], [-9.45, -4.85], [-10.05, 4.0]].map(","...COOLERS.map("),(" // brass wine coolers\n","\n"),
("//   inn.seats, inn.solids, inn.lights  plain data, inn.dispose()","//   inn.bow(), inn.glow()              the clay warrior bows once; the lamps swell up and stay warm for a minute\n//   inn.seats, inn.solids, inn.lights  plain data, inn.dispose()"),
("  p = modelMatrix * p; vW = p.xyz;","""  if (uBow > 0.001) { float k = length(modelMatrix[0].xyz); vec3 q = p.xyz * k; vec2 d = q.xz - uHero.xy; if (dot(d, d) < 0.17) { vec2 to = vec2(sin(uHero.z), cos(uHero.z)); float a = uBow * 0.75 * smoothstep(0.95, 1.3, q.y), f = dot(d, to), y = q.y - 1.05; d += to * (f * cos(a) + y * sin(a) - f); p.xyz = vec3(uHero.x + d.x, 1.05 + y * cos(a) - f * sin(a), uHero.y + d.y) / k; } } // the clay warrior bends at his belt
  p = modelMatrix * p; vW = p.xyz;"""),
("'uniform mat4 uSite;\\nvoid main'","'uniform mat4 uSite; uniform float uBow; uniform vec3 uHero;\\nvoid main'"),
("uGlow: { value: new THREE.Vector2() },","uGlow: { value: new THREE.Vector2() }, uBow: { value: 0 }, uHero: { value: new THREE.Vector3(...THINGS.warrior) },"),
("let on = true, lit = -1;","let on = true, lit = -1, bowT = 0, glowT = 0, swell = 0;"),
("if (stale) lay(); if (Math.abs(night - lit) > 0.004) { lit = night;","if (stale) lay(); if (bowT > 0) { bowT = Math.max(0, bowT - dt); U.uBow.value = Math.sin(Math.PI * bowT / 3.2) ** 0.8; }\n    const s = glowT > 0 ? Math.min(1, (60 - glowT) / 2, glowT / 6) : 0; glowT = Math.max(0, glowT - dt);\n    if (Math.abs(night - lit) > 0.004 || Math.abs(s - swell) > 0.01) { lit = night; swell = s;"),
("[0.47, 0.46, 0.46]","[0.50, 0.49, 0.48]"),("[0.40, 0.31, 0.19], [1.02","[0.54, 0.43, 0.27], [1.02"),
("U.uGlow.value.set(0.75 + 0.75 * night, 0.7 + 0.8 * night); }","U.uGlow.value.set(0.75 + 0.75 * night, 0.7 + 0.8 * night).multiplyScalar(1 + 0.5 * s); U.uLamp.value.multiplyScalar(1 + 0.7 * s); U.uBulb.value.multiplyScalar(1 + s); }"),
("    show(v) {","    bow() { if (!bowT) bowT = 3.2; }, glow() { glowT = glowT > 0 ? Math.max(glowT, 58) : 60; },\n    show(v) {"),
])
