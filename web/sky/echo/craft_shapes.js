// ECHO ISLES: the shapes of what a lantern is made of, the four lanterns and the workbench. One geometry each, with painted points:
// nothing to load. For a material of look.toon({ vertexColors: true }).
//   stoneShape(kind)    reed, quartz, jade, amber, star: stands on y = 0
//   lanternShape(kind)  paper, jade, gold, sky: 0.5 high, its middle at y = 0.25, the ring to hold it by on top
//   lanternLight        the colour of its light
//   poleShape()         a bamboo stick with a hook to hang one on; HOOK: how high and how far out it hangs
//   benchShape()        a low table with paper, a pot of brushes and a lantern that is not finished; its front looks to +z
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from './finds_shapes.js';

const { sin, cos, PI, max, min } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), clamp = x => max(0, min(1, x)), mix = (a, b, k) => a.clone().lerp(b, clamp(k));
const flat = g => { const o = g.index ? g.toNonIndexed() : g; if (o !== g) g.dispose(); o.computeVertexNormals(); return o; }; // hard edges
const lathe = (l, k = 14) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), k), ball = (a = 8, b = 6) => new THREE.SphereGeometry(1, a, b), hoop = (r, t, a = 5, b = 16) => new THREE.TorusGeometry(r, t, a, b), rod = (r0, r1, h, k = 5) => new THREE.CylinderGeometry(r1, r0, h, k), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const lanternLight = { paper: '#ffcf7a', jade: '#a6f5c9', gold: '#ffd884', sky: '#bccfff' };
export const stoneLight = { reed: '#ffeec2', quartz: '#d9f1ff', jade: '#8ff0bd', amber: '#ffc163', star: '#aab4ff' };

