// Every sentence of the game that is written in the code as word('English', '中文') has its Chinese: a merge by hand once lost all of it in one file, and nothing noticed.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../../web/sky/', import.meta.url), files = readdirSync(root, { recursive: true }).map(String).filter(f => f.endsWith('.js') && !f.includes('vendor'));
test('no sentence without its Chinese', t => {
  const bad = []; let n = 0; for (const f of files) for (const m of readFileSync(new URL(f, root), 'utf8').matchAll(/\bword\((['"`])((?:\\.|(?!\1).)*[A-Za-z]{2}(?:\\.|(?!\1).)*)\1, (['"`])((?:\\.|(?!\3).)*)\3/g)) { if (/^[a-z]+\.[a-z]+$/.test(m[2])) continue; /* a key of texts.js */ n++; if (!/[\u4e00-\u9fff]/.test(m[4])) bad.push(`${f}: ${m[2]} | ${m[4]}`); }
  t.diagnostic(`${n} sentences`); assert.ok(n > 40, String(n)); assert.deepEqual(bad, []);
});
