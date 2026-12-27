// CHEN'S GARDEN: the plate on the tray is the plate that comes before you. The servers' hands move it (crowd.js), what lies on it is the real dish
// of resto_in.js: so nothing changes at the moment it touches the table. One small mesh for every plate that is on its way, and only while it is.
//   const K = createCarry({ THREE, group, material, parts, pieces, spots, eye })
//   K.carry(slot, kind | null, seat id, x, y, z, yaw, left = 1) -> true: it is drawn here (metres of the site)      K.dispose()
const SOME = 0.5, NEAR = 6.5; // as resto_in.js: closer in full, further simple (that one is a full plate: half eaten or empty is drawn as it is)
export function createCarry({ THREE, group, material, parts, pieces, spots, eye }) {
  const made = new Map();
  function build(o, kind, near, s, left) { // the plate and what is on it, in the light of the place it goes to
    const list = (near ? [parts['plate_' + kind], left > 0.03 && pieces(kind)?.at(left)] : [parts['far_' + kind]]).filter(Boolean); let nv = 0, ni = 0; for (const q of list) { nv += q.n; ni += q.I.length; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), L = new Float32Array(nv * 4), I = new Uint16Array(ni); let v = 0, i = 0;
    for (const q of list) { P.set(q.P.subarray(0, q.n * 3), v * 3); N.set(q.N, v * 3); U.set(q.U, v * 2); for (let j = 0; j < q.n; j++) L.set([q.L[j * 4], s.day, s.lamp, q.L[j * 4 + 3]], (v + j) * 4); for (const k of q.I) I[i++] = k + v; v += q.n; }
    o.geometry.dispose(); const g = o.geometry = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['aL', L, 4]]) g.setAttribute(n, new THREE.BufferAttribute(a, k)); g.setIndex(new THREE.BufferAttribute(I, 1));
  }
  return {
    carry(slot, kind, id, x, y, z, yaw, left = 1) {
      let o = made.get(slot); if (!kind || !parts['plate_' + kind]) { if (o) o.visible = false; return false; }
      if (!o) { o = new THREE.Mesh(new THREE.BufferGeometry(), material); o.name = 'carried'; o.frustumCulled = false; group.add(o); made.set(slot, o); }
      const near = left < SOME || Math.hypot(x - eye.x, y - eye.y, z - eye.z) < NEAR, key = kind + id + near + left; if (o.userData.key !== key) { o.userData.key = key; build(o, kind, near, spots.get(id) || { day: 1, lamp: 0.35 }, left); }
      o.position.set(x, y + 0.006, z); o.rotation.y = yaw; o.visible = true; return true;
    },
    dispose() { for (const o of made.values()) { o.removeFromParent(); o.geometry.dispose(); } made.clear(); },
  };
}