const STONE = {
  // a tuft at the water with silver plumes that lean in the wind
  reed(m) {
    const low = C('#5f7a3c'), high = C('#a9b56a'), silver = C('#fbf6e6'), warm = C('#d8c49a');
    for (let i = 0; i < 9; i++) { // leaves
      const a = i * 2.4, r = 0.05 + (i % 3) * 0.045, h = 0.5 + (i * 0.37 % 1) * 0.35, out = 0.2 + (i * 0.61 % 1) * 0.16, g = new THREE.PlaneGeometry(0.05, 1, 1, 4), P = g.attributes.position;
      for (let j = 0; j < P.count; j++) { const k = P.getY(j) + 0.5; P.setXYZ(j, P.getX(j) * (1 - k * 0.85), k * h, out * k * k); } g.computeVertexNormals();
      const paint = (x, y) => mix(low, high, y / h); m.add(g, paint, { at: [sin(a) * r, 0, cos(a) * r], turn: [0, a, 0] });
    }
    for (let i = 0; i < 6; i++) { // stems with a plume
      const a = i * TAU / 6 + 0.4, r = 0.04 + (i % 2) * 0.05, h = 0.82 + (i * 0.43 % 1) * 0.3, lean = 0.1 + (i % 3) * 0.06, x = sin(a) * r, z = cos(a) * r, X = x + sin(a) * lean, Z = z + cos(a) * lean, c = new THREE.CatmullRomCurve3([V(x, 0, z), V(x + sin(a) * lean * 0.3, h * 0.55, z + cos(a) * lean * 0.3), V(X, h, Z)]);
      m.add(new THREE.TubeGeometry(c, 4, 0.008, 4), (x, y) => mix(low, warm, y / h));
      const L = 0.3, bend = 0.09; // the plume: thin layers that hang to one side
      for (let q = 0; q < 5; q++) { const k = q / 4, w = 0.052 * sin(PI * (0.2 + k * 0.72)) + 0.008; m.add(ball(6, 4), (x, y) => mix(warm, silver, 0.35 + k * 0.7), { at: [X + sin(a) * bend * k * k, h - 0.02 + k * L * 0.82, Z + cos(a) * bend * k * k], size: [w, L * 0.19, w], turn: [cos(a) * k * 0.4, 0, -sin(a) * k * 0.4] }); }
    }
  },
  // clear points that grow out of one foot
  quartz(m) {
    const foot = C('#8f97a8'), milk = C('#c8d6ee'), clear = C('#ffffff'), pink = C('#e6d9f7');
    m.add(flat(new THREE.IcosahedronGeometry(1, 1)), (x, y) => mix(foot, milk, y * 6), { at: [0, 0.03, 0], size: [0.22, 0.09, 0.19] });
    for (const [x, z, h, r, a, b] of [[0, 0, 0.56, 0.085, 0.05, 0.1], [0.12, 0.05, 0.38, 0.062, 0.1, -0.42], [-0.12, 0.02, 0.42, 0.066, -0.05, 0.4], [0.02, 0.12, 0.3, 0.055, 0.45, 0], [-0.04, -0.12, 0.34, 0.058, -0.42, 0.12], [0.13, -0.08, 0.22, 0.045, -0.3, -0.5]]) {
      const g = flat(lathe([[r * 0.86, 0], [r, h * 0.2], [r * 0.94, h * 0.74], [0, h]], 6)); m.add(g, (X, y) => mix(mix(milk, pink, 0.5 + X * 3), clear, y / 0.4), { at: [x, 0.02, z], turn: [a, x * 9, b] });
    }
  },
  // stones the river has polished: smooth, deep green, with a light vein
  jade(m) {
    const deep = C('#1f7d58'), light = C('#8fe0b4'), pale = C('#e2f8e6'), moss = C('#7d9a55');
    const skin = (cx, cz) => (x, y, z) => { const v = sin(x * 15 + z * 9 + y * 11 + cx * 7), k = clamp((y - 0.03) * 3.4); return mix(mix(deep, light, k), pale, v > 0.86 ? 0.75 : k > 0.8 ? 0.25 : 0); };
    m.add(ball(12, 5), (x, y, z) => mix(moss, C('#a8bd6d'), y * 9 + sin(x * 40) * 0.2), { at: [0, 0, 0], size: [0.3, 0.05, 0.26] });
    m.add(ball(14, 10), skin(0, 0), { at: [-0.03, 0.17, 0], size: [0.2, 0.15, 0.16], turn: [0, 0.4, 0.18] }).add(ball(12, 8), skin(1, 0), { at: [0.19, 0.09, 0.07], size: [0.1, 0.075, 0.09], turn: [0, 1, -0.2] }).add(ball(11, 8), skin(0, 1), { at: [-0.01, 0.355, 0.01], size: [0.115, 0.07, 0.095], turn: [0, 0, -0.1] });
  },
  // a drop of old resin on a curl of bark, with something very small in it
  amber(m) {
    const bark = C('#6b4a35'), rim = C('#a77a52'), dark = C('#c26a12'), gold = C('#ffb437'), light = C('#ffe6a0');
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; m.add(ball(6, 4), (x, y) => mix(bark, rim, y * 9), { at: [sin(a) * 0.16, 0.035, cos(a) * 0.14], size: [0.1, 0.05 + (i % 2) * 0.018, 0.075], turn: [0, a, 0] }); }
    m.add(lathe([[0, 0], [0.12, 0.015], [0.175, 0.09], [0.165, 0.19], [0.11, 0.3], [0.05, 0.4], [0.012, 0.47], [0, 0.48]], 14), (x, y, z) => mix(mix(dark, gold, y * 5), light, clamp((y - 0.2) * 2.2) * 0.8 + (x > 0.02 && z > 0.02 ? 0.12 : 0)), { at: [0, 0.03, 0], turn: [0, 0, -0.08] });
    m.add(ball(6, 4), '#5a2a10', { at: [0.03, 0.17, 0.158], size: [0.028, 0.013, 0.012], turn: [0, 0.2, 0.5] }); for (const s of [-1, 1]) m.add(ball(5, 3), '#8a4a16', { at: [0.03 + s * 0.016, 0.185 + s * 0.006, 0.157], size: [0.02, 0.006, 0.006], turn: [0, 0, 0.5 + s * 0.7] });
    m.add(ball(8, 5), gold.getStyle(), { at: [0.2, 0.06, 0.1], size: [0.05, 0.045, 0.045] });
  },
  // it came from the sky: a dark stone, open on one side, blue light inside
  star(m) {
    const iron = C('#2d3050'), edge = C('#646a98'), blue = C('#8fa2ff'), white = C('#f3f4ff');
    for (const s of [-1, 1]) { const g = flat(new THREE.IcosahedronGeometry(1, 1)), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + 0.12 * sin(P.getX(i) * 7 + P.getY(i) * 5 + s) * cos(P.getZ(i) * 6); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } g.computeVertexNormals(); m.add(g, (x, y) => mix(iron, edge, (y - 0.08) * 2.4), { at: [s * 0.13, 0.13, s * -0.02], size: [0.12, 0.15 + (s > 0 ? 0.03 : 0), 0.16], turn: [0, s, s * -0.36] }); }
    for (const [x, y, z, h, a, b] of [[0, 0.1, 0, 0.4, 0, 0], [0.03, 0.09, 0.07, 0.24, 0.5, -0.2], [-0.03, 0.09, -0.07, 0.26, -0.5, 0.2]]) m.add(flat(lathe([[0, 0], [0.042, h * 0.35], [0, h]], 4)), (X, Y) => mix(blue, white, (Y - 0.12) * 3), { at: [x, y, z], turn: [a, x * 20, b] });
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.6; m.add(flat(new THREE.OctahedronGeometry(1, 0)), white.getStyle(), { at: [sin(a) * 0.26, 0.42 + (i % 2) * 0.12, cos(a) * 0.26], size: [0.018, 0.034, 0.018] }); }
  },
};

