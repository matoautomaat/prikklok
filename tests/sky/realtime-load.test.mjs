// Every part of the game can be read. main.js leaves out a part that does not load ("sky: without combat") and plays on, so
// one name declared twice, or an import that is not there, takes all fights away without a sound. That happened on 24-12.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';

const SKY = new URL('../../web/sky/', import.meta.url);
const files = ['', 'combat/', 'echo/', 'places/'].flatMap(d => readdirSync(new URL(d, SKY)).filter(f => f.endsWith('.js')).map(f => d + f)).filter(f => f !== 'play.js'); // play.js starts the game at once

test('every file of the game loads, with everything it imports', async () => {
  const bad = [];
  for (const f of files) try { await import(new URL(f, SKY)); } catch (e) { bad.push(`${f}: ${e.message}`); }
  assert.deepEqual(bad, []);
  assert.ok(files.length > 150);
});

test('what main.js asks for by name is there', async () => {
  const [{ createHunt }, { beginCombat }] = await Promise.all([import('../../web/sky/combat/integration.js'), import('../../web/sky/combat/profile_record.js')]);
  assert.equal(typeof createHunt, 'function'); assert.equal(typeof beginCombat, 'function');
});
