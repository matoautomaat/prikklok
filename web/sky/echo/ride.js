// WOLKENTUIN: riding. A grown, big animal that walks with you carries you: faster than your own feet, and only to look around. Nobody fights from
// its back. One tap and you sit, one tap and you stand beside it again; a door, a game, a bench or a fight sets you down by itself.
// Nothing here is kept or rewarded: the server knows nothing of it. Who can carry you: rideOf in rules/grow.js.
//   const ride = createRide({ root, store, p, X, pack, audio, fx, free })     free(): you may ride now
//   ride.can -> the animal beside you that could carry you, or null · ride.on · ride.speed · ride.toggle() · ride.stop() · ride.pose(at, dt)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { rideOf } from './rules/grow.js';

const HIP = 0.42, SOFT = 0.1; // HIP: how high you sit in the pose 'sit' above your own feet; SOFT: so deep the fur gives way
// how the legs go round a back: [apart, down, shins in], radians
const LEGS = [0.5, 0.7, 0.1];
export function createRide({ root = null, store, p, X, pack = () => null, audio = null, fx = null, free = () => true }) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./ride.css', import.meta.url).href; document.head.append(css);
  let B = null, id = null, was = 0, up = 0, seat = null; const v = new THREE.Vector3(), o = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const mine = () => store.state.creatures?.find(c => c.id === store.state.team.walk[0]) || null;
  const can = () => { const c = mine(); return c && rideOf(c) ? c : null; };
  // the place on its back: high points (not the very tops: a leaf or a mushroom) over the middle of its body. Its own bones carry them, so you go up and down with it
  function saddle(b) {
    const g = b.body?.form.geometry; if (!g) return null; const a = g.attributes.position, n = a.count / 2, h = b.body.form.size, at = rideOf(can() || mine())?.at ?? 0, l = [];
    for (let i = 0; i < n; i++) if (Math.abs(a.getX(i)) < h * 0.09 && Math.abs(a.getZ(i) - at * h) < h * 0.08 && a.getY(i) > h * 0.4) l.push(i);
    l.sort((i, j) => a.getY(j) - a.getY(i)); return l.length ? { g, l: l.slice(Math.floor(l.length * 0.12), Math.floor(l.length * 0.12) + 5) } : null;
  }
  function top(b) { // where that is now, in the space of the animal, metres
    const { g, l } = seat, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, M = b.body.frame.boneMatrices; v.set(0, 0, 0);
    for (const i of l) for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; m.fromArray(M, J.getComponent(i, k) * 16); v.addScaledVector(o.fromBufferAttribute(P, i).applyMatrix4(m), w / l.length); }
    return v.applyMatrix4(b.body.mesh.matrix).multiplyScalar(b.root.scale.y);
  }
  const turn = (bone, x, y, z) => { if (bone) bone.quaternion.premultiply(q.setFromEuler(e.set(x, y, z))); };
  const legs = c => { const [out, down, shin] = LEGS, b = c.bones; for (const [s, k] of [['l', 1], ['r', -1]]) { turn(b[`thigh_${s}`], down, 0, 0); turn(b[`thigh_${s}`], 0, 0, out * k); turn(b[`calf_${s}`] || b[`shin_${s}`], shin, 0, 0); } };
  function start() {
    const c = can(), b = c && pack()?.at(c.id); if (!b?.body || B || !free()) return false; seat = saddle(b); if (!seat || !pack().ride(c.id)) return false;
    root?.classList.add('is-mount'); B = b; id = c.id; up = 0; was = p.yaw; b.stop?.(); b.mood('happy'); audio?.play?.('bounce'); fx?.burst?.('puff', p.x, p.y + 0.1, p.z, { n: 4 }); return true;
  }
  function stop() {
    if (!B) return; const b = B; root?.classList.remove('is-mount'); B = null; X.anim = null; X.body = null; X.face = undefined; b.walk(0); pack()?.ride(null); audio?.play?.('tap'); fx?.burst?.('puff', p.x, p.y + 0.1, p.z, { n: 4 }); id = null;
  }
  return {
    get on() { return !!B; }, get id() { return id; }, get can() { return can(); }, get speed() { return B ? rideOf(mine())?.speed ?? 1 : 1; }, get back() { return B; },
    toggle: () => (B ? (stop(), true) : start()), start, stop,
    pose(at, dt) { // it stands where your feet would be; you sit on it
      if (!B) return; if (!free() || id !== store.state.team.walk[0] || pack()?.at(id) !== B || !B.body) return stop();
      up = Math.min(1, up + dt * 4); const s = Math.hypot(at.vx, at.vz), w = Math.atan2(Math.sin(at.yaw - was), Math.cos(at.yaw - was)); was = at.yaw;
      B.place(at.x, at.y, at.z, at.yaw).walk(p.ground ? s : s * 0.3, dt > 0 ? w / dt : 0);
      const t = top(B), k = up * up * (3 - 2 * up), c = Math.cos(at.yaw), n = Math.sin(at.yaw); at.x += (t.x * c + t.z * n) * k; at.z += (t.z * c - t.x * n) * k; at.y += (t.y - SOFT - HIP) * k;
      X.x = at.x; X.y = at.y; X.z = at.z; X.anim = 'sit'; X.face = 'happy'; X.body = legs;
    },
    dispose() { stop(); css.remove(); },
  };
}
