import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { default: D } = await import('../../web/sky/combat/finale_8.js'), text = f => readFileSync(new URL('../../web/sky/combat/' + f, import.meta.url), 'utf8');

test('the long film of Meteor Rain: shots without a gap, keys in order, inside the length the director asks', () => {
  assert.equal(D.id, 8); assert.ok(D.long >= 7 && D.long <= 12); assert.ok(D.late > 0 && D.late < D.long); assert.equal(D.shots[0].from, 0); assert.equal(D.shots.at(-1).to, D.long);
  D.shots.forEach((s, i) => { if (i) assert.equal(s.from, D.shots[i - 1].to); assert.ok(s.to > s.from); assert.equal(s.keys[0][0], s.from); assert.equal(s.keys.at(-1)[0], s.to); });
});
test('every sound it plays is there, and can be heard', () => {
  for (const [, name] of text('finale_8.js').matchAll(/S\.play\('(\w+)'/g)) assert.ok(D.sounds[name] || D.files[name], name);
  for (const url of Object.values(D.files)) assert.ok(existsSync(fileURLToPath(url)), url);
  for (const [name, make] of Object.entries(D.sounds)) { const l = make(); let top = 0; for (const v of l) { assert.ok(Number.isFinite(v), name); top = Math.max(top, Math.abs(v)); } assert.ok(top > .2 && top <= 1, name + ' ' + top); assert.ok(l.length < 32000 * 3, name); }
});
test('the body goes down on one knee, calls and pulls down; and the director lets it be seen', () => {
  const c = x => Math.min(1, Math.max(0, x)), soft = x => (x = c(x)) * x * (3 - 2 * x), set = (r, l, k = 1) => { for (let i = 0; i < 14; i++) r[i + 1] += (l[i] - r[i + 1]) * c(k); };
  const at = t => { const r = new Array(21).fill(0); D.pose(r, t, set, { t, span: (a, b) => soft((t - a) / (b - a)), lin: (a, b) => c((t - a) / (b - a)) }); assert.ok(r.every(Number.isFinite)); return r; };
  assert.ok(at(.8)[7] > .8); assert.ok(at(6)[4] > 1.2); assert.ok(at(8.2)[4] < -.7); for (let t = 0; t < D.long; t += .1) at(t);
  assert.ok(+/act: \{ kind: 'cast', skill: 'finale', t: ([\d.]+)/.exec(text('finale.js'))[1] > .1); // view_pose.js blends out of the stance before in the first tenth of a second of an action
});
