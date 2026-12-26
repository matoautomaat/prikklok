// Charges go with you from fight to fight. What is kept is USES per spell (1.5: one is ready, the next is half full), so another weapon or a faster
// charge never empties a ring. The service keeps them in your own row (echo/rules/hunt.js: carried, carry) and gets them from its own replay, never from the phone.
//   carryIn(stats, uses) -> points for a new fight, only of spells you carry that have been used before
//   carryOut(F) -> uses, of the spells of this fight
//   ahead(store) -> { id, v }: what the next fight begins with. While the end of the last fight is on its way it is what this phone counted itself.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { isSpell, needOf, storeOf } from '../echo/rules/spells.js';

const need = (st, id) => needOf(id, st.cdr, st.up?.[id]), store = (st, id) => storeOf(id, st.up?.[id]);
// MIRROR: how many seconds your three copies still have. Whoever loses, loses them too; and until when that is, ms in the time of the world (0: they are not there).
export const staying = F => { const m = F.hero.mirror; return m && F.result !== 'lose' && m.all.some(q => !q.gone) ? Math.max(0, m.pool.until - F.t) : 0; };
export const leftOf = F => { const s = staying(F); return s > 0 ? Math.round(F.at + (F.t + s) * 1000) : 0; };
// Beside the charges stands `mirror`: that moment. -> seconds, for a fight that begins at `at`
export const mirrorIn = (uses, at) => { const until = uses?.mirror; return Number.isFinite(until) && Number.isFinite(at) ? Math.max(0, (until - at) / 1000) : 0; };
export function carryIn(stats, uses) {
  const out = {};
  for (const id of stats.skills) { const n = uses?.[id]; if (isSpell(id) && Number.isFinite(n)) out[id] = Math.min(store(stats, id), Math.max(0, n)) * need(stats, id); }
  return out;
}
export function carryOut(F) {
  const out = {}, st = F.stats;
  for (const id of st.skills) if (isSpell(id)) out[id] = Math.min(store(st, id), Math.round((F.hero.charge[id] || 0) / need(st, id) * 10000) / 10000);
  if (Number.isFinite(F.at) && st.skills.includes(55)) out.mirror = leftOf(F);
  return out;
}
// ---- the phone only
const NONE = { id: '', at: 0, v: {} }, waiting = new WeakMap(), root = box => box.base || box; // store -> the ends that are on their way, oldest first. base: the endless rooms wrap the store
export function ahead(box, ticket = null) {
  const l = waiting.get(root(box)); if (l?.length) return l[l.length - 1];
  const mine = box.state?.charge || NONE; return ticket && ticket.at > mine.at ? ticket : mine; // another phone of yours fought since
}
export function sent(box, answer, id, from, v) {
  const l = waiting.get(root(box)) || [], q = { id, at: 0, v: { ...from.v, ...v } }, off = () => { const i = l.indexOf(q); if (i >= 0) l.splice(i, 1); };
  l.push(q); waiting.set(root(box), l); answer.then(off, off);
}
