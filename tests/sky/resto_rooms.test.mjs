// The rooms of the restaurant: what lies behind a wall is not drawn (web/sky/echo/resto_rooms.js, lighter.js: createHoles). It may never leave out what you can see: from many places in every room a line goes out
// in every direction, through doors, arches and windows, into the next room and on. Wherever that line really comes, a thing standing there has to count as seen.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import * as plan from '../../web/sky/places/resto_plan.js';
const { roomsOf } = await import('../../web/sky/echo/resto_rooms.js'), { createHoles } = await import('../../web/sky/echo/lighter.js');
const rooms = roomsOf(plan, plan.AT), box = (x, y, z, r) => new THREE.Box3(new THREE.Vector3(x - r, y - r, z - r), new THREE.Vector3(x + r, y + r, z + r)); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const inside = (b, p) => [0, 1, 2].every(i => p[i] > b[i] && p[i] < b[i + 3]);
test('every hole lies in the wall of its room, and a door between two rooms is one and the same hole', () => {
  assert.equal(rooms.length, 6); for (const r of rooms) for (const h of r.holes) { const k = [0, 1, 2].find(i => h[i] === h[i + 3]); assert.notEqual(k, undefined, r.name + ': flat'); assert.ok(Math.min(Math.abs(h[k] - r.box[k]), Math.abs(h[k] - r.box[k + 3])) < .45, `${r.name}: ${h.map(v => v.toFixed(2))} lies in the wall`); }
  const both = new Map(); for (const r of rooms) for (const h of r.holes) both.set(h, (both.get(h) || 0) + 1); assert.ok([...both.values()].filter(n => n === 2).length >= 10); assert.ok(Math.max(...both.values()) <= 2);
});
test('what a straight line reaches through the holes is never left out', () => {
  const H = createHoles(), e = new THREE.Vector3(); let through = 0, left = 0, far = 0;
  for (const room of rooms) for (let i = 0; i < 60; i++) {
    const b = room.box, p = [0, 1, 2].map(k => k === 1 ? b[1] + 1.9 + rnd() * 1.6 : b[k] + .1 + rnd() * (b[k + 3] - b[k] - .2)); e.set(...p); if (rooms.find(r => inside(r.box, p)) !== room) continue; assert.ok(H.look(rooms, e), room.name);
    for (let j = 0; j < 400; j++) {
      const a = rnd() * Math.PI * 2, u = rnd() * 1.2 - .6, d = [Math.cos(a) * Math.cos(u), Math.sin(u), Math.sin(a) * Math.cos(u)]; let q = p, r = room, n = 0, ok = true; const way = [];
      while (r && ok) { // to the wall of this room: is there a hole?
        const T = [0, 1, 2].map(k => ((d[k] > 0 ? r.box[k + 3] : r.box[k]) - q[k]) / d[k]), t = Math.min(...T), m = T.indexOf(t), w = q.map((v, k) => v + d[k] * t), h = r.holes.find(h => h[m] === h[m + 3] && [0, 1, 2].every(k => w[k] >= Math.min(h[k], h[k + 3]) - (h[k] === h[k + 3] ? .45 : 0) && w[k] <= Math.max(h[k], h[k + 3]) + (h[k] === h[k + 3] ? .45 : 0))); if (!h) { ok = false; break; }
        n++; way.push(r.name + '>' + h.map(v => v.toFixed(1))); q = w.map((v, k) => v + d[k] * .5); const next = rooms.find(s => s !== r && s.holes.includes(h)); if (next && !inside(next.box, q)) { ok = false; break; } r = next;
        assert.ok(H.sees(box(...q, .05)), `${room.name}: ${p.map(v => v.toFixed(2))} through ${n} holes to ${q.map(v => v.toFixed(2))}`); through++; if (n > 1) far++;
      }
      if (ok) assert.ok(H.sees(box(...q.map((v, k) => v + d[k] * 25), .05)), `${room.name}: out into the garden, from ${p.map(v => v.toFixed(2))} by ${way.join(' ')}`);
    }
    for (let j = 0; j < 40; j++) if (!H.sees(box(b[0] - 20 + rnd() * 45, b[1] + 1.5, b[2] - 20 + rnd() * 45, .4))) left++;
  }
  assert.ok(through > 5000 && far > 300, `${through} holes, ${far} behind a second one`); assert.ok(left > 4000, left + ' things left out: it has to be worth it');
});
test('outside, or with no list, everything counts', () => { const H = createHoles(); assert.equal(H.look(rooms, new THREE.Vector3(60, 2, 0)), false); assert.ok(H.sees(box(0, 0, 0, 1))); assert.equal(H.look(null, new THREE.Vector3(...rooms[0].box.slice(0, 3))), false); assert.deepEqual(roomsOf(plan, { ...plan.AT, yaw: 1 }), []); });

test('grass and ground that lie wholly behind the walls are not drawn, and without a room all of it is', async () => {
  const { Meadow, Field } = await import('../../web/sky/herd.js'), planes = Array.from({ length: 6 }, () => ({ normal: { x: 0, y: 0, z: 0 }, constant: 1 })), veil = b => b[0] >= 10; // everything from x = 10 on lies behind a wall
  const cells = [[0, 0, 0, 2], [11, 0, 0, 2], [13, 0, 0, 2]].map((ball, id) => ({ id, ball, on: true, light: 0, count: 5 })), seen = v => { const rows = [{ l: [], o: {}, g: {}, sum: -1 }]; for (const c of cells) c.count = 0; Meadow.prototype.cull.call({ cells, rows }, planes, false, v); return rows[0].l.map(c => c.id); };
  assert.deepEqual(seen(veil), [0, 1], 'one that sticks out before the wall stays'); assert.deepEqual(seen(null), [0, 1, 2]);
  const cut = (from, x) => ({ from, count: 3, box: new Float32Array([x, 0, 0, x + 2, 2, 2]) }), F = { _multiDrawStarts: new Int32Array(3), _multiDrawCounts: new Int32Array(3), wide: 2, list: [{ on: true, at: 0, cuts: [cut(0, 0), cut(3, 11), cut(6, 9)] }] };
  Field.prototype.cull.call(F, planes, false, null, veil); assert.equal(F._multiDrawCount, 2); assert.deepEqual([...F._multiDrawStarts.slice(0, 2)], [0, 12]); Field.prototype.cull.call(F, planes, false, null, null); assert.equal(F._multiDrawCounts[0], 9);
});

test('the round window behind the bar is known as round, and is one of the holes of the bar and the kitchen', async () => {
  const { roomsOf } = await import('../../web/sky/echo/resto_rooms.js'), plan = await import('../../web/sky/places/resto_plan.js'), l = roomsOf(plan, { x: 3, y: 0, z: 4, yaw: 0 }); assert.equal(l.round.length, 1); for (const n of ['bar', 'kitchen']) assert.ok(l.find(r => r.name === n).holes.includes(l.round[0]), n);
});
