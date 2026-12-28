// No name stands twice in one object, class or function. On 27-12 audio.js had two functions `hush`, one from each of two branches that came together: the second took the place of the first,
// and after every finishing film the music of the land stayed off. Such a join has no conflict, loads and passes the other tests. twice.mjs reads all scripts and says where.
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url)), run = (...a) => JSON.parse(execFileSync(process.execPath, ['--expose-internals', '--no-warnings', join(root, 'tests/sky/twice.mjs'), ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })), names = code => run('--code', code).map(u => u.name);

test('in the game and in its server every name stands once where it stands', () => {
  const { files, bad } = run('web/sky', 'supabase/functions/echo'); assert.ok(files > 600, 'only ' + files + ' files read');
  assert.equal(bad.length, 0, 'the second takes the place of the first:\n' + bad.map(b => `  ${b.file}:${b.line}  ${b.name}  (first at line ${b.first})`).join('\n'));
});
test('it finds the two of audio.js, and their relatives', () => {
  assert.deepEqual(names('const api = { hush(k = 1) {}, quiet: false, hush(on, who) {} };'), ['hush']); assert.deepEqual(names("({ a: 1, 'a': 2, 1: 3, '1': 4 });"), ['a', '1']); assert.deepEqual(names('({ get a() { return 1; }, a: 2 });'), ['a']);
  assert.deepEqual(names('class A { go() {} go() {} static go() {} #x = 1; }'), ['go']); assert.deepEqual(names('function f() { function g() {} function g() {} }'), ['g']); assert.deepEqual(names('({ get a() { return 1; }, set a(v) {}, get a() { return 2; } });'), ['a']);
});
test('and it says nothing about good scripts', () => {
  assert.deepEqual(names('const k = 1; ({ get a() { return 1; }, set a(v) {}, b: { a: 1 }, [k]: 1, [k]: 2, ...z, c: 1 }); ({ a: 1, ...z, a: 2 }); class A { get w() { return 1; } set w(v) {} static w = 1; } if (k) { function q() {} } else { function q() {} }'), []);
});
