// No script of the game uses a name that nobody made. On 26-12 the wok tripped over a `b` whose line had been taken away: the script loads, every test
// passes, and it only breaks when somebody tosses the wok. names.mjs reads all scripts, in about a second, and says where such a name stands.
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url)), run = (...a) => JSON.parse(execFileSync(process.execPath, ['--expose-internals', '--no-warnings', join(root, 'tests/sky/names.mjs'), ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })), names = code => run('--code', code).map(u => u.name);

test('every name in the game and in its server is made somewhere', () => {
  const { files, bad } = run('web/sky', 'supabase/functions/echo'); assert.ok(files > 600, 'only ' + files + ' files read');
  assert.equal(bad.length, 0, 'names that nobody made (a real browser name? add it to the list in tests/sky/names.mjs):\n' + bad.map(b => `  ${b.file}:${b.line}  ${b.name}`).join('\n'));
});
test('it finds the fault of the wok, and its relatives', () => {
  assert.deepEqual(names('const parts = {}; function put(n) { const q = parts[n]; let g = 0; if (b) g = 1; const B = b || q; return [g, B]; } put(1);'), ['b', 'b']);
  assert.deepEqual(names('{ const a = 1; } a;'), ['a'], 'made in another block'); assert.deepEqual(names('for (const i of []) {} i;'), ['i']); assert.deepEqual(names('try {} catch (e) {} e;'), ['e']);
  assert.deepEqual(names('const o = { a, b: c, [d]: 1 };'), ['a', 'c', 'd']); assert.deepEqual(names('x = 1; y++; `${z}`;'), ['x', 'y', 'z']); assert.deepEqual(names('const { a = q } = {}; (m = n) => m;'), ['q', 'n']); assert.deepEqual(names('const f = () => name;'), ['name'], 'a short name of the browser is nearly always a mistake');
});
test('and it says nothing about good scripts', () => {
  assert.deepEqual(names(`import d, { a as b } from './x.js'; import * as N from './y.js'; use(); function use() { return later + arguments.length; } const later = 1; { var old = 2; } old;
    const { p, q: { r = p }, ...rest } = d, [s, , ...t] = b; class K extends N.X { #z = 1; static v = K; get w() { return this.#z; } static { K.u = 1; } } const F = function me(n) { return n ? me(n - 1) : K; };
    out: for (let i = 0, j; i < 3; i++) { for (const k in rest) { if (k) continue out; } j = i; } typeof maybe; F?.(r, s, t, { later, p: 1 }.p); try { F(); } catch { F(); } try { F(); } catch ({ message }) { message; }
    switch (1) { case 1: { const m = 1; m; } } export { use as default }; export { zz } from './z.js'; import.meta.url; window.name; new Map(); async () => { for await (const c of d) c; };`), []);
});
