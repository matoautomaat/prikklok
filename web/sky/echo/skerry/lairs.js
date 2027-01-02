// TWO GIANTS ON ONE COAST: Skerrok at the shore and Sivarre in the Mirror Court. The service remembers ONE lair for every player, so asking for one forgets the other,
// as in Bellwater (echo/bellwater.js) and on the peak (echo/peak.js). No picture here: tests/echo/skerry-lairs.test.mjs.
//   const W = asker(store, clock)   W.heard(id) -> true: the service knows that you stand there     W.forget()
//   both(of, other) -> one lair that passes everything on. of(id): whose it is, other(id): the one that is forgotten when you ask for id
export const KEEPS = 1500, AGAIN = 4; // seconds: so long the service's word holds, and so long until it is asked once more
export function asker(store, clock) {
  let call = null;
  return {
    heard(id) {
      const q = call ||= { at: -1e9, ok: false, on: false }, n = clock(); if (q.ok && n - q.at < KEEPS || q.on || n - q.at < AGAIN) return q.ok;
      q.at = n; q.on = true; Promise.resolve(store?.do?.('lair', { id })).then(() => { q.ok = true; }, () => { q.ok = false; }).finally(() => { q.on = false; }); return q.ok; // q: an answer that comes late says nothing about a later question
    },
    forget() { call = null; },
  };
}
const ASKS = ['bowed', 'lend', 'lent', 'guest', 'body', 'awake', 'fresh', 'heard', 'notice', 'calm', 'take', 'back', 'won'];
export function both(of, other) {
  const B = { realtime: null, free: id => of(id).free?.(id), fell: id => of(id).fell?.(id) }; for (const k of ASKS) B[k] = (id, ...q) => { if (k === 'heard') other(id).forget(); return of(id)[k](id, ...q); }; return B;
}
