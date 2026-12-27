// WOLKENTUIN, the Hundred-Year Night: the sound of the day the forest is awake: Elowen's waltz, very quiet (a loop of 90 s), and four real recordings: birds at dawn, water, wind, bees.
//   const D = createDay(K)
//   D.update({ awake, pond, flowers, evening, music })   call it every picture; when nobody calls it, it grows silent by itself and leaves the memory
//      awake 0..1 how awake the land is (0: nothing is fetched)   pond metres to the water   flowers metres to the nearest flowers with bees   evening 0..1 the last ten minutes: the birds go to sleep   music false: only the forest (in a film, in the house 0.3 is fine too)
//   D.dispose()        The music of the land has to be silent then: K.audio.hush(true, 'rose')
import { createFiles, tapOf } from './files.js';
export const PAD = .25, LONG = { day: 90, birds: 34, stream: 14, wind: 22, bees: 12 }, QUIET = .6; // every file has this much of its own end before it and of its beginning after it
const { max, min } = Math, near = (m, r) => (m >= r || !(m >= 0) ? 0 : (1 - m / r) ** 1.6);
export function levels({ awake = 0, pond = Infinity, flowers = Infinity, evening = 0, music = true } = {}) { // how loud each one is
  const a = max(0, min(1, awake)), e = max(0, min(1, evening)), m = music === true ? 1 : max(0, +music || 0); return { day: a * a * m * (1 - .35 * e) * .8, birds: a * (1 - .8 * e) * .75, stream: a * near(pond, 26) * .9, wind: a * (.35 + .15 * e), bees: a * (1 - e) * near(flowers, 9) * .7 };
}
export function createDay(K = {}, o = {}) {
  const clock = o.clock || (() => performance.now() / 1000), F = createFiles({ day: 32000, birds: 32000, stream: 32000, wind: 24000, bees: 22050 }, { K, ...o, clock }), on = {}; let seen = -9;
  function off(n, fade = 1.2) { const v = on[n]; if (!v) return; delete on[n]; try { const t = v.ctx.currentTime; v.amp.gain.cancelScheduledValues(t); v.amp.gain.setTargetAtTime(0, t, fade / 4); v.src.onended = () => { v.src.disconnect(); v.amp.disconnect(); }; v.src.stop(t + fade); } catch { /* the sound card is gone */ } }
  function set(n, g, A) {
    if (g < .004) { off(n); return; } const v = on[n]; if (v && v.ctx !== A.ctx) off(n, .05); const { ctx } = A, t = ctx.currentTime;
    if (!on[n]) { const b = F.need(n); if (!b) return; const src = ctx.createBufferSource(), amp = ctx.createGain(); src.buffer = b; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + LONG[n]; amp.gain.value = 0; src.connect(amp); amp.connect(n === 'day' ? A.mus : A.sfx); src.start(t, PAD + (n === 'day' ? 0 : Math.random() * LONG[n])); on[n] = { src, amp, ctx, g: 0 }; }
    F.use(n); if (Math.abs(on[n].g - g) > .003) { on[n].g = g; on[n].amp.gain.setTargetAtTime(g, t, n === 'day' ? 1.4 : .5); }
  }
  const watch = setInterval(() => { if (clock() - seen > QUIET) { for (const n in on) off(n); F.tidy(); } }, 500); watch?.unref?.();
  return {
    update(p) { seen = clock(); const A = tapOf(K); if (!A || A.ctx.state !== 'running') { for (const n in on) off(n, .05); return; } const l = levels(p), low = A.sfx ? 1 : 0; for (const n in l) set(n, n === 'day' && A.music === 0 ? 0 : n !== 'day' && !low ? 0 : l[n], A); },
    get playing() { return Object.keys(on); }, dispose() { clearInterval(watch); for (const n in on) off(n, .2); F.dispose(); },
  };
}
