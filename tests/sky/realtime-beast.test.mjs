import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshBasicMaterial } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { express } from '../../web/sky/combat/view_beast.js';
import { CH } from '../../web/sky/echo/beasts/_move.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width:4, height:4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
const beasts = await createBeasts({ toon:() => new MeshBasicMaterial(), tier:'high' });
await Promise.all(['inkra','vonkel'].map(species => beasts.load(species)));

function tell(move, species = 'inkra', hz = 60) {
  const B = beasts.make(species, 1);
  const e = { move, windup:0, cue:{ duration:1, t:0 } };
  const channel = k => B.body.move.act[CH.indexOf(k)];
  function tick(time) {
    e.cue.t = time;
    e.windup = Math.min(1,time);
    express(B, e, null, 1/hz);
    B.tick(1/hz, true, false);
    assert.ok(B.body.frame.boneMatrices.every(Number.isFinite));
  }
  return { B, tick, channel, e, dispose:() => beasts.free(B) };
}

test('the hit layer survives a coincident tell and another strike during wind-up', () => {
  const { B, tick, e, dispose } = tell('beam');
  B.do('hit');
  tick(.02);
  const cue = B.now;
  assert.equal(B.what, 'anticipate');
  assert.equal(B.over, B.body.form.acts.hit);
  for (let i=2; i<40; i++) tick(i/60);
  B.do('hit'); tick(40/60);
  assert.equal(B.now, cue);
  assert.equal(B.over, B.body.form.acts.hit);
  assert.ok(B.overTime > 0 && B.flash > 0);
  e.broken = e.stun = 1;
  tick(41/60);
  assert.equal(B.what, 'catch-breath');
  dispose();
});

test('a live poison pool cannot freeze or replay the body of the caster', () => {
  const { B, tick, dispose } = tell('pool','vonkel',30);
  for (let i=1; i<=30; i++) tick(i/30);
  assert.equal(B.time, 1);
  for (let i=31; i<=90; i++) {
    tick(i/30);
    if (i>=50) assert.notEqual(B.what, 'anticipate');
  }
  assert.equal(B.gl, 0);
  dispose();
});

test('a dive uses exactly the simulation lift, and a slam plants the feet on the impact frame', () => {
  for (const move of ['dive','slam']) {
    const { tick, channel, dispose } = tell(move);
    for (let i=1; i<60; i++) {
      tick(i/60);
      if (move === 'dive') assert.equal(channel('up'), 0);
      if (move === 'slam' && i === 47) assert.ok(channel('up') > .5);
    }
    tick(1);
    for (const k of ['up','fly','fry','hly','hry']) assert.equal(channel(k),0);
    dispose();
  }
});

test('at 120 Hz the rig advances between fixed updates without anticipating damage', () => {
  const { B, tick, dispose } = tell('charge','vonkel',120);
  let last = 0;
  for (let i=1; i<119; i++) {
    const elapsed = Math.ceil(i/2)/60;
    tick(elapsed);
    assert.ok(B.time > last && B.time <= elapsed + 1e-8);
    last = B.time;
  }
  dispose();
});

test('capture eligibility leaves the strike readable until it reaches recovery', () => {
  const { B, tick, e, dispose } = tell('tail');
  e.canCapture = true;
  for (let i=1; i<=60; i++) tick(i/60);
  assert.equal(B.what, 'anticipate');
  assert.equal(B.time, 1);
  for (let i=61; i<=82; i++) tick(i/60);
  assert.equal(B.what, 'catch-breath');
  dispose();
});
