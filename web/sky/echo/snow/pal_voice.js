// ECHO ISLES, Tuantuan: his voice. No words: a small ocarina with a watery slide, made by ourselves (art/sky/snow/pal_voice.py), eight sounds in one file.
import { bytes } from '../../fetch.js';
import { SOUNDS } from './pal_sounds.js';
export function createVoice(K, { get = bytes } = {}) {
  let raw = null, buf = null, busy = false, asked = false, now = null, dead = false; const tap = () => { const a = typeof K.audio === 'function' ? K.audio() : K.audio ?? K.X?.audio; return a?.tap || null; };
  function load() { if (asked) return; asked = true; get(new URL('../../assets/say/pal.mp3', import.meta.url).href, { more: { priority: 'low' } }).then(b => { raw = b; open(); }, () => { asked = false; }); }
  function open() { const c = tap()?.ctx; if (!c || !raw || buf || busy) return; busy = true; const no = () => { busy = false; raw = null; }; try { const p = c.decodeAudioData(raw, b => { buf = b; raw = null; busy = false; }, no); p?.catch?.(() => {}); } catch { no(); } }
  return {
    say(name, at = null, sure = false) { // the further from you, the softer; one mouth
      const L = SOUNDS[name], bus = tap(); if (!L || dead || !bus?.ctx || !bus.loud) return false; load(); if (!buf) { open(); return false; } const c = bus.ctx, t = c.currentTime; if (now && now.end > t && !sure) return false; const m = K.me?.p || K.me?.at || K.me?.position || K.me, d = at && m && m.x !== undefined ? Math.hypot(m.x - at.x, m.z - at.z) : 2, far = Math.max(0, 1 - Math.max(0, d - 3) / 19); if (far <= 0) return false;
      if (now) { try { now.g.gain.setTargetAtTime(0, t, .02); now.s.stop(t + .1); } catch { /* over */ } } const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = .55 * far * far; s.connect(g); g.connect(bus.sfx); if (bus.wet) { const w = c.createGain(); w.gain.value = .22; g.connect(w); w.connect(bus.wet); } s.onended = () => g.disconnect(); s.start(t, L[0], L[1]); now = { s, g, end: t + L[1] }; return true;
    },
    load, get talking() { const c = tap()?.ctx; return !!(c && now && now.end > c.currentTime); }, get ready() { return !!buf; },
    dispose() { dead = true; try { now?.s.stop(); } catch { /* over */ } buf = raw = null; },
  };
}
