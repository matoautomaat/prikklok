// SMALL GAMES: one heap of coloured corners, for a small scene of its own. Everything that stands still goes in one heap: one thing for the graphics card.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

const SUN = [0.42, 0.78, 0.46], tint = new THREE.Color();
export function heap(raw = false) { // raw: the bare colours, for the light of the world (stage.js: clay)
  const P = [], C = []; const put = (p, c, k) => { P.push(p[0], p[1], p[2]); C.push(c.r * k, c.g * k, c.b * k); };
  const H = { P, C,
    get n() { return P.length / 9; },
    tri(a, b, c, col, flat = 0) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = flat || raw || 0.62 + 0.42 * Math.max(0, (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l); tint.set(col); const q = { r: tint.r, g: tint.g, b: tint.b }; put(a, q, k); put(b, q, k); put(c, q, k); return H; },
    quad(a, b, c, d, col, flat) { return H.tri(a, b, c, col, flat).tri(a, c, d, col, flat); },
    box(x, y, z, w, h, d, col, yaw = 0) { const s = Math.sin(yaw), c = Math.cos(yaw), q = (i, j, k) => [x + i * w / 2 * c + k * d / 2 * s, y + j * h, z - i * w / 2 * s + k * d / 2 * c]; H.quad(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), col).quad(q(-1, 0, 1), q(1, 0, 1), q(1, 1, 1), q(-1, 1, 1), col).quad(q(1, 0, -1), q(-1, 0, -1), q(-1, 1, -1), q(1, 1, -1), col).quad(q(1, 0, 1), q(1, 0, -1), q(1, 1, -1), q(1, 1, 1), col).quad(q(-1, 0, -1), q(-1, 0, 1), q(-1, 1, 1), q(-1, 1, -1), col); return H; },
    tube(x, y, z, r0, r1, h, n, col, turn = 0) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + turn, b = ((i + 1) / n) * 6.2832 + turn, p = (r, t, u) => [x + Math.cos(t) * r, y + u, z - Math.sin(t) * r]; if (r1 > 0.001) { H.quad(p(r0, a, 0), p(r0, b, 0), p(r1, b, h), p(r1, a, h), col); H.tri(p(r1, a, h), p(r1, b, h), [x, y + h, z], col); } else H.tri(p(r0, a, 0), p(r0, b, 0), [x, y + h, z], col); } return H; },
    ball(x, y, z, r, col, n = 7, tall = 1) { const m = 4, p = (i, j) => { const a = i / n * 6.2832, b = (j / m - 0.5) * Math.PI; return [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r * tall, z - Math.sin(a) * Math.cos(b) * r]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (j > 0) H.tri(p(i, j), p(i + 1, j), p(i + 1, j + 1), col); if (j < m - 1) H.tri(p(i, j), p(i + 1, j + 1), p(i, j + 1), col); } return H; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; },
    mesh(o = {}) { const m = new THREE.Mesh(H.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o })); return m; },
  };
  return H;
}
export function scene(bg, near, far) { const S = new THREE.Scene(); S.background = new THREE.Color(bg); if (far) S.fog = new THREE.Fog(bg, near, far); return S; }
export function clear(S) { S.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); }
export { THREE };
