// The figures of spell 66 (Dance of the Fire Dragon): the head, the jaw and one claw of a long Chinese dragon, and the Swordsman of the Ten Suns, a robe without a face.
// Skulls and robes are grown from round cones that flow into each other and skinned with "surface nets"; horns, manes, teeth and scarves are swept along a line, so they end in a real point.
//   node art/sky/spells/fire_dragon.mjs        -> web/sky/assets/spell/fire_dragon.bin      read by combat/finale_66_dragon.js
// Numbers. Dragon: the snout looks to +z, up is +y, the neck begins at z = -.6. Swordsman: as tall as 2, his feet at 0, he looks to +z, his right hand is at -x.
// A point carries four paints (0..255): r = what it is (0 skin, 60 belly, 120 horn, 180 mane, 240 light) · g = how far along to its tip · b = shade in the folds · a = chance
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const { sin, cos, min, max, sqrt, abs, hypot, PI, exp, atan2 } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), len = a => hypot(...a), unit = a => { const l = len(a) || 1; return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k), rnd = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const cone = (p, a, b, r1, r2) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], h = clamp((px * x + py * y + pz * z) / (x * x + y * y + z * z)); return hypot(px - x * h, py - y * h, pz - z * h) - (r1 + (r2 - r1) * h); };
const egg = (p, c, r) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], k0 = hypot(x / r[0], y / r[1], z / r[2]), k1 = hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1; };
const both = f => p => f([abs(p[0]), p[1], p[2]]);

