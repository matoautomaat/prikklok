// WOLKENTUIN: a small honest meter. How does the game really run on this phone? It only counts what is drawn anyway, so it costs nothing.
//   const m = createMeter({ about })     about() -> { tier, step, calm, lean, w, h, dpr }: how it is drawn at this moment
//   m.frame(dt, what, calm)              every picture: seconds since the one before, what was going on ('camp', 'battle', 'film', 'book' ...)
//   m.loaded(seconds) m.lost(why)        the way in, and every time the game had to be built again
//   m.report()                           a plain object under 1 kB (for the server action `perf`), or null as long as there is nothing to tell
//   m.words() -> [pictures a second, MB fetched]
// What was counted stays when the game builds itself again: it is the same visit.
const zero = () => ({ n: 0, sum: 0, late: 0, long: 0, at: '', low: 0, sec: 0, inSec: 0, load: 0, lost: 0, fault: 0, slow: 0, calm: 0, work: 0 });
let T = zero();
let L = zero(); // where the last lap() stopped
export const forget = () => { T = zero(); L = zero(); };
const fetched = () => { let b = 0, n = 0; try { for (const e of performance.getEntriesByType('resource')) if (/\/(sky|vendor)\//.test(e.name)) { b += e.encodedBodySize || e.transferSize || 0; n++; } } catch { /* not told */ } return [b / 1e6, n]; };
export function createMeter({ about = () => ({}) } = {}) {
  const round = (v, k = 1) => Math.round(v * k) / k;
  return {
    frame(dt, what = '', calm = 0) {
      if (!(dt > 0) || dt >= 5) return; // longer: the page was away
      T.n++; T.sum += dt; if (calm) T.calm += dt; if (dt > (calm === 3 ? 0.1 : calm ? 0.051 : 0.034)) T.late++; if (dt > T.long) { T.long = dt; T.at = String(what).slice(0, 24); }
      T.sec += dt; T.inSec++; if (T.sec >= 1) { const f = T.inSec / T.sec; if (!calm && T.n > 60 && (!T.low || f < T.low)) T.low = f; T.sec = T.inSec = 0; }
    },
    work(ms) { if (ms >= 0 && ms < 5000) T.work += ms; }, // how long our own script took for that picture: a lot = the phone calculates too much, little and still slow = it draws too much
    loaded(s) { T.load = Math.max(T.load, s); }, lost(why) { if (why === 'lost') T.lost++; else if (why === 'fault') T.fault++; else if (why) T.slow++; },
    report() {
      if (T.n < 60) return null; const [mb, files] = fetched(), a = about();
      return { v: 1, fps: round(T.n / T.sum, 10), low: round(T.low, 10), late: round(T.late / T.n, 1000), long: Math.round(T.long * 1000), at: T.at, lost: T.lost, fault: T.fault, slow: T.slow, load: round(T.load, 10), mb: round(mb, 10), files, min: round(T.sum / 60, 10), calm: round(T.calm / T.sum, 100), js: round(T.work / T.n, 10), ...a };
    },
    // what happened since the last time, in numbers only: how smooth a fight is and how smooth walking is stand apart
    lap() { const r = this.report(), n = T.n - L.n, s = T.sum - L.sum; if (!r || n < 60) return null; const o = { fps: round(n / s, 10), late: round((T.late - L.late) / n, 1000), js: round((T.work - L.work) / n, 10), long: r.long, step: r.step, tier: r.tier, px: r.px, mode: r.mode, rate: r.rate, saves: r.saves, heat: r.heat, cool: r.cool, sec: Math.round(T.sum) }; L = { n: T.n, sum: T.sum, late: T.late, work: T.work }; T.long = 0; T.at = ''; return o; },
    words() { return [T.sum ? Math.round(T.n / T.sum) : 0, round(fetched()[0], 10)]; },
  };
}
