// The sound of the painted film 2 (art/sky/music/rose_painted.py): the moments stand in order inside their shots, and the song in the game was not made anew by it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const at = p => new URL('../../' + p, import.meta.url), T = JSON.parse(readFileSync(at('art/sky/music/rose_painted_times.json'))), py = readFileSync(at('art/sky/music/rose_painted.py'), 'utf8');
const { TOUCH, FULL } = await import('../../web/sky/echo/rose/cues.js');
test('the moments of the painted film stand in order', () => {
  const all = [T.drop, ...T.wind, ...T.through, ...T.birds.slice(1), ...T.fisher, ...T.hand]; assert.equal(T.drop, TOUCH); assert.equal(T.wind.at(-1), FULL); assert.equal(T.birds[0], FULL);
  for (let i = 1; i < all.length; i++) assert.ok(all[i] >= all[i - 1], `${all[i - 1]} before ${all[i]}`);
  assert.ok(T.ring > T.hand[0] && T.ring < T.hand[1], 'the ring while her hand is in the water');
  assert.ok(T.fisher[0] >= 44.3 && T.fisher[1] <= 46.6, 'the kingfisher in its own shot'); assert.ok(T.hand[0] >= 54.4 && T.hand.at(-1) <= 61.6, 'her hand in its own shot'); assert.ok(T.through[0] > FULL && T.through[1] <= T.birds[1], 'through the drop, then the birds');
});
test('the mix is a file of its own, as long as the song of the game, and every recording has its row', () => {
  assert.match(py, /make\(None, game=False\)/); const len = p => statSync(at(p)).size * 8; const a = len('web/sky/assets/rose/song.mp3') / 112e3, b = len('art/sky/music/rose_painted.mp3') / 160e3; assert.ok(Math.abs(a - b) < .3, `${a} ${b}`);
  const rows = readFileSync(at('docs/ROSE-SOUND-SOURCES.md'), 'utf8').split('\n').filter(l => l.startsWith('|')).map(l => l.split('|')[1]).join(',');
  for (const [, n] of py.matchAll(/(?:clip\(|struck\(|bed\('\w+', )'(\w+)'/g)) assert.match(rows, new RegExp(`\\b${n}\\b`), n);
});
test('the two scripts that make the song can be read by Python', t => {
  for (const f of ['art/sky/music/rose_song.py', 'art/sky/music/rose_painted.py']) { const r = spawnSync('python3', ['-c', 'import ast, sys; ast.parse(sys.stdin.read())'], { input: readFileSync(at(f)) }); if (r.error) return t.skip('no python3 here'); assert.equal(r.status, 0, `${f}: ${r.stderr}`); }
});
