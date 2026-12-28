// WOLKENTUIN: the sound. The band is read as notes, the machine runs on a pretend AudioContext: nobody has to listen for these.
//   node --test tests/sky/sound.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AREAS, KINDS, TUNES, createBand, penta } from '../../web/sky/echo/music.js';
import { createAudio, place } from '../../web/sky/audio.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const dice = (s = 7) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
// lets the band play for that long; every note with its time
function hear(want, seconds, R = dice(), band = createBand(R)) {
  const l = []; let t = 0; band.want(want); while (t < seconds) t += band.tick((what, midi, vol, len, o) => l.push({ what, midi, vol, len, t: t + (o.at || 0), to: o.to }));
  return Object.assign(l, { band });
}
const inKey = (midi, key) => [0, 2, 4, 7, 9].includes((((midi - key) % 12) + 12) % 12);

test('every place, hour and weather: five notes, soft, inside the instruments, never a crowd', () => {
  for (const area in AREAS) for (const phase of ['morning', 'noon', 'dusk', 'night']) for (const weather of ['clear', 'breeze', 'rain', 'storm', 'mist']) {
    const l = hear({ mode: 'walk', area, phase, weather, full: 0.7 }, 150), who = `${area} ${phase} ${weather}`; assert.ok(l.length > 40, who + ' plays');
    for (const n of l) { assert.ok(n.vol > 0 && n.vol < 0.62, `${who} ${n.what} ${n.vol}`); if (n.midi) { assert.ok(inKey(n.midi, AREAS[area].key), `${who}: ${n.what} ${n.midi}`); assert.ok(n.midi > 28 && n.midi < 104, `${who} ${n.midi}`); } }
    for (const n of l) if (l.filter(q => Math.abs(q.t - n.t) < 0.02).length > 9) assert.fail(who + ': too much at once');
  }
});
test('there is rest: between the phrases nobody sings for a while, and the night is quieter than the morning', () => {
  let dark = 0, light = 0; for (const area in AREAS) {
    const l = hear({ mode: 'walk', area, phase: 'noon' }, 400), sung = l.filter(n => n.to === 'lead').map(n => n.t), gaps = sung.map((t, i) => (sung[i + 1] ?? t) - t);
    assert.ok(Math.max(...gaps) > 9, area + ' takes a breath'); assert.ok(gaps.filter(g => g > 6).length >= 4, area + ' more than once'); assert.ok(Math.max(...gaps) < 50, area + ' comes back');
    const night = hear({ mode: 'walk', area, phase: 'night' }, 400), day = hear({ mode: 'walk', area, phase: 'morning' }, 400); dark += night.length; light += day.length; assert.ok(night.length < day.length * 1.05, area + ' at night'); assert.ok(!night.some(n => n.to === 'drum'), 'no drum at night');
  } assert.ok(dark < light * 0.75, `${dark} of ${light}`);
});
test('it does not repeat itself, and every place has a tune of its own', () => {
  const tune = area => hear({ mode: 'walk', area, phase: 'noon' }, 45).filter(n => n.to === 'lead').slice(0, 8).map(n => n.midi - AREAS[area].key).join(' '); assert.equal(new Set(Object.keys(AREAS).map(tune)).size, 7);
  const l = hear({ mode: 'walk', area: 'camp', phase: 'noon' }, 900).filter(n => n.to === 'lead'), part = i => l.slice(i, i + 24).map(n => n.midi).join(' '); assert.equal(new Set([0, 24, 48, 72, 96].map(part)).size, 5);
});
test('walking into another place: the old bar ends, the new pad comes in, and neighbours share four of the five notes', () => {
  const band = createBand(dice()), at = (want, s) => hear(want, s, null, band); at({ mode: 'walk', area: 'meadow', phase: 'noon' }, 20.1); const l = at({ area: 'falls' }, 12);
  assert.equal(band.area, 'falls'); assert.ok(l.some(n => n.what === 'st' && n.t < 4), 'the pad within a bar'); assert.ok(l.filter(n => n.t > 4 && n.midi).every(n => inKey(n.midi, AREAS.falls.key)));
  const keys = [...new Set(Object.values(AREAS).map(a => a.key))]; for (const k of keys) assert.ok([0, 2, 4, 7, 9].filter(s => inKey(k + s, 62)).length >= 4);
});
test('battle, won, lost and silence', () => {
  const l = hear({ mode: 'battle' }, 30); assert.ok(l.filter(n => n.to === 'drum').length > 40); assert.ok(l.length > hear({ mode: 'walk', phase: 'noon' }, 30).length);
  for (const mode of ['win', 'lose']) { const q = hear({ mode }, 3).filter(n => n.to === 'lead'); assert.ok(q.length >= 2 && q[0].t < 0.1, mode + ' answers at once'); } assert.equal(hear({ mode: '' }, 20).length, 0);
});
test('a place with music of its own: the calm music stays away, a battle is still heard', () => {
  const a = createAudio(), asked = [], m = a.music; a.music = function (k) { asked.push(k); return m.call(this, k); }; a.quiet = true; a.music('race'); assert.deepEqual(asked, ['race', 'off']); a.music('battle'); assert.equal(asked.length, 3); a.music(null); assert.equal(asked.at(-1), 'off'); a.quiet = false; a.music('race'); assert.equal(asked.at(-1), 'race'); a.dispose?.();
});
test('the small tunes fit the key of the moment', () => {
  for (const name in TUNES) for (const key of [55, 57, 62]) { const l = []; TUNES[name]((what, midi, vol, len, o) => l.push({ what, midi, vol, at: o.at || 0, to: o.to }), key, name === 'song_note' ? { pitch: 1.25, q: 3 } : undefined); assert.ok(l.length && l.length < 24, name); for (const n of l) { assert.equal(n.to, 'hand'); assert.ok(n.vol > 0 && n.vol < 1 && n.at >= 0); if (n.midi) assert.ok(inKey(n.midi, key), `${name} ${n.midi}`); } }
  const beats = []; TUNES.song_start((what, m, v, l, o) => what === 'd_fr' && v > 0.15 && beats.push(o.at), 62); assert.deepEqual(beats.map(b => +b.toFixed(2)), [0.3, 1.3, 2.3, 3.3, 4.3], 'the heart beats where the taps are');
});

