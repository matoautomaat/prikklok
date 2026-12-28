// The ticket of a dish (rules/orders.js: 'cook'): a slow answer never costs the reward. The page waits three seconds for it; then you cook anyway, with a seed of the page, and the ticket is
// still welcome while you cook, asked again when the line was away, and once more when the dish stands there. The service plays the dish again with that seed: it stays the judge, one ticket pays once.
//   const T = createTickets({ send, nap, now })
//   T.made   how often you made each dish, from the service: how hard it is      T.calm(f)   f() as soon as no dish waits for its reward: a new ticket or leaving would end the old one
//   T.begin(dish)   -> Promise of { seed, level, ticket }, within WAIT      ticket: a number, or a slip that may still get one
//   T.bring({ id, ticket, log, seed, level })   -> Promise of the answer, or null: there is really no ticket, it was just for fun
import { RATE, levelOf } from '../rules/cook.js';
export const WAIT = 3000, AGAIN = 4000, LAST = 8000, TRIES = 12; // ms: before you cook anyway, between two questions, for the last one
const away = e => e?.code === 'network' || e?.code === 'slow';
export function createTickets({ send, nap = ms => new Promise(r => setTimeout(r, ms)), now = () => performance.now() }) {
  const due = new Set(); let made = {}, held = null; const calm = (f, me) => { const l = [...due].filter(p => p !== me?.due); return l.length ? Promise.allSettled(l).then(f) : f(); };
  function slip(dish) {
    const q = { dish, id: null, at: 0, seed: (Math.random() * 0x7fffffff) | 0, level: levelOf(made[dish] | 0), off: false, last: false, wake: () => {} }; let first; q.first = new Promise(r => { first = r; });
    q.got = (async () => { for (let n = 0; n < TRIES && !q.off; n++) {
      try { const k = (await calm(() => send('cook', { dish }), q))?.ticket; if (k) { q.id = k.id; q.at = now(); q.ticket = k; first(); return q; } } catch (e) { if (!away(e)) { first(); return null; } }
      first(); if (q.last) return null; await Promise.race([nap(AGAIN), new Promise(r => { q.wake = r; })]);
    } return null; })(); return q;
  }
  async function pay(a, dish) { const rid = 'dish-' + a.ticket + '-' + Math.random().toString(36).slice(2, 12); for (let n = 0; ; n++) try { const b = await send('bring', { ...a, rid }); if (dish) made[dish] = (made[dish] | 0) + 1; return b; } catch (e) { if (!away(e) || n >= 5) throw e; await nap(AGAIN); } } // the same number again: the same answer, never a second reward
  const wait = p => { due.add(p); const end = () => due.delete(p); p.then(end, end); return p; };
  return {
    calm, get made() { return made; }, set made(v) { made = v && typeof v === 'object' ? { ...v } : {}; },
    async begin(dish) { if (held) held.off = true; const q = held = slip(dish); await Promise.race([q.first, nap(WAIT)]); return q.id ? { seed: q.ticket.seed, level: q.ticket.level, ticket: q.id } : { seed: q.seed, level: q.level, ticket: q }; },
    bring({ id, ticket, log, seed, level }) {
      const for_ = id === undefined ? {} : { id }; if (!ticket) return Promise.resolve(null); if (typeof ticket !== 'object') return wait(pay({ ...for_, ticket, log }, held?.id === ticket ? held.dish : ''));
      const q = ticket; if (held === q) held = null; q.last = true; let go; const started = new Promise(r => { go = r; });
      q.due = wait((async () => { await started; const k = q.id ? q : await Promise.race([q.got, nap(LAST).then(() => null)]); if (!k) { q.off = true; return null; } const left = q.at + log[log.length - 2] * 1000 / RATE - now(); if (left > 0) await nap(left); /* the ticket came later than you began: the service takes no dish that was made faster than time goes */ return pay({ ...for_, ticket: q.id, log, seed, level }, q.dish); })()); q.wake(); go(); return q.due; // its own last question does not wait for itself
    },
  };
}
