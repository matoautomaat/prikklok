// BACK: an animal that lost sight of you behind a door or a pillar walks back along its own steps to where it last saw you. It only followed the places where you had walked: did you stand still,
// then there were none, it wandered about in the room next door, and after nine seconds the fight was over without a win. Everything counts in ticks: the same in the page and in the service.
import { DT, dist, yawTo, trace } from './rt_space.js';
export const STEP = .5, MOST = 200, AFTER = 1, HOME = 6; // metres between two steps it remembers, how many at most; seconds without seeing you before it turns back, and before it stands there again anyhow
const NEAR = 1.2; // that last way never puts it right before you
const mine = e => !e.boss && !e.stationary; // a giant goes back to the middle of its place by itself (rt_threats.js: anew)
// It looks one tick in four and walks on in between: a place counts only from the very tick in which it looked and did see you, or it lies just past the corner and sees nothing.
export function spotted(e, p) {
  if (!mine(e)) return; const l = e.path ||= []; e.unseen = 0; e.homed = e.asked = false; e.put = 0;
  if (l.length) l.length = 1; else l.push({ x: 0, y: 0, z: 0, you: { x: 0, y: 0, z: 0 } });
  const q = l[0], o = q.you; q.x = e.x; q.y = e.y; q.z = e.z; o.x = p.x; o.y = p.y; o.z = p.z; // and where you stood
}
// Every tick. The first step is the place where it still saw you. Does it cross its own way, then the loop falls out: it goes back the short way, and only through doors it came through.
export function steps(F, e) {
  const l = e.path; if (!l?.length) return;
  if (e.sees === false) e.unseen += DT; if (e.homing >= F.frame - 1 || dist(e, l[l.length - 1]) < STEP) return;
  for (let i = 0; i < l.length - 1; i++) if (dist(e, l[i]) < STEP) { l.length = i + 1; return; }
  if (l.length < MOST) l.push({ x: e.x, y: e.y, z: e.z });
}
export const astray = e => e.unseen > AFTER && mine(e);
// Lost for HOME seconds: it stands where it last saw you, or where you stood then. Did you walk on in a fight that has already hurt somebody: on your own footsteps, the last ones first, or beside you.
// Only a place that sees you and is not right before you; is there none, half a second later it looks again. You did not see it where it was, so nothing goes before your eyes.
export function placed(F, e) {
  if (!(e.unseen > HOME) || !mine(e) || F.frame < e.put) return false; e.put = F.frame + 30;
  const p = F.player, l = e.path[0], fits = q => dist(q, p) > NEAR && F.visible(q, p, true); let q = [l, l.you].find(fits);
  if (!q && F.enemies.some(o => o.hp < o.max)) { q = F.trail?.findLast(fits); for (let k = 0; !q && k < 8; k++) { const o = trace(F, p, k * .785, 1.6); if (fits(o)) q = o; } }
  if (!q) return false; e.x = q.x; e.y = q.y; e.z = q.z; e.sees = undefined; e.round = null; return true;
}
// One tick back. There it looks at once. Are you gone from there, then on to where you stood. false: it has nowhere to go back to
export function back(F, e, r, step) {
  const l = e.path; if (!astray(e) || e.asked) return false;
  if (e.homed) { e.asked = true; r.goal = { ...l[0].you }; return true; }
  e.homing = F.frame;
  for (let left = step; left > 1e-6;) {
    const q = l[l.length - 1], d = dist(e, q);
    if (d > 1e-3) { const was = { x: e.x, z: e.z }, n = Math.min(left, d); Object.assign(e, trace(F, e, yawTo(e, q), n)); left -= n; if (dist(e, was) > n * .3 && d > n) return true; }
    if (l.length < 2) { e.homed = true; e.sees = undefined; break; } l.pop();
  }
  return true;
}
