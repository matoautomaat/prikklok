// WOLKENTUIN, the dark mountain: the Slag Yard as you see it. A floor of broken cinder slabs with molten channels between them, a trough where the lava gathers along
// the rim, a rim of basalt that hangs together, two streams that come out of its wall, and four places where the trough spills over the edge and falls.
//   stoneOf(low) -> BufferGeometry (position, color), its middle at 0, 0, 0       STREAMS: lines for createBed (keep/lava.js), in the measure of the world
// Where you can stand and what stops you is places/peak.js (YARD); the rim is as high as its heaps there.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { YARD } from '../places/peak.js';
const { sin, cos, PI, hypot, max, min, floor, abs, exp, round, atan2 } = Math, TAU = PI * 2, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n)), R = YARD.r, at = (r, a, y) => [sin(a) * r, y, cos(a) * r], turn = (a, b) => abs(atan2(sin(a - b), cos(a - b)));
const GATE = -PI / 2, WIDE = .70, FLOOR = 12.75; // the way in, half as wide; how far the slabs go: the trough lies behind them
export const LIPS = [-2.42, -1.62, -.70, .02].map(a => a + PI), SPOUTS = [-2.02, -1.0].map(a => a + PI); // where it spills over the edge; where it comes out of the wall
const world = ([x, y, z], w, torn = 0) => [x + YARD.x, y, z + YARD.z, w, torn];
export const STREAMS = [
  ...LIPS.map((a, i) => { const l = 13 + i % 2 * 4, w = .62 + .22 * (i % 2); return [world(at(13.1, a, -.02), w * 1.25), world(at(14.6, a, -.06), w), world(at(16.1, a, -.14), w), world(at(16.8, a, -.62), w * 1.1, .04), world(at(17.1, a, -2.4), w * 1.35, .22), world(at(17.3, a, -l * .5), w * 1.8, .55), world(at(17.4, a, -l), w * 2.2, 1.05)]; }),
  ...SPOUTS.map((a, i) => { const h = 2.45 + .35 * i; return [world(at(15.6, a, h + .06), .34), world(at(14.5, a, h), .38), world(at(13.9, a, h - .55), .42), world(at(13.75, a, h * .4), .56), world(at(13.55, a, .12), .8), world(at(12.95, a, -.04), 1.15)]; }),
];
// how high the rim is at this place, inner and outer row
const heap = a => { let h = 0, s = 0; YARD.slag.forEach((b, i) => { const k = max(0, 1 - turn(a, b) / .24); h += k * (1.7 + .5 * sin(i * 2.7)); s += k; }); return s ? h / s : 1.5; };
const dip = a => min(1, ...LIPS.map(l => max(0, (turn(a, l) - .055) / .05))), lift = a => max(0, ...SPOUTS.map(s => 1 - turn(a, s) / .34));

