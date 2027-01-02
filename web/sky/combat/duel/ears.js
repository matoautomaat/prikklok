// WHAT YOU HEAR OF SIVARRE: its breath, steel and glass (one small file), and the music of the Mirror Court: a calm layer and a fierce one that run together, so that
// another act is another sound at once and nothing begins again. Made by art/sky/duel/sound.py. Fetched when you come near; without it the fight simply goes on in silence.
//   const E = duelEars(audio)   E.load()   E.say(name, vol, lag, rate)   E.tune(level 0..2 | -1: away, seconds)   E.step(dt)   E.stop()
import { bytes } from '../../fetch.js';
import { desk } from '../sound_level.js';
import { AT, TUNE } from './sounds.js';
const file = f => new URL('../../assets/' + f, import.meta.url).href, { min, max } = Math, LOUD = .5, GAIN = [[.9, 0], [.85, .55], [.8, 1]]; // for each act: how loud the calm layer and the fierce one
const known = new WeakMap(), none = { load() {}, say() {}, tune() {}, hold() {}, step() {}, stop() {}, on: false };
export function duelEars(audio) { if (!audio) return none; let E = known.get(audio); if (!E) known.set(audio, E = make(audio)); return E; }
function make(audio, get = bytes) {
  const raw = {}, buf = {}, busy = {}; let playing = null, want = -1, slow = 1, last = {}, asked = false, tone = null;
  const fetch_ = k => { if (raw[k] || busy[k] || buf[k]) return; busy[k] = true; get(file({ say: 'say/giant-sivarre.mp3', low: 'music/mirror_court.mp3', high: 'music/mirror_court_high.mp3' }[k]), { more: { priority: 'low' } }).then(b => { raw[k] = b; busy[k] = false; open(k); }, () => { busy[k] = false; }); };
  async function open(k) { const c = audio.tap?.ctx; if (!c || !raw[k] || buf[k] || busy[k]) return; busy[k] = true; const O = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; try { buf[k] = await new O(1, 1, k === 'say' ? 24000 : 32000).decodeAudioData(raw[k].slice(0)); } catch { try { buf[k] = await c.decodeAudioData(raw[k].slice(0)); } catch { /* silence, then */ } } busy[k] = false; if (buf[k]) raw[k] = null; }
  function begin(A) { // both layers from the same moment
    const c = A.ctx, t = c.currentTime + .05, all = c.createGain(), on = ['low', 'high'].map(k => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf[k]; s.loop = true; s.loopStart = TUNE.pad; s.loopEnd = TUNE.pad + TUNE.length; g.gain.value = 0; s.connect(g); g.connect(all); s.start(t, TUNE.pad); return { s, g }; }); all.gain.value = LOUD; all.connect(A.mus); playing = { c, on, all }; audio.hush?.(true, 'duel');
  }
  function end(s = 1.5) { const q = playing; playing = null; if (!q) return; try { const t = q.c.currentTime; for (const { s: src, g } of q.on) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, s / 3); src.stop(t + s); } q.on[0].s.onended = () => q.all.disconnect(); } catch { /* the sound card is gone */ } audio.hush?.(false, 'duel'); }
  return {
    get on() { return !!playing; }, get ready() { return !!(buf.low && buf.high && buf.say); },
    load() { asked = true; for (const k of ['say', 'low', 'high']) { fetch_(k); open(k); } },
    say(k, vol = 1, lag = 0, rate = 1) {
      const A = audio.tap, p = AT[k]; if (!A?.ctx || !A.loud || !p) return false; if (!buf.say) { open('say'); return false; } const c = A.ctx, now = c.currentTime; if (now - (last[k] ?? -9) < .12) return true; last[k] = now;
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf.say; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(desk(A).giant); s.onended = () => g.disconnect(); s.start(now + lag, p[0], p[1]); return true;
    },
    tune(level, seconds = 1) { want = level; slow = seconds; if (level < 0) end(seconds); },
    step() {
      const A = audio.tap; if (asked && !buf.say) open('say'); if (want < 0) return; if (!A?.ctx || !(A.music > 0)) { if (playing) end(.3); return; } for (const k of ['low', 'high']) if (!buf[k]) open(k); if (playing && playing.c !== A.ctx) playing = null; if (!playing && buf.low && buf.high) begin(A);
      if (playing && playing.level !== want) { playing.level = want; const t = A.ctx.currentTime; playing.on.forEach((q, i) => q.g.gain.setTargetAtTime(GAIN[min(2, max(0, want))][i], t, slow / 2)); }
    },
    // the last blow: everything stops but one long tone, very soft, with its fifth above it
    hold(s = 8) { const A = audio.tap; want = -1; end(.9); if (!A?.ctx || !(A.music > 0)) return; const c = A.ctx, t = c.currentTime, all = c.createGain(); all.gain.setValueAtTime(0, t); all.gain.linearRampToValueAtTime(.075, t + 1.2); all.gain.setValueAtTime(.075, t + s * .6); all.gain.linearRampToValueAtTime(0, t + s); all.connect(A.mus); audio.hush?.(true, 'duel-end');
      const on = [[146.83, 1], [147.2, .6], [220.2, .45], [293.9, .22], [440.6, .07]].map(([f, v]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(all); o.start(t); o.stop(t + s); return o; }); tone = { c, all, on }; on[0].onended = () => { all.disconnect(); if (tone?.all === all) tone = null; audio.hush?.(false, 'duel-end'); }; },
    stop() { want = -1; end(.6); if (tone) { const { c, all, on } = tone, t = c.currentTime; try { all.gain.cancelScheduledValues(t); all.gain.setTargetAtTime(0, t, .5); for (const o of on) o.stop(t + 2); } catch { /* over already */ } } },
  };
}
