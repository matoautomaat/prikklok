// The big ones that live out in a land and have rules of their own, beside the five of the dark mountain. One line for each:
//   place: its weak place · parts: the shares of its life where the second and third part begin · life, might: against the other giants
//   ground: metres from its home where it lets you go (after GONE seconds) · keeps: metres from its home where a leap still lands · begin, ended, step, hush: see rt_croaker.js; way, rammed (a run): see rt_plough.js; lay, track, choose (marks and an order of its own): see rt_empress.js; rt_joints.js and rt_threats.js call them
import { DT, dist } from './rt_space.js';
import { croaker } from './rt_croaker.js';
import { plough } from './rt_plough.js';
import { empress } from './rt_empress.js';
import { ashyoke } from './rt_ashyoke.js';
import { uninvited } from './rt_uninvited.js';
import { stag } from './rt_autumn.js'; // AUTUMN
import { mount } from './rt_mountain.js'; // MOUNTAIN
import { shore } from './rt_waters.js'; // WATERS
export const WILDS = { croaker, plough, empress, ashyoke, uninvited }, GONE = 4;
export const wild = e => WILDS[e?.boss];
export const laid = e => wild(e) || (e?.boss === 'bellhart' ? stag : e?.boss === 'skerrok' ? shore /* WATERS */ : mount(e) /* MOUNTAIN */); // AUTUMN: who lays marks of its own
// Nearer to its home, on the line from there: a leap does not carry the fight away.
export function kept(e, q, far) { const d = dist(q, e.home); return !far || d <= far ? q : { x: e.home.x + (q.x - e.home.x) * far / d, y: q.y, z: e.home.z + (q.z - e.home.z) * far / d }; }
export function strayed(F, W) {
  const e = F.primary, p = F.player, out = dist(p, e.home) > W.ground || Math.abs(p.y - e.home.y) > 3.4;
  return (F.outside = out ? (F.outside || 0) + DT : 0) > GONE;
}
