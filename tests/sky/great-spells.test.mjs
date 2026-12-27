// Meteor Rain (8) and Sovereign's Verdict (37): what you see, the sounds you hear and the moment the rules count are the same moment; the recordings may be missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { meteor } from '../../web/sky/combat/view_spell_meteor.js';
import judge, { COURT } from '../../web/sky/combat/view_spell_judge.js';
import { sum } from '../../web/sky/combat/rt_spells.js';
import { warned } from '../../web/sky/combat/spell_sky.js';
import { RECORDS, LANDS, ROCKS, shape, createRecords } from '../../web/sky/combat/spell_records.js';
import { FILES } from '../../web/sky/files.js';
import '../../web/sky/combat/sound_spells.js';
import s1 from '../../web/sky/combat/sound_spell_1.js';
import s2 from '../../web/sky/combat/sound_spell_2.js';

const V = () => new T.Vector3(), quiet = () => new Promise(r => setTimeout(r, 5));
export function stub(extra = {}) { // the tools of spell_kit.js, counting instead of drawing
  const kicks = [], kit = { V, scene: new T.Scene(), camera: { position: new T.Vector3(0, 5, 8) }, back: new T.Vector3(0, .5, .87), right: new T.Vector3(1, 0, 0), up: new T.Vector3(0, .87, -.5), p: { x: 0, y: 0, z: 2, yaw: 0 }, low: true, reduced: false, age: 1, cam: { kick: k => kicks.push(k) }, kicks, marks: 0,
    ground: (x, z, y) => y, solid: () => true, palm: a => a.set(0, .2, 2), bone: a => a.set(0, 1, 2), byId: id => ({ id, x: 0, y: 0, z: 0 }), chest: a => a.set(0, 1, 0), tall: () => 1.6, broad: () => .6, ...extra };
  for (const k of ['style', 'flat', 'hoop', 'board', 'beam', 'ribbon', 'quad', 'fly', 'light', 'tint', 'stand']) kit[k] = (...a) => { for (const v of a.flat()) if (typeof v === 'number') assert.ok(Number.isFinite(v), k + ' gets ' + a.join()); kit.marks++; return kit; };
  return kit;
}
const fight = id => ({ t: 1, frame: 60, stats: { skills: [id] }, hero: { action: { skill: id, t: 0, contact: 1.4 } }, fields: [], warnings: [], enemies: [] });

