// BOARD GAMES: the computer thinks on a thread of its own, so the picture never waits for it. This file is both: who asks, and who thinks.
//   const T = createThinker()     await T.ask(game, S, seat, level, seed) -> a move      T.stop()
const load = { chess: () => import('../rules/chess.js'), four: () => import('../rules/four.js'), cards: () => import('../rules/cards.js'), moon: () => import('../rules/moon.js') };
if (typeof document === 'undefined' && typeof postMessage === 'function' && typeof onmessage !== 'undefined') onmessage = async ({ data: { id, g, S, seat, lv, seed } }) => { try { postMessage({ id, m: (await load[g]()).bot(S, seat, lv, seed) }); } catch (e) { postMessage({ id, bad: String(e?.message || e) }); } };
export function createThinker() {
  let w = null, n = 0; const wait = new Map(), here = async q => (await load[q.g]()).bot(q.S, q.seat, Math.min(q.lv, 1), q.seed) /* in the picture's own time: never the long thinking of strong, or the picture stands still; such a game brings no experience */, drop = () => { w?.terminate(); w = false; for (const q of wait.values()) here(q.q).then(q.ok, q.no); wait.clear(); }; // no thread: then here
  try { w = new Worker(import.meta.url, { type: 'module', name: 'board-games' }); w.onmessage = ({ data: { id, m, bad } }) => { const q = wait.get(id); if (!q) return; wait.delete(id); if (bad) here(q.q).then(q.ok, q.no); else q.ok(m); }; w.onerror = drop; } catch { w = false; }
  return { ask: (g, S, seat, lv, seed) => { const q = { id: ++n, g, S, seat, lv, seed }; if (!w) return here(q); return new Promise((ok, no) => { wait.set(q.id, { ok, no, q }); w.postMessage(q); }); }, stop() { w && w.terminate(); w = false; wait.clear(); } };
}
