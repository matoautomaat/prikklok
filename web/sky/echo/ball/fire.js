// TABLE TENNIS: the ball of a smash burns and spins. A flame round the ball that turns, and sparks that stay behind: two things to draw, a small picture made here.
//   const F = createFire(scene)      F.update(dt, at | null, camera)   at { x, y, z } in the world: there it burns; null: it dies out      F.on      F.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const N = 54, LIFE = 0.42, { random, min, max, sin } = Math;
function picture(flame) { // white in the middle, then yellow, orange and red; the flame has four tongues that bend, so that you see it turn
  const S = 64, d = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = (i + 0.5) / S * 2 - 1, v = (j + 0.5) / S * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u) - r * 2.4, reach = flame ? 0.6 + 0.38 * Math.abs(sin(a * 2)) ** 1.5 : 1, k = max(0, 1 - r / reach), o = (j * S + i) * 4; d[o] = 255; d[o + 1] = min(255, 50 + 240 * k); d[o + 2] = min(255, 260 * k ** 3); d[o + 3] = 255 * min(1, k * (flame ? 1.9 : 1.3)); }
  const t = new THREE.DataTexture(d, S, S); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function createFire(scene) {
  const mat = o => ({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false, ...o }), ball = new THREE.Sprite(new THREE.SpriteMaterial(mat({ map: picture(true) }))), g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 4), P = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); const sparks = new THREE.Points(g, new THREE.PointsMaterial(mat({ map: picture(false), size: 0.34, vertexColors: true }))); sparks.frustumCulled = false; for (const o of [ball, sparks]) { o.name = 'pong'; o.visible = false; o.userData.first = true; scene.add(o); } sparks.renderOrder = 6; ball.renderOrder = 8;
  let i = 0, was = null, turn = 0, left = 0;
  return {
    get on() { return ball.visible; }, hides(v) { for (const o of [ball, sparks]) o.material.depthTest = v; }, // true, for who looks on: a hedge or a body before it hides it
    update(dt, at) {
      ball.visible = !!at; if (at) {
        turn += dt * 26; ball.position.set(at.x, at.y, at.z); ball.material.rotation = turn; ball.scale.setScalar(0.46 + 0.05 * sin(turn * 2.3)); const a = was || at, d = Math.hypot(at.x - a.x, at.y - a.y, at.z - a.z), n = d < 3 ? min(9, 1 + Math.ceil(d / 0.09)) : 1; // so many that there is no gap between two pictures
        for (let k = 0; k < n; k++) { const p = P[i = (i + 1) % N], u = k / n; p.t = dt * u; p.x = at.x + (a.x - at.x) * u; p.y = at.y + (a.y - at.y) * u; p.z = at.z + (a.z - at.z) * u; p.vx = (random() - 0.5) * 0.9; p.vy = 0.2 + random() * 0.8; p.vz = (random() - 0.5) * 0.9; } was = { x: at.x, y: at.y, z: at.z }; left = LIFE + 0.1;
      } else { was = null; left -= dt; }
      sparks.visible = left > 0; if (!sparks.visible) return; P.forEach((p, j) => { p.t += dt; const k = p.t < LIFE ? 1 - p.t / LIFE : 0; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; pos[j * 3] = p.x; pos[j * 3 + 1] = k ? p.y : -999; pos[j * 3 + 2] = p.z; col[j * 4] = 1; col[j * 4 + 1] = 0.25 + 0.65 * k; col[j * 4 + 2] = 0.1 + 0.5 * k * k; col[j * 4 + 3] = k * 0.9; }); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
    dispose() { for (const o of [ball, sparks]) { o.removeFromParent(); o.material.map.dispose(); o.material.dispose(); } g.dispose(); },
  };
}
