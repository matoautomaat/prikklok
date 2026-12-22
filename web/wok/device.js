// WOK WARS: what the game does when a device cannot keep up.

// Keeps the race smooth. Too slow for a while: fewer pixels, and if that is not
// enough the simpler picture. Smooth for a long time: a step sharper again.
// sharp(v) draws at that part of the full resolution, lower() returns whether
// there was a simpler picture left.
const SHARP = [1, 0.87, 0.74, 0.6];
export function createPace({ sharp, lower }) {
  let i, slow, n, bad, good, top, first, up, stop;
  const go = k => { i = Math.min(SHARP.length - 1, k); sharp(SHARP[i]); }, clear = () => { slow = n = 0; };
  const reset = () => { clear(); bad = good = top = first = 0; up = stop = false; go(0); };
  function frame(dt) {
    slow += Math.min(dt, 0.05); n++; // one hiccup says nothing
    if (n < 20 || slow < 1.2) return;
    const f = slow / n; clear(); if (stop) return;
    if (f <= 0.021) {
      bad = first = 0; up = false;
      if (i > top && f < 0.0178 && ++good >= 12) { good = 0; up = true; go(i - 1); }
      return;
    }
    good = 0;
    if (up) { up = false; top = i + 1; go(i + 1); return; } // that was one too many
    if (++bad < 2) return;
    bad = 0; first ||= f;
    if (i < SHARP.length - 1) { go(i + (f > 0.03 ? 2 : 1)); return; }
    if (f > first * 0.93 && f > 0.0315 && f < 0.035) { stop = true; go(0); return; } // fewer pixels changed nothing: the phone saves its battery at 30 pictures a second
    if (lower()) reset(); else stop = true;
  }
  reset();
  return { frame, clear, reset };
}
