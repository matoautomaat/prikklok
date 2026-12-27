// The palace of ice on foot: round its ledge, on its stair, in its gate and round its foot at the water the lens keeps you in sight. The walking and the counting: snow_castle_walk.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sweep, SCREENS, ARMS } from './snow_castle_walk.mjs';

const line = s => JSON.stringify(Object.fromEntries(Object.entries(s).map(([k, t]) => [k, [t.n, t.hid, t.out, t.leaps, t.near]])));
for (const [name, aspect] of Object.entries(SCREENS)) for (const [how, zoom] of [['on foot', 1], ['with somebody in your arms', ARMS]]) test(`${name}, ${how}: ledge, stair, gate and foot`, t => {
  const o = { aspect, zoom, every: 3 }, plain = sweep({ ...o, eaves: false }), now = sweep(o); t.diagnostic(line(plain)); t.diagnostic(line(now)); // pictures, hidden, outside the picture, leaps, too close
  for (const k in now) assert.ok(now[k].n > (k === 'ledge' || k === 'foot' ? 5000 : 1000), 'enough walked: ' + k);
  assert.ok(now.ledge.hid < plain.ledge.hid * .45, `ledge ${now.ledge.hid}, plain ${plain.ledge.hid}`); assert.ok(now.ledge.hid < now.ledge.n * .045);
  assert.ok(now.foot.hid < plain.foot.hid * .25, `foot ${now.foot.hid}, plain ${plain.foot.hid}`); assert.ok(now.foot.hid < now.foot.n * .035);
  assert.ok(now.gate.hid < now.gate.n * .01, `gate ${now.gate.hid}`); assert.ok(now.stair.hid < now.stair.n * .03, `stair ${now.stair.hid}`);
  const all = (s, q) => Object.values(s).reduce((n, v) => n + v[q], 0); assert.ok(all(now, 'leaps') <= all(plain, 'leaps') + 6, `leaps ${all(now, 'leaps')}, plain ${all(plain, 'leaps')}`); assert.equal(all(now, 'near'), 0); assert.ok(all(now, 'out') < all(plain, 'out') + 60, `outside ${all(now, 'out')}, plain ${all(plain, 'out')}`);
});
