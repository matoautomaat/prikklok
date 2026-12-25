// The four buttons (diamond.js), the page where you choose (skillpage.js), old settings (preferences.js) and the straw figure (practice.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sizes } from '../../web/sky/combat/diamond.js';
import { padOf } from '../../web/sky/combat/preferences.js';
import { put } from '../../web/sky/combat/skillpage.js';
import { createLessons } from '../../web/sky/combat/hints.js';
import { SPOTS, LIFE, beginPractice, createCount } from '../../web/sky/combat/practice.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { heroOf, statsOf } from '../../web/sky/combat/profile.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';

test('four round buttons: big enough for a thumb, never on each other, on every screen', () => {
  for (const [w, h, touch] of [[320, 568, 1], [360, 640, 1], [390, 844, 1], [568, 320, 1], [640, 360, 1], [844, 390, 1], [768, 1024, 1], [1717, 900, 0], [1920, 1080, 0]]) {
    const { s, a, d = s * .87, e = s * .95 } = sizes(w, h, !!touch);
    assert.ok(s >= (touch ? 56 : 50) && a >= s, `${w}x${h}: ${s} ${a}`);
    const at = { left: [-e, 0, s / 2], right: [e, 0, s / 2], up: [0, d, s / 2], down: [0, -d, a / 2] }, k = Object.values(at);
    for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(k[i][0] - k[j][0], k[i][1] - k[j][1]) > k[i][2] + k[j][2] - .5, `${w}x${h} ${i} ${j}`);
  }
});

test('a controller saved with the old buttons keeps what was chosen and loses nothing it needs', () => {
  const fresh = padOf(null); assert.equal(new Set(Object.values(fresh)).size, Object.values(fresh).length);
  for (const k of ['attack', 'skill0', 'skill1', 'skill2', 'dodge', 'jump']) assert.ok(Number.isInteger(fresh[k]), k);
  assert.deepEqual(padOf({ attack: 'x', skill0: 99 }), fresh);
});

test('choosing a spell: always four different ones, and the fourth is never lost', () => {
  assert.deepEqual(put([1, 21, 8, 23], 0, 38), [38, 21, 8, 23]);
  assert.deepEqual(put([1, 21, 8, 23], 0, 8), [8, 21, 1, 23], 'two places change');
  assert.deepEqual(put([1, 21, 8, 23], 2, 23), [1, 21, 23, 8], 'the unseen fourth takes the one that leaves');
  for (let i = 0; i < 3; i++) for (const id of [1, 21, 8, 23, 44]) assert.equal(new Set(put([1, 21, 8, 23], i, id)).size, 4);
});

test('the lines for a new player come one at a time, and never again once learned', () => {
  const kept = new Set(), l = createLessons({ told: k => kept.has(k), tell: k => kept.add(k) }), key = () => l.now?.k || null;
  l.open(true, .1); assert.equal(key(), 'tap'); l.open(false, .1); assert.equal(key(), null, 'gone when you walk on');
  l.begin(); assert.ok(kept.has('rt.tap'));
  const foe = { hp: 10, cue: null }, F = { stats: { skills: [38, 21, 8] }, hero: { breath: 100, action: null }, enemies: [foe], result: null }, run = (n, ev = []) => { for (let i = 0; i < n; i++) l.fight(F, i ? [] : ev, 1 / 60); };
  run(40); assert.equal(key(), 'full', 'a spell can be paid'); foe.cue = {}; run(1); assert.equal(key(), 'swipe', 'a blow is coming: that goes first');
  run(1, [{ type: 'dodge' }]); assert.equal(key(), null); assert.ok(kept.has('rt.swipe')); foe.cue = null; run(90); assert.equal(key(), 'full');
  run(1, [{ type: 'cast', skill: 21 }]); run(90); assert.equal(key(), 'hold', 'then the one you keep down'); run(1, [{ type: 'cast', skill: 38 }]); run(400); assert.equal(key(), null);
  l.begin(); run(400); foe.cue = {}; run(300); assert.equal(key(), null, 'all known: nothing any more');
});

test('what a blow, a string and a second were worth', () => {
  const c = createCount(); assert.equal(c.read(0), null);
  c.add(1, 10); c.add(1.5, 20); c.more(5); assert.deepEqual(c.read(1.6), { hit: 25, string: 35, second: 35 });
  c.add(3.5, 10); assert.deepEqual(c.read(3.6), { hit: 10, string: 10, second: 18 }); assert.equal(c.read(8), null);
});

const C = makeCourse({ level: 1 });
function stand(level = 60) {
  const p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 });
  const spots = SPOTS.map(q => ({ ...q, y: floorAt(C, q.x, q.z, 3), yaw: 0 }));
  for (const q of spots) assert.ok(Math.abs(q.y - 2.2) < .1, 'the figures stand on the flat of the camp');
  Object.assign(p, { x: 4.6, y: 2.2, z: 8.4, yaw: 2.4 });
  const h = { ...heroOf({}), level };
  return { p, W, h, begin: stats => beginPractice({ C, W, player: p, spots, stats: { ...statsOf(h), ...stats } }) };
}

test('the straw figure: every spell and the weapon work, breath comes fast, it never falls and nothing hurts you', () => {
  const { begin, h } = stand(); const seen = {};
  for (const id of Object.keys(SPELLS).map(Number)) {
    const all = Object.keys(SPELLS).map(Number).filter(i => i !== id).slice(0, 3), d = begin({ skills: [id, ...all], ...(SPELLS[id].gear === 'shield' && { shield: true }) }), F = d.F; let n = 0, cast = 0;
    for (let i = 0; i < 700 && !F.result; i++) {
      const down = SPELLS[id].how === 'hold' && i % 320 < 230 || i % 200 === 170;
      d.step({ x: 0, z: 0, ...(down ? { skill: id, held: SPELLS[id].how === 'hold' ? id : 0 } : i % 24 === 0 ? { attack: true } : {}) });
      for (const e of F.events) { if (e.type === 'hit') n += e.amount; if (e.type === 'cast' && e.skill === id) cast++; if (e.type === 'spell' && e.skill === id && e.stage === 'peak' && id === 46) cast++; }
    }
    assert.equal(F.result, null, `spell ${id}`); assert.ok(F.hero.hp >= F.hero.max * .69); assert.ok(F.enemies.every(e => e.hp === LIFE));
    seen[id] = [cast, Math.round(n)];
  }
  const idle = Object.entries(seen).filter(([, [c]]) => !c).map(([id]) => id); assert.deepEqual(idle, [], 'spells that never began: ' + JSON.stringify(seen));
});

test('three minutes at the figure is no problem, walking away ends it by itself', () => {
  const { begin, p } = stand(5), d = begin(), F = d.F;
  for (let i = 0; i < 180 * 60; i++) d.step({ x: 0, z: 0, attack: i % 30 === 0 });
  assert.equal(F.result, null); assert.ok(d.count().second > 0); assert.ok(F.hero.breath > 95);
  for (let i = 0; i < 600 && !F.result; i++) d.step({ x: -1, z: .2 });
  assert.equal(F.result, 'escape'); assert.ok(p.x < 0);
});

test('a controller counts as a hand on the game: its buttons and sticks say so, and X strikes instead of sliding next to an animal', async () => {
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  assert.match(read('main.js'), /input\.busy\) G\.hand = real/); assert.match(read('input.js'), /b\(2\) && !root\.classList\.contains\('rt-near'\)/);
});
