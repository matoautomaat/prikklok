// Two paper lanterns under the roof of a gate that is barred, on the side where the bar is: who comes along up there sees from afar that there is something to do.
// While the bar is on their light breathes slowly; once the gate is open they only hang there. One drawing for the lanterns and one for the light.
//   const L = lanterns(H, o)   L.update(shut, night, seen)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, PI } = Math, SIDE = 1.78 /* before the posts: the doors swing past */, Y = 3.2, Z = -.78, R = .27, HALF = .34, WIDE = 1.05, RED = [.93, .26, .12], WARM = [1, .74, .32], DARK = [.2, .11, .07];

function solid(tris) { const g = new THREE.BufferGeometry(), p = [], c = []; for (const [pts, cols] of tris) pts.forEach((v, i) => { p.push(...v); c.push(...(cols[i] ?? cols[0])); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
function paper() { // a round belly in rings, a dark rim above and below, and the cord
  const t = [], rings = [[-HALF, .5, DARK], [-HALF + .06, .6, RED], [-.1, 1, WARM], [.1, 1, WARM], [HALF - .06, .6, RED], [HALF, .5, DARK], [HALF + .03, .07, DARK], [HALF + .8, .07, DARK]], N = 10;
  for (const s of [-1, 1]) { const at = (k, j) => { const [y, r] = rings[k], a = j / N * 2 * PI; return [s * SIDE + sin(a) * r * R, Y + y, Z + cos(a) * r * R]; }; for (let k = 1; k < rings.length; k++) for (let j = 0; j < N; j++) { const a = rings[k - 1][2], b = rings[k][2]; t.push([[at(k - 1, j), at(k - 1, j + 1), at(k, j + 1)], [a, a, b]], [[at(k - 1, j), at(k, j + 1), at(k, j)], [a, b, b]]); } } return solid(t);
}
function light() { // bright in the middle, soft outward in rings, nothing at the rim
  const t = [], N = 18, rings = [0, .3, .6, 1], col = rings.map(r => [.62, .36, .13].map(v => v * (1 - r) ** 2)), Q = Z - R - .04;
  for (const s of [-1, 1]) { const p = (k, i) => [s * SIDE + cos(i / N * 2 * PI) * WIDE * rings[k], Y + sin(i / N * 2 * PI) * WIDE * rings[k], Q]; for (let k = 1; k < 4; k++) for (let j = 0; j < N; j++) { const a = col[k - 1], b = col[k]; if (k > 1) t.push([[p(k - 1, j), p(k - 1, j + 1), p(k, j + 1)], [a, a, b]]); t.push([[p(k - 1, j), p(k, j + 1), p(k, j)], [a, b, b]]); } } return solid(t);
}

export function lanterns(H, o) {
  const a = H.mesh(new THREE.Mesh(paper(), new THREE.MeshBasicMaterial({ vertexColors: true })), o), b = H.mesh(new THREE.Mesh(light(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })), o); let T = 0, k = 0;
  for (const m of [a, b]) H.place(m, o, 0, 0, 0); b.castShadow = a.castShadow = false;
  return { update(dt, shut, night, seen) { T += dt; k += ((shut ? 1 : 0) - k) * Math.min(1, dt * 1.5); const v = k * (.62 + .3 * sin(T * 2)) + night * .35; a.visible = seen; b.visible = seen && v > .02; b.material.opacity = v; } };
}
