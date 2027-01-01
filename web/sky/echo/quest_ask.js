// WOLKENTUIN: what somebody of a story asks you, before the line under the map. Out of her cage the princess asks to be taken home by the sea; the singing stones come after that.
// The story itself allows both orders, and so does this: only which step is NOW changes, nothing of what is done. Page only: the steps and the saved story are rules/quests.js and rules/snow.js.
//   questAt(q, c) -> as questAt of rules/quests.js
import { questAt as plainly } from './rules/quests.js';
export const TAKE = ['Take the princess home to the sea', '送公主回海边的家'];

export function questAt(q, c) {
  const v = plainly(q, c), s = c.s.tales?.snow; if (!v || q.id !== 'snow' || v.all || s?.e !== 1) return v; // only while she walks with you
  const n = v.steps.findIndex(o => o.id === 'home'), o = q.steps[n]; if (!(s.b > 0) && v.n !== n && v.steps[v.n]?.id !== 'pal') return v;
  return { ...v, n, steps: v.steps.map((p, i) => (i === n ? { ...p, text: TAKE, sub: o.sub?.(c) ?? null, now: true } : { ...p, sub: null, now: false })) };
}
