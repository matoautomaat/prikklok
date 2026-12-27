// THE ROARS OF THE GIANTS. One small file for each giant (assets/say/giant-<id>.mp3, made by art/sky/giant_voices.py), fetched when it is near or fought.
// For everybody who shows a giant, also outside a fight (an entrance):
//   const V = giantVoice(audio)            audio: the sound of the game (audio.tap); always the same V for the same audio
//   V.load(id)                             fetch it ahead, for instance when its gate opens. Costs nothing the second time
//   V.roar(id, 'start')                    -> { seconds, words } or null (no such giant, too soon after the last one). why: 'start' | 'act2' | 'act3' | 'great' (and 'herd' for Ashyoke)
//        words: null for an animal, else [Japanese, English, Chinese] to show under it (V.under(words, zh) does that, small, by itself)
//   V.came(id)                             say this when an entrance with its roar has just played: the fight then begins without a second roar, pose or shake
//   secondsOf(id, why)                     how long it lasts, without playing it
// Never twice within GAP seconds, except for a new act. So an entrance that roars 'start' itself is not followed by the same roar when the fight begins.
import { bytes } from '../fetch.js';
import { desk } from './sound_level.js';
import { ROARS, WORDS } from './giant_lines.js';
export const GAP = 25, LOUD = 1; // seconds between two roars
export const whyOf = e => e.why === 'act' ? 'act' + e.phase : e.why;
export const secondsOf = (id, why = 'start') => ROARS[id]?.[why]?.[1] || 0;
export const wordsOf = (id, why = 'start') => WORDS[id]?.[why] || null;
const known = new WeakMap();
export function giantVoice(audio, o = {}) { if (!audio) return createGiantVoice(null, o); let V = known.get(audio); if (!V) known.set(audio, V = createGiantVoice(audio, o)); return V; }
export function createGiantVoice(audio, { get = bytes, now = () => performance.now() / 1000, page = globalThis.document } = {}) {
  const store = new Map(), last = new Map(); let playing = null, el = null, off = 0, wish = null, seen = null;
  function load(id) {
    if (!ROARS[id]) return null; let v = store.get(id); if (v) { unpack(v); return v; } for (const k of [...store.keys()].slice(0, -1)) store.delete(k); // two at the most in the memory
    v = { raw: null, buf: null, busy: false }; store.set(id, v); get(new URL(`../assets/say/giant-${id}.mp3`, import.meta.url).href, { more: { priority: 'low' } }).then(b => { v.raw = b; unpack(v); }, () => { store.delete(id); }); return v; // without a voice the fight goes on
  }
  function unpack(v) {
    const c = audio?.tap?.ctx; if (!c || !v.raw || v.buf || v.busy) return; v.busy = true; const no = () => { v.busy = false; v.raw = null; };
    const yes = b => { v.buf = b; v.raw = null; v.busy = false; if (wish && store.get(wish.id) === v && now() - wish.at < .8) sound(wish.id, wish.why, wish.vol); wish = null; };
    try { c.decodeAudioData(v.raw, yes, no)?.catch?.(() => {}); } catch { no(); }
  }
  function sound(id, why, vol) {
    const bus = audio?.tap, v = load(id); if (!bus?.ctx || !bus.loud) return; if (!v?.buf) { wish = { id, why, vol, at: now() }; return; }
    const c = bus.ctx, t = c.currentTime, [from, long] = ROARS[id][why], s = c.createBufferSource(), g = c.createGain(); try { playing?.stop(t + .08); } catch { /* over already */ }
    s.buffer = v.buf; g.gain.value = LOUD * vol; s.connect(g); g.connect(desk(bus).giant); s.onended = () => { g.disconnect(); if (playing === s) playing = null; }; s.start(t, from, long); playing = s;
  }
  const V = {
    load, get ready() { return id => !!store.get(id)?.buf; },
    roar(id, why = 'start', { vol = 1 } = {}) {
      if (!ROARS[id]?.[why]) return null; const t = now(), was = last.get(id); if (was !== undefined && t - was < GAP && !why.startsWith('act') && why !== 'herd') return null;
      last.set(id, t); sound(id, why, vol); return { seconds: secondsOf(id, why), words: wordsOf(id, why) };
    },
    // a snort, a hoof over the stones: small things of his that sound along with everything else, if they are there already
    also(id, why, vol = 1) { const bus = audio?.tap, v = store.get(id), q = ROARS[id]?.[why]; if (!q || !bus?.ctx || !bus.loud || !v?.buf) return false; const c = bus.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = v.buf; g.gain.value = LOUD * vol; s.connect(g); g.connect(desk(bus).giant); s.onended = () => g.disconnect(); s.start(c.currentTime, q[0], q[1]); return true; },
    came(id) { seen = { id, at: now() }; },
    greeted(id) { const yes = seen?.id === id && now() - seen.at < 12; seen = null; return yes; }, // asked once, at the start of the fight
    // the words, small and low in the picture; they go by themselves
    under(words, zh = false, seconds = 3) {
      if (!words || !page?.body) return; if (!el) { el = page.createElement('div'); el.className = 'giant-words'; el.setAttribute('aria-live', 'polite'); el.style.cssText = 'position:fixed;left:50%;top:24%;transform:translateX(-50%);max-width:min(78vw,30em);z-index:4;pointer-events:none;text-align:center;color:#fff6e4;font:600 15px/1.35 system-ui,sans-serif;text-shadow:0 1px 3px #000c,0 0 10px #0009;opacity:0;transition:opacity .25s'; }
      if (!el.isConnected) (page.querySelector?.('.sky') || page.body).append(el); /* inside the game: .sky lies over the page */ el.textContent = words[zh ? 2 : 1]; el.lang = zh ? 'zh' : 'en'; el.style.opacity = 1; clearTimeout(off); off = setTimeout(() => { el.style.opacity = 0; }, Math.max(1.8, seconds) * 1000);
    },
    hush() { if (seen && now() - seen.at < 12) return; /* the fight begins while its entrance still sounds */ wish = null; try { playing?.stop(); } catch { /* over already */ } playing = null; clearTimeout(off); el?.remove(); },
  };
  return V;
}
