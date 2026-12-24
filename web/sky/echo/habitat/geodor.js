// WOLKENTUIN: the crystal lee of Geodor, at the foot of the giants' mountain. Three rocks stand crooked and the wind blows between them; on one side of each is
// the print of his hoof. Turned to you they make a wall, and in the lee the crystals grow. Asked: ../rules/homes_a.js; what does what: ../habitat.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bench, maker, hex, blend, rock, gem, branch, cloth, wave, motes, pop, clamp, ease } from './shapes_a.js';
import { sheet, stone } from './shells.js';
const { sin, cos, PI, max, min, abs, pow, sign } = Math, HUE = ['#8f7be8', '#5fc3d6', '#e58fc0', '#f0c96a'], FLAG = [-19.2, 37.6];

export function build({ row, look, U, low, ground, step }) {
  const B = bench({ row, look, ground }), m = maker(), slate = hex('#5b6170'), ash = hex('#a8abb3'), snow = hex('#dfe3ea'), wool = hex('#efe6d8'), bark = hex('#5d4b44'), wood = hex('#a18467'), P = step('turn').parts.map(p => p.at), [lx, lz] = step('still').at, y0 = ground(lx, lz), cold = { light: ash, dark: slate, green: hex('#8c9a7a') };
  // where he lies: a round of wool between small stones
  m.add(sheet(30, 6, (u, v, V) => { const a = u * PI * 2, r = v * 0.92 * (1 + 0.05 * sin(a * 7)); V.set(cos(a) * r, 0.05 + 0.1 * sin(v * PI * 0.92) + 0.03 * sin(a * 9 + v * 9) * v, sin(a) * r); }), (x, y, z, raw) => blend(hex('#cbbfae'), wool, raw.y * 7 + 0.3 * sin(raw.x * 21) * sin(raw.z * 19)), { at: [lx, y0, lz] });
  for (let i = 0; i < 15; i++) { const a = -0.4 + i * 0.27, x = lx + cos(a) * 1.35, z = lz + sin(a) * 1.15; rock(m, ground, x, z, 0.13 + 0.06 * (i % 3), i + 3, cold); }
  // broken rock left and right of the wall, so that it closes; and what blew against it
  for (const [x, z, s, k, u] of [[-20.0, 35.4, 0.75, 4, 0.2], [-20.7, 36.4, 0.5, 7, 0.1], [-10.3, 35.4, 0.8, 5, 0.2], [-9.6, 36.5, 0.45, 9, 0.1], [-19.7, 34.5, 0.45, 11, 0.05], [-10.4, 34.4, 0.5, 13, 0.05]]) rock(m, ground, x, z, s, k, { ...cold, up: u, flat: 0.95, moss: 0.3 });
  for (let i = 0; i < 9; i++) { const x = [-20.0, -10.3][i % 2] + 0.5 * sin(i * 3), z = 35.6 + 0.4 * cos(i * 2), s = 0.22 + 0.07 * (i % 3); m.add(gem(0.24), (a, b, c, raw) => blend(hex(HUE[i % 4]), snow, raw.y * 0.7), { at: [x, ground(x, z) + 0.35, z], size: [s, s * 1.7, s], turn: [0.5 * cos(i * 2.2), i, 0.6 * sin(i * 1.7)] }); }
  branch(m, [[0, -0.1, 0], [0.08, 0.9, 0], [-0.02, 1.9, 0.04]], 0.06, bark, wood, { thin: 0.6, seg: 7, sides: 6, at: [FLAG[0], ground(...FLAG), FLAG[1]] }); for (let i = 0; i < 4; i++) rock(m, ground, FLAG[0] + 0.2 * cos(i * 1.6), FLAG[1] + 0.2 * sin(i * 1.6), 0.15, i + 2, cold);
  B.still(B.mesh(m, { name: 'crystal lee' }));

  // the rocks: wide and thin. In front the hoof, bright as crystal; behind they are rough. Seen from the side they leave a gap
  const rocks = P.map((p, i) => { const h = [1.55, 1.95, 1.65][i], w = [1.3, 1.34, 1.3][i], q = maker(); q.add(stone(i + 2, 1, low ? 3 : 4), (x, y, z, raw) => blend(blend(slate, ash, 0.42 + raw.y * 0.3 + 0.16 * sin(raw.y * 13 + raw.x * 3)), snow, (raw.y - 0.72) * 4), { at: [0, h * 0.42, 0], size: [w, h * 0.62, 0.42] });
    for (const s of [-1, 1]) q.add(sheet(16, 4, (u, v, V) => { const a = u * PI * 2, r = v; V.set(cos(a) * r * 0.19 * (1 - 0.25 * sin(a)), sin(a) * r * 0.36, 0.05 * (1 - v * v)); }), (x, y, z, raw) => blend(hex('#fff7dc'), hex(HUE[i]), Math.hypot(raw.x / 0.19, raw.y / 0.36) * 0.75), { at: [0.23 * s, h * 0.5, 0.41], turn: [-0.04, 0, -0.16 * s] }).add(new THREE.SphereGeometry(1, 8, 5), HUE[i], { at: [0.2 * s, h * 0.5 - 0.47, 0.39], size: [0.075, 0.09, 0.04] });
    for (let k = 0; k < 4; k++) q.add(gem(0.22), (x, y, z, raw) => blend(hex(HUE[i]), snow, raw.y * 0.8), { at: [w * 0.5 * (k - 1.5) * 0.6, h * (0.93 - 0.07 * abs(k - 1.5)), 0.02], size: [0.22, 0.34 + 0.08 * (k % 2), 0.22], turn: [0.15 * sin(k), k, -0.3 * (k - 1.5)] });
    return B.mesh(q, { at: p, yaw: [0.28, 0, -0.28][i], name: 'rock ' + i }); });

  // a rag on a stick shows the wind: wild first, and it only breathes when the wall stands
  const rg = cloth((u, v) => blend(hex('#d9583b'), hex('#f3c98a'), abs(sin(u * 9 + v * 2)) > 0.8 ? 1 : 0.1), { nu: 14, nv: 4, long: 1.25, high: 0.42 }), rag = new THREE.Mesh(B.keep(rg), B.paint); rag.position.set(FLAG[0] - 0.02, ground(...FLAG) + 1.86, FLAG[1] + 0.04); rag.rotation.y = 0.5; rag.frustumCulled = false; rag.castShadow = !low; B.G.add(rag);

  const N = low ? 18 : 30, clump = maker(); for (let k = 0; k < 4; k++) clump.add(gem(0.2), (x, y, z, raw) => blend(hex('#c9c4e8'), hex('#ffffff'), raw.y), { at: [0.07 * cos(k * 1.7), -0.03, 0.07 * sin(k * 1.7)], size: [0.36 - 0.05 * k, 0.62 - 0.11 * k, 0.36 - 0.05 * k], turn: [0.42 * sin(k * 1.7) * (k ? 1 : 0.2), k, -0.42 * cos(k * 1.7) * (k ? 1 : 0.2)] }); const gems = B.many(clump, N, { name: 'crystals' }), at = Array.from({ length: N }, (_, i) => { const back = i % 3 < 2, a = back ? 0 : i * 1.3, x = back ? lx + (((i * 0.618) % 1) - 0.5) * 6.6 : lx + cos(a) * 1.5, z = back ? 35.0 + 0.55 * ((i * 0.37) % 1) - 0.35 * cos((x - lx) * 0.8) + 0.1 : lz + sin(a) * 1.25; return { x, z, y: ground(x, z), s: 0.65 + 0.75 * ((i * 0.77) % 1) }; }).filter(q => !(abs(q.x - lx) < 0.8 && q.z > lz + 0.7)); gems.count = at.length; at.forEach((_, i) => gems.setColorAt(i, hex(HUE[i % 4]))); gems.visible = false; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const air = motes(B, U, Array.from({ length: low ? 12 : 22 }, (_, i) => ({ x: lx + 2.9 * sin(i * 2.4), z: lz - 0.2 + 1.2 * cos(i * 2.4), y: y0 + 0.3 + 1.6 * ((i * 0.37) % 1), r: 0.3, c: HUE[i % 4], s: 0.5 })));
  const pin = B.mesh(maker().add(gem(0.24), (x, y, z, raw) => blend(hex(HUE[0]), snow, raw.y), { at: [0, -0.1, 0], size: [0.2, 0.24, 0.2] }).add(gem(0.24), (x, y, z, raw) => blend(hex(HUE[1]), snow, raw.y), { at: [0.03, -0.1, 0.02], size: [0.13, 0.16, 0.13], turn: [0.3, 0, -0.5] }), { shadow: false, name: 'pin' }); pin.visible = false; let lee = 0; void pow; void sign;
  return { group: B.G, pin, things: { turn: rocks }, bodies: [...P.map(([x, z]) => ({ x, z, y: ground(x, z) + 1.6, r: 0.62, h: 1.8 })), ...[[-20.0, 35.4], [-10.3, 35.4]].map(([x, z]) => ({ x, z, y: ground(x, z) + 1, r: 0.7, h: 1.2 }))], time: { wall: 3, crystals: 6 },
    keep: { wall(k) { lee = k; }, crystals(k) { gems.visible = k > 0; air.set(k); at.forEach((q, i) => { const s = max(0.001, q.s * pop(clamp(k * 2.4 - i / at.length * 1.4))); gems.setMatrixAt(i, M.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E.set(0.1 * sin(i), i * 1.7, 0.1 * cos(i))), S.set(s, s * 1.15, s))); }); gems.instanceMatrix.needsUpdate = true; } },
    update(T, dt, { near }) { if (near > 0.4) wave(rg, T * (2.1 - 1.2 * ease(lee)), 1 - 0.84 * min(1, ease(lee)), 1, 0.2); }, dispose: B.dispose };
}
