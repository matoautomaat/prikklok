// The first move of every kind: body, light, sound and words, all for the same move at the same moments; and the words of the
// events of the second fight round. Only the view: the rules have their own tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { OWN, REACT, REST, ownClip } from '../../web/sky/combat/view_own.js';
import { OWN_NOTES, ANSWER, EVENT_NOTES } from '../../web/sky/combat/sound_own.js';
import { TELLS, MORE, createTeacher, tellOf } from '../../web/sky/combat/tell_words.js';
import { createTells } from '../../web/sky/combat/view_tells.js';
import { sound } from '../../web/sky/combat/view_sound.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { CH, sample } from '../../web/sky/echo/beasts/_move.js';

const KINDS = { vonkel: 'wick', theepo: 'spout', porsela: 'snap', zijdra: 'ribbon', bambas: 'hops', mosso: 'caps', vliero: 'bank', tingel: 'chime', dakko: 'tile', geodor: 'ram', lumi: 'pause', inkra: 'whisker', kwaki: 'throat', zegella: 'bells', lotil: 'bloom', snippo: 'stamps', trommo: 'offbeat', oeli: 'eyes', lampio: 'tassel', sleet: 'lunge', mooguard: 'cleave',
  brinehound: 'saltleap', wreckclaw: 'anchorfall', reedwraith: 'reedspear', leafreaper: 'reaping', thornboar: 'bramblerun', eavesfang: 'stonefall', shroudwing: 'shroudsweep', weirfang: 'weirlunge', shearlynx: 'shearcross', hollowmount: 'carousel', hornlance: 'pike', ironyoke: 'maul', horncaptain: 'moonfall' }; // ONLY TO FIGHT
const BONES = ['head', 'neck', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'fr3', 'fr1', 'hr3', 'x_lid', 'wl1', 'wl3', 'wr3', 'x_bell_l', 'x_bell_r', 'x_tas', 'x_whisk_l', 'x_whisk_r', 'jaw', 'pl3', 'pr3', 'x_lamp', 'x_crest', 'wl2', 'wr2', 'b2', 'b4'];
function body() { const root = new T.Group(), mesh = new T.Mesh(); root.add(mesh); return { root, h: .6, r: .35, size: 1, tall: .6, body: { mesh, form: { rig: { by: Object.fromEntries(BONES.map((n, i) => [n, i])) } }, move: { gp: new Float64Array(BONES.length * 3).map((_, i) => .1 + i % 3 * .15) } } }; }
const pen = () => { const o = { n: 0 }; for (const k of ['stroke', 'loop', 'quad', 'bolt', 'speck', 'burst']) o[k] = (...a) => { o.n++; for (const v of a) if (v?.isVector3) assert.ok(Number.isFinite(v.x + v.y + v.z), k); else if (typeof v === 'number') assert.ok(Number.isFinite(v), k + ' ' + a.map(String).join(' ')); }; return o; };
const real = species => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, stats: { skills: [] }, enemies: [{ species, id: 'a', x: 0, y: 0, z: 3.4, max: 90000, drill: true }] }); return F; };

test('all of them have a name and a hint in two languages, short enough for one breath', () => {
  assert.deepEqual(Object.keys(TELLS).sort(), Object.values(KINDS).sort());
  for (const [id, [name, hint]] of [...Object.entries(TELLS), ...Object.entries(MORE)]) for (const [nl, zh] of [name, hint]) { assert.ok(nl.length < 57 && /^[\x20-\x7eéë]+$/.test(nl), id + ' ' + nl); assert.ok(/[\u4e00-\u9fff]/.test(zh) && !/[a-z]/i.test(zh) && zh.length < 22, id + ' ' + zh); }
});

