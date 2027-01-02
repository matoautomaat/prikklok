// THE RING RACE: from your thumb to the flight. The whole glass is the stick: put a thumb down anywhere that is no button, and the flyer goes the way you push it. Let go and you fly
// level, straight on. A soft pull helps you to the middle of the next ring: it is added to your thumb here, on the page, so the rules and the service know nothing of it.
//   thumbOf(dx, dy, o)   px from where the thumb came down -> o.x, o.y -1..1 (y up)        steer(s, f, C, o)   s: the stick -1..1, f: your flyer -> o.x, o.y -1..1 for the rules
import { atan2 } from '../rules/skyrace.js';

export const WIDE = 58, DEAD = 5; // px: pushed as far as it goes; the still middle
export const PULL = { on: .75, off: .5, near: 42, side: .5 }; // how much helps while you steer, and with no thumb on the glass: then only this near a ring (m) that hangs about straight ahead (rad)
const { abs, hypot, min, max, sqrt, PI, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), wrap = a => a - PI * 2 * round(a / (PI * 2)), ease = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

export function thumbOf(dx, dy, o = {}) { const l = hypot(dx, dy), v = clamp((min(l, WIDE) - DEAD) / (WIDE - DEAD), 0, 1); o.x = l ? dx / l * v : 0; o.y = l ? -dy / l * v : 0; return o; }

export function steer(s, f, C, o = {}) {
  const q = f.next < C.rings.length ? C.rings[f.next] : C.end, d = hypot(q.x - f.x, q.y - f.y, q.z - f.z), on = abs(s.x) + abs(s.y) > .02;
  // far from a ring along the road, near it straight at its middle
  const p = C.at(min(C.long - 1, f.s + 26)), k = clamp((d - 24) / 30, 0, 1), x = q.x + (p.x - q.x) * k - f.x, y = q.y + (p.y - q.y) * k - f.y, z = q.z + (p.z - q.z) * k - f.z;
  const a = wrap(atan2(x, z) - f.yaw), e = atan2(y - f.wy * .5, sqrt(x * x + z * z)), side = abs(a), w = on ? PULL.on * (1 - ease(side, .9, 1.5)) : PULL.off * (1 - ease(d, PULL.near * .7, PULL.near)) * (1 - ease(side, PULL.side * .6, PULL.side));
  const add = (v, pull) => clamp(v + pull * w * (v * pull < 0 ? 1 - .5 * abs(v) : 1), -1, 1); // against the thumb it is half as strong: where you want to go is where you go
  o.x = add(s.x, clamp(-a * 2.6 - f.roll * .6, -1, 1)); o.y = add(s.y, clamp(e * 2, -1, 1)); return o;
}
// A very wide turn can carry you so far along that the rules pass a ring by without a word: it would stay the gold one for ever, and flying through it would not count. Then it is a
// missed one here too. The finish makes every ring that was not flown a missed one anyway, so the service comes to the same result.
export function passed(f, C) { let n = 0; for (let i = f.next; i < C.rings.length; i++) if (!f.rings[i] && C.rings[i].s < f.s - 60) { f.rings[i] = 2; n++; } while (f.next < C.rings.length && f.rings[f.next]) f.next++; return n; }
