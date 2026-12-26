// Recordings of great spells (assets/spell/): fetched with low priority as soon as the spell is on your bar, one piece of about 22 kB a sound.
// Until they are there, or without a line, the formulas of sound_spell_*.js sound in their place: S.play() says false and the cue takes the old one.
// cut: seconds that are kept, the last part of it fades; several rocks after one another would become one long roar.
import { bytes } from '../fetch.js';
export const RECORDS = { 8: { small: ['meteor_small', .95], big: ['meteor_big', 3] }, 37: { swell: ['verdict_rise', 3], fell: ['verdict_hit', 3] },
  40: { bear: ['bear_roar', 1.9], snarl: ['bear_snarl', .8] }, 48: { beast: ['dragon_roar', 3.6] }, 57: { growl: ['hound_growl', 2], beast: ['hound_roar', 2.3] } }; // the beasts really roar
export const ROCKS = rank => 3 + rank; // Meteor Rain: so many small ones, and when they land, in seconds from the cast. Picture and sound read the same list.
export const LANDS = rank => Array.from({ length: ROCKS(rank) }, (_, i) => .74 + i * .46 / (ROCKS(rank) - 1));

export function shape(d, rate, cut) { // -> the piece that is kept, not longer than cut
  const n = Math.min(d.length, Math.ceil(cut * rate)), o = new Float32Array(n), out = n * .55; for (let i = 0; i < n; i++) o[i] = d[i] * (i < out ? 1 : Math.cos((i - out) / (n - out) * Math.PI / 2) ** 2); return o;
}
export function createRecords({ get = bytes } = {}) {
  const raw = new Map(); // name -> promise of what came over the line; a sound that did not come is asked for again with the next fight
  return {
    // ready(name, buffer): put it with the other sounds. alive(): is this still the sound system it was asked for?
    want(id, ctx, ready, alive = () => true) {
      for (const [name, [file, cut]] of Object.entries(RECORDS[id] || {})) {
        if (!raw.has(file)) { const p = get(new URL('../assets/spell/' + file + '.mp3', import.meta.url).href, { more: { priority: 'low' } }); raw.set(file, p); p.catch(() => raw.delete(file)); }
        raw.get(file).then(b => alive() && new Promise((ok, no) => { const p = ctx.decodeAudioData(b.slice(0), ok, no); p?.catch?.(() => {}); })).then(d => { if (!d || !alive()) return; const s = shape(d.getChannelData(0), d.sampleRate, cut), q = ctx.createBuffer(1, s.length, d.sampleRate); q.getChannelData(0).set(s); ready(name, q); }).catch(() => {});
      }
    },
  };
}
