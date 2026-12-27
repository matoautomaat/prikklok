// WOLKENTUIN, the dark mountain: what stands along the way to the Moulting Terrace (places/peak_way.js): signs with her picture, her name and how strong she is,
// the shells she shed, and the largest of them as a gate. And her mark on both maps (C.marks), once you have been near her or met her.
//   const Y = createWay(X, { tell, told })    Y.update(dt, room)    Y.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { TERRACE, YARD } from '../places/peak.js';
import { EMPRESS } from './rules/giants.js';
import { ring } from './beasts/empress_links.js';
const { sin, cos, hypot, min, PI } = Math, NEAR = 46;

// Her picture in a few strokes, in a square of 32: one line for the signs, the small map and the map in the book. [d, thickness]
export const QUEEN = (() => {
  const S = [[11.5, 7.5], [2, 12], [9, 16.5], [17, 17], [27, 17.5], [28, 25], [17, 27.5]], at = u => { const k = u < .5 ? 0 : 3, t = u < .5 ? u * 2 : u * 2 - 1, s = 1 - t, [a, b, c, d] = S.slice(k, k + 4); return [0, 1].map(i => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i]); }, f = n => n.toFixed(1); let legs = '';
  for (let i = 1; i < 11; i++) { const u = i / 11, [x, y] = at(u), [a, b] = at(u + .01), l = hypot(a - x, b - y), nx = -(b - y) / l, ny = (a - x) / l; for (const s of [-1, 1]) legs += `M${f(x)} ${f(y)}l${f(nx * 4.6 * s)} ${f(ny * 4.6 * s)}`; }
  return [[legs, 1.3], ['M' + S[0].join(' ') + 'C' + S.slice(1).map(q => q.join(' ')).join(' '), 4.2], ['M11.500 8.300 14.500 6.200', 6], ['M13 5.500C13 2.500 10.500 1.500 8 2M16.500 5.500C18.500 3 21 3 22.500 4.500', 1.3]];
})();
export const queenIcon = `<svg class="sky-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">${QUEEN.map(([d, w]) => `<path d="${d}" style="stroke-width:${w}"/>`).join('')}</svg>`;

// Warlord Ashyoke's mark: a head between two horns.
export const OX = [['M9.500 13C4 12.500 2.500 8 4 4M22.500 13C28 12.500 29.500 8 28 4', 3], ['M10 13.500 16 11.500 22 13.500 20.500 21 16 27 11.500 21Z', 2.4], ['M13.500 23.500H18.500', 1.6]];
export const oxIcon = `<svg class="sky-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${OX.map(([d, w]) => `<path d="${d}" style="stroke-width:${w}"/>`).join('')}</svg>`;

