// ECHO ISLES: the lands on the other turtles, as far as the server has to know them: who lives there and what lies there.
//   node tests/sky/lands.test.mjs --write      writes web/sky/echo/rules/lands.js from places/castle.js, haunt.js, fair.js, peak.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { makeCourse as haunt } from '../../web/sky/places/haunt.js';
import { makeCourse as fair } from '../../web/sky/places/fair.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';

const LANDS = { castle: castle(), haunt: haunt(), fair: fair(), peak: peak() }, FILE = new URL('../../web/sky/echo/rules/lands.js', import.meta.url);
const n2 = v => +v.toFixed(2), row = o => '    { ' + Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : n2(v)}`).join(', ') + ' },', list = l => (l.length ? `[\n${l.map(row).join('\n')}\n  ]` : '[]');
const facts = () => ['// ECHO ISLES: who lives in the lands on the other turtles and what lies there, as plain data, for the server (it cannot load a land itself).',
  '// Written by `node tests/sky/lands.test.mjs --write` from places/: change it there, never here. Every land has a list of its own: who is where',
  '// is worked out per list (wilds.js), so a new home here never changes who you meet on the isles.', 'export const LANDS = {',
  ...Object.entries(LANDS).map(([k, C]) => `  ${k}: { HOMES: ${list(C.homes.map(({ id, area, x, y, z, r, slots, kind }) => ({ id, area, x, y, z, r, slots, kind })))}, FINDS: ${list(C.finds.map(({ id, area, kind, x, y, z }) => ({ id, area, kind, x, y, z })))} },`), '};', ''].join('\n');
if (process.argv.includes('--write')) { writeFileSync(FILE, facts()); console.log('written', FILE.pathname); }

test('the facts for the server are those of the lands', () => { assert.equal(readFileSync(FILE, 'utf8'), facts(), 'run: node tests/sky/lands.test.mjs --write'); });

// every land you can fly to is known by the server: without its line there, everything that lives or lies in it is refused
test('no land you can fly to is missing', async () => { const { LANDS: ALL } = await import('../../web/sky/courses.js'); assert.deepEqual(ALL.filter(k => k !== 'isles' && !LANDS[k]), []); });
