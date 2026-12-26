// The green arrows round you and the one button that puts on the best of your bag (web/sky/echo/best.js), by the real rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { heroOf, changeHero, ITEMS, statsOf } from '../../web/sky/echo/rules/hero.js';
import { bestOf } from '../../web/sky/echo/best.js';
import { better, scoreOf } from '../../web/sky/echo/you.js';
import { WORDS } from '../../web/sky/echo/words_you.js';

const hero = (gear, bag) => { const h = heroOf({}); h.bag = [...new Set(['sword0', ...Object.values(gear), ...bag])]; h.found = [...h.bag]; h.gear = { weapon: 'sword0', ...gear }; return h; };
const wear = h => { const l = bestOf(h, better); for (const q of l) changeHero(h, { equip: q.id, ...(q.slot === 'ring2' && { slot: 'ring2' }) }); return l; };

test('it finds what is better, fills what is empty, and after one tap nothing is left to do', () => {
  const h = hero({ weapon: 'sword1', helmet: 'helmet1', chest: 'chest4' }, ['sword4', 'helmet3', 'helmet2', 'chest1', 'gloves2', 'cloak3', 'offhand1']), a = statsOf(h).attack;
  assert.deepEqual(Object.fromEntries(wear(h).map(q => [q.slot, q.id])), { weapon: 'sword4', offhand: 'offhand1', helmet: 'helmet3', cloak: 'cloak3', gloves: 'gloves2' });
  assert.equal(h.gear.chest, 'chest4', 'a worse one stays in the bag'); assert.ok(statsOf(h).attack > a); assert.deepEqual(bestOf(h, better), []);
});
test('your own kind of weapon stays, a named one is never changed, and both hands leave no arrow at the shield', () => {
  assert.deepEqual(bestOf(hero({ weapon: 'bow1' }, ['sword6', 'offhand4']), better), []);
  assert.deepEqual(bestOf(hero({ weapon: 'thunder' }, ['sword6']), better), []);
});
test('two rings: the two best, the one that stays keeps its finger, never one ring on two fingers', () => {
  const rings = Object.values(ITEMS).filter(i => i.slot === 'ring').map(i => i.id);
  for (const one of [undefined, ...rings]) for (const two of [undefined, ...rings]) for (const bag of [[], ['ring3'], ['ring6', 'ring4'], ['ring1', 'ring3', 'ring6']]) {
    if (one && one === two) continue; const h = hero({ ...(one && { ring: one }), ...(two && { ring2: two }) }, bag), n = new Set([one, two, ...bag].filter(Boolean)), want = [...n].sort((a, b) => scoreOf(h, b) - scoreOf(h, a)).slice(0, 2).sort();
    const l = wear(h); assert.ok(l.length <= 2); assert.deepEqual([h.gear.ring, h.gear.ring2].filter(Boolean).sort(), want, `${one} ${two} ${bag}`); assert.deepEqual(bestOf(h, better), []);
  }
});
test('of one kind a higher level is always the better one, as its colour says', () => {
  const h = heroOf({}), kinds = {}; for (const i of Object.values(ITEMS)) if (/^\D+[0-6]$/.test(i.id)) (kinds[i.id.slice(0, -1)] ||= []).push(i); assert.ok(Object.keys(kinds).length > 18);
  const wrong = []; for (const L of Object.values(kinds)) { L.sort((a, b) => a.rarity - b.rarity); for (let n = 1; n < L.length; n++) if (!(better(h, L[n].id, L[n - 1].id) > 0)) wrong.push(`${L[n].id} ${scoreOf(h, L[n].id).toFixed(3)} < ${scoreOf(h, L[n - 1].id).toFixed(3)}`); } assert.deepEqual(wrong, []);
});
test('its words are there in English and Chinese', () => { for (const k of ['you.best', 'you.better']) assert.ok(WORDS[k].length === 2 && /[a-z]/i.test(WORDS[k][0]) && /[\u4e00-\u9fff]/.test(WORDS[k][1]), k); });