export function stoneOf(low = false) {
  const P = [], C = [], rim = [], c = new THREE.Color(), hot = new THREE.Color(1.9, .62, .13);
  // the light of the lava on the stone: near a stream, and low along the trough. up: how far a face looks up (that side gets little)
  const near = STREAMS.flatMap(l => l.slice(0, -1).flatMap((p, i) => [0, .5].map(k => p.map((v, j) => v + (l[i + 1][j] - v) * k)))).map(([x, y, z]) => [x - YARD.x, y, z - YARD.z]);
  const warm = (x, y, z, up) => { let k = 0; for (const q of near) { const d = hypot(x - q[0], (y - q[1]) * .8, z - q[2]); if (d < 4) k = max(k, exp(-d * 1.5)); } const r = hypot(x, z); if (r > 12.4 && turn(atan2(x, z), GATE) > WIDE) k = max(k, .36 * exp(-abs(r - 13) * .7 - max(0, y) * 1.7)); return min(.8, k * (up > .6 ? .4 : .95)); };
  const put = (a, b, d, col, dim = 1) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, up = ny / (hypot(nx, ny, nz) || 1); for (const q of [a, b, d]) { P.push(...q); c.set(col).multiplyScalar(dim).lerp(hot, warm(q[0], q[1], q[2], up)); C.push(c.r, c.g, c.b); } }, quad = (a, b, d, e, col, dim) => { put(a, b, d, col, dim); put(a, d, e, col, dim); };

  // ---- the floor: slabs that broke apart. Between them a gap, here a hair, there a channel
  const seeds = [[.2, -.1]]; for (const [r, n] of [[4.0, 6], [7.3, 11], [10.3, 16], [13.4, 22]]) for (let i = 0; i < n; i++) { const a = (i + .5 * some(r) + .62 * (some(i * 3.1 + r) - .5)) * TAU / n, q = r + 1.5 * (some(i * 7.7 + r * 2) - .5); seeds.push([sin(a) * q, cos(a) * q]); }
  const edge = a => turn(a, GATE) < WIDE + .12 ? R + .25 * some(floor(a * 9)) : FLOOR + .28 * sin(a * 7) + .16 * sin(a * 17 + 1), CINDER = [0x5b5257, 0x665b5e, 0x524a51, 0x70625f, 0x5e5455];
  const gap = (x, z) => { const k = .5 + .5 * sin(x * .43 + 1.3 * sin(z * .31)) * cos(z * .37 - .6 * sin(x * .29)), q = max(0, k - .52) / .48; return .03 + .27 * q * q; }; // half the width of the joint
  seeds.forEach(([sx, sz], i) => {
    let l = Array.from({ length: 20 }, (_, k) => { const a = k * TAU / 20; return [sx + sin(a) * 5, sz + cos(a) * 5]; });
    seeds.forEach(([tx, tz], j) => { if (i === j) return; const dx = tx - sx, dz = tz - sz, d = hypot(dx, dz); if (d > 9) return; const nx = dx / d, nz = dz / d, m = (sx + tx) / 2 * nx + (sz + tz) / 2 * nz - gap((sx + tx) / 2, (sz + tz) / 2), o = []; l.forEach((p, k) => { const q = l[(k + 1) % l.length], a = p[0] * nx + p[1] * nz - m, b = q[0] * nx + q[1] * nz - m; if (a <= 0) o.push(p); if (a < 0 !== b < 0) { const u = a / (a - b); o.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } }); l = o; });
    l = l.map(([x, z]) => { const r = hypot(x, z), e = edge(atan2(x, z)); return r > e ? [x * e / r, z * e / r] : [x, z]; }).filter((p, k, q) => { const o = q[(k + 1) % q.length]; return hypot(p[0] - o[0], p[1] - o[1]) > .12; }); if (l.length < 3) return;
    l = l.flatMap((p, k) => { const q = l[(k + 1) % l.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1 ? [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]] : [p]; }).map(([x, z]) => hypot(x, z) > FLOOR - .5 ? [x, z] : [x + .19 * sin(z * 2.9 + 1.7 * sin(x * 1.3)), z + .19 * sin(x * 2.7 + 1.9 * sin(z * 1.1))]);
    const mx = l.reduce((s, p) => s + p[0], 0) / l.length, mz = l.reduce((s, p) => s + p[1], 0) / l.length, y = .012 + .022 * some(i * 5.3), col = CINDER[i % 5], dim = .82 + .34 * some(i * 9.1);
    l.forEach((p, k) => { const q = l[(k + 1) % l.length], w = v => [mx + (v[0] - mx) * .95, y, mz + (v[1] - mz) * .95], a = w(p), b = w(q); put([mx, y, mz], a, b, col, dim * (.94 + .12 * some(i + k * 3))); quad(a, [p[0], -.13, p[1]], [q[0], -.13, q[1]], b, 0x6b4a40, dim); });
  });

  // ---- the rim: columns of basalt, two rows, each stands against the next. The outer ones go down over the edge and hang there broken off
  const column = (r, a, wide, top, foot, n, lean = 0) => { const first = P.length / 3, k = low ? 5 : 6, t = some(n) * 2, x = sin(a) * r, z = cos(a) * r, ring = (y, s, o) => Array.from({ length: k }, (_, j) => { const w = -j * TAU / k + t; return [x + sin(a) * o + sin(w) * wide * s, y, z + cos(a) * o + cos(w) * wide * s]; }), hi = ring(top, .93, lean), lo = ring(foot, foot < -1 ? .72 : 1.04, 0), col = [0x474650, 0x53515a, 0x3c3b46, 0x5d5a61][floor(some(n * 3) * 4)], dim = .85 + .25 * some(n * 5); hi.forEach((p, j) => { p[1] += .16 * (some(n * 7 + j) - .5); });
    for (let j = 0; j < k; j++) { const q = (j + 1) % k; quad(hi[j], lo[j], lo[q], hi[q], col, dim * (.86 + .22 * some(n + j * 2))); put([x + sin(a) * lean, top + .07, z + cos(a) * lean], hi[j], hi[q], 0x716c73, dim); }  for (let v = first; v < P.length / 3; v++) rim[v] = [x, z]; };
  const from = GATE + WIDE + .05, span = TAU - 2 * (WIDE + .05), inn = 50, out = 44;
  for (let i = 0; i < inn; i++) { const a = from + span * (i + .5) / inn, d = dip(a), h = heap(a); column(14 + .5 * some(i * 1.7), a, .86 + .24 * some(i * 4.7), d < 1 ? -.12 + (h + .12) * d * d : h * (.68 + .5 * some(i * 2.3)) - .3 * lift(a), -.3, i + 1); }
  for (let i = 0; i < out; i++) { const a = from - .03 + (span + .06) * (i + .5) / out, d = dip(a), big = some(i * 3.3), top = (1.7 + 1.5 * big + 3.1 * lift(a)) * d - .22 * (1 - d); column(15.75 + .35 * some(i * 4.1), a, 1.2, top, -2.6 - 3.4 * some(i * 5.9), 100 + i, .1 * big); }
  SPOUTS.forEach((a, i) => { for (const s of [-1, 0, 1]) column(s ? 15.1 : 15.85, a + s * .085, s ? .62 : 1.15, 3.6 + .35 * i - .5 * abs(s), -.4, 400 + i * 5 + s); }); // the mouth it comes out of
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = GATE + s * (WIDE - .02 - i * .075); column(15.2 + i * .28, a, .62 - .08 * i, .95 - .26 * i, -1.6, 200 + i + s * 9); } // the ends step down to the way in
  for (let i = 0; i < (low ? 18 : 30); i++) { const a = from + span * some(i * 2.9 + 4), r = 12.9 + .7 * some(i * 6.1), s = .16 + .22 * some(i * 8.3); if (dip(a) < 1 || lift(a) > .75) continue; column(r, a, s, .08 + s * .9, -.2, 300 + i); } // lumps of slag that lie in the trough

  // ---- the rock below: broken in steps, not a smooth bowl
  const n = low ? 26 : 38, rock = [[R + .1, -.25], [14.4, -2.4], [11.4, -4.7], [7.2, -8.2], [2.4, -12.4]], ringAt = k => Array.from({ length: n }, (_, i) => { const [r, y] = rock[k], q = r + (k ? 1.5 * (some(i * 3.7 + k * 11) - .5) : 0); return at(q, i * TAU / n, y - (k ? 1.4 * some(i * 5.1 + k * 7) : 0)); });
  for (let k = 0; k + 1 < rock.length; k++) { const A = ringAt(k), B = ringAt(k + 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(A[i], B[i], B[j], A[j], [0x5a5055, 0x4d454c, 0x443d45, 0x3b353d][k], .8 + .4 * some(i * 2 + k * 5)); } } { const B = ringAt(rock.length - 1); for (let i = 0; i < n; i++) put(B[i], [0, -15.5, 0], B[(i + 1) % n], 0x353038); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const Q = new Float32Array(P.length / 3 * 2); rim.forEach(([x, z], v) => { Q[v * 2] = x; Q[v * 2 + 1] = z; }); g.setAttribute('rim', new THREE.BufferAttribute(Q, 2)); /* the middle of its column; 0, 0: no column */ g.computeVertexNormals(); return g;
}

