// WOLKENTUIN, the snow quest: how the two walk along. STUB: they glide behind you; builder C replaces this file.
export function createFollow(K, figure, { r = 1.7, side = -1 } = {}) {
  let on = false, stay = null; const P = { x: 0, y: 0, z: 0 }, snap = () => { const s = K.me.yaw; P.x = K.me.x - Math.sin(s) * r + Math.cos(s) * side * r * .6; P.z = K.me.z - Math.cos(s) * r - Math.sin(s) * side * r * .6; P.y = K.me.y; };
  return { get on() { return on; }, get at() { return P; }, start(from) { on = true; stay = null; if (from) Object.assign(P, { x: from.x, y: from.y, z: from.z }); else snap(); figure.fade(1); }, async leave() { on = false; figure.fade(0); }, hold(at) { stay = at; }, dispose() { on = false; }, // the figure stays with who made it
    update(dt) { if (!on) return; const x = P.x, z = P.z; if (!stay) { const dx = K.me.x - P.x, dz = K.me.z - P.z, d = Math.hypot(dx, dz); if (d > 18) snap(); else if (d > r) { const k = Math.min(1, dt * 3) * (1 - r / d); P.x += dx * k; P.z += dz * k; P.y += (K.me.y - P.y) * Math.min(1, dt * 8); } } figure.place(P.x, P.y, P.z, Math.hypot(P.x - x, P.z - z) > .002 ? Math.atan2(P.x - x, P.z - z) : undefined); } };
}