/* ---------- the machine, on a pretend AudioContext ---------- */
function pretend() {
  let now = 0; const live = new Set(), par = () => { const p = { value: 0 }; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues']) p[k] = (...a) => { assert.ok(a.every(Number.isFinite), k + ' ' + a); return p; }; return p; };
  const node = () => ({ connect(q) { assert.ok(q); return q; }, disconnect() {}, gain: par(), pan: par(), frequency: par(), Q: par(), delayTime: par(), threshold: par(), ratio: par(), attack: par(), release: par(), knee: par(), playbackRate: par() });
  const ctx = { state: 'running', sampleRate: 48000, destination: {}, get currentTime() { return now; }, resumed: 0, async suspend() { ctx.state = 'suspended'; }, async resume() { ctx.resumed++; ctx.state = 'running'; }, async close() { ctx.state = 'closed'; },
    createBuffer: (c, n, r) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { length: n, numberOfChannels: c, duration: n / r, getChannelData: i => d[i] }; },
    createBufferSource() { const s = node(); Object.assign(s, { end: 1e9, start(t = 0) { s.t = t; live.add(s); if (!s.loop && s.buffer) s.end = t + s.buffer.duration; }, stop(t = now) { s.end = Math.min(s.own ??= s.end, t); /* as in a browser: the last word counts, also when it is later */ } }); return s; },
    pass(dt) { now += dt; for (const s of [...live]) if (s.end <= now) { live.delete(s); s.onended?.(); } }, sounding: () => [...live].filter(s => s.t <= now).length };
  for (const k of ['Gain', 'StereoPanner', 'WaveShaper', 'DynamicsCompressor', 'BiquadFilter', 'Convolver', 'Delay']) ctx['create' + k] = node; return ctx;
}
const ctx = pretend(), audio = createAudio(ctx), T = audio.test; T.bake(); after(() => audio.close());
const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ground: { look: 'grass' } }, step = (s, each) => { for (let t = 0; t < s; t += 0.05) { ctx.pass(0.05); each?.(); audio.flow(me, 0.05); T.pump(ctx.currentTime + 0.5); } };

