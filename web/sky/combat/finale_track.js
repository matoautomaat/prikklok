// WOLKENTUIN: the recorded sound of a long film: one file for the whole of it, assets/ult/f<id>.mp3, from second 0 of the film, or `lead` seconds later (a number of the film).
//   const R = createTrack(audio);  R.want(id): the file comes quietly, ahead of time   R.ready(id): unpacked too, so that it can sound at once
//   R.start(id, t) -> true: this film sounds by its track, and its own small sounds keep still. false: there is none (yet), all stays as it was
//   R.follow(t, hold): every picture. t: seconds on the clock on the wall since second 0 of the film (`real` in its cues.json: where the film runs slower the sound does not). Held (the pause menu), or the phone stood still: it stops, and goes on where the film is
//   R.stop(): the film is over, or skipped: it fades      R.end(): the picture is over, the last seconds of the sound ring on by themselves
//   { name }: another shelf than assets/ult (echo/arrival.js)
// Which films have one: files.js, so nothing is asked for that is not there. Loudness: the sounds of the settings (tap.sfx); switched off it is silent. finale.js, tests/sky/finale-track.test.mjs.
import { FILES } from '../files.js';
import { bytes } from '../fetch.js';
export const LOUD = .9, APART = .12; // seconds that sound and picture may differ
const named = id => `ult/f${id}.mp3`, FADE = .03;
// film second -> second on the clock. slow: [[from, to, speed], ...] of the film (its cues.json)
export const clockOf = (t, slow = []) => { let n = t; for (const [a, b, k] of slow) n += Math.max(0, Math.min(t, b) - a) * (1 / k - 1); return n; };
// and back: which film second belongs to a second on the clock. So a slow moment lasts as long at 24 pictures a second as at 60, and a blow falls on its sound
export const filmOf = (n, slow = []) => { for (const [a, b, k] of slow) { if (n <= a) return n; if (n < a + (b - a) / k) return a + (n - a) * k; n -= (b - a) * (1 / k - 1); } return n; };
export function createTrack(audio, { files = FILES, name = named, get = id => bytes(new URL('../assets/' + name(id), import.meta.url).href, { more: { priority: 'low' } }) } = {}) {
  const packed = new Map(), open = new Map(); let on = null; // packed: as it came, small. open: unpacked, ten megabytes: only for the film that comes next
  const has = id => Object.hasOwn(files, name(id)), tap = () => audio?.tap || null;
  function want(id) { if (!has(id)) return null; if (!packed.has(id)) packed.set(id, Promise.resolve().then(() => get(id)).catch(() => { packed.delete(id); return null; })); return packed.get(id); }
  function unpack(id) {
    const c = tap()?.ctx; if (!c || !has(id) || open.has(id)) return; for (const k of open.keys()) if (open.size > 1 && k !== on?.id) open.delete(k); /* yours and that of a friend, no more */ open.set(id, null);
    want(id).then(b => b && new Promise((ok, no) => { const p = c.decodeAudioData(b.slice(0), ok, no); p?.catch?.(no); })).then(b => { if (b && open.has(id)) open.set(id, b); else open.delete(id); }, () => { open.delete(id); });
  }
  function quiet(sec = .12) { const s = on?.s; if (!s) return; on.s = null; try { s.g.gain.setTargetAtTime(0, s.ctx.currentTime, sec); s.node.stop(s.ctx.currentTime + sec * 5); } catch { /* already over */ } }
  function sound(t) {
    const c = tap(); if (!c || t >= on.b.duration - .05) return; const node = c.ctx.createBufferSource(), g = c.ctx.createGain(), at = c.ctx.currentTime; node.buffer = on.b; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(LOUD, at + FADE); node.connect(g); g.connect(c.sfx); node.start(at + Math.max(0, -t), Math.max(0, t)); /* before its first second it waits */ node.onended = () => g.disconnect(); on.s = { node, g, ctx: c.ctx, zero: at - t };
  }
  return {
    has, want, unpack, ready: id => !!open.get(id), get on() { return on?.id ?? null; },
    start(id, t = 0, hold = false) { this.stop(); const b = open.get(id); if (!b) return false; on = { id, b, s: null }; if (!hold) sound(t); /* a film that still makes itself ready: follow() lets it sound with the first picture that moves */ return true; },
    follow(t, hold = false) { if (!on) return; const c = tap(); if (hold || !c) return quiet(.03); if (on.s && Math.abs(c.ctx.currentTime - on.s.zero - t) > APART) quiet(.02); if (!on.s) sound(t); },
    end() { if (!on) return; open.delete(on.id); on = null; },
    stop() { if (!on) return; quiet(); open.delete(on.id); on = null; },
  };
}
