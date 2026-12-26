// SMALL GAMES: a few soft plucked notes, made on the spot and played through the volume of the game. Every game can also be read without them.
export function createNotes(X) {
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  function pluck(f, vol = 0.2, long = 0.5, type = 'sine') { try { const T = X.audio?.tap; if (!T?.ctx) return; const { ctx } = T, t = ctx.currentTime, g = ctx.createGain(), o = ctx.createOscillator(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * (T.loud ?? 1) + 0.0002, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g); g.connect(T.sfx); o.start(t); o.stop(t + long + 0.02); } catch { /* no sound is no reason to stop */ } }
  return { note: (i, vol, long) => pluck(392 * 2 ** (SCALE[((i % 10) + 10) % 10] / 12), vol, long), low: (vol = 0.2) => pluck(130, vol, 0.22, 'triangle'), tick: () => pluck(880, 0.06, 0.09), win() { [0, 2, 4, 5].forEach((n, k) => setTimeout(() => this.note(n + 1, 0.2, 0.7), k * 110)); } };
}
