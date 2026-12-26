// The game speaks English and Chinese. This fails when a Dutch text comes back (after joining work that was still in Dutch):
// run node art/sky/english.mjs, add what it does not know to art/sky/english/words.json, run it again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ROOT, files, translate, isDutch } from '../../art/sky/english.mjs';
import { texts, KEYS } from '../../web/sky/texts.js';

const read = f => readFileSync(ROOT + f, 'utf8');

test('no Dutch is left in the game', () => {
  const list = files().filter(f => f.startsWith('web/') && existsSync(ROOT + f)), old = [], dutch = [];
  assert.ok(list.length > 300);
  for (const f of list) { const src = read(f), r = translate(f, src); if (r.out !== src) old.push(`${f} (${r.changed})`); dutch.push(...r.dutch); }
  assert.deepEqual(old, [], 'run node art/sky/english.mjs'); assert.deepEqual(dutch, [], 'add these to art/sky/english/words.json');
});

test('the check itself sees Dutch, in every shape the game uses', () => {
  const cn = '\u4f60\u597d', f = 'web/sky/new.js';
  for (const s of [`a = ['Wat een mooie dag', '${cn}']`, `a = { nl: 'Wat een mooie dag', zh: '${cn}' }`, `a = zh ? '${cn}' : 'Wat een mooie dag'`, `word('Wat een mooie dag', '${cn}')`, 'a = `Wat een ${b} dag`, c = `' + cn + '${b}`', `el.textContent = 'Kom nog een keer terug'`, 'h = `<button aria-label="Terug naar de kaart"></button>`'])
    assert.equal(translate(f, s).dutch.length, 1, s);
  assert.equal(translate(f, `a = ['Opnieuw proberen', '${cn}']`).out, `a = ['Try again', '${cn}']`);
  assert.equal(translate(f, 'a = [`Nog ${n} keer`, `' + cn + '${n}`]').changed + translate(f, 'a = [`Nog ${n} keer`, `' + cn + '${n}`]').dutch.length, 1);
  assert.equal(translate(f, 'word(`Win ${n} ${n > 1 ? "gevechten" : "x"}`, `' + cn + '${n}`)').dutch.length, 1, 'a word put into a text');
  for (const s of [`a = ['A lovely day', '${cn}']`, `q('.a .b > i')`, `// Kom nog een keer terug`, `a = ['wǒ de xuě', '${cn}']`]) assert.deepEqual(translate(f, s).dutch, [], s);
});

test('Chinese for a Chinese phone, English for everybody else', () => {
  const en = texts('en'), zh = texts('zh'); assert.equal(en('name'), 'Echo Isles'); assert.equal(zh.lang, 'zh');
  for (const l of ['nl', 'hu', 'fr', 'en-GB', '', undefined]) { assert.equal(texts(l).lang, 'en'); assert.equal(texts(l)('name'), 'Echo Isles'); }
  for (const k of KEYS) assert.ok(!isDutch(en(k)), `${k}: ${en(k)}`);
  const app = read('web/app.js'), at = app.indexOf('function skyButton'), button = app.slice(at, app.indexOf('</button>', at)); assert.match(button, /Echo Isles/); assert.doesNotMatch(button, /Wolkentuin|Felhőkert|Jardin/);
});
