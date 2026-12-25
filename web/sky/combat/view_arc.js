// Arc Lightning, skill 1: four recordings in place of the made tones (art/sky/arc_sound.sh, docs/CREDITS.md).
// contact: once, at the first confirmed arc from the hero's own hand. loop: as long as the channel holds a target.
// pulse: every further direct tick, each a little different (STRIKE), so holding on is a story and not a hammer.
// release: once, under the fading loop; the fifth strike breaks off by itself and brings it along. Jumps to a second animal stay silent, or the
// thunder would start again for everyone nearby. Without the files, or before they are here, the made sound plays as before.
import { bytes } from '../fetch.js';
import { desk } from './sound_level.js'; // HIT

export const NAMES = ['contact', 'loop', 'pulse', 'release'];
const LEVEL = { contact: .82, loop: .56, pulse: .82, release: .95 }; // pulse: as loud as the contact, STRIKE turns it down
// Strike 2 to 5: [how loud against the crack, how fast it runs, seconds later]. The first is the crack itself.
export const STRIKE = [[.45, 1.06, 0], [.6, .94, .04], [.4, 1.1, 0], [.7, 1, 0]];
const LOOP = 1.15, MARGIN = .1; // the file holds more than one turn: any 1.15 s of it is a clean loop
const IN = .01, OUT = .07, DUCK = .5;
const load = name => bytes(new URL('../assets/arc/' + name + '.mp3', import.meta.url).href);
const unpack = (ctx, data) => new Promise((ok, no) => { const p = ctx.decodeAudioData(data, ok, no); p?.then?.(ok, no); });
// A decoder may leave some silence in front. The snap has to come with the flash.
function onset(buffer) {
  const v = buffer.getChannelData(0), n = Math.min(v.length, buffer.sampleRate * .12);
  for (let i = 0; i < n; i++) if (Math.abs(v[i]) > .004) return Math.max(0, i / buffer.sampleRate - .001);
  return 0;
}

export function createArc(audio, { get = load } = {}) {
  const clips = {}; let state = '', home = null, raw = null;
  let held = null, strike = 0, fresh = false, live = false, running = false, began = 0, beat = -1;
  // The files come when a fight with this spell starts; they are unpacked as soon as sound is allowed.
  function prepare() {
    const ctx = audio?.tap?.ctx;
    if (state === 'ready' && ctx && ctx !== home) state = raw = null;
    if (!raw) { raw = Promise.all(NAMES.map(get)); raw.catch(() => { state = 'none'; }); }
    if (!ctx || state) return;
    state = 'busy'; home = ctx;
    raw.then(l => Promise.all(l.map(d => unpack(ctx, d.slice(0))))).then(l => {
      l.forEach((buffer, i) => { clips[NAMES[i]] = { buffer, at: NAMES[i] === 'loop' ? MARGIN : onset(buffer) }; });
      state = 'ready';
    }, () => { state = 'none'; });
  }
  const open = () => { const t = state === 'ready' ? audio?.tap : null; return t?.ctx === home && t.loud ? t : null; };
  function shot(name, vol = 1, rate = 1, lag = 0) {
    const t = open(); if (!t) return;
    const s = t.ctx.createBufferSource(), g = t.ctx.createGain(), c = clips[name];
    s.buffer = c.buffer; s.playbackRate.value = rate; g.gain.value = LEVEL[name] * vol;
    s.connect(g); g.connect(desk(t).small); s.start(t.ctx.currentTime + lag, c.at);
  }
  function hold() {
    const t = open(); if (!t || held) return;
    const s = t.ctx.createBufferSource(), g = t.ctx.createGain(), now = t.ctx.currentTime;
    s.buffer = clips.loop.buffer; s.loop = true; s.loopStart = MARGIN; s.loopEnd = MARGIN + LOOP;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(LEVEL.loop, now + IN);
    s.connect(g); g.connect(desk(t).small); s.start(now, MARGIN);
    held = { s, g, ctx: t.ctx, now, level: LEVEL.loop };
  }
  function drop() {
    if (!held) return;
    const { s, g, ctx, now, level } = held, t = ctx.currentTime; held = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(level * Math.min(1, (t - now) / IN), t);
    g.gain.linearRampToValueAtTime(0, t + OUT);
    try { s.stop(t + OUT + .01); } catch { /* the page closed its sound */ }
  }
  function end(quiet) {
    if (!live) return;
    live = false; const long = held && held.ctx.currentTime - began > .55;
    drop(); if (!quiet) shot('release', long ? 1 : .5);
  }
  // true: this event has its own sound here, the general one is not needed.
  function cue(e, hero) {
    if (e.type === 'cast') { if (e.skill === 1) { end(true); fresh = true; } return false; }
    if (e.skill !== 1 || e.combo || e.type !== 'arc' && e.type !== 'hit') return false;
    const own = e.type === 'arc' && e.from === hero, first = own && fresh;
    if (own) fresh = false; // the snap belongs to the first arc, also when the files come in a moment later
    if (!open()) return false;
    if (!own) return true;
    const now = home.currentTime;
    if (first || !live && running) { live = true; began = beat = now; strike = 1; shot(first ? 'contact' : 'pulse', first ? 1 : .6); hold(); }
    else if (now - beat > .05) { beat = now; const k = STRIKE[strike++ - 1] || STRIKE[2]; shot('pulse', ...k); }
    return true;
  }
  // Every picture. A closed eye, an open menu or the end of the fight: no current without somebody who holds it.
  function update(F, still) {
    if (F?.stats?.skills?.includes(1)) prepare();
    const row = F?.hero?.storm;
    running = !!(F && !F.result && F.hero.hp > 0 && row && row.target?.hp > 0); // a row of bolts, while you walk
    if (!live || !running) { if (!F) fresh = false; return end(!F); }
    if (still || !open()) return drop(); // the spell itself goes on after the pause, with one loop again
    hold();
    const level = LEVEL.loop * (F.warnings.length ? DUCK : 1);
    if (held && held.level !== level && home.currentTime - held.now > IN) { held.level = level; held.g.gain.setTargetAtTime(level, home.currentTime, .03); }
  }
  return { cue, update, get ready() { return state === 'ready'; }, get playing() { return !!held; } };
}
