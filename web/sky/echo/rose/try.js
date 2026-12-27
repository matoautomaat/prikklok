// WOLKENTUIN, the Hundred-Year Night: begin at one moment of it. Only for play.html, the page without a server; staff play through another page.
//   play.html?place=haunt&rose=...   midnight: she sleeps   carry: on the way with her, the night creature is there   moss: it is beaten   house: the candles   dream: the climb   boss: at the top   chair: the Uninvited is beaten
//   film3 | film1 | film2 | films: only the film(s), at once   awake: the day of the forest   dusk: its last 90 seconds   gone: the day is over
import { STEP, ALL, DAY } from '../rules/rose.js';
import { PLACES as Q } from './places.js';
const M = 60_000, day = (t, left) => ({ n: 1, base: t + left - DAY, until: t + left }), S = t => ({
  midnight: {}, carry: { s: STEP.carry, t0: t }, moss: { s: STEP.carry, m: 1, t0: t }, house: { s: STEP.candles, t0: t - M }, dream: { s: STEP.dream, c: ALL, t0: t - 5 * M, d0: t }, boss: { s: STEP.boss, c: ALL, t0: t - 9 * M, d0: t - 4 * M }, chair: { s: STEP.chair, c: ALL, t0: t - 9 * M, d0: t - 4 * M },
  film3: day(t, DAY - M), film1: day(t, DAY - M), film2: day(t, DAY - M), films: day(t, DAY - M), awake: day(t, DAY - M), dusk: day(t, 1.5 * M), gone: { n: 1 },
});
const WHERE = { midnight: [Q.sleep, 5], carry: [Q.sleep, 3], moss: [Q.moss, 3], house: [Q.bed, 2.5], dream: [Q.bed, 2], boss: [Q.arena, 12], chair: [Q.bed, 2.5] }, nap = ms => new Promise(r => setTimeout(r, ms));
export async function begin(id, what) { // before the game opens; true = the saved world is ready
  const KEY = 'echo.world.' + id, rose = S(Date.now())[what]; if (!rose) return true; let w = null; try { w = JSON.parse(localStorage.getItem(KEY)); } catch { /* none yet */ }
  if (!w?.players?.[id]) return false; Object.assign(w.players[id].tales ??= {}, { rose, thorn: 3 }); localStorage.setItem(KEY, JSON.stringify(w)); localStorage.removeItem('echo.state.' + id); return true;
}
export async function first(g) { await g.debug.store.do('start', { species: 'porsela' }).catch(() => {}); location.reload(); } // nobody played here yet: a first animal, and once again
export async function after(g, what, stay) { // the game is open: you stand where it happens, and a film begins by itself
  const d = g.debug; let R = null; while (!(R = d.parts.rose?.conductor)) await nap(100); R.jump = k => { const u = new URL(location.href); u.searchParams.delete('fresh'); u.searchParams.set('rose', k); location.replace(u); };
  if (what === 'boss') while (!R.parts.dream) await nap(50); // there is a floor
  const [q, dz] = WHERE[what] ?? [Q.meadow, 4]; if (!stay) d.set(q.x, (q.y || R.K.ground(q.x, q.z)) + .05, q.z + dz, Math.PI); if (what.startsWith('film')) R.show(what === 'films' ? 'all' : what);
}
