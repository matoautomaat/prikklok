// SIGHT (a play test, 27-12-2026: "shots from outside the picture"): nobody of a pack, and nobody that shoots, strikes from where you cannot see it. The service plays
// a fight again without a lens, so the rules know the picture only roughly: an eye some metres behind you that turns softly to the one you fight, like
// fight_lens.js does, and never quicker than that. Who stands outside waits and walks into the picture (into()). Measured with the real lens: tests/sky/tools/sight.mjs.
//   gaze(F)       once a step: where that eye looks
//   framed(F, e)  may it strike from where it stands?
//   into(F, e)    where it goes to be seen, or null when it is seen already
import { Math } from './rt_exact.js';
import { DT, clamp, dist, spot, turn, yawTo } from './rt_space.js';
export const SIGHT = { back: 7, half: .14, slack: .12, speed: .9, soft: 3, behind: .3, side: .25, keep: 6, calm: 2.6, past: 1.6 }; // metres behind you · half of the narrow picture of a phone held upright · it rests while the one you fight is this near its middle · rad/s · never further back than this · where a shooter goes: beside the line, and how far at most · so long after the beginning only the one you fight strikes, the lens is still on its way · so far past the one you fight at most: a lens that looks from the side sees what is near you two
export function gaze(F) {
  const t = F.target?.hp > 0 ? F.target : null; F.look ??= F.player.yaw || 0; if (!t) return;
  const off = turn(yawTo(F.player, t) - F.look), left = Math.abs(off) - SIGHT.slack; if (left > 0) F.look = turn(F.look + (off < 0 ? -1 : 1) * Math.min(left, Math.min(SIGHT.speed, SIGHT.soft * left + .1) * DT));
}
const pastOf = (F, t) => t ? Math.max(2, dist(F.player, t)) + SIGHT.past : Infinity;
export function framed(F, e, half = SIGHT.half) {
  if (F.look === undefined) return true; const t = F.target?.hp > 0 && F.target !== e ? F.target : null; if (t && F.t < SIGHT.calm || dist(F.player, e) > pastOf(F, t)) return false;
  const a = turn(yawTo(F.player, e) - F.look), d = dist(F.player, e), deep = d * Math.cos(a);
  return deep > SIGHT.behind && Math.abs(d * Math.sin(a)) < .4 + half * (SIGHT.back + deep);
}
export function into(F, e, keep) {
  if (framed(F, e, SIGHT.half * .8)) return null; const a = turn(yawTo(F.player, e) - F.look), side = a < 0 ? -1 : 1;
  return spot(F.player, F.look + side * SIGHT.side, clamp(Math.min(keep, dist(F.player, e) + .5, pastOf(F, F.target?.hp > 0 && F.target !== e ? F.target : null) - .4), 2.2, SIGHT.keep));
}