const LAMP = {
  paper(m) { // round, of bamboo hoops and paper, a red cap and a tassel
    const deep = C('#f5b45c'), warm = C('#ffe6ac'), pale = C('#fff8e2'), red = '#c4402f', gold = '#e8b64c', prof = [];
    for (let i = 0; i <= 16; i++) { const k = i / 16, a = (k - 0.5) * PI * 0.86; prof.push([cos(a) * 0.178 * (i % 2 ? 0.965 : 1), 0.255 + sin(a) * 0.145]); }
    m.add(lathe(prof, 18), (x, y) => mix(mix(warm, pale, 1 - Math.abs(y - 0.25) * 6), deep, (0.2 - y) * 5));
    for (const [y, r] of [[0.402, 0.066], [0.108, 0.062]]) m.add(rod(r, r * 0.94, 0.03, 14), red, { at: [0, y, 0] }).add(hoop(r, 0.007, 4, 14), gold, { at: [0, y + (y > 0.2 ? -0.014 : 0.014), 0], turn: [PI / 2, 0, 0] });
    m.add(rod(0.006, 0.006, 0.05), gold, { at: [0, 0.075, 0] }).add(ball(7, 5), red, { at: [0, 0.056, 0], size: [0.016, 0.013, 0.016] }).add(rod(0.018, 0.008, 0.07, 7), '#d9553e', { at: [0, 0.015, 0] });
    m.add(hoop(0.032, 0.006, 4, 12), gold, { at: [0, 0.452, 0] });
  },
  jade(m) { // slim, six panes of jade in a dark green frame
    const mid = C('#58c493'), light = C('#d5fbe2'), dark = '#1d5c4e', gold = '#d9b560', n = 6;
    m.add(flat(lathe([[0.09, 0.09], [0.15, 0.17], [0.158, 0.31], [0.1, 0.41]], n)), (x, y) => mix(mid, light, 0.95 - Math.abs(y - 0.26) * 5));
    for (let i = 0; i < n; i++) { const a = i * TAU / n, b = i / n * TAU; for (const [r0, y0, r1, y1] of [[0.09, 0.09, 0.15, 0.17], [0.15, 0.17, 0.158, 0.31], [0.158, 0.31, 0.1, 0.41]]) { const p = V(sin(a) * r0, y0, cos(a) * r0), q = V(sin(b) * r1, y1, cos(b) * r1), d = q.clone().sub(p), l = d.length(), t = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l))); m.add(rod(0.009, 0.009, l + 0.006, 4), dark, { at: p.add(q).multiplyScalar(0.5).toArray(), turn: [t.x, t.y, t.z] }); } }
    m.add(rod(0.105, 0.075, 0.035, 6), dark, { at: [0, 0.422, 0], turn: [0, 0, 0] }).add(rod(0.07, 0.096, 0.035, 6), dark, { at: [0, 0.078, 0] });
    m.add(hoop(0.05, 0.016, 6, 16), '#8fe0b4', { at: [0, 0.03, 0] }).add(hoop(0.03, 0.006, 4, 12), gold, { at: [0, 0.462, 0] }).add(ball(6, 4), gold, { at: [0, 0.436, 0], size: [0.018, 0.012, 0.018] });
  },
  gold(m) { // a small palace: a roof with corners that curl up, panes of amber
    const deep = C('#f09a25'), light = C('#fff0b8'), gold = C('#e7b23f'), dark = C('#a8691d'), n = 6;
    m.add(flat(lathe([[0.108, 0.1], [0.135, 0.31]], n)), (x, y) => mix(deep, light, 1 - Math.abs(y - 0.21) * 6.5));
    for (let i = 0; i < n; i++) { const a = i * TAU / n; m.add(rod(0.011, 0.012, 0.225, 5), gold.getStyle(), { at: [sin(a) * 0.123, 0.205, cos(a) * 0.123], turn: [cos(a) * 0.13, 0, -sin(a) * 0.13] }); m.add(ball(6, 4), '#c8402f', { at: [sin(a) * 0.218, 0.32, cos(a) * 0.218], size: [0.014, 0.02, 0.014] }); }
    const roof = new THREE.CylinderGeometry(0.03, 0.2, 0.1, n, 3, true), P = roof.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), k = clamp((0.05 - P.getY(i)) / 0.1); P.setXYZ(i, x * (1 + 0.12 * k * k), P.getY(i) - 0.03 * sin(k * PI) + 0.012 * k, z * (1 + 0.12 * k * k)); } roof.computeVertexNormals();
    m.add(roof, (x, y) => mix(dark, gold, (y - 0.3) * 9), { at: [0, 0.372, 0] }).add(new THREE.CylinderGeometry(0.21, 0.15, 0.018, n), dark.getStyle(), { at: [0, 0.324, 0] });
    m.add(rod(0.112, 0.126, 0.026, n), gold.getStyle(), { at: [0, 0.088, 0] }).add(rod(0.08, 0.11, 0.022, n), dark.getStyle(), { at: [0, 0.064, 0] }).add(ball(8, 6), gold.getStyle(), { at: [0, 0.434, 0], size: [0.03, 0.026, 0.03] }).add(hoop(0.026, 0.006, 4, 12), gold.getStyle(), { at: [0, 0.476, 0] }).add(rod(0.02, 0.008, 0.052, 7), '#c8402f', { at: [0, 0.027, 0] });
  },
  sky(m) { // a lantern of the night: tall, open below, stars on it
    const night = C('#5160c9'), day = C('#a9b8ff'), glow = C('#fff3d0'), gold = '#ecd48a', prof = [[0.115, 0.06], [0.142, 0.14], [0.165, 0.25], [0.165, 0.34], [0.135, 0.405], [0.07, 0.438], [0, 0.447]];
    m.add(lathe(prof, 16), (x, y) => mix(mix(glow, day, (y - 0.06) * 6.5), night, (y - 0.22) * 4.4)).add(hoop(0.116, 0.009, 5, 18), gold, { at: [0, 0.06, 0], turn: [PI / 2, 0, 0] });
    for (const s of [0, PI / 2]) m.add(rod(0.004, 0.004, 0.23, 4), gold, { at: [0, 0.06, 0], turn: [PI / 2, 0, s] }); m.add(ball(7, 5), '#fff0b0', { at: [0, 0.082, 0], size: [0.026, 0.034, 0.026] });
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.17 + (i * 0.618 % 1) * 0.22, r = y < 0.25 ? 0.142 + (y - 0.14) * 0.21 : y < 0.34 ? 0.166 : 0.166 - (y - 0.34) * 0.48, s = 0.009 + (i % 3) * 0.005; m.add(flat(new THREE.OctahedronGeometry(1, 0)), '#fffbe6', { at: [sin(a) * r, y, cos(a) * r], size: [s, s * 1.5, s * 0.5], turn: [0, a, 0] }); }
    m.add(hoop(0.026, 0.006, 4, 12), gold, { at: [0, 0.47, 0] });
  },
};
const kept = new Map(), once = (k, f) => { if (!kept.has(k)) { const m = maker(); f(m); const g = m.done(); g.name = k; g.userData.keep = true; kept.set(k, g); } return kept.get(k); }; // made once, shared by everybody who shows it: do not dispose
export const stoneShape = kind => once('stone_' + kind, STONE[kind] || STONE.quartz), lanternShape = kind => once('lamp_' + kind, LAMP[kind] || LAMP.paper);

