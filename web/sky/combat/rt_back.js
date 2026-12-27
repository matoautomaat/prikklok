// BACK: an animal that lost sight of you behind a door or a pillar walks back along its own steps to where it last saw you. It only followed the places where you had walked: did you stand still,
// then there were none, it wandered about in the room next door, and after nine seconds the fight was over without a win. Everything counts in ticks: the same in the page and in the service.
// All it needs is in one field of the animal (e.trod): six fields more made every giant a tenth slower in the service, although none of this is for giants.
import { DT, dist, yawTo, trace } from './rt_space.js';
export const STEP = .5, MOST = 200, AFTER = 1, HOME = 6; // metres between two steps it remembers, how many at most; seconds without seeing you before it turns back, and before it stands there again anyhow
const NEAR = 1.2; // that last way never puts it right before you
// It looks one tick in four and walks on in between: a place counts only from the very tick in which it looked and did see you, or it lies just past the corner and sees nothing.
// (Not for giants: they go back to the middle of their place by themselves, rt_threats.js: anew.)
export function spotted(e, p) {
  if (e.stationary) return; const w = e.trod ||= { path: [{ x: 0, y: 0, z: 0 }], you: { x: 0, y: 0, z: 0 }, unseen: 0, homing: 0, homed: false, asked: false, put: 0 }, q = w.path[0], o = w.you;
  w.unseen = 0; w.homed = w.asked = false; w.put = 0; w.path.length = 1; q.x = e.x; q.y = e.y; q.z = e.z; o.x = p.x; o.y = p.y; o.z = p.z; // and where you stood
}
// Every tick in which it does not see you. The first step is the place where it still saw you. Does it cross its own way, then the loop falls out: it goes back the short way, and only through doors it came through.
export function steps(F, e) {
  const w = e.trod; if (!w) return; const l = w.path;
  w.unseen += DT; if (w.homing >= F.frame - 1 || dist(e, l[l.length - 1]) < STEP) return;
  for (let i = 0; i < l.length - 1; i++) if (dist(e, l[i]) < STEP) { l.length = i + 1; return; }
  if (l.length < MOST) l.push({ x: e.x, y: e.y, z: e.z });
}
export const astray = e => e.trod?.unseen > AFTER;
// Lost for HOME seconds: it stands where it last saw you, or where you stood then. Did you walk on in a fight that has already hurt somebody: on your own footsteps, the last ones first, or beside you.
// Only a place that sees you and is not right before you; is there none, half a second later it looks again. You did not see it where it was, so nothing goes before your eyes.
export function placed(F, e) {
  const w = e.trod; if (!(w?.unseen > HOME) || F.frame < w.put) return false; w.put = F.frame + 30;
  const p = F.player, fits = q => dist(q, p) > NEAR && F.visible(q, p, true); let q = [w.path[0], w.you].find(fits);
  if (!q && F.enemies.some(o => o.hp < o.max)) { q = F.trail?.findLast(fits); for (let k = 0; !q && k < 8; k++) { const o = trace(F, p, k * .785, 1.6); if (fits(o)) q = o; } }
  if (!q) return false; e.x = q.x; e.y = q.y; e.z = q.z; e.sees = undefined; e.round = null; return true;
}
// One tick back. There it looks at once. Are you gone from there, then on to where you stood. false: it has nowhere to go back to
export function back(F, e, r, step) {
  const w = e.trod; if (!astray(e) || w.asked) return false;
  if (w.homed) { w.asked = true; r.goal = { ...w.you }; return true; }
  const l = w.path; w.homing = F.frame;
  for (let left = step; left > 1e-6;) {
    const q = l[l.length - 1], d = dist(e, q);
    if (d > 1e-3) { const was = { x: e.x, z: e.z }, n = Math.min(left, d); Object.assign(e, trace(F, e, yawTo(e, q), n)); left -= n; if (dist(e, was) > n * .3 && d > n) return true; }
    if (l.length < 2) { w.homed = true; e.sees = undefined; break; } l.pop();
  }
  return true;
}
