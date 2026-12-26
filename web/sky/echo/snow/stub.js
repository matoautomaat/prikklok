// WOLKENTUIN, the snow quest: plain boxes for a part whose own maker is not ready. Each part file that still uses this is replaced by its owner.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
export function stub(K) {
  const g = new THREE.Group(), own = []; g.name = 'snow stub'; K.w.scene.add(g); let gone = false;
  return {
    g, get gone() { return gone; }, get calls() { let n = 0; if (g.visible) g.traverseVisible(o => { if (o.isMesh) n++; }); return n; }, get tris() { let n = 0; if (g.visible) g.traverseVisible(o => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n; },
    box(x, y, z, w, h, d, color = 0xbfd8ea, to = g) { const G = new THREE.BoxGeometry(w, h, d), M = new THREE.MeshBasicMaterial({ color }), m = new THREE.Mesh(G, M); m.position.set(x, y, z); own.push(G, M); to.add(m); return m; }, // x, y, z: the middle
    dispose() { gone = true; g.removeFromParent(); for (const o of own) o.dispose(); },
  };
}
// a figure as echo/tales/figure.js gives one
export function figure(K, w, h, color) {
  const S = stub(K), m = S.box(0, h / 2, 0, w, h, w, color); S.g.visible = false;
  const B = { root: S.g, r: w / 2, h, yaw: 0, P: null, busy: false, place(x, y, z, yaw = B.yaw) { S.g.position.set(x, y, z); S.g.rotation.y = B.yaw = yaw; return B; }, walk() { return B; }, fade(k) { S.g.visible = k > .01; m.scale.setScalar(Math.max(.01, k)); return B; }, lookAt() { return B; }, do() { return B; }, stop() { return B; }, float() { return B; }, cheer() { return B; }, mood() { return B; }, glow() { return B; }, update() {}, end() { S.dispose(); }, get calls() { return S.calls; }, get tris() { return S.tris; } };
  return B;
}
