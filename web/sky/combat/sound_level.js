// One desk for every sound of a fight: blows, what the animals say before they strike, what you do yourself, and spells. Each has its
// own slider, so a warning is never drowned by your own sword; one limiter behind them keeps the whole under the ceiling; and no more
// than MOST voices sound at once: the least important one gives way, softly (a sound cut off at once clicks).
// Measured with K-weighting over a tenth of a second (LUFS), see tests/sky/realtime-hit-feel.test.mjs for the order they must keep.
export const LEVEL = { hit: .62, warn: 2.8, you: 2.2, small: .8, giant: .8, great: 1.05 }; // giant: his own voice and feet · great: your ultimate (sound_above.js)
export const WHOLE = .7; // all of it, against the music and the rest of the game
export const MOST = 20;
export const RANK = { small: 0, giant: 1, you: 1, hit: 2, great: 2.5, warn: 3 };
const desks = new WeakMap(); // one for each way out: yours, and one for each friend you hear (echo/mates_sound.js). With one for all, you and a friend took it from each other at every sound: a new limiter each time, 300 in a minute, and the sound took a third of a core
export function fade(c, s, g) {
  try { if (g?.gain?.setTargetAtTime && c) { g.gain.cancelScheduledValues?.(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .006); s.stop(c.currentTime + .035); } else s.stop(); } catch { /* over already */ }
}
export function desk(tap) {
  const c = tap.ctx, way = tap.sfx || c; let d = desks.get(way); if (d && d.ctx === c) return d;
  const sum = c.createGain(), end = c.createGain(), voices = []; end.gain.value = WHOLE; end.connect(tap.sfx); d = { ctx: c, voices };
  if (c.createDynamicsCompressor) { const k = c.createDynamicsCompressor(); k.threshold.value = -11; k.ratio.value = 8; k.attack.value = .002; k.release.value = .12; k.knee.value = 8; sum.connect(k); k.connect(end); } else sum.connect(end);
  for (const k in LEVEL) { const g = c.createGain(); g.gain.value = LEVEL[k]; g.connect(sum); d[k] = g; }
  // Room for one more? kind: which slider. Returns false when everything that sounds now matters more.
  d.claim = (kind, vol, s, g, at, end) => {
    const now = c.currentTime; for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= now) voices.splice(i, 1);
    if (voices.length >= MOST) {
      let k = 0; for (let i = 1; i < voices.length; i++) { const a = voices[i], b = voices[k]; if (a.rank < b.rank || a.rank === b.rank && a.vol < b.vol) k = i; }
      const low = voices[k]; if (low.rank > RANK[kind] || low.rank === RANK[kind] && low.vol >= vol) return false; fade(c, low.s, low.g); voices.splice(k, 1);
    }
    voices.push({ rank: RANK[kind], vol, s, g, end }); return true;
  };
  d.drop = s => { const i = voices.findIndex(v => v.s === s); if (i >= 0) voices.splice(i, 1); };
  desks.set(way, d); return d;
}
