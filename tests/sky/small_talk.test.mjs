// Small talk: everybody has something to say, now and then, and never at the wrong moment.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
import { LINES, BYES } from '../../web/sky/echo/small/lines.js'; import { createWords, timeOf } from '../../web/sky/echo/small/what.js'; import { everybody, speaker } from '../../web/sky/echo/small/who.js';
const WORDS = 'morning noon dusk night clear breeze rain mist storm camp castle haunt fair peak park kid old guard cook fisher sweet busy guest fought flew rode swam fished cooked carried climbed new team'.split(' '), dice = (a = 7) => () => (a = a * 16807 % 2147483647) / 2147483647;

test('more than a hundred lines, each with two answers, in English and Chinese, short enough for a phone', () => {
  assert.ok(LINES.length >= 100); assert.equal(new Set(LINES.map(r => r[1][0])).size, LINES.length); assert.equal(new Set(LINES.map(r => r[1][1])).size, LINES.length);
  for (const r of LINES) { assert.equal(r.length, 6); for (const k of r[0].split(' ').filter(Boolean)) assert.ok(WORDS.includes(k), `nobody says when "${k}" is true`); for (const q of r.slice(1)) { assert.equal(q.length, 2); assert.ok(q[0].trim() && /[一-鿿]/.test(q[1]), q[0]); assert.ok(!/[一-鿿]/.test(q[0])); } assert.ok(r[1][0].length <= 76 && r[1][1].length <= 34, r[1][0]); for (const q of [r[2], r[3]]) assert.ok(q[0].length <= 22 && q[1].length <= 12, q[0]); }
  for (const q of BYES) assert.equal(q.length, 2);
});
test('no line knows about pay, hours or a real person', () => { for (const r of LINES) for (const [en, zh] of r.slice(1)) { assert.ok(!/\b(pay|paid|salary|wage|euro|contract|boss|manager|overtime)\b|€/i.test(en), en); assert.ok(!/工资|薪|欧元|合同|老板|经理|加班/.test(zh), zh); } });
test('it asks about your day, the shift, what you ate and the news', () => { const all = LINES.map(r => r[1][0]).join('\n'); for (const k of [/your day/i, /shift/i, /eat/i, /news/i]) assert.match(all, k); });
test('a line only comes when it is true, and no line comes twice before the others were said', () => {
  const W = createWords({ rand: dice() }), sun = W.now({ hour: .35, weather: 'clear', land: 'isles' }), said = []; for (let i = 0; i < 40; i++) { const r = W.pick(sun); for (const k of r[0].split(' ').filter(Boolean)) assert.ok(sun.has(k), r[0]); said.push(r); } assert.equal(new Set(said).size, 40);
  for (let i = 0; i < 300; i++) assert.ok(W.pick(sun)); // it never falls silent
});
test('a child says only what children say, and nobody else does', () => { const W = createWords({ rand: dice() }), k = W.now({ hour: .4, weather: 'rain' }, 'kid'), g = W.now({ hour: .4, weather: 'rain' }, ''); for (let i = 0; i < 30; i++) { assert.equal(W.pick(k)[0], 'kid'); assert.notEqual(W.pick(g)[0], 'kid'); } });
test('what you did is forgotten after ten minutes; the fair never talks about a blue sky', () => { const W = createWords(); W.did('fished'); assert.ok(W.now({}).has('fished')); W.tick(601); assert.ok(!W.now({}).has('fished')); const f = W.now({ hour: .4, weather: 'clear', land: 'fair' }); assert.ok(!f.has('clear') && !f.has('noon') && f.has('dusk')); assert.deepEqual([.1, .4, .6, .9].map(timeOf), ['morning', 'noon', 'dusk', 'night']); });
test('who is there: ghosts and armour are not, children are marked, a princess with a story still to tell keeps to it', () => {
  const a = (kind, variant = 0, o = {}) => ({ kind, variant, kindKey: kind === 'visitor' ? 'visitor' + variant % 4 : kind, on: true, shown: 1, height: 1.7, x: 0, y: 0, z: 0, slot: variant, at: () => ({ x: 0, y: 1.7, z: 0 }), ...o }), kid = a('visitor', 2), man = a('visitor', 1), knight = a('knight', 5), suit = a('armour', 6), gone = a('visitor', 9, { on: false });
  const l = everybody({ resto: { A: { villagers: [kid, man, gone], knight }, folk: { all: [kid, man, knight, suit, gone] } }, tales: { all: [{ id: 'x', art: {}, step: { kind: 'bring' }, A: { her: a('princess') } }] } }); assert.deepEqual(l.map(q => [q.a.kind, q.kid, q.quest]), [['princess', false, true], ['visitor', true, false], ['visitor', false, false], ['knight', false, true]]);
  const P = { x: 2, y: 0, z: 0, yaw: 0, size: 1, on: true, r: { id: 'g01' } }, h = everybody({ resto: { at: { x: 10, y: 1, z: 20, yaw: Math.PI / 2 }, crowd: { people: [P] } } })[0]; assert.ok(Math.abs(h.x - 10) < 1e-9 && Math.abs(h.z - 18) < 1e-9, 'metres of the house become metres of the world'); P.x = 0; assert.ok(Math.abs(speaker(h).at().z - 20) < 1e-9);
});
test('nothing is stored and nothing is sent', async () => { for (const f of ['talk', 'what', 'who', 'lines']) { const s = await readFile(new URL(`../../web/sky/echo/small/${f}.js`, import.meta.url), 'utf8'); assert.ok(!/localStorage|sessionStorage|store\.do|save\.|fetch\(|call\(/.test(s), f); } });

// the clouds themselves, with a page made of almost nothing
const node = () => ({ style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, kids: [], append(...l) { this.kids.push(...l); }, remove() { this.off = true; }, offsetWidth: 90, offsetHeight: 30, set textContent(v) { this.text = v; }, get textContent() { return this.text; } });
test('the cloud: a pause first, one at a time, two answers, silence in a fight', async () => {
  globalThis.document = { createElement: node, head: node(), querySelector: () => null }; globalThis.innerWidth = 844; globalThis.innerHeight = 390; const layers = [], { createSmall, FIRST, PAUSE, STAY } = await import('../../web/sky/echo/small/talk.js'), THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js');
  let quiet = false; const camera = new THREE.PerspectiveCamera(), man = i => ({ kind: 'visitor', variant: 1, kindKey: 'visitor1', on: true, shown: 1, height: 1.7, x: i, y: 0, z: -2, play() {}, look() {}, talk() {}, at: () => ({ x: i, y: 1.7, z: -2 }) }), parts = { resto: { locals: [man(0), man(.6)].map((a, i) => ({ key: 'm' + i, a })) } }, me = { x: 0, y: 0, z: 0, yaw: 0 }, t = Object.assign(k => k, { of: q => q[0], lang: 'en' });
  const M = createSmall({ ui: { layer: () => { const l = node(); layers.push(l); return l; } }, t, w: { camera }, me, p: { vx: 0, vz: 0, ground: {} }, parts, sky: () => ({ hour: .4, weather: 'clear' }), quiet: () => quiet, rand: dice() }), run = s => { for (let i = 0; i < s * 10; i++) M.update(.1); }, up = () => layers.flatMap(l => l.kids).filter(e => !e.off && e.className === 'tl-b').length, soon = () => new Promise(r => setTimeout(r, 5));
  run(FIRST - 2); assert.equal(up(), 0); assert.ok(M.near, 'but you can talk to who stands beside you'); run(4); assert.equal(up(), 1); const q = layers[0].kids.find(e => e.className === 'tl-q' && !e.off); assert.equal(q.kids.length, 2); assert.equal(M.near, null);
  run(STAY + 1); await soon(); assert.equal(up(), 0, 'nobody answered: it goes by itself'); assert.ok(M.wait > PAUSE[0] - 5); run(PAUSE[0] - 10); assert.equal(up(), 0, 'a long pause');
  M.near.use(); assert.equal(up(), 1); layers[0].kids.filter(e => e.className === 'tl-q' && !e.off)[0].kids[1].onclick({ stopPropagation() {} }); await soon(); assert.equal(up(), 1, 'and then they answer');
  quiet = true; M.update(.1); await soon(); assert.equal(up(), 0, 'a fight or a film: silence'); M.wait = 0; run(30); assert.equal(up(), 0); assert.equal(M.near, null); M.dispose();
});
test('a guest from outside is never asked about a shift or colleagues; somebody of the restaurant is', () => {
  const shift = r => r[0] === 'team', W = createWords({ rand: dice(5) }), ask = team => { const s = new Set(); for (let i = 0; i < 400; i++) s.add(W.pick(W.now({ hour: .4, team }, i % 2 ? 'busy' : ''))); return [...s]; };
  assert.ok(ask(true).some(shift)); assert.ok(!ask(false).some(shift)); assert.equal(LINES.filter(shift).length, 11); for (const r of LINES) if (!shift(r)) assert.ok(!/restaurant|shift|at work|the team/i.test(r.slice(1, 4).map(q => q[0]).join(' ')), r[1][0]);
});
