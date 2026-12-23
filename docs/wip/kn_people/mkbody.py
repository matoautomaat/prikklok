import re
src=open('/home/user/prikklok-kin/web/sky/echo/crowd_body.js').read()
def r(a,b,n=1):
    global src
    assert src.count(a)>=1, a[:90]
    if n: assert src.count(a)==n, (src.count(a), a[:90])
    src=src.replace(a,b)
i=src.index("import * as THREE")
src='''// WOLKENTUIN: the bodies of the people who live on the isles (village.js leads them). Made from crowd_body.js, the bodies of the restaurant,
// and fit for open ground: feet that stand on a slope, running with both feet off the ground, leaning into a bend, sitting on the grass,
// lying down, and somebody a hundred metres away who costs next to nothing. All of them together are one mesh with one long list of bones
// (one stroke for the graphics card, one more for the shadow, one for the ink line, one for the soft spots under the feet).
// Nobody has clips. Whoever leads them says where hands, head and hips should be (goals); every goal goes through two soft filters after each
// other, so whatever happens starts softly and comes to rest softly. Elbows, knees and shoulders follow by themselves.
//
//   const B = await createBodies(look, recipes, { ground(x, z, y) })      B.group   B.all[i] = P
//   recipe: { id, with: [things], gait: { step, bounce, arms, lift, wide, old } }
//   P.x y z yaw       where somebody is; moving P makes the legs walk or run by themselves, as fast as it goes
//   P.g               goals, see G      P.hand('R', x, y, z, grip), P.hang('R')      in metres of the body: x outwards, y up, z before you
//   P.foot[0 | 1]     null, or where the ankle is: [x, y, z, yaw, heel up, and where the knee points: x, y, z] (0: the left foot; x to the left)
//   P.put('book', 'R' | 'L' | [x, y, z, yaw, pitch, roll] | null)      in the hand, somewhere in the world, away
//   B.update(dt, eye, seen)      eye: the lens; seen(x, y, z, r): is it in the picture
'''+src[i:]
r("import { things, HOLD } from './crowd_things.js';","import { things, HOLD, FAR } from './village_things.js';")
r("const SLOTS = 7;","const SLOTS = 4;")
r("export async function createBodies(look, recipes) {","export async function createBodies(look, recipes, { ground = (x, z, y) => y } = {}) {")
r("'../assets/crowd.webp'","'../assets/village.webp'"); r("'../assets/crowd.pack'","'../assets/village.pack'")
r("throw new Error('crowd: no part '","throw new Error('village: no part '")
# grips for what they hold outside
r("bat: [0.55, 0.10, 0.82, 0.80, 0.05, -0.60, 1.2, 0.2],","bat: [0.55, 0.10, 0.82, 0.80, 0.05, -0.60, 1.2, 0.2],\n  pole: UP([0.55, 0.0, 0.84], [0.0, 1, -0.05], 1.1, 0.15), cast: UP([0.35, -0.25, 0.90], [0.10, 0.62, 0.78], 1.1, 0.12), carry: [0.02, -1, 0.05, 0.98, 0, 0.1, 1.0, 0.12], brush: UP([0.40, 0.20, 0.90], [0.35, 0.55, 0.40], 0.9, 0.35), page: UP([0.55, 0.45, 0.70], [-0.75, 0.62, 0.05], 0.5, 0.15), ground: [0.35, -0.30, -0.88, 0.1, -0.98, 0.25, 0.10, 0.1], pillow: [-0.75, -0.15, -0.60, -0.1, 0.98, -0.15, 0.4, 0.9], belly: [0.90, -0.10, -0.10, -0.05, -0.99, 0.05, 0.35, 0.35], knee: [0.45, -0.55, 0.70, 0.1, -0.80, -0.55, 0.45, 0.25], push: [0.10, 0.86, 0.50, 0.10, -0.50, 0.86, 0.12, 0.25], round: [0.55, 0.25, 0.55, -0.62, 0.05, -0.62, 0.35, 0.55], stroke: [0.25, -0.35, 0.90, 0.05, -0.92, -0.38, 0.20, 0.15], reach: [0.12, 0.10, 0.98, 0.2, -0.95, 0.1, 0.25, 0.1], up: [0.05, 0.98, 0.15, -0.9, 0, 0.3, 0.7, 0.3],")
# a light that burns: what is made of 'glow' is not lit by the sun
r("'gl_FragColor.a = 1.0;\\n}'","'if ( diffuseColor.a < 0.45 ) gl_FragColor.rgb = diffuseColor.rgb * 1.5 + 0.08; gl_FragColor.a = 1.0;\\n}'")
r("+ 'crowd'; }; return m;","+ 'village'; }; return m;")
# spots
r("uniforms: { ...look.glsl.uniforms }, vertexShader: 'attribute float dark;","uniforms: { ...look.glsl.uniforms }, vertexShader: 'attribute float dark;")
r("gl_FragColor = vec4( vec3( 0.13, 0.06, 0.07 ), ( 1.0 - r ) * ( 1.0 - r ) * k * ( 1.0 - smoothstep( 14.0, 22.0, distance( cameraPosition, at ) ) ) );","float f = ( 1.0 - r ) * ( 1.0 - r ); gl_FragColor = k < 0.0 ? vec4( 1.0, 0.70, 0.34, -k * f ) : vec4( vec3( 0.13, 0.06, 0.07 ), f * k * ( 1.0 - smoothstep( 34.0, 52.0, distance( cameraPosition, at ) ) ) );")
r("new THREE.InstancedMesh(g, m, N * 3), d = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 1)","new THREE.InstancedMesh(g, m, N * 4), d = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 1)")
# write with a whole turn
a=src.index("    const a = RS[b], s = P.size, c0 = P.co, s0 = P.si, o = (P.i * NB + b) * 16"); b=src.index("  }\n",a)
src=src[:a]+'''    const a = RS[b], s = P.size * P.k, A = P.A, o = (P.i * NB + b) * 16, k0 = r[0] * sx, k1 = r[1] * sx, k2 = r[2] * sx, k3 = r[3] * sy, k4 = r[4] * sy, k5 = r[5] * sy, k6 = r[6] * sz, k7 = r[7] * sz, k8 = r[8] * sz, tx = x[0] - (k0 * a[0] + k3 * a[1] + k6 * a[2]), ty = x[1] - (k1 * a[0] + k4 * a[1] + k7 * a[2]), tz = x[2] - (k2 * a[0] + k5 * a[1] + k8 * a[2]);
    for (let i = 0; i < 3; i++) { const p = A[i] * s, q = A[3 + i] * s, u = A[6 + i] * s; M[o + i] = p * k0 + q * k1 + u * k2; M[o + 4 + i] = p * k3 + q * k4 + u * k5; M[o + 8 + i] = p * k6 + q * k7 + u * k8; M[o + 12 + i] = p * tx + q * ty + u * tz; }
    M[o + 12] += P.x; M[o + 13] += P.y; M[o + 14] += P.z; M[o + 15] = 1;
'''+src[b:]
r("M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1 + P.room; } // in metres of the site","M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; } // in metres of the world")
src=src.replace("1 + P.room","1")
# held
r("const c0 = P.co, s0 = P.si; for (let j = 0; j < 9; j += 3) { const x = HA[j], z = HA[j + 2]; T3[j] = c0 * x + s0 * z; T3[j + 1] = HA[j + 1]; T3[j + 2] = -s0 * x + c0 * z; } flat(P, e.slot, T3, P.x + c0 * HP[0] + s0 * HP[2], P.y + HP[1], P.z - s0 * HP[0] + c0 * HP[2], e.k, e.name === 'sticks' ? P.pinch : e.k);",
  "const A = P.A; mul(T3, A, HA); if (e.name === 'lantern' || e.name === 'basket') { const w0 = T3[3] * 0.3, w2 = T3[5] * 0.3; frame(T1, w0, T3[4], w2, T3[6], T3[7], T3[8]); for (let j = 0; j < 3; j++) { T3[j] = T1[6 + j]; T3[3 + j] = T1[j]; T3[6 + j] = T1[3 + j]; } } flat(P, e.slot, T3, P.x + A[0] * HP[0] + A[3] * HP[1] + A[6] * HP[2], P.y + A[1] * HP[0] + A[4] * HP[1] + A[7] * HP[2], P.z + A[2] * HP[0] + A[5] * HP[1] + A[8] * HP[2], e.k * P.k);")
