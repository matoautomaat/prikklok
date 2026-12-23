// A single streaming triangle batch for curved ribbons, hand-drawn forks and sparks.
// Drops only surplus decoration when busy. The danger geometry is kept separately.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

const { sin, cos, PI, max, min, random } = Math, TAU = 2 * PI, V = (...a) => new T.Vector3(...a);
const a = V(), b = V(), c = V(), d = V(), n = V(), ax = V(), az = V(), q = V(), q1 = V(), q2 = V();
const rgb = new Map(), cap = 18432;
export const INK = { physical: 0xffe6a3, lightning: 0x168fff, water: 0x49dcff, fire: 0xff6317, wind: 0x67ffdb, ice: 0xc3fdff, shadow: 0xb577ff, gravity: 0xf473ef, poison: 0xa5ee58 };
export function createInk(scene, camera) {
  const geo = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage);
  const rgba = new T.BufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('color', rgba);
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'combat-ribbons'; mesh.renderOrder = 6; mesh.frustumCulled = false; scene.add(mesh);
  const fx = Array.from({ length: 164 }, () => ({ at: V(), v: V(), left: 0 }));
  let index = 0, count = 0, density = 1;
  function vertex(v, color, alpha) {
    if (count >= cap) return;
    if (!rgb.has(color)) rgb.set(color, new T.Color(color));
    const col = rgb.get(color);
    pos.setXYZ(count, v.x, v.y, v.z); rgba.setXYZW(count++, col.r, col.g, col.b, alpha);
  }
  function quad(a, b, c, d, col, opacity = 1, end = opacity, edge = col) {
    vertex(a, col, opacity); vertex(b, col, opacity); vertex(c, edge, end);
    vertex(a, col, opacity); vertex(c, edge, end); vertex(d, edge, end);
  }
  function stroke(A, B, w, col, alpha = 1, taper = 1) {
    n.copy(B).sub(A).cross(az);
    if (n.lengthSq() < 1e-8) n.copy(ax);
    n.setLength(w / 2);
    a.copy(A).add(n); b.copy(B).addScaledVector(n, taper);
    c.copy(B).addScaledVector(n, -taper); d.copy(A).sub(n);
    quad(a, b, c, d, col, alpha);
  }
  function loop(p, y, radius, w, col, alpha, rotate = 0, arc = TAU, slope = 0) {
    const N = Math.ceil(32 * arc / TAU);
    for (let i = 0; i <= N; i++) {
      const t = rotate + arc * i / N, x = sin(t), z = cos(t);
      b.set(p.x + x * radius, p.y + y + slope * cos(t * 2), p.z + z * radius);
      c.set(p.x + x * (radius - w), b.y + w * .28, p.z + z * (radius - w));
      if (i) quad(a, b, c, d, col, alpha, 0);
      a.copy(b); d.copy(c);
    }
  }
  function bolt(start, end, t, col = INK.lightning, alpha = 1, size = 1) {
    const steps = max(5, min(22, Math.ceil(start.distanceTo(end) * 2.8)));
    const phase = Math.floor(t * 26) * 18.21;
    q.copy(start);
    for (let i = 1; i <= steps; i++) {
      q1.lerpVectors(start, end, i / steps);
      if (i < steps) {
        const h = phase + i * 19.7, k = size * .14;
        q1.x += sin(h * 2.5) * k; q1.y += cos(h * 10) * k; q1.z += cos(h * 3.7) * k;
        if (i % 3 === 1) {
          q2.copy(q1); q2.x += sin(h) * .49; q2.y += cos(h * 1.4) * .56; q2.z += sin(h * 1.9) * .69;
          stroke(q1, q2, .112 * size, 0x1556dd, alpha, .05);
          stroke(q1, q2, .071 * size, 0xd5fcff, alpha, .02);
        }
      }
      stroke(q, q1, .279 * size, 0x2c418d, .54 * alpha);
      stroke(q, q1, .157 * size, col, .99 * alpha);
      stroke(q, q1, .066 * size, 0xf7ffff, alpha);
      q.copy(q1);
    }
  }
  function speck(at, vel, color, duration, width, gravity = 2) {
    const f = fx[index++ % fx.length]; f.at.copy(at); f.v.copy(vel);
    f.col = color; f.left = f.duration = duration; f.w = width; f.g = gravity;
  }
  function burst(at, col, amount = 9, force = 1, gravity = 9) {
    for (let i = 0; i < amount * density; i++) {
      const h = random() * TAU, r = (1 + random() * 3.3) * force;
      q.set(sin(h) * r, (.2 + random()) * r, cos(h) * r);
      speck(at, q, i % 4 ? col : 0xffffff, .17 + random() * .28, (.034 + random() * .044) * force, gravity);
    }
  }
  function start(low) {
    count = 0; density = low ? .43 : 1;
    ax.setFromMatrixColumn(camera.matrixWorld, 0); az.setFromMatrixColumn(camera.matrixWorld, 2);
  }
  function finish(dt) {
    for (const f of fx) {
      if (f.left <= 0) continue;
      const k = f.left / f.duration;
      q.copy(f.at).addScaledVector(f.v, -.087 * k); stroke(f.at, q, f.w * k, f.col, min(1, k * 2), .04);
      f.left -= dt; f.at.addScaledVector(f.v, dt); f.v.y -= f.g * dt;
    }
    mesh.visible = count > 0;
    geo.setDrawRange(0, count);
    if (count > 0) {
      for (const attr of [pos, rgba]) {
        attr.clearUpdateRanges(); attr.addUpdateRange(0, count * attr.itemSize); attr.needsUpdate = true;
      }
    }
  }
  return { start, finish, quad, stroke, loop, bolt, speck, burst,
    clear() { for (const f of fx) f.left = 0; mesh.visible = false; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); } };
}
