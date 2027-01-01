import { FELL, FELL_MOST } from '../../web/sky/combat/rt_fell.js';
import { isSpell, LAST } from '../../web/sky/echo/rules/spells.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { TAPE, canonicalInput, createTape, decodeTape } from '../../web/sky/combat/profile_codec.js';
import { MAX_STEPS } from '../../web/sky/combat/rules.js';

const bad = { code: 'bad' };
const unpack = (text, max) => Array.from(decodeTape(text, max));
function record(frames) {
  const tape = createTape();
  for (const f of frames) tape.push(f);
  return tape.encode();
}

test('only canonical controls cross the wire, including a dodge derived from the stick', () => {
  const noisy = { x: 1, z: -1, move: 0, dodge: true, vx: 42, y: 1e5, hp: 100, result: 'win' };
  const a = canonicalInput(noisy);
  assert.equal(record([noisy]), record([{ x: 1, z: -1, dodge: true }]));
  assert.equal(a.move, Math.atan2(a.x, a.z));
  assert.ok(Math.abs(Math.hypot(a.x, a.z) - 1) < 1e-12);
  assert.equal(canonicalInput({ x: .07, move: 1 }).move, undefined);
  assert.equal(canonicalInput({ x: -.09 }).move, -Math.PI / 2);
  assert.equal(canonicalInput({ x: -1 }).z, 0);
  assert.equal(canonicalInput({ z: -1 }).x, 0);
  assert.equal(canonicalInput({ aim: 2 * Math.PI }).aim, 0);
  const neutral = canonicalInput();
  assert.equal(neutral.assist, 1);
  assert.equal(neutral.aim, undefined);
  assert.deepEqual(unpack(record([{}, noisy])), [neutral, a]);
});

test('two minutes of rotating analog movement, aiming and combat fit a single request', t => {
  const tape = createTape(), frames = [];
  for (let i = 0; i < 7200; i++) {
    const yaw = i * .12, strength = .6 + .38 * Math.cos(i * .043);
    const raw = {
      x: strength * Math.sin(yaw), z: strength * Math.cos(yaw), aim: -yaw * .73,
      attack: i % 7 === 0, dodge: i % 68 === 0, up: i % 130 < 33,
      skill: i % 80 === 0 ? 37 : 0, held: i % 112 < 45 ? 6 : 0, assist: .5,
    };
    const a = tape.push(raw);
    assert.ok(Math.hypot(a.x - raw.x, a.z - raw.z) < .005);
    assert.ok(Math.abs(Math.sin(a.aim - raw.aim)) < .0031 && Math.cos(a.aim - raw.aim) > 0);
    frames.push(a);
  }
  const text = tape.encode(), body = JSON.stringify({ action: 'huntEnd', args: {
    hunt: 'x'.repeat(60), tape: text,
  } });
  t.diagnostic('7,200 frames, ' + text.length + ' tape characters, ' + body.length + ' request characters');
  assert.match(text, /^[A-Za-z0-9_-]+$/);
  assert.ok(text.length < 23000 && body.length < 24000);
  assert.deepEqual(unpack(JSON.parse(body).args.tape, 7200), frames);
  assert.equal(record(frames), text);
});

test('a copy halfway preserves an unfinished run and partial character byte for byte', () => {
  const tape = createTape(), frames = [];
  for (let i = 0; i < 90; i++) {
    const f = { x: -.8, z: .3, aim: Math.PI - .025, held: 27 };
    if (i >= 42) { f.x = .25; f.aim = -Math.PI + .03; f.held = 0; }
    if (i >= 71) { f.aim = undefined; f.skill = 35; }
    const a = tape.push(f);
    frames.push(canonicalInput(f));
    a.x = f.x = 0; // the caller may reuse either object after this step
    const text = tape.encode();
    assert.equal(tape.encode(), text);
    assert.equal(text, record(frames));
    assert.deepEqual(unpack(text), frames);
  }
});

test('the longest fight of repeated directions fits, with strict elapsed and absolute frame caps', t => {
  const tape = createTape();
  for (let i = 0; i < MAX_STEPS; i++) {
    tape.push({ x: i % 480 < 240 ? 1 : -1, attack: i % 14 === 0, dodge: i % 160 === 0,
      skill: i % 300 === 0 ? 6 : 0, held: i % 300 < 55 ? 6 : 0, escape: i === MAX_STEPS - 1 });
  }
  const text = tape.encode();
  t.diagnostic(MAX_STEPS + ' frames, ' + text.length + ' tape characters');
  assert.ok(text.length < 23000 * MAX_STEPS / 14400);
  assert.throws(() => tape.push({}), bad);
  assert.throws(() => decodeTape(text, MAX_STEPS - 1).next(), bad);
  const frames = unpack(text, Infinity);
  assert.equal(frames.length, MAX_STEPS);
  assert.equal(frames.at(-1).escape, true);
  assert.equal(record(frames), text);
});

test('also the wildest recording of the longest fight there can be fits in what the service takes', () => {
  const tape = createTape(); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < MAX_STEPS; i++) { const a = r() * 6.28; tape.push({ x: Math.sin(a) * r(), z: Math.cos(a) * r(), aim: r() * 6.28 - 3.14, attack: r() < .5, dodge: r() < .5, skill: 1 + Math.floor(r() * 60), held: 1 + Math.floor(r() * 60) }); }
  const text = tape.encode(); assert.ok(text.length < 240000, text.length + ' characters'); assert.equal(unpack(text, Infinity).length, MAX_STEPS);
});

