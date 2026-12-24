// WOLKENTUIN: the windy place of Zijdra, on the east rim of the castle isle. One long ribbon always shows where the wind goes; you turn two vanes until
// theirs stream along, and then you walk with her from ribbon to ribbon. Asked: ../rules/homes_a.js; what does what: ../habitat.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bench, maker, hex, blend, rock, branch, cloth, wave, motes, ease } from './shapes_a.js';
import { sheet, stone } from './shells.js';
const { sin, cos, PI, min } = Math, WIND = 0.93, MAST = [46.6, 4.0], TALL = 4.3; // it blows to the rim: (sin, cos) of WIND

export function build({ row, look, U, low, ground, step }) {
  const B = bench({ row, look, ground }), m = maker(), plum = hex('#8a5a86'), pale = hex('#e8d9e6'), grey = hex('#a9a797'), jade = hex('#59b5a4'), rose = hex('#ef8fa8'), sky = hex('#7db8ea'), gold = hex('#f3c667'), cream = hex('#fff3df'), Vs = step('turn').parts.map(p => p.at), D = step('route').points;
  const silk = (a, b, edge = gold) => (u, v) => (v > 0.86 || v < 0.1 ? edge.clone() : blend(a, b, u * 1.1 + 0.12 * sin(u * 26)));
  // the mast: a tall bent stem with a silver hook, in a ring of stones with a wave carved round
  branch(m, [[0, -0.1, 0], [0.12, 1.4, 0.05], [-0.05, 2.9, 0], [-0.28, TALL, -0.18]], 0.13, plum, pale, { thin: 0.4, seg: 14, sides: 8, rough: 0.05, at: [MAST[0], ground(...MAST), MAST[1]] });
  for (let i = 0; i < 9; i++) { const a = i * 0.7; rock(m, ground, MAST[0] + cos(a) * 0.5, MAST[1] + sin(a) * 0.5, 0.2 + 0.05 * (i % 3), i + 2); }
  m.add(new THREE.TorusGeometry(0.2, 0.03, 6, 18, 4.6), pale.getStyle(), { at: [MAST[0] - 0.28, ground(...MAST) + TALL + 0.14, MAST[1] - 0.18], turn: [0, WIND, 0] });
  // round terrace: wide flat stones in a spiral like a sleeping ray, her place is the middle one
  for (let i = 0; i < 30; i++) { const a = i * 0.62 + 0.8, r = 0.75 + i * 0.066, x = row.wait[0] + cos(a) * r, z = row.wait[1] + sin(a) * r, s = 0.2 + 0.008 * i; m.add(stone(i + 3, 0.22, 1), (p, y, q, raw) => blend(blend(grey, pale, 0.4 + raw.y * 2), i % 5 ? cream : jade, 0.35), { at: [x, ground(x, z) + 0.0, z], size: [s * 1.25, 0.2, s], turn: [0, -a, 0] }); }
  m.add(sheet(28, 4, (u, v, V) => { const a = u * PI * 2, r = v * 0.62 * (1 + 0.05 * sin(a * 8)); V.set(cos(a) * r, 0.05 + 0.03 * v * v + 0.012 * sin(a * 8) * v, sin(a) * r); }), (x, y, z, raw) => blend(sky, rose, 0.5 + 0.5 * sin(Math.atan2(raw.z, raw.x) * 4 + raw.x * 3)), { at: [row.wait[0], ground(...row.wait), row.wait[1]] });
  // a post beside each point of the dance
  const mid = [44.6, 8.8], POST = D.map(([x, z]) => { const l = Math.hypot(x - mid[0], z - mid[1]); return [x + (x - mid[0]) / l * 0.95, z + (z - mid[1]) / l * 0.95]; }), PH = [1.9, 2.3, 1.75, 2.1], HUE = [[rose, cream], [jade, cream], [gold, rose], [sky, pale]];
  POST.forEach(([x, z], i) => { branch(m, [[0, -0.08, 0], [0.05, PH[i] * 0.5, 0], [0, PH[i], 0]], 0.065, plum, pale, { thin: 0.6, seg: 6, sides: 6, rough: 0.05, at: [x, ground(x, z), z] }); m.add(new THREE.SphereGeometry(0.075, 9, 7), HUE[i][0].getStyle(), { at: [x, ground(x, z) + PH[i] + 0.06, z] }); rock(m, ground, x + 0.12, z + 0.08, 0.19, i + 4); rock(m, ground, x - 0.13, z + 0.02, 0.15, i + 8); });
  for (const [x, z] of D) for (let i = 0; i < 5; i++) { const a = i * 1.257; m.add(new THREE.SphereGeometry(1, 7, 4), i % 2 ? cream.getStyle() : '#d6e6e2', { at: [x + cos(a) * 0.34, ground(x, z) + 0.02, z + sin(a) * 0.34], size: [0.09, 0.035, 0.06], turn: [0, -a, 0] }); }
  B.still(B.mesh(m, { name: 'windy place' }));

  const flag = (g, x, y, z, yaw, parent = B.G) => { const o = new THREE.Mesh(B.keep(g), B.paint); o.position.set(x, y, z); o.rotation.y = yaw; o.castShadow = !low; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return g; };
  const big = [flag(cloth(silk(rose, sky), { nu: 22, long: 3.6, high: 0.5 }), MAST[0] - 0.28, ground(...MAST) + TALL, MAST[1] - 0.18, WIND)], ring = POST.map(([x, z], i) => flag(cloth(silk(...HUE[i]), { nu: 12, long: 1.7, high: 0.34 }), x, ground(x, z) + PH[i] - 0.05, z, WIND));
  // the vanes: a fish of painted wood on a post; its nose goes into the wind; the ribbon at its tail only streams when it stands right
  const vanes = [], slack = [0, 0], tail = []; Vs.forEach((p, i) => { const h = [1.35, 1.6][i], [c1, c2] = [[jade, cream], [rose, cream]][i], q = maker(); branch(q, [[0, 0, 0], [0.03, h * 0.5, 0], [0, h - 0.06, 0]], 0.08, plum, pale, { thin: 0.6, seg: 6, sides: 7, rough: 0.05 }); for (let k = 0; k < 6; k++) rock(q, () => 0, cos(k * 1.05) * 0.25, sin(k * 1.05) * 0.25, 0.15 + 0.03 * (k % 3), k + i * 3 + 2); q.add(new THREE.SphereGeometry(0.09, 10, 7), gold.getStyle(), { at: [0, h, 0] });
    q.add(sheet(14, 12, (u, v, V) => { const a = u * PI * 2, b = v * 1.24, r = b < 1 ? 0.17 * Math.pow(sin(PI * Math.pow(b, 0.7)), 0.8) + 0.018 : 0.02 + (b - 1) * 0.6; V.set(cos(a) * r * (b < 1 ? 0.52 : 0.14), sin(a) * r, v * 1.2 - 0.62); }), (x, y, z, raw) => blend(c1, c2, 0.5 + 0.5 * sin(raw.z * 26) * (raw.z > -0.35 ? 1 : 0) - raw.y * 1.6), { at: [0, h + 0.13, 0] }).add(new THREE.SphereGeometry(0.03, 7, 5), '#33333f', { at: [0.075, h + 0.18, -0.38] }).add(new THREE.SphereGeometry(0.03, 7, 5), '#33333f', { at: [-0.075, h + 0.18, -0.38] }).add(new THREE.ConeGeometry(0.05, 0.16, 7), gold.getStyle(), { at: [0, h + 0.13, -0.68], turn: [-PI / 2, 0, 0] });
    const o = B.mesh(q, { at: p, yaw: WIND, name: 'vane ' + i }); vanes.push(o); tail.push(flag(cloth(silk(c1, c2), { nu: 14, long: 1.9, high: 0.3 }), 0, h + 0.3, 0.5, 0, o)); q.done; });
  const air = motes(B, U, Array.from({ length: low ? 10 : 18 }, (_, i) => ({ x: 44.6 + 4.4 * cos(i * 2.4), z: 8.6 + 4 * sin(i * 2.4), y: ground(44.6, 9) + 0.8 + 1.7 * ((i * 0.618) % 1), r: 0.9, c: ['#ffc2d2', '#bfe6ff', '#fff0c2'][i % 3], s: 0.5 })));
  const knot = maker().add(sheet(16, 2, (u, v, V) => { const a = u * PI * 4, r = 0.1 * (0.55 + 0.45 * cos(a * 0.5)); V.set(sin(a) * r, cos(a) * r * 0.8, (v - 0.5) * 0.07); }), (x, y, z, raw) => blend(rose, cream, Math.abs(raw.z) * 14)).add(new THREE.SphereGeometry(0.03, 8, 6), gold.getStyle()), pin = B.mesh(knot, { shadow: false, name: 'pin' }); pin.visible = false; let wind = 0, dance = 0;
  return { group: B.G, pin, things: { turn: vanes }, bodies: [...Vs.map(([x, z], i) => ({ x, z, y: ground(x, z) + 1.4 + 0.2 * i, r: 0.24, h: 1.6 })), { x: MAST[0], z: MAST[1], y: ground(...MAST) + 3, r: 0.45, h: 3.1 }, ...POST.map(([x, z], i) => ({ x, z, y: ground(x, z) + PH[i], r: 0.14, h: PH[i] }))], time: { wind: 3, dance: 4 },
    keep: { wind(k) { wind = k; }, dance(k) { dance = k; air.set(k); } },
    update(T, dt, { near }) { if (near < 0.45) return; wave(big[0], T, 0.97, 1, 0.55);
      vanes.forEach((o, i) => { const d = Math.abs(sin((o.rotation.y - WIND) / 2)), want = d < 0.12 ? 1 : 0.12; slack[i] += (want - slack[i]) * min(1, dt * 1.6); wave(tail[i], T, slack[i], i * 2, 0.4); });
      ring.forEach((g, i) => wave(g, T, 0.12 + 0.83 * ease(dance * 2 - i * 0.3) + 0.05 * wind, i * 1.7, 0.3)); }, dispose: B.dispose };
}