# feet
a=src.index("  const HEEL = ["); b=src.index("  // a small swing of what hangs")
src=src[:a]+'''  const HEEL = [[0, -0.31], [0.18, -0.03], [0.30, 0], [0.58, 0.03], [0.82, 0.36], [1, 0.80]], heel = u => { let i = 0; while (i < 4 && u > HEEL[i + 1][0]) i++; const [a, p] = HEEL[i], [b, q] = HEEL[i + 1]; return p + (q - p) * sm(0, 1, (u - a) / (b - a)); };
  function neutral(P, a, o) { const l = P.leg[a], sit = P.g[G.sit] > 0.5, s = P.size, x = l.m * (sit ? 0.098 + P.knees : l.wide * 0.92 + P.wide) * s, z = (sit ? P.toes + l.m * P.slide : l.m * P.slide * 0.6 + P.stride * l.m) * s; o[0] = P.x + x * P.co + z * P.si; o[1] = P.z - x * P.si + z * P.co; o[2] = P.yaw + l.m * (sit ? 0.10 : 0.13); return o; }
  const NP = [0, 0, 0], under = (P, x, z) => { if (P.d > 26) return P.y; const y = ground(x, z, P.y + 0.25); return abs(y - P.y) < 0.5 ? y : P.y; };
  function plant(P) { for (let a = 0; a < 2; a++) { const f = P.ft[a]; neutral(P, a, NP); f.x = NP[0]; f.z = NP[1]; f.yaw = NP[2]; f.up = f.h = 0; f.on = true; f.y = f.ty = under(P, f.x, f.z); } P.going = false; P.vx = P.vz = 0; P.ox = P.x; P.oz = P.z; P.oyaw = P.yaw; }
  function feet(P, dt) {
    const s = P.size, dx = P.x - P.ox, dz = P.z - P.oz, W = P.gait; if (dt > 0.35 || hypot(dx, dz) > 0.9 + dt * 6) { plant(P); P.pace = 0; return; }
    const e = min(1, dt * 14); P.vx += (dx / dt - P.vx) * e; P.vz += (dz / dt - P.vz) * e; P.spin += (wrap(P.yaw - P.oyaw) / dt - P.spin) * e; P.ox = P.x; P.oz = P.z; P.oyaw = P.yaw;
    const v = hypot(P.vx, P.vz) / s, go = v > (P.going ? 0.10 : 0.16) && P.g[G.sit] < 0.5, w = go ? min(1, v / 1.15) : 0; P.pace += (w - P.pace) * min(1, dt * 7); P.speed = v; P.rn += ((go ? sm(1.95, 2.75, v) : 0) - P.rn) * min(1, dt * 6); const rn = P.rn, st = P.st = 0.61 + W.old * 0.04 - 0.25 * rn;
    if (go) {
      const T = (clamp(0.90 * sqrt(1.45 / max(v, 0.2)), 0.60, 1.30) * (1 - rn) + clamp(0.80 - 0.055 * (v - 2.2), 0.56, 0.80) * rn) * sqrt(s) * W.step * P.step; if (!P.going) { // the foot that lies behind goes first
        P.going = true; const back = a => (P.ft[a].x - P.x) * P.vx + (P.ft[a].z - P.z) * P.vz, a = back(0) < back(1) ? 0 : 1; P.ph = st - a * 0.5; for (const f of P.ft) f.on = true; }
      P.ph += dt / T; P.beat = T;
      for (let a = 0; a < 2; a++) {
        const f = P.ft[a], q = (((P.ph + a * 0.5) % 1) + 1) % 1; if (q < st) { if (!f.on) { f.on = true; f.h = 0; f.y = f.ty; P.step_++; } const u = q / st; f.up = heel(u) * P.pace * (u < 0.3 ? 1 - 0.75 * rn : 1); continue; }
        if (f.on) { f.on = false; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.fu = f.up; f.gy = f.y; f.look = 0; } const u = (q - st) / (1 - st), left = (1 - u) * (1 - st) * T, ya = P.yaw + P.spin * left * 0.8, m = P.leg[a].m, x = m * (P.leg[a].wide * (0.62 - 0.30 * rn) + W.wide) * s, t = left + st * T * 0.47, k = sm(0, 1, u * 0.96 + 0.04 * u * u);
        const tx = P.x + P.vx * t + x * cos(ya), tz = P.z + P.vz * t - x * sin(ya); f.x = f.fx + (tx - f.fx) * k; f.z = f.fz + (tz - f.fz) * k; f.yaw = f.fy + wrap(ya + m * 0.10 - f.fy) * k; if (u >= f.look) { f.ty = under(P, tx, tz); f.look = u + 0.34; } f.y = f.gy + (f.ty - f.gy) * k + max(0, f.ty - f.gy) * sin(u * PI) * 0.35; // over the edge of a step, not through it
        const h1 = (sin(u * PI) * 0.055 + sin(min(1, u * 1.6) * PI) * 0.025) * (0.5 + 0.5 * P.pace) * W.lift, h2 = (0.05 + 0.055 * min(v, 4.4)) * sin(PI * Math.pow(u, 0.75)) * W.kick, u1 = f.fu * (1 - sm(0, 0.45, u)) - 0.30 * P.pace * sm(0.55, 0.95, u) + 0.12 * sin(u * PI), u2 = f.fu * (1 - sm(0, 0.35, u)) + 1.15 * sin(PI * min(1, u / 0.78)) * W.kick - 0.14 * sm(0.7, 1, u); f.h = h1 * (1 - rn) + h2 * rn; f.up = u1 * (1 - rn) + u2 * rn;
      }
    } else {
      if (P.going) { P.going = false; for (const f of P.ft) if (!f.on) { f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.fu = f.up; f.fh = f.h; f.gy = f.y; f.t = 0; f.T = 0.30; } }
      let busy = false, worst = -1, bad = P.g[G.sit] > 0.5 ? 0.05 : 0.075; for (let a = 0; a < 2; a++) {
        const f = P.ft[a]; neutral(P, a, NP); if (!f.on) { busy = true; f.t += dt; const u = min(1, f.t / f.T), k = sm(0, 1, u); f.x = f.fx + (NP[0] - f.fx) * k; f.z = f.fz + (NP[1] - f.fz) * k; f.yaw = f.fy + wrap(NP[2] - f.fy) * k; f.h = (f.fh || 0) * (1 - k) + sin(u * PI) * 0.045; f.up = f.fu * (1 - k) + sin(u * PI) * 0.22 * (1 - u); f.ty = under(P, NP[0], NP[1]); f.y = f.gy + (f.ty - f.gy) * k; if (u >= 1) { f.on = true; f.h = f.up = f.fh = 0; f.y = f.ty; } continue; }
        f.up += -f.up * min(1, dt * 9); const d = hypot(f.x - NP[0], f.z - NP[1]) + abs(wrap(f.yaw - NP[2])) * 0.16; if (d > bad) { bad = d; worst = a; }
      }
      if (worst >= 0 && !busy && (P.still = (P.still || 0) + dt) > 0.05) { const f = P.ft[worst]; f.on = false; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.fu = f.up; f.fh = 0; f.gy = f.y; f.t = 0; f.T = bad > 0.25 ? 0.34 : 0.42; P.still = 0; }
    }
    const lo = min(P.ft[0].on ? P.ft[0].y : P.y, P.ft[1].on ? P.ft[1].y : P.y) - P.y; P.sink += (min(0, lo) / s - P.sink) * min(1, dt * 7); P.bank += (clamp(P.spin * v * 0.055, -0.26, 0.26) * (go ? 1 : 0) - P.bank) * min(1, dt * 4);
  }
'''+src[b:]
# pose
r("P.co = cos(P.yaw); P.si = sin(P.yaw); if (P.air > 0 || dt <= 0) plant(P); else feet(P, dt);","P.co = cos(P.yaw); P.si = sin(P.yaw); if (P.air > 0 || dt <= 0) plant(P); else feet(P, dt); turn(P.A, P.yaw, 0, -P.bank);")
r("br = sin(P.breath), idle = (1 - w) * st;","br = sin(P.breath), idle = (1 - w) * st, rn = P.rn, W = P.gait, wk = w * (1 - rn), Cr = -cos(2 * TAU * (P.ph - P.st / 2)), low = clamp(P.foot[0] ? P.fk[0] : 0, 0, 1);")
r("hip[1] = P.hip0 + k[G.hy] - (0.020 + 0.013 * C2) * w - 0.007 * abs(wt) + 0.0016 * br; hip[2] = k[G.hz] + 0.008 * S2 * w - 0.006 * idle;","hip[1] = P.hip0 + k[G.hy] + P.sink * 0.85 - (0.020 + 0.013 * C2) * wk + rn * (0.034 * W.bounce * Cr - 0.030) - 0.012 * W.old * w - 0.007 * abs(wt) + 0.0016 * br; hip[2] = k[G.hz] + 0.008 * S2 * w - 0.006 * idle;")
r("turn(R[I.hips], k[G.ht] + 0.10 * C * w, k[G.hf] + 0.045 * w + 0.018 * S2 * w, k[G.ho] + 0.055 * C * w + 0.045 * wt);","turn(R[I.hips], k[G.ht] + (0.10 + 0.10 * rn) * C * w, k[G.hf] + 0.045 * w + 0.018 * S2 * w + 0.05 * rn, k[G.ho] + 0.055 * C * w * (1 - 0.4 * rn) + 0.045 * wt);")
r("const lean = k[G.lean] + far * 1.05 + 0.02 * w, twist = k[G.twist] + turnTo * 0.75 - 0.17 * C * w,","const lean = k[G.lean] + far * 1.05 * (1 - low) + 0.02 * w + 0.13 * rn, twist = k[G.twist] + turnTo * 0.75 * (1 - low) - (0.17 + 0.20 * rn) * C * w,")
r("long = 0.028 * sit;","long = 0.028 * sit * (1 - low);")
r("clamp(k[G.down], cp - 0.75, cp + 0.62)","clamp(k[G.down], cp - 0.75, cp + 0.62) + 0.022 * rn * Cr")
# legs
r("const dx = (f.x - P.x) / s, dz = (f.z - P.z) / s, cx = dx * P.co - dz * P.si, cz = dx * P.si + dz * P.co, S_ = sin(ya = wrap(f.yaw - P.yaw)), C_ = cos(ya); up = f.up;","const A = P.A, dx = (f.x - P.x) / s, dy = (f.y - P.y) / s + f.h, dz = (f.z - P.z) / s, cx = A[0] * dx + A[1] * dy + A[2] * dz, cy = A[3] * dx + A[4] * dy + A[5] * dz, cz = A[6] * dx + A[7] * dy + A[8] * dz, S_ = sin(ya = wrap(f.yaw - P.yaw)), C_ = cos(ya); up = f.up;")
r("y = py + yy + f.h + (P.lift || 0);","y = py + yy + cy;")
r("      const kx = m * (0.07 + 0.10 * sit + P.knees * 1.5 * sit) + sin(ya) * 0.7; reach(l.T, l.S, X[l.F], l.up, l.low, l.l1, l.l2, x, y, z, kx, 0.30 * sit, 1);","""      let kx = m * (0.07 + 0.10 * sit + P.knees * 1.5 * sit) + sin(ya) * 0.7, ky = 0.30 * sit, kz = 1; const to = P.foot[a], c = P.fc[a]; // on the grass: the leg lies where it is told
      if (to || P.fk[a] > 0.001) { if (to) { const e = P.fk[a] < 0.02 ? 1 : min(1, dt * 7); for (let i = 0; i < 8; i++) c[i] += (to[i] - c[i]) * e; } P.fk[a] = clamp(P.fk[a] + (to ? dt : -dt) * 1.7, 0, 1); const u = sm(0, 1, P.fk[a]), e = 1 - u, rise = 0.10 * sin(u * PI); x = x * e + c[0] * u; y = y * e + c[1] * u + rise; z = z * e + c[2] * u; ya = ya * e + c[3] * u; up = up * e + c[4] * u; kx = kx * e + c[5] * u; ky = ky * e + c[6] * u; kz = kz * e + c[7] * u; }
      reach(l.T, l.S, X[l.F], l.up, l.low, l.l1, l.l2, x, y, z, kx, ky, kz);""")
