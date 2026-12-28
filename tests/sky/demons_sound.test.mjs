// What you hear in the dark halls: every sound is sound, a falling crowd does not become noise, the layers follow the fight and stop with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES, MOST, AT_ONCE, RATE, level, createWicksSound } from '../../web/sky/combat/sound_wicks.js';

const param = v => ({ value: v, setTargetAtTime() {}, cancelScheduledValues() {} });
function fake() {
  const made = [], node = o => ({ connect() {}, disconnect() {}, ...o }), ctx = { currentTime: 0, createGain: () => node({ gain: param(1) }), createBuffer: (c, n, r) => ({ duration: n / r, getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => { const s = node({ playbackRate: param(1), start() { s.on = true; }, stop() { s.on = false; } }); made.push(s); return s; } };
  return { made, ctx, audio: { tap: { ctx, loud: true, sfx: node({}) } } };
}
const foe = (o = {}) => ({ hp: 10, near: 3, ...o }), fight = (...l) => ({ hero: { hp: 100, max: 100 }, enemies: l });

test('every sound: numbers, never over the top, not empty, and the loops close', () => {
  for (const [k, f] of Object.entries(RECIPES)) { const d = f(); let top = 0, sum = 0; for (const v of d) { assert.ok(Number.isFinite(v), k); top = Math.max(top, Math.abs(v)); sum += v * v; } assert.ok(top <= .96 && top > .3, `${k} ${top}`); assert.ok(Math.sqrt(sum / d.length) > .01, k); assert.ok(d.length < RATE * 6.1, k); }
  for (const k of ['heart', 'choir', 'bronze']) { const d = RECIPES[k](), jump = Math.abs(d[0] - d.at(-1)); let most = 0; for (let i = 1; i < d.length; i++) most = Math.max(most, Math.abs(d[i] - d[i - 1])); assert.ok(jump <= most * 1.5 + .01, `${k} clicks ${jump}`); }
});
test('thirty that fall in one picture are four pops, and never more than ten at once', () => {
  const q = fake(), V = createWicksSound(q.audio), F = fight(foe()); for (let i = 0; i < 20; i++) V.update(F, 1 / 60); const n = () => q.made.filter(s => !s.loop).length;
  let a = 0; for (let i = 0; i < 30; i++) a += V.pop(); assert.equal(a, MOST); assert.equal(n(), MOST); for (let k = 0; k < 4; k++) { V.update(F, 1 / 60); for (let i = 0; i < 30; i++) a += V.pop(); } assert.equal(a, AT_ONCE);
  for (let i = 0; i < 20; i++) V.update(F, 1 / 60); assert.equal(V.pop(), true);
});
test('the layers: heart always, choir for somebody of rank, bronze from the second phase; silent before the signature and when all have fallen', () => {
  const boss = foe({ boss: 1, reign: { phase: 0 } }); assert.deepEqual([level(fight(foe())).choir, level(fight(foe({ props: ['dome'] }))).choir > 0, level(fight(boss)).bronze], [0, true, 0]); boss.reign.phase = 1; assert.ok(level(fight(boss)).bronze > 0);
  boss.blow = { signature: true, t: .2 }; assert.equal(level(fight(boss)).heart, 0); boss.blow.t = 1.5; assert.ok(level(fight(boss)).heart > 0); assert.equal(level(fight(foe({ hp: 0 }))).heart, 0); assert.equal(level(null).heart, 0);
  const q = fake(), V = createWicksSound(q.audio); boss.blow = null; for (let i = 0; i < 60; i++) V.update(fight(boss), 1 / 60); assert.equal(q.made.filter(s => s.loop && s.on).length, 3); V.stop(); assert.equal(q.made.filter(s => s.on && s.loop).length, 0);
  const gains = [], p = fake(), g = p.ctx.createGain; p.ctx.createGain = () => { const o = g(); gains.push(o); return o; }; const W = createWicksSound(p.audio), run = (f, dt) => { for (let i = 0; i < 90; i++) W.update(f, dt); }; run(fight(boss), 1 / 60); const under = gains.slice(-3); assert.ok(under.every(o => o.gain.value > 0)); run(fight(boss), 0); assert.ok(under.every(o => o.gain.value === 0), 'paused'); run(fight(boss), 1 / 60); run(null, 1 / 60); assert.ok(under.every(o => o.gain.value === 0), 'over');
});
test('after the fight the layers die away and are put away, and the next fight has them again', () => {
  const q = fake(), V = createWicksSound(q.audio), boss = foe({ boss: 1, reign: { phase: 1 } }), run = (f, s) => { for (let i = 0; i < s * 60; i++) V.update(f, 1 / 60); }, n = () => q.made.filter(s => s.loop && s.on).length;
  run(fight(boss), 2); assert.equal(n(), 3); run(null, 2); assert.equal(n(), 3, 'a short silence is no end'); run(null, 5); assert.equal(n(), 0); run({ enemies: [foe()] }, 5); assert.equal(n(), 0, 'one that only stands there makes no sound'); run(fight(boss), 1); assert.equal(n(), 3);
});
test('no sound allowed: nothing happens and nothing breaks', () => { const V = createWicksSound({ tap: null }); V.update(fight(foe()), .1); V.pop(); V.bell({ loud: true }); V.roar(); V.phase(); V.arena({ change: 'bell' }); V.fallen(); V.stop(); createWicksSound(null).update(null, .1); });
