// TABLE TENNIS: when to hit. A ring closes on the ball; the moment it lies on it the ball lights up green: now. Is your arm still busy from a swing in the air, the ring is grey: this ball is gone.
//   const S = createSign(scene)      S.show(at { x, y, z }, camera, due, { wide, busy })   due: s until the ball is there      S.hide()      S.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { TIMES } from './moment.js';
const { abs, max, min } = Math, NEAR = 0.15, LONG = 0.7, NOW = '#6dffa0', SOON = '#fff4d6', GREY = '#8b9296';
export function createSign(scene) {
  const G = new THREE.Group(), mat = () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), g = [new THREE.RingGeometry(0.84, 1, 40), new THREE.CircleGeometry(1, 28)], ring = new THREE.Mesh(g[0], mat()), light = new THREE.Mesh(g[1], mat()); ring.renderOrder = 7; light.renderOrder = 6; G.add(light, ring); G.name = 'pong'; G.visible = false; G.userData.first = true; scene.add(G);
  return {
    G, get now() { return light.visible; },
    show(at, camera, due, { wide = 1, busy = false } = {}) {
      G.position.set(at.x, at.y, at.z); G.quaternion.copy(camera.quaternion); const now = !busy && abs(due) * 1000 <= TIMES.good * wide, k = min(1, max(0, due) / LONG); G.visible = due < LONG + 0.25 && due > -TIMES.edge * wide / 1000;
      ring.scale.setScalar(NEAR * (1 + 3 * k)); ring.material.opacity = busy ? 0.3 : now ? 1 : 0.9 * (1 - 0.65 * k); ring.material.color.set(busy ? GREY : now ? NOW : SOON); light.visible = now; light.scale.setScalar(NEAR * 0.95); light.material.opacity = 0.5; light.material.color.set(NOW);
    },
    hide() { G.visible = false; }, dispose() { G.removeFromParent(); for (const q of g) q.dispose(); for (const o of [ring, light]) o.material.dispose(); },
  };
}