// In a fight the columns that stand between the lens and you sink into the floor, each as a whole, and come up again when the lens is past them: you see the fight, not a wall with a round hole in it.
//   const A = aside(m)  m: the paint of the stone      A.now(on, me, dt)  every picture; on: a fight is going on; me: where you are
export const SINK = { wide: 3.9, soft: 2.2, near: .8 }; // metres beside the line from the lens to you: gone, and over how much it comes up again; so close behind you nothing goes
export function stands(cam, me, x, z, on = 1) { // 1 it stands, 0 it is down; the same sum as in the paint below
  const dx = me.x - cam.x, dz = me.z - cam.z, l = max(.01, hypot(dx, dz)), t = ((x - cam.x) * dx + (z - cam.z) * dz) / l, side = abs((x - cam.x) * dz - (z - cam.z) * dx) / l, soft = (a, b, v) => { const k = min(1, max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  return 1 - on * (1 - soft(SINK.wide, SINK.wide + SINK.soft, side)) * (1 - soft(l - SINK.near - 1.4, l - SINK.near, t));
}
export function aside(m) {
  const u = { value: new THREE.Vector3() }, was = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    was?.call(this, s, r); s.uniforms.uAside = u; const f = v => v.toFixed(2);
    s.vertexShader = s.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, 'attribute vec2 rim; uniform vec3 uAside;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      if (uAside.z > 0.0 && dot(rim, rim) > 1.0 && transformed.y > -0.35) { vec2 rc = (modelMatrix * vec4(rim.x, 0.0, rim.y, 1.0)).xz - cameraPosition.xz, rd = uAside.xy - cameraPosition.xz; float rl = max(0.01, length(rd)); rd /= rl;
        transformed.y = mix(transformed.y, -0.35 /* under the lava, which lies at -0.1 */, uAside.z * (1.0 - smoothstep(${f(SINK.wide)}, ${f(SINK.wide + SINK.soft)}, abs(rc.x * rd.y - rc.y * rd.x))) * (1.0 - smoothstep(rl - ${f(SINK.near + 1.4)}, rl - ${f(SINK.near)}, dot(rc, rd)))); }`);
  };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|aside'; }; m.needsUpdate = true;
  return { u, now(on, me, dt) { u.value.set(me.x, me.z, max(0, min(1, u.value.z + (on ? 4 : -2) * dt))); } };
}