# arms
r("sw = -0.34 * own * w * P.arms + 0.05 + 0.03 * idle, bend = 0.22 + (0.16 - 0.16 * late) * w * P.arms, out = 0.13 + 0.03 * w + (a && P.things.tray?.at === 'L' ? 0.13 : 0),","sw = -(0.34 + 0.42 * rn) * own * w * P.arms * W.arms + 0.05 + 0.03 * idle - 0.18 * rn, bend = 0.22 + (0.16 - 0.16 * late) * w * P.arms + rn * (1.22 - 0.22 * late), out = 0.13 + 0.03 * w + W.fly * rn,")
r("+ 0.30 * hang)));","+ (0.30 + 0.55 * rn) * hang)));")
# face etc: skirt lies down when sitting on the ground
r("j[0] - 1.25 * sit, j[1] * st)","j[0] - 1.25 * max(sit, low * P.lap), j[1] * st)")
# state
r("tilt: i % 2 ? 1 : -1, room: 0,","tilt: i % 2 ? 1 : -1, room: 0, k: 1, A: mat(), rn: 0, st: 0.61, bank: 0, sink: 0, stride: 0, step_: 0, lap: 1, foot: [null, null], fc: [new Float64Array(8), new Float64Array(8)], fk: [0, 0], d: 99, gait: { step: 1, bounce: 1, arms: 1, lift: 1, kick: 1, wide: 0, old: 0, fly: 0.02, ...r.gait },")
r("ft: [0, 1].map(() => ({ x: 0, z: 0, yaw: 0,","ft: [0, 1].map(() => ({ x: 0, y: 0, z: 0, ty: 0, gy: 0, look: 0, yaw: 0,")
r("P.v.fill(0); P.w.fill(0); P.co = cos(P.yaw); P.si = sin(P.yaw); plant(P); P.pace = 0; };","P.v.fill(0); P.w.fill(0); P.co = cos(P.yaw); P.si = sin(P.yaw); plant(P); P.pace = P.rn = P.bank = P.sink = 0; for (const a of [0, 1]) { P.fk[a] = P.foot[a] ? 1 : 0; if (P.foot[a]) P.fc[a].set(P.foot[a]); } P.late = 1; };")
# update
a=src.index("  // ---------------------------------------------------------------- once a picture: who is seen"); b=src.index("  function dispose()")
src=src[:a]+'''  // ---------------------------------------------------------------- once a picture: who is seen, who is near, and only then the sums
  const NEAR = look.tier === 'high' ? 9 : look.tier === 'low' ? 4 : 7, MOST = look.tier === 'high' ? 5 : look.tier === 'low' ? 2 : 4, DARK = look.tier === 'low' ? 3 : 6, END = look.tier === 'low' ? 80 : 112, order = [...all]; // DARK: so many of the nearest throw a shadow. END: from here on nobody is drawn; they shrink away over the last metres, where they are ten dots high
  function update(dt, eye, seen, cast = true) {
    let ns = 0; const D = spots.d.array, put = (x, y, z, a, b, ya, k) => { SM.makeRotationY(ya); const e = SM.elements; e[0] *= a; e[2] *= a; e[8] *= b; e[10] *= b; SM.setPosition(x, y, z); spots.o.setMatrixAt(ns, SM); D[ns++] = k; };
    for (const P of all) {
      const d = hypot(P.x - eye.x, P.y + 1 - eye.y, P.z - eye.z), was = P.seen; P.d = d; P.k = 1 - sm(END - 12, END, d); P.seen = P.on && d > 0.5 && P.k > 0.02 && !P.hidden && seen(P.x, P.y + 0.85, P.z, P.reach || 1.15); P.breath += dt * (1.35 + (P.i % 5) * 0.09 + 1.6 * P.rn); P.age += dt; P.blink -= dt;
      if (abs(P.v[G.yaw]) > 2.6 && P.blink > 0.4 && P.blink < 3.4) P.blink = 0.14; P.g[G.eyes] = P.asleep ? 0.05 : P.blink < 0.13 ? 0.05 : P.wide_ || 1; if (P.blink < 0) P.blink = 1.8 + ((P.i * 7 + floor(P.breath * 13)) % 17) * 0.22;
      if (!P.on) continue; P.late += dt; const every = !P.seen ? (d > 40 ? 0.34 : 0.2) : d > 60 ? 0.1 : d > 32 ? 0.05 : 0; if (P.late >= every || P.seen && !was) { pose(P, min(P.late, 0.4)); P.late = 0; }
      if (P.seen && d < 52) { const s = P.size, lie = P.foot[0]; put(P.x + P.si * P.c[G.hz] * s, P.y + 0.012, P.z + P.co * P.c[G.hz] * s, (lie ? 0.95 : 0.62) * s, (lie ? 1.25 : 0.56) * s, P.yaw, (P.g[G.sit] < 0.5 || !P.dangle ? 0.42 : 0) * (1 - 0.35 * P.rn)); if (d < 22 && !lie && !P.dangle) for (const f of P.ft) put(f.x + sin(f.yaw) * 0.03 * s, f.y + 0.012, f.z + cos(f.yaw) * 0.03 * s, 0.19 * s, 0.34 * s, f.yaw, 0.62 * (1 - min(1, f.h * 9))); if (P.glow > 0.02) put(P.x + P.si * 0.3, P.y + 0.03, P.z + P.co * 0.3, 4.6, 4.6, 0, -0.62 * P.glow); }
    }
    spots.o.count = ns; spots.o.visible = ns > 0; if (ns) { spots.o.instanceMatrix.needsUpdate = true; spots.d.needsUpdate = true; }
    order.sort((a, b) => a.d - b.d); let n = 0, m = 0, h = 7; for (const P of order) { P.dark = cast && P.on && !P.hidden && P.d < 14 + (P.dark ? 1 : 0) && m < DARK ? (m++, true) : false; P.close = P.seen && P.d < NEAR + (P.close ? 0.8 : 0) && n < MOST ? (n++, true) : false; if (P.close) h = h * 31 + P.i | 0; }
    for (const P of all) { h = h * 31 + (P.seen ? P.close ? 3 : 2 : 1) + (P.dark ? 4 : 0) + (P.close && P.d < 4.5 ? 8 : 0) | 0; for (const t of P.own) { t.vis = !!t.at && P.seen && P.d < (FAR[t.name] || 14) + (t.vis ? 1 : 0); h = h * 3 + (t.vis ? 1 : 0) | 0; } } if (h !== key || dirty) { key = h; dirty = false; choose(); }
  }
  function choose() {
    const a = geo.index.array, b = low.index.array; let n = 0, m = 0, l = 0; const add = r => { a.set(idx.subarray(r[0], r[0] + r[1]), n); n += r[1]; };
    for (const P of all) { if (P.seen) { add(P.close ? P.full : P.light); for (const t of P.own) if (t.vis) add(t[P.close ? 'full' : 'light']); } if (P.dark) { b.set(idx.subarray(P.light[0], P.light[0] + P.light[1]), m); m += P.light[1]; } }
    if (line) { let c = 0; for (const P of order) if (P.close && P.d < 4.5 && c < 3 && l + P.full[1] <= edge.index.count && (n + l + P.full[1]) / 3 < (look.tier === 'high' ? 60000 : 33000)) { c++; edge.index.array.set(idx.subarray(P.full[0], P.full[0] + P.full[1]), l); l += P.full[1]; } edge.setDrawRange(0, l); edge.index.needsUpdate = l > 0; if (look.tier !== 'low') line.visible = l > 0; }
    geo.setDrawRange(0, n); geo.index.needsUpdate = true; mesh.visible = n > 0; low.setDrawRange(0, m); low.index.needsUpdate = true; dark.count = m; B.tris = (n + l) / 3; B.shade = m / 3;
  }
'''+src[b:]
r("dirty = true, key = '';","dirty = true, key = 0;")
r("mesh.name = 'crowd'; dark.name = 'crowd shade';","mesh.name = 'village'; dark.name = 'village shade';"); r("group.name = 'crowd';","group.name = 'village';"); r("o.name = 'crowd spots';","o.name = 'village spots';")
r("  // a point of something somebody has (its own metres), where it is now in the site: the spout of the pot, the middle of the pan\n","  // a point of something somebody has (its own metres), where it is now in the world: the tip of the rod\n")
open('/home/user/prikklok-kin/web/sky/echo/village_body.js','w').write(src)
print(len(src), re.findall(r'P\.room',src)[:5], re.findall(r"\bon: true, mouth",src))
