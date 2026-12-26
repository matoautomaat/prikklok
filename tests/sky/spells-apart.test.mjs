// Can you tell the spells apart, also with closed eyes? Every spell is played in the rules, what its sounds ask for is laid together,
// and the shape of it (which pitches, when) is compared with every other. And: a spell is never louder than the shout that goes with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { HEARD, RATE } from '../../web/sky/combat/sound_spells.js';
import { LEVEL, WHOLE } from '../../web/sky/combat/sound_level.js';
import { OWN } from '../../web/sky/combat/view_spells.js';
import { ADDED, LASTS, adds, createAdded, sounds } from '../../web/sky/combat/added.js';
import * as tools from '../../web/sky/combat/sound_spells.js';
import { SOUNDS } from '../../web/sky/combat/sound_spells_more.js';
import one from '../../web/sky/combat/sound_spell_1.js';
import two from '../../web/sky/combat/sound_spell_2.js';
import three from '../../web/sky/combat/sound_spell_3.js';
import four from '../../web/sky/combat/sound_spell_4.js';
import air from '../../web/sky/combat/view_more_air.js';

const SETS = [one, two, three, four, ...SOUNDS], LONG = 2.6, made = {}, get = (id, n) => made[id + n] ??= SETS.find(s => s.make[id]?.[n]).make[id][n]();
const start = id => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [[0, 2.4], [1.4, 3], [-1.6, 3.4]].map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: 2 }, shield: true } }); for (const e of F.enemies) { e.hp = e.max = 9000; e.rest = 999; } F.hero.charge[id] = 99; F.hero.hp = 600; return F; };
const loops = new Map();
function hear(id) {
  const F = start(id), mix = new Float32Array(RATE * (LONG + 3)), live = new Set(); let t = 0, open = 0;
  const S = { play(i, n, vol = .5, { lag = 0, rate = 1 } = {}) { if (SETS.some(s => s.files?.[i]?.[n]) || !SETS.some(s => s.make[i]?.[n])) return false; /* a recording that is not there yet, as in the game: the made sound is measured */ const d = get(i, n); for (let k = 0, o = Math.round((t + lag) * RATE); o < mix.length; k++, o++) { const q = k * rate | 0; if (q >= d.length) break; mix[o] += d[q] * vol; } return true; },
    loop(i, n, v) { if (!SETS.some(s => s.make[i]?.[n])) return null; const h = { d: get(i, n), p: 0, v, r: 1, vol(x) { h.v = x; }, rate(x) { h.r = x; }, stop() { live.delete(h); } }; live.add(h); open++; return h; } };
  for (let k = 0; k < LONG * 60 + 60; k++) {
    F.step({ skill: k ? 0 : id, attack: [16, 40, 42, 52].includes(id) && k > 25 && k % 24 === 0 }); t = k / 60;
    for (const e of F.events) if (e.type === 'spell') for (const s of SETS) if (s.ids.includes(e.skill)) s.cue(e, F, S); for (const s of SETS) s.step?.(F, 1 / 60, S);
    for (const h of live) for (let i = 0, o = Math.round(t * RATE); i < RATE / 60; i++) { mix[o + i] += h.d[(h.p | 0) % h.d.length] * h.v; h.p += h.r; }
  }
  for (const s of SETS) s.step?.(start(id), 1 / 60, S); loops.set(id, [open, live.size]); return mix.subarray(0, RATE * LONG);
}
// fourteen bands of pitch, a tenth of a second at a time, from the first sound on
const N = 1024, EDGE = [60, 95, 140, 200, 290, 410, 580, 800, 1100, 1500, 2100, 3000, 4300, 6500, 11000], C = Float64Array.from({ length: N }, (_, i) => Math.cos(2 * Math.PI * i / N)), Z = Float64Array.from({ length: N }, (_, i) => Math.sin(2 * Math.PI * i / N));
function shape(x) {
  const T = []; for (let k = 0; k < 26; k++) { const v = new Array(14).fill(0); for (const off of [0, 1100, 2200]) { const w = new Float64Array(N); for (let i = 0; i < N; i++) w[i] = (x[k * 3200 + off + i] || 0) * (.5 - .5 * C[i]);
    for (let b = 0; b < 14; b++) { const lo = Math.max(1, Math.round(EDGE[b] * N / RATE)), hi = Math.max(lo + 1, Math.round(EDGE[b + 1] * N / RATE)), st = Math.max(1, hi - lo >> 3); for (let q = lo; q < hi; q += st) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const j = q * i % N; re += w[i] * C[j]; im += w[i] * Z[j]; } v[b] += (re * re + im * im) * st; } } } T.push(v); }
  const top = Math.max(...T.flat()) + 1e-9, first = T.findIndex(v => Math.max(...v) > top * .003), D = [...T.slice(first), ...Array(first).fill(new Array(14).fill(0))].slice(0, 14).flat().map(v => Math.max(0, 1 + Math.log10(v / top + 1e-9) / 4)), m = D.reduce((a, b) => a + b) / D.length; return D.map(v => v - m);
}
const like = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y); };
const loud = x => { let top = 0; for (let k = 0; k + 3200 <= x.length; k += 800) { let s = 0; for (let i = 0; i < 3200; i++) s += x[k + i] ** 2; top = Math.max(top, Math.sqrt(s / 3200)); } return 20 * Math.log10(top * LEVEL.small * WHOLE); };
let seed = 7; const chance = Math.random; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; // some sounds vary a little by chance: here always the same
const ids = Object.keys(SPELLS).map(Number), sung = ids.filter(id => id !== 1), sound = new Map(sung.map(id => [id, hear(id)])); // 1 has four recordings (view_arc.js)
Math.random = chance;

