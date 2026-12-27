// Table tennis: no match on bare grass. The garden is loaded on its own; the place at the table is only offered when the table stands there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable } from '../../web/sky/echo/ball/table.js';

const env = part => ({ part, w: { scene: { traverse() {}, children: [] } }, t: k => k, me: {}, at: { yaw: 0 }, ahead: (q, f, s) => [f, s], world: (x, y, z, o) => Object.assign(o, { x, y, z }), wrap: a => a, F: {}, S: { play() {} }, H: { x: 0, z: 0 }, ui: { say() {} }, buzz() {}, burst() {} });
test('the table is offered only when the garden with the table is there and shown', () => {
  const P = {}, T = createTable(env(k => P[k] || null)), spot = { far: false }; assert.equal(T.free(spot), false, 'no garden yet');
  P.garden = { group: { visible: false } }; assert.equal(T.free(spot), false, 'only the painted far shape'); P.garden.group.visible = true; assert.equal(T.free(spot), true); T.dispose();
});
