// ECHO ISLES: how long it takes to evolve animals with the food that is really in the tables (rules/treasures.js), for five ways to play. A count, not a played
// game: `min` is how many minutes a place takes with looking for it, `loss` how much of the time goes to other fun. Those are estimates; the food is not.
//   node --test tests/echo/food_pace.test.mjs        node tests/echo/food_pace.test.mjs --table
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, BY_ID } from '../../web/sky/echo/rules/species.js';
import { xpFor } from '../../web/sky/echo/rules/grow.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { LEARN } from '../../web/sky/echo/rules/core.js';
import * as F from '../../web/sky/echo/rules/treasures.js';

// from which level of the traveller a land is comfortable, and how many minutes one place in it takes
const LAND = { isles: [1, 4], fair: [2, 4], castle: [12, 5], haunt: [12, 5], bellwater: [14, 6], peak: [18, 6], skerry: [20, 6] }, src = [];
const add = (n, min, lv, kind, snacks, learn = 0) => { for (let i = 0; i < n; i++) src.push({ min, lv, kind, snacks, learn }); };
for (const [land, chests] of Object.entries({ isles: 11, castle: 4, peak: 4, bellwater: 3 })) add(chests, LAND[land][1] - 1, LAND[land][0], 'explore', 4);
add(7, 3.5, 2, 'quest', 2, 40); add(1, 6, 7, 'quest', 2, 60); add(18, 3.5, 4, 'fight', 2, 40); add(4, 5, 12, 'fight', 2, 30); add(11, 14, 34, 'fight', 5); add(3, 8, 5, 'explore', 0);
for (const c of F.TREASURES) src.push({ any: true, min: 4, lv: (LAND[c.id.match(/^t_([a-z]+)/)[1]] ?? LAND.isles)[0], kind: 'explore', snacks: 0 }); // what is in a big chest is for you, not for them
for (const d of F.DISHES) src.push({ id: d.id, min: LAND[d.land][1], lv: LAND[d.land][0], kind: 'explore', snacks: 0, dishes: { [d.family]: 1 } });
for (const d of F.FEASTS_AT) src.push({ min: 10, lv: 3, kind: 'explore', snacks: 0, feast: d.family });
const HARD = { 'meadow.easy': [1, 4], 'meadow.hard': [3, 5], 'falls.hard': [6, 6], 'ember.hard': [7, 6], 'crags.hard': [8, 6], 'moon.hard': [10, 6] };
for (const m of F.MEALS) { const [lv, min] = m.by.temple ? HARD[m.by.temple] : [Math.max(LAND[m.land][0], 3), m.by.tale ? 15 : 9]; src.push({ id: m.id, any: !!(m.by.temple || m.by.tale), min, lv, kind: 'quest', snacks: (m.snacks | 0) + (m.by.temple ? 2 : 0), learn: m.by.temple ? 60 : 0, feast: m.feast, dishes: m.dishes ? { [m.family ?? 'first']: m.dishes } : null }); }
// day: minutes of play a day (the springs count real hours); guide: how much more often you go where the book points
export const PLAYERS = {
  explorer: { explore: 1, quest: 0.8, fight: 0.4, loss: 1.35, fights: 12, guide: 4, day: 90 }, fighter: { explore: 0.35, quest: 0.5, fight: 1, loss: 1.35, fights: 30, guide: 3, day: 90 },
  casual: { explore: 0.8, quest: 0.8, fight: 0.3, loss: 1.9, fights: 8, guide: 4, day: 45 }, peaceful: { explore: 1, quest: 1, fight: 0, loss: 1.5, fights: 0, guide: 4, day: 60 },
  clumsy: { explore: 0.8, quest: 0.7, fight: 0.4, loss: 1.9, fights: 8, guide: 2, day: 45, random: true },
};
const needOf = id => { let k = 0; for (let l = 3; l < BY_ID[id].grows.level; l++) k += xpFor(l); return k; };
function play(p, seed) {
  const r = rng(seed * 7919), start = ['bambas', 'vonkel', 'porsela'][seed % 3], first = BY_ID[start].family, own = [{ id: start, need: needOf(start) }], evo = [], bag = { s: 6, d: { [first]: 1 }, f: {} };
  const come = [start, ...SPECIES.filter(s => s.grows && s.id !== start).map(s => [s, s.grows.level + r()]).sort((a, b) => a[1] - b[1]).map(q => q[0].id)], left = src.filter(q => p[q.kind] > 0), spring = {}; let t = 12;
  const put = q => { bag.s += q.snacks; for (const f in q.dishes) { const g = f === 'first' ? first : f; bag.d[g] = (bag.d[g] | 0) + q.dishes[f]; } if (q.feast) { const g = q.feast === 'first' ? first : q.feast; bag.f[g] = (bag.f[g] | 0) + 1; } };
  const again = {}; // a returning feast: once in 20 hours a family
  while (evo.length < come.length && t < 24000) {
    const lv = 3 + t / 60 * (p.fights > 20 ? 3 : 2), now = own.find(o => !o.done) ?? own[0], fam = BY_ID[now.id].family, day = t / p.day * 24, ok = left.filter(q => q.lv <= lv);
    const full = F.SPRINGS.filter(id => day - (spring[id] ?? -99) >= 20), wait = own.find(o => !o.done && o.need <= 0 && !(bag.f[BY_ID[o.id].family] > 0)), w = ok.map(q => p[q.kind] / (1 + q.lv / 8) * (q.feast === fam || q.feast === 'first' || q.dishes?.[fam] ? p.guide : 1));
    if (wait && !left.some(q => q.feast === BY_ID[wait.id].family) && day - (again[BY_ID[wait.id].family] ?? -99) >= 20) { const f = BY_ID[wait.id].family; again[f] = day; bag.f[f] = (bag.f[f] | 0) + 1; t += 8 * p.loss; } // the temple once more
    else if (full.length && (!ok.length || r() < 0.12)) { const id = full[Math.floor(r() * full.length)]; spring[id] = day; const i = left.findIndex(q => q.id === id); if (i >= 0) left.splice(i, 1); put({ snacks: 0, dishes: { [F.familyAt(id)]: 1 } }); t += 5 * p.loss; }
    else if (!ok.length) t += 10; else { let a = r() * w.reduce((x, y) => x + y, 0), i = 0; while ((a -= w[i]) > 0 && i < w.length - 1) i++; const q = ok[i], dt = q.min * p.loss; left.splice(left.indexOf(q), 1); if (F.SPRINGS.includes(q.id)) spring[q.id] = day; t += dt; put(q); const n = q.any ? left.findIndex(o => o.id === 'first') : -1; if (n >= 0) { put({ ...left[n], snacks: 0 }); left[n] = { ...left[n], id: '', feast: null, dishes: null }; } /* whichever comes first brings the first feast */ now.need -= ((q.learn | 0) + dt / 60 * p.fights * (8 + 2 * Math.min(lv, 12)) * 0.8) * LEARN; }
    if (own.length < come.length && t > own.length * 22 * p.loss) { own.push({ id: come[own.length], need: needOf(come[own.length]) }); t += 8 * p.loss; }
    if (p.random) { // whoever happens to stand there gets whatever is on top; also who is long done
      for (const f in bag.d) while (bag.d[f] > 0) { const o = own[Math.floor(r() * own.length)]; bag.d[f]--; o.need -= F.dishXp(f, BY_ID[o.id].family); } while (bag.s > 0) { own[Math.floor(r() * own.length)].need -= 26; bag.s--; }
    } else { // each dish to its own family; the snacks to who can evolve first
      const q = own.filter(o => !o.done).sort((a, b) => !!bag.f[BY_ID[b.id].family] - !!bag.f[BY_ID[a.id].family] || a.need - b.need);
      for (const o of q) { const f = BY_ID[o.id].family; while (o.need > 0 && bag.d[f] > 0) { bag.d[f]--; o.need -= F.DISH_XP; } } const o = q[0]; while (o?.need > 0 && bag.s > 0) { bag.s--; o.need -= 26; }
    }
    for (const o of own) { const f = BY_ID[o.id].family; if (!o.done && o.need <= 0 && bag.f[f] > 0) { bag.f[f]--; o.done = true; evo.push(t / 60); } }
  }
  return evo;
}
const at = (l, q = 0.5) => l.slice().sort((a, b) => a - b)[Math.floor(l.length * q)];
export const table = (games = 200) => Object.fromEntries(Object.entries(PLAYERS).map(([k, p]) => { const g = Array.from({ length: games }, (_, i) => play(p, i + 1)); return [k, { first: at(g.map(e => e[0] ?? 999)), slow: at(g.map(e => e[0] ?? 999), 0.9), third: at(g.map(e => e[2] ?? 999)), tenth: at(g.map(e => e[9] ?? 999)), all: at(g.map(e => e[19] ?? 999)), least: Math.min(...g.map(e => e.length)) }]; }));
if (process.argv.includes('--table')) { for (const [k, q] of Object.entries(table())) console.log(k.padEnd(9), Object.entries(q).map(([n, v]) => `${n} ${n === 'least' ? v : v.toFixed(1)}`).join('  ')); process.exit(0); }

test('nobody gets stuck and nobody is done in an evening: five ways to play, counted', () => {
  const T = table(80), say = JSON.stringify(T);
  for (const k in T) { assert.equal(T[k].least, SPECIES.filter(s => s.grows).length, `${k} can evolve everybody: ${say}`); assert.ok(T[k].first > 0.5 && T[k].all > 12, `${k}: it stays something to look forward to ${say}`); }
  for (const k in T) { assert.ok(T[k].first <= 1.5, `${k}: the first one well within two hours ${say}`); assert.ok(T[k].slow <= (k === 'clumsy' ? 3 : 2.2), `${k}: also for nearly everybody ${say}`); }
});
