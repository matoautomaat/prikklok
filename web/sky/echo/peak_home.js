// WOLKENTUIN, the mountain of the giants: the bull's land is measured "at home" and lies turned half round somewhere else (places/peak_turn.js). What draws it (peak_gate.js, peak_road.js,
// peak_road_look.js, peak_liftride.js) works in the numbers of home, inside one group that is turned; this file says the rest of the game the same things in places of the world.
//   homeOf(X) -> X as at home: me, p, stick, the lens, the hazards; X.real: the X of the world        turnedGroup(name) -> { top, group }: put top in the scene, everything of home in group
//   playHome(play): a sound at a place of home
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { TURN, out, view } from '../places/peak_turn.js';
const own = (o, more) => Object.defineProperties(Object.create(o), Object.fromEntries(Object.entries(more).map(([k, v]) => [k, typeof v === 'function' && v.get ? { get: v.get } : { value: v, writable: true }])));
const get = f => Object.assign(() => {}, { get: f });
const post = q => ({ get x() { return TURN.x - q.x; }, get z() { return TURN.z - q.z; }, get y() { return q.y; } });
export function homeOf(X) {
  if (X.real) return X; const { w, C } = X;
  const fx = w.fx && own(w.fx, { burst: (n, x, y, z, ...r) => w.fx.burst?.(n, ...flat(x, y, z), ...r) });
  return own(X, { real: X, me: view(X.me), p: view(X.p), C: own(C, { hazards: C.hazards.map(view) }), stick: get(() => X.stick && { x: -X.stick.x, z: -X.stick.z }),
    w: own(w, { fx, camera: { get position() { return view(w.camera.position); } }, opens: w.opens && ((o, at = null) => w.opens(o, at && at.map(post))) }) });
}
const flat = (x, y, z) => { const [a, b] = out(x, z); return [a, y, b]; };
export const playHome = play => (n, o) => play(n, o?.at ? { ...o, at: flat(...o.at) } : o);
export function turnedGroup(name) { const top = new THREE.Group(), group = new THREE.Group(); top.name = name; group.position.set(TURN.x, 0, TURN.z); group.rotation.y = Math.PI; top.add(group); return { top, group }; }
