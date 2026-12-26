// WOLKENTUIN, the dark mountain: the Slag Yard, a round floor of black cinder with fire in its joints that hangs over the west edge, and who works there: Warlord
// Ashyoke. Fetched by echo/peak.js when you come near. Where the floor and the heaps stand: YARD in places/peak.js.
//   const T = createYard(X, { tell, told, play })    T.lair: what combat/lair.js asks for (bellwater/wilds.js)    T.update(dt, room)    T.fighting    T.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { YARD } from '../places/peak.js';
import { createWild } from './bellwater/wilds.js';
import { createGate } from './peak_gate.js'; // THE HORNED GATE
const { sin, cos, PI, hypot, max, min, floor } = Math, TAU = PI * 2, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n));
const LAVA = 0xff6a1f, HOT = 0xffc24a;
// One mesh of coloured triangles: plates of cinder with light between them, its broken edge, the rock under it, and the heaps of slag round it.
function yardOf() {
  const P = [], C = [], c = new THREE.Color(), put = (a, col, dim = 1) => { c.set(col).multiplyScalar(dim); for (const q of a) { P.push(...q); C.push(c.r, c.g, c.b); } }, quad = (a, b, d, e, col, dim) => put([a, b, d, a, d, e], col, dim);
  const at = (r, a, y) => [sin(a) * r, y, cos(a) * r], R = YARD.r, ROWS = [[0, 1.9, 5], [1.9, 4.6, 9], [4.6, 7.4, 14], [7.4, 10.2, 19], [10.2, 12.8, 24], [12.8, R, 30]], CINDER = [0x39343a, 0x433c40, 0x322e34, 0x4a4144, 0x3c3839];
  ROWS.forEach(([r0, r1, n], k) => { for (let i = 0; i < n; i++) {
    const g = .07 / max(.8, r1), off = .37 * k, a0 = (i + off + .16 * (some(k * 9 + i) - .5)) * TAU / n + g, a1 = (i + 1 + off + .16 * (some(k * 9 + (i + 1) % n) - .5)) * TAU / n - g, s = some(k * 41 + i), y = .014 + .02 * s, col = CINDER[floor(s * 5)], m = n < 12 ? 3 : 2, out = k === 5 ? R + .6 * some(i * 3.7) - .2 : r1 - .09, inn = r0 + (r0 ? .09 : 0);
    for (let j = 0; j < m; j++) { const b0 = a0 + (a1 - a0) * j / m, b1 = a0 + (a1 - a0) * (j + 1) / m; quad(at(inn, b0, y), at(out, b0, y), at(out, b1, y), at(inn, b1, y), col, .9 + .2 * some(i * 7 + j)); if (k === 5) quad(at(out, b0, y), at(out - .3, b0, -2.2), at(out - .3, b1, -2.2), at(out, b1, y), 0x2a2528); } } });
  for (let i = 0; i < 48; i++) { const a = i * TAU / 48, b = (i + 1) * TAU / 48; // the rock below
    const u = [R - .3, 10.4 + 1.2 * some(i), 5.8 + some(i + 9), .4], w = [R - .3, 10.4 + 1.2 * some((i + 1) % 48), 5.8 + some((i + 1) % 48 + 9), .4], h = [-2.2, -4.4, -8, -12]; for (let j = 0; j < 3; j++) quad(at(u[j], a, h[j]), at(u[j + 1], a, h[j + 1]), at(w[j + 1], b, h[j + 1]), at(w[j], b, h[j]), 0x2e292c, 1 - .16 * j + .1 * some(i + j * 5)); }
  YARD.slag.forEach((a, i) => { const h = 1.9 + .6 * sin(i * 2.7), x = sin(a) * (R - .5), z = cos(a) * (R - .5), n = 6, ring = (r, y, t) => Array.from({ length: n }, (_, j) => { const w = j * TAU / n + t, q = r * (.82 + .36 * some(i * 13 + j)); return [x + sin(w) * q, y, z + cos(w) * q]; }), lo = ring(1.75, -.3, i), mi = ring(1.25, h * .55, i + .3), hi = ring(.5, h, i + .6);
    for (let j = 0; j < n; j++) { const k = (j + 1) % n, d = .85 + .3 * some(i * 5 + j); quad(lo[j], lo[k], mi[k], mi[j], 0x3a3336, d); quad(mi[j], mi[k], hi[k], hi[j], some(i * 3 + j) > .8 ? 0x7a3a22 : 0x453c3e, d); put([hi[j], hi[k], [x, h + .25, z]], 0x544a4a, d); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
// What glows: the bed of fire between the plates, darker to the edge.
function bedOf() {
  const P = [], C = [], c = new THREE.Color(), d = new THREE.Color(), n = 40, L = [0, 4, 8, 12, YARD.r - .3]; for (let k = 0; k < L.length - 1; k++) for (let i = 0; i < n; i++) { const v = (l, j) => { const a = j * TAU / n, r = L[l]; c.set(HOT).lerp(d.set(LAVA), min(1, r / 6)).multiplyScalar((1 - .62 * r / YARD.r) * (.7 + .3 * some(l * 7 + j % n))); P.push(sin(a) * r, -.012, cos(a) * r); C.push(c.r, c.g, c.b); }; v(k, i); v(k + 1, i); v(k + 1, i + 1); v(k, i); v(k + 1, i + 1); v(k, i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
// The rim of the turtle's shell stands up along the edge of the land. Where the yard goes out over it, it lies lower (as behind the mountain: peak_terrace.js).
function lower(scene) {
  const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); let turtle = null; scene.traverse(o => { if (o.name === 'turtle') turtle ||= o; }); if (!turtle) return own; turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P) continue; const was = []; back.copy(m.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const d = hypot(v.x - YARD.x, v.z - YARD.z), k = 1 - min(1, max(0, d - YARD.r - 1.5) / 6); if (!k || v.x > -52.5 || v.y < -1.6) continue; was.push(i, P.getX(i), P.getY(i), P.getZ(i)); v.y += (-1.6 - v.y) * k * k * (3 - 2 * k); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
    if (!was.length) continue; P.needsUpdate = true; own.push(() => { for (let i = 0; i < was.length; i += 4) P.setXYZ(was[i], was[i + 1], was[i + 2], was[i + 3]); P.needsUpdate = true; });
  }
  return own;
}
export function createYard(X, { tell, told, play }) {
  const { C, w, ui, t } = X, me = X.me, g = C.guards.find(q => q.id === 'ashyoke'), group = new THREE.Group(); group.position.set(YARD.x, 0, YARD.z); group.name = 'yard';
  const geo = yardOf(), bed = bedOf(), stone = new THREE.Mesh(geo, w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide })), glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), fire = new THREE.Mesh(bed, glow); stone.receiveShadow = true; group.add(stone, fire); w.scene.add(group);
  const rim = lower(w.scene); let T = 0, dim = 1;
  const lord = createWild(X, { id: 'ashyoke', g, rest: 'sit', key: 'yoke', make: () => ({ update() {}, reset() {}, dispose() {} }),
    notice() { play('growl', { vol: .9, pitch: .6, at: [g.x, 4, g.z], reach: 30 }); },
    won(r) { ui.say(r ? t('pk.ashyoke', { n: r.core || 0 }) : t('pk.notyet'), { icon: r ? 'crystal' : 'offline', ms: 4200 }); } });
  const horn = createGate(X, { tell, told, play, beaten: () => X.store?.state?.giants?.ashyoke?.n > 0, friend: () => !!lord.lair.lent(), fighting: () => lord.fighting });
  return {
    horn, lair: lord.lair, get fighting() { return lord.fighting; }, get body() { return lord.body; }, group,
    update(dt, room) {
      const d = hypot(me.x - YARD.x, me.z - YARD.z); T += dt; group.visible = !room && d < 90; dim += ((lord.fighting ? .3 : 1) - dim) * min(1, dt * 2); glow.color.setScalar(dim * (.82 + .12 * sin(T * 1.7) + .06 * sin(T * 4.3))); /* in a fight the only fire on the floor is the one that hurts */ lord.update(dt); horn.update(dt, room);
      if (!told('yard') && !room && d < 22 && me.y < 4 && me.y > -1) { tell('yard'); ui.say(t('pk.yard'), { icon: 'paw', ms: 3600 }); }
    },
    dispose() { horn.dispose(); lord.dispose(); group.removeFromParent(); geo.dispose(); bed.dispose(); glow.dispose(); stone.material.dispose?.(); for (const f of rim) f(); },
  };
}
