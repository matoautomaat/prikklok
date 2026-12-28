// The fight comes before all that is only pretty (main.js), so whoever stands before a giant just after the first picture can strike. node --test tests/sky/fight_first.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), at = s => { const i = code.indexOf(s); assert.ok(i > 0, 'not found: ' + s); assert.equal(code.indexOf(s, i + 1), -1, 'twice: ' + s); return i; };
test('the fight is fetched after the first picture, and made before the other living parts', () => {
  const picture = at("state = 'play'; G.playAt"), fetch_ = at("['./combat/integration.js', './echo/wild.js']) import(f)"), first = at("if (early) { await living_('wild')"), pretty = at('if (!C.live) await w.pieces.rest?.()'), rest = at('for (const k of Object.keys(FILES))');
  assert.ok(picture < fetch_ && fetch_ < first && first < pretty && pretty < rest); assert.ok(code.slice(first, pretty).includes('await arms()')); assert.ok(code.slice(first, pretty).includes("living_('pack')"), 'your companion is there for it');
});
test('while you fight nothing else is built, and a part is made once', () => {
  assert.match(code, /hold = async \(\) => \{ while \(!closed && parts\.combat\?\.on\) await nap\(300\); \}/); assert.match(code, /await living_\(k\); if \(closed\) return; await hold\(\);/); assert.match(code, /living_ = async k => \{[^\n]*\n\s+if \(parts\[k\]\) return;/);
});
test('the time a coming world may hold a blow begins when the fight is there, not when everything is', () => {
  assert.match(code, /if \(fight\) G\.armed \|\|= performance\.now\(\); return fight;/); assert.match(code, /settled = \(\) => G\.armed \? [^:]*G\.armed > 3000 :/);
});
test('who walks with you is there first: before all other living parts, after the fight, and only when somebody walks with you', () => {
  const walkers = at('await walkers; if (closed) return;'), her = at("for (const k of [ice && 'snow', (ice || T?.guest) && 'guest', (ice || T?.guest) && 'carry']) if (k) { await living_(k); if (closed) return; }"), pack = at("await living_('pack')"), rest = at('for (const k of Object.keys(FILES))'), fight = at("if (early) { await living_('wild')");
  assert.ok(fight < walkers && walkers < her && her < pack && her < rest); assert.ok(code.includes('ice = T?.snow?.e === 1 || T?.snow?.b === 1'), 'the girl you freed and the snowman, while they follow you'); assert.match(code, /snow: \[?['"(]/); assert.match(code, /guest: \[?['"(]/); assert.match(code, /carry: \[?['"(]/);
});