function board() { // dark wood, pale letters; the point of the board shows the way
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const q = cv.getContext('2d'); q.fillStyle = '#2b2333'; q.fillRect(0, 0, 512, 192); q.globalAlpha = .35; for (let i = 0; i < 26; i++) { q.fillStyle = i % 2 ? '#1c1624' : '#42364c'; q.fillRect(0, i * 7.6 + 3 * sin(i * 5), 512, 2.2); } q.globalAlpha = 1;
  q.save(); q.translate(74, 22); q.scale(4.6, 4.6); q.strokeStyle = '#c58bff'; q.lineCap = 'round'; for (const [d, w] of QUEEN) { q.lineWidth = w; q.stroke(new Path2D(d)); } q.restore();
  q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#f6ecd6'; const [en, zh] = EMPRESS.name, two = en.split(' '); q.font = '700 62px Georgia,serif'; q.fillText(two[0], 362, 36); q.fillText(two.slice(1).join(' '), 362, 94); q.font = '600 42px "Noto Serif SC","Songti SC",serif'; q.fillStyle = '#d9b8ff'; q.fillText(zh, 314, 156); q.font = '700 42px Georgia,serif'; q.fillStyle = '#ffb27a'; q.fillText('Lv ' + EMPRESS.level, 454, 157);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return map;
}
const W = 1.4, H = .54, TIP = .42; // half as wide and high as the board; how far its point sticks out
function plates(list, front) { // all boards in one; front: the painted side
  const P = [], U = [], I = []; for (const { x, y, z, yaw } of list) { const c = cos(yaw), s = sin(yaw), d = .05, o = P.length / 3, put = (a, b, e, u, v) => { P.push(x + a * c + e * s, y + 1.75 + b, z - a * s + e * c); U.push(u, v); };
    if (front) { for (const [a, b] of [[-W - TIP, 0], [-W, -H], [W, -H], [W, H], [-W, H]]) put(a, b, d, (a + W + TIP) / (2 * W + TIP), (b + H) / (2 * H)); I.push(o, o + 1, o + 4, o + 1, o + 2, o + 3, o + 1, o + 3, o + 4); continue; }
    const L = [[-W - TIP, 0], [-W, -H], [W, -H], [W, H], [-W, H]]; for (const e of [d, -d]) for (const [a, b] of L) put(a, b, e * .96, 0, 0); I.push(o + 5, o + 9, o + 6, o + 6, o + 9, o + 8, o + 6, o + 8, o + 7); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; I.push(o + i, o + i + 5, o + j, o + j, o + i + 5, o + j + 5); }
    for (const a of [-.62, .74]) { const p = P.length / 3, r = .075; for (const b of [-2.1, H + .2]) for (const [u, v] of [[-r, -r], [r, -r], [r, r], [-r, r]]) put(a + u, b, v - .13, 0, 0); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(p + i, p + j, p + i + 4, p + j, p + j + 4, p + i + 4); } I.push(p + 4, p + 5, p + 6, p + 4, p + 6, p + 7); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const n = g.toNonIndexed(); g.dispose(); n.computeVertexNormals(); return n;
}
// Her largest shell, the gate, is only a picture: the lens goes round rock, not round this. So it is not drawn while the lens stands in it, and while somebody fights
// on the terrace with the gate between the lens and him: upright there was nothing to see but the inside of the arch.
export const gateAway = (g, eye, me, fight) => { const s = sin(g.yaw), c = cos(g.yaw), at = p => [(p.x - g.x) * c - (p.z - g.z) * s, (p.x - g.x) * s + (p.z - g.z) * c], [ex, ez] = at(eye), [mx, mz] = at(me), wide = g.size + 1; if (Math.abs(ex) > wide || eye.y - g.y > g.size + 1.5) return false; return Math.abs(ez) < 3.4 || !!fight && Math.abs(mx) < wide && mz < 0 && ez > 0; };
export function createWay(X, { tell, told }) {
  const { C, w, store } = X, me = X.me, Q = C.empressWay, group = new THREE.Group(); group.name = 'empress-way';
  const map = board(), face = plates(Q.signs, true), wood = plates(Q.signs, false), A = new THREE.Mesh(face, w.look.toon({ kind: 'plain', map })), B = new THREE.Mesh(wood, w.look.toon({ kind: 'wood', color: 0x3a2f42, side: THREE.DoubleSide })); B.castShadow = true;
  const all = [...Q.shells.map(([x, y, z, yaw, s], i) => [x, y - .06 * s, z, yaw, [s, s * .85, s], .22 * (i % 2 ? 1 : -1)]), [Q.gate.x, Q.gate.y - .5, Q.gate.z, Q.gate.yaw, [Q.gate.size, Q.gate.size * .98, 2.6], 0]];
  const shells = new THREE.InstancedMesh(ring(1), w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide }), all.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  all.forEach(([x, y, z, yaw, s, lean], i) => shells.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(lean * .4, yaw, lean)), new THREE.Vector3(...s)))); shells.computeBoundingSphere(); shells.castShadow = true;
  group.add(A, B, shells); w.scene.add(group);
  const mark = { id: 'empress', x: TERRACE.x, z: TERRACE.z, icon: queenIcon, lines: QUEEN, on: () => told('way') || !!store?.state?.giants?.empress }; const lord = { id: 'ashyoke', x: YARD.x, z: YARD.z, icon: oxIcon, lines: OX, on: () => told('yard') || !!store?.state?.giants?.ashyoke }; // WARLORD ASHYOKE
  (C.marks ||= []).push(mark, lord);
  return {
    group, mark,
    update(dt, room, fight = false) { group.visible = !room; if (!room) shells.count = all.length - (gateAway(Q.gate, w.camera.position, me, fight) ? 1 : 0); if (!room) { let d = 1e9, e = 1e9; for (const q of Q.signs) d = min(d, hypot(me.x - q.x, me.z - q.z)); for (const q of all) e = min(e, hypot(me.x - q[0], me.z - q[2])); B.castShadow = d < 27; shells.castShadow = e < 27 + Q.gate.size; } /* from farther their shadow falls outside the picture of the shadows */ if (!room && me.y < 12 && me.y > -3 && !told('way') && hypot(me.x - TERRACE.x, me.z - TERRACE.z) < NEAR) tell('way'); },
    dispose() { group.removeFromParent(); map.dispose(); face.dispose(); wood.dispose(); shells.dispose(); C.marks = C.marks.filter(q => q !== mark && q !== lord); },
  };
}
