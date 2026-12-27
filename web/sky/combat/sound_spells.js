// The sounds of the eighteen spells: worked out by formulas, no recordings. Every file with spells gives
//   { ids, make: { 21: { rush: () => Float32Array, ... } }, cue(ev, F, S), step?(F, dt, S) }
// make: only what stands under the spells of your set is worked out, one a picture, before you can use it. cue: every `spell` event of its ids.
// files: { 53: { take: address } } recordings, asked for in the background as soon as the spell is in your set; S.play() of one gives false until it is there.
//   S.play(id, name, vol = .5, { lag, rate, pan }) once · S.loop(id, name, vol) -> { vol(v, s), rate(r, s), stop(s) } (null without sound)
import one from './sound_spell_1.js';
import two from './sound_spell_2.js';
import three from './sound_spell_3.js';
import four from './sound_spell_4.js';
import { SOUNDS } from './sound_spells_more.js';
import { createAbove, great } from './sound_above.js';
import small, { take } from './sound_small.js';
import { adds, sounds } from './added.js';
import { bytes } from '../fetch.js';
import { createRecords } from './spell_records.js';
import { desk } from './sound_level.js'; // HIT
import { RATE, air, grain, wave } from './sound_wave.js';
import { away } from './sound_away.js';
export { RATE };
const SETS = [one, two, three, four, ...SOUNDS, small];
export const HEARD = new Set(SETS.flatMap(s => s.ids));

export { grain, wave, air, fall, ring } from './sound_wave.js';
const { min, max } = Math;

export function createSpellSound(audio, { get = url => bytes(url, { more: { priority: 'low' } }), records = createRecords() } = {}) {
  const store = new Map(), queue = [], out = new Set(); const above = createAbove(audio); let home = null, bus = null, top = null, fight = null, known = ''; const held = new Set();
  const open = () => { const t = audio?.tap; if (!t?.ctx || !t.loud) return null; if (home !== t.ctx) { home = t.ctx; store.clear(); held.clear(); known = ''; bus = home.createGain(); bus.gain.value = 1; bus.connect(desk(t).small); /* HIT: one limiter for all */ top = home.createGain(); top.gain.value = 1; top.connect(desk(t).great); } return t; };
  function buffer(id, name) {
    const key = id + name; if (store.has(key)) return store.get(key); const f = SETS.find(s => s.make[id]?.[name])?.make[id][name]; return f ? put(id, name, f) : null;
  }
  function put(id, name, f) { let b = null; try { const d = f(); b = home.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); } catch { b = null; } store.set(id + name, b); return b; }
  const asked = new Map(); // address -> what came, still packed: it outlives a new AudioContext
  function fetchAll(id) {
    for (const s of SETS) for (const [name, url] of Object.entries(s.files?.[id] || {})) { const ctx = home; if (store.has(id + name)) continue; if (!asked.has(url)) { const p = get(url); p.catch(() => asked.delete(url)); asked.set(url, p); }
      asked.get(url).then(d => new Promise((ok, no) => { ctx.decodeAudioData(d.slice(0), ok, no)?.then?.(ok, no); })).then(b => { if (ctx === home) store.set(id + name, b); }).catch(() => {}); } // without it the made sound plays
  }
  function node(id, name, vol, { lag = 0, rate = 1, pan = 0 } = {}, loop = false) {
    if (!open() || !store.has(id + name)) return null; const b = store.get(id + name); if (!b) return null; // never worked out in the middle of a spell
    const kind = great(id) ? 'great' : 'small', to = kind === 'great' ? top : bus, s = home.createBufferSource(), g = home.createGain(); s.buffer = b; s.loop = loop; if (s.playbackRate) s.playbackRate.value = rate; g.gain.value = loop ? 0 : vol; s.connect(g);
    if (pan && home.createStereoPanner) { const q = home.createStereoPanner(); q.pan.value = max(-1, min(1, pan)); g.connect(q); q.connect(to); } else g.connect(to); if (!loop && !desk(audio.tap).claim(kind, vol, s, g, home.currentTime + lag, home.currentTime + lag + (b.duration || 1) / rate)) return null; /* HIT */ s.start(home.currentTime + lag); return { s, g };
  }
  const S = {
    play(id, name, vol = .5, o) { const r = take(id, name, n => store.get(id + n)); return !!(r ? node(id, r.name, vol, { ...o, rate: (o?.rate || 1) * r.rate }) : node(id, name, vol, o)); }, // five ordinary spells: the recording, as soon as it is there
    loop(id, name, vol = .4, once = false) { // once: held like a loop, so that it can be stopped, but it does not begin again
      const q = node(id, take(id, name, n => store.get(id + n))?.name || name, vol, {}, true); if (!q) return null; if (once) q.s.loop = false; const ctx = home; q.g.gain.setTargetAtTime(vol, ctx.currentTime, .02);
      const h = { on: true, vol: (v, s = .04) => h.on && q.g.gain.setTargetAtTime(v, ctx.currentTime, s), rate: (r, s = .05) => h.on && q.s.playbackRate?.setTargetAtTime?.(r, ctx.currentTime, s),
        stop(s = .05) { if (!h.on) return; h.on = false; held.delete(h); q.g.gain.setTargetAtTime(0, ctx.currentTime, s / 2); try { q.s.stop(ctx.currentTime + s * 3); } catch { /* the page closed its sound */ } } };
      held.add(h); return h;
    },
  };
  const extra = sounds({ wave, air, grain }), added = ev => { const key = 'added' + ev.added; if (!store.has(key)) { const d = extra[ev.added](), b = home.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); store.set(key, b); } S.play('added', ev.added, .4); };
  return {
    update(F, dt, events, still) {
      above.update(F, dt, events, still);
      if (F !== fight || still) { for (const h of [...held]) h.stop(.04); fight = F; } if (!F) return; if (!open()) return;
      const want = (F.stats?.skills || []).join(); if (want !== known) { known = want; queue.length = 0; const c = home; for (const id of F.stats.skills) records.want(id, c, (name, b) => store.set(id + name, b), () => home === c); for (const id of F.stats.skills) for (const s of SETS) for (const name in s.make[id] || {}) if (!store.has(id + name)) queue.push([id, name]); for (const id of F.stats.skills) fetchAll(id); }
      if (queue.length && !away.feed('spell', queue, out, { key: q => q[0] + q[1], how: q => q, has: k => store.has(k), put: (q, d) => home && put(...q, () => d) })) { const t = performance.now(); do buffer(...queue.shift()); while (queue.length && performance.now() - t < 2); }
      for (const ev of events) if (ev.type === 'spell') for (const s of SETS) if (s.ids.includes(ev.skill)) { try { s.cue(ev, F, S); } catch (e) { console.error('spell sound', e); } }
      const more = events.find(adds); if (more) added(more); // once, however many were hit
      if (!still) for (const s of SETS) s.step?.(F, dt, S);
    },
    stop() { above.update(null, 0, []); for (const h of [...held]) h.stop(.04); }, get waiting() { return queue.length + out.size; }, S,
  };
}
