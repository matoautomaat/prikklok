// The lens during the three greatest spells: from the front while you gather, then wide for the blow, then softly back to where it was.
//   const S = createScene({ camera, C, cam });  S.step(F, dt, reduced) after cam.follow : it only moves the picture of this frame. Your stick and the
//   way you look stay as they were (cam.now is never touched). Quiet movement (settings.reduced): it does nothing at all.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { clear } from '../camera.js';
import { DT } from './rt_space.js';
const { sin, cos, atan2, hypot, exp, min, max, PI } = Math;
const clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, turn = a => atan2(sin(a), cos(a));
// Beats in ticks: [from, { yaw: round you, 0 = behind and PI = right in front, dist, high: metres above your feet, at: height it looks at }]
export const FILM = {
  47: [[0, { yaw: PI - .5, dist: 4.4, high: 1.1, at: 1.25 }], [22, { yaw: PI - .28, dist: 5.4, high: .7, at: 2.5 }], [58, { yaw: .5, dist: 9.6, high: 3.4, at: 1.9 }], [150, null]],
  48: [[0, { yaw: PI - .55, dist: 3.9, high: .9, at: 1.35 }], [30, { yaw: PI + .3, dist: 4.4, high: 1.2, at: 1.35 }], [60, { yaw: .55, dist: 9.4, high: 3.6, at: 1.3 }], [150, null]],
  49: [[0, { yaw: PI - .5, dist: 3.7, high: .55, at: .8 }], [30, { yaw: PI - .2, dist: 3.1, high: .5, at: .8 }], [48, { yaw: .35, dist: 7.9, high: 3.7, at: .7, hold: true }], [148, { yaw: PI - .7, dist: 4.6, high: 1, at: .85 }], [196, null]],
};
// From which side you are seen freely: how far the front view has to go round so that no animal stands before the lens.
function open(F, p, front) {
  let best = 0, most = -1; for (const o of [0, .9, -.4, 1.35, -.9, 1.8, -1.4]) { const w = front + PI + PI - .4 + o, x = sin(w), z = cos(w); let room = 2.2;
    for (const e of F.enemies) { if (!e.hp) continue; const l = clamp(((e.x - p.x) * x + (e.z - p.z) * z) / 4.6) * 4.6; if (l > .4) room = min(room, hypot(p.x + x * l - e.x, p.z + z * l - e.z) - (e.boss ? 1.4 : .5)); }
    if (room > most + .25) { most = room; best = o; } if (room > 1.1) break; }
  return best;
}
export function createFilm({ camera, C, cam }) {
  const now = { k: 0, yaw: 0, dist: 7, high: 3, at: 1.2 }, me = new Vector3(), mid = new Vector3(), eye = new Vector3(), to = new Vector3(), look = new Vector3(); let seen = null, aside = 0, film = null, last = null, front = 0, clock = 0;
  return {
    get on() { return now.k > .01; },
    // the fight is over in the middle of it: the usual lens glides on from here
    give(cam) { if (now.k > .05 && cam.now && now.yaw !== null) { const d = hypot(now.dist, now.high - now.at); cam.now.yaw = turn(now.yaw + PI); cam.now.dist = d; cam.now.pitch = min(.9, max(.05, atan2(now.high - now.at, now.dist))); } film = null; now.k = 0; },
    clear() { film = null; now.k = 0; last = null; },
    step(F, dt, reduced) {
      const a = F?.hero.action, p = F?.player;
      if (a && a !== last && FILM[a.skill] && a.paid && !reduced) { last = a; film = FILM[a.skill]; front = a.yaw; aside = open(F, p, front); clock = a.t; mid.set(p.x, p.y, p.z); if (now.k < .01) { now.yaw = null; } }
      if (!film) return; clock += dt;
      if (!a && last?.skill !== 48) clock = max(clock, film.at(-1)[0] * DT); // your body is free: back (the dragon flies on by itself)
      let beat = film[0][1], fresh = 0; for (const [t, b] of film) if (clock >= t * DT) { beat = b; fresh = clock - t * DT; }
      if (beat !== seen) { if (beat && seen?.dist > 7 && beat.dist < 7 && a) { front = a.yaw; aside = open(F, p, front); } seen = beat; } // from near again: once more the free side
      // where the lens is by itself, as a place round you
      eye.copy(camera.position); const flat = hypot(eye.x - p.x, eye.z - p.z), usual = atan2(eye.x - p.x, eye.z - p.z), own = eye.y - p.y;
      now.k += ((beat ? 1 : 0) - now.k) * (1 - exp(-(beat ? 9 : 4.2) * dt)); if (!beat && now.k < .012) { film = null; now.k = 0; return; }
      if (now.yaw === null) Object.assign(now, { yaw: usual, dist: flat, high: own, at: 1.2 });
      const ease = 1 - exp(-min(9, 3.2 + fresh * 9) * dt), goal = beat ? front + PI + beat.yaw + (beat.dist < 7 ? aside : 0) : usual;
      now.yaw += turn(goal - now.yaw) * ease; now.dist += ((beat ? beat.dist * (camera.aspect < .85 && beat.dist > 7 ? 1.15 : 1) : flat) - now.dist) * ease; now.high += ((beat?.high ?? own) - now.high) * ease; now.at += ((beat?.at ?? 1.2) - now.at) * ease;
      if (!beat?.hold) mid.lerp(me.set(p.x, p.y, p.z), 1 - exp(-7 * dt));
      // never through a wall or a hill: the arm gets shorter, as with cam.follow
      let d = now.dist; const x = sin(now.yaw), z = cos(now.yaw);
      if (C) { clear.tight = true; const u = clear(C, mid.x, mid.y + 1.2, mid.z, mid.x + x * d, mid.y + now.high, mid.z + z * d); clear.tight = false; d = max(2, d * max(.25, u - .04)); }
      to.set(mid.x + x * d, mid.y + now.high, mid.z + z * d); look.set(mid.x, mid.y + now.at, mid.z);
      if (now.k > .995) { camera.position.copy(to); camera.position.y += cam?.dip || 0; camera.lookAt(look); return; }
      // between the two: round you, never through you
      const s = smooth(now.k), q = usual + turn(now.yaw - usual) * s, r = flat + (d - flat) * s; me.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(eye.distanceTo(look)).add(eye);
      camera.position.set(p.x + (mid.x - p.x) * s + sin(q) * r, p.y + (mid.y - p.y) * s + own + (now.high - own) * s, p.z + (mid.z - p.z) * s + cos(q) * r); camera.lookAt(me.lerp(look, s));
    },
  };
}
