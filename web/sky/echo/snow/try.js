// WOLKENTUIN, the snow quest: begin at one moment of it. Only for play.html, the page without a server (?snow=cage|key|pal|both|rise|day|melt|gone); staff play through another page.
//   cage: nothing done   key: the ice key in hand   pal: she waits at home, he hides   both: the two walk with you   rise: both wait at home   day: the palace stands   melt: it stands for 90 seconds more   gone: it went back to the sea, the ice screen stays
const M = 60_000, DAY = 86_400_000, S = t => ({
  cage: {}, key: { key: 1 }, pal: { e: 2, t0: t - 5 * M }, both: { e: 1, b: 1, el: 480, bl: 480, ea: t, ba: t, t0: t - 5 * M }, rise: { e: 2, b: 2, t0: t - 5 * M },
  day: { n: 1, e: 2, b: 2, t0: t - 60 * M, base: t - 30 * M, until: t + DAY - 30 * M }, melt: { n: 1, e: 2, b: 2, t0: t - DAY, base: t + 90_000 - DAY, until: t + 90_000 }, gone: { n: 1 },
});
export async function begin(id, what) { // before the game opens; true = the saved world is ready
  const KEY = 'echo.world.' + id, snow = S(Date.now())[what]; if (!snow) return true; let w = null; try { w = JSON.parse(localStorage.getItem(KEY)); } catch { /* none yet */ }
  if (!w?.players?.[id]) return false; (w.players[id].tales ??= {}).snow = snow; localStorage.setItem(KEY, JSON.stringify(w)); localStorage.removeItem('echo.state.' + id); return true;
}
export async function first(g) { await g.debug.store.do('start', { species: 'porsela' }).catch(() => {}); location.reload(); } // nobody played here yet: a first animal, and once again
