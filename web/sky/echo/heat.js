// WOLKENTUIN: is the phone WARM, or is there only much to do? Both make our script slow. So once a second the same small sum (under a millisecond): a phone that slows itself down takes longer for it, however busy the picture is.
//   const H = createHeat({ change })     change(on): cooler from now on, or not any more
//     from()     how long the sum took at its best earlier in this visit (0: not known), remember(v) keeps it: a new land on a phone that is warm already does not take warm for normal. warm: it was warm in the last land
//   H.beat(t, may)                       after every picture, t in seconds. may: a quiet moment, only then it goes back (never up and down in the middle of something)
//   H.on                                 is it warm      H.level     how much longer the sum takes than at the beginning, in hundredths: 100 the same, 0 not known yet
// Slow to believe it, slower to forget it: a minute of it before anything changes, two and a half before it goes back.
export const EVERY = 1, MANY = 30, HOT = 1.4, COLD = 1.15, SURE = 2, OVER = 5; // seconds between two; so many are one window; warm from; cold under; windows in a row before it is warm; before it is cold
export const been = { warm: false, best: {} }; // this visit, not on disk: was the phone warm in the last land (the next one is then built lighter, main.js: cool), and its best time, apart for saving and not saving
let keep = 1; export function sum() { let x = keep; for (let i = 0; i < 70000; i++) x = (x * 1.0000001 + i * .5) % 1000003; keep = x || 1; return x; }
// The middle half of a window: a cleaning of the memory or another program says nothing, and a clock that only knows whole milliseconds (Safari) evens out
export const middle = l => { const s = [...l].sort((a, b) => a - b), k = s.length >> 3, m = s.slice(k, s.length - 2 * k); return m.reduce((a, b) => a + b, 0) / m.length; };
export function createHeat({ change = () => {}, work = sum, clock = () => performance.now(), from = () => 0, remember = () => {}, warm = false } = {}) {
  let next = 0, on = warm, level = 0, base = 0, hot = 0, cold = 0, windows = 0; const l = [], last = [];
  return {
    get on() { return on; }, get level() { return Math.round(level * 100); },
    beat(t, may = true) {
      if (on && cold >= OVER && may) { on = been.warm = false; hot = cold = 0; change(false); }
      if (t < next) return; next = t + EVERY; const a = clock(); work(); l.push(clock() - a); if (l.length < MANY) return;
      const m = middle(l); l.length = 0; if (!windows++ || !(m > 0)) return; // the first: the phone still learns our script, and everything comes in
      last.push(m); if (last.length > 3) last.shift(); const old = from(); if (last.length < 3 && !old) return; const now = last.length < 3 ? old : (last[0] + last[1] + last[2]) / 3; base = old ? Math.min(old, now) : base ? Math.min(base, now) : now; remember(base); level = m / base; // the beginning, or better if it was better later, or in an earlier land
      hot = level > HOT ? hot + 1 : 0; cold = level < COLD ? cold + 1 : 0; if (!on && hot >= SURE) { on = been.warm = true; cold = 0; change(true); }
    },
  };
}
