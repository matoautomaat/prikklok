// WOLKENTUIN: the list of files (web/sky/files.js) and the head start (web/sky/early.js). When this fails after you changed something in web/sky/assets
// or added an import to the game: node art/sky/files.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { packs } from '../../art/sky/split.mjs';
import { files, scripts, HOME, FIRST, LATER } from '../../art/sky/files.mjs';
import { FILES } from '../../web/sky/files.js';
import { first } from '../../web/sky/early.js';
import { LANDS } from '../../web/sky/courses.js';
import { bytes, ahead, share, leave } from '../../web/sky/fetch.js';

const SKY = new URL('../../web/sky/', import.meta.url), text = f => readFileSync(new URL(f, SKY), 'utf8');

test('the list is right: every file with what is in it, every script that is needed first', () => {
  for (const [f, s] of files()) assert.ok(readFileSync(f, 'utf8') === s, `${f} is out of date. Run: node art/sky/files.mjs`);
});
test('base, home and more hold every model of garden.pack and isles.pack once, and no land has to wait for the last', async () => {
  const P = {}, info = b => { b = gunzipSync(b); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).nodes.find(n => n.extras?.pieces).extras; };
  for (const [f, b] of await packs()) { assert.ok(existsSync(f) && gunzipSync(readFileSync(f)).equals(gunzipSync(b)), `${f} is out of date. Run: node art/sky/files.mjs`); P[f.split('/').pop()] = info(b); }
  const all = Object.values(P).flatMap(p => Object.keys(p.pieces)), want = ['garden', 'isles'].flatMap(n => Object.keys(info(readFileSync(new URL(`assets/${n}.pack`, SKY))).pieces)); assert.deepEqual([...new Set(want)].sort(), [...all].sort());
  const { needs, stem } = await import('../../web/sky/pieces.js'), { PLACES } = await import('../../web/sky/courses.js'), R = P['base.pack'].rest, has = (l, n) => l.includes(n) || l.includes(stem(n));
  for (const n of needs((await import('../../web/sky/places/isles.js')).makeCourse({ level: 2 }))) assert.ok(!has(R.more, n), 'home needs ' + n); for (const p of PLACES.filter(q => q.land)) for (const n of needs((await p.load()).makeCourse({ level: 2 }))) assert.ok(!has(R.more, n) && !has(R.home, n), p.key + ' needs ' + n);
});
test('what is loaded with import() before the first picture is on the list too', () => {
  const have = new Set(HOME.map(f => new URL(f, SKY).href)); // what comes when you need it (echo/, places/) is not looked at: it may come later
  for (const f of FIRST) for (const [, to] of text(f).matchAll(/import\('(\.[^']+)'\)/g)) if (!LATER.some(l => to.startsWith(l)) || to === './places/isles.js') assert.ok(have.has(new URL(to, new URL(f, SKY)).href), `${f} brings ${to}: put it in HOME in art/sky/files.mjs`);
});
test('all scripts of the list are there, each once, and home comes without the other lands', () => {
  const S = scripts(); assert.deepEqual(Object.keys(S), ['start', 'home', ...LANDS.slice(1)]);
  for (const [k, l] of Object.entries(S)) { assert.equal(new Set(l).size, l.length, k); for (const f of l) assert.ok(existsSync(new URL(f, SKY)), f); if (k !== 'start') for (const f of l) assert.ok(!S.start.includes(f) && (k === 'home' || !S.home.includes(f)), f); }
  // 75: the open combat brought three small ones that the rules and the ground need (rt_exact, mood, spells). Not a door for more.
  // 76: playing together brought same_clock (the clock of the world, from the first step). 78: the combat round brought aside (the phone held upright) and forge (what your weapon is worth).
  // 79: spells_more, the ONE file with the numbers and words of all later spells (docs/spells/NEW-SPELL.md); another spell is no other script.
  assert.ok(S.start.length + S.home.length <= 79, 'the first picture asks for ' + (S.start.length + S.home.length) + ' scripts');
});
test('what is asked for beforehand exists, for every land, quality and person', () => {
  for (const place of LANDS) for (const tier of [null, 'low', 'medium', 'high']) for (const who of ['lan', 'bo', 'xin', 'asami', 'masker']) { const l = first({ place, tier, look: { who, palette: 0, umbrella: 0 } }); assert.equal(new Set(l).size, l.length); assert.ok(!l.some(f => /look\/(far|hills)/.test(f)), 'the far things of the old gardens: no land draws them (look.js, scenery)'); for (const f of l) assert.ok(FILES[f], `${place} ${tier} ${who}: assets/${f} is not there`); }
});

const A = new URL('assets/nature.pack', SKY).href, good = readFileSync(new URL('assets/nature.pack', SKY)), answer = b => ({ ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) });
test('a file of assets has its version in its address and is not asked for again', async () => {
  const said = []; const b = await bytes(A, { get: async (u, o) => { said.push([u, o.cache]); return answer(good); } }); assert.equal(b.byteLength, good.length);
  assert.deepEqual(said, [[`${A}?v=${createHash('sha256').update(good).digest('hex').slice(0, 10)}${good.length.toString(36)}`, 'force-cache']]);
});
test('another file on the shelf than the list says: the server is asked, nobody stays on something old', async () => {
  const old = Buffer.from(good); old[100] ^= 1; const said = []; const b = await bytes(A, { get: async (u, o) => { said.push(o.cache); return answer(o.cache === 'force-cache' ? old : good); } });
  assert.deepEqual(said, ['force-cache', 'no-cache']); assert.ok(Buffer.from(b).equals(good));
  const c = await bytes(A, { get: async () => answer(old) }); assert.ok(Buffer.from(c).equals(old), 'the server itself has another one: then that is the right one');
});
test('scripts and rules have no version and are always asked for', async () => {
  const said = []; await bytes(new URL('main.js', SKY).href, { get: async (u, o) => { said.push([u, o?.cache]); return answer(good); } }); assert.deepEqual(said, [[new URL('main.js', SKY).href, undefined]]);
  const h = readFileSync(new URL('../_headers', SKY), 'utf8'); assert.match(h, /\n\/sky\/\*\n\s+Cache-Control: no-cache\n/); assert.ok(!/\/sky\/[^*\n][^\n]*\n\s+Cache-Control: (?!no-cache)/.test(h), 'nothing under /sky/ may be kept without asking: the version is only in the address, not in the rule');
});
test('asked for beforehand is asked for once, and the bar knows how much of it is in', async () => {
  const was = globalThis.fetch; let n = 0; assert.equal(share(), -1); globalThis.fetch = async () => { n++; return answer(good); };
  try { ahead([A, A]); assert.equal(share(), 0); const b = await bytes(A); assert.equal(b.byteLength, good.length); await new Promise(r => setTimeout(r, 5)); assert.equal(share(), 1); assert.equal(n, 1); leave(); assert.equal(share(), -1); } finally { globalThis.fetch = was; }
});
test('the bar is honest: it is only full when the graphics card has drawn everything once, and that goes in portions', () => {
  const m = text('main.js'), w = text('world.js'), bar = /ui\.loading\((0\.7 \* [^;]+)\); \}/.exec(m)?.[1]; assert.ok(bar, 'main.js: bar()');
  const k = new Function('s', 'made', 'drawn', 'return ' + bar), lit = v => [0, 1, 2, 3, 4, 5, 6].filter(i => i < Math.min(1, v) * 7).length; // as ui.js lights the paws
  assert.ok(lit(k(1, 1, 0)) < 6, 'everything in and built, nothing drawn: not nearly full'); assert.equal(lit(k(1, 1, 1)), 7); assert.equal(lit(k(-1, 1, 1)), 7); assert.ok(k(0.5, 0.3, 0) > k(0.2, 0.3, 0));
  assert.match(m, /w\.warm\(k => \{[^}]*drawn = k; bar\(\); \}[,)]/); assert.match(w, /await bits\(k => tell\(/); assert.match(w, /finally \{ for \(const \[o, m\] of l\) o\.layers\.mask = m; \}/); // whatever happens, everything can be seen again
});
