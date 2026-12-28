// TOGETHER: who beats it beats it for everybody. The part of the page: which animal of your fight has a friend just beaten, and with which ticket (rt_shared.js lets it fall, echo/rules/shared.js looks whether it is true).
//   const T = createTogether({ friends })
//   T.look(duel, F)        once a step: gives the fight what a friend beat (duel.heard), so it falls in this very step
//   T.beside(duel, F)      you fell: { id: ticket } of the friends who still fight what you struck. Do they win, then you do too
//   T.refused(ids)         the service did not find his win: what comes from his page no longer lets anything fall for you, until you open the game again
//   settled(store, hunt, answer, wait)   the service waits for his fight: asks again until it knows. Is the page closed meanwhile, then the service settles it by itself the next time you play
export const ASK = [600, 900, 1200, 2000, 3000, 5000, 8000, 12000, 15000], LONG = 600000; // ms between two questions, then every last one; so long this page asks
// Only who has a ticket: what an animal calls up in the fight itself (sparks, slag) is nobody's win
const counts = (duel, F, e) => e.id === 'echo' || (duel.open ? duel.open.animals.some(a => a.id === e.id) : e === F.primary);
export function createTogether({ friends }) {
  const wrong = new Set(), from = new Map(), waiting = new Set(); // friends whose win was not true; animal -> friend
  const parts = e => { const O = friends(); if (!O) return []; return e.boss && O.pack.of(e.id).length ? O.pack.of(e.id) : O.along.of(O.along.key(e)); };
  return {
    look(duel, F) {
      if (!duel?.heard || !F || F.result || F.finale) return; F.enemies.forEach((e, i) => { if (!(e.hp > 0) || i > 15 || !counts(duel, F, e)) return; const q = parts(e).find(q => q.done && q.hunt && !wrong.has(q.who)); if (q) { from.set(e.id, q.who); duel.heard(i, e.id, q.hunt); } });
    },
    beside(duel, F) { const out = {}; for (const e of F?.enemies || []) if (e.hp > 0 && e.id !== 'echo' && duel.struck?.size && counts(duel, F, e)) { const q = parts(e).find(q => q.hunt && !wrong.has(q.who)); if (q) { from.set(e.id, q.who); out[e.id] = q.hunt; } } if (!Object.keys(out).length) return null; waiting.add(out); if (waiting.size > 12) waiting.delete(waiting.values().next().value); return out; },
    late(id, hunt) { for (const o of waiting) if (o[id] && hunt) o[id] = hunt; }, // WATCH: this is the ticket it fell with in the end
    forget(id) { for (const o of waiting) if (o[id]) waiting.delete(o); },
    refused(ids) { for (const id of ids) if (from.has(id)) wrong.add(from.get(id)); },
  };
}
// more(): what to say with it, when that has changed since: { together } with the new ticket of a friend who fell too and came back (WATCH)
export async function settled(store, hunt, a, nap = ms => new Promise(ok => setTimeout(ok, ms)), more = null) {
  const slow = async ms => { const was = JSON.stringify(more()); for (let t = 0; t < ms && JSON.stringify(more()) === was; t += 500) await nap(Math.min(500, ms - t)); };
  for (let n = 0, t = 0; a?.wait; n++) { const ms = ASK[Math.min(n, ASK.length - 1)]; if (t > LONG) throw Object.assign(new Error('kept'), { code: 'kept' }); await (more ? slow(ms) : nap(ms)); t += ms; try { a = await store.do('huntEnd', { hunt, ask: true, ...more?.() }); } catch (e) { if (e?.code !== 'network' && e?.code !== 'slow') throw e; } }
  return a;
}
