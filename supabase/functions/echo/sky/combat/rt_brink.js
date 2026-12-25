// PLAY: your own feet do not walk you off an island in the middle of a fight. Thumb down, eyes on the animal: that ended four fights in thirty,
// once with the animal nearly down. A dodge already stopped there (rt_hero.js, glide). Now walking does too: you go along the edge, or stand still
// before it. Whoever jumps still goes where he wants, and a low step (a terrace, a hill) is no edge.
// It runs in the page and in the service (profile_path.js): only the ground and the controls, no chance and no clock.
import { Math } from './rt_exact.js';
const { hypot, sin, cos, max } = Math;
export const BRINK = { deep: 3, ahead: [.25, .55, .8, 1.1] }; // m: so far down is an edge; how far ahead it looks, from a toe to a stride on
const SIDES = [.6, -.6, 1.1, -1.1, 1.5, -1.5, 2, -2];

const deep = (floor, p, x, z) => !(p.y - floor(x, z, p.y) < BRINK.deep);
// over: you already stand with half a foot over it. Then only what brings you back onto the floor counts
function falls(floor, p, x, z, over) { for (const l of BRINK.ahead) if (!(over && l < .5) && deep(floor, p, p.x + x * l, p.z + z * l)) return true; return false; }
// x, z: where the stick points, 0..1 long. -> out { x, z }: the same, or what is left of it along the edge
export function brink(floor, p, x, z, out) {
  out.x = x; out.z = z; const l = hypot(x, z);
  if (l < .05 || !p.ground && (p.jumps || p.vy > 0 || deep(floor, p, p.x, p.z))) return out; // in the air after a jump, or carried by the wind: that is up to you
  const ux = x / l, uz = z / l;
  const over = deep(floor, p, p.x, p.z); if (!falls(floor, p, ux, uz, over)) return out;
  if (over) { // half a foot over it: a step back to where the ground is
    let a = 0, b = 0; for (let i = 0; i < 8; i++) { const k = i * .7853981633974483, c = cos(k), q = sin(k); if (!deep(floor, p, p.x + c * .6, p.z + q * .6)) { a += c; b += q; } }
    const n = hypot(a, b); if (n > .3) { out.x = a / n * .6; out.z = b / n * .6; return out; }
  }
  for (const k of SIDES) { const c = cos(k), s = sin(k), a = ux * c - uz * s, b = ux * s + uz * c; if (!falls(floor, p, a, b, over)) { const w = l * max(.35, c); out.x = a * w; out.z = b * w; return out; } }
  out.x = out.z = 0; return out;
}