// ---- skin: one point in every cell that it goes through
function nets(field, paint, lo, hi, s) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / s) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), F = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = field([lo[0] + i * s, lo[1] + j * s, lo[2] + k * s]);
  const id = new Int32Array(F.length).fill(-1), P = [], N = [], C = [], I = [], E = []; for (const a of [0, 1]) for (const b of [0, 1]) E.push([0, a, b, 1, a, b], [a, 0, b, a, 1, b], [a, b, 0, a, b, 1]);
  const h = s * .3, g = q => unit([field(add(q, [h, 0, 0])) - field(add(q, [-h, 0, 0])), field(add(q, [0, h, 0])) - field(add(q, [0, -h, 0])), field(add(q, [0, 0, h])) - field(add(q, [0, 0, -h]))]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let x = 0, y = 0, z = 0, m = 0; for (const [a, b, c, d, e, f] of E) { const u = F[at(i + a, j + b, k + c)], v = F[at(i + d, j + e, k + f)]; if (u < 0 === v < 0) continue; const t = u / (u - v); x += a + (d - a) * t; y += b + (e - b) * t; z += c + (f - c) * t; m++; } if (!m) continue;
    let p = [lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s]; for (let r = 0; r < 2; r++) p = add(p, g(p), -clamp(field(p), -s * .5, s * .5) * .8); id[at(i, j, k)] = P.length; P.push(p); N.push(g(p)); C.push(paint(p, N.at(-1))); }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = F[at(i, j, k)] < 0; if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a); if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a); if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a); }
  return { P, N, C, I };
}
// ---- a thing along a line: pts [[x, y, z], ...] (a curve goes through them), wide/thin = f(0..1), flat: where its flat side looks
function sweep(M, pts, wide, thin, { n = 10, m = 6, flat = [0, 1, 0], kind = 120, dark = 0, seed = 0, cap = false } = {}) {
  const at = u => { const x = u * (pts.length - 1), i = min(pts.length - 2, Math.floor(x)), t = x - i, p = j => pts[clamp(j, 0, pts.length - 1)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
  const base = M.P.length; for (let i = 0; i <= n; i++) { const u = i / n, c = at(u), t = unit(sub(at(min(1, u + .01)), at(max(0, u - .01)))), x = unit(cross(flat, t)), y = cross(t, x), w = wide(u), h = thin(u); for (let j = 0; j < m; j++) { const a = j / m * 2 * PI, X = cos(a), Y = sin(a); M.P.push(add(add(c, x, X * w), y, Y * h)); M.N.push(unit(add(add([0, 0, 0], x, X / max(w, 1e-3) * h), y, Y))); M.C.push([kind, u * 255, dark, seed * 255]); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * m + j, b = base + i * m + (j + 1) % m, c = a + m, d = b + m; M.I.push(a, b, d, a, d, c); }
  if (cap) for (let j = 1; j < m - 1; j++) M.I.push(base, base + j + 1, base + j);
}
const mirror = pts => pts.map(p => [-p[0], p[1], p[2]]), pair = (M, pts, w, h, o = {}) => { sweep(M, pts, w, h, o); const f = o.flat || [0, 1, 0]; sweep(M, mirror(pts), w, h, { ...o, flat: [-f[0], f[1], f[2]] }); };
const lock = (r, k = .7) => u => r * (u < .22 ? .55 + .45 * sin(u / .22 * PI / 2) : (1 - (u - .22) / .78) ** k) + .0008; // broad near the root, then a long point

// ---- the dragon
const head = (() => {
  const f = both(p => {
    let d = egg(p, [0, .24, -.12], [.40, .36, .52]);
    d = smin(d, cone(p, [0, .24, .25], [0, .15, 1.12], .30, .20), .22); d = smin(d, egg(p, [0, .28, 1.24], [.21, .15, .17]), .12); // the long nose
    d = smin(d, cone(p, [0, .40, .62], [0, .37, 1.05], .075, .085), .10);
    d = smin(d, egg(p, [.145, .31, 1.27], [.095, .085, .115]), .05); d = smax(d, -egg(p, [.165, .315, 1.385], [.045, .038, .07]), .03);
    d = smin(d, cone(p, [.10, .47, .74], [.30, .58, .36], .055, .115), .06); d = smin(d, cone(p, [.30, .58, .36], [.47, .74, -.10], .105, .035), .05); // brows
    d = smin(d, egg(p, [.33, .10, .02], [.16, .24, .32]), .14); // cheeks
    d = smin(d, cone(p, [.12, .03, 1.28], [.245, .055, .80], .068, .065), .05); d = smin(d, cone(p, [.245, .055, .80], [.36, .02, .28], .065, .085), .05); // the lip, which curls up behind the fang
    d = smax(d, -egg(p, [.345, .385, .47], [.115, .085, .17]), .05); // the hollow of the eye
    d = smax(d, -egg(p, [0, -.10, .72], [.17, .16, .62]), .05); // the roof of the mouth
    return max(d, -(p[2] + .62)); });
  const eye = both(p => egg(p, [.275, .385, .46], [.085, .075, .115]));
  const M = nets(p => min(f(p), eye(p)), (p, n) => { const e = eye(p) < f(p); const under = p[1] < .10 && abs(p[0]) < .2; return [e ? 240 : under ? 60 : 0, e ? clamp((p[2] - .36) / .2) * 255 : clamp((p[2] + .6) / 2) * 255, clamp((.10 - f(add(p, n, .10))) / .10) * 255, 90]; }, [-.62, -.32, -.66], [.62, .92, 1.52], .044);
  // horns with two branches, back and up
  const H = [[.20, .56, -.12], [.33, .82, -.42], [.47, 1.02, -.92], [.50, 1.26, -1.42], [.40, 1.62, -1.74]]; pair(M, H, u => .088 * (1 - u) ** .75 + .004, u => .088 * (1 - u) ** .75 + .004, { n: 12, m: 7, kind: 120 });
  pair(M, [[.36, .86, -.52], [.55, 1.12, -.58], [.62, 1.42, -.80]], u => .06 * (1 - u) ** .8 + .003, u => .06 * (1 - u) ** .8 + .003, { n: 7, m: 6, kind: 120 }); pair(M, [[.485, 1.12, -1.12], [.70, 1.26, -1.24], [.84, 1.50, -1.50]], u => .046 * (1 - u) ** .8 + .003, u => .046 * (1 - u) ** .8 + .003, { n: 6, m: 6, kind: 120 });
  // ears, and the fire of the brows
  pair(M, [[.40, .34, -.22], [.68, .48, -.48], [.98, .50, -.92]], lock(.13), lock(.05), { n: 7, flat: [0, .6, 1], kind: 180, seed: .2 }); pair(M, [[.26, .62, .34], [.44, .86, .06], [.54, 1.02, -.34], [.52, 1.26, -.62]], lock(.085), lock(.045), { n: 8, flat: [1, 0, 0], kind: 180, seed: .5 }); pair(M, [[.14, .53, .60], [.24, .76, .42], [.28, .92, .16]], lock(.06), lock(.035), { n: 6, flat: [1, 0, 0], kind: 180, seed: .9 });
  // fangs and teeth of the upper jaw
  pair(M, [[.150, .04, 1.27], [.168, -.14, 1.30], [.150, -.32, 1.24]], u => .046 * (1 - u) ** .7 + .001, u => .05 * (1 - u) ** .7 + .001, { n: 6, m: 6, kind: 210, flat: [0, 0, 1] }); for (let i = 0; i < 6; i++) { const z = 1.10 - i * .13, x = .20 + i * .022; pair(M, [[x, .03, z], [x - .004, -.06, z + .01], [x - .012, -.115 - .02 * (i % 2), z - .01]], u => .03 * (1 - u) + .001, u => .032 * (1 - u) + .001, { n: 3, m: 5, kind: 210, flat: [0, 0, 1] }); }
  // the mane: long locks that sweep back and curl up, in rings round the back of the head
  let k = 0; for (const [ring, n, r, L] of [[-.10, 7, .40, 1.05], [-.36, 9, .42, 1.45], [-.60, 11, .38, 1.75]]) for (let i = 0; i < n; i++) { const a = mix(-.30, PI + .30, i / (n - 1)) + (rnd(++k) - .5) * .16, l = L * (.72 + .5 * rnd(k + 50)) * (.78 + .30 * sin(max(0, a))), x = cos(a), y = sin(a), q = .24, root = [x * r * .92, .22 + y * r * .88, ring], curl = .34 + .30 * rnd(k + 90), side = (rnd(k + 20) - .5) * .5;
    sweep(M, [root, add(root, [x * .26, y * .26 + .02, -.30 * l]), add(root, [x * .34 + side * .3, y * .30 + .05, -.68 * l]), add(root, [x * .30 + side * .7, y * .24 + .10 + curl * .45, -.95 * l]), add(root, [x * .22 + side, y * .2 + .12 + curl, -1.08 * l])], lock(.115 + .05 * rnd(k + 7)), lock(.052), { n: 11, m: 6, flat: [x, y, .15], kind: 180, seed: rnd(k + 3), dark: ring < -.5 ? 60 : 20 }); }
  // three points at each cheek
  for (const [a, b, c, s] of [[[.42, .14, -.05], [.66, .06, -.28], [.96, .12, -.62], .1], [[.40, .0, -.02], [.60, -.14, -.22], [.80, -.18, -.58], .4], [[.34, -.08, .08], [.46, -.28, -.06], [.56, -.44, -.36], .7]]) pair(M, [a, b, c], lock(.085), lock(.04), { n: 7, flat: [0, 1, .3], kind: 180, seed: s });
  return M;
})();
const jaw = (() => { // its joint is at [0, 0, 0] of its own numbers; in the head that is [0, .02, .12]
  const f = both(p => { let d = cone(p, [.26, -.02, -.02], [.17, -.13, .62], .10, .075); d = smin(d, cone(p, [.17, -.13, .62], [.05, -.12, 1.0], .075, .085), .06); d = smin(d, egg(p, [0, -.17, .55], [.19, .07, .55]), .08); return smin(d, cone(p, [0, -.17, .95], [0, -.27, 1.02], .07, .035), .06); });
  const M = nets(f, (p, n) => [n[1] < -.1 || p[1] < -.13 ? 60 : 0, clamp(p[2]) * 255, clamp((.08 - f(add(p, n, .08))) / .08) * 255, 80], [-.42, -.36, -.18], [.42, .14, 1.16], .044);
  pair(M, [[.105, -.08, .97], [.125, .06, 1.02], [.112, .20, .98]], u => .036 * (1 - u) ** .7 + .001, u => .04 * (1 - u) ** .7 + .001, { n: 5, m: 6, kind: 210, flat: [0, 0, 1] }); for (let i = 0; i < 5; i++) { const z = .80 - i * .13, x = .15 + i * .022; pair(M, [[x, -.08, z], [x, .0, z], [x - .004, .055 + .02 * (i % 2), z - .01]], u => .026 * (1 - u) + .001, u => .028 * (1 - u) + .001, { n: 3, m: 5, kind: 210, flat: [0, 0, 1] }); }
  sweep(M, [[0, -.09, .15], [0, -.03, .55], [0, .04, .92], [0, .02, 1.22], [0, .14, 1.44]], u => .10 * (1 - u ** 3) ** .8 + .002, u => .03 * (1 - u * u) + .002, { n: 10, m: 6, kind: 150 }); // the tongue is a flame
  let k = 0; for (let i = 0; i < 7; i++) { const z = .98 - i * .16, x = (i % 2 ? 1 : -1) * (.03 + .02 * i), l = .55 + .45 * rnd(i + 5); sweep(M, [[x, -.20, z], [x * 1.5, -.42 * l - .1, z - .10], [x * 2.2, -.72 * l, z - .34], [x * 2.6, -.80 * l, z - .66 * l]], lock(.075), lock(.04), { n: 8, m: 6, flat: [1, 0, 0], kind: 180, seed: rnd(++k + 31) }); }
  return M;
})();
const claw = (() => { // a leg: the shoulder at 0, it reaches down (-y) and forward (+z); four toes
  const f = p => { let d = cone(p, [0, .05, 0], [.06, -.42, -.22], .19, .115); d = smin(d, cone(p, [.06, -.42, -.22], [.03, -.86, .10], .105, .075), .06); return smin(d, egg(p, [.03, -.94, .20], [.12, .07, .13]), .08); };
  const M = nets(f, (p, n) => [0, clamp(-p[1]) * 255, clamp((.08 - f(add(p, n, .08))) / .08) * 255, 60], [-.3, -1.12, -.42], [.34, .32, .42], .05);
  for (const [a, l] of [[-.62, .34], [-.12, .42], [.38, .38], [2.75, .24]]) { const x = sin(a), z = cos(a), o = [.03, -.95, .20]; sweep(M, [add(o, [x * .06, 0, z * .06]), add(o, [x * l * .6, .07, z * l * .6]), add(o, [x * l, -.02, z * l])], u => .055 - .012 * u, u => .05 - .012 * u, { n: 4, m: 6, kind: 0 }); const e = add(o, [x * l, -.02, z * l]); sweep(M, [e, add(e, [x * .13, .01, z * .13]), add(e, [x * .21, -.13, z * .21])], u => .05 * (1 - u) ** .7 + .001, u => .05 * (1 - u) ** .7 + .001, { n: 5, m: 5, kind: 210 }); }
  for (const [y, z, l, s] of [[-.05, -.16, .62, .2], [-.24, -.24, .52, .6], [-.42, -.30, .42, .9]]) sweep(M, [[.03, y, z], [.05, y + .06, z - .26], [.04, y + .26, z - l]], lock(.10), lock(.04), { n: 7, flat: [1, 0, 0], kind: 180, seed: s });
  return M;
})();

// ---- the Swordsman of the Ten Suns. He stands wide, both hands at his right side, the blade behind him: up and back over his shoulder
export const GRIP = [-.46, 1.17, -.02], POINT = unit([-.80, .56, -.22]);
const god = (() => {
  const elbowR = [-.66, 1.30, -.26], wrR = add(GRIP, POINT, -.02), wrL = add(GRIP, POINT, -.17), shR = [-.25, 1.50, -.06], shL = [.23, 1.50, .06], elbowL = [.16, 1.20, .26];
  const skirt = p => { const y = p[1], u = clamp((1.02 - y) / 1.05), cx = .02 * u, a = atan2(p[0] - cx, p[2]), r = hypot((p[0] - cx) / (1.06 + .30 * u), p[2] / .80), fold = (.012 + .050 * u) * (sin(a * 9 + u * 1.7) * .7 + sin(a * 15 - u * 2.1) * .35), R = .165 + .50 * u ** 1.25 + fold; return max((r - R) * .62, y - 1.05, -.06 - y); };
  const f = p => {
    let d = cone(p, [-.01, 1.02, 0], [-.01, 1.38, .0], .150, .175); d = smin(d, egg(p, [-.01, 1.42, 0], [.24, .15, .135]), .08); d = smin(d, cone(p, shR, shL, .105, .105), .06); d = smin(d, cone(p, [-.01, 1.50, 0], [-.03, 1.66, .025], .062, .050), .04);
    d = smin(d, egg(p, [-.04, 1.755, .035], [.082, .112, .098]), .015); d = smin(d, egg(p, [-.04, 1.80, .0], [.088, .088, .098]), .02); d = smin(d, cone(p, [-.035, 1.87, -.015], [-.03, 1.955, -.04], .034, .046), .015); // head, hair, knot
    d = smin(d, skirt(p), .035);
    const crease = .007 * sin((p[0] * 1.3 + p[1] * .8 - p[2]) * 30); d = smin(d, cone(p, shR, elbowR, .125, .125) + crease, .06); d = smin(d, cone(p, elbowR, wrR, .120, .150) + crease, .05); d = smin(d, cone(p, shL, elbowL, .125, .120) + crease, .06); d = smin(d, cone(p, elbowL, wrL, .115, .145) + crease, .05);
    // the wide sleeves hang from the arms
    const hang = (a, b, l, w) => { const h = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[2]) * (b[2] - a[2])) / ((b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2 + 1e-6)), q = add(a, sub(b, a), h), dy = q[1] - p[1], dep = l * (.45 + .55 * h) , o = hypot(p[0] - q[0] - .02 * sin(dy * 22), p[2] - q[2]); return max(o - w * (.8 + .55 * clamp(dy / dep)) - .012 * sin(h * 11 + dy * 9), -dy, dy - dep - .03 * sin(h * 8)) * .7; };
    d = smin(d, hang(elbowR, wrR, .74, .115), .03); d = smin(d, hang(elbowL, wrL, .66, .105), .03);
    d = smin(d, egg(p, wrR, [.052, .055, .055]), .01); d = smin(d, egg(p, wrL, [.05, .053, .053]), .01);
    d = smin(d, max(hypot(p[0] + .01, p[2] * 1.12) - .185, abs(p[1] - 1.03) - .055), .012); // the sash
    return d; };
  const M = nets(f, (p, n) => { const face = egg(p, [-.04, 1.75, .06], [.075, .10, .085]) < .012 && p[2] > .045 && p[1] < 1.835, sk = skirt(p) < .03; return [face ? 240 : 0, clamp(1 - p[1] / 1.05) * 255, clamp((.07 - f(add(p, n, .07))) / .07) * 255, sk ? 200 : 40]; }, [-.95, -.08, -.78], [.95, 2.04, .78], .033);
  const s = (pts, w, h, o) => sweep(M, pts, w, h, o), leaf = lock;
  // the sword: long, straight, its guard two small wings
  s([add(GRIP, POINT, .10), add(GRIP, POINT, .70), add(GRIP, POINT, 1.62)], u => .036 * (1 - max(0, u - .82) / .18) + .001, u => .010 * (1 - max(0, u - .82) / .18) + .001, { n: 12, m: 4, flat: [.2, 0, 1], kind: 240, seed: .5 }); s([add(GRIP, POINT, -.27), add(GRIP, POINT, .10)], () => .019, () => .019, { n: 2, m: 6, kind: 120 });
  { const g = add(GRIP, POINT, .09), x = unit(cross(POINT, [0, 0, 1])); for (const k of [-1, 1]) s([g, add(add(g, x, .07 * k), POINT, .02), add(add(g, x, .13 * k), POINT, .075)], leaf(.030), leaf(.016), { n: 5, flat: [0, 0, 1], kind: 120 }); }
  // a collar of clouds, shoulder pieces that turn up, the sash, and the long scarves of the heavens
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, x = sin(a), z = cos(a); s([[x * .07 - .01, 1.58, z * .07], [x * .19 - .01, 1.55, z * .15], [x * .30 - .01, 1.45, z * .21]], leaf(.085), leaf(.018), { n: 6, flat: [0, 1, 0], kind: 60, seed: .3 }); }
  for (const [q, k] of [[shR, -1], [shL, 1]]) for (const [l, y] of [[.34, .10], [.28, .0], [.22, -.09]]) s([add(q, [k * .03, .07 + y * .4, 0]), add(q, [k * l * .62, .09 + y, -.02]), add(q, [k * l, .20 + y, -.05])], leaf(.09), leaf(.022), { n: 7, flat: [0, 1, .2], kind: 60, seed: .6 });
  for (const [x, l, w] of [[-.05, .74, .045], [.05, .86, .05]]) s([[x, 1.03, .17], [x * 2.2, .80, .30], [x * 3 + .06, .46, .40], [x * 4 + .18, 1.03 - l, .52]], u => w * (.7 + .5 * u) * (1 - max(0, u - .85) / .15) + .001, () => .008, { n: 12, m: 4, flat: [0, 0, 1], kind: 60, seed: .8 });
  const scarf = pts => s(pts, u => .046 * (1 - abs(2 * u - 1) ** 5) * (.75 + .25 * sin(u * 17)) + .001, () => .008, { n: 44, m: 4, flat: [0, .25, 1], kind: 180, seed: .1 });
  scarf([[.30, 1.36, -.16], [.62, 1.12, -.24], [1.00, 1.22, -.30], [1.20, 1.60, -.34], [.98, 1.98, -.36], [.72, 1.88, -.36], [.80, 1.62, -.36], [1.20, 1.66, -.38], [1.62, 2.02, -.42], [1.86, 2.52, -.46]]); scarf([[-.40, 1.04, -.20], [-.72, .78, -.26], [-1.10, .80, -.30], [-1.38, 1.10, -.32], [-1.30, 1.42, -.32], [-1.06, 1.36, -.32], [-1.12, 1.10, -.32], [-1.52, .96, -.36], [-1.92, 1.16, -.40], [-2.16, 1.62, -.42]]);
  // the crown: a fan of rays round the knot, and two locks beside the light that is his face
  for (let i = 0; i < 9; i++) { const a = (i - 4) / 4 * 1.12, l = .30 - .035 * abs(i - 4) + (i % 2 ? -.06 : .02); s([[-.035 + sin(a) * .06, 1.85 + cos(a) * .02, -.01], [-.035 + sin(a) * (.09 + l * .4), 1.85 + cos(a) * (.05 + l * .5), -.03], [-.035 + sin(a) * (.10 + l), 1.85 + cos(a) * (.07 + l), -.09]], leaf(.026), leaf(.012), { n: 5, m: 4, flat: [0, 0, 1], kind: 120 }); }
  for (const k of [-1, 1]) s([[-.04 + k * .062, 1.835, .075], [-.04 + k * .100, 1.74, .085], [-.04 + k * .088, 1.60, .10], [-.04 + k * .13, 1.44, .15]], leaf(.030), leaf(.018), { n: 9, m: 5, flat: [0, 0, 1], kind: 30 });
  for (const [q, k] of [[shR, -1], [shL, 1]]) for (let i = 0; i < 3; i++) s([add(q, [k * .02, .10 - i * .03, -.06]), add(q, [k * (.24 - i * .03), .22 - i * .06, -.10]), add(q, [k * (.46 - i * .06), .50 - i * .16, -.18])], leaf(.085), leaf(.03), { n: 8, flat: [0, 1, .3], kind: 30, seed: .4 });
  // the hem goes over into flames, his long hair goes up on the wind
  for (let i = 0; i < 30; i++) { const big = i < 17, a = (big ? i / 17 : (i - 16.5) / 13) * 2 * PI + rnd(i) * .22, X = sin(a), Z = cos(a), l = (big ? .34 : .20) + .26 * rnd(i + 9), w = .08 + .24 * l, c = i % 3 ? 1 : -.8, at = (o, up, wind) => [X * .88 * o + wind * l * c, up, Z * .52 * o]; // every tongue goes out, stands up, and its point curls over
    s([at(.90, .16, 0), at(1.10, .0, 0), at(1.30, .10 + l * .16, -.03), at(1.38, .10 + l * .46, .02), at(1.34, .10 + l * .74, .20), at(1.28, .10 + l * .98, .23), at(1.26, .10 + l * 1.12, .06)], u => w * .62 * (u < .34 ? .55 + .45 * sin(u / .34 * PI / 2) : (1 - (u - .34) / .66) ** .85) + .0006, leaf(.02), { n: 15, m: 4, flat: [X * .5, 0, 1], kind: 180, seed: rnd(i + 40) }); }
  for (let i = 0; i < 8; i++) { const k = i / 7 - .5, l = .55 + .35 * rnd(i + 70); s([[-.035 + k * .10, 1.84, -.06], [.05 + k * .2, 1.88, -.17], [.26 * l + k * .22, 1.80 + k * .3, -.24], [.52 * l + k * .2, 1.94 + k * .5, -.28], [.86 * l, 2.02 + k * .8, -.30]], leaf(.040), leaf(.018), { n: 12, m: 5, flat: [0, 1, 0], kind: 150, seed: rnd(i + 80) }); }
  return M;
})();

