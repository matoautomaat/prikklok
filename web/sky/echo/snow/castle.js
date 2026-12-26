// WOLKENTUIN, the snow quest: the palace of ice. STUB: four grey blocks that rise, and the plinth with its stair to stand on; builder D replaces this file.
import { stub } from './stub.js';
import { GROW, LIFT, END } from './cues.js';
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function createCastle(K) {
  const S = stub(K), { H } = K.places, born = Object.fromEntries(GROW.map(g => [g[0], g])), parts = [['plinth', 0, -2.5, 26, 4.2, 21], ['shell', 0, -1.75, 19, 13.5, 15], ['rear', 0, -11, 24, 26, 3], ['crown', 0, -5, 3, 45, 3]].map(([id, x, z, w, h, d]) => ({ id, h, m: S.box(H.x + x, h / 2, H.z + z, w, h, d, 0x9fc4dc) })); let T = 999, sink = 0;
  for (const p of parts) p.m.userData.always = true; S.g.visible = false;
  const draw = () => { for (const p of parts) { const g = born[p.id], k = Math.max(.001, ease((T - g[1]) / g[2]) * (1 - sink)); p.m.visible = k > .002; p.m.scale.y = k; p.m.position.y = p.h * k / 2; } };
  const P = { door: [0, 4.2, 8, 0], hall: [0, 4.2, 1, 0], lamp: [0, 10.8, -1.5, 0], sky: [0, 26.2, 0, 0], eira: [2.2, 4.2, 6.8, 0], pal: [-2.2, 4.2, 6.8, 0], slide: [17, 0, 15, 0] };
  return {
    async build() { S.g.visible = true; draw(); }, time(t) { T = t; draw(); }, melt(k) { sink = k; draw(); }, lit() {}, view() {}, disc() { const k = ease((Math.min(T, END) - LIFT.t0) / (LIFT.t1 - LIFT.t0)); return { x: H.x, y: LIFT.y0 + (LIFT.y1 - LIFT.y0) * k, z: H.z - 1.5 }; },
    solids: () => [{ kind: 'box', x: H.x, z: H.z - 2.5, y: 4.2, hx: 13, hz: 10.5, h: 4.2 }, { kind: 'ramp', x: H.x, z: H.z + 11.5, y: 4.2, y0: 0, y1: 4.2, hx: 5, hz: 3.5, ux: 0, uz: -1, lhx: 5, lhz: 3.5, h: 1 }, { kind: 'box', x: H.x, z: H.z - 1.75, y: 13.5, hx: 9.6, hz: 7.5, h: 9.3, wall: true }],
    inside: (x, y, z) => (Math.abs(x - H.x) < 9.6 && z - H.z > -9 && z - H.z < 5.6 && y > 4 && y < 13.5 ? 1 : 0), point(n) { const [x, y, z, yaw] = P[n]; return { x: H.x + x, y, z: H.z + z, yaw }; }, part: () => ({ box: null, front: () => ({ x: H.x, y: 2, z: H.z + 8 }) }),
    update() {}, get calls() { return S.calls; }, get tris() { return S.tris; }, dispose() { S.dispose(); },
  };
}
