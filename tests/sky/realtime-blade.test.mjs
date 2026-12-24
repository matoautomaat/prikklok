import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { bladeTrail } from '../../web/sky/combat/view_blade.js';

function setup() {
  const edges = [];
  const trail = bladeTrail({ quad(a,b,c,d,colour,start) {
    for (const point of [a,b,c,d]) assert.ok(point.toArray().every(Number.isFinite));
    assert.ok(start >= 0 && start <= 1);
    if (colour === 0x33eacb) edges.push({a:a.clone(), b:b.clone(), c:c.clone(), d:d.clone()});
  }, stroke() {} });
  const action = { combo:1, kind:'swing', contact:.083 };
  const root = new Vector3(), hilt = new Vector3(0, .98, 0), tip = new Vector3(), hero = { action };
  const sample = t => {
    edges.length = 0;
    action.t = t;
    tip.set(1.45 * Math.sin(t*23), .98, 1.45 * Math.cos(t*23));
    trail.draw(hilt, tip, root, hero, t, false, false);
  };
  return { trail, edges, sample, hero };
}

for (const hz of [30,60,120,240]) test(hz+' Hz · a continuous tapered arc follows the tip and expires in real time', () => {
  const { edges, sample, hero } = setup();
  for (let i=0; i<=hz/6; i++) sample(i/hz);
  assert.ok(edges.length > 4);
  for (const [i, edge] of edges.entries()) {
    const out = Math.hypot(edge.b.x, edge.b.z); assert.ok(out >= 1.45 && out < 1.45 * 1.08, "the edge of the light runs along the real tip: " + out);
    if (!i) continue;
    assert.ok(edge.a.distanceTo(edges[i-1].b) < .00001);
    assert.ok(edge.d.distanceTo(edges[i-1].c) < .00001);
  }
  hero.action = null; sample(.29); assert.equal(edges.length, 0);
});

test('a dodge or a new encounter cannot connect the last two sword positions', () => {
  const { trail, edges, sample, hero } = setup();
  sample(.05); sample(.07); assert.ok(edges.length);
  const a = hero.action;
  hero.action = null; hero.dodge = .19; sample(.08); assert.equal(edges.length,0);
  hero.action = a; hero.dodge = 0; sample(.1); assert.equal(edges.length,0);
  sample(.11); assert.ok(edges.length);
  trail.reset(); sample(.13); assert.equal(edges.length,0);
});
