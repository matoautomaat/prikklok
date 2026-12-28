// The phantom dragon of 51 Whirl: only a glimpse, with the last turn; it turns as fast as you do, stays inside the reach, comes low with the last cut, goes when it should, is light, and is only fetched by who needs it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { jadeShape, createJade, thickAt, N } from '../../web/sky/combat/spell_jade.js';
import { createWhirl, turned, SHOW, END } from '../../web/sky/combat/jade_whirl.js';
import { createJades, MOST } from '../../web/sky/echo/mates_jade.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { dyeOf } from '../../web/sky/combat/own_colour.js';
const S = SPELLS[51], LOW = S.turns * S.every + 9, UP = S.wind + SHOW, DT = 1 / 60, src = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
const cast = (o = {}, each = () => {}, until = S.busy, way = { x: 0, y: 0, z: 0 }) => { const J = createWhirl(new T.Scene()); J.begin({ reach: S.reach[3], rank: 4, face: 0, ...o }); for (let n = 0; n < until; n++) { J.step(DT, n * DT, way); each(J, n, way); } return J; };

test('light: one thing to draw, under 6000 triangles, the shape is made once for everybody, and every number in it is a number', () => {
  const g = jadeShape(), s = new T.Scene(), a = createJade(s), b = createJade(s); assert.ok(g.index.count / 3 < 6000 && g.index.count / 3 > 2500); assert.equal(a.mesh.geometry, b.mesh.geometry); assert.equal(s.children.length, 2); assert.equal(a.mesh.name, 'spell-jade'); assert.equal(a.mesh.visible, false); assert.equal(a.mesh.userData.first, true);
  for (const k in g.attributes) assert.ok(g.attributes[k].array.every(Number.isFinite), k); assert.ok(Math.max(...g.index.array) < g.attributes.position.count && g.attributes.position.count < 65536); assert.ok(thickAt(1) < .2 && thickAt(.3) > .95); a.dispose(); assert.equal(s.children.length, 1);
});
test('green, for everybody: more green than red or blue on its back and its mane; nobody has this spell for his own', () => {
  for (const who of ['lan', 'asami', 'xin', 'bo', 'masker', 'own']) assert.equal(dyeOf(who, 51), null); const c = jadeShape().attributes.color.array; let green = 0; for (let i = 0; i < c.length; i += 3) if (c[i + 1] > c[i] && c[i + 1] > c[i + 2]) green++; assert.ok(green > .6 * c.length / 3);
});
test('its head goes round exactly as fast as you turn: once in the ticks between two hits', () => { for (const n of [0, 18, 36, LOW - S.every]) assert.ok(Math.abs(turned(n + S.every) - turned(n) - 1) < 1e-9, n); for (let n = LOW + 1; n < END; n++) assert.ok(turned(n) > turned(n - 1)); });
test('only a glimpse: no dragon in the first turns, there with the low cut, gone within eight tenths of a second, and it comes and goes softly', () => {
  const seen = []; const J = cast({}, (J, n) => { if (J.seen) seen.push([n - S.wind, J.here * (1 - J.gone)]); }); let n = S.busy - S.wind; while (J.on && n < 200) { J.step(DT, null, {}); if (J.seen) seen.push([n, J.here * (1 - J.gone)]); n++; }
  assert.ok(seen[0][0] >= (S.turns - 1) * S.every, 'not before the last turn'); assert.ok(seen.length >= 36 && seen.length <= 48, seen.length + ' ticks'); assert.ok(seen.find(q => q[0] === LOW)[1] > .9); for (let i = 1; i < seen.length; i++) assert.ok(Math.abs(seen[i][1] - seen[i - 1][1]) < .2, 'soft ' + i); assert.ok(seen[0][1] < .1 && seen.at(-1)[1] < .15);
});
test('round you at every rank: inside the reach, never through the ground, a larger way at a higher rank, and it comes along when you walk', () => {
  let was = 0; for (let k = 0; k < 4; k++) { let far = 0; cast({ reach: S.reach[k], rank: k + 1 }, (J, n) => { if (J.seen) for (const p of J.way) { assert.ok(Number.isFinite(p.x + p.y + p.z)); assert.ok(p.y > .05); const r = Math.hypot(p.x, p.z); far = Math.max(far, r); assert.ok(r < S.reach[k] * 1.02, `${k} ${n} ${r}`); } }); assert.ok(far > was && far > S.reach[k] * .7); was = far; }
  cast({}, (J, n, w) => { w.x += .08; if (J.seen) { const p = J.way.reduce((a, p) => a + p.x, 0) / N; assert.ok(Math.abs(p - w.x) < 1.6); } });
});
test('on a slope it lies on the slope', () => { const g = (x) => x * .4; cast({}, J => { if (J.seen) for (const p of J.way) if (Math.hypot(p.x, p.z) > 1.5) assert.ok(p.y > g(p.x) - .02); }, S.wind + LOW, { x: 0, y: 0, z: 0, ground: g }); });
test('the low cut: its head is down when it lands, and after that it flies up', () => { const J = cast({}, () => {}, S.wind + S.turns * S.every + 10); assert.ok(J.head.y < .75, J.head.y); const y = J.head.y; for (let i = 0; i < 21; i++) J.step(DT, null, {}); assert.ok(J.seen && J.head.y > y + 1.2); });
test('it always goes: by itself within half a second after the spell, sooner when you are hit, and at once when the fight is over', () => {
  const J = cast(); let n = 0; while (J.on && n < 99) { J.step(DT, null, {}); n++; } assert.ok(n < 32, n); assert.equal(J.mesh.visible, false);
  const K = cast({}, () => {}, UP + 12); assert.ok(K.seen); K.off(); n = 0; while (K.on && n < 99) { K.step(DT, null, {}); n++; } assert.ok(n <= 21, n); assert.equal(K.mesh.visible, false); const L = cast({}, () => {}, UP + 12); L.clear(); assert.equal(L.mesh.visible, false); assert.equal(L.on, false);
  const Q = cast({}, () => {}, 30); Q.off(); Q.step(DT, null, {}); assert.equal(Q.on, false, 'stopped before it came: it never comes'); const M = cast({}, () => {}, UP + 12); n = 0; while (M.on && n < 99) { M.step(DT, null, {}); n++; } assert.ok(n <= 22, 'the spell stopped and nobody said so ' + n);
});
test('cast again while it is still in the air: the last one finishes where it is, and the new one waits for its own last turn', () => {
  const J = cast(); assert.ok(J.seen); J.begin({ reach: 3.3, rank: 4, face: 1 }); let k = 0, back = 0; const was = J.head.clone(); J.step(DT, 0, {}); assert.ok(J.seen && J.head.distanceTo(was) < .5); for (let n = 1; n < S.wind + LOW; n++) { J.step(DT, n * DT, {}); if (n < S.wind + SHOW) { if (J.seen) k++; } else if (J.seen) back++; } assert.ok(k < 16, k); assert.ok(back > 15);
});
test('only a picture and only for who carries it: fetched when it is needed, and nowhere else', () => {
  for (const f of ['combat/view_jade.js', 'echo/mates_jade.js']) { assert.match(src(f), /import\('.*jade_whirl\.js'\)/); assert.doesNotMatch(src(f), /^import .*(jade_whirl|spell_jade)/m); } assert.match(src('combat/view_jade.js'), /includes\(51\)/); assert.doesNotMatch(src('early.js'), /spell_jade|jade_whirl/);
});
test('friends: at most so many at a time, it goes with him, and stops when he stops', async () => {
  const w = { scene: new T.Scene(), camera: { aspect: 2 } }, D = createJades(w), F = [0, 1, 2].map(i => ({ x: i * 9, y: 0, z: 0, fight: { over: false } })), ev = (stage, i) => ({ skill: 51, stage, rank: 3, yaw: 0, x: i * 9, y: 0, z: 0 }); D.event(F[0], ev('start', 0)); for (let i = 0; i < 30; i++) D.draw(DT, () => true, false); await new Promise(ok => setTimeout(ok, 30)); D.draw(DT, () => true, false); assert.ok(D.all[0].J.on && D.all[0].J.n > 28, 'the first one joins him halfway'); F.forEach((f, i) => D.event(f, ev('start', i))); D.draw(DT, () => true, false); assert.equal(D.all.length, MOST); assert.equal(D.all.filter(q => q.J.on).length, MOST);
  for (let i = 0; i < SHOW + 14; i++) D.draw(DT, () => true, false); assert.ok(D.all[1].J.seen && Math.abs(D.all[1].J.head.x - 9) < 3.3); D.event(F[0], ev('break', 0)); for (let i = 0; i < 25; i++) D.draw(DT, () => true, false); assert.equal(D.all[0].J.on, false); D.draw(DT, () => false, false); assert.equal(D.all[1].J.on, false); D.dispose(); assert.equal(w.scene.children.length, 0);
});
