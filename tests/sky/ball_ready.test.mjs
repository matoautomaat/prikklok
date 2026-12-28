// Table tennis: no match on bare grass. The garden is loaded on its own; the place at the table is only offered when the table stands there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agree, createDuo } from '../../web/sky/echo/ball/duo.js';
import { createTable } from '../../web/sky/echo/ball/table.js';

const env = part => ({ part, w: { scene: { traverse() {}, children: [] } }, t: k => k, me: {}, at: { yaw: 0 }, ahead: (q, f, s) => [f, s], world: (x, y, z, o) => Object.assign(o, { x, y, z }), wrap: a => a, F: {}, S: { play() {} }, H: { x: 0, z: 0 }, ui: { say() {} }, buzz() {}, burst() {} });
test('the table is offered only when the garden with the table is there and shown', () => {
  const P = {}, T = createTable(env(k => P[k] || null)), spot = { far: false }; assert.equal(T.free(spot), false, 'no garden yet');
  P.garden = { group: { visible: false } }; assert.equal(T.free(spot), false, 'only the painted far shape'); P.garden.group.visible = true; assert.equal(T.free(spot), true); T.dispose();
});

test('a friend who comes while you play the waiter begins at 0:0, on both phones, also when an old word is still on its way', () => {
  for (const late of [false, true]) { // late: what Ada said before she knew of Ben reaches him after he stands there
    const wire = [], T = 0, make = (id, i) => { const o = { id, name: id, m: { score: [0, 0] } }, D = o.D = createDuo({ me: () => id, now: () => T, send: m => wire.push({ to: 1 - i, m: JSON.parse(JSON.stringify(m)) }) }); // as ball/table.js does it: who is there gives a new match
      D.on.here = () => { o.m = { score: [0, 0] }; D.now(0, o.m.score); }; D.on.word = m => { if (agree(o.m, m.s, m.g, 0, D.mine)) D.now(0, o.m.score); }; return o; };
    const l = [make('ada', 0), make('ben', 1)], [ada, ben] = l, post = () => { while (wire.length) { const { to, m } = wire.shift(); l[to].D.hear(l[1 - to], m); } };
    ada.D.stand(0, 0, ada.m.score); ada.m.score[0] = 4; post(); ada.D.update(2); assert.equal(wire.length, 1); if (!late) post(); // 4:0 against the waiter, and her phone says that she stands there
    ben.D.stand(1, 0, ben.m.score); if (late) wire.unshift(wire.shift()); const said = []; for (const q of wire) if (q.to === 1) said.push(q.m.s); post(); ada.D.update(2); ben.D.update(2); post();
    for (const s of said) assert.deepEqual(s, [0, 0], 'a score against the waiter is nobody else\'s'); assert.equal(ada.D.other?.id, 'ben'); assert.equal(ben.D.other?.id, 'ada'); assert.deepEqual([ada.m.score, ben.m.score], [[0, 0], [0, 0]], late ? 'late' : 'in time');
    ada.m.score[0] = 1; ada.D.update(2); post(); assert.deepEqual(ben.m.score, [0, 1], 'from then on the score is of both');
  }
});