test('every sound the other files ask for exists', async () => {
  await import('../../web/sky/echo/dance.js'); // it adds its own loop to TUNES when the dances are fetched
  const dir = new URL('../../web/sky/', import.meta.url), read = d => readdirSync(new URL(d, dir)).filter(f => f.endsWith('.js')).map(f => [d + f, readFileSync(new URL(d + f, dir), 'utf8')]), asked = new Map();
  for (const [f, s] of [...read(''), ...read('echo/')]) if (!/audio\.js|music\.js|net\.js/.test(f)) for (const m of s.matchAll(/(?:audio\??\.play\??\.\(|\bS\.say\(|\bsnd\(|\bsound\((?:\w+, )?|\bsay\()'([a-z_0-9]+)'(?=[,)])/g)) if (!/ui\.$/.test(s.slice(0, m.index))) asked.set(m[1], f);
  assert.ok(asked.size > 25, 'found ' + asked.size); const ok = n => T.names.includes(n) || T.names.includes('ui_' + n) || Object.hasOwn(TUNES, n) || KINDS.includes(n) || n === 'land', /* play('land') is the landing: it picks land_<ground> itself */ LAND = /^echo\/(fair|haunt|castle|travel|lands_sound)/; assert.deepEqual([...asked].filter(([n, f]) => !ok(n) && !LAND.test(f)), []);
  for (const s of SPECIES) { assert.ok(ok('sign_' + s.ability), s.ability); for (const k of ['call', 'happy', 'notice', 'yawn']) assert.ok(T.names.includes(`v_${s.id}_${k}`), s.id + ' ' + k); }
});
// One afternoon with these dice, also for the desk itself: the same number gives the same afternoon again.
function afternoon(seed) {
  const real = Math.random; Math.random = dice(seed * 7919 + 1); const ctx = pretend(), audio = createAudio(ctx), T = audio.test; T.bake();
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ground: { look: 'grass' } }, step = (s, each) => { for (let t = 0; t < s; t += 0.05) { ctx.pass(0.05); each?.(); audio.flow(me, 0.05); T.pump(ctx.currentTime + 0.5); } };
  try {
    step(3); assert.equal(T.notes.length, 0); const R = dice(seed + 3), ids = SPECIES.map(s => s.id), areas = Object.keys(AREAS), odd = ['gem', 'check', 'gong', 'finish', 'hit', 'dive', 'sign_wickdash', 'arrive', 'arrive_in', 'song_start', 'song_note', 'crystal_yes', 'crystal_no', 'friend', 'pick', 'find', 'chest', 'confetti'];
    place.C = { falls: [{ x: 3, y: 5, z: 3, w: 3, drop: 5 }], water: [{ x: -4, y: 0, z: 0, blobs: [[0, 0, 2]] }], solids: [] }; audio.music('race'); let top = 0, sum = 0, n = 0;
    step(240, () => { me.vz = R() < 0.5 ? 6 : me.vz; if (R() < 0.02) me.vz = 0; if (R() < 0.2) audio.on({ type: 'echo', kind: KINDS[(R() * 7) | 0], species: ids[(R() * 12) | 0], stage: (R() * 2) | 0, x: R() * 10, y: 0, z: R() * 10, vol: R() }, me, {}); if (R() < 0.06) audio.play(odd[(R() * odd.length) | 0], { zone: areas[(R() * 7) | 0], pitch: 1.25, vol: R(), time: 1 }); if (R() < 0.01) audio.sky({ phase: ['morning', 'noon', 'dusk', 'night'][(R() * 4) | 0], weather: ['clear', 'rain', 'storm', 'mist'][(R() * 4) | 0], k: R() }); if (R() < 0.01) audio.zone(1, areas[(R() * 7) | 0]); if (R() < 0.005) audio.music(['battle', 'win', null][(R() * 3) | 0]); top = Math.max(top, T.live()); sum += T.live(); n++; });
    assert.ok(top <= 24, `dice ${seed}: at most ${top}`); assert.ok(sum / n > 4, `dice ${seed}: and there was something to hear`); audio.music('off'); audio.sky({ phase: 'noon', weather: 'clear' }); me.vz = 0; place.C = null; step(40); assert.equal(T.notes.length, 0); assert.ok(T.voices.length <= 3 && T.loops.size <= 3, `${T.voices.length} ${T.loops.size}`);
  } finally { Math.random = real; place.C = null; audio.close(); }
}
// All but 0 once went over: wind or water came in while it was full, or a tune that was written ahead began among sounds that had not counted on it.
test('silent until it is asked, then a wild afternoon: never more than 24 things at once, nothing stays behind', () => { for (const seed of [0, 20, 38, 48, 94, 109, 128, 149]) afternoon(seed); });
test('a voice comes from where the creature is; the grown one is lower; far away there is nothing', () => {
  const say = (x, z, stage) => { step(3); T.voices.length = 0; audio.on({ type: 'echo', kind: 'call', species: 'mosso', stage, x, y: 0, z, vol: 0.8 }, me, {}); return T.voices.find(v => v.key === 'v_mosso'); };
  const near = say(0, -2, 0), far = say(0, -14, 0); assert.ok(near && far && near.level > far.level * 2); assert.ok(say(0, -2, 1).dur > near.dur * 1.15, 'lower and longer'); assert.equal(say(0, -60, 0), undefined);
});
test('one short fight after another: what was hushed stops, it is not put off again and again', () => {
  const real = Math.random; Math.random = dice(5); try { audio.music('walk'); step(14); const top = []; for (let i = 0; i < 24; i++) { audio.music('battle'); step(.3); audio.music('walk'); step(2.2); top.push(T.notes.length); } assert.ok(Math.max(...top.slice(12)) <= Math.max(...top.slice(0, 6)) + 4, 'it grows: ' + top); } finally { Math.random = real; audio.music('walk'); step(8); }
});
test('befriending: the band puts its hands down, and comes back afterwards', () => {
  audio.music('walk'); step(12); assert.ok(T.notes.some(n => !n.own)); audio.play('song_start'); step(3); assert.ok(!T.notes.some(n => !n.own)); audio.play('crystal_yes'); audio.play('finish'); assert.ok(!T.voices.some(v => v.key === 'finish'), 'one joy is enough'); step(12); assert.ok(T.notes.some(n => !n.own));
});
test('the phone goes to sleep and wakes up; volume 0 costs nothing; closing is for good', async () => {
  audio.suspend(); await new Promise(r => setTimeout(r, 90)); assert.equal(ctx.state, 'suspended'); audio.resume(); await new Promise(r => setTimeout(r, 5)); assert.equal(ctx.state, 'running'); step(4); assert.ok(T.notes.length);
  ctx.state = 'interrupted'; const n = ctx.resumed; audio.unlock(); assert.equal(ctx.resumed, n + 1, 'a touch wakes it on an iPhone'); await 0; audio.set({ music: 0, sfx: 0 }); step(12); assert.equal(T.notes.length, 0);
  audio.close(); for (const f of [() => audio.play('gem'), () => audio.play('arrive', { zone: 'camp' }), () => audio.music('walk'), () => audio.flow(me, 0.1), () => audio.unlock(), () => audio.suspend(), () => audio.resume(), () => audio.on({ type: 'jump' }, me, {})]) assert.doesNotThrow(f);
});
