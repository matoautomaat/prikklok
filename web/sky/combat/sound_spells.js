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
import { adds, sounds } from './added.js';
import { bytes } from '../fetch.js';
import { createRecords } from './spell_records.js';
import { desk } from './sound_level.js'; // HIT
const SETS = [one, two, three, four, ...SOUNDS];
export const HEARD = new Set(SETS.flatMap(s => s.ids));

const { sin, exp, PI, min, max, abs } = Math, TAU = PI * 2;
export const RATE = 32000;
export const grain = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
// fn(t, st) -> sample; st: what it wants to remember. peak: how loud its loudest point may be. fade: seconds at the end (0 for a loop).
export function wave(seconds, fn, peak = .7, fade = .012) {
  const n = Math.ceil(seconds * RATE), o = new Float32Array(n), st = {}; let top = 1e-6;
  for (let i = 0; i < n; i++) { const v = fn(i / RATE, st) * (fade ? min(1, (n - i) / (fade * RATE)) : 1); o[i] = v; if (abs(v) > top) top = abs(v); }
  for (let i = 0; i < n; i++) o[i] *= peak / top; return o;
}
// Air: noise between two pitches (0..1, how fast each filter follows). r = grain(seed).
export const air = (st, r, up, down) => { const z = r(); st.a = (st.a || 0) + (z - (st.a || 0)) * up; st.b = (st.b || 0) + (st.a - (st.b || 0)) * down; return st.a - st.b; };
export const fall = (f0, f1, k, t) => sin(TAU * (f1 * t + (f0 - f1) * (1 - exp(-t * k)) / k)); // a tone that drops from f0 to f1
// A loop without a seam: the end is laid over the beginning.
export function ring(seconds, fn, peak = .6, lap = .15) { const all = wave(seconds + lap, fn, peak, 0), n = Math.ceil(seconds * RATE), m = all.length - n, o = all.slice(0, n); for (let i = 0; i < m; i++) { const k = i / m; o[i] = all[i] * Math.sqrt(k) + all[n + i] * Math.sqrt(1 - k); } return o; }

export function createSpellSound(audio, { get = url => bytes(url, { more: { priority: 'low' } }), records = createRecords() } = {}) {
  const store = new Map(), queue = []; let home = null, bus = null, fight = null, known = ''; const held = new Set();
  const open = () => { const t = audio?.tap; if (!t?.ctx || !t.loud) return null; if (home !== t.ctx) { home = t.ctx; store.clear(); held.clear(); known = ''; bus = home.createGain(); bus.gain.value = 1; bus.connect(desk(t).small); /* HIT: one limiter for all */ } return t; };
  function buffer(id, name) {
    const key = id + name; if (store.has(key)) return store.get(key); const f = SETS.find(s => s.make[id]?.[name])?.make[id][name]; if (!f) return null;
    let b = null; try { const d = f(); b = home.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); } catch { b = null; } store.set(key, b); return b;
  }
  const asked = new Map(); // address -> what came, still packed: it outlives a new AudioContext
  function fetchAll(id) {
    for (const s of SETS) for (const [name, url] of Object.entries(s.files?.[id] || {})) { const ctx = home; if (store.has(id + name)) continue; if (!asked.has(url)) { const p = get(url); p.catch(() => asked.delete(url)); asked.set(url, p); }
      asked.get(url).then(d => new Promise((ok, no) => { ctx.decodeAudioData(d.slice(0), ok, no)?.then?.(ok, no); })).then(b => { if (ctx === home) store.set(id + name, b); }).catch(() => {}); } // without it the made sound plays
  }
  function node(id, name, vol, { lag = 0, rate = 1, pan = 0 } = {}, loop = false) {
    if (!open() || !store.has(id + name)) return null; const b = store.get(id + name); if (!b) return null; // never worked out in the middle of a spell
    const s = home.createBufferSource(), g = home.createGain(); s.buffer = b; s.loop = loop; if (s.playbackRate) s.playbackRate.value = rate; g.gain.value = loop ? 0 : vol; s.connect(g);
    if (pan && home.createStereoPanner) { const q = home.createStereoPanner(); q.pan.value = max(-1, min(1, pan)); g.connect(q); q.connect(bus); } else g.connect(bus); if (!loop && !desk(audio.tap).claim('small', vol, s, g, home.currentTime + lag, home.currentTime + lag + (b.duration || 1) / rate)) return null; /* HIT */ s.start(home.currentTime + lag); return { s, g };
  }
  const S = {
    play(id, name, vol = .5, o) { return !!node(id, name, vol, o); },
    loop(id, name, vol = .4) {
      const q = node(id, name, vol, {}, true); if (!q) return null; const ctx = home; q.g.gain.setTargetAtTime(vol, ctx.currentTime, .02);
      const h = { on: true, vol: (v, s = .04) => h.on && q.g.gain.setTargetAtTime(v, ctx.currentTime, s), rate: (r, s = .05) => h.on && q.s.playbackRate?.setTargetAtTime?.(r, ctx.currentTime, s),
        stop(s = .05) { if (!h.on) return; h.on = false; held.delete(h); q.g.gain.setTargetAtTime(0, ctx.currentTime, s / 2); try { q.s.stop(ctx.currentTime + s * 3); } catch { /* the page closed its sound */ } } };
      held.add(h); return h;
    },
  };
  const extra = sounds({ wave, air, grain }), added = ev => { const key = 'added' + ev.added; if (!store.has(key)) { const d = extra[ev.added](), b = home.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); store.set(key, b); } S.play('added', ev.added, .4); };
  return {
    update(F, dt, events, still) {
      if (F !== fight || still) { for (const h of [...held]) h.stop(.04); fight = F; } if (!F) return; if (!open()) return;
      const want = (F.stats?.skills || []).join(); if (want !== known) { known = want; queue.length = 0; const c = home; for (const id of F.stats.skills) records.want(id, c, (name, b) => store.set(id + name, b), () => home === c); for (const id of F.stats.skills) for (const s of SETS) for (const name in s.make[id] || {}) if (!store.has(id + name)) queue.push([id, name]); for (const id of F.stats.skills) fetchAll(id); }
      if (queue.length) { const t = performance.now(); do buffer(...queue.shift()); while (queue.length && performance.now() - t < 2); }
      for (const ev of events) if (ev.type === 'spell') for (const s of SETS) if (s.ids.includes(ev.skill)) { try { s.cue(ev, F, S); } catch (e) { console.error('spell sound', e); } }
      const more = events.find(adds); if (more) added(more); // once, however many were hit
      if (!still) for (const s of SETS) s.step?.(F, dt, S);
    },
    stop() { for (const h of [...held]) h.stop(.04); }, get waiting() { return queue.length; }, S,
  };
}
