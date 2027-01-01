// WOLKENTUIN, the Hundred-Year Night: the short sounds of the quest, all in one file (assets/rose/quest.mp3; the table: sound_table.js).
//   const S = createSounds(K)   S.load() as soon as the quest is near
//   S.play(name, { vol, pan, dist, rate, late })   chime tower tick tock snap candle puff laugh giggle drop crown splash needle bud murmur spin        -> true if it was heard. dist: metres
//   S.hold(name, vol, { pan, dist, rate })         a sound that lasts: 'spin' (the thread) or 'murmur' (the ghosts). Call it every picture; when nobody calls, it stops
//   S.thirteen({ dist, step })                      all clocks strike thirteen -> { times, long, stop() }: times = seconds of every stroke of the great clock, to let the hands jump with it
import { AT } from './sound_table.js';
import { createFiles, tapOf } from './files.js';
export { AT };
export const STROKE = 1.8, TIMES = Array.from({ length: 13 }, (_, i) => +(i * STROKE).toFixed(2)), LOST = .35; // thirteen strokes of the great clock; a sound that comes later than this is left out
export const heard = (dist = 0) => 1 / (1 + (Math.max(0, dist) / 7) ** 1.5);
export function createSounds(K = {}, o = {}) {
  const clock = o.clock || (() => performance.now() / 1000), F = createFiles({ quest: 32000 }, { K, keep: 120, ...o, clock }), held = {}, all = new Set();
  function voice(A, b, name, { vol = 1, pan = 0, dist = 0, rate = 1, late = 0, loop = false } = {}) {
    const { ctx } = A, [from, long] = AT[name], t = ctx.currentTime + late, src = ctx.createBufferSource(), amp = ctx.createGain(), side = ctx.createStereoPanner?.() || null, g = vol * heard(dist);
    src.buffer = b; src.playbackRate.value = rate; if (loop) { src.loop = true; src.loopStart = from; src.loopEnd = from + long; } amp.gain.value = loop ? 0 : g; src.connect(amp); if (side) { side.pan.value = Math.max(-1, Math.min(1, pan)); amp.connect(side); } const end = side || amp; end.connect(A.sfx);
    const v = { src, amp, side, ctx, stop(fade = .15) { all.delete(v); try { const q = ctx.currentTime; amp.gain.cancelScheduledValues(q); amp.gain.setTargetAtTime(0, q, fade / 3); src.stop(q + fade); } catch { /* it ended */ } } };
    src.onended = () => { all.delete(v); v.over = true; src.disconnect(); amp.disconnect(); side?.disconnect(); }; if (loop) src.start(t, from); else src.start(t, from, long); all.add(v); return v;
  }
  const ready = () => { const A = tapOf(K); return A && A.ctx.state === 'running' ? A : null; };
  function play(name, p) {
    if (!AT[name]) return false; const A = ready(); if (!A) return false; const b = F.need('quest'); if (b) { voice(A, b, name, p); return true; }
    const t = clock(); F.load('quest').then(ok => { const A = ready(); if (ok && A && clock() - t < LOST) voice(A, F.need('quest'), name, p); }); return false;
  }
  function hold(name, vol = 1, p = {}) {
    if (!AT[name]) return; const h = held[name], A = ready(), g = vol * heard(p.dist); if (!A || g < .004) { if (h) { h.stop(.4); delete held[name]; } return; } if (h && (h.over || h.ctx !== A.ctx)) delete held[name];
    const b = F.need('quest'); if (!b) return; const v = held[name] ||= voice(A, b, name, { ...p, vol: 1, dist: 0, loop: name === 'spin' }), t = A.ctx.currentTime; v.seen = clock(); v.amp.gain.setTargetAtTime(g, t, .12); v.src.playbackRate.setTargetAtTime?.(p.rate || 1, t, .1); if (v.side) v.side.pan.setTargetAtTime?.(p.pan || 0, t, .1);
  }
  const watch = setInterval(() => { for (const n in held) if (clock() - held[n].seen > .4) { held[n].stop(.4); delete held[n]; } if (all.size) F.use('quest'); else F.tidy(); }, 250); watch?.unref?.();
  return {
    load: () => F.load('quest'), get ready() { return F.has('quest'); }, play, hold,
    thirteen({ dist = 0, vol = 1, step = STROKE } = {}) { const TIMES = Array.from({ length: 13 }, (_, i) => +(i * step).toFixed(2)); // step: seconds between two strokes
      // the great clock, and two small ones in the house that are never quite together with it
      const l = [], out = { times: TIMES, long: TIMES[12] + 4.2, stop(f = .3) { gone = true; for (const v of l) v.stop(f); } }; let gone = false; const t0 = clock();
      F.load('quest').then(ok => { const A = ready(), b = ok && F.need('quest'), past = clock() - t0; if (gone || !A || !b) return; for (const [i, t] of TIMES.entries()) { const q = t - past; if (q < 0 && past > .1) continue; const late = Math.max(0, q); l.push(voice(A, b, 'tower', { vol: .9 * vol, dist, late, rate: i === 12 ? .84 : 1 })); l.push(voice(A, b, 'chime', { vol: .30 * vol, dist, late: late + .17 + .02 * (i % 3), rate: .62, pan: -.5 })); if (i % 2 === 0 || i === 12) l.push(voice(A, b, 'chime', { vol: .16 * vol, dist, late: late + .55, rate: .93, pan: .55 })); } }); return out; // the thirteenth is lower: it should not be there
    },
    dispose() { clearInterval(watch); for (const v of [...all]) v.stop(.1); F.dispose(); },
  };
}
