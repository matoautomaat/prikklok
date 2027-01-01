// THE BORDERS of a giant's three parts: how low one blow may bring it. An ordinary blow stops at the border of the part it is in, so each part begins whole.
// A GREAT SPELL goes on over that border (the owner, 1-1-2027: an ultimate felt weak "compared to how much you have to save up"): what you saved is never thrown away.
// Over the border it takes at most GREAT of the whole life in one use, so no part is skipped, and it stops before the next border: no giant falls in any part but its last.
// Never less than before: to the border of its own part it may always bring it. The new part begins as ever, as soon as the giant is done with its own blow;
// until then ordinary blows take nothing, as they did at the border itself. What the bear's claws and the mirrors do (40, 55) are blows of your own: they stop at the border.
//   node tests/sky/tools/ult-share.mjs   what each of them takes, with one saved and with three
import { Math } from './rt_exact.js';
import { isUltimate } from '../echo/rules/spells.js';
import { partsOf } from './rt_joints.js';
import { uncalled, HERD3 } from './rt_slagherd.js';
import { herded } from './rt_herd.js';
export const GREAT = .35, REST = .1, BEFORE = .08; // of its whole life: for one use of an ultimate that goes over a border · left at the least for the last part, or there would be none · so far past the moment of his call the bull may be brought, or his herd would stand in his last act
const use = F => F.hero.casts || 0, tookNow = (F, e) => (e.took && e.took.n === use(F) ? e.took.sum : 0); // what this use already took from it: F.hero.casts counts them
export function borderOf(F, e, skill = 0) {
  if (!e.boss || e.demon || !(e.phase < 3)) return 0;
  const [half, last] = partsOf(e), herd = uncalled(e) /* HIS HERD: it stops him in his second part until he has called */, now = Math.floor(e.max * Math.max(e.phase === 1 ? half : last, herd));
  if (!isUltimate(skill)) return now;
  const call = e.boss === 'ashyoke' && !e.summoned && e.life === undefined ? HERD3.at - BEFORE : 0, next = Math.max(Math.ceil(e.max * call), e.phase === 1 ? Math.floor(e.max * last) + 1 : Math.ceil(e.max * REST)), far = Math.ceil(e.hp + tookNow(F, e) - e.max * GREAT);
  return Math.min(now, Math.max(next, far));
}
export function overTook(F, e, skill, n) { if (!e.boss || e.demon || herded(e) /* greatTook did */ || !isUltimate(skill)) return; if (!e.took || e.took.n !== use(F)) e.took = { n: use(F), sum: 0 }; e.took.sum += n; }
