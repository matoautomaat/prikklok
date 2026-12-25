// WOLKENTUIN: the spoken voice of who you play. Japanese for everybody; Bo and the Mask King also know a little English, each with an accent of his own.
// The lines are written for this game and spoken by made voices (nobody real, no other game). One small file for each person, fetched when that person is played.
//   const V = createSay(() => audio)
//   V.who(id)        who you are now: fetches that voice, once
//   V.pick(id)       chosen just now: says the slogan as soon as the voice is there
//   V.blade(heavy)   a sword goes through the air
//   V.say(what)      'blow' | 'heavy' | 'hurt' | 'win' | 'go' | a number: that great spell -> was it said?
// One mouth: a great spell goes before everything, a blow never cuts anything off but the tail of a long shout.
import { bytes } from '../fetch.js';
import { LINES } from './say_lines.js';
const RANK = { blow: 0, heavy: 1, hurt: 2, go: 3, win: 3, great: 4 };
const LOUD = { blow: 0.62, heavy: 0.8, hurt: 0.7, go: 0.95, win: 0.95, great: 1.15 };
const GAP = { blow: 0.32, heavy: 0.5, hurt: 1.1, go: 25, win: 4, great: 0 }; // seconds before the same kind again
const KEYS = { blow: ['a1', 'a2', 'a3'], heavy: ['heavy'], hurt: ['hurt'], go: ['go', 'go2'], win: ['win', 'win2', 'win3'] };
export const keysOf = (L, what) => (typeof what === 'number' ? ['u' + what] : KEYS[what] || []).filter(k => L[k]);
export const kindOf = what => (typeof what === 'number' ? 'great' : what);

export function createSay(audio, { get = bytes, R = Math.random } = {}) {
  const store = new Map(), last = {}; let me = '', now = null, was = '', cut = '', wish = 0;
  const load = id => { // the bytes stay until there is a sound card to unpack them for
    if (!LINES[id]) return null; let v = store.get(id); if (v) return v;
    v = { raw: null, buf: null, busy: false }; store.set(id, v);
    get(new URL(`../assets/say/${id}.mp3`, import.meta.url).href, { more: { priority: 'low' } }).then(b => { v.raw = b; open(v); }, () => { store.delete(id); }); // without a voice the game goes on
    return v;
  };
  function open(v) {
    const c = audio()?.tap?.ctx; if (!c || !v?.raw || v.buf || v.busy) return; v.busy = true;
    const done = b => { v.buf = b; v.raw = null; v.busy = false; if (wish && Date.now() < wish && store.get(me) === v) V.say('go', true); wish = 0; }, no = () => { v.busy = false; v.raw = null; };
    try { const p = c.decodeAudioData(v.raw, done, no); p?.catch?.(() => {}); } catch { no(); }
  }
  const V = {
    who(id) { if (id === me) { const v = store.get(id); if (v?.raw) open(v); return; } me = id; for (const k of store.keys()) if (k !== id && k !== 'blade') store.delete(k); load(id); }, // only one voice in the memory
    pick(id) { V.who(id); if (store.get(id)?.buf) V.say('go', true); else wish = Date.now() + 4000; },
    say(what, sure = false) {
      const bus = audio()?.tap, v = store.get(me), L = LINES[me]; if (!bus?.ctx || !bus.loud || !L) return false; if (!v?.buf) { open(v); return false; }
      const c = bus.ctx, t = c.currentTime, kind = kindOf(what), rank = RANK[kind]; let l = keysOf(L, what); if (!l.length) return false;
      if (!sure && t - (last[kind] ?? -99) < GAP[kind]) return false;
      if (now && now.till > t) { if (now.end > t && now.rank >= rank && !(now.rank === rank && rank < 1)) return false; const g = now.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.02); try { now.s.stop(t + 0.12); } catch { /* over */ } }
      if (l.length > 1) l = l.filter(k => k !== was); const key = l[Math.min(l.length - 1, R() * l.length | 0)]; was = key; last[kind] = t;
      const [from, long] = L[key], s = c.createBufferSource(), g = c.createGain(), rate = kind === 'blow' ? 0.96 + R() * 0.08 : 1; s.buffer = v.buf; s.playbackRate.value = rate; g.gain.value = LOUD[kind]; s.connect(g); g.connect(bus.sfx);
      if (kind === 'great' && bus.wet) { const w = c.createGain(); w.gain.value = 0.22; g.connect(w); w.connect(bus.wet); } // a great spell rings through the valley
      s.onended = () => g.disconnect(); s.start(t, from, long); now = { s, g, rank, end: t + (kind === 'heavy' ? Math.min(long, 0.8) : long) / rate, till: t + long / rate }; return true;
    },
    // the sword itself: a sharp stroke with every blow of a blade
    blade(heavy = false) {
      const bus = audio()?.tap, v = load('blade'); if (!bus?.ctx || !bus.loud) return false; if (!v.buf) { open(v); return false; }
      const c = bus.ctx, L = LINES.blade, l = Object.keys(L).filter(k => k !== cut); cut = heavy ? 'b2' : l[Math.min(l.length - 1, R() * l.length | 0)];
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = v.buf; s.playbackRate.value = (heavy ? 0.72 : 0.9) + R() * 0.16; g.gain.value = heavy ? 0.95 : 0.7; s.connect(g); g.connect(bus.sfx); s.onended = () => g.disconnect(); s.start(c.currentTime, ...L[cut]); return true;
    },
    get me() { return me; }, get ready() { return !!store.get(me)?.buf; }, get talking() { const c = audio()?.tap?.ctx; return !!(c && now && now.end > c.currentTime); },
  };
  return V;
}