test('arbitrary turns, all button combinations and every skill round-trip identically', () => {
  const frames = Array.from({ length: 4096 }, (_, i) => ({
    x: Math.sin(i ** 2), z: Math.cos(i * 5), aim: i % 4 ? Math.cos(i / 16) * Math.PI : undefined,
    attack: !!(i & 1), dodge: !!(i & 2), lock: !!(i & 4), cycle: !!(i & 8),
    up: !!(i & 16), down: !!(i & 32), escape: !!(i & 64),
    skill: i % 47, held: (i * 13) % 47, assist: (i % 101) / 100,
  }));
  const text = record(frames);
  assert.ok(text.length > 24000); // the service rejoins multiple requests before decoding
  const replay = unpack(text);
  assert.deepEqual(replay, frames.map(canonicalInput));
  assert.equal(record(replay), text);
});

// Make invalid wire records directly so a matching bug in the writer cannot
// turn an out-of-range value into an innocuous valid input.
function wire(count, bits) {
  const bin = count.toString(2).padStart(18, '0') + bits;
  return TAPE + bin.match(/.{1,6}/g).map(group =>
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[parseInt(group.padEnd(6, '0'), 2)]).join('');
}

test('rejects invalid counts, runs, angles, abilities, assistance, truncation and trailing data', () => {
  const controls = '1000' + '1' + '00000000';
  const valid = record([{ x: .3, skill: 4, aim: .23 }, { aim: Math.PI }, {}, {}]);
  for (let i = 0; i < valid.length; i++) assert.throws(() => unpack(valid.slice(0, i)), bad);
  for (const text of [
    null, {}, [], 1, TAPE.repeat(240001), '1' + valid.slice(1), '2' + valid.slice(1), '4' + valid.slice(1), valid + 'A', valid.slice(0, -1) + '汉',
    wire(0, '00000000'), wire(MAX_STEPS + 1, '00001111' + (MAX_STEPS + 1).toString(2)),
    wire(1, '00000001'), wire(15, '00001111' + '000000000001111'), wire(1, '000000001'),
    wire(1, '0010' + '101'), wire(1, '0100' + '001'), wire(1, '0010' + '011'),
    wire(1, controls + '001' + '1000011'), wire(1, controls + '001' + '1101111'), // 67 and 111: seven bits hold them, but no spell has that number
    wire(1, controls + '010' + '0111111'),
    wire(1, controls + '100' + '1100101'),
  ]) assert.throws(() => unpack(text), bad);
  for (const n of [0, -1, NaN, 4.5, '4']) assert.throws(() => unpack(valid, n), bad);
  const tape = createTape();
  assert.throws(() => tape.encode(), bad);
  for (const input of [null, [], { x: Infinity }, { z: 2 }, { aim: NaN }, { attack: 'yes' },
    { skill: LAST + 1 }, { skill: FELL - 1 }, { skill: FELL + FELL_MOST }, { skill: 128 }, { held: -1 }, { skill: 1.5 }, { assist: 1.01 }]) {
    assert.throws(() => tape.push(input), bad);
  }
  tape.push({});
  assert.equal(tape.encode(), wire(1, '00000000'));
});

test('a recording has a single encoding for turns, buttons and repeat runs', () => {
  for (const text of [
    wire(2, '00000000' + '00000000'), // two neighbouring runs
    wire(1, '0001' + '0000000'), // unchanged strength
    wire(1, '0011' + '1111111' + '111' + '0000000001'), // full angle for a one-unit turn
    wire(1, '10001' + '00000001' + '000'), // attack edge as a full button set
    wire(1, '10001' + '00000010' + '001' + '0000000'), // unchanged skill
  ]) assert.throws(() => unpack(text), bad);
});

test('the eighth bit is the weapon kept pressed; no other word gets into it, and a recording of the older buttons is never read', () => {
  const plain = record([{ attack: true }, { attack: true }]);
  assert.equal(record([{ attack: true, nonlethal: true }, { attack: true, nonlethal: true }]), plain);
  assert.ok(!('nonlethal' in canonicalInput({ nonlethal: true })) && unpack(plain).every(f => !('nonlethal' in f)));
  assert.ok(unpack(wire(1, '1000' + '1' + '10000000' + '000'))[0].press); const kept = unpack(record([{ attack: true }, { press: true }, {}])); assert.deepEqual(kept.map(f => !!f.press), [false, true, false]);
  assert.ok(unpack(wire(1, '1000' + '1' + '00000010' + '000'))[0].dodge); // the same record without the bit is fine
  assert.equal(TAPE, '7'); for (const old of ['1', '2', '3', '4', '5', '6']) assert.throws(() => unpack(old + plain.slice(1)), bad);
});

test('the two orders to who walks with you cross the wire as one press, never as something held; a number from 47 on stays refused as long as no spell has it', () => {
  const frames = [{ skill: 62 }, {}, { skill: 63, x: .4, attack: true }, { skill: 63 }, { skill: 46, held: 46 }];
  assert.deepEqual(unpack(record(frames)), frames.map(canonicalInput));
  for (let id = 47; id < 128; id++) {
    if (isSpell(id)) { const one = [{ skill: id, held: id }]; assert.deepEqual(unpack(record(one)), one.map(canonicalInput)); continue; }
    const press = id === 62 || id === 63 || id >= FELL; // from 112 on: a friend beat number so many of them (rt_fell.js)
    if (!press) assert.throws(() => createTape().push({ skill: id }), bad, 'skill ' + id);
    assert.throws(() => createTape().push({ held: id }), bad, 'held ' + id);
    const bits = id.toString(2).padStart(7, '0'), start = '1000' + '1' + '00000000';
    if (!press) assert.throws(() => unpack(wire(1, start + '001' + bits)), bad); else assert.equal(unpack(wire(1, start + '001' + bits))[0].skill, id);
    assert.throws(() => unpack(wire(1, start + '010' + bits)), bad);
  }
});