test('every spell has a picture and a sound of its own', () => { for (const id of ids) { assert.ok(OWN.has(id), 'picture ' + id); assert.ok(id === 1 || HEARD.has(id), 'sound ' + id); } });
test('no two spells sound alike', () => {
  const form = new Map(sung.map(id => [id, shape(sound.get(id))])), near = []; for (const a of sung) for (const b of sung) if (a < b) { const k = like(form.get(a), form.get(b)); if (k > .82) near.push(`${a} and ${b}: ${k.toFixed(2)}`); } // 21 and 39 were .90, 15 and 19 .88
  assert.deepEqual(near, []);
});
test('a spell stays under the shout that goes with it, and can be heard', () => { // measured over a tenth of a second: the shout of a spell -15 dB, that of a great spell -11 to -9 (every voice)
  for (const id of sung) { const v = loud(sound.get(id)), most = SPELLS[id].class === 'ultimate' ? -13 : -16.5; assert.ok(v <= most, `${id} is ${v.toFixed(1)} dB, at most ${most}`); assert.ok(v > -31, `${id} is only ${v.toFixed(1)} dB`); }
});
test('what goes on while you fly stops when you are down or the fight is over', () => { for (const id of [20, 28]) { const [open, left] = loops.get(id); assert.ok(open >= 1, id + ' has a sound that goes on'); assert.equal(left, 0, id + ' goes on for ever'); } });

function paper() { // a kit that only counts
  const drawn = [], v = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, setY(y) { this.y = y; return this; }, copy(q) { return this.set(q.x, q.y, q.z); }, addScaledVector(q, k) { return this.set(this.x + q.x * k, this.y + q.y * k, this.z + q.z * k); }, sub(q) { return this.addScaledVector(q, -1); }, normalize() { const l = this.length() || 1; return this.set(this.x / l, this.y / l, this.z / l); }, length() { return Math.hypot(this.x, this.y, this.z); }, lerp(q, k) { return this.set(this.x + (q.x - this.x) * k, this.y + (q.y - this.y) * k, this.z + (q.z - this.z) * k); }, multiplyScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); } });
  const spots = l => l.forEach(p => assert.ok([p.x, p.y, p.z].every(Number.isFinite), 'a mark nowhere')), kit = { V: v, drawn, age: 0, low: true, p: { x: 0, y: 0, z: 0 }, right: v().set(1, 0, 0), up: v().set(0, 1, 0), back: v().set(0, 0, 1), ground: (x, z, y) => 0, chest: (o, e) => o.set(e.x, 1, e.z), bone: o => o.set(kit.p.x, kit.p.y + 1, kit.p.z), palm: o => o.set(kit.p.x, kit.p.y + 1, kit.p.z), tall: () => 1, broad: () => .5, light() {}, tint() {}, as: () => kit, style: () => kit, fly(o) { spots([o.at, o.v]); drawn.push('fly'); } };
  for (const n of ['board', 'beam', 'ribbon', 'flat', 'hoop', 'stand']) kit[n] = (name, p, q) => { if (n === 'beam') spots([p, q]); if (n === 'board') spots([p]); if (n === 'ribbon') spots(p); drawn.push(n + ':' + name); return kit; }; return kit;
}
test('the four that carry you: something to see from the first moment until you stand again, then nothing stays', () => {
  for (const id of [9, 20, 28, 33]) {
    const F = start(id), kit = paper(), it = air.make(kit), seen = []; kit.p = F.player;
    for (let k = 0; k < 560; k++) { F.step({ skill: k ? 0 : id, attack: id === 20 && k === 90 }); kit.age += 1 / 60; kit.drawn.length = 0; for (const e of F.events) if (e.type === 'spell' && e.skill === id) it.event(e, F); it.step(F, 1 / 60, F.hero); seen.push(kit.drawn.length); if (F.hero.flight) assert.ok(k < 8 || kit.drawn.length > 3, id + ' nothing at ' + k); assert.ok(kit.drawn.length < 90, id + ' draws ' + kit.drawn.length); }
    assert.ok(Math.max(...seen.slice(0, 20)) > 3, id + ' begins with something'); assert.equal(seen.at(-1), 0, id + ' leaves something behind');
  }
});
test('an added element: a small extra on who was hit, short, never too many, and nothing without it', () => {
  const kit = paper(), A = createAdded(kit), to = { id: 'a', x: 0, y: 0, z: 2 }, hit = (added, more) => ({ type: 'hit', skill: 52, to, amount: 9, added, ...more });
  A.see([hit(undefined), hit('nothing'), { ...hit('fire'), skill: 0 }, { ...hit('fire'), type: 'arc' }]); assert.equal(A.count, 0);
  for (const kind of ADDED) { A.see([hit(kind), hit(kind)]); assert.equal(A.count, 1, 'one for each body'); kit.drawn.length = 0; A.draw(1 / 60); assert.ok(kit.drawn.length > 0 && kit.drawn.length < 9); for (let t = 0; t < LASTS[kind]; t += 1 / 60) A.draw(1 / 60); assert.equal(A.count, 0); }
  A.see(Array.from({ length: 20 }, (_, i) => hit('fire', { to: { id: 'e' + i, x: i, y: 0, z: 0 } }))); assert.ok(A.count <= 6); A.clear(); assert.equal(A.count, 0); assert.ok(adds(hit('lightning')));
  const S = sounds(tools); for (const kind of ADDED) { const d = S[kind](); assert.ok(d.length < RATE / 2 && d.every(Number.isFinite)); }
});
