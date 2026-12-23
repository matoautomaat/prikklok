// WOLKENTUIN: the figures of the new lands. For now capsules in the right size with the right functions; the real ones come here.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const SIZE = { princess: [1.68, 0.3, '#E58FA8'], knight: [1.66, 0.46, '#C9D3DE'], armour: [1.95, 0.42, '#5A6E92'], lantern: [1.2, 0.34, '#FFC06A'], lady: [2.3, 0.34, '#C9D8F2'], imp: [0.85, 0.3, '#A8E6D2'], follower: [2.35, 0.26, '#2A2638'], dragon: [3.2, 0.7, '#3F8F78'], butler: [1.85, 0.3, '#8FA2CC'], keeper: [1.6, 0.32, '#D8703E'], visitor: [1.6, 0.28, '#6FA0C8'] };
export const KINDS = Object.keys(SIZE);
export async function createFolk({ w, look = w.look }) {
  const all = new Set(), group = new THREE.Group(); group.name = 'folk'; w.scene.add(group);
  function make(kind, { variant = 0, size = 1 } = {}) {
    const [h, r, color] = SIZE[kind] || SIZE.visitor, g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.05, h - 2 * r), 4, 10), look.toon({ kind: 'cloth', color })), nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), look.toon({ kind: 'cloth', color: '#FFE2C4' }));
    body.position.y = h / 2; nose.position.set(0, h - r * 0.8, r); g.add(body, nose); g.scale.setScalar(size); body.castShadow = true; group.add(g); let move = 'idle', t = 0, end = 0, then = null, was = 'idle';
    const a = { kind, variant, height: h * size, set(x, y, z, yaw) { g.position.set(x, y, z); if (yaw !== undefined) g.rotation.y = yaw; return a; }, play(m, o = {}) { if (o.once) { was = move; end = t + 1.6; then = o.then || null; } else end = 0; move = m; return a; }, get move() { return move; }, look() { return a; }, fade(k) { g.visible = k > 0.02; return a; }, glow() { return a; }, mood() { return a; }, talk() { return a; }, wrap() { return a; }, show(on) { g.visible = on; return a; }, update() {}, remove() { g.removeFromParent(); body.geometry.dispose(); nose.geometry.dispose(); all.delete(a); },
      at(n) { return { x: g.position.x, y: g.position.y + h * size * ({ head: 1.08, face: 0.9, chest: 0.7 }[n] || 0.5), z: g.position.z }; }, tick(dt) { t += dt; body.position.y = h / 2 + Math.sin(t * 3) * 0.02; if (end && t > end) { end = 0; move = was; then?.(); } } };
    all.add(a); return a;
  }
  function braid({ x, y, z, length = 11, out = [0, 0, 1] }) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 1, 8), look.toon({ kind: 'cloth', color: '#4A2A22' })); group.add(m); const h = { down(k) { const l = Math.max(0.1, length * k); m.scale.y = l; m.position.set(x + out[0] * 0.25, y - l / 2, z + out[2] * 0.25); return h; }, point: d => ({ x: x + out[0] * 0.25, y: y - d, z: z + out[2] * 0.25 }), pull() { return h; }, remove() { m.removeFromParent(); m.geometry.dispose(); } }; return h.down(0); }
  return { group, make, braid, light: null, update(dt) { for (const a of all) a.tick(dt); }, dispose() { for (const a of [...all]) a.remove(); group.removeFromParent(); } };
}
