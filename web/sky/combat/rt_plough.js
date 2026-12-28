// Maple Plough, the boar of the Maple Grove: what is only true of it. Its blows stand in rt_threats.js, its strings in rt_kits.js, its body in view_giant_boar.js.
//   furrow  its bristles rise from tail to head, and a straight line shows where it will run. The line stands still early: step aside late.
//           From its second act on it draws a second line before it turns round to look for you
//   root    whoever stands in front of a root (or a tree) and steps aside lets it run its tusks into the wood: it hangs there for 2,4 s with its side open
//   gash    a quick cut upward with the tusks, in front · rootstomp  it comes down with all its weight: get out
// Its hide is thick: a blow that is not on the open side only shakes leaves out of it (a picture, view_giant_boar.js; the numbers are those of every giant).
//   acre, harvest, and the two furrows that lie open in the last part: rt_autumn.js, rt_peril.js
//   keeps: its run never carries it further from its home than this. The end of its ground is no root: it simply stops there.
// Part of what the service plays again: no clock, no chance of its own.   events: stuck { time, root: true }
import { Math } from './rt_exact.js';
import { dist, emit, spot, trace } from './rt_space.js';
import { UNBOWED } from './rt_unbowed.js';
import { shown, sow } from './rt_autumn.js'; // AUTUMN

export const ID = 'plough', HANG = 2.4, KEEPS = 13, LEAST = 4;
// How far it may run on this line before it leaves its own ground.
export function way(e, yaw, range, keeps = KEEPS) {
  let n = LEAST; const h = e.home;
  while (n < range && dist(spot(e, yaw, n + .5), h) <= keeps) n += .5;
  return Math.min(n, range);
}
export const plough = {
  place: 'flank', parts: [.62, .3], life: .85, might: 1, ground: 20, keeps: KEEPS,
  ...sow, begin() {}, step(F, e) { sow.runs(F, e); shown(e); }, hush() {}, // AUTUMN: three furrows at once, the great harvest
  ended: () => false,
  way,
  // The run is over. Is there something in front of its tusks? Then it hangs there.
  rammed(F, e, q, s, bare) {
    if (q.id !== 'furrow' || dist(e, trace(F, e, s.yaw, .75)) > .6) return 0;
    e.stuck = UNBOWED.shake; if (e.string) e.beat = e.string.steps.length - 1; // no second line any more
    e.open = Math.max(e.open || 0, HANG); emit(F, 'stuck', e, { time: HANG, root: true }); bare(F, e, HANG);
    return HANG;
  },
};
