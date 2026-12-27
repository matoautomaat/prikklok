// Fixed 60 Hz. All yaw angles face +Z at zero. Feet, not bounding circles, decide hits:
// if a player can stand outside the visible edge they are clear.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { first, meant, nextOf } from './rt_target.js'; // CAMERA
export const DT = 1 / 60;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// On the very same spot there is no way to look: the last digit of a sine, which is not the same on every phone, may not choose one.
const same = v => Math.abs(v) < 1e-9 ? 0 : v;
export const yawTo = (a, b) => Math.atan2(same(b.x - a.x), same(b.z - a.z)); // BRAIN
export const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export const spot = (p, yaw, n) => ({ x: p.x + Math.sin(yaw) * n, z: p.z + Math.cos(yaw) * n, y: p.y });
export const disc = (p, range) => ({ x: p.x, y: p.y, z: p.z, kind: 'disc', range });
export const lane = (p, yaw, range, width) => ({ ...disc(p, range), kind: 'lane', yaw, width });
export const cone = (p, yaw, range, angle) => ({ ...disc(p, range), kind: 'cone', yaw, angle });
// Which way from the middle of the nearest free slice. gap: { yaw, angle, n? } n of them, evenly round
export function offGap(g, yaw) { const o = turn(yaw - g.yaw); if (!(g.n > 1)) return o; const k = 6.283185307179586 / g.n; return o - k * Math.floor(o / k + .5); }
export function contains(s, p) {
  if (!(s.range > 0)) return false;
  const x = p.x - s.x, z = p.z - s.z, d2 = x * x + z * z;
  if (s.kind === 'lane') {
    const u = Math.sin(s.yaw), v = Math.cos(s.yaw), along = x * u + z * v;
    return along >= 0 && along <= s.range && Math.abs(x * v - z * u) <= s.width / 2;
  }
  if (d2 > s.range * s.range) return false;
  if (s.gap && d2 > 1 && Math.abs(offGap(s.gap, Math.atan2(x, z))) <= s.gap.angle / 2) return false; // GIANT: krakel's dry curve, the free slices of a great blow
  if (s.kind === 'cone' && s.inner && d2 < s.inner * s.inner) return false; // MOOGUARD: under the pole
  if (s.kind === 'cone' && d2 > 0) return Math.abs(turn(Math.atan2(x, z) - s.yaw)) <= s.angle / 2;
  return s.kind !== 'ring' || d2 >= s.inner * s.inner;
}

// Level with this strip, however far to the side.
export function beside(s, p) {
  const along = (p.x - s.x) * Math.sin(s.yaw) + (p.z - s.z) * Math.cos(s.yaw);
  return along >= 0 && along <= s.range;
}

export function tick(o, keys) {
  for (const k of keys) if (o[k] > 0) o[k] = o[k] - DT < 1e-8 ? 0 : o[k] - DT;
}

// Trace in short steps even for instant moves. Narrow holes, lips, steep changes in the
// ground and walls stop movement. Never snap to a lower floor under a floating island.
export function trace(F, p, yaw, length, ground = p.y) {
  let prev = { x: p.x, y: ground, z: p.z };
  const n = Math.ceil(length / .25);
  for (let i = 1; i <= n; i++) {
    const q = spot(p, yaw, length * i / n);
    q.y = F.floor(q.x, q.z, prev.y);
    if (!Number.isFinite(q.y) || Math.abs(q.y - prev.y) > .42 || !F.visible(prev, q)) break;
    prev = q;
  }
  return prev;
}

// The ground under you, also in a jump: measured from your own height every step beside you is a step down, so a line on the ground ended where it began and the spell did not come.
export function soil(F) {
  const p = F.player; if (Number.isFinite(F.hero.land)) return F.hero.land; if (p.ground) return p.y;
  const y = F.floor(p.x, p.z, p.y); return Number.isFinite(y) && Math.abs(p.y - y) < 6 ? y : p.y;
}

// A spell carried you in one step from `was` to where you are now: over the ground, never straight through it. A line under a hump of rock would leave you
// inside it, and the walking then puts you out at the edge of the land. low: the ground you were on -> the ground you are on
export function follow(F, p, was, low) {
  const n = Math.ceil(dist(was, p) / .25);
  for (let i = 1; i <= n; i++) { const y = F.floor(was.x + (p.x - was.x) * i / n, was.z + (p.z - was.z) * i / n, low); if (Number.isFinite(y)) low = y; }
  p.y = p.ground ? low : Math.max(p.y, low); return low;
}

export function emit(F, type, to, meta = {}) {
  const { x, y, z } = to;
  F.events.push({ type, x, y, z, from: F.player, to, skill: 0, combo: 0, element: 'physical', ...meta });
}

export function seek(F, input) {
  const p = F.player, aim = input.aim, adjust = Number.isFinite(aim), old = F.target;
  const valid = e => e && e.hp > 0 && !e.peaceful && !(e.born > 0) && dist(p, e) <= 18 && F.visible(p, e);
  if (!valid(old)) { F.locked = false; F.target = null; }
  if (input.cycle) {
    F.target = nextOf(F); // CAMERA: round you, not in the order of the list (rt_target.js)
    F.locked = !!F.target;
  } else {
    if (input.lock) F.locked = !F.locked;
    if (!F.target && !adjust) F.target = first(F); // CAMERA
    else if (!adjust) F.target = meant(F, input); // CAMERA
    else if (!F.target || (!F.locked && Math.abs(turn(aim - yawTo(p, F.target))) > .44)) {
      let best = Infinity;
      for (const e of F.enemies) {
        if (!valid(e)) continue;
        const d = dist(p, e), error = adjust ? Math.abs(turn(aim - yawTo(p, e))) : 0;
        const score = d + 11 * error;
        if (score < best) { best = score; F.target = e; }
      }
    }
  }
  F.aim = adjust ? aim : p.yaw;
  if (!F.target) return;
  const facing = yawTo(p, F.target), delta = turn(facing - F.aim);
  if (F.locked || (!adjust && input.assist !== 0)) F.aim = facing;
  else if (Math.abs(delta) < .7) F.aim += delta * clamp(input.assist ?? 1, 0, 1);
}
