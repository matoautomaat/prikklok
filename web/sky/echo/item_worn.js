// WOLKENTUIN: the picture of a helmet, a harness, gloves, boots or a cloak is the thing itself, as it sits on your body (combat/worn_shapes.js), so every set
// is known in the bag by its own outline. It is put on a dark tailor's dummy, made here from a few rings: no figure has to be loaded for it.
//   wornShape(id, turn)   { position, color, own } three corners a piece, turned the way item_art.js paints it, light and shade in the colours. null: no worn thing
import { bodyOf, build } from '../combat/worn_shapes.js';
import { styleOf } from './helm.js';
const { sin, cos, PI, hypot, max, abs } = Math, TAU = PI * 2, EYE = 1.35;

const pair = (k, up, x, y, z) => [[`${k}_l`, `${up}_l`, x, y, z], [`${k}_r`, `${up}_r`, -x, y, z]];
const JOINTS = [['hips', '', 0, 0.865, 0], ['spine', 'hips', 0, 0.955, 0], ['chest', 'spine', 0, 1.06, 0], ['neck', 'chest', 0, 1.195, -0.012], ['head', 'neck', 0, 1.248, -0.004],
  ...[['shoulder', 'chest', 0.03, 1.165, -0.006], ['upperarm', 'shoulder', 0.132, 1.16, -0.01], ['forearm', 'upperarm', 0.275, 0.99, -0.01], ['hand', 'forearm', 0.406, 0.834, -0.01], ['fingers', 'hand', 0.456, 0.774, -0.01],
    ['thigh', 'hips', 0.078, 0.845, 0], ['shin', 'thigh', 0.084, 0.458, 0.01], ['foot', 'shin', 0.088, 0.086, -0.018], ['toe', 'foot', 0.092, 0.024, 0.082]].flatMap(([k, up, ...p]) => (up === 'chest' || up === 'hips' ? pair(k, up, ...p).map(b => [b[0], up, ...b.slice(2)]) : pair(k, up, ...p)))];
const no = Object.fromEntries(JOINTS.map((b, i) => [b[0], i])), BONES = JOINTS.map(([k, up, ...p]) => [k, up ? no[up] : -1, ...p]), at = k => BONES[no[k]].slice(2);

// the dummy: rings of [x, y, z, half wide, half deep, bone] along an arm, a leg, the trunk
let dummy = null;
function make() {
  const parts = {}, N = 14, tube = (name, rings, along = null) => { // along: the way the tube goes; without it, up
    const d = along || [0, 1, 0], s = abs(d[2]) > 0.7 ? [1, 0, 0] : [d[1], -d[0], 0], l = hypot(...s), a = s.map(v => v / l), b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
    const rows = rings.map(([x, y, z, w, e, bone]) => Array.from({ length: N }, (_, i) => { const u = i / N * TAU, p = [0, 1, 2].map(q => [x, y, z][q] + a[q] * sin(u) * w + b[q] * cos(u) * e); p.bone = no[bone]; return p; })), T = parts[name] ||= [], first = T.length;
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N; T.push([rows[j][i], rows[j][k], rows[j + 1][k]], [rows[j][i], rows[j + 1][k], rows[j + 1][i]]); }
    const L = T.slice(first), m = [0, 1, 2].map(q => L.reduce((v, t) => v + t[0][q], 0) / L.length); let v = 0; for (const t of L) { const [a, b, c] = t.map(p => p.map((x, q) => x - m[q])); v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } if (v < 0) for (const t of L) t.reverse(); // its outside is outside, whichever way it was made
  };
  const line = (from, to, L, name) => { const a = at(from), b = at(to), d = [0, 1, 2].map(q => b[q] - a[q]), l = hypot(...d); tube(name, L.map(([t, w, e, bone]) => [...a.map((v, q) => v + d[q] * t), w, e, bone]), d.map(v => v / l)); };
  tube('chest', [[0, 0.80, 0, 0.10, 0.085, 'hips'], [0, 0.86, 0, 0.112, 0.092, 'hips'], [0, 0.90, 0, 0.108, 0.088, 'hips'], [0, 0.94, 0, 0.10, 0.08, 'spine'], [0, 0.98, 0, 0.098, 0.078, 'spine'], [0, 1.02, 0, 0.102, 0.08, 'spine'], [0, 1.06, 0, 0.11, 0.084, 'chest'], [0, 1.10, 0, 0.118, 0.086, 'chest'], [0, 1.14, 0, 0.118, 0.08, 'chest'], [0, 1.17, -0.004, 0.10, 0.068, 'chest'], [0, 1.195, -0.01, 0.055, 0.05, 'neck'], [0, 1.24, -0.01, 0.042, 0.042, 'neck']]);
  for (const s of 'lr') {
    line(`upperarm_${s}`, `forearm_${s}`, [[-0.1, 0.03, 0.03], [0.05, 0.046, 0.046], [0.35, 0.044, 0.044], [0.7, 0.04, 0.04], [1, 0.037, 0.037]].map(r => [...r, `upperarm_${s}`]), 'arms');
    line(`forearm_${s}`, `hand_${s}`, [0.36, 0.45, 0.55, 0.7, 0.85, 1].map(t => [t, 0.038 - t * 0.011, 0.038 - t * 0.011, `forearm_${s}`]), 'gloves');
    line(`hand_${s}`, `fingers_${s}`, [[0, 0.020, 0.025], [0.3, 0.019, 0.032], [0.7, 0.018, 0.036], [1.05, 0.016, 0.036], [1.15, 0.004, 0.030]].map(r => [...r, `hand_${s}`]), 'gloves');
    { const a = at(`hand_${s}`), b = at(`fingers_${s}`), d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d); for (const [z, long] of [[0.027, 1.75], [0.009, 1.95], [-0.009, 1.88], [-0.027, 1.6]]) tube('gloves', [[0.95, 0.010], [1.5, 0.0095], [long, 0.0085], [long + 0.1, 0.002]].map(([t, r]) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + z * (1 + t * 0.1), r, r, `hand_${s}`]), [d[0] / l, d[1] / l, 0]); }
    const h = at(`hand_${s}`), m = s === 'l' ? 1 : -1; tube('gloves', [[h[0] + m * 0.006, h[1] - 0.012, 0.004, 0.013, 0.013, `hand_${s}`], [h[0] + m * 0.012, h[1] - 0.038, 0.034, 0.013, 0.012, `hand_${s}`], [h[0] + m * 0.024, h[1] - 0.066, 0.046, 0.003, 0.003, `hand_${s}`]]);
    line(`thigh_${s}`, `shin_${s}`, [0.1, 0.4, 0.7, 1].map(t => [t, 0.075 - t * 0.022, 0.075 - t * 0.022, `thigh_${s}`]), 'legs');
    line(`shin_${s}`, `foot_${s}`, [0.22, 0.32, 0.45, 0.6, 0.8, 0.98].map(t => [t, 0.056 - t * 0.016, 0.058 - t * 0.016, `shin_${s}`]), 'boots');
    const f = at(`foot_${s}`); tube('boots', [[-0.062, 0.030, 0.012, 0.012], [-0.05, 0.040, 0.034, 0.036], [-0.02, 0.052, 0.038, 0.050], [0.02, 0.048, 0.040, 0.046], [0.06, 0.038, 0.044, 0.036], [0.10, 0.030, 0.044, 0.028], [0.135, 0.024, 0.034, 0.022], [0.155, 0.020, 0.010, 0.008]].map(([z, y, w, e], i) => [f[0], y, z, w, e, `${i < 5 ? 'foot' : 'toe'}_${s}`]), [0, 0, 1]);
  }
  tube('helmet', Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI, r = max(0.002, sin(a)); return [0, EYE + 0.045 - cos(a) * 0.126, 0, r * 0.118, r * 0.122, 'head']; }));
  const skin = Object.entries(parts).filter(([k]) => k !== 'helmet').flatMap(([, T]) => T.flat()), body = { position: new Float32Array(skin.flatMap(p => [...p])), skinIndex: new Uint8Array(skin.length * 4), skinWeight: new Float32Array(skin.length * 4) };
  skin.forEach((p, i) => { body.skinIndex[i * 4] = p.bone; body.skinWeight[i * 4] = 1; });
  return { parts, B: bodyOf({ bones: BONES, body, head: new Float32Array(parts.helmet.flat(2)), eye: EYE }) };
}

