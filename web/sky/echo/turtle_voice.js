// WOLKENTUIN, the lands: the deep call of a great lion turtle. Made here on the spot, no file: a chest that hums, two hollow throats and some breath.
//   const V = createTurtleVoice(() => audio); V.call({ size, far })      size 1 = the one you stand on, 2 = the one under the isles; far: another one answers, softly
// It goes where the other sounds of the place go (audio.tap), so the sound switch and the volume work on it. While nothing may sound it does nothing.
export const CALL = { long: 6.2, every: [230, 420], first: [50, 130], answer: [7, 11] }; // seconds: how long it lasts, how often, how soon the first, and when another answers

// how high the voice is at u (0..1 of the call) in hertz, and how loud: up, a long hold with a slow beat, and down like a sigh
export function tone(u, size = 1) { const up = Math.min(1, u / 0.22), down = Math.max(0, (u - 0.62) / 0.38); return { f: (58 + 20 * up * up * (3 - 2 * up) - 32 * down * down) / Math.sqrt(size), g: Math.min(1, u / 0.16) ** 1.5 * (1 - down) ** 1.4 * (0.86 + 0.14 * Math.cos(u * 34)) }; }

export function createTurtleVoice(audio) {
  let last = -1e9, breath = null;
  function call({ size = 1, far = false } = {}) {
    const tap = audio()?.tap; if (!tap) return false; const { ctx } = tap, t = ctx.currentTime + 0.03; if (t - last < 4) return false; last = t;
    const long = CALL.long * (far ? 0.9 : 1), n = 48, F = new Float32Array(n), G = new Float32Array(n), k = far ? 1.32 : 1, loud = far ? 0.05 : 0.20; for (let i = 0; i < n; i++) { const q = tone(i / (n - 1), size); F[i] = q.f * k; G[i] = q.g * loud; }
    const out = ctx.createGain(), end = ctx.createBiquadFilter(), all = [out, end]; out.gain.setValueAtTime(0, t); out.gain.setValueCurveAtTime(G, t, long); end.type = 'lowpass'; end.frequency.value = far ? 330 : 900; out.connect(end); end.connect(tap.sfx); if (tap.wet) { const w = ctx.createGain(); w.gain.value = far ? 0.9 : 0.5; end.connect(w); w.connect(tap.wet); all.push(w); }
    const throat = [[165, 3, 1.0], [310, 5, 0.8], [560, 6, 0.28]].map(([f, q, g]) => { const b = ctx.createBiquadFilter(), v = ctx.createGain(); b.type = 'bandpass'; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f * 1.12, t + long * 0.35); b.frequency.linearRampToValueAtTime(f * 0.72, t + long); b.Q.value = q; v.gain.value = g; b.connect(v); v.connect(out); all.push(b, v); return b; });
    let left = 0; const gone = () => { if (--left <= 0) for (const a of all) a.disconnect(); };
    for (const [m, d, g, type] of [[1, 0, 0.5, 'sawtooth'], [1, 7, 0.4, 'sawtooth'], [2, -5, 0.22, 'triangle'], [0.5, 0, 0.35, 'sine']]) { const s = ctx.createOscillator(), v = ctx.createGain(); s.type = type; s.detune.value = d; s.frequency.setValueCurveAtTime(F.map(f => f * m), t, long); v.gain.value = g; s.connect(v); if (type === 'sine') v.connect(out); else for (const b of throat) v.connect(b); s.start(t); s.stop(t + long); left++; s.onended = gone; all.push(v); }
    if (!breath || breath.sampleRate !== ctx.sampleRate) { breath = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = breath.getChannelData(0); let v = 0; for (let i = 0; i < a.length; i++) a[i] = v = v * 0.86 + (Math.random() * 2 - 1) * 0.14; }
    const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = breath; s.loop = true; v.gain.value = 0.55; s.connect(v); v.connect(throat[1]); v.connect(throat[2]); s.start(t); s.stop(t + long); left++; s.onended = gone; all.push(v); return true;
  }
  return { call };
}