export const HOOK = [1.24, 0.3];
export const poleShape = () => once('pole', m => {
  const low = C('#6f7f3f'), high = C('#c3b56a'), ring = C('#8a7a3c'), stone = C('#8f959c'), pale = C('#c4c8c6'), [Y, Z] = HOOK, c = new THREE.CatmullRomCurve3([V(0, -0.05, 0), V(0.01, 0.55, -0.015), V(0, 1.12, 0), V(0, 1.36, 0.09), V(0, 1.4, 0.21), V(0, Y + 0.07, Z), V(0, Y, Z - 0.015)]);
  m.add(new THREE.TubeGeometry(c, 16, 0.017, 6), (x, y) => mix(low, high, y / 1.2)); for (const y of [0.24, 0.52, 0.8, 1.06]) m.add(hoop(0.0185, 0.006, 4, 8), ring.getStyle(), { at: [0.008 * sin(y * 2.6), y, -0.012 * sin(y * 2.7)], turn: [PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; m.add(ball(7, 5), (x, y) => mix(stone, pale, y * 11), { at: [sin(a) * 0.075, 0.018, cos(a) * 0.075], size: [0.052 + (i % 2) * 0.014, 0.04 + (i % 3) * 0.008, 0.046], turn: [0, a, 0] }); }
  m.add(rod(0.02, 0.026, 0.05, 6), '#c4402f', { at: [0, 1.16, 0.003] });
});

export function benchShape() {
  return once('bench', m => {
    const wood = C('#a06a3f'), dark = C('#74472b'), top = C('#c08a55'), grain = (x, y, z) => mix(top, wood, 0.35 + 0.35 * sin(z * 46 + sin(x * 5) * 1.4)), paper = '#fff4dc', red = '#c4402f';
    for (const [x, z] of [[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.28], [0.62, 0.28]]) m.add(box(0.09, 0.6, 0.09), (X, y) => mix(dark, wood, y * 1.4), { at: [x, 0.3, z] });
    for (const z of [-0.28, 0.28]) m.add(box(1.2, 0.06, 0.05), dark.getStyle(), { at: [0, 0.2, z] }); for (let i = 0; i < 4; i++) m.add(box(1.52, 0.055, 0.185), grain, { at: [0, 0.62, -0.291 + i * 0.194] });
    for (const x of [-0.72, 0.72]) m.add(box(0.05, 0.05, 0.86), dark.getStyle(), { at: [x, 0.575, 0] });
    // a stick with a line of small lanterns over it: seen from far you know what is made here
    for (const x of [-0.7, 0.7]) m.add(rod(0.026, 0.02, 1.25, 6), wood.getStyle(), { at: [x, 1.24, -0.33] }); m.add(rod(0.018, 0.018, 1.56, 6), dark.getStyle(), { at: [0, 1.84, -0.33], turn: [0, 0, PI / 2] });
    for (const [x, c, d] of [[-0.42, '#ffdf9c', red], [0, '#b9f2d2', '#1d5c4e'], [0.42, '#ffd070', '#a8691d']]) m.add(rod(0.004, 0.004, 0.13, 3), dark.getStyle(), { at: [x, 1.77, -0.33] }).add(ball(12, 8), c, { at: [x, 1.6, -0.33], size: [0.105, 0.1, 0.105] }).add(rod(0.045, 0.045, 0.024, 10), d, { at: [x, 1.7, -0.33] }).add(rod(0.045, 0.045, 0.024, 10), d, { at: [x, 1.5, -0.33] }).add(rod(0.012, 0.006, 0.07, 5), d, { at: [x, 1.45, -0.33] });
    // on the table: a sheet of paper, a frame that is half done, a pot with brushes, a bundle of reed, a piece of quartz
    m.add(box(0.42, 0.006, 0.3), paper, { at: [-0.1, 0.652, 0.1], turn: [0, 0.18, 0] }).add(box(0.38, 0.006, 0.28), '#fffaf0', { at: [-0.06, 0.658, 0.12], turn: [0, -0.1, 0] });
    for (let i = 0; i < 4; i++) m.add(hoop(0.13 * sin(PI * (0.24 + i * 0.175)), 0.006, 4, 16), '#d9b26a', { at: [0.42, 0.7 + i * 0.075, -0.06], turn: [PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; m.add(rod(0.005, 0.005, 0.27, 4), '#d9b26a', { at: [0.42 + sin(a) * 0.115, 0.79, -0.06 + cos(a) * 0.115] }); }
    m.add(lathe([[0, 0], [0.055, 0], [0.065, 0.06], [0.05, 0.13], [0.056, 0.14], [0.044, 0.14], [0.04, 0.05]], 12), '#5f94a8', { at: [-0.56, 0.65, -0.14] }); for (const [a, c] of [[0.2, red], [-0.18, '#2b3a40'], [0.04, '#2c6e66']]) m.add(rod(0.008, 0.007, 0.26, 5), '#d9b26a', { at: [-0.56 + a * 0.2, 0.83, -0.14], turn: [a * 0.6, 0, -a] }).add(ball(5, 4), c, { at: [-0.56 + a * 0.42, 0.965, -0.14 + a * 0.08], size: [0.012, 0.03, 0.012] });
    for (let i = 0; i < 7; i++) m.add(rod(0.011, 0.009, 0.52, 5), i % 2 ? '#c9b46a' : '#b2a05a', { at: [-0.42 + (i % 4) * 0.022, 0.666 + (i > 3 ? 0.02 : 0), 0.22 + (i % 3) * 0.012], turn: [0, 0.3 + i * 0.03, PI / 2] }); m.add(hoop(0.036, 0.007, 4, 10), red, { at: [-0.4, 0.676, 0.23], turn: [0, 0.3 + PI / 2, 0] });
    m.add(flat(lathe([[0.03, 0], [0.036, 0.05], [0, 0.13]], 6)), '#eef4ff', { at: [0.18, 0.65, -0.18], turn: [0.1, 0, 0.2] }).add(flat(lathe([[0.022, 0], [0.026, 0.03], [0, 0.085]], 6)), '#d6e2f6', { at: [0.235, 0.65, -0.15], turn: [0.3, 0, -0.4] });
  });
}
