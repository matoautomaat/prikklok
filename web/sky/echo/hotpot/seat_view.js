// The lens at your table in The Dancing Ladle: from the open side of the booth, a little from across, so you see yourself, the pot and who sits with you. Your finger turns it.
//   const L = createView({ cam, aspect })     L.start(table, side, z)  side: on which bench you sit (-1 | 1), z: where     L.at({ x, y, z, yaw })     L.look(dist, up)  nearer or further off for a while     L.view | null     L.update(dt)     L.stop()
import { FLOOR, TABLE, TABLES, at } from '../../places/hotpot_plan.js';
const { sin, cos, atan2, min, max, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), wrap = a => a - PI * 2 * Math.round(a / (PI * 2));
export const SHAPE = { wide: { dist: 2.8, fov: 48, pitch: .62, low: -.12 }, tall: { dist: 3.1, fov: 60, pitch: .68, low: -.18 } };
// on a phone held upright you look from across the table, so you are behind the pot and not beside it
export function aimAt(id, side, tall = false, sz = null) { const t = TABLES.find(q => q.id === id), s = Math.sign(t.a), [x, z] = at(t.a - s * .12, t.b), dx = side * (tall ? 1 : .5), dz = -s * (tall ? .42 : 1); return { x, z: tall && sz !== null ? z + (sz - z) * .5 : z, y: FLOOR + TABLE.h + .2, yaw: atan2(dx, dz) }; }
export function createView({ cam, aspect }) {
  const orbit = { x: 0, y: 0, z: 0, yaw: 0, pitch: .6, dist: 2.5, fov: 48, side: 0, up: 0, look: 0, shift: 0, gaze: 0, room: 0 }; let on = null, from = null, was = false, turn = 0, tip = 0, zoom = 1, far = 1, high = 0, farTo = 1, highTo = 0;
  const view = { orbit, ease: 400, turn(l) { if (l.zoom) zoom = clamp(zoom * Math.exp(l.zoom * .13), .7, 1.25); if (l.lookX || l.lookY) { turn = clamp(turn - l.lookX * .0046, -.95, .95); tip = clamp(tip + l.lookY * .0036, -.34, .4); } } };
  const tall = () => aspect() < .85;
  function put() { if (from && was !== tall()) { was = tall(); on = aimAt(from[0], from[1], was, from[2]); cam.glide?.(.6); } const F = SHAPE[aspect() < .85 ? 'tall' : 'wide']; orbit.x = on.x; orbit.z = on.z; orbit.y = on.y + F.low + high; orbit.yaw = wrap(on.yaw + turn); orbit.pitch = clamp(F.pitch + tip - high * .25, .2, 1.05); orbit.dist = min(3.9, F.dist * zoom * far); orbit.fov = F.fov; }
  return { orbit, get view() { return on ? view : null; }, get on() { return !!on; }, start(id, side, sz = null) { from = [id, side, sz]; was = tall(); on = aimAt(id, side, was, sz); turn = tip = 0; zoom = far = farTo = 1; high = highTo = 0; put(); cam.glide?.(1.25); }, at(o) { from = null; on = o; turn = tip = 0; zoom = far = farTo = 1; high = highTo = 0; put(); cam.glide?.(.8); } /* any place: the sauce bar */, look(f = 1, h = 0) { farTo = f; highTo = h; },
    update(dt) { if (!on) return; const k = 1 - Math.exp(-2.6 * dt); far += (farTo - far) * k; high += (highTo - high) * k; put(); }, stop() { if (!on) return; cam.yaw = orbit.yaw; cam.pitch = .28; on = null; cam.glide?.(.7); } };
}
