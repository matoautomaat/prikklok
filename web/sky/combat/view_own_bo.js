// Bo fights with what hangs in a kitchen: his wok flies instead of a shield (50), and kitchen knives circle him instead of swords (41).
// Only the picture; when and where stands in rt_does_two.js and rt_spells.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

export const isBo = F => F?.stats?.who === 'bo';
// One wok: the bowl opens forward, two loops as handles. One geometry, one draw call.
export function wok() {
  const at = [], tone = [], index = [], iron = [.13, .14, .17], rim = [.62, .5, .3], round = 20, rings = [[0, -.15], [.13, -.135], [.25, -.085], [.34, 0], [.365, .012]];
  const point = (x, y, z, c) => { at.push(x, y, z); tone.push(...c); return at.length / 3 - 1; };
  rings.forEach(([r, z], k) => { for (let i = 0; i <= round; i++) { const a = i / round * Math.PI * 2; point(Math.cos(a) * r, Math.sin(a) * r, z, k > 2 ? rim : iron.map(v => v * (1 + k * .25))); } });
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < round; i++) { const a = k * (round + 1) + i, b = a + round + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const s of [-1, 1]) { const first = at.length / 3, n = 8; // a flat loop
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; for (const r of [.075, .12]) point(s * (.345 + Math.cos(a) * r), Math.sin(a) * r * 1.15, .01, rim); }
    for (let i = 0; i < n; i++) { const a = first + i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tone, 3)); g.setIndex(index); g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); mesh.name = 'spell-wok'; mesh.castShadow = false; return mesh;
}
// A kitchen knife from the handle at `at` along `dir`: a broad blade with one straight back, a wooden handle. a, b: room to work in
export function knife(kit, at, dir, size, k, grown, bright, a, b) {
  const L = size * .82 * grown; if (k <= 0) return;
  b.copy(at).addScaledVector(dir, L); kit.style(0xb8c4cc, 0xffffff, .4 * k, .4).beam('line', at, b, size * .46, size * .3);
  kit.style(bright ? 0xdfeaf0 : 0x8b979f, 0xffffff, k, .08 + bright * .2).beam('b_blade', at, b, size * .44, size * .4, 0, 1);
  a.copy(at).addScaledVector(dir, -size * .34); b.copy(at).addScaledVector(dir, size * .03); kit.style(0x4a2712, 0xa8683a, k, .05).beam('line', a, b, size * .17, size * .15);
}