test('every one: its real first move plays the same beats once at 60 and at 20 pictures a second, with a sound that exists', t => {
  let s = 7; t.mock.method(Math, 'random', () => (s = s * 16807 % 2147483647) / 2147483647); // the sparks fall the same every time
  for (const [species, id] of Object.entries(KINDS)) for (const each of [1, 3]) {
    const F = real(species), e = F.primary, ink = pen(), heard = [], tells = createTells(ink, { cue: q => heard.push(q) }, () => 0), B = body(); let q = null, i = 0, shown = 0, over = 0;
    for (; i < 900; i++) {
      F.step({}); F.hero.hp = F.hero.max; if (!q && e.cue) { q = e.cue; assert.equal(q.id, id, species); } if (q && e.cue !== q && (e.cue || !(e.open > 0) && over++ > 9)) break;
      if (q && i % each === 0) { const n = ink.n; tells.show(B, e, false); tells.draw(each / 60); shown += ink.n > n; }
    }
    assert.ok(q, species + ' never began'); if (!OWN[id]) continue;
    const want = OWN[id].beats({ lock: q.lock, side: q.side || 1, open: q.open }).map(b => b[1] + (b[3] || 0)), got = heard.filter(h => h.type === 'own').map(h => h.name + h.step);
    assert.deepEqual(got, want, species + ' ' + each); assert.ok(shown > 5, species + ' shows nothing');
    for (const h of heard) for (const n of OWN_NOTES[h.name](h.step)) assert.ok(n[0] > 20 && n[1] > 20 && n[2] > .01 && n[2] < .7 && n[3] > 0 && n[3] < .4, species + ' ' + h.name);
  }
});

test('the body: begins and ends at rest, is clearly different at the lock, and dives leave the height to the rules', () => {
  for (const [species, id] of Object.entries(KINDS)) if (OWN[id]) {
    const F = real(species), e = F.primary; while (!e.cue) F.step({}); const q = e.cue, B = body(), c = ownClip(B, e), at = t => { const o = new Float64Array(CH.length); sample(c, t, o); return o; };
    assert.equal(ownClip(B, e), c, species + ' is made once'); for (const v of at(0)) assert.equal(v, 0); for (const v of at(c.dur)) assert.ok(Math.abs(v) < 1e-9, species);
    const lock = at(q.lock); assert.ok(lock.reduce((n, v, i) => n + Math.abs(v) * (i > 11 ? 1 : 40), 0) > 20, species + ' stands still at the lock');
    if (q.move === 'dive') for (let t = q.lock + .02; t < 1; t += .05) assert.ok(at(t)[0] < .15, species + ' lifts itself twice');
    assert.ok(c.dur >= 1 + (q.open || 0), species + ' is back before its opening is over');
  }
});

test('Vliero dips the wing of the side it slips to', () => {
  const roll = side => { const o = new Float64Array(CH.length), e = { cue: { id: 'bank', lock: .37, side } }; sample(ownClip(body(), e), .3, o); return o[CH.indexOf('roll')]; };
  assert.ok(roll(1) < -20 && roll(-1) > 20);
});

test('answers and rest only use channels of a body that exists', () => {
  assert.deepEqual(Object.keys(REACT).sort(), Object.keys(KINDS).sort()); assert.deepEqual(Object.keys(REST).sort(), Object.keys(KINDS).sort()); for (const k in ANSWER) assert.ok(KINDS[k]);
});

test('the teacher speaks after the move, once per kind, and once more when it hit you; never in the middle of a warning', () => {
  const teach = createTeacher(), e = { species: 'dakko', cue: null }, F = { primary: e, events: [], result: null }, q = () => ({ own: true, id: 'tile', duration: 1, t: 0 });
  const move = (F, hurt) => { const said = []; e.cue = q(); said.push(teach(F, [])); e.cue.t = 1.2; if (hurt) said.push(teach(F, [{ type: 'hurt', from: e }])); assert.deepEqual(said.filter(Boolean), []); e.cue = null; return teach(F, []); };
  assert.equal(move(F), TELLS.tile[1]); assert.equal(move(F), null); assert.equal(move(F, true), TELLS.tile[1]); assert.equal(move(F, true), null);
  assert.equal(move({ ...F }), null, 'known in the next fight'); e.cue = q(); assert.equal(tellOf(e), TELLS.tile[0]); e.cue.own = false; assert.equal(tellOf(e), null);
});