test('Meteor Rain: rocks fall one by one, the last and biggest comes down when the blow counts', () => {
  for (const rank of [1, 2, 3, 4]) {
    const kit = stub(), F = fight(8); kit.F = F; const P = meteor(kit), mesh = kit.scene.children[0], ev = { skill: 8, rank, at: { x: 0, y: 0, z: 0 }, radius: 3, targets: [1] };
    assert.ok(mesh.userData.first, 'made ready before the first cast'); const sizes = [], big = new T.Matrix4(), s = V();
    P.event({ ...ev, stage: 'wind' }, F); for (let i = 1; i <= 144; i++) { F.t += 1 / 60; F.frame++; F.hero.action = i < 108 ? F.hero.action : null; if (F.hero.action) F.hero.action.t = i / 60; if (i === 84) P.event({ ...ev, stage: 'peak' }, F); P.step(F, 1 / 60); let m = 0; for (let j = 0; j < mesh.count; j++) { mesh.getMatrixAt(j, big); m = Math.max(m, s.setFromMatrixScale(big).x); } sizes.push(m); }
    assert.equal(kit.kicks.length, ROCKS(rank) + 1); assert.ok(kit.kicks.at(-1) > Math.max(...kit.kicks.slice(0, -1)) + 2, 'the last one shakes most');
    assert.ok(Math.max(...sizes) > .7 && sizes.indexOf(Math.max(...sizes)) < 84, 'the biggest rock is on its way before the blow'); assert.ok(mesh.count <= 20);
    P.clear(); assert.equal(mesh.visible, false); P.dispose(); assert.equal(kit.scene.children.length, 0);
  }
});
test('Meteor Rain: no rock makes a hole in the air over a ravine', () => {
  const kit = stub({ solid: x => x < 1.6 }), F = fight(8), holes = []; kit.F = F; const flat = kit.flat; kit.flat = (n, x, ...a) => { if (n === 'b_web') holes.push(x); return flat(n, x, ...a); }; const P = meteor(kit);
  P.event({ skill: 8, stage: 'wind', rank: 4, at: { x: 0, y: 0, z: 0 }, radius: 4.2, targets: [] }, F); F.hero.action = null; for (let i = 0; i < 78; i++) { F.t += 1 / 60; F.frame++; P.step(F, 1 / 60); } assert.ok(holes.length > 40); assert.ok(Math.max(...holes) < 1.6, 'at ' + Math.max(...holes));
});
test('Meteor Rain: while the lens stands in front of you no rock falls yet', () => {
  const kit = stub(), F = fight(8); kit.F = F; const P = meteor(kit), mesh = kit.scene.children[0]; P.event({ skill: 8, stage: 'wind', rank: 2, at: { x: 0, y: 0, z: 0 }, radius: 3, targets: [] }, F);
  for (let i = 0; i < 96; i++) { F.hero.action.t = Math.min(1.35, i / 60); P.step(F, 1 / 60); assert.equal(mesh.count <= 1, true); } assert.equal(kit.kicks.length, 0);
});
test('a warning of an animal is seen above what is left of your spell', () => {
  assert.equal(warned({ warnings: [] }), false); assert.equal(warned({}), false); assert.equal(warned({ warnings: [{ source: { cue: { light: true } } }] }), false);
  assert.equal(warned({ warnings: [{ source: { boss: 'raijin', cue: { light: true } } }] }), true); assert.equal(warned({ warnings: [{ source: { cue: { light: false } } }] }), true);
});
test('the small rocks land before the last one, and their sounds with them', () => {
  for (const rank of [1, 2, 3, 4]) {
    const at = LANDS(rank); assert.equal(at.length, ROCKS(rank)); assert.ok(at[0] > .6 && at.at(-1) < 1.3); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] > .06);
    for (const there of [true, false]) {
      const heard = [], S = { play: (id, name, vol, o) => { if (!there && name in RECORDS[8]) return false; heard.push([name, o?.lag || 0]); return true; }, loop: () => ({ stop() {}, vol() {}, rate() {} }) };
      s2.cue({ skill: 8, stage: 'start', rank }, {}, S); assert.deepEqual(heard.map(h => +(h[1] + .6).toFixed(3)), at.map(v => +v.toFixed(3))); assert.ok(heard.every(h => h[0] === (there ? 'small' : 'burst')));
      heard.length = 0; s2.cue({ skill: 8, stage: 'peak', rank }, {}, S); assert.equal(heard[0][0], there ? 'big' : 'burst');
    }
  }
});
test('the recordings are in the list of files; they come once, stay short, and a line that is gone breaks nothing', async () => {
  for (const id in RECORDS) for (const [file] of Object.values(RECORDS[id])) { assert.ok(FILES['spell/' + file + '.mp3'], file); assert.ok(existsSync(new URL('../../web/sky/assets/spell/' + file + '.mp3', import.meta.url))); }
  const d = shape(new Float32Array(3000).fill(1), 1000, .95); assert.equal(d.length, 950); assert.equal(d[0], 1); assert.ok(d.at(-1) < .001);
  const ctx = { decodeAudioData: (b, ok) => ok({ sampleRate: 1000, getChannelData: () => new Float32Array(3000).fill(.5) }), createBuffer: (c, n) => { const a = new Float32Array(n); return { length: n, getChannelData: () => a }; } };
  let asked = 0; const R = createRecords({ get: async (url, o) => { asked++; assert.equal(o.more.priority, 'low'); return new ArrayBuffer(8); } }), got = {};
  R.want(8, ctx, (n, b) => got[n] = b); R.want(8, ctx, (n, b) => got[n] = b); R.want(1, ctx, () => assert.fail()); await quiet(); assert.equal(asked, 2); assert.equal(got.small.length, 950); assert.equal(got.big.length, 3000);
  R.want(8, ctx, () => assert.fail('that sound system is gone'), () => false); await quiet();
  let tries = 0; const off = createRecords({ get: async () => { tries++; throw new Error('no line'); } }); off.want(8, ctx, () => assert.fail()); await quiet(); off.want(8, ctx, () => assert.fail()); await quiet(); assert.equal(tries, 4, 'asked again the next time');
});

