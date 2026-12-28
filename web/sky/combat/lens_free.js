// WOLKENTUIN: the lens of the short films (spell_scene.js) beside a giant. The films say where the lens would like to stand; a body of seven metres that is right before you
// often stands there already. This keeps the lens out of it, softly: it goes to the nearest side of you that is free, by the way round you that is free, never between you and the giant.
//   const G = createFree();  G.step(dt, { eye, goal, p, balls, C })  eye: where the film puts it now (changed in place), goal: where the film is going to, p: you, mid: what it goes round (you, or where you stood when a rush began),
//   balls: the bodies as balls { x, y, z, r } (giant_shape.js)
// Only numbers, no three.js: tests/sky/spell-lens.test.mjs.
import { clear } from '../camera.js';
const { sin, cos, abs, min, max, hypot, sqrt, exp, sign, atan2, round, PI } = Math;
export const FREE = { near: 1.5, skin: .4, way: .8, turn: 7, soft: 60 }; // metres of air it wants where it stands, has at the least, and wants on its way; how fast it goes round you (rad/s), how soon (rad/s2)
const BINS = 24, WAY = 2 * PI / BINS, HEAD = 1.3, LOW = 1.5, STEP = .2, turn = a => atan2(sin(a), cos(a));
export const air = (balls, x, y, z) => { let g = 99; for (const b of balls) { const dx = b.x - x, dy = b.y - y, dz = b.z - z, d = sqrt(dx * dx + dy * dy + dz * dz) - b.r; if (d < g) g = d; } return g; }; // metres between a point and the nearest skin
// how much of you (chest and knees) a body hides from there, 0..1
export function veiled(balls, x, y, z, p) {
  let n = 0; for (const h of [HEAD, .6]) { const dx = p.x - x, dy = p.y + h - y, dz = p.z - z, l = dx * dx + dy * dy + dz * dz || 1; let most = 0;
    for (const b of balls) { const ax = b.x - x, ay = b.y - y, az = b.z - z, u = (ax * dx + ay * dy + az * dz) / l; if (u < .02 || u > .96) continue; most = max(most, min(1, (b.r + .25 - sqrt((ax - dx * u) ** 2 + (ay - dy * u) ** 2 + (az - dz * u) ** 2)) / .35)); } n += most / 2; }
  return n;
}
export function createFree() {
  let at = null, off = 0, run = 0, to = 0, way = 0, free = true, pull = 1, arm = null, held = false, wait = 0; const shut = new Uint8Array(BINS), costs = new Float32Array(BINS), q = { x: 0, y: 0, z: 0 };
  const put = (mid, a, r, y) => { q.x = mid.x + sin(a) * r; q.y = y; q.z = mid.z + cos(a) * r; return q; };
  const open = (C, e, p) => { if (!C) return 1; clear.tight = true; const u = clear(C, p.x, p.y + 1.2, p.z, e.x, e.y, e.z); clear.tight = false; return u; };
  // how many closed places lie between two bearings, going that way round (1 or -1); g: where bin 0 is
  function closed(from, to_, dir, g) { let n = 0; const long = ((to_ - from) * dir % (2 * PI) + 2 * PI) % (2 * PI); for (let i = 1; i * WAY <= long; i++) n += shut[(round((from + dir * i * WAY - g) / WAY) % BINS + BINS) % BINS]; return n; }
  const long = (from, to_, dir) => ((to_ - from) * dir % (2 * PI) + 2 * PI) % (2 * PI);
  // The place on the line from (x, y, z) outward, nearest to `was`, where it is not in a body: else the roomiest
  const near = (gap, was, l) => { let most = -9, want = was; for (let d = STEP; most <= FREE.skin && d < l; d += STEP) for (const o of [was - d, was + d]) { if (o < LOW || o > l) continue; const w = gap(o); if (w > most) { most = w; want = o; } if (w > FREE.skin) break; } return want; };
  return {
    // The bodies are placed after the lens. A second look, now that they stand where they are drawn: a giant that ran or turned on a slow phone. -> true: the lens gave way
    settle(eye, mid, balls) {
      if (!balls.length || air(balls, eye.x, eye.y, eye.z) > FREE.skin * .75) return false; const x = eye.x - mid.x, y = eye.y - mid.y - HEAD, z = eye.z - mid.z, l = hypot(x, y, z); if (l < LOW) return false;
      const gap = d => { const f = d / l; return air(balls, mid.x + x * f, mid.y + HEAD + y * f, mid.z + z * f); }, want = near(gap, l, l), f = want / l; if (want === l || gap(want) <= gap(l)) return false; eye.x = mid.x + x * f; eye.y = mid.y + HEAD + y * f; eye.z = mid.z + z * f; arm = want; held = true; return true;
    },
    get side() { return off; }, get pull() { return pull; }, get busy() { return at !== null && abs(off) > .02; },
    fold() { const a = off; off = 0; return a; }, // the film goes home: from where the lens really stands, the shortest way
    clear() { at = null; off = run = to = way = wait = 0; pull = 1; arm = null; held = false; free = true; },
    step(dt, { eye, goal, p, mid = p, balls, C = null }) {
      const big = balls?.length > 0; if (!big && at === null && !held) { arm = null; return eye; }
      const ex = eye.x - mid.x, ez = eye.z - mid.z, r = hypot(ex, ez), film = atan2(ex, ez), g = atan2(goal.x - mid.x, goal.z - mid.z), gr = hypot(goal.x - mid.x, goal.z - mid.z); if (at === null) at = film;
      if (!big) free = true; else if ((wait -= dt) <= 0) { // twenty times a second is soon enough to look round
        wait = .05; for (let i = 0; i < BINS; i++) { const a = g + i * WAY; put(mid, a, gr, goal.y); const w = air(balls, q.x, q.y, q.z); costs[i] = 6 * max(0, 1 - max(0, w) / FREE.near) + 2.5 * veiled(balls, q.x, q.y, q.z, p); put(mid, a, r, eye.y); shut[i] = min(w, air(balls, q.x, q.y, q.z)) < FREE.way ? 1 : 0; }
        const short = sign(turn(g - film)) || 1, near = sign(turn(film - at)) || 1, keep = costs[0] < .4 && !closed(film, g, short, g) && !closed(at, film, near, g);
        if (keep) free = true; else { let least = 1e9, best = 0; for (let i = 0; i < BINS; i++) { const a = g + i * WAY, off_ = abs(turn(i * WAY)), n = min(closed(at, a, 1, g), closed(at, a, -1, g)); let c = costs[i] + .4 * off_ + 1.5 * min(3, n) + (free ? 0 : .4 * abs(turn(a - to))); if (c < least && C) c += 4 * (1 - min(1, open(C, put(mid, a, gr, goal.y), p) + .1)); if (c < least) { least = c; best = a; } } free = false; to = best; }
        const aim = free ? film : to, cost = d => 3 * closed(at, aim, d, g) + long(at, aim, d) - (d === way ? .5 : 0); way = cost(1) <= cost(-1) ? 1 : -1;
      }
      if (free) { const d = turn(film - at); if (abs(d) < .3) way = sign(d) || 1; } else if (abs(turn(to - at)) < .3) way = sign(turn(to - at)) || 1;
      const left = way * long(at, free ? film : to, way), v = sign(left) * min(FREE.turn, sqrt(FREE.soft * abs(left)), abs(left) * 9); run += max(-FREE.soft * dt, min(FREE.soft * dt, v - run));
      if (free && abs(off) < .02 && abs(turn(film - at)) < .3) { at = film; off = run = 0; if (!big) at = null; } // the film is right: exactly where it wants to be
      else { at = turn(at + run * dt); off = turn(at - film); put(mid, at, r, eye.y); eye.x = q.x; eye.z = q.z; const u = open(C, eye, p); if (u < 1) { const f = max(.25, u - .04); eye.x = p.x + (eye.x - p.x) * f; eye.y = p.y + HEAD + (eye.y - p.y - HEAD) * f; eye.z = p.z + (eye.z - p.z) * f; } }
      // still a claw or a snout there, on the line from where you stand to the lens (in a rush you may be in the giant yourself): it stays on your side of it, and goes on when the way is free
      const x = eye.x - mid.x, y = eye.y - mid.y - HEAD, z = eye.z - mid.z, l = hypot(x, y, z), gap = d => { const f = d / l; return air(balls, mid.x + x * f, mid.y + HEAD + y * f, mid.z + z * f); }; let want = l;
      if (big && l > LOW) { const was = arm === null ? l : max(LOW, min(l, arm));
        if (gap(was) > FREE.skin) { want = was; while (want < l && gap(min(l, want + STEP)) > FREE.skin) want = min(l, want + STEP); }
        else want = near(gap, was, l); }
      if (held && arm !== null && want > arm) { const soft = arm + (want - arm) * (1 - exp(-7 * dt)); if (gap(soft) > FREE.skin) want = soft; } held = want < l - .02; pull = want / l; arm = want; // nearer at once, further off softly
      if (held) { eye.x = mid.x + x * pull; eye.y = mid.y + HEAD + y * pull; eye.z = mid.z + z * pull; }
      return eye;
    },
  };
}
