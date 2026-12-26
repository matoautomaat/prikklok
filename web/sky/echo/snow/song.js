// WOLKENTUIN, the snow quest: the song 《雪会认得我》 "The Snow Will Know Me" and its clock. The film has no other clock: film.T = song.T.
//   const S = createSong(K)   await S.load() -> is the song there?   S.play({ from })   S.stop(fade)   S.T   S.running   S.dispose()
//   S.far(m, what, T)         call it every picture while it should be heard, m metres away; it stops by itself when nobody calls. what:
//                             'cage' she hums (default)   'box' the music box in the hall, the tune of 我回来了 every 90 s   'friend' the song of somebody else, who is at T
//   S.free()                  the song leaves the memory (it does so by itself 30 s after it was last used; the packed file stays)
// No sound card, sound off, file not there: T runs on the clock of the machine and you notice nothing. T never goes back.
import { END } from './cues.js';
import { bytes } from '../../fetch.js';
const at = n => new URL(`../../assets/${n}.mp3`, import.meta.url).href, { min, max } = Math;
export const FILE = { song: at('snow_song'), hum: at('snow_hum'), pad: .2, rate: 32000 }; // pad: the file begins this much before T = 0
export const LOUD = .7, REACH = { cage: 55, box: 16, friend: 90 }, KEEP = 30, AGAIN = 30; // metres; seconds
export const HOOK = [[0, .2, 58], [.2, .3, 60], [.45, .5, 58], [1, .4, 60], [1.4, .25, 61], [1.65, 1.2, 63], [3.1, .25, 61], [3.35, .55, 63], [3.95, .75, 61], [4.75, 1.4, 56]]; // 我回来了，我的雪 as she sings it: [second, seconds, note]
export const BELL = [87, 92]; // the two notes of the little one, in the key of the song (A flat)
export const heardAt = (m, r) => (m >= r ? 0 : max(0, 1 - max(0, m - 3) / (r - 3)) ** 1.8);

