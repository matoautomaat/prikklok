// Every file of the game can be read by a browser. Two branches can each add the same name to one file: git joins them without a word, and then no fight opens any more.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const look = `import { SourceTextModule } from 'node:vm'; import { readdirSync, readFileSync } from 'node:fs'; import { join } from 'node:path'; const bad = []; let n = 0;
for (const root of process.argv.slice(1)) for (const f of readdirSync(root, { recursive: true })) if (/\\.m?js$/.test(f)) { n++; try { new SourceTextModule(readFileSync(join(root, f), 'utf8')); } catch (e) { bad.push(f + ': ' + e.message); } } console.log(JSON.stringify({ n, bad }));`;
test('every file of the game and of its service can be read', () => {
  const at = p => fileURLToPath(new URL(p, import.meta.url)), r = spawnSync(process.execPath, ['--no-warnings', '--experimental-vm-modules', '--input-type=module', '-e', look, at('../../web/sky'), at('../../supabase/functions/echo')], { encoding: 'utf8', maxBuffer: 1e8 });
  assert.equal(r.status, 0, r.stderr); const { n, bad } = JSON.parse(r.stdout); assert.ok(n > 200); assert.deepEqual(bad, []);
});
