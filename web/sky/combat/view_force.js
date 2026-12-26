// A great spell that lands is seen, felt and heard for what it is (the owner, 26-12-2026: "they should feel more powerful"). In step with its class and with
// what it took: whom it strikes stands still longer, gives way further, the lens is pushed, the number is larger and the knock is deeper.
// Picture and sound only: the rules never read this, no button waits, and the two who touch stand still, never the game.
import { classOf } from '../echo/rules/spells.js';
const PART = { medium: .1, ultimate: .1, any: .35 }, GIANT = 5; // from this share of its life on; a giant has so many times as much
// -> 0: an ordinary blow · 1: a strong one · 2: an ultimate that counts
// Also when it holds on (braced: in the middle of its own blow): a giant is that half of the time, and a great spell is felt all the same.
export function greatOf(e) {
  if (e.type !== 'hit' || !e.skill || e.gift || e.tier !== 'spell' && e.tier !== 'heavy' || !(e.to?.max > 0)) return 0;
  const c = classOf(e.skill), part = e.amount / e.to.max * (e.to.boss ? GIANT : 1);
  return c === 'ultimate' && part >= PART.ultimate ? 2 : c === 'medium' && part >= PART.medium || part >= PART.any ? 1 : 0;
}
// The same words as WEIGH in view_impact.js.
export const GREAT = [null,
  { still: .13, amp: 1.4, cut: 0, push: .075, zoom: .022, bits: 13, buzz: 26 },
  { still: .18, amp: 1.75, cut: 0, push: .11, zoom: .05, bits: 20, buzz: [34, 28, 60] },
];
// How deep it sounds: [the low knock: loudness, speed], [the rumble under it: loudness, speed]. Once for all who are struck together.
export const DEEP = [null, [[.8, .8], null], [[.95, .64], [1.1, .85]]], TOGETHER = .14;