test('who warns from behind is heard on that side first; without a panner everything still sounds', () => {
  for (const panner of [true, false]) {
    const pans = [], made = [], node = () => ({ connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 1 }, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: {} });
    const ctx = { currentTime: 1, sampleRate: 8000, createGain: node, createBiquadFilter: node, createOscillator: () => ({ ...node(), start() { made.push(1); }, stop() {} }), createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), createBufferSource: () => ({ ...node(), playbackRate: { value: 1 }, start() { made.push(1); }, stop() {} }) };
    if (panner) ctx.createStereoPanner = () => { const p = { pan: { value: 0 }, connect() {} }; pans.push(p); return p; };
    const s = sound({ tap: { ctx, sfx: {}, mus: {}, loud: 1, music: 1 } }, () => ({ x: -.8, back: true })), F = { player: {}, hero: {}, primary: {}, stats: { skills: [] }, warnings: [], enemies: [] };
    s.update(F); s.cue({ type: 'warn', shape: { move: 'pulse', source: {} }, from: {} }); assert.ok(made.length >= 4); if (panner) assert.ok(pans.length >= 4 && pans.every(p => p.pan.value < -.5)); const n = pans.length;
    s.cue({ type: 'perfect' }); assert.equal(pans.length, n, 'your own sounds stay in the middle');
    for (const [type, f] of Object.entries(EVENT_NOTES)) for (const e of [{ type, amount: 1, how: 'longer' }, { type, amount: 2, how: 'skip' }]) { const k = made.length; assert.ok(f(e).length); s.cue(e); assert.ok(made.length >= k); }
  }
});

// What the hint tells you to do, as somebody who starts a quarter of a second after the line stands still and walks, never dodges.
const S = Math.PI / 2, DO = { wick: [S, -S], spout: [S, -S], snap: [S * 1.5, -S * 1.5], ribbon: [S, -S, 2 * S], hops: [S, -S, 2 * S], caps: [2 * S], bank: ['low'], chime: [S, -S], tile: [S, -S], ram: [S, -S], pause: [S, -S, 2 * S], lunge: [S, -S], cleave: [S, -S],
  whisker: [S, -S], throat: ['low'], bells: ['jump'], bloom: ['jump'], stamps: ['back'], offbeat: [2 * S], eyes: [S, -S], tassel: [S * 1.5, -S * 1.5],
  saltleap: [S, -S], anchorfall: [S, -S], reedspear: [S, -S], reaping: [2 * S], bramblerun: [S, -S], stonefall: [S, -S], shroudsweep: [2 * S], weirlunge: [S, -S], shearcross: [2 * S], carousel: [S, -S], pike: [S, -S], maul: [2 * S], moonfall: [0] /* in under the pole, and out behind it */ };
test('whoever does what the hint says, on foot and a little late, is not hit; whoever stands still is', () => {
  const bad = [];
  for (const [species, id] of Object.entries(KINDS)) for (const far of [2, 2.6]) for (const how of ['stand', ...DO[id]]) for (const seed of [3, 17]) {
    const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, F = createCombat({ player: p, floor: () => 0, seed, stats: { skills: [], hp: 90000 }, enemies: [{ species, id: 'a', x: 0, y: 0, z: far, yaw: Math.PI, max: 90000, drill: true }] }), e = F.primary; e.rest = 0; let q = null, n = 0, air = -1, hurt = 0;
    for (let i = 0; i < 400; i++) {
      F.step({}); if (!q) { if (e.cue) q = e.cue; continue; } hurt += F.events.filter(v => v.type === 'hurt').length; if (e.cue !== q) break;
      const s = q.marks[0]; if (s.locked) n++; if (how === 'stand') continue;
      if (how === 'jump') { if (air < 0 && s.started) air = 0; if (air >= 0) { air++; const t = air / 60; p.y = Math.max(0, 10.3 * t - 13.5 * t * t); p.ground = !p.y; } continue; }
      if (n < 15) continue; const go = a => { p.x += Math.sin(a) * 7 / 60; p.z += Math.cos(a) * 7 / 60; };
      if (how === 'low') { const a = e.yaw + S * Math.sign(q.side || 1); if (Math.abs(p.x) < 2.6) go(a); }
      else if (how === 'back') { if (!s.done) { if (Math.hypot(p.x - s.x, p.z - s.z) < 2) go(S); } else if (Math.hypot(p.x - s.x, p.z - s.z) > .2) go(Math.atan2(s.x - p.x, s.z - p.z)); }
      else if (Math.hypot(p.x, p.z) < 3.4) go(how);
    }
    if (how === 'stand' ? !hurt : hurt) bad.push([id, far, typeof how === 'number' ? Math.round(how * 57.3) : how, seed, hurt].join(' '));
  }
  assert.deepEqual(bad, []);
});
