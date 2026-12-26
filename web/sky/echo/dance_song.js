// WOLKENTUIN: a dance with a recorded song (DANCES.*.song). One loop as long as the dance, on the shared clock: beat 0 of the song is beat 0 of the dance, on every phone.
//   const S = createSong({ audio, clock, get })     S.play(d, vol) every picture, d: the dance or null     S.stop() at once     S.failed(d) no file: then the synth of the game plays its notes
// The file is asked for when the dance is danced (or heard) for the first time. It has a bit of its own end before it and of its own beginning after it (art/sky/kite_song.py),
// so the few hundredths that a decoder adds are never in the loop. It follows the volume of the music, and there is never more than one of it: whoever dances beside you, you hear it once.
import { bytes } from '../fetch.js';
export const LEAD = 0.25, PAD = 1105 / 44100; // seconds before the loop; what an mp3 has in front when a decoder leaves it there
const OFF = 0.09, NEARLY = 0.012, FULL = 0.62, AGAIN = 60000; // s: further off the beat than this it starts again on the beat; closer than this is good; how loud beside the rest of the music
export const lengthOf = d => d.beats * 60 / d.bpm, frontOf = (d, long) => LEAD + (long - lengthOf(d) - 2 * LEAD > PAD * 0.8 ? PAD : 0);
export function createSong({ audio, clock, get = url => bytes(url) }) {
  const files = new Map(), S = { on: null, starts: 0, off: 0 }; let ctx = null, now = null; // files: name -> { raw, buf, home, bad }
  function want(d, c) {
    let f = files.get(d.song); if (!f) { f = { raw: null, buf: null, home: null, bad: false }; files.set(d.song, f); get(new URL(`../assets/song/${d.song}.mp3`, import.meta.url).href).then(b => { f.raw = b; }, () => { f.bad = true; f.till = clock() + AGAIN; }); }
    if (f.raw && f.home !== c) { f.home = c; f.buf = null; const bad = () => { if (f.home === c) f.bad = true; }; try { c.decodeAudioData(f.raw.slice(0), b => { if (f.home === c) f.buf = b; }, bad)?.catch?.(() => {}); } catch { bad(); } }
    return f.home === c ? f.buf : null;
  }
  const at = d => { const l = lengthOf(d); return ((clock() / 1000 % l) + l) % l; };
  function drop(s = 0.12) { const n = now; if (!n) return; now = null; S.on = null; const t = ctx.currentTime; try { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, s / 3); n.s.stop(t + s * 2); } catch { /* the page closed its sound */ } }
  function begin(d, b, T) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), l = lengthOf(d), from = frontOf(d, b.duration), t = ctx.currentTime; s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = from + l; g.gain.value = 0; s.connect(g); g.connect(T.mus); s.onended = () => g.disconnect();
    const p = at(d); s.start(t, from + p); now = { d, s, g, p, t, rate: 1, vol: 0 }; S.on = d.song; S.starts++;
  }
  S.play = (d, vol = 1) => {
    if (!d) return drop(); const T = audio?.tap; if (!T || !T.mus) return; if (T.music === 0) return drop(); /* the music is off: nothing is asked for either */ if (T.ctx !== ctx) { now = null; ctx = T.ctx; } if (now && now.d !== d) drop();
    const b = want(d, ctx); if (!b) return; if (!now) begin(d, b, T); const n = now, l = lengthOf(d), t = ctx.currentTime; n.p = (n.p + (t - n.t) * n.rate) % l; n.t = t;
    let e = at(d) - n.p; e -= l * Math.round(e / l); S.off = e; if (Math.abs(e) > OFF) { drop(0.06); begin(d, b, T); return S.play(d, vol); } // the telephone slept, or the clock was set
    const r = Math.abs(e) > NEARLY ? 1 + Math.sign(e) * 0.004 : 1; if (r !== n.rate) { n.rate = r; n.s.playbackRate.setTargetAtTime(r, t, 0.01); } // a little faster or slower, nobody hears that
    const v = FULL * vol; if (Math.abs(v - n.vol) > 0.004) { n.vol = v; n.g.gain.setTargetAtTime(v, t, 0.06); }
  };
  S.stop = () => drop(0.05); S.failed = d => { const f = files.get(d?.song); if (f?.till < clock()) files.delete(d.song); return !!files.get(d?.song)?.bad; }; // no line? a minute later it is asked for once more
  return S;
}