export function createSong(K = {}, { get = bytes, clock = () => performance.now() / 1000, Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext } = {}) {
  const raw = {}, buf = {}, job = {}, used = {}, wait = {}; let dead = false, base = null, last = 0, src = null, amp = null, sctx = null, s0 = 0, from0 = 0, timer = 0;
  const tap = () => { try { const a = K.audio; return (typeof a === 'function' ? a() : a)?.tap || null; } catch { return null; } };
  async function file(n) { if (!raw[n]) try { raw[n] = await get(FILE[n], { more: { priority: 'low' } }); } catch (e) { if (dead) return null; await new Promise(ok => { timer = setTimeout(ok, AGAIN * 1000); }); if (dead) return null; raw[n] = await get(FILE[n], { more: { priority: 'low' } }); } return raw[n]; }
  function fetch_(n) { // unpacked at 32000 a second: all there is in it, and a third less memory
    used[n] = clock(); if (buf[n] || dead) return Promise.resolve(!!buf[n]); return job[n] ||= (async () => {
      try { const r = await file(n); if (dead || !r) return false; let b; try { b = await new Offline(1, 1, FILE.rate).decodeAudioData(r.slice(0)); } catch { const c = tap()?.ctx; if (!c) return false; b = await c.decodeAudioData(r.slice(0)); } if (dead) return false; buf[n] = b; used[n] = clock(); return true; }
      catch (e) { wait[n] = clock() + 60; console.warn('sky: no snow song', e?.message); return false; } finally { job[n] = null; }
    })();
  }
  const wall = () => (base === null ? last : clock() - base);
  function cut(fade = .1) { if (!src) return; const s = src, g = amp; src = amp = null; try { const t = sctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 3); s.onended = () => { s.disconnect(); g.disconnect(); }; s.stop(t + fade); } catch { /* the sound card is gone */ } }
  function sound(A) { // the file at the place where we are now
    const T = max(last, wall()) + .04; if (T >= END) return; const { ctx } = A, t = ctx.currentTime + .04; src = ctx.createBufferSource(); amp = ctx.createGain(); src.buffer = buf.song; src.connect(amp); amp.connect(A.mus); amp.gain.setValueAtTime(T < .2 ? LOUD : 0, t); if (T >= .2) amp.gain.linearRampToValueAtTime(LOUD, t + .12); src.start(t, T + FILE.pad); sctx = ctx; s0 = t; from0 = T; used.song = clock();
  }
  function read() {
    if (base === null) return last; const A = tap(), on = !!A && A.ctx.state === 'running' && A.music !== 0;
    if (src && (!on || A.ctx !== sctx)) cut(.05); if (!src && on && buf.song) sound(A);
    let T = wall(); if (src && sctx.currentTime >= s0) { const a = from0 + sctx.currentTime - s0; if (Math.abs(a - T) > .25) { if (a < T) { cut(.05); sound(A); } } else { T = a; base = clock() - T; } } // the sound leads; if it hung for a while it joins again where the film is
    last = min(END, max(last, T)); if (last >= END) { base = null; cut(.3); } return last;
  }
  // ---- heard from afar
  const F = { what: '', out: null, low: null, wet: null, ctx: null, next: 0, src: null, seen: 0, start: 0 };
  function quiet(fade = .4) { if (!F.out) return; const { out, low, wet, ctx, src: s } = F; F.out = F.src = null; F.what = ''; try { const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, fade / 3); s?.stop(t + fade + .1); } catch { /* gone */ } setTimeout(() => { for (const n of [out, low, wet]) n.disconnect(); }, fade * 1000 + 300); }
  function box(ctx, t) { for (const [a, l, m] of HOOK) for (const [r, g, d] of [[1, .16, 1.5], [3.9, .035, .35], [6.8, .012, .12]]) { const o = ctx.createOscillator(), v = ctx.createGain(), q = t + a * 1.12; o.frequency.value = 440 * 2 ** ((m + 24 - 69) / 12) * r; v.gain.setValueAtTime(0, q); v.gain.linearRampToValueAtTime(g, q + .003); v.gain.exponentialRampToValueAtTime(.0004, q + d + l * .5); o.connect(v); v.connect(F.low); o.start(q); o.stop(q + d + l * .5 + .05); o.onended = () => { o.disconnect(); v.disconnect(); }; } }
  function far(m, what = 'cage', T = 0) {
    const A = tap(), r = REACH[what] || 0, g = heardAt(m, r); F.seen = clock(); clearInterval(F.watch); F.watch = setInterval(() => { if (clock() - F.seen > .6) { clearInterval(F.watch); quiet(); tidy(); } }, 500); F.watch?.unref?.();
    const need = what === 'cage' ? 'hum' : what === 'friend' ? 'song' : ''; if (!A || base !== null || !(m < r) || what === 'friend' && !(T >= 0 && T < END - 1)) { quiet(); return 0; }
    if (need) { used[need] = clock(); if (!buf[need]) { if (!job[need] && !(wait[need] > clock())) fetch_(need); return 0; } }
    if (F.out && (F.what !== what || F.ctx !== A.ctx)) quiet(); const { ctx } = A, t = ctx.currentTime;
    if (!F.out) { F.what = what; F.ctx = ctx; F.out = ctx.createGain(); F.low = ctx.createBiquadFilter(); F.wet = ctx.createGain(); F.low.type = 'lowpass'; F.out.gain.value = 0; F.wet.gain.value = what === 'box' ? .35 : .5; F.low.connect(F.out); F.out.connect(what === 'friend' ? A.mus : A.sfx); F.out.connect(F.wet); if (A.wet) F.wet.connect(A.wet); F.next = t + (what === 'box' ? 2 : .3); F.src = null; }
    F.out.gain.setTargetAtTime(g * (what === 'friend' ? LOUD * .8 : what === 'cage' ? .55 : .8), t, .12); F.low.frequency.setTargetAtTime(max(900, 9000 * Math.exp(-m / 30)), t, .12);
    if (what === 'box') { if (t >= F.next) { box(ctx, t + .05); F.next = t + 90; } return g; }
    if (what === 'friend') { const run = F.src ? F.start + t : -9; if (!F.src || Math.abs(run - T) > .5) { try { F.src?.stop(); } catch { /* it ended */ } const s = F.src = ctx.createBufferSource(); s.buffer = buf.song; s.connect(F.low); s.start(t, T + FILE.pad); F.start = T - t; s.onended = () => s.disconnect(); } return g; }
    if (t >= F.next) { const s = F.src = ctx.createBufferSource(); s.buffer = buf.hum; s.connect(F.low); s.start(t); s.onended = () => s.disconnect(); F.next = t + buf.hum.duration + 7 + 6 * Math.random(); } return g;
  }
  function tidy() { for (const n of ['song', 'hum']) if (buf[n] && base === null && clock() - (used[n] || 0) > KEEP) buf[n] = null; }
  const keep = setInterval(tidy, 5000); keep?.unref?.();
  return {
    load: () => fetch_('song'), get ready() { return !!buf.song; }, get T() { return read(); }, get running() { read(); return base !== null; }, get sounding() { return !!src; },
    play({ from = 0 } = {}) { cut(.05); quiet(.2); last = max(0, min(END, from)); base = clock() - last; used.song = clock(); read(); },
    stop(fade = .6) { if (base !== null) read(); base = null; cut(fade); used.song = clock(); }, far, free() { if (base === null && F.what !== 'friend') buf.song = null; },
    dispose() { dead = true; clearTimeout(timer); clearInterval(keep); clearInterval(F.watch); base = null; cut(.05); quiet(.05); for (const n of ['song', 'hum']) raw[n] = buf[n] = null; },
  };
}
