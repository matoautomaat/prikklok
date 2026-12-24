// CHEN'S GARDEN: how your own figure sits down and gets up, on top of its clip. resto_seat.js says where everything is (one curve for guests and for you);
// here the hips, the trunk and both legs follow it. The feet stay on the floor where they are put and are lifted one after the other.
//   const B = createSitter(you, site)    site(x, z) -> [left, ahead] in the axes of the figure;  B.set(O, p, F, y): this picture   B.bend(bones): after the clip   B.start()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const { min, max, sqrt, hypot, sin, PI } = Math, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, bump = u => (u <= 0 || u >= 1 ? 0 : sin(u * PI) ** 2);
export const HIP = 0.095; // the hips so far above the seat
const AX = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), J = V(), A = V(), D = V(), P = V(), K = V(), T = V(), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), LEGS = ['l', 'r'];

export function createSitter() {
  let O = null, p = null, F = null, y0 = 0, tall = 0, ankle = 0, was = null; const foot = { l: [0, 0], r: [0, 0] };
  const seen = (by, s, out) => { q0.copy(by.hips.quaternion); out.copy(by['thigh_' + s].position).applyQuaternion(q0).add(by.hips.position); q0.multiply(by['thigh_' + s].quaternion); out.add(T.copy(by['shin_' + s].position).applyQuaternion(q0)); q0.multiply(by['shin_' + s].quaternion); return out.add(T.copy(by['foot_' + s].position).applyQuaternion(q0)); }; // the ankle as the clip has it
  const own = (x, z) => { const dx = x - F.x, dz = z - F.z, a = Math.sin(F.yaw), b = Math.cos(F.yaw); return [dx * b - dz * a, dx * a + dz * b]; }, site = (a, b) => [F.x + a * Math.cos(F.yaw) + b * Math.sin(F.yaw), F.z - a * Math.sin(F.yaw) + b * Math.cos(F.yaw)];
  function bend(by) {
    if (!O || !by.hips) return; const q = O.q;
    if (q <= 2.0001) { // still on your feet: remember how high you stand and where your feet are
      const l = seen(by, 'l', A).clone(), r = seen(by, 'r', A).clone(), h = min(l.y, r.y); tall = tall ? mix(tall, by.hips.position.y, 0.3) : by.hips.position.y; ankle = ankle ? mix(ankle, h, 0.3) : h; was = { l: site(l.x, l.z), r: site(r.x, r.z) }; ankle = clamp(ankle, 0.05, 0.16);
      if (O.lean) { by.spine.quaternion.multiply(q1.setFromAxisAngle(AX, O.lean * 0.7)); by.head?.quaternion.multiply(q1.setFromAxisAngle(AX, clamp(O.look - O.lean * 0.6, -0.4, 0.4) * ease(q * 4))); } return;
    }
    const L = by.shin_l.position.length() + by.foot_l.position.length(); if (!tall) { tall = L - by.thigh_l.position.y + 0.08; ankle = 0.08; }
    const w = ease((q - 2) / 0.22), low = O.low, floor = p.seat.y - y0, fy = floor + ankle, seat = p.seatY - y0 + HIP, slid = clamp((q - 3)), hz = O.fore - 0.075 * low;
    // the feet: from where they are to before the chair, then along under the table, one push each
    for (const s of LEGS) { const m = s === 'l' ? 1 : -1, wide = 0.095 + 0.012 * low, g = own(...p.at(p.over + m * wide, p.front + 0.02)), e = own(...p.at(m * wide, p.toes + m * 0.015)), a = m > 0 ? 0.04 : 0.50, u = clamp((slid - a) / 0.44), k = ease(u), f = foot[s]; f[0] = mix(g[0], e[0], k); f[1] = mix(g[1], e[1], k); f[2] = 0.022 * bump(u);
      if (was) { const o = own(...was[s]), v = clamp((q - 2 - (m > 0 ? 0 : 0.22)) / 0.3), z = 1 - ease(v); f[0] += (o[0] - g[0]) * z; f[1] += (o[1] - g[1]) * z; f[2] += 0.03 * bump(v) * min(1, hypot(o[0] - g[0], o[1] - g[1]) * 12); } }
    // the hips and the trunk
    let hy = mix(floor + (tall - 0), seat, low); const reach = L * 0.995; for (const s of LEGS) { const f = foot[s], th = by['thigh_' + s].position, d = hypot(f[0] - th.x, f[1] - hz - th.z * 0.5); hy = min(hy, max(seat, fy + f[2] + sqrt(max(0.01, reach * reach - d * d)) - th.y)); }
    const lean = O.lean + (F.lean || 0); K.set(0, hy, hz); by.hips.position.lerp(K, w); by.hips.quaternion.slerp(q1.setFromAxisAngle(AX, lean * 0.42), w); by.spine.quaternion.slerp(q1.setFromAxisAngle(AX, lean * 0.30), w); if (by.chest) by.chest.quaternion.slerp(q1.setFromAxisAngle(AX, lean * 0.28), w * 0.8);
    by.head?.quaternion.multiply(q1.setFromAxisAngle(AX, clamp(O.look - lean * 0.8, -0.55, 0.45) * w));
    // the legs
    for (const s of LEGS) {
      const m = s === 'l' ? 1 : -1, th = by['thigh_' + s], sh = by['shin_' + s], ft = by['foot_' + s], f = foot[s], l1 = sh.position.length(), l2 = ft.position.length(); J.copy(th.position).applyQuaternion(by.hips.quaternion).add(by.hips.position); D.set(f[0], fy + f[2], f[1]).sub(J); const d = clamp(D.length(), 0.12, (l1 + l2) * 0.999); D.normalize();
      const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = sqrt(max(0, 1 - c * c)); P.set(m * 0.10, 0.25, 1); P.addScaledVector(D, -P.dot(D)).normalize(); K.copy(D).multiplyScalar(c).addScaledVector(P, h); A.copy(D).multiplyScalar(d).addScaledVector(K, -l1).normalize();
      q1.setFromUnitVectors(T.copy(sh.position).normalize(), K); q2.setFromUnitVectors(T.copy(ft.position).normalize(), A); q3.setFromAxisAngle(UP, m * 0.10);
      th.quaternion.slerp(q0.copy(by.hips.quaternion).invert().multiply(q1), w); sh.quaternion.slerp(q0.copy(q1).invert().multiply(q2), w); ft.quaternion.slerp(q0.copy(q2).invert().multiply(q3), w);
    }
  }
  return { bend, set(o, pts, f, y) { O = o; p = pts; F = f; y0 = y; }, start() { O = null; was = null; tall = ankle = 0; }, get hip() { return tall; } };
}
