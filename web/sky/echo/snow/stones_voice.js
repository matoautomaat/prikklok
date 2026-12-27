// WOLKENTUIN, the snow quest: what you hear at the singing stones: five tones of ice glass, a dull one, their hum, the crack of the ice and six lines of her own voice.
// One file (assets/say/stones.mp3, made by art/sky/snow/stones_sound.py). No sound card, sound off, file not there: nothing happens, and the stones only light up.
//   const V = createStonesVoice(K)   V.load()   V.play(name, { loud, at, late })   V.hum(k)   V.quiet(fade)   V.long(name)   V.dispose()
import { bytes } from '../../fetch.js';
import { SOUNDS } from './stones_sounds.js';
export const LOUD = { dull: .8, crack: .9 }, FAR = 24; // metres
export function createStonesVoice(K, { get = bytes } = {}) {
  let raw = null, buf = null, busy = false, asked = false, dead = false, hum = null; const on = new Set(), tap = () => { try { return (typeof K.audio === 'function' ? K.audio() : K.audio)?.tap || null; } catch { return null; } };
  function load() { if (!asked) { asked = true; get(new URL('../../assets/say/stones.mp3', import.meta.url).href, { more: { priority: 'low' } }).then(b => { raw = b; open(); }, () => { asked = false; }); } else if (raw && !buf) open(); }
  function open() { const c = tap()?.ctx; if (!c || !raw || buf || busy) return; busy = true; const no = () => { busy = false; raw = null; }; try { const p = c.decodeAudioData(raw, b => { buf = b; raw = null; busy = false; }, no); p?.catch?.(() => {}); } catch { no(); } }
  const near = at => (at && K.me ? Math.max(0, 1 - Math.max(0, Math.hypot(K.me.x - at.x, K.me.z - at.z) - 4) / FAR) ** 2 : 1);
  function drop(o, fade = .15) { on.delete(o); try { const t = o.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); o.s.stop(t + fade + .05); } catch { /* over */ } }
  function make(name, vol, loop = false, late = 0) {
    const L = SOUNDS[name], B = tap(); if (!L || dead || !B?.ctx || !B.loud) return null; if (!buf) { load(); return null; }
    const c = B.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + late; s.buffer = buf; g.gain.setValueAtTime(loop ? 0 : vol, c.currentTime); s.connect(g); g.connect(B.sfx); if (loop) { s.loop = true; s.loopStart = L[0]; s.loopEnd = L[0] + L[1]; s.start(t, L[0]); } else s.start(t, L[0], L[1]);
    const o = { s, g, ctx: c, name }; s.onended = () => { on.delete(o); g.disconnect(); }; on.add(o); return o;
  }
  return {
    load, get ready() { return !!buf; }, long: name => SOUNDS[name]?.[1] ?? 0,
    play(name, { loud = LOUD[name] ?? 1, at = null, late = 0 } = {}) { const v = loud * near(at); return v > .01 ? !!make(name, v, false, late) : false; },
    hum(k) { if (hum && (hum.ctx !== tap()?.ctx || !on.has(hum) || !tap()?.loud)) { drop(hum); hum = null; } if (k <= .005 && !hum) return; if (!hum) hum = make('hum', 0, true); if (!hum) return; hum.g.gain.setTargetAtTime(Math.max(0, k), hum.ctx.currentTime, .4); if (k <= .005) { drop(hum, 1); hum = null; } },
    quiet(fade = .2) { for (const o of [...on]) if (o !== hum) drop(o, fade); },
    dispose() { dead = true; for (const o of [...on]) drop(o, .05); hum = null; buf = raw = null; },
  };
}
