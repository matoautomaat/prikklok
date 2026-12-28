// One fixed-step input per frame. The client plays the same quantized values as
// the referee. No positions, velocities, hit results or independent dodge headings.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { MAX_STEPS } from './rules.js';
import { HELP, HOLD } from './rt_nature.js';
import { fellOf } from './rt_fell.js'; // TOGETHER
import { FIRST, LAST, isSpell } from '../echo/rules/spells.js';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const bad = () => { throw Object.assign(new Error('bad'), { code: 'bad' }); };
const keys = ['attack', 'dodge', 'lock', 'cycle', 'up', 'down', 'escape'];
// The eighth button bit once meant "leave it alive". It is reserved: always written as zero, and a recording that has it is refused.
const RESERVED = 1 << 7;
// The first character: which buttons and numbers a recording speaks. Raise it when a control changes its meaning, so an older
// recording can never be read with newer buttons (HUNT_VERSION guards the same for the whole simulation). 1: with songs and sparing.
// 2: without songs. 3: with the two orders to who walks with you. 4: with the eighteen spells.
// 5: a spell has seven bits (up to 127), since 64. 6: with the animals that a friend beat.
export const TAPE = '6', WIDE = 7;
const unit = 2 * Math.PI / 1024;
const angle = yaw => Math.round((yaw % (2 * Math.PI)) / unit) & 1023;
const radians = i => (i > 512 ? i - 1024 : i) * unit;
const delta = (a, b) => ((b - a + 512) & 1023) - 512;
const predict = (before, now) => before < 0 || now < 0 ? now : (2 * now - before) & 1023;
const validHeld = id => Number.isInteger(id) && id >= 0 && id <= LAST && (id < FIRST || isSpell(id)); // a number that is no spell (yet) stays refused
const validSkill = id => validHeld(id) || id === HELP || id === HOLD || fellOf(id) >= 0 /* a friend beat one of them (rt_shared.js) */; // an order is one press, never held

function pack(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) bad();
  const { x = 0, z = 0, skill = 0, held = 0, aim, assist = 1 } = input;
  if (!Number.isFinite(x) || !Number.isFinite(z) || Math.max(Math.abs(x), Math.abs(z)) > 1 + 1e-8 ||
      !validSkill(skill) || !validHeld(held) || aim != null && !Number.isFinite(aim) ||
      !Number.isFinite(assist) || assist < 0 || assist > 1) bad();
  let buttons = 0;
  for (let i = 0; i < keys.length; i++) {
    const v = input[keys[i]];
    if (v !== undefined && typeof v !== 'boolean') bad();
    if (v) buttons |= 1 << i;
  }
  const strength = Math.round(Math.min(1, Math.hypot(x, z)) * 127);
  return { strength, dir: strength ? angle(Math.atan2(x, z)) : 0, aim: aim == null ? -1 : angle(aim),
    buttons, skill: skill || 0, held: held || 0, assist: Math.round(assist * 100) || 0 };
}

function unpack({ strength, dir, aim, buttons, skill, held, assist }) {
  const yaw = radians(dir), scale = strength / 127;
  // Keep the four keyboard axes exact, including the zero component.
  const x = dir % 512 === 0 ? 0 : Math.sin(yaw) * scale;
  const z = dir % 512 === 256 ? 0 : Math.cos(yaw) * scale;
  const input = { x, z, move: scale > .08 ? Math.atan2(x, z) : undefined,
    aim: aim < 0 ? undefined : radians(aim), skill, held, assist: assist / 100 };
  for (let i = 0; i < keys.length; i++) input[keys[i]] = !!(buttons & (1 << i));
  return input;
}

export const canonicalInput = (input = {}) => unpack(pack(input));

function extras(a, b) {
  return (a.skill !== b.skill ? 1 : 0) | (a.held !== b.held ? 2 : 0) | (a.assist !== b.assist ? 4 : 0);
}
function changed(a, b, extra) {
  return (a.strength !== b.strength ? 1 : 0) | (a.dir !== b.dir ? 2 : 0) |
    (a.aim !== b.aim ? 4 : 0) | (a.buttons !== b.buttons || extra ? 8 : 0);
}

function writer(data = '', bits = 0, word = 0) {
  function write(value, width) {
    word = (word << width) | value;
    bits += width;
    while (bits >= 6) {
      bits -= 6;
      data += alphabet[(word >>> bits) & 63];
    }
  }
  return {
    write,
    copy: () => writer(data, bits, word),
    mark: () => [data, bits, word], back(m) { [data, bits, word] = m; },
    finish: () => data + (bits ? alphabet[(word << (6 - bits)) & 63] : ''),
  };
}

