// ECHO ISLES, the living snowman: the small things that belong to him. A pebble, a leaf, a shell, a cup of iced tea, the ice feather, a frost flower where he
// stood long, and puffs of snow. Each is one small shape, made here, only drawn while it is there.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../finds_shapes.js';
const { sin, cos, PI, max, min, abs, sqrt } = Math, C = h => new THREE.Color(h), mix = (a, b, k) => a.clone().lerp(b, max(0, min(1, k)));
function blade(l, w, bow, n = 5, ridge = .25) { // a leaf or a barb that lies along +y, seen from both sides
  const p = [], ix = []; for (let i = 0; i <= n; i++) { const v = i / n, h = w * sin(PI * v ** .8) * (1 - .15 * v) + .0008, z = bow * sin(v * PI); p.push(-h, v * l, z, 0, v * l, z - h * ridge, h, v * l, z); }
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const a = i * 3 + k; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const MAKE = {
  pebble() { const g = new THREE.IcosahedronGeometry(1, 2), a = C('#7d8a96'), b = C('#c3cdd2'), w = C('#f2f0e6'); return maker().add(g, (x, y, z, r) => (abs(r.y * .8 + r.x * .45 - .12) < .13 ? w : mix(a, b, .5 + r.y * .55)), { size: [.052, .036, .043], turn: [0, .5, .1] }); },
  leaf() { const m = maker(), a = C('#b5441f'), b = C('#f0a03a'); m.add(blade(.15, .046, .016, 6), (x, y, z, r) => mix(a, b, r.y * 6 + abs(r.x) * 6), { at: [0, -.05, 0] }); return m.add(new THREE.CylinderGeometry(.003, .004, .05, 5), '#6b2f1c', { at: [0, -.07, 0] }); },
  shell() { // a fan with nine ribs
    const p = [], ix = [], n = 18, k = 5; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = (i / n - .5) * 2.35, r = j / k * .068, z = .020 * sin(j / k * 2.4) * (1 + .22 * cos(i / n * PI * 18)) * cos(a * .55); p.push(sin(a) * r, cos(a) * r - .03, z); }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j; ix.push(a, a + k + 1, a + 1, a + 1, a + k + 1, a + k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const a = C('#f08f7c'), b = C('#fff0de'); return maker().add(g, (x, y, z, r) => mix(b, a, .5 + .5 * sin((r.y + .03) * 150)), {});
  },
  tea() { const m = maker(), w = C('#f4f8fd'), b = C('#2650ad'), L = l => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), 14); m.add(L([[0, -.030], [.022, -.030], [.024, -.022], [.036, -.004], [.043, .024], [.046, .032], [.041, .031], [.037, .020]]), (x, y) => (y > .022 && y < .029 || y < -.024 ? b : w)); m.add(new THREE.CircleGeometry(.038, 14).rotateX(-PI / 2), '#c98a3c', { at: [0, .019, 0] }); m.add(new THREE.BoxGeometry(.020, .016, .020), '#e3f5ff', { at: [.008, .024, .006], turn: [.3, .5, .2] }); m.add(new THREE.BoxGeometry(.016, .014, .016), '#cfeaff', { at: [-.015, .023, -.006], turn: [.1, 1, .4] }); return m; },
  feather() { // clear ice: a quill and soft barbs, a little bent
    const m = maker(), a = C('#8cc8f4'), b = C('#f4fcff'), at = v => [.030 * v * v, v * .24 - .05, .012 * sin(v * 3)]; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const v = .16 + i * .07, l = .062 * sin(PI * min(1, .18 + i * .068)) + .014; m.add(blade(l, .0105, .003, 3, .4), (x, y, z, r) => mix(b, a, r.y / l * 1.1), { at: at(v), turn: [0, s * .25, -s * (.95 - i * .045) - .2 * v] }); }
    for (let i = 0; i < 6; i++) { const [x, y, z] = at(i / 6), [X, Y, Z] = at((i + 1) / 6), l = Math.hypot(X - x, Y - y, Z - z); m.add(new THREE.CylinderGeometry(.0022 * (1 - i / 8), .0030 * (1 - i / 8), l, 5), b, { at: [(x + X) / 2, (y + Y) / 2, (z + Z) / 2], turn: [0, 0, -Math.atan2(X - x, Y - y)] }); } return m;
  },
  flower() { // a frost flower: five fern leaves of ice round a heart, two small ones
    const m = maker(), a = C('#7db8ea'), b = C('#f2fbff');
    const leafAt = (X, Z, s, q) => { const g = blade(.115 * s, .027 * s, .020 * s, 5); g.rotateX(1.02); g.rotateY(q); g.translate(X, .005, Z); m.add(g, (x, y, z) => mix(b, a, Math.hypot(x - X, z - Z) / (.10 * s))); };
    for (const [X, Z, s, t] of [[0, 0, 1, 0], [.135, .06, .55, .5], [-.10, .115, .42, 1.1]]) { for (let i = 0; i < 5; i++) leafAt(X, Z, s, i * PI * .4 + t); m.add(new THREE.IcosahedronGeometry(.013 * s, 0), b, { at: [X, .024 * s, Z] }); } return m;
  },
};
export const FINDS = { isles: ['leaf', 'pebble'], skerry: ['shell', 'pebble'], peak: ['pebble'], other: ['pebble', 'leaf'] };
export function createThings(look, scene) {
  const made = new Map(), skin = look.toon({ kind: 'plain', vertexColors: true, side: THREE.DoubleSide, glow: .10, gloss: 1.5 }), ice = look.toon({ kind: 'plain', vertexColors: true, side: THREE.DoubleSide, glow: .55, gloss: 3 }), own = [];
  const get = (id, home) => { let o = made.get(id); if (!o) { const g = MAKE[id]().done(); own.push(g); o = new THREE.Mesh(g, id === 'feather' || id === 'flower' ? ice : skin); o.name = 'snow ' + id; o.castShadow = false; o.receiveShadow = true; o.visible = false; made.set(id, o); (home || scene).add(o); } return o; };
  const N = 22, ball = new THREE.IcosahedronGeometry(1, 1), puffs = new THREE.InstancedMesh(ball, look.toon({ kind: 'plain', color: '#eef6ff', glow: .25 }), N), P = Array.from({ length: N }, () => ({ t: 9, l: 1, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: 0, f: 0 })), M = new THREE.Matrix4(); let at = 0; own.push(ball); puffs.frustumCulled = false; puffs.visible = false; puffs.name = 'snow puffs'; puffs.count = 0; scene.add(puffs);
  return {
    has: id => !!MAKE[id], get, made,
    puff(x, y, z, n, { dir = [0, 0, 0], wide = 1, size = .05, up = .8, life = .7, fall = 2.6 } = {}) { for (let i = 0; i < n; i++) { const q = P[at = (at + 1) % N], r = () => Math.random() - .5; Object.assign(q, { t: 0, l: life * (.7 + Math.random() * .6), x: x + r() * .1, y: y + r() * .06, z: z + r() * .1, a: dir[0] + r() * 2 * wide, b: dir[1] + up * (.4 + Math.random()), c: dir[2] + r() * 2 * wide, s: size * (.5 + Math.random() * .8), f: fall }); } },
    update(dt) { let n = 0; for (const q of P) { if (q.t >= q.l) continue; q.t += dt; const u = min(1, q.t / q.l); q.b -= q.f * dt; const d = Math.exp(-dt * 2.4); q.a *= d; q.c *= d; q.x += q.a * dt; q.y += q.b * dt; q.z += q.c * dt; const s = q.s * (u < .2 ? .4 + u * 3 : 1) * sqrt(max(0, 1 - u)); M.makeScale(s, s * .9, s); M.setPosition(q.x, q.y, q.z); puffs.setMatrixAt(n++, M); } puffs.count = n; puffs.visible = n > 0; if (n) puffs.instanceMatrix.needsUpdate = true; },
    count() { let c = 0, t = 0; for (const o of made.values()) if (o.visible && o.parent?.visible !== false) { c++; t += o.geometry.index.count / 3; } if (puffs.visible) { c++; t += puffs.count * 80; } return [c, t]; },
    dispose() { for (const o of made.values()) o.removeFromParent(); puffs.removeFromParent(); puffs.dispose(); for (const g of own) g.dispose(); made.clear(); },
  };
}
