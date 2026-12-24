// CHEN'S GARDEN: where the servers take a dish that is ready. Two warm trolleys (between the bar room and the front, and before the south
// rooms), the buffet, the counter of the pavilion outside, and the hatch of the kitchen. One mesh for all, one colour picture less: only
// painted corners. The cup of tea that is poured for you belongs to the same mesh: it moves, it is not another thing to draw.
//   STATIONS[i] = { id, at: [x, z, yaw] where a server stands, pick: [x, y, z] where the plate stands }      SOLIDS: what you bump into
//   const S = createStations({ look, plan })      S.group      S.cup([x, y, z] | null)      S.tris      S.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { FLOOR, BAR, BUFFET } from '../places/resto_plan.js';
import { PAVILION } from '../places/resto_yard.js';
import { things } from './crowd_things.js';

const PI = Math.PI, HX = 0.46, HZ = 0.24, TOP = 0.90; // half as long, half as deep; how high a plate stands
export const TROLLEYS = [{ id: 'front', x: -4.90, z: -2.34, yaw: 0 }, { id: 'south', x: -5.00, z: 9.30, yaw: 0 }];
export const STATIONS = [
  ...TROLLEYS.map(t => ({ id: t.id, at: [t.x, t.z - 0.62, 0], pick: [t.x + 0.02, FLOOR + TOP + 0.004, t.z - 0.03] })),
  { id: 'buffet', at: [BUFFET.box[0] - 0.42, 0.44, PI / 2], pick: [BUFFET.box[0] + 0.13, FLOOR + BUFFET.h + 0.012, 0.44] },
  { id: 'pavilion', at: [PAVILION.counter[0] - 0.42, 16.1, PI / 2], pick: [PAVILION.counter[0] + 0.14, PAVILION.counter[4] + 0.01, 16.1], out: true },
];
export const SOLIDS = TROLLEYS.map(t => ({ kind: 'box', name: 'service', x: t.x, z: t.z, hx: HX, hz: HZ, y: FLOOR + 1.36, h: 1.36 }));

const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export function createStations({ look }) {
  const P = [], N = [], C = [], I = [];
  const put = (g, col, x, y, z, k = 1) => { const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3, c = rgb(col); for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); N.push(n.getX(i), n.getY(i), n.getZ(i)); const s = k * (0.86 + 0.14 * n.getY(i)); C.push(c[0] * s, c[1] * s, c[2] * s, 1); } for (const i of g.index.array) I.push(i + o); g.dispose(); };
  const box = (x, y, z, a, b, c, col, k) => put(new THREE.BoxGeometry(a * 2, b * 2, c * 2), col, x, y, z, k), rod = (x, y, z, r, h, col, n = 8) => put(new THREE.CylinderGeometry(r, r, h, n, 1, true), col, x, y, z), dome = (x, y, z, r, col) => { put(new THREE.SphereGeometry(r, 12, 5, 0, PI * 2, 0, PI / 2), col, x, y, z); put(new THREE.SphereGeometry(0.014, 6, 4), '#C99A4B', x, y + r + 0.012, z); };
  const WOOD = '#6B2F26', DARK = '#3A2320', BRASS = '#C99A4B', STEEL = '#C9CDD0', CLOTH = '#F4EEE0';
  for (const t of TROLLEYS) { const { x, z } = t, y = FLOOR; // a cupboard on wheels: red wood, brass corners, a white cloth, two warm lamps over the plates
    box(x, y + 0.47, z, HX - 0.02, 0.33, HZ - 0.02, WOOD); box(x, y + 0.12, z, HX, 0.022, HZ, DARK); box(x, y + 0.82, z, HX, 0.022, HZ, DARK); box(x, y + TOP - 0.030, z, HX - 0.03, 0.028, HZ - 0.03, '#8E5A3C'); box(x, y + TOP - 0.004, z, HX - 0.05, 0.004, HZ - 0.045, CLOTH);
    for (const s of [-1, 1]) { box(x + s * 0.215, y + 0.47, z - HZ + 0.016, 0.195, 0.27, 0.006, '#7E3A2E'); box(x + s * 0.035, y + 0.50, z - HZ + 0.004, 0.008, 0.06, 0.008, BRASS); rod(x + s * (HX - 0.03), y + 1.12, z + HZ - 0.05, 0.010, 0.48, BRASS); for (const f of [-1, 1]) { put(new THREE.CylinderGeometry(0.05, 0.05, 0.026, 10).rotateZ(PI / 2), DARK, x + s * (HX - 0.07), y + 0.05, z + f * (HZ - 0.06)); box(x + s * (HX - 0.012), y + 0.47, z + f * (HZ - 0.012), 0.014, 0.335, 0.014, BRASS); } }
    box(x, y + 1.345, z - 0.01, HX, 0.014, HZ - 0.06, DARK); box(x, y + 1.31, z - HZ + 0.06, HX, 0.022, 0.008, BRASS); for (const s of [-0.24, 0.24]) { put(new THREE.CylinderGeometry(0.022, 0.075, 0.07, 10, 1, true), BRASS, x + s, y + 1.297, z); put(new THREE.SphereGeometry(0.030, 8, 5), '#FFE9B0', x + s, y + 1.272, z, 1.5); }
    for (const s of [-0.29, 0.31]) { put(new THREE.CylinderGeometry(0.125, 0.10, 0.012, 14), '#F7F4EC', x + s, y + TOP + 0.007, z + 0.01); dome(x + s, y + TOP + 0.013, z + 0.01, 0.105, STEEL); }
    for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(0.075, 0.055, 0.010, 12), i % 2 ? '#F7F4EC' : '#E4EBF1', x - 0.02, y + TOP + 0.010 + i * 0.011, z + 0.150);
  }
  const from = P.length / 3, c = things('cup'), n = c.P.length / 3, at = from; for (let i = 0; i < n; i++) { P.push(0, -9, 0); N.push(c.N[i * 3], c.N[i * 3 + 1], c.N[i * 3 + 2]); const k = c.C.length / n; C.push(c.C[i * k], c.C[i * k + 1], c.C[i * k + 2], 1); } for (const i of c.I) I.push(i + at);
  const g = new THREE.BufferGeometry(), scale = c.C instanceof Float32Array ? 1 : 65535, own = Float32Array.from(P); for (let i = from * 4; i < C.length; i++) if (i % 4 < 3) C[i] /= scale;
  g.setAttribute('position', new THREE.BufferAttribute(own, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(N), 3)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(C), 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
  const mesh = new THREE.Mesh(g, look.toon({ kind: 'plain', vertexColors: true })); mesh.name = 'service'; mesh.frustumCulled = false; mesh.receiveShadow = true;
  let was = null; return { group: mesh, tris: I.length / 3, get at() { return was; },
    cup(p) { was = p; for (let i = 0; i < n; i++) { own[(from + i) * 3] = p ? c.P[i * 3] + p[0] : 0; own[(from + i) * 3 + 1] = p ? c.P[i * 3 + 1] + p[1] : -9; own[(from + i) * 3 + 2] = p ? c.P[i * 3 + 2] + p[2] : 0; } const a = g.attributes.position; a.clearUpdateRanges?.(); a.addUpdateRange?.(from * 3, n * 3); a.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); g.dispose(); } };
}
