// The hidden princesses: on the lightest setting only six animals are shown at once. Whoever holds her door must be among them, all of them, however many graze around it:
// a step of a story is only over when every attacker fell, so one that never comes stops the story. Creatures without a picture, the real lands and the real steering.
//   node --test tests/sky/tale_room.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { poseCourse } from '../../web/sky/kit.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { TALES } from '../../web/sky/echo/rules/tales.js';
import { HOMES, foesOf } from '../../web/sky/echo/rules/tale_foes.js';

const DT = 1 / 30, creatures = () => { const live = []; return { live, ready: () => true, load: () => Promise.resolve(), update() {}, free(B) { live.splice(live.indexOf(B), 1); }, make(id, stage) { const B = { id, stage, r: .32, h: .55, busy: false, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, visible: true }, place(x, y, z, yaw) { Object.assign(this.root.position, { x, y, z }); this.root.rotation.y = yaw; return this; }, walk() {}, do(n, o) { o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }; live.push(B); return B; } }; };

for (const row of TALES) for (const [i, s] of row.steps.entries()) if (s.kind === 'fight') test(`${row.id}, step ${i + 1}: every attacker finds a place on the lightest setting`, async () => {
  const { makeCourse } = await import(`../../web/sky/places/${row.land}.js`), C = makeCourse({ level: 1 }); poseCourse(C, 0); const h = HOMES[`t_${row.id}${i}`], foes = foesOf(row.land, { [row.id]: i }).filter(q => q.home === `t_${row.id}${i}`); assert.ok(foes.length);
  for (const now of [1.8e12, 1.8e12 + 7.7e6, 1.8e12 + 31e6]) {
    const me = { x: h.x + 1, y: h.y, z: h.z + 1, vx: 0, vz: 0 }, beasts = creatures(), wild = createWild({ C, beasts, me, W: { ev: [], t: 0 }, nav: createNav(C), w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, sky: () => ({ phase: 'morning', weather: 'clear' }) });
    const graze = wildsAt(now, C.homes); wild.set(graze); for (let t = 0; t < 25; t += DT) wild.update(DT, t); const full = beasts.live.length; wild.set([...graze, ...foes]); let all = false; for (let t = 25; t < 60 && !all; t += DT) { wild.update(DT, t); all = foes.every(q => wild.list.get(q.id)?.B); }
    assert.ok(all, `${foes.filter(q => !wild.list.get(q.id)?.B).map(q => q.id)} did not come within 35 s; ${full} were there`); wild.dispose();
  }
});