test("Sovereign's Verdict: a sword for everybody it chose, still before the fall, in the ground at the blow, then gone", () => {
  const foes = [[2, 0], [-2, 1], [0, -3], [3, 3], [-4, 0], [1, 4], [0, 5], [5, 0], [40, 0]].map(([x, z], id) => ({ id, x, y: 0, z, hp: 5 }));
  for (const rank of [1, 2, 3, 4]) {
    const kit = stub({ byId: id => foes[id], ground: () => 0 }), F = fight(37); F.enemies = foes; F.hero.action.contact = .8; kit.F = F; const P = judge(kit), mesh = kit.scene.children[0], ids = foes.slice(0, COURT[rank]).map(e => e.id), ev = { skill: 37, rank, at: { x: 0, y: 0, z: 0 }, reach: 8, targets: ids }, m = new T.Matrix4(), v = V(), low = () => { let y = 99; for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); y = Math.min(y, v.setFromMatrixPosition(m).y); } return y; };
    assert.equal(COURT[rank], sum({ stats: { ranks: { 37: rank } } }, 37).targets, 'as many as the rules hit'); assert.ok(mesh.userData.first); P.event({ ...ev, stage: 'wind', targets: undefined }, F);
    for (let i = 0; i < 60; i++) { F.hero.action.t = Math.min(.77, i / 60); P.step(F, 1 / 60); } assert.equal(mesh.count, COURT[rank], 'the court behind you while the lens stands in front'); assert.equal(kit.kicks.length, 0);
    const still = []; for (let i = 1; i <= 150; i++) { F.t += 1 / 60; F.frame++; if (F.hero.action) F.hero.action.t = i / 60; if (i === 36) P.event({ ...ev, stage: 'pulse' }, F); if (i === 48) P.event({ ...ev, stage: 'peak' }, F); if (i === 66) F.hero.action = null; P.step(F, 1 / 60); assert.ok(mesh.count <= 20);
      if (i === 40) assert.equal(mesh.count, ids.length); if (i >= 38 && i <= 42) still.push(low()); if (i === 49) { assert.equal(mesh.count, ids.length); assert.ok(low() < 0, 'in the ground'); } }
    assert.ok(Math.max(...still) - Math.min(...still) < .02 && still[0] > .5, 'a breath of silence, above them'); assert.equal(kit.kicks.length, 1); assert.ok(mesh.count <= 1, 'nothing stays');
    P.clear(); P.dispose(); assert.equal(kit.scene.children.length, 0);
  }
});
test("Sovereign's Verdict: the swell stops for the silence, the blow has its own sound, and the formulas stand in", () => {
  for (const there of [true, false]) {
    const heard = [], ok = (id, name) => (there || !(name in RECORDS[37])) && heard.push(name) && true, S = { play: ok, loop: (id, name) => ok(id, name) ? { stop: () => heard.push('stop') } : null };
    for (const stage of ['wind', 'pulse', 'peak']) s1.cue({ skill: 37, stage, rank: 2 }, {}, S); assert.deepEqual(heard, there ? ['swell', 'stop', 'heart', 'fell'] : ['rise', 'stop', 'heart', 'struck']);
  }
});

test('the beasts really roar: the recording when it is there, the made sound when it is not', async () => {
  const sets = [(await import('../../web/sky/combat/sound_more_great.js')).default, (await import('../../web/sky/combat/sound_spell_2.js')).default, (await import('../../web/sky/combat/sound_more_hound.js')).default];
  for (const [id, real, made, ev] of [[48, 'beast', 'roar', { stage: 'pulse', rank: 1 }], [40, 'bear', 'growl', { stage: 'start', rank: 1 }], [57, 'beast', 'roar', { stage: 'pulse', n: 3 }]]) for (const there of [true, false]) {
    assert.ok(RECORDS[id][real]); const heard = [], S = { play: (i, name) => (there || !(name in RECORDS[id])) && !!heard.push(name), loop: () => null }, set = sets.find(s => s.ids.includes(id) && s.make[id]?.[made]);
    set.cue({ type: 'spell', skill: id, ...ev }, { hero: {}, stats: { ranks: { [id]: 1 } } }, S); assert.ok(heard.includes(there ? real : made), id + ' ' + there); assert.ok(!heard.includes(there ? made : real));
  }
});
