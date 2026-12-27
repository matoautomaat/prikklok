// The lens of the long films beside the wall of a cave (combat/film_free.js, finale.js): it goes round to where there is room, instead of into the giant. With the shots of film 57, which stand furthest away.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { turn, around, wider, ROOM, TURNS, WIDE } from '../../web/sky/combat/film_free.js'; import { clear } from '../../web/sky/camera.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), P = ([x, y, z]) => ({ x, y, z });
test('a turn keeps the distance and the height; a free shot does not turn, and the smallest turn that has room is taken', () => {
  const look = { x: 3, y: 5, z: -2 }, eye = { x: 13, y: 7, z: 18 }, e = turn({ ...eye }, look, .7); assert.ok(Math.abs(dist(e, look) - dist(eye, look)) < 1e-9); assert.equal(e.y, eye.y); assert.ok(dist(e, eye) > 5); assert.deepEqual(turn({ ...eye }, look, 0), eye);
  assert.equal(around(() => 1), 0); assert.equal(around(() => ROOM), 0); assert.equal(around(a => (a > .5 ? 1 : .3)), .6); assert.equal(around(a => (a < -.8 ? .9 : .3)), -.9); assert.equal(around(() => .3), 0, 'nowhere better: as the film made it'); assert.equal(around(a => (a === 1.2 ? .7 : .3)), 1.2);
});
test('nearer is wider, never narrower than the film wants and never wider than WIDE', () => {
  assert.equal(wider(54, 1), 54); assert.ok(Math.abs(2 * Math.atan(Math.tan(27 * Math.PI / 180) / .8) * 180 / Math.PI - wider(54, .8)) < 1e-9); for (const k of [.9, .6, .3, .1]) { const f = wider(54, k); assert.ok(f > 54 && f <= WIDE); } assert.equal(wider(90, .5), 90);
});
test('film 57 with a wall at any side: far more room than with its own two sides alone', async () => {
  const film = (await import('../../web/sky/combat/finale_57.js')).default; let before = 0, after = 0, n = 0;
  for (let w = 0; w < 24; w++) { const a = w / 24 * Math.PI * 2, wall = { kind: 'box', cx: Math.sin(a) * 22, cz: Math.cos(a) * 22, cy: 40, hx: 12, hz: 12, h: 60 }, C = { near: () => [wall] }, free = (l, e) => { clear.tight = true; const k = clear(C, l.x, l.y, l.z, e.x, e.y, e.z); clear.tight = false; return k; };
    for (const shot of film.shots.filter(q => q.on === 'foe')) { const at = (s, a) => Math.min(...shot.keys.map(([, e, l]) => { const E = P(e), L = P(l); E.x *= s; L.x *= s; return free(L, turn(E, L, a)); })), side = at(1, 0) >= at(-1, 0) ? 1 : -1, was = at(side, 0), now = at(side, around(a => at(side, a))); n++; assert.ok(now >= was - 1e-9 || now >= ROOM, 'never worse'); if (was < .6) before++; if (now < .6) after++; } }
  assert.ok(before > n * .05, 'the wall is in the way: ' + before + ' of ' + n); assert.ok(after < before * .35, after + ' of ' + n + ' are still too near, before ' + before); assert.ok(TURNS.every(a => Math.abs(a) <= 1.2));
});
test('the director asks for it with every new shot, and uses it for every picture', () => {
  const s = readFileSync(new URL('../../web/sky/combat/finale.js', import.meta.url), 'utf8'); assert.match(s, /S\.turn = around\(/); assert.match(s, /if \(shot\.on !== 'space'\) turn\(eye, look, S\.turn\)/); assert.match(s, /fov = wider\(/);
});