// The version (TAPE), three base64 digits of frame count, then six bits per character.
// Each record starts with changed fields (strength, heading, aim, buttons).
// A zero mask repeats the preceding input, initially neutral. Predict one more
// step of the same turn. Smooth rotation needs only three bits per changed angle,
// even on a fast camera turn across the -pi/pi seam.
export function createTape() {
  let last = pack({}), before = last, count = 0, repeats = 0;
  const stream = writer(), { write } = stream;
  function run(put) {
    if (!repeats) return;
    put(0, 4);
    put(Math.min(15, repeats - 1), 4);
    if (repeats >= 16) put(repeats, 15);
  }
  function turn(from, to) {
    const d = delta(from, to);
    if (to < 0) write(5, 3); // no aim
    else if (from >= 0 && Math.abs(d) <= 2) write(d + 2, 3);
    else if (from >= 0 && Math.abs(d) <= 15) { write(6, 3); write(d + 15, 5); }
    else { write(7, 3); write(to, 10); }
  }
  function push(input = {}) {
    if (count >= MAX_STEPS) bad();
    const a = pack(input), extra = extras(a, last), mask = changed(a, last, extra);
    count++;
    if (!mask) repeats++;
    else {
      run(write);
      repeats = 0;
      write(mask, 4);
      if (mask & 1) write(a.strength, 7);
      if (mask & 2) turn(predict(before.dir, last.dir), a.dir);
      if (mask & 4) turn(predict(before.aim, last.aim), a.aim);
      if (mask & 8) {
        if ((a.buttons ^ last.buttons) === 1 && !extra) write(0, 1); // ordinary attack edge
        else {
          write(1, 1);
          write(a.buttons, 8);
          write(extra, 3);
          if (extra & 1) write(a.skill, WIDE);
          if (extra & 2) write(a.held, WIDE);
          if (extra & 4) write(a.assist, 7);
        }
      }
    }
    before = last;
    last = a;
    return unpack(a);
  }
  // next: one more step behind it, only in this copy; the recording itself goes on where it was
  function encode(next) {
    if (next) { const was = [last, before, count, repeats, stream.mark()]; push(next); const all = encode(); [last, before, count, repeats] = was; stream.back(was[4]); return all; }
    if (!count) bad();
    // A copy: you may go on recording after this, even mid-character.
    const snapshot = stream.copy();
    run(snapshot.write);
    const header = TAPE + alphabet[count >>> 12] + alphabet[(count >>> 6) & 63] + alphabet[count & 63];
    return header + snapshot.finish();
  }
  return { push, encode };
}

export function* decodeTape(tape, maxSteps = MAX_STEPS) {
  if (typeof tape !== 'string' || tape.length > 240000 || tape[0] !== TAPE ||
      maxSteps !== Infinity && !Number.isSafeInteger(maxSteps)) bad();
  let i = 1, word = 0, bits = 0;
  function read(width) {
    while (bits < width) {
      if (i >= tape.length) bad();
      const value = alphabet.indexOf(tape[i++]);
      if (value < 0) bad();
      word = (word << 6) | value;
      bits += 6;
    }
    bits -= width;
    return (word >>> bits) & ((1 << width) - 1);
  }
  function turn(from) {
    const code = read(3);
    if (code === 5) return -1;
    if (code === 7) {
      const to = read(10);
      if (from >= 0 && Math.abs(delta(from, to)) <= 15) bad();
      return to;
    }
    if (from < 0) bad();
    const d = code === 6 ? read(5) - 15 : code - 2;
    if (code === 6 && (d > 15 || Math.abs(d) <= 2)) bad();
    return (from + d) & 1023;
  }
  let remaining = read(18);
  if (!remaining || remaining > Math.min(maxSteps, MAX_STEPS)) bad();
  // Require one spelling for every sequence, including the shortest angle and button forms.
  let last = pack({}), before = last, repeated = false;
  while (remaining) {
    const mask = read(4), a = mask ? { ...last } : last;
    let n = 1, extra = 0;
    if (!mask) {
      if (repeated) bad();
      n = read(4) + 1;
      if (n === 16) {
        n = read(15);
        if (n < 16) bad();
      }
      if (n > remaining) bad();
    }
    if (mask & 1) a.strength = read(7);
    if (mask & 2) a.dir = turn(predict(before.dir, last.dir));
    if (mask & 4) a.aim = turn(predict(before.aim, last.aim));
    if (mask & 8) {
      if (!read(1)) a.buttons ^= 1;
      else {
        a.buttons = read(8);
        extra = read(3);
        if ((a.buttons ^ last.buttons) === 1 && !extra) bad();
        if (extra & 1) a.skill = read(WIDE);
        if (extra & 2) a.held = read(WIDE);
        if (extra & 4) a.assist = read(7);
      }
    }
    if (a.dir < 0 || (!a.strength && a.dir) || !validSkill(a.skill) || !validHeld(a.held) || a.assist > 100 || a.buttons & RESERVED) bad();
    if (extra !== extras(a, last) || mask !== changed(a, last, extra)) bad();
    before = last;
    last = a;
    repeated = !mask;
    remaining -= n;
    if (!remaining && (i !== tape.length || (word & ((1 << bits) - 1)))) bad();
    for (let j = 0; j < n; j++) yield unpack(a);
  }
}
