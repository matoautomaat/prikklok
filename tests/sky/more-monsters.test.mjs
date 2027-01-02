// More animals in the other lands, and always back: where they live, that no home stays empty, and that whoever you beat comes again as a new meeting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { HOMES } from '../../web/sky/echo/rules/homes.js';
import { wildsAt, wildById, wildThen, oneOf, LIFE, WINDOW, GRACE } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { moor } from '../../web/sky/places/wharf.js';

const T0 = 1.8e12, KEYS = ['castle', 'haunt', 'peak', 'bellwater', 'skerry'], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z, (a.y ?? b.y) - b.y);
const land = {}; for (const k of KEYS) { const { makeCourse } = await import(`../../web/sky/places/${k}.js`); const C = land[k] = makeCourse(); moor(C); C.late?.(); }

test('there is room at every home, and nobody lives where you arrive, rest or meet a giant', () => {
  for (const [k, C] of Object.entries(land)) {
    const nav = createNav(C), wrong = []; assert.ok(new Set(C.homes.map(h => h.id)).size === C.homes.length);
    for (const h of C.homes) {
      let n = 0; for (let i = 0; i < 24; i++) { const u = i % 2 ? h.r : h.r * .5, x = h.x + Math.sin(i * .262) * u, z = h.z + Math.cos(i * .262) * u, y = nav.floor(x, z, h.y + .5); if (Math.abs(y - h.y) < .8 && nav.free(x, y, z, .4, null)) n++; }
      if (h.kind !== 'water' && n < 10) wrong.push(`${k} ${h.id}: ${n} of 24 places are free`);
      if (far(C.start, h) < 12) wrong.push(`${k} ${h.id}: ${far(C.start, h).toFixed(1)} m from the start`); if (far(C.jetty, h) < 12) wrong.push(`${k} ${h.id}: on the quay`);
      for (const g of C.guards) if (g.giant && far(g, h) < (g.notice || 10.5) + 3) wrong.push(`${k} ${h.id}: ${far(g, h).toFixed(1)} m from ${g.id}`);
      for (const c of [...C.checkpoints, ...(C.cps ? [...C.cps.up, ...C.cps.down] : [])]) if (far(c, h) < 4.5 && !/^(pk_moon[67]|pk_crown[1-6]|cs_.*[^\d])$/.test(h.id)) wrong.push(`${k} ${h.id}: ${far(c, h).toFixed(1)} m from a resting place`);
      for (const q of C.homes) if (q !== h && Math.abs(q.y - h.y) < 3 && far(q, h) < 5) wrong.push(`${k} ${h.id}: ${far(q, h).toFixed(1)} m from ${q.id}`);
    }
    assert.deepEqual(wrong, []);
  }
});

test('no home of these lands is ever empty, with a mix of kinds; in the home world only the camp stays quiet, and the park has none', () => {
  const least = { castle: 60, haunt: 40, peak: 80, bellwater: 35, skerry: 12 };
  for (const k of KEYS) { const H = LANDS[k].HOMES, slots = H.reduce((n, h) => n + h.slots, 0); assert.ok(H.every(h => h.busy)); assert.ok(slots >= least[k], `${k}: ${slots}`);
    for (let i = 0; i < 60; i++) { const l = wildsAt(T0 + i * 171000, H); assert.equal(new Set(l.map(w => w.home)).size, H.length, k); /* PACKS: one kind lives at a home, one to five of them; only the castle deals out every place by itself */ if (k === 'castle') assert.equal(l.length, slots, k); else { let loose = 0; for (const h of H) { const q = l.filter(w => w.home === h.id); if (h.herd) { /* the horned warriors: always that one kind, every place full */ assert.equal(q.length, h.slots, h.id); assert.equal(q.map(w => w.species).join(' '), h.herd.includes(' ') ? h.herd /* a troop of the Horned Kingdom: one kind for each place */ : q.map(() => h.herd).join(' '), h.id); continue; } if (!q[0].herd && q.length > 1) { loose++; assert.ok(q.every(w => !w.herd) && q.length <= h.slots); continue; } /* the four homes nearest to where you arrive: every place by itself, as it was */ assert.equal(q.length, q[0].herd || 1, h.id); assert.equal(new Set(q.map(w => w.species)).size, 1, h.id); } assert.ok(loose <= 4, k + ': ' + loose); } assert.ok(new Set(l.map(w => w.species)).size >= 6, k); assert.equal(new Set(l.map(w => w.id)).size, l.length); for (const w of l) assert.ok(BY_ID[w.species]); } }
  assert.ok(HOMES.every(h => !!h.busy === (h.area !== 'camp'))); assert.deepEqual(LANDS.park.HOMES, []);
  const slots = HOMES.reduce((n, h) => n + (h.busy ? h.slots : 0), 0); for (let i = 0; i < 60; i++) { const l = wildsAt(T0 + i * 171000, HOMES), busy = HOMES.filter(h => h.busy); assert.equal(new Set(l.filter(w => w.area !== 'camp').map(w => w.home)).size, busy.length, 'every home of the home world has somebody to fight'); assert.ok(l.length > slots * .55); }
});

test('whoever you beat is back within a minute and a half: the same animal, a new meeting, the same for everybody', () => {
  const H = LANDS.peak.HOMES; let same = 0, gone = 0;
  for (const w of wildsAt(T0, H)) {
    assert.ok(T0 >= w.since && T0 < w.until && w.until - w.since === LIFE); const next = wildsAt(w.until, H).find(q => q.home === w.home && q.slot === w.slot); if (!next) { assert.ok(w.herd); gone++; continue; } /* PACKS: in the next window another kind lives there, and fewer of them */
    assert.notEqual(next.id, w.id); if (oneOf(next.id) === oneOf(w.id)) { same++; assert.deepEqual([next.species, next.level, next.seed, next.hue, next.temper], [w.species, w.level, w.seed, w.hue, w.temper]); }
    assert.deepEqual(wildById(w.id, w.until + GRACE - 1, H), w); assert.equal(wildById(w.id, w.until + GRACE + 1, H), null); assert.equal(wildById(next.id, w.until - 1, H), null, 'never before its time');
    assert.equal(wildThen(w.id, w.until + 3600000, H).id, w.id);
  }
  assert.ok(same > 40); assert.ok(gone < 40, gone + ' places empty');
});
