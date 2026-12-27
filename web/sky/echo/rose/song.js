// WOLKENTUIN, the Hundred-Year Night: 《林子醒了》 "The Forest Awakes", the song Elowen sings under the film in which the forest wakes, and the clock of that film: film.T = song.T (her words and her mouth: words.js).
//   const S = createSong(K)   await S.load() -> is the music there?   S.play({ from })   S.stop(fade)   S.T   S.running   S.free()   S.dispose()
// The drop (9.30), the water, the wind and the first birds are in the same file: the film calls no sound of its own. Made by art/sky/music/rose_song.py.
// No sound card, sound off, file not there: T runs on the clock of the machine. T never goes back.
import { END as SONG_END } from './cues.js';
import { createFiles, tapOf } from './files.js';
export const PAD = .2, LOUD = .8, TAIL = 2.4; // the file begins this much before T = 0; how loud; how long it rings on
const { min, max, abs } = Math;
export function createSong(K = {}, o = {}) {
  const clock = o.clock || (() => performance.now() / 1000), file = o.file || 'song', END = o.end || SONG_END, F = createFiles({ [file]: 32000 }, { K, ...o, clock }); let base = null, last = 0, src = null, amp = null, sctx = null, s0 = 0, from0 = 0;
  const wall = () => (base === null ? last : clock() - base);
  function cut(fade = .1) { if (!src) return; const s = src, g = amp; src = amp = null; try { const t = sctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 3); s.onended = () => { s.disconnect(); g.disconnect(); }; s.stop(t + fade); } catch { /* the sound card is gone */ } }
  function sound(A) { // the file at the place where we are now
    const T = max(last, wall()) + .04, b = F.need(file); if (T >= END || !b) return; const { ctx } = A, t = ctx.currentTime + .04; src = ctx.createBufferSource(); amp = ctx.createGain(); src.buffer = b; src.connect(amp); amp.connect(A.mus); amp.gain.setValueAtTime(T < .2 ? LOUD : 0, t); if (T >= .2) amp.gain.linearRampToValueAtTime(LOUD, t + .12); src.start(t, T + PAD); sctx = ctx; s0 = t; from0 = T;
  }
  function read() {
    if (base === null) return last; F.use(file); const A = tapOf(K), on = !!A && A.ctx.state === 'running' && A.music !== 0;
    if (src && (!on || A.ctx !== sctx)) cut(.05); if (!src && on) sound(A);
    let T = wall(); if (src && sctx.currentTime >= s0) { const a = from0 + sctx.currentTime - s0; if (abs(a - T) > .25) { if (a < T) { cut(.05); sound(A); } } else { T = a; base = clock() - T; } } // the sound leads; if it hung it joins again where the film is
    last = min(END, max(last, T)); if (last >= END) { base = null; src = amp = null; } return last; // at the end the last tone rings on by itself
  }
  const keep = setInterval(() => { if (base === null) F.tidy(); }, 5000); keep?.unref?.();
  return {
    load: () => F.load(file), get ready() { return F.has(file); }, get T() { return read(); }, get running() { read(); return base !== null; }, get sounding() { return !!src; },
    play({ from = 0 } = {}) { cut(.05); last = max(0, min(END, from)); base = clock() - last; read(); }, stop(fade = .6) { if (base !== null) read(); base = null; cut(fade); }, free() { if (base === null) F.free(file); },
    dispose() { base = null; cut(.05); clearInterval(keep); F.dispose(); },
  };
}
