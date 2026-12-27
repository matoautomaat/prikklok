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
  geo.setAttribute('position', pos); geo.setAttribute('color', rgba); geo.setDrawRange(0, 3); // nothing yet: the whole row was drawn, unseen, until the first fight
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'combat-ribbons'; mesh.userData.first = true; mesh.renderOrder = 6; mesh.frustumCulled = false; geo.setDrawRange(0, 0); /* nothing yet: until the first fight it was sent whole */ mesh.visible = false; /* and an empty one is a drawing too */ scene.add(mesh);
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
  // Share each bend across the adjacent quads. Blend between noise samples instead
  // of replacing the whole silhouette every few frames.
  const path = Array.from({ length: 31 }, () => ({ point: V(), edge: V() }));
  function bolt(start, end, t, col = INK.lightning, alpha = 1, size = 1) {
    const length = start.distanceTo(end);
    if (length < 1e-5 || alpha <= 0 || size <= 0) return;
    const steps = max(6, min(30, Math.ceil(length * 3.5)));
    const phase = t * 17, tick = Math.floor(phase), f = phase - tick, mix = f * f * (3 - 2 * f);
    const scale = min(size, length * .65);
    for (let i = 0; i <= steps; i++) {
      const p = path[i].point, u = i / steps;
      p.lerpVectors(start, end, u);
      if (!i || i === steps) continue;
      const h = tick * 18.21 + i * 19.7, j = h + 18.21;
      const k = scale * .16 * min(1, u * 6, (1 - u) * 6);
      p.x += k * ((1 - mix) * sin(h * 2.5) + mix * sin(j * 2.5));
      p.y += k * ((1 - mix) * cos(h * 10) + mix * cos(j * 10));
      p.z += k * ((1 - mix) * cos(h * 3.7) + mix * cos(j * 3.7));
    }
    for (let i = 0; i <= steps; i++) {
      const { point, edge } = path[i];
      edge.subVectors(path[min(i + 1, steps)].point, path[max(0, i - 1)].point).cross(az);
      if (edge.lengthSq() < 1e-8) edge.copy(ax);
      if (i && edge.dot(path[i - 1].edge) < 0) edge.negate();
      edge.setLength(scale * (.87 + .13 * sin(t * 37 + i * 1.8)) * (i && i < steps ? 1 : .72));
      if (!i || i === steps || i % 5 !== 3) continue;
      const h = i * 2.4 + t * 6;
      q1.copy(point).addScaledVector(ax, scale * .34 * sin(h));
      q1.y += scale * .28 * cos(h * 1.6);
      q2.copy(q1).addScaledVector(ax, scale * .16 * sin(h));
      q2.y += scale * .42 * cos(h * 1.6); q2.z += scale * .34 * sin(h * 1.3);
      stroke(point, q1, .05 * scale, col, .72 * alpha, .6);
      stroke(point, q1, .022 * scale, 0xeeffff, alpha, .6);
      stroke(q1, q2, .03 * scale, 0xb7faff, alpha, .02);
    }
    band(steps, .166, col, .14 * alpha);
    if (density === 1) band(steps, .08, col, .46 * alpha);
    band(steps, .038, 0x62ddff, .94 * alpha);
    band(steps, .016, 0xffffff, alpha);
  }
  function band(steps, width, col, alpha) {
    for (let i = 1; i <= steps; i++) {
      const left = path[i - 1], right = path[i];
      a.copy(left.point).addScaledVector(left.edge, width);
      b.copy(right.point).addScaledVector(right.edge, width);
      c.copy(right.point).addScaledVector(right.edge, -width);
      d.copy(left.point).addScaledVector(left.edge, -width);
      quad(a, b, c, d, col, alpha);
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
  return { waiting: look => !!look?.isWaiting?.(mesh), start, finish, quad, stroke, loop, bolt, speck, burst,
    clear() { for (const f of fx) f.left = 0; mesh.visible = false; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); } };
}
