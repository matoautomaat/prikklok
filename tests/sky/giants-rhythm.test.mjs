// The rhythm and the voices of the giants (the owner, 26-12-2026): walk, one named pattern, a real rest; a roar at the start, at a new act and with the great blow.
// Programs play here, not people. The numbers for all of them: node tests/sky/tools/giant-rhythm.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { load } from './tools/hunt-giants.mjs';
import { FULL, GIANTS } from '../../web/sky/combat/rt_kits.js';
import { REST, BETWEEN } from '../../web/sky/combat/rt_rhythm.js';
import { ROARS, WORDS } from '../../web/sky/combat/giant_lines.js';
import { createGiantVoice, whyOf, secondsOf, GAP } from '../../web/sky/combat/giant_voice.js';

const R = await load(), IDS = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', 'croaker', 'plough', 'skerrok', 'empress', 'ashyoke', 'uninvited'];

test('every act of every giant is a row of patterns with a name of their own, one to four blows, and a rest behind each (calling her brood is no blow)', () => {
  for (const id of IDS) for (const [i, kit] of GIANTS[id].entries()) {
    assert.ok(kit.strings.length >= 3 && new Set(kit.strings.map(s => s.name)).size === kit.strings.length, id + i);
    for (const s of kit.strings) { assert.ok(s.name && s.steps.length >= 1 && s.steps.length <= 4, `${id} ${i + 1} ${s.line}`); assert.ok((s.open >= REST[0] * 60 || s.line === 'brood!') && s.open <= REST[1] * 60, `${id} ${i + 1} ${s.line}: ${s.open}`); }
  }
});
test('in the first act it strikes under half of the time, and between two patterns there is time for you', () => {
  for (const id of IDS) {
    let busy = 0, all = 0, last = 0, on = false; const rests = [];
    for (const seed of [1, 2]) R.fight(id, 'good', { seed, live: true, watch(F) {
      const e = F.primary; if (e.phase !== 1 || F.result) { on = false; last = 0; return; }
      all++; const b = !!(e.string || e.cue); if (b) busy++; if (b && !on && last) rests.push(F.t - last); if (!b && on) last = F.t; on = b;
    } });
    assert.ok(busy / all < .45, `${id} strikes ${(busy / all).toFixed(2)}`); rests.sort((a, b) => a - b); assert.ok(rests.length > 3 && rests[rests.length >> 1] >= 2, `${id} rests ${rests.map(x => x.toFixed(1))}`);
  }
});
test('it calls once at the start, once at each new act, and nothing falls while it calls', () => {
  for (const id of IDS) { const said = []; R.fight(id, 'good', { seed: 3, live: true, watch(F) { for (const v of F.events) if (v.type === 'roar') said.push([v.why, v.phase, F.t]); if (F.t < 1.7) assert.ok(!F.primary.cue, id); } });
    assert.deepEqual(said.filter(v => v[0] === 'start').length, 1, id); assert.ok(said[0][0] === 'start' && said[0][2] < .1); const acts = said.filter(v => v[0] === 'act').map(v => v[1]); assert.deepEqual(acts, [2, 3].slice(0, acts.length), id); assert.ok(acts.length >= 1, id); }
});
test('each has a small voice of its own; not twice within 25 seconds, a new act always; words in English and Chinese', () => {
  for (const id of IDS) {
    const f = new URL(`../../web/sky/assets/say/giant-${id}.mp3`, import.meta.url); assert.ok(existsSync(f) && statSync(f).size < 120000, id); for (const why of ['start', 'act2', 'act3', 'great']) assert.ok(secondsOf(id, why) > .8 && secondsOf(id, why) < 6, id + why);
    let t = 0; const V = createGiantVoice(null, { get: async () => new ArrayBuffer(0), now: () => t, page: null });
    assert.ok(V.roar(id, 'start')); t = 5; assert.equal(V.roar(id, 'start'), null, 'an entrance has roared already'); assert.equal(V.roar(id, 'great'), null); assert.ok(V.roar(id, 'act2')); t = 5 + GAP - 1; assert.equal(V.roar(id, 'great'), null); t = 5 + GAP; assert.ok(V.roar(id, 'great'));
  }
  { let t = 0; const V = createGiantVoice(null, { get: async () => new ArrayBuffer(0), now: () => t, page: null }); assert.equal(V.greeted('nian'), false); V.came('nian'); t = 2; assert.equal(V.greeted('nian'), true, 'no second roar after an entrance'); assert.equal(V.greeted('nian'), false, 'only once'); V.came('nian'); t = 40; assert.equal(V.greeted('nian'), false); V.came('nian'); assert.equal(V.greeted('krakel'), false); }
  assert.equal(whyOf({ why: 'act', phase: 3 }), 'act3'); assert.equal(Object.keys(ROARS).length, IDS.length);
  assert.ok(!WORDS.ashyoke && secondsOf('ashyoke', 'herd') > 2, 'a bull does not speak'); for (const id of ['empress', 'holle']) for (const l of Object.values(WORDS[id])) { assert.equal(l.length, 3); assert.match(l[1], /^[\x20-\x7e’]+$/); assert.match(l[2], /[\u4e00-\u9fff]/); }
});

test('every pattern of every act is really used, and the great blow comes only after two others', () => {
  for (const id of IDS) {
    const used = new Set(); let since = 9, act = 1;
    for (const who of ['good', 'normal']) for (let seed = 1; seed <= (id === 'donderwiek' ? 40 : id === 'krakel' || id === 'ashyoke' ? 60 : 10); seed++) /* its last act is short: its rarest pattern needs more fights to be seen; in 80 fights krakel's 'crash and drop' came 5 times, now 4; ashyoke's 'out, in, and to his chest' 8 times, now 2 (1-1-2027) */ { let was = null; since = 9; act = 1; R.fight(id, who, { seed, live: true, watch: F => { const e = F.primary, s = e.string; if (e.phase !== act) act = e.phase; if (s && s !== was) { if (s.great) { assert.ok(since >= BETWEEN, id + ' great after ' + since); since = 0; } else if (s.name) { since++; used.add(act + ':' + s.name); } } was = s; } }); }
    GIANTS[id].map((row, i) => FULL[id]?.[i] || row /* as he is, not in his story form: ashyoke-turn.test.mjs has that one */).forEach((row, i) => { const l = (row.strings || row).map(s => s.name); assert.equal(l.filter(n => used.has(i + 1 + ':' + n)).length, l.length, `${id} act ${i + 1}: ${l.filter(n => !used.has(i + 1 + ':' + n)).join(', ')} never comes`); });
  }
});
