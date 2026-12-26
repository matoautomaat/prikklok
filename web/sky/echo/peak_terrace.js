// WOLKENTUIN, the dark mountain: the Moulting Terrace, a round floor of old stone that hangs over the edge behind the mountain, and who sheds her shells there:
// Empress Ithrassa. Fetched by echo/peak.js when you walk round the mountain. Where the floor and the shells stand: TERRACE in places/peak.js.
//   const T = createTerrace(X, { tell, told, play })    T.lair: what combat/lair.js asks for (bellwater/wilds.js)    T.update(dt, room)    T.fighting    T.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { TERRACE } from '../places/peak.js';
import { createWild } from './bellwater/wilds.js';
import { createLinks, ring } from './beasts/empress_links.js';
const NECK = [15, 6]; // metres out, metres down
const { sin, cos, PI, hypot, max } = Math, TAU = PI * 2, some = n => (n = sin(n * 127.1) * 43758.5453, n - Math.floor(n));

// One mesh of coloured triangles: the floor in rings of slabs, no two of the same grey, its broken edge and the rock under it that carries it.
function floorOf() {
  const P = [], C = [], c = new THREE.Color(), put = (a, col, dim = 1) => { c.set(col).multiplyScalar(dim); for (const q of a) { P.push(...q); C.push(c.r, c.g, c.b); } }, quad = (a, b, d, e, col, dim) => put([a, b, d, a, d, e], col, dim);
  const at = (r, a, y) => [sin(a) * r, y, cos(a) * r], R = TERRACE.r, ROWS = [[0, 1.5, 6], [1.5, 4, 10], [4, 6.8, 16], [6.8, 9.6, 22], [9.6, 12.4, 28], [12.4, R, 34]], STONE = [0x5d5a68, 0x676273, 0x54525f, 0x6f6a78, 0x5a5d66];
  ROWS.forEach(([r0, r1, n], k) => { for (let i = 0; i < n; i++) {
    const g = .035 / max(.6, r1), a0 = (i + .5 * (k % 2)) * TAU / n + g, a1 = (i + 1 + .5 * (k % 2)) * TAU / n - g, s = some(k * 41 + i), y = .012 + .02 * s, col = STONE[Math.floor(s * 5)], m = n < 12 ? 3 : 2, out = k === 5 ? R + .5 * some(i * 3.7) - .1 : r1 - .05, inn = r0 + (r0 ? .05 : 0);
    for (let j = 0; j < m; j++) { const b0 = a0 + (a1 - a0) * j / m, b1 = a0 + (a1 - a0) * (j + 1) / m; quad(at(inn, b0, y), at(out, b0, y), at(out, b1, y), at(inn, b1, y), col, .92 + .16 * some(i * 7 + j)); if (k === 5) quad(at(out, b0, y), at(out - .3, b0, -2.4), at(out - .3, b1, -2.4), at(out, b1, y), 0x3f3b48); } } });
  for (let i = 0; i < 48; i++) { const a = i * TAU / 48, b = (i + 1) * TAU / 48; quad(at(.02, a, -.004), at(R - .1, a, -.004), at(R - .1, b, -.004), at(.02, b, -.004), 0x2a2434); // the joints between the slabs
    const u = [R - .3, 10.6 + 1.2 * some(i), 6.2 + some(i + 9), .4], w = [R - .3, 10.6 + 1.2 * some((i + 1) % 48), 6.2 + some((i + 1) % 48 + 9), .4], h = [-2.4, -4.6, -8.6, -13]; for (let j = 0; j < 3; j++) quad(at(u[j], a, h[j]), at(u[j + 1], a, h[j + 1]), at(w[j + 1], b, h[j + 1]), at(w[j], b, h[j]), 0x3a3644, 1 - .16 * j + .1 * some(i + j * 5)); }
  // a line cut into the floor, the whole way round, as if somebody had walked the same circle for a thousand years
  for (const [r, w] of [[10.5, .16], [5.4, .1]]) for (let i = 0; i < 72; i++) { const a = i * TAU / 72, b = (i + 1) * TAU / 72; quad(at(r - w, a, .036), at(r + w, a, .036), at(r + w, b, .036), at(r - w, b, .036), 0x2c2238); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
// The land lies on the back of a turtle, and the rim of its shell stands up along the edge. Where the terrace goes out over it, it lies lower (as the fair does for its train).
function lower(scene) {
  const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); let turtle = null; scene.traverse(o => { if (o.name === 'turtle') turtle ||= o; }); if (!turtle) return own; turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const was = m.geometry, g = was.clone(), P = g.attributes.position; back.copy(m.matrixWorld).invert(); let n = 0;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const d = hypot(v.x - TERRACE.x, v.z - TERRACE.z), k = 1 - Math.min(1, max(0, d - TERRACE.r - 1.5) / 6); if (!k || v.z > -68 || v.y < -1.2) continue; v.y += (-1.2 - v.y) * k * k * (3 - 2 * k); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); n++; }
    if (!n) { g.dispose(); continue; } g.computeVertexNormals(); g.computeBoundingSphere(); m.geometry = g; own.push(() => { if (m.geometry === g) m.geometry = was; g.dispose(); });
  }
  // The living turtle holds its neck right behind here, and its mane came up through the floor: on this land it reaches further out and lower.
  const face = turtle.getObjectByName('lt_head'), neck = face?.skeleton?.bones[2], ball = face?.boundingSphere, [out, down] = NECK;
  if (neck) { neck.position.x += out; neck.position.y -= down; if (ball) { ball.center.x += out; ball.center.y -= down; } own.push(() => { neck.position.x -= out; neck.position.y += down; if (ball) { ball.center.x -= out; ball.center.y += down; } }); }
  return own;
}
export function createTerrace(X, { tell, told, play }) {
  const { C, w, ui, t } = X, me = X.me, g = C.guards.find(q => q.id === 'empress'), group = new THREE.Group(); group.position.set(TERRACE.x, 0, TERRACE.z); group.name = 'terrace';
  const geo = floorOf(), stone = new THREE.Mesh(geo, w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide })); stone.receiveShadow = true; group.add(stone);
  // the shells she shed: a wall of them on the outside, some on the way up
  const list = TERRACE.shells.map((a, i) => { const r = TERRACE.r - .5; return [sin(a) * r, 0, cos(a) * r, a + PI / 2 + .3 * (some(i) - .5), 2.5 + .7 * some(i + 3), .2 * (some(i + 5) - .5)]; }), way = [[-9.5, 17.5, 1.4], [-11, 21, .9], [8.6, 16.4, 1.2], [12, 19.5, .8], [-15.5, 15.5, 1], [15, 14.6, 1.1]].map(([x, z, s], i) => [x, 0, z, i * 1.9, s, .25 * (i % 2 ? 1 : -1)]).filter(q => Number.isFinite(C.ground?.(TERRACE.x + q[0], TERRACE.z + q[2]) ?? 0));
  const all = [...list, ...way], shells = new THREE.InstancedMesh(ring(1), w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide }), all.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  all.forEach(([x, y, z, yaw, s, lean], i) => shells.setMatrixAt(i, m.compose(new THREE.Vector3(x, y - .05, z), q.setFromEuler(e.set(lean * .4, yaw, lean)), new THREE.Vector3(s, s * .82, s)))); shells.frustumCulled = false; group.add(shells); w.scene.add(group);
  const rim = lower(w.scene);
  const queen = createWild(X, { id: 'empress', g, rest: 'sit', key: 'links', make: B => createLinks(B, w.look, w.scene),
    notice() { play('growl', { vol: .8, pitch: 1.5, at: [g.x, 4, g.z], reach: 30 }); play('rustle', { vol: .7, pitch: 1.4, at: [g.x, 1, g.z], reach: 30 }); },
    won(r) { ui.say(r ? t('pk.queen', { n: r.core || 0 }) : t('pk.notyet'), { icon: r ? 'crystal' : 'offline', ms: 4200 }); } });
  return {
    lair: queen.lair, get fighting() { return queen.fighting; }, get body() { return queen.body; }, group,
    update(dt, room) {
      const d = hypot(me.x - TERRACE.x, me.z - TERRACE.z); group.visible = !room && d < 90; queen.update(dt);
      if (!told('shells') && !room && d < 24 && me.y < 4 && me.y > -1) { tell('shells'); ui.say(t('pk.shells'), { icon: 'paw', ms: 3600 }); }
    },
    dispose() { queen.dispose(); group.removeFromParent(); geo.dispose(); shells.dispose(); for (const f of rim) f(); },
  };
}