const UNDER = { helmet: [0.012, 0.016, 0.035], chest: [0.022, 0.03, 0.06], gloves: [0.034, 0.038, 0.062], boots: [0.05, 0.028, 0.022] }; // the dummy itself: dark cloth, and leather
const inside = new Set(['hand', 'foot', 'toe'].flatMap(k => [no[`${k}_l`], no[`${k}_r`]])); // a hand is all in its glove and a foot in its boot: nothing to paint there
export function wornShape(id, turn = 0) {
  const k = styleOf(id); if (k === null) return null; dummy ||= make();
  const slot = id === 'titan' ? 'chest' : id.slice(0, -1), S = build(dummy.B, { [slot]: id }), P = [], C = [], pieces = [];
  for (let i = 0; i < S.position.length; i += 9) pieces.push([[0, 3, 6].map(j => [...S.position.subarray(i + j, i + j + 3)]), [...S.color.subarray(i, i + 3)]]);
  for (const t of UNDER[slot] ? dummy.parts[slot] : []) if (!inside.has(t[0].bone)) pieces.push([t, UNDER[slot]]);
  const c = cos(turn), s = sin(turn), lamp = [-0.42, 0.70, 0.58]; // from above, a little from the left
  for (let [T, col] of pieces) {
    if (slot === 'gloves') { // both hands up, side by side, their backs to you
      const m = T[0][0] > 0 ? 1 : -1, a = at(m > 0 ? 'forearm_l' : 'forearm_r'), h = at(m > 0 ? 'hand_l' : 'hand_r'), l = hypot(h[0] - a[0], h[1] - a[1]), d = [(h[0] - a[0]) / l, (h[1] - a[1]) / l]; T = T.map(p => { const x = p[0] - a[0], y = p[1] - a[1], out = (x * -d[1] + y * d[0]) * m; return [m * -0.075 + (p[2] + 0.01) * m, x * d[0] + y * d[1], out]; });
    } else if (slot === 'boots') T = T.map(p => [p[0] + (p[0] > 0 ? 0.004 : -0.004), p[1], p[2] + (p[0] > 0 ? 0.03 : -0.03)]);
    const e = T[1].map((v, q) => v - T[0][q]), f = T[2].map((v, q) => v - T[0][q]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...n) || 1, X = (n[0] * c + n[2] * s) / l, Y = n[1] / l, Z = (n[2] * c - n[0] * s) / l, to = Z < 0 ? -1 : 1, lit = 0.50 + 0.62 * max(0, (X * lamp[0] + Y * lamp[1] + Z * lamp[2]) * to);
    for (const p of T) { P.push(...p); C.push(...col.map(v => v * lit)); }
  }
  return { position: new Float32Array(P), color: new Float32Array(C), own: S.position.length }; // own: from here on it is the dummy, which lies under everything it wears
}