const parts = { head, jaw, claw, god }, info = { parts: {}, grip: GRIP, point: POINT }, bufs = []; let at = 0; const push = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); bufs.push(b); at += b.length; const p = -at & 3; if (p) { bufs.push(Buffer.alloc(p)); at += p; } };
for (const [k, M] of Object.entries(parts)) { const q = max(...M.P.flat().map(abs)) / 32000; info.parts[k] = { at, v: M.P.length, i: M.I.length, q }; push(Int16Array.from(M.P.flat(), x => Math.round(x / q))); push(Int8Array.from(M.N.flatMap(n => [...n.map(x => Math.round(x * 127)), 0]))); push(Uint8Array.from(M.C.flat(), x => clamp(Math.round(x), 0, 255))); push(Uint16Array.from(M.I)); console.log(k, M.P.length, 'points', M.I.length / 3, 'triangles'); if (M.P.length > 65535) throw new Error('too many'); }
let h = JSON.stringify(info); while ((Buffer.byteLength(h) + 1) & 3) h += ' '; const out = gzipSync(Buffer.concat([Buffer.from(h + '\n'), ...bufs]), { level: 9, mtime: 0 }); writeFileSync(new URL('../../../web/sky/assets/spell/fire_dragon.bin', import.meta.url), out); console.log((out.length / 1024).toFixed(0), 'KB');
