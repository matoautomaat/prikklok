// The smart dodge: one press gets you out of one attack, whatever shape it has. Without a stick it works out the way by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { wayOut, EVADE } from '../../web/sky/combat/rt_evade.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function fight({ foes = [{ species: 'mosso', z: 4 }], seed = 1, floor = () => 0, level = 12 } = {}) {
  return createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, seed, floor,
    enemies: foes.map((e, i) => ({ id: 'e' + i, x: 0, y: 0, level, ...e })), stats: { hp: 90000, level: foes[0].level ?? level, skills: [1, 16, 38, 23] } });
}
// an attack that lies there: the animal stands at z 4, you at 0. Left of you is +x.
function under(shape, more = {}) {
  const F = fight(more), e = F.primary; e.rest = 99;
  F.warnings.push({ source: e, element: 'fire', damage: 10, progress: .5, locked: true, at: .5, t: 0, ...shape }); return F;
}
const lane = (x, width = 1.6) => ({ kind: 'lane', move: 'beam', x, y: 0, z: 4, yaw: Math.PI, range: 12, width });

test('a straight attack: to the side, out of the line, to the left when it is dead in front', () => {
  const o = wayOut(under(lane(0))); assert.ok(Math.abs(wrap(o.yaw - Math.PI / 2)) < .5, 'left: ' + o.yaw);
});
test('a beam on your left: to the right, and the other way round', () => {
  assert.ok(Math.sin(wayOut(under(lane(.5))).yaw) < -.8); assert.ok(Math.sin(wayOut(under(lane(-.5))).yaw) > .8);
});
test('a blow on top of you: back from the animal', () => {
  const o = wayOut(under({ kind: 'disc', move: 'meteor', x: 0, y: 0, z: 0, range: 1.6 })); assert.ok(Math.cos(o.yaw) < -.9);
});
test('a wide one: further than an ordinary dodge, as far as is needed', () => {
  const F = under({ kind: 'disc', move: 'slam', x: 0, y: 0, z: 1, range: 4.6 }); const o = wayOut(F); assert.ok(o.stride > 1.2);
  for (let i = 0; i < 20; i++) F.step({ dodge: !i }); assert.ok(Math.hypot(F.player.x, F.player.z - 1) > 4.6, 'out of it');
});
test('your stick is followed when it brings you out, and put right when it does not', () => {
  assert.equal(wayOut(under(lane(0)), -Math.PI / 2).yaw, -Math.PI / 2);
  const o = wayOut(under(lane(0)), Math.PI + .35); assert.ok(Math.abs(Math.sin(o.yaw)) > .5, 'not straight back in the line');
  assert.ok(Math.abs(wrap(o.yaw - Math.PI - .35)) < Math.PI / 2, 'the side you leaned to');
});
test('no way through a wall or off an edge: the other side', () => {
  const o = wayOut(under(lane(0), { floor: x => x > .8 ? NaN : 0 })); assert.ok(Math.sin(o.yaw) < -.5);
});
test('nothing coming: nothing changes', () => { const F = fight(); F.primary.rest = 99; assert.equal(wayOut(F), null); });

// Everybody, every blow, at any moment of its warning, without touching the stick: the attack you pressed for never hurts.
for (const [name, extra] of [['alone', []], ['two together', [{ species: 'vonkel', x: 2, z: 5 }]]]) {
  test(`every wild animal, pressed at any moment: that attack does not hurt you (${name})`, () => {
    let pressed = 0, hurt = 0; const bad = [];
    for (const { id: species } of SPECIES.filter(k => !k.boss && !k.giant)) for (let seed = 1; seed <= 3; seed++) {
      const F = fight({ foes: [{ species, z: 4 }, ...extra], seed, level: 14 }), done = new Set(); let mine = null, wait = 0;
      for (let i = 0; i < 60 * 75 /* PLAIN: red ones come seldom now, so longer */ && !F.result; i++) {
        const o = !F.hero.dodge && !F.hero.dodgeCd && wayOut(F), fresh = o && !done.has(o.marks[0]);
        if (fresh && !wait) wait = 1 + (i * 7 + seed * 13) % 50;
        const go = fresh && --wait === 0; if (!fresh) wait = 0;
        if (go) { mine = new Set(o.marks); for (const s of mine) done.add(s); pressed++; }
        F.step({ dodge: go });
        for (const v of F.events) if (v.type === 'hurt' && mine?.has(v.shape)) { hurt++; bad.push(species + ' ' + v.shape.move); }
      }
    }
    assert.ok(pressed > 300, 'pressed ' + pressed); assert.deepEqual(bad, []);
  });
}
test('walk back into it and it does hurt', () => {
  const F = under({ ...lane(0), at: 9 }); for (let i = 0; i < 25; i++) F.step({ dodge: !i }); assert.equal(F.hero.slip, null); assert.equal(EVADE.far < 5, true);
});
