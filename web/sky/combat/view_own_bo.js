// Bo fights with what hangs in a kitchen: his wok flies instead of a shield (50), and kitchen knives circle him instead of swords (41).
// Only the picture; when and where stands in rt_does_two.js and rt_spells.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

export const isBo = F => F?.stats?.who === 'bo';
// One wok: the bowl opens forward, two loops as handles. One geometry, one draw call.
export function wok() {
  const at = [], tone = [], index = [], iron = [.035, .038, .05], rim = [.3, .2, .09], round = 20, rings = [[0, -.15], [.13, -.135], [.25, -.085], [.34, 0], [.365, .012]];
  const point = (x, y, z, c) => { at.push(x, y, z); tone.push(...c); return at.length / 3 - 1; };
  rings.forEach(([r, z], k) => { for (let i = 0; i <= round; i++) { const a = i / round * Math.PI * 2; point(Math.cos(a) * r, Math.sin(a) * r, z, k > 2 ? rim : iron.map(v => v * (1 + k * .25))); } });
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < round; i++) { const a = k * (round + 1) + i, b = a + round + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const s of [-1, 1]) { const first = at.length / 3, n = 8; // a flat loop
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; for (const r of [.075, .12]) point(s * (.345 + Math.cos(a) * r), Math.sin(a) * r * 1.15, .01, rim); }
    for (let i = 0; i < n; i++) { const a = first + i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tone, 3)); g.setIndex(index); g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); mesh.name = 'spell-wok'; mesh.castShadow = false; return mesh;
}
// Kitchen knives: a broad blade with a straight back and a round corner, a hole near the back, a wooden handle. All of them are one draw call.
export function knives(scene) {
  const at = [], tone = [], index = [], steel = [.5, .57, .62], edge = [.98, 1, 1], wood = [.42, .22, .1];
  const flat = (l, z, c) => { const f = at.length / 3; for (const [x, y, k] of l) { at.push(x, y, z); tone.push(...(k ? edge : c)); } for (let i = 1; i < l.length - 1; i++) index.push(f, f + i, f + i + 1); };
  const blade = [[-.13, 0], [-.13, .74], [-.06, .78], [.1, .76, 1], [.17, .66, 1], [.19, .1, 1], [.13, 0]], grip = [[-.045, -.34], [-.055, .02], [.05, .02], [.05, -.34]];
  flat(blade, 0, steel); flat(grip, .022, wood); flat(grip, -.022, wood);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tone, 3)); g.setIndex(index);
  const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 12); mesh.name = 'spell-knives'; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.userData.first = true; scene.add(mesh);
  const m = new T.Matrix4(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(); let n = 0;
  return {
    start() { n = 0; },
    // from the handle at `at` along dir; back: towards the eye, so you always see the broad side
    put(at, dir, size, back) { if (n >= 12 || size <= 0) return; y.copy(dir).normalize(); x.crossVectors(y, back); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); z.crossVectors(x, y); m.makeBasis(x.multiplyScalar(size), y.multiplyScalar(size), z.multiplyScalar(size)).setPosition(at); mesh.setMatrixAt(n++, m); },
    done() { mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); g.dispose(); mesh.material.dispose(); mesh.dispose(); },
  };
}
